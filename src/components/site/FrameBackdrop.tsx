import { useEffect, useRef, useState } from "react"
import { MEDIA_CONFIG, SCENE_GRADES, type SceneKey } from "@/config/media"
import { getBeatForFrame, type BeatConfig } from "@/config/beats"
import {
  HERO_INTRO_END_FRAME,
  KEYFRAME_INDICES,
  STORY_SECTORS,
  activeSet,
  emitBeatEvent,
  emitFrameTelemetry,
  frameUrl,
  getFocusXForFrame,
  getSceneGradeForFrame,
  getSectorForFrame,
  isPortraitViewport,
  type FrameSet,
  type LimiterState,
} from "@/lib/frames"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value))

interface AnchorSegment {
  top: number
  bottom: number
  startFrame: number
  endFrame: number
}

const WORKER_SOURCE = `
let queue = []
let inFlight = new Set()
let active = 0
let base = ""
let ext = ""
let count = 0

const pump = () => {
  while (active < 4 && queue.length > 0) {
    const index = queue.shift()
    if (inFlight.has(index)) continue
    inFlight.add(index)
    active++
    load(index)
      .catch(() => {})
      .then(() => {
        inFlight.delete(index)
        active--
        pump()
      })
  }
}

const load = async (index) => {
  const path = base + String(index + 1).padStart(3, "0") + ext
  const response = await fetch(path)
  if (!response.ok) return
  const ct = response.headers.get("content-type") || ""
  if (ct && !ct.startsWith("image/")) return
  const blob = await response.blob()
  if (!blob || blob.size < 64) return
  const bitmap = await createImageBitmap(blob)
  if (!bitmap || bitmap.width < 16 || bitmap.height < 16) {
    if (bitmap) bitmap.close()
    return
  }
  self.postMessage({ index, bitmap }, [bitmap])
}

self.onmessage = (event) => {
  const data = event.data
  if (data.base) {
    base = data.base
    ext = data.ext
    count = data.count
  }
  queue = data.indices.filter((index) => index >= 0 && index < count && !inFlight.has(index))
  pump()
}
`

const INTRO_SEEN_KEY = "algorhythm_intro_seen_v1"

function isReturningVisitor(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1"
  } catch {
    return false
  }
}

export default function FrameBackdrop({ ignited }: { ignited: boolean }) {
  const { liteMode } = useSiteExperience()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const activeSectorRef = useRef<string>("I")
  const activeSceneRef = useRef<SceneKey>("hero")
  const [activeRoman, setActiveRoman] = useState("I")
  const ignitedRef = useRef(ignited)
  const introStartMsRef = useRef<number | null>(null)
  const fastIntroRef = useRef<boolean>(false)
  const wakeRef = useRef<(() => void) | null>(null)

  const [ready, setReady] = useState(false)
  const [impactShakeKey, setImpactShakeKey] = useState(0)
  const [setId, setSetId] = useState<FrameSet["id"]>(() => activeSet(liteMode).id)

  useEffect(() => {
    ignitedRef.current = ignited
    if (ignited && introStartMsRef.current === null) {
      fastIntroRef.current = isReturningVisitor()
      introStartMsRef.current = performance.now()
    }
    wakeRef.current?.()
  }, [ignited])

  // Switch portrait / portrait-lite / landscape on orientationchange WITHOUT losing scroll position
  useEffect(() => {
    const updateSetId = () => {
      const next = activeSet(liteMode).id
      setSetId((prev) => {
        if (prev !== next) {
          const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
          const ratio = clamp(window.scrollY / maxScroll, 0, 1)
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              const newMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
              window.scrollTo({ top: Math.round(ratio * newMax), behavior: "auto" })
            })
          })
        }
        return next
      })
    }

    updateSetId()
    window.addEventListener("orientationchange", updateSetId, { passive: true })
    window.addEventListener("resize", updateSetId, { passive: true })
    return () => {
      window.removeEventListener("orientationchange", updateSetId)
      window.removeEventListener("resize", updateSetId)
    }
  }, [liteMode])

  useEffect(() => {
    const wrapper = wrapperRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { alpha: false })
    if (!wrapper || !canvas || !ctx) return

    const set: FrameSet = activeSet(liteMode)
    const count = set.count
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const relaxedPacing = liteMode || reduceMotion
    const isTouchOrMobile =
      isPortraitViewport() ||
      window.innerWidth <= 820 ||
      (window.matchMedia?.("(pointer: coarse)").matches ?? false)
    const dprCap = isTouchOrMobile ? 1.5 : 2.0

    const keyframeSet = new Set<number>(
      KEYFRAME_INDICES.map((k) => (liteMode ? k & ~1 : k)),
    )

    let cancelled = false
    let targetFrame = 0
    let shownFrame = 0
    let prevShown = 0
    let drawn = -1
    let rafId = 0
    let lastTickMs = performance.now()
    let needsDraw = false
    let requested = -1
    let scrollDir = 1
    let lastScrollY = window.scrollY
    let firstFrame = false
    let lastDrawnBitmap: ImageBitmap | null = null
    let lastDrawnIndex = -1
    let segments: AnchorSegment[] = []
    let lastCanvasCssW = 0
    let lastCanvasCssH = 0

    let activeBeatId = "hero"
    let beatEnteredMs = performance.now()
    let beatFlashFired = false
    let beatSoundFired = false
    let skipUntilMs = 0

    const frames = new Map<number, ImageBitmap>()

    let worker: Worker | null = null
    let workerUrl = ""
    try {
      workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }))
      worker = new Worker(workerUrl)
    } catch {
      worker = null
    }

    const wake = () => {
      if (!cancelled && !document.hidden && !rafId) {
        lastTickMs = performance.now()
        rafId = requestAnimationFrame(tick)
      }
    }
    wakeRef.current = wake

    const store = (index: number, bitmap: ImageBitmap) => {
      if (cancelled || !bitmap || bitmap.width < 16 || bitmap.height < 16) {
        try {
          bitmap?.close()
        } catch {
          // ignore
        }
        return
      }
      const previous = frames.get(index)
      if (previous && previous !== lastDrawnBitmap) {
        try {
          previous.close()
        } catch {
          // ignore
        }
      }
      frames.set(index, bitmap)
      needsDraw = true
      if (!firstFrame) {
        firstFrame = true
        setReady(true)
      }
      wake()
    }

    if (worker) {
      worker.onmessage = (event: MessageEvent<{ index: number; bitmap: ImageBitmap }>) =>
        store(event.data.index, event.data.bitmap)
    }

    const decodeHere = (index: number) => {
      void fetch(frameUrl(set, index))
        .then((response) => {
          if (!response.ok) return null
          const ct = response.headers.get("content-type") || ""
          if (ct && !ct.startsWith("image/")) return null
          return response.blob()
        })
        .then(async (blob) => {
          if (!blob || blob.size < 64 || cancelled) return
          const bitmap = await createImageBitmap(blob)
          store(index, bitmap)
        })
        .catch(() => {})
    }

    // Ignore height-only shifts < 140px when width is unchanged (Chrome toolbar show/hide -> zero redraw smear)
    const sizeCanvas = (force = false) => {
      const rect = wrapper.getBoundingClientRect()
      const cssW = Math.max(1, Math.round(rect.width || window.innerWidth))
      const cssH = Math.max(1, Math.round(rect.height || window.innerHeight))

      if (
        !force &&
        lastCanvasCssW > 0 &&
        cssW === lastCanvasCssW &&
        Math.abs(cssH - lastCanvasCssH) < 140
      ) {
        return
      }

      lastCanvasCssW = cssW
      lastCanvasCssH = cssH

      const dpr = Math.min(window.devicePixelRatio || 1, dprCap)
      const width = Math.max(1, Math.round(cssW * dpr))
      const height = Math.max(1, Math.round(cssH * dpr))

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        if (!lastDrawnBitmap) {
          ctx.fillStyle = "#050505"
          ctx.fillRect(0, 0, width, height)
        }
        drawn = -1
        needsDraw = true
        draw()
      }
    }

    const measureSegments = () => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>("[data-frame-start][data-frame-end]"),
      )
      segments = nodes
        .map((el) => {
          const rect = el.getBoundingClientRect()
          const top = rect.top + window.scrollY
          const bottom = top + Math.max(rect.height, 1)
          return {
            top,
            bottom,
            startFrame: Number(el.dataset.frameStart ?? 0),
            endFrame: Number(el.dataset.frameEnd ?? count - 1),
          }
        })
        .sort((a, b) => a.top - b.top)
    }

    const computeScrollFrame = (): { frame: number; introActive: boolean } => {
      const vh = window.innerHeight
      const scrollY = window.scrollY
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh)

      if (scrollY < 16) {
        if (!ignitedRef.current) return { frame: 0, introActive: false }
        if (reduceMotion) return { frame: HERO_INTRO_END_FRAME, introActive: false }
        const elapsed = performance.now() - (introStartMsRef.current ?? performance.now())
        const delayMs = fastIntroRef.current ? 420 : 950
        const playMs = fastIntroRef.current ? 980 : 1850
        const rawT = (elapsed - delayMs) / playMs
        const t = clamp(rawT, 0, 1)
        const eased = 1 - Math.pow(1 - t, 2.2)
        return { frame: eased * HERO_INTRO_END_FRAME, introActive: rawT < 1 }
      }

      if (segments.length === 0) {
        return { frame: clamp(scrollY / maxScroll, 0, 1) * (count - 1), introActive: false }
      }

      const probe = scrollY + vh * 0.42
      if (probe <= segments[0].top) {
        return { frame: Math.max(HERO_INTRO_END_FRAME, segments[0].startFrame), introActive: false }
      }

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]
        if (probe >= seg.top && probe <= seg.bottom) {
          const localT = clamp((probe - seg.top) / Math.max(1, seg.bottom - seg.top), 0, 1)
          const effectiveStart =
            i === 0 ? Math.max(seg.startFrame, HERO_INTRO_END_FRAME) : seg.startFrame
          return {
            frame: effectiveStart + (seg.endFrame - effectiveStart) * localT,
            introActive: false,
          }
        }
        if (i < segments.length - 1) {
          const next = segments[i + 1]
          if (probe > seg.bottom && probe < next.top) {
            const gapT = clamp((probe - seg.bottom) / Math.max(1, next.top - seg.bottom), 0, 1)
            return {
              frame: seg.endFrame + (next.startFrame - seg.endFrame) * gapT,
              introActive: false,
            }
          }
        }
      }

      return { frame: segments[segments.length - 1].endFrame, introActive: false }
    }

    const quantizeIndex = (raw: number): number => {
      const clamped = clamp(Math.round(raw), 0, count - 1)
      return liteMode ? clamped & ~1 : clamped
    }

    // Directional prefetch (+40 ahead, -15 behind) + permanent 8 keyframes
    const requestWindow = (center: number) => {
      const step = liteMode ? 2 : 1
      const ahead = 40
      const behind = 15
      const wanted: Array<{ index: number; cost: number }> = []
      const seen = new Set<number>()

      for (const kf of keyframeSet) {
        if (!frames.has(kf)) {
          seen.add(kf)
          wanted.push({ index: kf, cost: Math.abs(kf - center) * 0.5 })
        }
      }

      for (let d = -behind; d <= ahead; d += step) {
        const at = center + d * scrollDir
        if (at < 0 || at >= count || frames.has(at) || seen.has(at)) continue
        seen.add(at)
        const cost = d < 0 ? -d * 2.5 : d
        wanted.push({ index: at, cost })
      }

      wanted.sort((a, b) => a.cost - b.cost)
      const list = wanted.slice(0, 48).map((item) => item.index)
      if (list.length === 0) return

      if (worker) {
        worker.postMessage({
          base: new URL(set.base, window.location.href).href,
          ext: set.ext,
          count,
          indices: list,
        })
      } else {
        for (const at of list) decodeHere(at)
      }
    }

    // Strict <= 60 decoded bitmap cap (never evict 8 permanent keyframes or active lastDrawnBitmap)
    const evict = (center: number) => {
      const maxTotal = liteMode ? 44 : 60
      if (frames.size <= maxTotal) return
      const evictable = [...frames.keys()]
        .filter((idx) => !keyframeSet.has(idx) && frames.get(idx) !== lastDrawnBitmap)
        .sort((a, b) => Math.abs(b - center) - Math.abs(a - center))

      const toDrop = frames.size - maxTotal
      for (let i = 0; i < Math.min(toDrop, evictable.length); i++) {
        const idx = evictable[i]
        const bmp = frames.get(idx)
        if (bmp && bmp !== lastDrawnBitmap) {
          frames.delete(idx)
          try {
            bmp.close()
          } catch {
            // ignore
          }
        }
      }
    }

    // ZERO GREY SMEARS / ZERO BLANK FRAMES:
    // 1. Exact decoded frame if present
    // 2. Otherwise keep drawing lastDrawnBitmap if within 24 frames (smooth hold while decoding!)
    // 3. On big jumps (anchor click), fall back to nearest decoded frame (incl. 8 permanent keyframes)
    const resolveBestFrame = (index: number): { bitmap: ImageBitmap; frameIdx: number } | null => {
      const exact = frames.get(index)
      if (exact && exact.width >= 16 && exact.height >= 16) {
        return { bitmap: exact, frameIdx: index }
      }

      if (
        lastDrawnBitmap &&
        lastDrawnBitmap.width >= 16 &&
        lastDrawnBitmap.height >= 16 &&
        Math.abs(index - lastDrawnIndex) <= 24
      ) {
        return { bitmap: lastDrawnBitmap, frameIdx: lastDrawnIndex }
      }

      let best: ImageBitmap | null = null
      let bestIdx = lastDrawnIndex
      let bestDist = Infinity
      for (const [k, bmp] of frames.entries()) {
        if (!bmp || bmp.width < 16 || bmp.height < 16) continue
        const d = Math.abs(k - index)
        if (d < bestDist) {
          bestDist = d
          best = bmp
          bestIdx = k
        }
      }
      if (best) return { bitmap: best, frameIdx: bestIdx }
      if (lastDrawnBitmap && lastDrawnBitmap.width >= 16 && lastDrawnBitmap.height >= 16) {
        return { bitmap: lastDrawnBitmap, frameIdx: lastDrawnIndex }
      }
      return null
    }

    const draw = () => {
      needsDraw = false
      const index = quantizeIndex(shownFrame)
      const resolved = resolveBestFrame(index)
      if (!resolved) return

      const { bitmap, frameIdx } = resolved
      const cw = canvas.width
      const ch = canvas.height
      const iw = bitmap.width
      const ih = bitmap.height
      if (!cw || !ch || iw < 16 || ih < 16) return

      const scale = Math.max(cw / iw, ch / ih)
      const drawW = iw * scale
      const drawH = ih * scale

      const focusX =
        set.id === "landscape" && isTouchOrMobile ? getFocusXForFrame(frameIdx) : 0.5
      const ox = (cw - drawW) * focusX
      const oy = (ch - drawH) * 0.5

      try {
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = liteMode ? "low" : "medium"
        ctx.drawImage(bitmap, ox, oy, drawW, drawH)
        lastDrawnBitmap = bitmap
        lastDrawnIndex = frameIdx
        drawn = index
      } catch {
        // Keep existing canvas content untouched if a bitmap is momentarily unavailable
      }
    }

    const applySceneTheme = (key: SceneKey) => {
      const grade = SCENE_GRADES[key]
      document.documentElement.style.setProperty("--torch-rgb", grade.torchRgb)
    }

    applySceneTheme("hero")

    const fireBeatSound = (cue: BeatConfig["soundCue"]) => {
      if (!cue) return
      if (cue === "plunge") spaceAudio.onPlunge()
      else if (cue === "legacy") spaceAudio.onLegacy()
      else if (cue === "hyperjump") spaceAudio.onHyperjump()
      else if (cue === "impact") spaceAudio.onImpact()
    }

    const fireBeatFlashAndImpact = (beat: BeatConfig) => {
      if (beat.flashKind) {
        emitBeatEvent({
          type: "flash",
          kind: beat.flashKind,
          durationMs: beat.flashMs ?? 560,
        })
      }
      if (beat.id === "impact") {
        emitBeatEvent({ type: "impact" })
        if (!relaxedPacing) {
          setImpactShakeKey((k) => k + 1)
        }
      }
    }

    const updateTelemetry = (
      frameFloat: number,
      velocity: number,
      beat: BeatConfig,
      beatElapsedMs: number,
      limiterState: LimiterState,
    ) => {
      const idx = clamp(Math.round(frameFloat), 0, count - 1)
      const progress = idx / Math.max(1, count - 1)
      const sector = getSectorForFrame(idx)
      const grade = getSceneGradeForFrame(idx)
      const beatSpan = Math.max(1, beat.endFrame - beat.startFrame)
      const beatProgress = clamp((frameFloat - beat.startFrame) / beatSpan, 0, 1)

      if (sector.roman !== activeSectorRef.current) {
        activeSectorRef.current = sector.roman
        setActiveRoman(sector.roman)
      }
      if (grade.key !== activeSceneRef.current) {
        activeSceneRef.current = grade.key
        applySceneTheme(grade.key)
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${progress.toFixed(4)})`
      }

      const isLetterbox = MEDIA_CONFIG.beats.letterboxWindows.some(
        ([lo, hi]) => idx >= lo && idx <= hi,
      )
      const [impLo, impHi] = MEDIA_CONFIG.beats.impactWindow
      const isImpact = idx >= impLo && idx <= impHi
      const nearSeam = MEDIA_CONFIG.beats.seamFlareFrames.some((f) => Math.abs(idx - f) <= 3)

      emitFrameTelemetry({
        frame: idx,
        displayedFrame: frameFloat,
        targetFrame,
        progress,
        velocity,
        isLetterbox,
        isImpact,
        nearSeam,
        sceneKey: grade.key,
        sceneGrade: grade,
        beatId: beat.id,
        beatLabel: beat.label,
        beatProgress,
        beatElapsedMs,
        beatMinDwellMs: beat.minDwellMs,
        beatMaxFps: beat.maxFrameRate,
        limiterState,
      })
      spaceAudio.syncScroll(idx, velocity)
    }

    const tick = (now: number) => {
      if (cancelled || document.hidden) {
        rafId = 0
        return
      }

      const dtSec = clamp((now - lastTickMs) / 1000, 0.004, 0.06)
      lastTickMs = now

      const { frame: nextTarget, introActive } = computeScrollFrame()
      targetFrame = nextTarget

      let currentBeat = getBeatForFrame(shownFrame)
      if (currentBeat.id !== activeBeatId) {
        activeBeatId = currentBeat.id
        beatEnteredMs = now
        beatFlashFired = false
        beatSoundFired = false

        if (currentBeat.soundCue && currentBeat.soundCue !== "impact" && scrollDir > 0) {
          beatSoundFired = true
          fireBeatSound(currentBeat.soundCue)
        }
      }

      const beatElapsedMs = now - beatEnteredMs
      const skipActive = now < skipUntilMs

      // Phone minDwellMs reduced by 15% (0.85x) while keeping the beat speed limiter active;
      // liteMode / reduced-motion stay at 0.35x dwell & >= 36 fps; desktop is 100% unchanged!
      const effectiveMinDwell = skipActive
        ? 0
        : relaxedPacing
          ? Math.round(currentBeat.minDwellMs * 0.35)
          : isTouchOrMobile
            ? Math.round(currentBeat.minDwellMs * 0.85)
            : currentBeat.minDwellMs

      const effectiveMaxFps = skipActive
        ? 240
        : relaxedPacing
          ? Math.max(currentBeat.maxFrameRate, 36)
          : currentBeat.maxFrameRate

      if (
        !beatFlashFired &&
        currentBeat.flashAtMs !== undefined &&
        beatElapsedMs >= currentBeat.flashAtMs &&
        scrollDir > 0
      ) {
        beatFlashFired = true
        fireBeatFlashAndImpact(currentBeat)
        if (currentBeat.soundCue === "impact" && !beatSoundFired) {
          beatSoundFired = true
          fireBeatSound("impact")
        }
      }

      const diff = targetFrame - shownFrame
      const gap = Math.abs(diff)
      const factor = window.scrollY < 16 ? 0.18 : Math.min(0.28, 0.11 + (gap / count) * 1.8)
      let stepDelta = diff * factor
      let limiterState: LimiterState = skipActive ? "SKIPPED" : "FREE"

      if (!introActive && !skipActive) {
        // On phones, cap maximum frame jump per rAF so very fast flicks glide cleanly inside prefetched cache
        if (isTouchOrMobile) {
          const maxPhoneJump = 2.2
          if (Math.abs(stepDelta) > maxPhoneJump) {
            stepDelta = Math.sign(stepDelta) * maxPhoneJump
            if (stepDelta > 0) limiterState = "RATE_CAPPED"
          }
        }

        if (stepDelta > 0) {
          const maxStepForBeat = effectiveMaxFps * dtSec
          if (stepDelta > maxStepForBeat) {
            stepDelta = maxStepForBeat
            limiterState = "RATE_CAPPED"
          }
          const boundaryLimit = currentBeat.endFrame - 0.05
          if (
            effectiveMinDwell > 0 &&
            beatElapsedMs < effectiveMinDwell &&
            shownFrame + stepDelta >= boundaryLimit
          ) {
            stepDelta = Math.max(0, boundaryLimit - shownFrame)
            limiterState = "DWELL_HOLD"
          }
        }
      }

      shownFrame = clamp(shownFrame + stepDelta, 0, count - 1)
      if (limiterState === "FREE" && Math.abs(targetFrame - shownFrame) < 0.03) {
        shownFrame = targetFrame
      }

      const nextBeat = getBeatForFrame(shownFrame)
      if (nextBeat.id !== currentBeat.id) {
        currentBeat = nextBeat
        activeBeatId = nextBeat.id
        beatEnteredMs = now
        beatFlashFired = false
        beatSoundFired = false
        if (nextBeat.soundCue && nextBeat.soundCue !== "impact" && scrollDir > 0) {
          beatSoundFired = true
          fireBeatSound(nextBeat.soundCue)
        }
      }

      const velocity = Math.abs(shownFrame - prevShown)
      prevShown = shownFrame

      const index = quantizeIndex(shownFrame)
      const holdingDwell =
        limiterState === "DWELL_HOLD" ||
        (currentBeat.flashAtMs !== undefined && !beatFlashFired && scrollDir > 0)

      if (index !== drawn || needsDraw || holdingDwell) {
        if (index !== drawn || needsDraw) draw()
        updateTelemetry(shownFrame, velocity, currentBeat, now - beatEnteredMs, limiterState)
      }
      if (index !== requested) {
        requested = index
        requestWindow(index)
        evict(index)
      }

      const settled =
        !introActive &&
        !holdingDwell &&
        Math.abs(targetFrame - shownFrame) < 0.03 &&
        velocity < 0.001 &&
        !needsDraw

      if (settled) {
        rafId = 0
      } else {
        rafId = requestAnimationFrame(tick)
      }
    }

    const onScroll = () => {
      const y = window.scrollY
      if (y !== lastScrollY) {
        scrollDir = y >= lastScrollY ? 1 : -1
        lastScrollY = y
      }
      wake()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return
      if (e.key === "End") {
        skipUntilMs = performance.now() + 2500
        wake()
      }
    }

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
      } else {
        needsDraw = true
        wake()
      }
    }

    sizeCanvas(true)
    measureSegments()

    const wrapperObserver =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => {
            sizeCanvas(false)
            wake()
          })
        : null
    wrapperObserver?.observe(wrapper)

    const bodyObserver =
      typeof ResizeObserver === "function" ? new ResizeObserver(measureSegments) : null
    bodyObserver?.observe(document.body)

    const onWindowResize = () => {
      measureSegments()
      sizeCanvas(false)
      wake()
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("resize", onWindowResize, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)

    requested = 0
    requestWindow(0)
    wake()

    return () => {
      cancelled = true
      wakeRef.current = null
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("resize", onWindowResize)
      document.removeEventListener("visibilitychange", onVisibility)
      wrapperObserver?.disconnect()
      bodyObserver?.disconnect()
      if (worker) {
        worker.onmessage = null
        worker.terminate()
      }
      if (workerUrl) URL.revokeObjectURL(workerUrl)
      for (const frame of frames.values()) {
        try {
          frame.close()
        } catch {
          // ignore
        }
      }
      frames.clear()
      lastDrawnBitmap = null
    }
  }, [setId, liteMode])

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="backdrop-viewport pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050505]"
    >
      <div
        key={impactShakeKey}
        className={`h-full w-full ${impactShakeKey > 0 ? "impact-shake-6f" : ""}`}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full"
          style={{ opacity: ready ? 1 : 0, transition: "opacity 0.6s ease" }}
        />
      </div>

      {/* Subtle edge-only vignette capped at 20% opacity (zero milky lift layer) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 84% 80% at 50% 50%, rgba(5,5,5,0) 58%, rgba(5,5,5,0.20) 100%)",
        }}
      />

      <nav
        aria-label="Chapter progress"
        className="pointer-events-auto fixed right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex"
      >
        <div className="flex flex-col items-center gap-1.5">
          {STORY_SECTORS.map((s) => {
            const isCurrent = s.roman === activeRoman
            return (
              <a
                key={s.id}
                href={s.href}
                aria-label={`Jump to chapter ${s.roman}: ${s.name}`}
                className={`font-mono-hud px-1.5 py-0.5 text-xs leading-none transition-colors ${
                  isCurrent ? "font-medium text-stellar" : "text-starlight/45 hover:text-starlight/90"
                }`}
              >
                {s.roman}
              </a>
            )
          })}
        </div>
        <div className="h-20 w-px overflow-hidden bg-starlight/[0.16]">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-top bg-stellar"
            style={{ transform: "scaleY(0)" }}
          />
        </div>
      </nav>
    </div>
  )
}

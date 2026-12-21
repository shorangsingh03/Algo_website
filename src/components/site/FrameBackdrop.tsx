import { useEffect, useRef, useState } from "react"
import { MEDIA_CONFIG, SCENE_GRADES, type SceneKey } from "@/config/media"
import {
  BEAT_EFFECT_COOLDOWN_MS,
  MAX_LAG_FRAMES_DESKTOP,
  MAX_LAG_FRAMES_MOBILE,
  getBeatForFrame,
  getBeatLimiterMode,
  getBeats,
  getSectionIdForFrame,
  type BeatConfig,
  type BeatLimiterMode,
} from "@/config/beats"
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
  id: string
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
  const startPrefetchRef = useRef<(() => void) | null>(null)

  const [ready, setReady] = useState(false)
  const [impactShakeKey, setImpactShakeKey] = useState(0)
  const [setId, setSetId] = useState<FrameSet["id"]>(() => activeSet(liteMode).id)

  useEffect(() => {
    ignitedRef.current = ignited
    if (ignited && introStartMsRef.current === null) {
      fastIntroRef.current = isReturningVisitor()
      introStartMsRef.current = performance.now()
    }
    if (ignited) {
      startPrefetchRef.current?.()
    }
    wakeRef.current?.()
  }, [ignited])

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
    const maxLagFrames = isTouchOrMobile ? MAX_LAG_FRAMES_MOBILE : MAX_LAG_FRAMES_DESKTOP

    const keyframeSet = new Set<number>(
      KEYFRAME_INDICES.map((k) => (liteMode ? k & ~1 : k)),
    )

    let cancelled = false
    let targetFrame = 0
    let activeSectionId = "top"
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

    // Beat state & crossing-based effect firing (1.5s cooldown per beat, resets above beat)
    let activeBeatId = "hero"
    let beatEnteredMs = performance.now()
    let skipUntilMs = 0
    const firedSoundBeats = new Set<string>()
    const firedFlashBeats = new Set<string>()
    const lastBeatEffectMs = new Map<string, number>()

    // Out-of-sync tracking (section mismatch > 500ms)
    let mismatchStartMs: number | null = null

    const frames = new Map<number, ImageBitmap>()

    let worker: Worker | null = null
    let workerUrl = ""
    const ensureWorker = () => {
      if (worker || cancelled) return worker
      try {
        workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }))
        worker = new Worker(workerUrl)
        worker.onmessage = (event: MessageEvent<{ index: number; bitmap: ImageBitmap }>) =>
          store(event.data.index, event.data.bitmap)
      } catch {
        worker = null
      }
      return worker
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
          const startFrame = Number(el.dataset.frameStart ?? 0)
          const endFrame = Number(el.dataset.frameEnd ?? count - 1)
          return {
            id: el.id || getSectionIdForFrame(startFrame),
            top,
            bottom,
            startFrame,
            endFrame,
          }
        })
        .sort((a, b) => a.top - b.top)
    }

    const computeScrollFrame = (): { frame: number; sectionId: string; introActive: boolean } => {
      const vh = window.innerHeight
      const scrollY = window.scrollY
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh)

      if (scrollY < 16) {
        if (!ignitedRef.current) return { frame: 0, sectionId: "top", introActive: false }
        if (reduceMotion) return { frame: HERO_INTRO_END_FRAME, sectionId: "top", introActive: false }
        const elapsed = performance.now() - (introStartMsRef.current ?? performance.now())
        const delayMs = fastIntroRef.current ? 420 : 950
        const playMs = fastIntroRef.current ? 980 : 1850
        const rawT = (elapsed - delayMs) / playMs
        const t = clamp(rawT, 0, 1)
        const eased = 1 - Math.pow(1 - t, 2.2)
        return { frame: eased * HERO_INTRO_END_FRAME, sectionId: "top", introActive: rawT < 1 }
      }

      if (segments.length === 0) {
        const f = clamp(scrollY / maxScroll, 0, 1) * (count - 1)
        return { frame: f, sectionId: getSectionIdForFrame(f), introActive: false }
      }

      const probe = scrollY + vh * 0.42
      if (probe <= segments[0].top) {
        return {
          frame: Math.max(HERO_INTRO_END_FRAME, segments[0].startFrame),
          sectionId: segments[0].id,
          introActive: false,
        }
      }

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]
        if (probe >= seg.top && probe <= seg.bottom) {
          const localT = clamp((probe - seg.top) / Math.max(1, seg.bottom - seg.top), 0, 1)
          const effectiveStart =
            i === 0 ? Math.max(seg.startFrame, HERO_INTRO_END_FRAME) : seg.startFrame
          const f = effectiveStart + (seg.endFrame - effectiveStart) * localT
          return {
            frame: f,
            sectionId: seg.id,
            introActive: false,
          }
        }
        if (i < segments.length - 1) {
          const next = segments[i + 1]
          if (probe > seg.bottom && probe < next.top) {
            const gapT = clamp((probe - seg.bottom) / Math.max(1, next.top - seg.bottom), 0, 1)
            const f = seg.endFrame + (next.startFrame - seg.endFrame) * gapT
            return {
              frame: f,
              sectionId: gapT < 0.5 ? seg.id : next.id,
              introActive: false,
            }
          }
        }
      }

      const last = segments[segments.length - 1]
      return { frame: last.endFrame, sectionId: last.id, introActive: false }
    }

    const quantizeIndex = (raw: number): number => {
      const clamped = clamp(Math.round(raw), 0, count - 1)
      return liteMode ? clamped & ~1 : clamped
    }

    const requestWindow = (center: number) => {
      if (!ignitedRef.current) return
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

      const w = ensureWorker()
      if (w) {
        w.postMessage({
          base: new URL(set.base, window.location.href).href,
          ext: set.ext,
          count,
          indices: list,
        })
      } else {
        for (const at of list) decodeHere(at)
      }
    }

    startPrefetchRef.current = () => {
      requested = -1
      requestWindow(quantizeIndex(shownFrame))
    }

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
        // Keep existing canvas content untouched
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

    /**
     * Frame-crossing effect dispatcher (Task 3):
     * Fires sound cues and flashes when displayedFrame first crosses a beat's start/flash frame
     * moving forward, even if a fast 4000px/s flick skips most of the beat's frames.
     * Enforces 1.5s cooldown per beat and resets automatically when scrolling back above the beat.
     */
    const processCrossedBeatEffects = (prevF: number, nextF: number, now: number) => {
      const beats = getBeats()

      // Reset beats the user scrolled back above
      for (let i = 0; i < beats.length; i++) {
        const b = beats[i]
        if (nextF < b.startFrame - 2) {
          firedSoundBeats.delete(b.id)
          firedFlashBeats.delete(b.id)
        }
      }

      if (nextF <= prevF) return

      for (let i = 0; i < beats.length; i++) {
        const b = beats[i]

        // 1. Sound cue on crossing startFrame (once per pass, 1.5s cooldown)
        if (
          b.soundCue &&
          !firedSoundBeats.has(b.id) &&
          prevF < b.startFrame &&
          nextF >= b.startFrame
        ) {
          const lastMs = lastBeatEffectMs.get(`s:${b.id}`) ?? 0
          if (now - lastMs >= BEAT_EFFECT_COOLDOWN_MS) {
            firedSoundBeats.add(b.id)
            lastBeatEffectMs.set(`s:${b.id}`, now)
            fireBeatSound(b.soundCue)
          }
        }

        // 2. Flash / Impact shockwave / Embers on crossing flashFrame (or startFrame)
        const triggerFrame = b.flashFrame ?? b.startFrame
        if (
          b.flashKind &&
          !firedFlashBeats.has(b.id) &&
          prevF < triggerFrame &&
          nextF >= triggerFrame
        ) {
          const lastMs = lastBeatEffectMs.get(`f:${b.id}`) ?? 0
          if (now - lastMs >= BEAT_EFFECT_COOLDOWN_MS) {
            firedFlashBeats.add(b.id)
            lastBeatEffectMs.set(`f:${b.id}`, now)
            fireBeatFlashAndImpact(b)
          }
        }
      }
    }

    const updateTelemetry = (
      frameFloat: number,
      velocity: number,
      beat: BeatConfig,
      beatElapsedMs: number,
      limiterMode: BeatLimiterMode,
      limiterState: LimiterState,
      now: number,
    ) => {
      const idx = clamp(Math.round(frameFloat), 0, count - 1)
      const progress = idx / Math.max(1, count - 1)
      const sector = getSectorForFrame(idx)
      const grade = getSceneGradeForFrame(idx)
      const beatSpan = Math.max(1, beat.endFrame - beat.startFrame)
      const beatProgress = clamp((frameFloat - beat.startFrame) / beatSpan, 0, 1)

      const footageSectionId = getSectionIdForFrame(frameFloat)
      const lagFrames = targetFrame - frameFloat
      // Approximate film seconds at ~10 frames/sec baseline
      const lagSeconds = lagFrames / 10

      // Track continuous section/footage mismatch duration (red OUT OF SYNC if > 500ms)
      let outOfSyncDurationMs = 0
      if (ignitedRef.current && window.scrollY >= 16 && activeSectionId !== footageSectionId) {
        if (mismatchStartMs === null) mismatchStartMs = now
        outOfSyncDurationMs = now - mismatchStartMs
      } else {
        mismatchStartMs = null
      }
      const outOfSync = outOfSyncDurationMs > 500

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
        lagFrames,
        lagSeconds,
        activeSectionId,
        footageSectionId,
        outOfSync,
        outOfSyncDurationMs,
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
        limiterMode,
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

      const { frame: nextTarget, sectionId: nextSectionId, introActive } = computeScrollFrame()
      targetFrame = nextTarget
      activeSectionId = nextSectionId

      const limiterMode = getBeatLimiterMode()
      let currentBeat = getBeatForFrame(shownFrame)
      if (currentBeat.id !== activeBeatId) {
        activeBeatId = currentBeat.id
        beatEnteredMs = now
      }

      const beatElapsedMs = now - beatEnteredMs
      const skipActive = now < skipUntilMs

      const diff = targetFrame - shownFrame
      const gap = Math.abs(diff)
      const inSlowRevealBeat =
        currentBeat.id === "legacy" || currentBeat.id === "hyperjump"

      // Pre-Part-2 easing damping: ~0.10 in legacy & hyperjump (scaled up gently on very large flick gaps so sync holds),
      // and exact pre-Part-2 formula everywhere else
      let factor: number
      if (window.scrollY < 16) {
        factor = 0.18
      } else if (inSlowRevealBeat && gap < 22) {
        factor = 0.10
      } else {
        factor = Math.min(0.28, 0.11 + (gap / count) * 1.8)
      }

      let stepDelta = diff * factor
      let limiterState: LimiterState = skipActive ? "SKIPPED" : "FREE"

      if (!introActive && !skipActive && limiterMode === "lag-clamped") {
        // Optional lag-clamped limiter path: applies maxFrameRate & minDwellMs,
        // but NEVER lets displayedFrame trail targetFrame by more than maxLagFrames (10 desktop / 8 phones)
        const effectiveMinDwell = relaxedPacing
          ? Math.round(currentBeat.minDwellMs * 0.35)
          : isTouchOrMobile
            ? Math.round(currentBeat.minDwellMs * 0.85)
            : currentBeat.minDwellMs
        const effectiveMaxFps = relaxedPacing
          ? Math.max(currentBeat.maxFrameRate, 36)
          : currentBeat.maxFrameRate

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

        // Hard Sync Invariant clamp in BOTH directions (fast flicks & scrolling back up)
        const candidate = shownFrame + stepDelta
        if (targetFrame - candidate > maxLagFrames) {
          stepDelta = targetFrame - maxLagFrames - shownFrame
          limiterState = "LAG_CLAMPED"
        } else if (candidate - targetFrame > maxLagFrames) {
          stepDelta = targetFrame + maxLagFrames - shownFrame
          limiterState = "LAG_CLAMPED"
        }
      }

      const prevFrame = shownFrame
      shownFrame = clamp(shownFrame + stepDelta, 0, count - 1)
      if (limiterState === "FREE" && Math.abs(targetFrame - shownFrame) < 0.03) {
        shownFrame = targetFrame
      }

      // Fire crossing-based beat effects (works identically in 'off' and 'lag-clamped' modes, even on 4000px/s flicks)
      if (ignitedRef.current && !introActive) {
        processCrossedBeatEffects(prevFrame, shownFrame, now)
      }

      const nextBeat = getBeatForFrame(shownFrame)
      if (nextBeat.id !== currentBeat.id) {
        currentBeat = nextBeat
        activeBeatId = nextBeat.id
        beatEnteredMs = now
      }

      const velocity = Math.abs(shownFrame - prevShown)
      prevShown = shownFrame

      const index = quantizeIndex(shownFrame)
      const holdingDwell = limiterMode === "lag-clamped" && limiterState === "DWELL_HOLD"

      if (index !== drawn || needsDraw || holdingDwell || mismatchStartMs !== null) {
        if (index !== drawn || needsDraw) draw()
        updateTelemetry(
          shownFrame,
          velocity,
          currentBeat,
          now - beatEnteredMs,
          limiterMode,
          limiterState,
          now,
        )
      }
      if (ignitedRef.current && index !== requested) {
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

    const initRaf = requestAnimationFrame(() => {
      if (cancelled) return
      sizeCanvas(true)
      measureSegments()
      decodeHere(0)
      if (ignitedRef.current) {
        requested = 0
        requestWindow(0)
      }
      wake()
    })

    const wrapperObserver =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => {
            sizeCanvas(false)
            wake()
          })
        : null
    wrapperObserver?.observe(wrapper)

    const bodyObserver =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => {
            if (ignitedRef.current) measureSegments()
          })
        : null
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

    return () => {
      cancelled = true
      cancelAnimationFrame(initRaf)
      wakeRef.current = null
      startPrefetchRef.current = null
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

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

// Native source resolution of each frame set. The canvas backing store never needs
// more pixels than the source frame, so on hi-DPI / 4K displays we cap DPR to save
// fill-rate and memory without any visible sharpness loss.
const NATIVE_FRAME_SIZE: Record<FrameSet["id"], [number, number]> = {
  landscape: [1600, 900],
  portrait: [720, 1280],
  "portrait-lite": [540, 960],
}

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
  while (active < 2 && queue.length > 0) {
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
  const shakeRef = useRef<HTMLDivElement>(null)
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
    let lastTelemetryMs = 0
    let lastTelemetryLimiter: LimiterState | null = null
    let lastAudioSyncMs = 0
    let prevTargetFrame = 0
    let requestedStride = 0

    const frames = new Map<number, ImageBitmap>()
    // Indices already handed to the worker/fallback but not yet stored. Prevents
    // re-queuing the same frame on every rAF tick while the worker is still decoding.
    const pendingRequests = new Map<number, number>()
    const PENDING_TTL_MS = 2500
    const maxCacheFrames = liteMode ? 18 : isTouchOrMobile ? 24 : 30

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
      pendingRequests.delete(index)
      frames.set(index, bitmap)
      if (frames.size > maxCacheFrames + 2) evict(quantizeIndex(shownFrame))
      // Only repaint when the arriving bitmap is what the canvas wants right now
      // (or nothing has been drawn yet) — far-ahead prefetched frames shouldn't draw.
      if (!lastDrawnBitmap || index === quantizeIndex(shownFrame)) needsDraw = true
      if (!firstFrame) {
        firstFrame = true
        setReady(true)
      }
      wake()
    }

    // Fallback decoder (used only when Workers are unavailable): serialized to 2
    // concurrent fetches so a failed worker never floods the main thread.
    const decodeQueue: number[] = []
    const decodeQueued = new Set<number>()
    let decodeActive = 0
    const pumpDecodeHere = () => {
      while (!cancelled && decodeActive < 2 && decodeQueue.length > 0) {
        const index = decodeQueue.shift() as number
        decodeActive++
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
          .then(() => {
            decodeActive--
            decodeQueued.delete(index)
            pendingRequests.delete(index)
            pumpDecodeHere()
          })
      }
    }
    const decodeHere = (index: number) => {
      if (cancelled || frames.has(index) || decodeQueued.has(index)) return
      decodeQueued.add(index)
      pendingRequests.set(index, performance.now())
      decodeQueue.push(index)
      pumpDecodeHere()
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

      const [nativeW, nativeH] = NATIVE_FRAME_SIZE[set.id]
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        dprCap,
        nativeW / cssW,
        nativeH / cssH,
      )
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

    // Adaptive frame stride: fast scrolls step through every 2nd/3rd frame to halve
    // background decodes, snapping back to every frame as motion settles.
    let frameStride = liteMode ? 2 : 1
    const quantizeIndex = (raw: number): number => {
      const clamped = clamp(Math.round(raw), 0, count - 1)
      if (frameStride <= 1) return clamped
      return clamp(Math.floor(clamped / frameStride) * frameStride, 0, count - 1)
    }

    // Directional prefetch (+ahead / -behind) + permanent keyframes — runs once ignited.
    // Window and cache are sized so the whole window fits in cache (no evict/re-decode thrash).
    let wantedSet = new Set<number>()
    let lastPostedKey = ""
    const requestWindow = (center: number) => {
      if (!ignitedRef.current) return
      const step = Math.max(1, frameStride)
      const ahead = liteMode ? 8 : isTouchOrMobile ? 10 : 14
      const behind = liteMode ? 4 : isTouchOrMobile ? 4 : 5
      const wanted: Array<{ index: number; cost: number }> = []
      const seen = new Set<number>()

      const nowMs = performance.now()
      for (const [idx, ts] of pendingRequests) {
        if (nowMs - ts > PENDING_TTL_MS) pendingRequests.delete(idx)
      }

      for (const kf of keyframeSet) {
        if (!frames.has(kf) && !pendingRequests.has(kf)) {
          seen.add(kf)
          wanted.push({ index: kf, cost: Math.abs(kf - center) * 0.5 })
        }
      }

      // Step in multiples of `step` from center so every requested index stays
      // aligned with quantizeIndex() at the current stride.
      const behindSteps = Math.ceil(behind / step)
      const aheadSteps = Math.ceil(ahead / step)
      for (let k = -behindSteps; k <= aheadSteps; k++) {
        const dist = k * step
        if (dist < -behind || dist > ahead) continue
        const at = center + dist * scrollDir
        if (at < 0 || at >= count || frames.has(at) || pendingRequests.has(at) || seen.has(at)) continue
        seen.add(at)
        const cost = dist < 0 ? -dist * 2.5 : dist
        wanted.push({ index: at, cost })
      }

      wanted.sort((a, b) => a.cost - b.cost)
      const list = wanted.slice(0, ahead + behind + 8).map((item) => item.index)
      wantedSet = new Set<number>(list)
      wantedSet.add(center)
      if (list.length === 0) {
        lastPostedKey = ""
        return
      }
      for (const idx of list) pendingRequests.set(idx, nowMs)

      const key = list.join(",")
      if (key === lastPostedKey) return
      lastPostedKey = key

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
      lastPostedKey = ""
      requestWindow(quantizeIndex(shownFrame))
    }

    const evict = (center: number) => {
      if (frames.size <= maxCacheFrames) return
      const evictable = [...frames.keys()]
        .filter((idx) => !keyframeSet.has(idx) && frames.get(idx) !== lastDrawnBitmap)
        .sort((a, b) => {
          // Drop frames outside the active prefetch window first, then the farthest.
          const aIn = wantedSet.has(a) ? 1 : 0
          const bIn = wantedSet.has(b) ? 1 : 0
          if (aIn !== bIn) return aIn - bIn
          return Math.abs(b - center) - Math.abs(a - center)
        })

      const toDrop = frames.size - maxCacheFrames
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
          // Re-trigger the shake on the wrapper without remounting the canvas
          // (a remounted canvas loses its backing store + 2D context).
          const el = shakeRef.current
          if (el) {
            el.classList.remove("impact-shake-6f")
            void el.offsetWidth
            el.classList.add("impact-shake-6f")
          }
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
      // Audio param writes (filter cutoff / bus gains) don't need to run per frame.
      const nowMs = performance.now()
      if (nowMs - lastAudioSyncMs >= 90) {
        lastAudioSyncMs = nowMs
        spaceAudio.syncScroll(idx, velocity)
      }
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

      // Speed-adaptive decode stride (never during the hero intro so it stays buttery).
      const targetVelocityFps = Math.abs(nextTarget - prevTargetFrame) / dtSec
      prevTargetFrame = nextTarget
      const gapNow = Math.abs(nextTarget - shownFrame)
      let nextStride = liteMode ? 2 : 1
      if (!liteMode && !introActive) {
        if (targetVelocityFps > 22 || gapNow > 28) nextStride = 2
        if (targetVelocityFps > 48 || gapNow > 70) nextStride = 3
      }
      frameStride = nextStride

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

      const effectiveMinDwell = skipActive
        ? 0
        : relaxedPacing
          ? Math.round(currentBeat.minDwellMs * 0.35)
          : isTouchOrMobile
            ? Math.round(currentBeat.minDwellMs * 0.85)
            : currentBeat.minDwellMs

      // Cap display progression to 36fps desktop / 30fps touch / 24fps relaxed so
      // free-scroll beats (poster arc, FAQ) never trigger a decode every rAF tick.
      const effectiveMaxFps = skipActive
        ? 240
        : relaxedPacing
          ? 30
          : Math.min(currentBeat.maxFrameRate, isTouchOrMobile ? 30 : 36)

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

      const frameChanged = index !== drawn || needsDraw
      if (frameChanged) draw()
      // Only notify subscribers on actual frame/limiter changes (or 10Hz while dwelling
      // at a beat boundary for the debug tuner) instead of every rAF tick.
      if (
        frameChanged ||
        limiterState !== lastTelemetryLimiter ||
        (holdingDwell && now - lastTelemetryMs >= 100)
      ) {
        lastTelemetryLimiter = limiterState
        lastTelemetryMs = now
        updateTelemetry(shownFrame, velocity, currentBeat, now - beatEnteredMs, limiterState)
      }
      if (ignitedRef.current && (index !== requested || frameStride !== requestedStride)) {
        requested = index
        requestedStride = frameStride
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

    // Defer layout reads into rAF so initial React mount incurs zero forced synchronous reflow
    let measureRaf = 0
    let lastBodyHeight = 0
    const scheduleMeasure = () => {
      if (measureRaf) return
      measureRaf = requestAnimationFrame(() => {
        measureRaf = 0
        const h = document.documentElement.scrollHeight
        if (h === lastBodyHeight) return
        lastBodyHeight = h
        measureSegments()
      })
    }
    const initRaf = requestAnimationFrame(() => {
      if (cancelled) return
      sizeCanvas(true)
      measureSegments()
      lastBodyHeight = document.documentElement.scrollHeight
      // Decode only frame 0 before ENTER so we never compete with SiteLoader; full worker starts on ignite
      decodeHere(0)
      if (ignitedRef.current) {
        requested = 0
        requestedStride = frameStride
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
            if (ignitedRef.current) scheduleMeasure()
          })
        : null
    bodyObserver?.observe(document.body)

    const onWindowResize = () => {
      measureSegments()
      lastBodyHeight = document.documentElement.scrollHeight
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
      if (measureRaf) cancelAnimationFrame(measureRaf)
      decodeQueue.length = 0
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
      <div ref={shakeRef} className="h-full w-full">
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

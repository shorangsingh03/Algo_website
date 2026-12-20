import { useEffect, useRef, useState } from "react"
import { MEDIA_CONFIG, SCENE_GRADES, type SceneKey } from "@/config/media"
import {
  HERO_INTRO_END_FRAME,
  KEYFRAME_INDICES,
  STORY_SECTORS,
  activeSet,
  emitFrameTelemetry,
  frameUrl,
  getFocusXForFrame,
  getSceneGradeForFrame,
  getSectorForFrame,
  isPortraitViewport,
  type FrameSet,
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
  const blob = await response.blob()
  const bitmap = await createImageBitmap(blob)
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

export default function FrameBackdrop({ ignited }: { ignited: boolean }) {
  const { liteMode } = useSiteExperience()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneLiftRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const activeSectorRef = useRef<string>("I")
  const activeSceneRef = useRef<SceneKey>("hero")
  const [activeRoman, setActiveRoman] = useState("I")
  const ignitedRef = useRef(ignited)
  const introStartMsRef = useRef<number | null>(null)
  const wakeRef = useRef<(() => void) | null>(null)

  const [ready, setReady] = useState(false)
  const [impactShake, setImpactShake] = useState(false)
  const [setId, setSetId] = useState<FrameSet["id"]>(() => activeSet(liteMode).id)

  useEffect(() => {
    ignitedRef.current = ignited
    if (ignited && introStartMsRef.current === null) {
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
    let lastImpact = false
    let needsDraw = false
    let requested = -1
    let scrollDir = 1
    let lastScrollY = window.scrollY
    let firstFrame = false
    let lastDrawnBitmap: ImageBitmap | null = null
    let segments: AnchorSegment[] = []
    let lastCanvasCssW = 0
    let lastCanvasCssH = 0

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
        rafId = requestAnimationFrame(tick)
      }
    }
    wakeRef.current = wake

    const store = (index: number, bitmap: ImageBitmap) => {
      if (cancelled) {
        bitmap.close()
        return
      }
      const previous = frames.get(index)
      if (previous && previous !== lastDrawnBitmap) previous.close()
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
        .then((response) => (response.ok ? response.blob() : null))
        .then(async (blob) => {
          if (!blob || cancelled) return
          const bitmap = await createImageBitmap(blob)
          store(index, bitmap)
        })
        .catch(() => {})
    }

    // Ignore height-only shifts < 140px when width is unchanged (Chrome toolbar show/hide -> zero black strips)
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
        const rawT = (elapsed - 950) / 1850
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

    // Velocity- & direction-aware prefetch (+40 ahead, -15 behind) + permanent 8 keyframes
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

    // Strict <= 60 decoded bitmap cap (never evict permanent 8 keyframes or lastDrawnBitmap)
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
        if (bmp) {
          frames.delete(idx)
          bmp.close()
        }
      }
    }

    // NEVER BLANK OR GREY: exact -> nearest decoded bitmap (incl. 8 keyframes) -> lastDrawnBitmap
    const findNearest = (index: number): ImageBitmap | null => {
      const exact = frames.get(index)
      if (exact) return exact
      let best: ImageBitmap | null = null
      let bestDist = Infinity
      for (const [k, bmp] of frames.entries()) {
        const d = Math.abs(k - index)
        if (d < bestDist) {
          bestDist = d
          best = bmp
        }
      }
      return best ?? lastDrawnBitmap
    }

    const draw = () => {
      needsDraw = false
      const index = quantizeIndex(shownFrame)
      const frame = findNearest(index)
      if (!frame) return
      const cw = canvas.width
      const ch = canvas.height
      const iw = frame.width
      const ih = frame.height
      if (!cw || !ch || !iw || !ih) return

      const scale = Math.max(cw / iw, ch / ih)
      const drawW = iw * scale
      const drawH = ih * scale

      const focusX =
        set.id === "landscape" && isTouchOrMobile ? getFocusXForFrame(index) : 0.5
      const ox = (cw - drawW) * focusX
      const oy = (ch - drawH) * 0.5

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = liteMode ? "low" : "medium"
      ctx.drawImage(frame, ox, oy, drawW, drawH)
      lastDrawnBitmap = frame
      drawn = index
    }

    const applySceneLift = (key: SceneKey) => {
      const grade = SCENE_GRADES[key]
      if (sceneLiftRef.current) {
        sceneLiftRef.current.style.backgroundColor = grade.liftColor
        sceneLiftRef.current.style.opacity = String(grade.liftOpacity)
      }
      document.documentElement.style.setProperty("--torch-rgb", grade.torchRgb)
    }

    applySceneLift("hero")

    const updateTelemetry = (frameFloat: number, velocity: number) => {
      const idx = clamp(Math.round(frameFloat), 0, count - 1)
      const progress = idx / Math.max(1, count - 1)
      const sector = getSectorForFrame(idx)
      const grade = getSceneGradeForFrame(idx)

      if (sector.roman !== activeSectorRef.current) {
        activeSectorRef.current = sector.roman
        setActiveRoman(sector.roman)
      }
      if (grade.key !== activeSceneRef.current) {
        activeSceneRef.current = grade.key
        applySceneLift(grade.key)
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

      if (isImpact !== lastImpact) {
        lastImpact = isImpact
        setImpactShake(isImpact && !reduceMotion && !liteMode)
      }

      emitFrameTelemetry({
        frame: idx,
        progress,
        velocity,
        isLetterbox,
        isImpact,
        nearSeam,
        sceneKey: grade.key,
        sceneGrade: grade,
      })
      spaceAudio.syncScroll(idx, velocity)
    }

    const tick = () => {
      if (cancelled || document.hidden) {
        rafId = 0
        return
      }

      const { frame: nextTarget, introActive } = computeScrollFrame()
      targetFrame = nextTarget
      const diff = targetFrame - shownFrame
      const gap = Math.abs(diff)
      const factor = window.scrollY < 16 ? 0.18 : Math.min(0.28, 0.11 + (gap / count) * 1.8)
      let stepDelta = diff * factor

      // Cap frame jump per rAF on phones so fast flicks glide cleanly instead of tearing
      if (isTouchOrMobile && !introActive) {
        const maxJump = 2.6
        stepDelta = clamp(stepDelta, -maxJump, maxJump)
      }

      shownFrame += stepDelta
      if (Math.abs(targetFrame - shownFrame) < 0.03) shownFrame = targetFrame

      const velocity = Math.abs(shownFrame - prevShown)
      prevShown = shownFrame

      const index = quantizeIndex(shownFrame)
      if (index !== drawn || needsDraw) {
        draw()
        updateTelemetry(shownFrame, velocity)
      }
      if (index !== requested) {
        requested = index
        requestWindow(index)
        evict(index)
      }

      // Stop rAF when settled & idle (battery + heat savings)
      const settled =
        !introActive && Math.abs(targetFrame - shownFrame) < 0.03 && velocity < 0.001 && !needsDraw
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
      window.removeEventListener("resize", onWindowResize)
      document.removeEventListener("visibilitychange", onVisibility)
      wrapperObserver?.disconnect()
      bodyObserver?.disconnect()
      if (worker) {
        worker.onmessage = null
        worker.terminate()
      }
      if (workerUrl) URL.revokeObjectURL(workerUrl)
      for (const frame of frames.values()) frame.close()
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
      <canvas
        ref={canvasRef}
        className={`h-full w-full ${impactShake ? "impact-tremor scale-[1.015]" : ""}`}
        style={{ opacity: ready ? 1 : 0, transition: "opacity 0.6s ease" }}
      />

      <div
        ref={sceneLiftRef}
        className="absolute inset-0 transition-colors duration-700"
        style={{
          backgroundColor: SCENE_GRADES.hero.liftColor,
          mixBlendMode: "screen",
        }}
      />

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
                className={`font-mono-hud px-1.5 py-0.5 text-[11px] leading-none transition-colors ${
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

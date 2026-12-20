import { useEffect, useRef, useState } from "react"
import { MEDIA_CONFIG, SCENE_GRADES, type SceneKey } from "@/config/media"
import {
  HERO_INTRO_END_FRAME,
  LANDSCAPE,
  PORTRAIT,
  STORY_SECTORS,
  emitFrameTelemetry,
  frameUrl,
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
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneLiftRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const activeSectorRef = useRef<string>("I")
  const activeSceneRef = useRef<SceneKey>("hero")
  const [activeRoman, setActiveRoman] = useState("I")
  const ignitedRef = useRef(ignited)
  const introStartMsRef = useRef<number | null>(null)

  const [ready, setReady] = useState(false)
  const [impactShake, setImpactShake] = useState(false)
  const [portrait, setPortrait] = useState<boolean>(() => isPortraitViewport())

  useEffect(() => {
    ignitedRef.current = ignited
    if (ignited && introStartMsRef.current === null) {
      // Crossfade into frames 0 -> 54 synced with the 2.8s ENTER bloom
      introStartMsRef.current = performance.now()
    }
  }, [ignited])

  useEffect(() => {
    const onResize = () => setPortrait(isPortraitViewport())
    window.addEventListener("resize", onResize, { passive: true })
    window.addEventListener("orientationchange", onResize, { passive: true })
    return () => {
      window.removeEventListener("resize", onResize)
      window.removeEventListener("orientationchange", onResize)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { alpha: false })
    if (!canvas || !ctx) return

    const set: FrameSet = portrait ? PORTRAIT : LANDSCAPE
    const count = set.count
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const isMobile = portrait || window.innerWidth < 820
    const dprCap = liteMode ? 1.0 : isMobile ? 1.5 : 2.0

    let cancelled = false
    let targetFrame = 0
    let shownFrame = 0
    let prevShown = 0
    let drawn = -1
    let rafId = 0
    let lastImpact = false
    let needsDraw = false
    let requested = -1
    let firstFrame = false
    let lastDrawnBitmap: ImageBitmap | null = null
    let segments: AnchorSegment[] = []

    const frames = new Map<number, ImageBitmap>()

    let worker: Worker | null = null
    let workerUrl = ""
    try {
      workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }))
      worker = new Worker(workerUrl)
    } catch {
      worker = null
    }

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

    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap)
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.round((rect.width || window.innerWidth) * dpr))
      const height = Math.max(1, Math.round((rect.height || window.innerHeight) * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        ctx.fillStyle = "#050505"
        ctx.fillRect(0, 0, width, height)
        drawn = -1
        needsDraw = true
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

    const computeScrollFrame = (): number => {
      const vh = window.innerHeight
      const scrollY = window.scrollY
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh)

      // Opening sequence: plays frames 0 -> 54 smoothly after ENTER click
      if (scrollY < 16) {
        if (!ignitedRef.current) return 0
        if (reduceMotion) return HERO_INTRO_END_FRAME
        const elapsed = performance.now() - (introStartMsRef.current ?? performance.now())
        // Wait 950ms for diffraction star + bloom to crest, then play 0 -> 54 over 1.85s
        const t = clamp((elapsed - 950) / 1850, 0, 1)
        const eased = 1 - Math.pow(1 - t, 2.2)
        return eased * HERO_INTRO_END_FRAME
      }

      if (segments.length === 0) {
        return clamp(scrollY / maxScroll, 0, 1) * (count - 1)
      }

      const probe = scrollY + vh * 0.42
      if (probe <= segments[0].top) return Math.max(HERO_INTRO_END_FRAME, segments[0].startFrame)

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]
        if (probe >= seg.top && probe <= seg.bottom) {
          const localT = clamp((probe - seg.top) / Math.max(1, seg.bottom - seg.top), 0, 1)
          const effectiveStart = i === 0 ? Math.max(seg.startFrame, HERO_INTRO_END_FRAME) : seg.startFrame
          return effectiveStart + (seg.endFrame - effectiveStart) * localT
        }
        if (i < segments.length - 1) {
          const next = segments[i + 1]
          if (probe > seg.bottom && probe < next.top) {
            const gapT = clamp((probe - seg.bottom) / Math.max(1, next.top - seg.bottom), 0, 1)
            return seg.endFrame + (next.startFrame - seg.endFrame) * gapT
          }
        }
      }

      return segments[segments.length - 1].endFrame
    }

    const quantizeIndex = (raw: number): number => {
      const clamped = clamp(Math.round(raw), 0, count - 1)
      return liteMode ? clamped & ~1 : clamped
    }

    const requestWindow = (center: number) => {
      const step = liteMode ? 2 : 1
      const ahead = liteMode ? 28 : 34
      const behind = liteMode ? 12 : 16
      const wanted: Array<{ index: number; cost: number }> = []
      for (let offset = -behind; offset <= ahead; offset += step) {
        const at = center + offset
        if (at < 0 || at >= count || frames.has(at)) continue
        const cost = offset < 0 ? -offset * 2.2 : offset
        wanted.push({ index: at, cost })
      }
      wanted.sort((a, b) => a.cost - b.cost)
      const list = wanted.slice(0, 44).map((item) => item.index)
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

    const evict = (center: number) => {
      const keep = liteMode ? 36 : isMobile ? 42 : 56
      if (frames.size <= keep) return
      const ordered = [...frames.keys()].sort((a, b) => Math.abs(a - center) - Math.abs(b - center))
      for (const index of ordered.slice(keep)) {
        const frame = frames.get(index)
        if (frame && frame !== lastDrawnBitmap) {
          frames.delete(index)
          frame.close()
        }
      }
    }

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
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = liteMode ? "low" : "medium"
      ctx.drawImage(frame, (cw - iw * scale) * 0.5, (ch - ih * scale) * 0.5, iw * scale, ih * scale)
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
      targetFrame = computeScrollFrame()
      const gap = Math.abs(targetFrame - shownFrame)
      const factor = window.scrollY < 16 ? 0.18 : Math.min(0.28, 0.11 + (gap / count) * 1.8)
      shownFrame += (targetFrame - shownFrame) * factor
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
      rafId = requestAnimationFrame(tick)
    }

    const startLoop = () => {
      if (!cancelled && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick)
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
        startLoop()
      }
    }

    sizeCanvas()
    measureSegments()

    const onResize = () => {
      measureSegments()
      sizeCanvas()
      draw()
    }

    window.addEventListener("resize", onResize, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)
    const pageObserver =
      typeof ResizeObserver === "function" ? new ResizeObserver(measureSegments) : null
    pageObserver?.observe(document.body)

    requested = 0
    requestWindow(0)
    startLoop()

    return () => {
      cancelled = true
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onVisibility)
      pageObserver?.disconnect()
      if (worker) {
        worker.onmessage = null
        worker.terminate()
      }
      if (workerUrl) URL.revokeObjectURL(workerUrl)
      for (const frame of frames.values()) frame.close()
      frames.clear()
      lastDrawnBitmap = null
    }
  }, [portrait, liteMode])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050505]"
    >
      {/* Full 100% source brightness — ZERO CSS filter on canvas */}
      <canvas
        ref={canvasRef}
        className={`h-full w-full ${impactShake ? "impact-tremor scale-[1.015]" : ""}`}
        style={{ opacity: ready ? 1 : 0, transition: "opacity 0.75s ease" }}
      />

      {/* Cheap additive per-scene exposure lift (screen blend, zero darkness) */}
      <div
        ref={sceneLiftRef}
        className="absolute inset-0 transition-colors duration-700"
        style={{
          backgroundColor: SCENE_GRADES.hero.liftColor,
          mixBlendMode: "screen",
        }}
      />

      {/* Subtle edge-only vignette strictly capped at 20% opacity (center 100% clear) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 84% 80% at 50% 50%, rgba(5,5,5,0) 58%, rgba(5,5,5,0.20) 100%)",
        }}
      />

      {/* Readable Right Chapter Progress Rail (I..VI, min 11px mono) */}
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
        <div className="h-20 w-px overflow-hidden bg-starlight/16">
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
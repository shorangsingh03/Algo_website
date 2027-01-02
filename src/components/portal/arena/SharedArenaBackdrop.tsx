import { useEffect, useRef, useState } from "react"
import type { SharedArenaContent } from "@/content/events/arenaTypes"
import { PORTAL_TEXT_V3 } from "@/components/portal/arena/portalFlags"
import { getPortalChapterGrade } from "@/components/portal/arena/portalSceneGrade"

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

const ARENA_WORKER_SRC = `
let queue = []
let inFlight = new Set()
let active = 0
let base = ""
let count = 0

const pump = () => {
  while (active < 6 && queue.length > 0) {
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
  const path = base + String(index + 1).padStart(3, "0") + ".webp"
  const res = await fetch(path)
  if (!res.ok) return
  const ct = res.headers.get("content-type") || ""
  if (ct && !ct.startsWith("image/")) return
  const blob = await res.blob()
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
    count = data.count
  }
  if (data.append) {
    for (const i of data.indices) {
      if (i >= 0 && i < count && !inFlight.has(i) && !queue.includes(i)) {
        queue.push(i)
      }
    }
  } else {
    queue = data.indices.filter((i) => i >= 0 && i < count && !inFlight.has(i))
  }
  pump()
}
`

interface Segment {
  id: string
  top: number
  bottom: number
  startFrame: number
  endFrame: number
}

interface ResolvedSequence {
  available: boolean
  desktopPath: string
  portraitPath: string
  litePath: string
  frameCount: number
  introEndFrame: number
  chapterRanges?: Record<string, { startFrame: number; endFrame: number }>
}

export type ArenaIntroPhase = "idle" | "entering" | "docked"

export default function SharedArenaBackdrop({
  arena,
  activeChapterId,
  ignited,
  skipIntroSignal = 0,
  liteMode = false,
  onActiveBeatChange,
  onProgressChange,
  onIntroPhaseChange,
  onIntroProgress,
  onFrameChange,
  onVelocityChange,
  onReady,
}: {
  arena: SharedArenaContent
  activeChapterId?: string
  ignited: boolean
  skipIntroSignal?: number
  liteMode?: boolean
  onActiveBeatChange: (beatId: string, direction: 1 | -1) => void
  onProgressChange?: (progress: number) => void
  onIntroPhaseChange?: (phase: ArenaIntroPhase) => void
  onIntroProgress?: (progress: number) => void
  onFrameChange?: (frame: number, total: number) => void
  onVelocityChange?: (velocity: number) => void
  onReady?: () => void
}) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hasFrame, setHasFrame] = useState(false)
  const [isPortrait, setIsPortrait] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 820 && window.innerHeight > window.innerWidth,
  )
  const [sequence, setSequence] = useState<ResolvedSequence>(() => ({
    available: false,
    desktopPath: arena.desktopFramesPath,
    portraitPath: arena.portraitFramesPath,
    litePath: arena.liteFramesPath,
    frameCount: arena.frameCount,
    introEndFrame: arena.heroIntroEndFrame,
  }))

  const ignitedRef = useRef(ignited)
  const introStartMsRef = useRef<number | null>(null)
  const introDoneRef = useRef(false)
  const introPhaseRef = useRef<ArenaIntroPhase>("idle")
  const wakeRef = useRef<(() => void) | null>(null)
  const chapterGrade = getPortalChapterGrade(arena.slug, activeChapterId ?? arena.chapters[0]?.id ?? "overview")
  const exposureLiftRef = useRef<number>(PORTAL_TEXT_V3 ? chapterGrade.exposureLift : 0)

  useEffect(() => {
    const nextLift = PORTAL_TEXT_V3 ? chapterGrade.exposureLift : 0
    if (exposureLiftRef.current !== nextLift) {
      exposureLiftRef.current = nextLift
      wakeRef.current?.()
    }
  }, [chapterGrade.exposureLift])

  const onBeatRef = useRef(onActiveBeatChange)
  onBeatRef.current = onActiveBeatChange
  const onProgRef = useRef(onProgressChange)
  onProgRef.current = onProgressChange
  const onIntroPhaseRef = useRef(onIntroPhaseChange)
  onIntroPhaseRef.current = onIntroPhaseChange
  const onIntroProgRef = useRef(onIntroProgress)
  onIntroProgRef.current = onIntroProgress
  const onFrameRef = useRef(onFrameChange)
  onFrameRef.current = onFrameChange
  const onVelRef = useRef(onVelocityChange)
  onVelRef.current = onVelocityChange
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  // Reset intro & probe manifest.json cleanly when arena changes
  useEffect(() => {
    let active = true
    setHasFrame(false)
    introStartMsRef.current = null
    introDoneRef.current = false
    introPhaseRef.current = "idle"
    const probe = async () => {
      try {
        const res = await fetch(arena.manifestUrl)
        if (!res.ok) {
          if (active) onReadyRef.current?.()
          return
        }
        const manifest = (await res.json()) as {
          frameCount?: number
          heroIntroEndFrame?: number
          chapterRanges?: Record<string, { startFrame: number; endFrame: number }>
          desktopPath?: string
          portraitPath?: string
          litePath?: string
        }
        if (!active || !manifest.frameCount || manifest.frameCount < 12) {
          if (active) onReadyRef.current?.()
          return
        }
        setSequence({
          available: true,
          desktopPath: manifest.desktopPath || arena.desktopFramesPath,
          portraitPath: manifest.portraitPath || arena.portraitFramesPath,
          litePath: manifest.litePath || arena.liteFramesPath,
          frameCount: manifest.frameCount,
          introEndFrame: clamp(
            manifest.heroIntroEndFrame ?? arena.heroIntroEndFrame,
            12,
            manifest.frameCount - 1,
          ),
          chapterRanges: manifest.chapterRanges,
        })
      } catch {
        if (active) onReadyRef.current?.()
      }
    }
    void probe()
    return () => {
      active = false
    }
  }, [arena])

  useEffect(() => {
    ignitedRef.current = ignited
    if (ignited && introStartMsRef.current === null) {
      introStartMsRef.current = performance.now()
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
      if (reduceMotion || liteMode || !sequence.available) {
        introDoneRef.current = true
        introPhaseRef.current = "docked"
        onIntroPhaseRef.current?.("docked")
        onIntroProgRef.current?.(1)
      } else {
        introDoneRef.current = false
        introPhaseRef.current = "entering"
        onIntroPhaseRef.current?.("entering")
      }
    }
    wakeRef.current?.()
  }, [ignited, liteMode, sequence.available])

  useEffect(() => {
    if (skipIntroSignal <= 0) return
    if (!introDoneRef.current) {
      introDoneRef.current = true
      introPhaseRef.current = "docked"
      onIntroPhaseRef.current?.("docked")
      onIntroProgRef.current?.(1)
      wakeRef.current?.()
    }
  }, [skipIntroSignal])

  useEffect(() => {
    const check = () => setIsPortrait(window.innerWidth <= 820 && window.innerHeight > window.innerWidth)
    window.addEventListener("resize", check, { passive: true })
    window.addEventListener("orientationchange", check, { passive: true })
    return () => {
      window.removeEventListener("resize", check)
      window.removeEventListener("orientationchange", check)
    }
  }, [])

  // Scroll + canvas engine (tracks active chapter even in ambient mode!)
  useEffect(() => {
    const wrapper = wrapperRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { alpha: false, desynchronized: true })
    if (!wrapper || !canvas || !ctx) return

    const count = Math.max(1, sequence.frameCount)
    const introEnd = clamp(sequence.introEndFrame, 0, count - 1)
    const introDurMs = Math.max(1200, arena.heroIntroDurationMs || 2400)
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const relPath = liteMode
      ? sequence.litePath
      : isPortrait
        ? sequence.portraitPath
        : sequence.desktopPath
    const baseUrl = new URL(relPath, window.location.href).href

    const isTouch = window.innerWidth <= 820 || (window.matchMedia?.("(pointer: coarse)").matches ?? false)
    const dprCap = liteMode ? 1.0 : isTouch ? 1.3 : 1.65
    const enableBlend = sequence.available && !liteMode && !reduceMotion

    const anchorCount = liteMode ? 8 : 14
    const anchorSet = new Set<number>()
    for (let i = 0; i < anchorCount; i++) {
      anchorSet.add(clamp(Math.round((i / Math.max(1, anchorCount - 1)) * (count - 1)), 0, count - 1))
    }

    let cancelled = false
    let rafId = 0
    let targetFrame = 0
    let shownFrame = 0
    let prevShown = 0
    let drawnKey = -1
    let drawnLift = -1
    let requested = -1
    let needsDraw = false
    let scrollDir: 1 | -1 = 1
    let lastScrollY = window.scrollY
    let firstFrameLoaded = false
    let lastDrawnBitmap: ImageBitmap | null = null
    let activeChapterIdx = 0
    let lastTickMs = 0
    let segments: Segment[] = []
    let lastCssW = 0
    let lastCssH = 0

    const frames = new Map<number, ImageBitmap>()

    let worker: Worker | null = null
    let workerUrl = ""
    if (sequence.available) {
      try {
        workerUrl = URL.createObjectURL(new Blob([ARENA_WORKER_SRC], { type: "text/javascript" }))
        worker = new Worker(workerUrl)
        worker.onmessage = (e: MessageEvent<{ index: number; bitmap: ImageBitmap }>) => {
          store(e.data.index, e.data.bitmap)
        }
        worker.onerror = () => {
          try {
            worker?.terminate()
          } catch {
            // ignore
          }
          worker = null
        }
      } catch {
        worker = null
      }
    }

    const wake = () => {
      if (!cancelled && !document.hidden && !rafId) {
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
      const prev = frames.get(index)
      if (prev && prev !== lastDrawnBitmap) {
        try {
          prev.close()
        } catch {
          // ignore
        }
      }
      frames.set(index, bitmap)
      evict(clamp(Math.round(shownFrame), 0, count - 1))
      needsDraw = true
      if (!firstFrameLoaded) {
        firstFrameLoaded = true
        setHasFrame(true)
        onReadyRef.current?.()
      }
      wake()
    }

    const decodeDirect = (index: number) => {
      if (!sequence.available) return
      const url = `${baseUrl}${String(index + 1).padStart(3, "0")}.webp`
      void fetch(url)
        .then((res) => (res.ok && (res.headers.get("content-type") || "").startsWith("image/") ? res.blob() : null))
        .then(async (blob) => {
          if (!blob || blob.size < 64 || cancelled) return
          const bmp = await createImageBitmap(blob)
          store(index, bmp)
        })
        .catch(() => {})
    }

    const sizeCanvas = (force = false) => {
      const rect = wrapper.getBoundingClientRect()
      const cssW = Math.max(1, Math.round(rect.width || window.innerWidth))
      const cssH = Math.max(1, Math.round(rect.height || window.innerHeight))
      if (!force && lastCssW > 0 && cssW === lastCssW && Math.abs(cssH - lastCssH) < 120) return
      lastCssW = cssW
      lastCssH = cssH

      const dpr = Math.min(window.devicePixelRatio || 1, dprCap)
      const w = Math.max(1, Math.round(cssW * dpr))
      const h = Math.max(1, Math.round(cssH * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        if (!lastDrawnBitmap) {
          ctx.fillStyle = "#050505"
          ctx.fillRect(0, 0, w, h)
        }
        drawnKey = -1
        needsDraw = true
        if (sequence.available) draw()
      }
    }

    const measureSegments = () => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>("[data-arena-start][data-arena-end]"),
      )
      const ratio = count / Math.max(1, arena.frameCount)
      segments = nodes
        .map((el) => {
          const r = el.getBoundingClientRect()
          const top = r.top + window.scrollY
          const id = el.dataset.arenaBeat || el.id || ""
          const manifestRange = sequence.chapterRanges?.[id]
          const rawStart = Number(el.dataset.arenaStart ?? 0)
          const rawEnd = Number(el.dataset.arenaEnd ?? arena.frameCount - 1)
          const startFrame = manifestRange
            ? clamp(manifestRange.startFrame, 0, count - 1)
            : clamp(Math.round(rawStart * ratio), 0, count - 1)
          const endFrame = manifestRange
            ? clamp(manifestRange.endFrame, startFrame, count - 1)
            : clamp(Math.round(rawEnd * ratio), startFrame, count - 1)
          return {
            id,
            top,
            bottom: top + Math.max(r.height, 1),
            startFrame,
            endFrame,
          }
        })
        .sort((a, b) => a.top - b.top)
    }

    const finishIntro = () => {
      if (introDoneRef.current) return
      introDoneRef.current = true
      if (introPhaseRef.current !== "docked") {
        introPhaseRef.current = "docked"
        onIntroPhaseRef.current?.("docked")
        onIntroProgRef.current?.(1)
      }
    }

    const computeScrollState = (now: number): { frame: number; introActive: boolean } => {
      const vh = window.innerHeight
      const sy = window.scrollY
      const maxS = Math.max(1, document.documentElement.scrollHeight - vh)

      if (sy < 14) {
        if (!ignitedRef.current) return { frame: 0, introActive: false }
        if (introDoneRef.current || reduceMotion || liteMode || !sequence.available) {
          finishIntro()
          return { frame: introEnd, introActive: false }
        }
        const elapsed = now - (introStartMsRef.current ?? now)
        const rawT = clamp(elapsed / introDurMs, 0, 1)
        const eased = 1 - Math.pow(1 - rawT, 2.5)
        onIntroProgRef.current?.(rawT)
        if (rawT >= 1) {
          finishIntro()
          return { frame: introEnd, introActive: false }
        }
        return { frame: eased * introEnd, introActive: true }
      }

      if (ignitedRef.current && !introDoneRef.current) finishIntro()
      if (segments.length === 0) {
        return { frame: clamp(sy / maxS, 0, 1) * (count - 1), introActive: false }
      }

      const scrollRatio = clamp(sy / maxS, 0, 1)
      const probe = sy + vh * scrollRatio
      if (probe <= segments[0].top) {
        return { frame: Math.max(introEnd, segments[0].startFrame), introActive: false }
      }
      for (let i = 0; i < segments.length; i++) {
        const s = segments[i]
        if (probe >= s.top && probe <= s.bottom) {
          const t = clamp((probe - s.top) / Math.max(1, s.bottom - s.top), 0, 1)
          const effStart = i === 0 ? Math.max(s.startFrame, introEnd) : s.startFrame
          return { frame: effStart + (s.endFrame - effStart) * t, introActive: false }
        }
        if (i < segments.length - 1) {
          const n = segments[i + 1]
          if (probe > s.bottom && probe < n.top) {
            const t = clamp((probe - s.bottom) / Math.max(1, n.top - s.bottom), 0, 1)
            return { frame: s.endFrame + (n.startFrame - s.endFrame) * t, introActive: false }
          }
        }
      }
      return { frame: segments[segments.length - 1].endFrame, introActive: false }
    }

    const requestWindow = (center: number) => {
      if (!sequence.available) return
      const wanted: Array<{ idx: number; cost: number }> = []
      const seen = new Set<number>()
      const behind = liteMode ? -6 : isTouch ? -6 : -14
      const ahead = liteMode ? 18 : isTouch ? 24 : 52
      for (const a of anchorSet) {
        if (!frames.has(a) && !seen.has(a)) {
          seen.add(a)
          wanted.push({ idx: a, cost: -180 + Math.abs(a - center) * 0.2 })
        }
      }
      for (let d = behind; d <= ahead; d++) {
        const at = center + d * scrollDir
        if (at < 0 || at >= count || frames.has(at) || seen.has(at)) continue
        seen.add(at)
        wanted.push({ idx: at, cost: d < 0 ? -d * 2.2 : d })
      }
      wanted.sort((a, b) => a.cost - b.cost)
      const batchMax = liteMode ? 22 : isTouch ? 28 : 56
      const list = wanted.slice(0, batchMax).map((x) => x.idx)
      if (list.length === 0) return
      if (worker) worker.postMessage({ base: baseUrl, count, indices: list, append: false })
      else for (const i of list) decodeDirect(i)
    }

    const evict = (center: number) => {
      const maxCap = liteMode ? 32 : isTouch ? 42 : 88
      if (frames.size <= maxCap) return
      const dropList = [...frames.keys()]
        .filter((idx) => !anchorSet.has(idx) && frames.get(idx) !== lastDrawnBitmap)
        .sort((a, b) => Math.abs(b - center) - Math.abs(a - center))
      const toDrop = frames.size - maxCap
      for (let i = 0; i < Math.min(toDrop, dropList.length); i++) {
        const idx = dropList[i]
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

    const resolveFrame = (index: number): ImageBitmap | null => {
      const exact = frames.get(index)
      if (exact && exact.width >= 16) return exact
      let best: ImageBitmap | null = null
      let bestDist = Infinity
      for (const [k, bmp] of frames.entries()) {
        if (!bmp || bmp.width < 16) continue
        const d = Math.abs(k - index)
        if (d < bestDist) {
          bestDist = d
          best = bmp
        }
      }
      return best ?? lastDrawnBitmap
    }

    const drawBitmapCover = (bmp: ImageBitmap, cw: number, ch: number) => {
      const scale = Math.max(cw / bmp.width, ch / bmp.height)
      const dw = Math.ceil(bmp.width * scale)
      const dh = Math.ceil(bmp.height * scale)
      const ox = Math.floor((cw - dw) * 0.5)
      const oy = Math.floor((ch - dh) * 0.5)
      ctx.drawImage(bmp, ox, oy, dw, dh)
    }

    const draw = () => {
      needsDraw = false
      const cw = canvas.width
      const ch = canvas.height
      if (!cw || !ch) return
      const clampedF = clamp(shownFrame, 0, count - 1)
      const idxA = Math.floor(clampedF)
      const idxB = Math.min(count - 1, idxA + 1)
      const frac = clampedF - idxA
      const bmpA = resolveFrame(idxA)
      if (!bmpA) return
      try {
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = liteMode ? "low" : isTouch ? "medium" : "high"
        ctx.globalAlpha = 1
        drawBitmapCover(bmpA, cw, ch)
        if (enableBlend && frac > 0.02 && frac < 0.98 && idxB !== idxA) {
          const bmpB = frames.get(idxB)
          if (bmpB && bmpB.width >= 16 && bmpB !== bmpA) {
            ctx.globalAlpha = frac
            drawBitmapCover(bmpB, cw, ch)
            ctx.globalAlpha = 1
          }
        }
        const lift = PORTAL_TEXT_V3 ? exposureLiftRef.current : 0
        if (lift > 0.01) {
          ctx.globalCompositeOperation = "screen"
          ctx.globalAlpha = lift
          drawBitmapCover(bmpA, cw, ch)
          ctx.globalCompositeOperation = "source-over"
          ctx.globalAlpha = 1
        }
        lastDrawnBitmap = bmpA
        drawnKey = enableBlend ? Math.round(clampedF * 16) : Math.round(clampedF)
      } catch {
        ctx.globalCompositeOperation = "source-over"
        ctx.globalAlpha = 1
      }
    }

    const tick = (now: number) => {
      if (cancelled || document.hidden) {
        rafId = 0
        return
      }
      const next = computeScrollState(now)
      targetFrame = clamp(next.frame, 0, count - 1)

      const dt = lastTickMs > 0 ? clamp((now - lastTickMs) / 1000, 0.001, 0.05) : 0.016
      lastTickMs = now

      const diff = targetFrame - shownFrame
      const dampSpeed = next.introActive
        ? 11.0
        : reduceMotion || liteMode
          ? 18.0
          : 13.5 + Math.min(6.0, (Math.abs(diff) / count) * 20.0)
      const alpha = 1 - Math.exp(-dt * dampSpeed)
      shownFrame = clamp(shownFrame + diff * alpha, 0, count - 1)
      if (!next.introActive && Math.abs(targetFrame - shownFrame) < 0.04) {
        shownFrame = targetFrame
      }

      if (segments.length > 0) {
        const displayIdx = clamp(Math.round(shownFrame), 0, count - 1)
        let frameChapterIdx = activeChapterIdx
        for (let i = 0; i < segments.length; i++) {
          if (displayIdx >= segments[i].startFrame && displayIdx <= segments[i].endFrame) {
            frameChapterIdx = i
            break
          }
        }
        if (frameChapterIdx !== activeChapterIdx) {
          const dir: 1 | -1 = frameChapterIdx > activeChapterIdx ? 1 : -1
          activeChapterIdx = frameChapterIdx
          onBeatRef.current(segments[frameChapterIdx].id, dir)
        }
      }

      const velocity = Math.abs(shownFrame - prevShown)
      prevShown = shownFrame
      if (velocity > 0.03) onVelRef.current?.(velocity)

      const idx = clamp(Math.round(shownFrame), 0, count - 1)
      const nextDrawKey = enableBlend ? Math.round(shownFrame * 16) : idx
      const curLift = PORTAL_TEXT_V3 ? exposureLiftRef.current : 0
      if (nextDrawKey !== drawnKey || curLift !== drawnLift || needsDraw) {
        drawnLift = curLift
        if (sequence.available) draw()
        else drawnKey = nextDrawKey
        onProgRef.current?.(shownFrame / Math.max(1, count - 1))
        onFrameRef.current?.(clamp(idx + 1, 1, count), count)
      }

      if (sequence.available && idx !== requested) {
        requested = idx
        requestWindow(idx)
        evict(idx)
      }

      if (!next.introActive && Math.abs(targetFrame - shownFrame) < 0.04 && !needsDraw) {
        lastTickMs = 0
        rafId = 0
      } else {
        rafId = requestAnimationFrame(tick)
      }
    }

    // Time-normalized silky desktop wheel inertia (identical feel at 60Hz, 120Hz & 144Hz!)
    let wheelTargetY = window.scrollY
    let wheelCurrentY = window.scrollY
    let wheelRaf = 0
    let wheelLastMs = 0
    let wheelActive = false

    const stepWheel = (now: number) => {
      if (cancelled || !wheelActive) {
        wheelRaf = 0
        wheelLastMs = 0
        return
      }
      const dt = wheelLastMs > 0 ? clamp((now - wheelLastMs) / 1000, 0.001, 0.05) : 0.016
      wheelLastMs = now
      const delta = wheelTargetY - wheelCurrentY
      if (Math.abs(delta) < 0.5) {
        wheelCurrentY = wheelTargetY
        window.scrollTo(0, Math.round(wheelTargetY))
        wheelActive = false
        wheelRaf = 0
        wheelLastMs = 0
        return
      }
      const easeAlpha = 1 - Math.exp(-dt * 11.5)
      wheelCurrentY += delta * easeAlpha
      window.scrollTo(0, wheelCurrentY)
      wheelRaf = requestAnimationFrame(stepWheel)
    }

    const cancelWheelInertia = () => {
      wheelActive = false
      wheelLastMs = 0
      if (wheelRaf) {
        cancelAnimationFrame(wheelRaf)
        wheelRaf = 0
      }
      wheelTargetY = window.scrollY
      wheelCurrentY = window.scrollY
    }

    const canScrollInner = (node: HTMLElement | null, deltaY: number): boolean => {
      let cur = node
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const style = window.getComputedStyle(cur)
        const oy = style.overflowY
        if ((oy === "auto" || oy === "scroll") && cur.scrollHeight > cur.clientHeight + 2) {
          if (deltaY > 0 && cur.scrollTop + cur.clientHeight < cur.scrollHeight - 2) return true
          if (deltaY < 0 && cur.scrollTop > 2) return true
        }
        cur = cur.parentElement
      }
      return false
    }

    const onWheel = (e: WheelEvent) => {
      if (reduceMotion || liteMode || isTouch || !ignitedRef.current) return
      if (e.ctrlKey || e.metaKey) return
      // Let horizontal trackpad swipes & near-zero vertical deltas pass through natively
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || Math.abs(e.deltaY) < 0.5) return
      // Never hijack scrolling inside open modals/dialogs or scrollable stage containers
      const target = e.target as HTMLElement | null
      if (target?.closest('[role="dialog"], [aria-modal="true"], .modal-scroll')) return
      if (canScrollInner(target, e.deltaY)) return
      const maxS = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      if (maxS <= 0) return

      e.preventDefault()
      if (!wheelActive) {
        wheelCurrentY = window.scrollY
        wheelTargetY = window.scrollY
        wheelLastMs = 0
        wheelActive = true
      }
      const rawStep =
        e.deltaMode === 1
          ? e.deltaY * 32
          : e.deltaMode === 2
            ? e.deltaY * window.innerHeight * 0.78
            : e.deltaY
      // Responsive stride: glides smoothly across chapters without feeling heavy or skipping beats
      const clampedStep = clamp(rawStep * 1.15, -260, 260)
      wheelTargetY = clamp(wheelTargetY + clampedStep, 0, maxS)
      if (!wheelRaf) wheelRaf = requestAnimationFrame(stepWheel)
    }

    const onScroll = () => {
      const y = window.scrollY
      if (!wheelActive) {
        wheelTargetY = y
        wheelCurrentY = y
      }
      if (y !== lastScrollY) {
        scrollDir = y >= lastScrollY ? 1 : -1
        lastScrollY = y
      }
      wake()
    }

    // Subtle GPU parallax + living-cinema breathe so paused frames NEVER feel like dead static images
    let parX = 0
    let parY = 0
    let parTargetX = 0
    let parTargetY = 0
    let breatheRaf = 0
    const onPointerMove = (e: PointerEvent) => {
      if (reduceMotion || liteMode || isTouch) return
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5
      parTargetX = -nx * 14
      parTargetY = -ny * 9
    }
    const tickBreathe = (now: number) => {
      if (cancelled) return
      if (!document.hidden && !reduceMotion && !liteMode) {
        parX += (parTargetX - parX) * 0.05
        parY += (parTargetY - parY) * 0.05
        const breatheScale = 1.016 + Math.sin(now * 0.00045) * 0.007
        canvas.style.transform = `translate3d(${parX.toFixed(2)}px, ${parY.toFixed(2)}px, 0) scale(${breatheScale.toFixed(4)})`
      }
      breatheRaf = requestAnimationFrame(tickBreathe)
    }
    if (!reduceMotion && !liteMode) {
      breatheRaf = requestAnimationFrame(tickBreathe)
    }

    const onResize = () => {
      sizeCanvas(false)
      measureSegments()
      wake()
    }

    const onVis = () => {
      if (document.hidden) {
        cancelWheelInertia()
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        if (breatheRaf) {
          cancelAnimationFrame(breatheRaf)
          breatheRaf = 0
        }
      } else {
        needsDraw = true
        wake()
        if (!reduceMotion && !liteMode && !breatheRaf) {
          breatheRaf = requestAnimationFrame(tickBreathe)
        }
      }
    }

    const initRaf = requestAnimationFrame(() => {
      if (cancelled) return
      sizeCanvas(true)
      measureSegments()
      if (sequence.available) {
        decodeDirect(0)
        requested = 0
        requestWindow(0)
      }
      wake()
    })

    const bodyObs =
      typeof ResizeObserver === "function" ? new ResizeObserver(() => measureSegments()) : null
    bodyObs?.observe(document.body)

    const readyFallback = window.setTimeout(() => onReadyRef.current?.(), 650)

    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("wheel", onWheel, { passive: false })
    window.addEventListener("algorhythm:portal-jump", cancelWheelInertia)
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    document.addEventListener("visibilitychange", onVis)

    return () => {
      cancelled = true
      wakeRef.current = null
      cancelAnimationFrame(initRaf)
      window.clearTimeout(readyFallback)
      if (rafId) cancelAnimationFrame(rafId)
      if (wheelRaf) cancelAnimationFrame(wheelRaf)
      if (breatheRaf) cancelAnimationFrame(breatheRaf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("wheel", onWheel)
      window.removeEventListener("algorhythm:portal-jump", cancelWheelInertia)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onVis)
      bodyObs?.disconnect()
      if (worker) {
        worker.onmessage = null
        worker.terminate()
      }
      if (workerUrl) URL.revokeObjectURL(workerUrl)
      for (const bmp of frames.values()) {
        try {
          bmp.close()
        } catch {
          // ignore
        }
      }
      frames.clear()
      lastDrawnBitmap = null
    }
  }, [arena, isPortrait, liteMode, sequence])

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="backdrop-viewport pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050505]"
    >
      {/* Dynamic event-themed ambient obsidian fallback (strictly behind canvas & hidden once frames load) */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          opacity: hasFrame ? 0 : 1,
          transition: "opacity 0.45s ease",
          background: `radial-gradient(ellipse 68% 54% at 32% 42%, ${arena.theme.glowRgba} 0%, transparent 62%), radial-gradient(ellipse 60% 50% at 74% 58%, ${arena.theme.secondaryGlowRgba} 0%, #050505 78%)`,
        }}
      />
      {/* Full-bleed edge-to-edge cinema canvas (positioned z-[1] strictly ABOVE ambient fallback!) */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-[1] block h-full w-full"
        style={{
          opacity: hasFrame ? 1 : 0,
          transition: "opacity 0.45s ease",
          willChange: "transform",
        }}
      />
      {/* Whisper-light outer-edge vignette only (zero dark corners, 100% open frame!) */}
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background: PORTAL_TEXT_V3
            ? `radial-gradient(ellipse 98% 96% at 50% 50%, rgba(5,5,5,0) 76%, rgba(5,5,5,${chapterGrade.edgeVignetteAlpha.toFixed(2)}) 100%)`
            : "linear-gradient(to top, rgba(5,5,5,0.34) 0%, rgba(5,5,5,0) 18%), radial-gradient(ellipse 90% 86% at 50% 50%, rgba(5,5,5,0) 60%, rgba(5,5,5,0.28) 100%)",
        }}
      />
    </div>
  )
}

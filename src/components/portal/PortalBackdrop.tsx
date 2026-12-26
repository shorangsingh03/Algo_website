import { useEffect, useRef, useState } from "react"
import type { PortalConfig } from "@/config/portals"

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

const PORTAL_WORKER_SRC = `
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
  desktopPath: string
  portraitPath: string
  litePath: string
  frameCount: number
  introEndFrame: number
  chapterRanges?: Record<string, { startFrame: number; endFrame: number }>
  bakedGrade: boolean
}

export type PortalIntroPhase = "idle" | "walking" | "stopped"

export default function PortalBackdrop({
  portal,
  ignited,
  skipIntroSignal = 0,
  liteMode = false,
  onActiveBeatChange,
  onProgressChange,
  onChapterProgressChange,
  onIntroPhaseChange,
  onIntroProgress,
  onFrameChange,
  onVelocityChange,
  onImpactTrigger,
  onFlashWindowChange,
  onReady,
}: {
  portal: PortalConfig
  ignited: boolean
  skipIntroSignal?: number
  liteMode?: boolean
  onActiveBeatChange: (beatId: string, direction: 1 | -1) => void
  onProgressChange?: (progress: number) => void
  onChapterProgressChange?: (chapterId: string, progress: number) => void
  onIntroPhaseChange?: (phase: PortalIntroPhase) => void
  onIntroProgress?: (progress: number) => void
  onFrameChange?: (frame: number, total: number) => void
  onVelocityChange?: (velocity: number) => void
  onImpactTrigger?: () => void
  onFlashWindowChange?: (inFlash: boolean) => void
  onReady?: () => void
}) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const shakeWrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hasFrame, setHasFrame] = useState(false)
  const [isPortrait, setIsPortrait] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 820 && window.innerHeight > window.innerWidth,
  )
  const [sequence, setSequence] = useState<ResolvedSequence>(() => ({
    desktopPath: portal.desktopFramesPath,
    portraitPath: portal.portraitFramesPath,
    litePath: portal.liteFramesPath || portal.portraitFramesPath,
    frameCount: portal.frameCount,
    introEndFrame: portal.heroIntroEndFrame,
    bakedGrade: false,
  }))

  const ignitedRef = useRef(ignited)
  const introStartMsRef = useRef<number | null>(null)
  const introDoneRef = useRef(false)
  const introPhaseRef = useRef<PortalIntroPhase>("idle")
  const wakeRef = useRef<(() => void) | null>(null)

  const onBeatRef = useRef(onActiveBeatChange)
  onBeatRef.current = onActiveBeatChange
  const onProgRef = useRef(onProgressChange)
  onProgRef.current = onProgressChange
  const onChProgRef = useRef(onChapterProgressChange)
  onChProgRef.current = onChapterProgressChange
  const onIntroPhaseRef = useRef(onIntroPhaseChange)
  onIntroPhaseRef.current = onIntroPhaseChange
  const onIntroProgRef = useRef(onIntroProgress)
  onIntroProgRef.current = onIntroProgress
  const onFrameRef = useRef(onFrameChange)
  onFrameRef.current = onFrameChange
  const onVelRef = useRef(onVelocityChange)
  onVelRef.current = onVelocityChange
  const onImpactRef = useRef(onImpactTrigger)
  onImpactRef.current = onImpactTrigger
  const onFlashRef = useRef(onFlashWindowChange)
  onFlashRef.current = onFlashWindowChange
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  // Auto-detect exported versioned v2 manifest with zero code edits
  useEffect(() => {
    if (!portal.flags.useFootageManifest || !portal.footageManifestUrl) return
    let active = true
    const resolveManifest = async () => {
      try {
        const res = await fetch(portal.footageManifestUrl!)
        if (!res.ok) return
        const cfg = (await res.json()) as { version?: string; outputBase?: string }
        const ver = cfg.version || "v2"
        const base = (cfg.outputBase || `/portals/${portal.slug}`).replace(/\/+$/, "")
        const mRes = await fetch(`${base}/${ver}/manifest.json`)
        if (!mRes.ok) return
        const manifest = (await mRes.json()) as {
          frameCount?: number
          heroIntroEndFrame?: number
          chapterRanges?: Record<string, { startFrame: number; endFrame: number }>
          desktopPath?: string
          portraitPath?: string
          litePath?: string
        }
        if (!active || !manifest.frameCount || manifest.frameCount < 12) return
        const scaledIntro =
          manifest.heroIntroEndFrame ??
          Math.round(portal.heroIntroEndFrame * (manifest.frameCount / Math.max(1, portal.frameCount)))
        setSequence({
          desktopPath: manifest.desktopPath || `${base}/${ver}/desktop/frame_`,
          portraitPath: manifest.portraitPath || `${base}/${ver}/portrait/frame_`,
          litePath: manifest.litePath || `${base}/${ver}/lite/frame_`,
          frameCount: manifest.frameCount,
          introEndFrame: clamp(scaledIntro, 8, manifest.frameCount - 1),
          chapterRanges: manifest.chapterRanges,
          bakedGrade: true,
        })
      } catch {
        // v2 not exported yet — stay smoothly on existing desktop/portrait frames
      }
    }
    void resolveManifest()
    return () => {
      active = false
    }
  }, [portal.flags.useFootageManifest, portal.footageManifestUrl, portal.slug, portal.heroIntroEndFrame, portal.frameCount])

  useEffect(() => {
    ignitedRef.current = ignited
    if (ignited && introStartMsRef.current === null) {
      introStartMsRef.current = performance.now()
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
      if (!portal.flags.extendedWalkInHook || reduceMotion || liteMode) {
        introDoneRef.current = true
        introPhaseRef.current = "stopped"
        onIntroPhaseRef.current?.("stopped")
        onIntroProgRef.current?.(1)
      } else {
        introDoneRef.current = false
        introPhaseRef.current = "walking"
        onIntroPhaseRef.current?.("walking")
      }
    }
    wakeRef.current?.()
  }, [ignited, portal.flags.extendedWalkInHook, liteMode])

  // Allow user to skip the walk-in immediately
  useEffect(() => {
    if (skipIntroSignal <= 0) return
    if (!introDoneRef.current) {
      introDoneRef.current = true
      introPhaseRef.current = "stopped"
      onIntroPhaseRef.current?.("stopped")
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

  useEffect(() => {
    const wrapper = wrapperRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d", { alpha: false, desynchronized: true })
    if (!wrapper || !canvas || !ctx) return

    const count = Math.max(1, sequence.frameCount)
    const introEnd = clamp(sequence.introEndFrame, 0, count - 1)
    const introStart = clamp(Math.min(6, Math.max(0, introEnd - 1)), 0, count - 1)
    const introDurMs = Math.max(1200, portal.heroIntroDurationMs || 2200)
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    const relPath =
      liteMode && sequence.bakedGrade
        ? sequence.litePath
        : isPortrait
          ? sequence.portraitPath
          : sequence.desktopPath
    const baseUrl = portal.cdnBaseUrl
      ? `${portal.cdnBaseUrl.replace(/\/+$/, "")}${relPath}`
      : new URL(relPath, window.location.href).href

    const isTouch = window.innerWidth <= 820 || (window.matchMedia?.("(pointer: coarse)").matches ?? false)
    const dprCap = liteMode ? 1.0 : isTouch ? 1.25 : 1.5

    const anchorCount = liteMode ? 10 : 16
    const anchorSet = new Set<number>()
    for (let i = 0; i < anchorCount; i++) {
      anchorSet.add(clamp(Math.round((i / Math.max(1, anchorCount - 1)) * (count - 1)), 0, count - 1))
    }

    let cancelled = false
    let rafId = 0
    let idleHandle = 0
    let targetFrame = introStart
    let shownFrame = introStart
    let prevShown = introStart
    let drawn = -1
    let requested = -1
    let needsDraw = false
    let scrollDir: 1 | -1 = 1
    let lastScrollY = window.scrollY
    let firstFrameLoaded = false
    let lastDrawnBitmap: ImageBitmap | null = null
    let activeChapterIdx = 0
    let lastImpactMs = 0
    let lastTickMs = 0
    let impactArmed = true
    let segments: Segment[] = []
    let lastCssW = 0
    let lastCssH = 0
    let lastReportedChProg = -1

    const frames = new Map<number, ImageBitmap>()

    let worker: Worker | null = null
    let workerUrl = ""
    try {
      workerUrl = URL.createObjectURL(new Blob([PORTAL_WORKER_SRC], { type: "text/javascript" }))
      worker = new Worker(workerUrl)
      worker.onmessage = (e: MessageEvent<{ index: number; bitmap: ImageBitmap }>) => {
        store(e.data.index, e.data.bitmap)
      }
    } catch {
      worker = null
    }

    const wake = () => {
      if (!cancelled && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick)
      }
    }
    wakeRef.current = wake

    const triggerShake = () => {
      const el = shakeWrapRef.current
      if (!el || reduceMotion || liteMode) return
      el.classList.remove("impact-shake-6f")
      void el.offsetWidth
      el.classList.add("impact-shake-6f")
    }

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
      needsDraw = true
      if (!firstFrameLoaded) {
        firstFrameLoaded = true
        setHasFrame(true)
        onReadyRef.current?.()
      }
      wake()
    }

    const decodeDirect = (index: number) => {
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
        drawn = -1
        needsDraw = true
        draw()
      }
    }

    const measureSegments = () => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>("[data-portal-start][data-portal-end]"),
      )
      const ratio = count / Math.max(1, portal.frameCount)
      segments = nodes
        .map((el) => {
          const r = el.getBoundingClientRect()
          const top = r.top + window.scrollY
          const id = el.dataset.portalBeat || el.id || ""
          const manifestRange = sequence.chapterRanges?.[id]
          const rawStart = Number(el.dataset.portalStart ?? 0)
          const rawEnd = Number(el.dataset.portalEnd ?? portal.frameCount - 1)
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

    const finishWalkIn = () => {
      if (introDoneRef.current) return
      introDoneRef.current = true
      if (introPhaseRef.current !== "stopped") {
        introPhaseRef.current = "stopped"
        onIntroPhaseRef.current?.("stopped")
        onIntroProgRef.current?.(1)
      }
    }

    const computeScrollState = (now: number): {
      frame: number
      chapterIdx: number
      chapterProgress: number
      introActive: boolean
    } => {
      const vh = window.innerHeight
      const sy = window.scrollY
      const maxS = Math.max(1, document.documentElement.scrollHeight - vh)

      // Extended Robot Walk-In Hook at top of page (sy < 14) — starts at introStart (frame 6) so shutters never open onto black!
      if (sy < 14) {
        if (!ignitedRef.current) {
          return { frame: introStart, chapterIdx: 0, chapterProgress: 0, introActive: false }
        }
        if (introDoneRef.current || reduceMotion || liteMode || !portal.flags.extendedWalkInHook) {
          finishWalkIn()
          return { frame: introEnd, chapterIdx: 0, chapterProgress: 0, introActive: false }
        }
        const elapsed = now - (introStartMsRef.current ?? now)
        const rawT = clamp(elapsed / introDurMs, 0, 1)
        const eased = 1 - Math.pow(1 - rawT, 3.2)
        onIntroProgRef.current?.(rawT)
        if (rawT >= 1) {
          finishWalkIn()
          return { frame: introEnd, chapterIdx: 0, chapterProgress: 0, introActive: false }
        }
        return {
          frame: introStart + eased * (introEnd - introStart),
          chapterIdx: 0,
          chapterProgress: 0,
          introActive: true,
        }
      }

      // User scrolled during walk-in -> immediately finish intro cleanly (interruptible!)
      if (ignitedRef.current && !introDoneRef.current) {
        finishWalkIn()
      }

      if (segments.length === 0) {
        return {
          frame: clamp(sy / maxS, 0, 1) * (count - 1),
          chapterIdx: 0,
          chapterProgress: 0,
          introActive: false,
        }
      }

      const probe = sy + vh * 0.48
      if (probe <= segments[0].top) {
        return {
          frame: Math.max(introEnd, segments[0].startFrame),
          chapterIdx: 0,
          chapterProgress: 0,
          introActive: false,
        }
      }

      for (let i = 0; i < segments.length; i++) {
        const s = segments[i]
        if (probe >= s.top && probe <= s.bottom) {
          const t = clamp((probe - s.top) / Math.max(1, s.bottom - s.top), 0, 1)
          const effStart = i === 0 ? Math.max(s.startFrame, introEnd) : s.startFrame
          return {
            frame: effStart + (s.endFrame - effStart) * t,
            chapterIdx: i,
            chapterProgress: t,
            introActive: false,
          }
        }
        if (i < segments.length - 1) {
          const n = segments[i + 1]
          if (probe > s.bottom && probe < n.top) {
            const t = clamp((probe - s.bottom) / Math.max(1, n.top - s.bottom), 0, 1)
            return {
              frame: s.endFrame + (n.startFrame - s.endFrame) * t,
              chapterIdx: t < 0.5 ? i : i + 1,
              chapterProgress: t < 0.5 ? 1 : 0,
              introActive: false,
            }
          }
        }
      }

      const lastIdx = segments.length - 1
      return {
        frame: segments[lastIdx].endFrame,
        chapterIdx: lastIdx,
        chapterProgress: 1,
        introActive: false,
      }
    }

    const scheduleIdleChunks = () => {
      if (cancelled || liteMode || !worker) return
      let cursor = Math.min(count, Math.max(40, introEnd + 8))
      const stepIdle = () => {
        if (cancelled || cursor >= count) return
        const chunk: number[] = []
        while (cursor < count && chunk.length < 12) {
          if (!frames.has(cursor)) chunk.push(cursor)
          cursor++
        }
        if (chunk.length > 0 && worker) {
          worker.postMessage({ base: baseUrl, count, indices: chunk, append: true })
        }
        if (cursor < count) {
          const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
            .requestIdleCallback
          if (typeof ric === "function") idleHandle = ric(stepIdle, { timeout: 1200 })
          else idleHandle = window.setTimeout(stepIdle, 240)
        }
      }
      idleHandle = window.setTimeout(stepIdle, 850)
    }

    const requestWindow = (center: number) => {
      const wanted: Array<{ idx: number; cost: number }> = []
      const seen = new Set<number>()
      // Pre-warm the ENTIRE walk-in range (0..introEnd+6) at top priority!
      const highPriorityLimit = Math.min(count, Math.max(60, introEnd + 12))
      if (center < highPriorityLimit) {
        for (let i = 0; i < highPriorityLimit; i++) {
          if (!frames.has(i) && !seen.has(i)) {
            seen.add(i)
            wanted.push({ idx: i, cost: -450 + i })
          }
        }
      }
      for (const a of anchorSet) {
        if (!frames.has(a) && !seen.has(a)) {
          seen.add(a)
          wanted.push({ idx: a, cost: -180 + Math.abs(a - center) * 0.2 })
        }
      }
      const behind = liteMode ? -10 : -18
      const ahead = liteMode ? 28 : 54
      for (let d = behind; d <= ahead; d++) {
        const at = center + d * scrollDir
        if (at < 0 || at >= count || frames.has(at) || seen.has(at)) continue
        seen.add(at)
        wanted.push({ idx: at, cost: d < 0 ? -d * 2.2 : d })
      }
      wanted.sort((a, b) => a.cost - b.cost)
      const list = wanted.slice(0, liteMode ? 48 : 96).map((x) => x.idx)
      if (list.length === 0) return
      if (worker) {
        worker.postMessage({ base: baseUrl, count, indices: list, append: false })
      } else {
        for (const i of list) decodeDirect(i)
      }
    }

    const evict = (center: number) => {
      const maxCap = liteMode ? 52 : isTouch ? 88 : 144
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

    const draw = () => {
      needsDraw = false
      const idx = clamp(Math.round(shownFrame), 0, count - 1)
      const bmp = resolveFrame(idx)
      if (!bmp) return
      const cw = canvas.width
      const ch = canvas.height
      if (!cw || !ch) return
      const scale = Math.max(cw / bmp.width, ch / bmp.height)
      const dw = Math.ceil(bmp.width * scale)
      const dh = Math.ceil(bmp.height * scale)
      const ox = Math.floor((cw - dw) * 0.5)
      const oy = Math.floor((ch - dh) * 0.5)
      try {
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = liteMode ? "low" : "medium"
        ctx.drawImage(bmp, ox, oy, dw, dh)
        lastDrawnBitmap = bmp
        drawn = idx
      } catch {
        // ignore
      }
    }

    const scaledImpact = clamp(
      Math.round(portal.impactFrame * (count / Math.max(1, portal.frameCount))),
      0,
      count - 1,
    )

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
      // Snappy frame-rate independent catch-up (responsive to wheel flicks with zero sluggish drag!)
      const dampSpeed = next.introActive
        ? 11.5
        : reduceMotion || liteMode
          ? 18.0
          : 15.0 + Math.min(6.0, (Math.abs(diff) / count) * 24.0)
      const alpha = 1 - Math.exp(-dt * dampSpeed)
      const prevF = shownFrame
      shownFrame = clamp(shownFrame + diff * alpha, 0, count - 1)
      if (!next.introActive && Math.abs(targetFrame - shownFrame) < 0.08) {
        shownFrame = targetFrame
      }

      // Lock chapter text to the ACTUAL displayed canvas frame (exact 1-to-1 scene sync!)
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
        const activeSeg = segments[activeChapterIdx]
        if (activeSeg && onChProgRef.current) {
          const span = Math.max(1, activeSeg.endFrame - activeSeg.startFrame)
          const p = clamp((shownFrame - activeSeg.startFrame) / span, 0, 1)
          const q = Math.round(p * 25) / 25
          if (q !== lastReportedChProg) {
            lastReportedChProg = q
            onChProgRef.current(activeSeg.id, q)
          }
        }
      }

      const velocity = Math.abs(shownFrame - prevShown)
      prevShown = shownFrame
      if (velocity > 0.03) {
        onVelRef.current?.(velocity)
      }

      if (shownFrame < scaledImpact - 10) {
        impactArmed = true
      }
      if (
        ignitedRef.current &&
        impactArmed &&
        prevF < scaledImpact &&
        shownFrame >= scaledImpact &&
        now - lastImpactMs > 1500
      ) {
        impactArmed = false
        lastImpactMs = now
        triggerShake()
        onImpactRef.current?.()
      }

      const idx = clamp(Math.round(shownFrame), 0, count - 1)
      if (idx !== drawn || needsDraw) {
        draw()
        onProgRef.current?.(idx / Math.max(1, count - 1))
        onFrameRef.current?.(clamp(idx + 1, 1, count), count)
      }

      if (idx !== requested) {
        requested = idx
        requestWindow(idx)
        evict(idx)
      }

      if (!next.introActive && Math.abs(targetFrame - shownFrame) < 0.08 && !needsDraw) {
        lastTickMs = 0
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

    const onResize = () => {
      sizeCanvas(false)
      measureSegments()
      wake()
    }

    const onVis = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      } else if (!document.hidden) {
        needsDraw = true
        wake()
      }
    }

    const initRaf = requestAnimationFrame(() => {
      if (cancelled) return
      sizeCanvas(true)
      measureSegments()
      decodeDirect(introStart)
      requested = introStart
      requestWindow(introStart)
      scheduleIdleChunks()
      wake()
    })

    const bodyObs =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => measureSegments())
        : null
    bodyObs?.observe(document.body)

    const readyFallback = window.setTimeout(() => onReadyRef.current?.(), 750)

    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    document.addEventListener("visibilitychange", onVis)

    return () => {
      cancelled = true
      wakeRef.current = null
      cancelAnimationFrame(initRaf)
      window.clearTimeout(readyFallback)
      if (idleHandle) {
        const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
        if (typeof cic === "function") cic(idleHandle)
        else window.clearTimeout(idleHandle)
      }
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener("scroll", onScroll)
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
  }, [portal, isPortrait, liteMode, sequence])

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="backdrop-viewport pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050505]"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 58% at 64% 44%, rgba(232,179,90,0.10) 0%, rgba(234,106,43,0.05) 44%, #050505 82%)",
        }}
      />
      <div ref={shakeWrapRef} className="relative h-full w-full will-change-transform">
        <canvas
          ref={canvasRef}
          className="h-full w-full"
          style={{
            opacity: hasFrame ? 1 : 0,
            filter: sequence.bakedGrade ? "none" : "brightness(1.22) contrast(1.06) saturate(0.95)",
            transition: "opacity 0.45s ease",
          }}
        />
      </div>
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, rgba(5,5,5,0.44) 0%, rgba(5,5,5,0) 18%), radial-gradient(ellipse 84% 80% at 50% 50%, rgba(5,5,5,0) 58%, rgba(5,5,5,0.28) 100%)",
        }}
      />
    </div>
  )
}

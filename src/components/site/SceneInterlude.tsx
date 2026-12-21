import { useEffect, useRef, type ReactNode } from "react"
import { getBeatById } from "@/config/beats"
import { getLatestFrameTelemetry, subscribeFrameTelemetry } from "@/lib/frames"

interface SceneInterludeProps {
  id?: string
  beatId?: string
  frameStart: number
  frameEnd: number
  runwayHeight?: string
  numeral?: string
  statement?: ReactNode
  mobilePosition?: "center" | "top"
  desktopPosition?: "center" | "top-left"
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/** Smooth trapezoid envelope over [uiIn..uiOut]: fast fade in -> crisp full hold -> clean fade out */
function envelope(frame: number, uiIn: number, uiOut: number): { opacity: number; t: number } {
  const span = Math.max(0.5, uiOut - uiIn)
  const t = (frame - uiIn) / span
  if (t <= 0 || t >= 1) return { opacity: 0, t: clamp01(t) }
  const fadeEdge = 0.16
  if (t < fadeEdge) return { opacity: t / fadeEdge, t }
  if (t > 1 - fadeEdge) return { opacity: (1 - t) / fadeEdge, t }
  return { opacity: 1, t }
}

export default function SceneInterlude({
  id,
  beatId,
  frameStart,
  frameEnd,
  runwayHeight = "185svh",
  numeral,
  statement,
  mobilePosition = "center",
  desktopPosition = "center",
}: SceneInterludeProps) {
  const textRef = useRef<HTMLDivElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const inViewRef = useRef(true)
  const applyFrameRef = useRef<(frame: number) => void>(() => {})

  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true
        inViewRef.current = visible
        if (visible) applyFrameRef.current(getLatestFrameTelemetry().displayedFrame)
      },
      { rootMargin: "25% 0px 25% 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = textRef.current
    if (!el || !statement) return

    const beat = beatId ? getBeatById(beatId) : undefined
    const uiIn = beat ? beat.uiIn : frameStart + (frameEnd - frameStart) * 0.1
    const uiOut = beat ? beat.uiOut : frameEnd - (frameEnd - frameStart) * 0.18
    let lastApplied = Number.NaN

    const applyForFrame = (displayedFrame: number) => {
      // Offscreen interludes don't need per-frame style writes; IO re-applies on entry.
      if (!inViewRef.current || displayedFrame === lastApplied) return
      lastApplied = displayedFrame

      const { opacity, t } = envelope(displayedFrame, uiIn, uiOut)
      const y = (1 - opacity) * (t < 0.5 ? 16 : -12)
      const scale = 0.985 + t * 0.03
      const opStr = opacity.toFixed(3)
      if (el.style.opacity !== opStr) el.style.opacity = opStr
      const tf = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
      if (el.style.transform !== tf) el.style.transform = tf
    }

    applyFrameRef.current = applyForFrame
    applyForFrame(getLatestFrameTelemetry().displayedFrame)
    const unsub = subscribeFrameTelemetry(({ displayedFrame }) => applyForFrame(displayedFrame))
    return () => {
      applyFrameRef.current = () => {}
      unsub()
    }
  }, [beatId, frameStart, frameEnd, statement])

  const mobileClasses =
    mobilePosition === "top"
      ? "items-start justify-center pt-[calc(18svh+env(safe-area-inset-top,0px))] text-center"
      : "items-center justify-center text-center"

  const desktopClasses =
    desktopPosition === "top-left"
      ? "md:items-start md:justify-start md:px-16 md:pt-[15svh] md:text-left"
      : "md:items-center md:justify-center md:pt-0 md:text-center"

  return (
    <section
      ref={sectionRef}
      id={id}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div
        className={`sticky top-0 flex h-[100svh] w-full overflow-hidden px-5 sm:px-6 ${mobileClasses} ${desktopClasses}`}
      >
        {statement && (
          <div
            ref={textRef}
            style={{ opacity: 0 }}
            className={`local-text-scrim relative z-10 flex max-w-[34ch] flex-col px-6 py-5 will-change-[transform,opacity] ${
              desktopPosition === "top-left"
                ? "items-center md:max-w-xl md:items-start"
                : "items-center md:max-w-4xl"
            }`}
          >
            {numeral && (
              <span className="font-mono-hud mb-4 text-[11px] uppercase tracking-[0.32em] text-stellar md:mb-5 md:text-xs">
                {numeral}
              </span>
            )}
            <div className="font-cinema cinema-legible text-[clamp(1.4rem,6.4vw,3.1rem)] font-extralight leading-[1.28] tracking-[-0.015em] text-starlight">
              {statement}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

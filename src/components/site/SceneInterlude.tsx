import { useRef, type ReactNode } from "react"
import { motion, useScroll, useTransform } from "framer-motion"

interface SceneInterludeProps {
  id?: string
  frameStart: number
  frameEnd: number
  runwayHeight?: string
  numeral?: string
  statement?: ReactNode
  /** Places text in the top third on mobile portrait (e.g. above pilot silhouette on Window scene) */
  mobilePosition?: "center" | "top"
}

export default function SceneInterlude({
  id,
  frameStart,
  frameEnd,
  runwayHeight = "175svh",
  numeral,
  statement,
  mobilePosition = "center",
}: SceneInterludeProps) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  })

  const textOpacity = useTransform(scrollYProgress, [0.02, 0.14, 0.44, 0.56], [0, 1, 1, 0])
  const textY = useTransform(scrollYProgress, [0.02, 0.14, 0.44, 0.56], [18, 0, 0, -14])
  const textScale = useTransform(scrollYProgress, [0.02, 0.56], [0.98, 1.03])

  const posClasses =
    mobilePosition === "top"
      ? "items-start pt-[calc(18svh+env(safe-area-inset-top,0px))] md:items-center md:pt-0"
      : "items-center"

  return (
    <section
      id={id}
      ref={ref}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div
        className={`sticky top-0 flex h-[100svh] w-full justify-center overflow-hidden px-5 text-center sm:px-6 ${posClasses}`}
      >
        {statement && (
          <motion.div
            style={{
              opacity: textOpacity,
              y: textY,
              scale: textScale,
            }}
            className="local-text-scrim relative z-10 flex max-w-[34ch] flex-col items-center px-5 py-4 md:max-w-4xl md:px-6 md:py-5"
          >
            {numeral && (
              <span className="font-mono-hud mb-4 text-[11px] uppercase tracking-[0.32em] text-stellar md:mb-5">
                {numeral}
              </span>
            )}
            <div className="font-cinema cinema-legible text-[clamp(1.4rem,6.4vw,3.1rem)] font-extralight leading-[1.3] tracking-[-0.015em] text-starlight">
              {statement}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}

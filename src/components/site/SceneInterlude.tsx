import { useRef, type ReactNode } from "react"
import { motion, useScroll, useTransform } from "framer-motion"

interface SceneInterludeProps {
  id?: string
  frameStart: number
  frameEnd: number
  runwayHeight?: string
  numeral?: string
  statement?: ReactNode
  mobilePosition?: "center" | "top"
  desktopPosition?: "center" | "top-left"
}

export default function SceneInterlude({
  id,
  frameStart,
  frameEnd,
  runwayHeight = "175svh",
  numeral,
  statement,
  mobilePosition = "center",
  desktopPosition = "center",
}: SceneInterludeProps) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  })

  const textOpacity = useTransform(scrollYProgress, [0.02, 0.14, 0.44, 0.56], [0, 1, 1, 0])
  const textY = useTransform(scrollYProgress, [0.02, 0.14, 0.44, 0.56], [18, 0, 0, -14])
  const textScale = useTransform(scrollYProgress, [0.02, 0.56], [0.98, 1.03])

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
      id={id}
      ref={ref}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div
        className={`sticky top-0 flex h-[100svh] w-full overflow-hidden px-5 sm:px-6 ${mobileClasses} ${desktopClasses}`}
      >
        {statement && (
          <motion.div
            style={{
              opacity: textOpacity,
              y: textY,
              scale: textScale,
            }}
            className={`local-text-scrim relative z-10 flex max-w-[34ch] flex-col px-6 py-5 ${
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
          </motion.div>
        )}
      </div>
    </section>
  )
}

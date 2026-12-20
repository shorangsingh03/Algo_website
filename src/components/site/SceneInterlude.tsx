import { useRef, type ReactNode } from "react"
import { motion, useScroll, useTransform } from "framer-motion"

interface SceneInterludeProps {
  id?: string
  frameStart: number
  frameEnd: number
  runwayHeight?: string
  numeral?: string
  statement?: ReactNode
}

export default function SceneInterlude({
  id,
  frameStart,
  frameEnd,
  runwayHeight = "175svh",
  numeral,
  statement,
}: SceneInterludeProps) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  })

  // Crisp sequence: fade in -> long 100% readable hold -> clean fade out
  // Zero full-screen dark veil: footage stays at >=90% source brightness; legibility comes only from .local-text-scrim
  const textOpacity = useTransform(scrollYProgress, [0.02, 0.14, 0.44, 0.56], [0, 1, 1, 0])
  const textY = useTransform(scrollYProgress, [0.02, 0.14, 0.44, 0.56], [18, 0, 0, -14])
  const textScale = useTransform(scrollYProgress, [0.02, 0.56], [0.98, 1.03])

  return (
    <section
      id={id}
      ref={ref}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-6 text-center">
        {statement && (
          <motion.div
            style={{
              opacity: textOpacity,
              y: textY,
              scale: textScale,
            }}
            className="local-text-scrim relative z-10 flex max-w-4xl flex-col items-center px-6 py-5"
          >
            {numeral && (
              <span className="font-mono-hud mb-5 text-[11px] uppercase tracking-[0.32em] text-stellar">
                {numeral}
              </span>
            )}
            <div className="font-cinema cinema-legible text-[clamp(1.5rem,3.6vw,3.1rem)] font-extralight leading-[1.3] tracking-[-0.015em] text-starlight">
              {statement}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
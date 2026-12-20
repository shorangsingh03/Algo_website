import { useEffect, useRef, useState } from "react"
import { motion, useScroll, useTransform } from "framer-motion"
import { useSiteExperience } from "@/lib/factionContext"

interface LegacyInterludeProps {
  id?: string
  frameStart?: number
  frameEnd?: number
  runwayHeight?: string
  /** Hook exposed for Part 2 audio/SFX triggers when the Legacy beat engages */
  onLegacy?: () => void
}

export default function LegacyInterlude({
  id = "legacy-bridge",
  frameStart = 142,
  frameEnd = 198,
  runwayHeight = "265svh",
  onLegacy,
}: LegacyInterludeProps) {
  const { liteMode } = useSiteExperience()
  const sectionRef = useRef<HTMLElement>(null)
  const legacyFiredRef = useRef(false)
  const [entered, setEntered] = useState(false)

  const reduceMotion =
    liteMode ||
    (typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false))

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  })

  // Hold fully readable across [0.10 .. 0.64] (~2.5s+ of scroll), then fade cleanly out into the hyperjump
  const cardOpacity = useTransform(scrollYProgress, [0.02, 0.1, 0.64, 0.78], [0, 1, 1, 0])
  const cardScale = useTransform(scrollYProgress, [0.02, 0.12, 0.64, 0.78], [0.97, 1, 1, 1.05])
  const crawlY = useTransform(scrollYProgress, [0.14, 0.66], [36, -34])
  const crawlOpacity = useTransform(scrollYProgress, [0.14, 0.24, 0.56, 0.66], [0, 0.92, 0.92, 0])

  useEffect(() => {
    const unsub = scrollYProgress.on("change", (v) => {
      if (v >= 0.04 && !entered) {
        setEntered(true)
      }
      if (v >= 0.08 && !legacyFiredRef.current) {
        legacyFiredRef.current = true
        onLegacy?.()
      }
    })
    return () => unsub()
  }, [scrollYProgress, entered, onLegacy])

  return (
    <section
      id={id}
      ref={sectionRef}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-6 text-center">
        {/* NO full-screen dark veil — capital ship stays clearly visible behind the letterbox bars */}
        <motion.div
          style={{ opacity: cardOpacity, scale: cardScale }}
          className="local-text-scrim relative z-10 flex max-w-4xl flex-col items-center px-4 py-6"
        >
          {/* (a) Small bone-white prelude line at 60% opacity */}
          <p className="font-mono-hud text-[11px] uppercase tracking-[0.32em] text-starlight/60 sm:text-xs">
            2026 · THE STAR WARS EDITION
          </p>

          {/* (b) Giant headline: letter-spacing collapses 0.6em -> 0.02em + one-time gold sweep */}
          <div className="relative mt-4 overflow-hidden py-1">
            <h2
              className="font-wordmark cinema-legible text-[clamp(1.65rem,4.9vw,4.25rem)] font-extrabold uppercase leading-[1.06] text-starlight transition-[letter-spacing] duration-[1200ms] ease-out"
              style={{
                letterSpacing: reduceMotion || entered ? "0.02em" : "0.6em",
              }}
            >
              THE LEGACY CONTINUES.
            </h2>

            {/* One-time gold light sweep across the letters (transform-animated clip) */}
            {!reduceMotion && entered && (
              <span
                aria-hidden="true"
                className="legacy-gold-sheen animate-legacy-sweep font-wordmark pointer-events-none absolute inset-0 flex items-center justify-center text-[clamp(1.65rem,4.9vw,4.25rem)] font-extrabold uppercase leading-[1.06] tracking-[0.02em]"
              >
                THE LEGACY CONTINUES.
              </span>
            )}
          </div>

          {/* (c) Era handoff stamp */}
          <p className="font-mono-hud mt-4 text-xs uppercase tracking-[0.36em] text-stellar sm:text-sm">
            2027 · DEEP SPACE
          </p>

          {/* Sub-line preserved cleanly */}
          <p className="font-cinema cinema-legible mt-5 max-w-2xl text-[15px] font-extralight leading-relaxed text-starlight/90 sm:text-xl">
            Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.
            Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
          </p>

          {/* (d) Optional 3-line original perspective crawl in gold — hidden under reduced-motion & lite mode */}
          {!reduceMotion && (
            <div
              className="mt-7 h-24 w-full max-w-xl overflow-hidden"
              style={{
                perspective: "340px",
                WebkitMaskImage:
                  "linear-gradient(180deg, transparent 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 76%, transparent 100%)",
                maskImage:
                  "linear-gradient(180deg, transparent 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 76%, transparent 100%)",
              }}
            >
              <motion.div
                style={{
                  y: crawlY,
                  opacity: crawlOpacity,
                  rotateX: 28,
                }}
                className="space-y-2 text-center font-cinema text-sm font-medium leading-snug tracking-[0.04em] text-stellar sm:text-[15px]"
              >
                <p>Twelve months ago, two factions split the campus across code and steel.</p>
                <p>The Alliance engineered precision; the Empire forged raw velocity.</p>
                <p>Now their builders cross the outer dark into uncharted arenas.</p>
              </motion.div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  )
}
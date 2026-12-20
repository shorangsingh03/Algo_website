import { useEffect, useRef, useState } from "react"
import { motion, useScroll, useTransform } from "framer-motion"
import { useSiteExperience } from "@/lib/factionContext"

interface LegacyInterludeProps {
  id?: string
  frameStart?: number
  frameEnd?: number
  runwayHeight?: string
  onLegacy?: () => void
}

const CRAWL_LINES = [
  "Twelve months ago, two factions split the campus across code and steel.",
  "The Alliance engineered precision; the Empire forged raw velocity.",
  "Now their builders cross the outer dark into uncharted arenas.",
]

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
  const [isMobile, setIsMobile] = useState<boolean>(
    () => typeof window !== "undefined" && window.innerWidth <= 820,
  )

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 820)
    window.addEventListener("resize", onResize, { passive: true })
    window.addEventListener("orientationchange", onResize, { passive: true })
    return () => {
      window.removeEventListener("resize", onResize)
      window.removeEventListener("orientationchange", onResize)
    }
  }, [])

  const reduceMotion =
    liteMode ||
    (typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false))

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  })

  // --- DESKTOP TRANSFORMS (100% unchanged) ---
  const deskCardOpacity = useTransform(scrollYProgress, [0.02, 0.1, 0.64, 0.78], [0, 1, 1, 0])
  const deskCardScale = useTransform(scrollYProgress, [0.02, 0.12, 0.64, 0.78], [0.97, 1, 1, 1.05])
  const deskCrawlY = useTransform(scrollYProgress, [0.14, 0.66], [36, -34])
  const deskCrawlOpacity = useTransform(scrollYProgress, [0.14, 0.24, 0.56, 0.66], [0, 0.92, 0.92, 0])

  // --- MOBILE SEQUENTIAL TRANSFORMS (STRICTLY ONE TEXT BEAT ON SCREEN AT A TIME — ZERO OVERLAP!) ---
  // Beat 1 [0.02..0.20]: "2026 · THE STAR WARS EDITION"
  const mTagOp = useTransform(scrollYProgress, [0.01, 0.06, 0.16, 0.20], [0, 1, 1, 0])
  const mTagY = useTransform(scrollYProgress, [0.01, 0.06, 0.20], [14, 0, -10])

  // Beat 2 [0.20..0.48]: Stacked "THE / LEGACY / CONTINUES." with gold sweep & 0.25em -> 0.02em collapse
  const mTitleOp = useTransform(scrollYProgress, [0.20, 0.25, 0.43, 0.48], [0, 1, 1, 0])
  const mTitleScale = useTransform(scrollYProgress, [0.20, 0.26, 0.48], [0.96, 1, 1.03])

  // Beat 3 [0.48..0.64]: "2027 · DEEP SPACE" + sub-line
  const mEraOp = useTransform(scrollYProgress, [0.48, 0.52, 0.60, 0.64], [0, 1, 1, 0])
  const mEraY = useTransform(scrollYProgress, [0.48, 0.52, 0.64], [14, 0, -10])

  // Beat 4 [0.64..0.92]: 3 original gold crawl lines shown ONE AT A TIME (hidden in reduced-motion / liteMode)
  const mCrawl0Op = useTransform(scrollYProgress, [0.64, 0.67, 0.71, 0.73], [0, 1, 1, 0])
  const mCrawl1Op = useTransform(scrollYProgress, [0.73, 0.76, 0.80, 0.82], [0, 1, 1, 0])
  const mCrawl2Op = useTransform(scrollYProgress, [0.82, 0.85, 0.89, 0.92], [0, 1, 1, 0])

  useEffect(() => {
    const unsub = scrollYProgress.on("change", (v) => {
      if (v >= (isMobile ? 0.20 : 0.04) && !entered) {
        setEntered(true)
      }
      if (v >= 0.08 && !legacyFiredRef.current) {
        legacyFiredRef.current = true
        onLegacy?.()
      }
    })
    return () => unsub()
  }, [scrollYProgress, entered, isMobile, onLegacy])

  return (
    <section
      id={id}
      ref={sectionRef}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: isMobile ? (reduceMotion ? "290svh" : "390svh") : runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-5 text-center sm:px-6">
        {isMobile ? (
          /* ================= MOBILE PORTRAIT SEQUENCED LAYOUT (<= 820px) ================= */
          <div className="relative flex h-full w-full items-center justify-center">
            {/* Beat 1: Tag line */}
            <motion.div
              style={{ opacity: mTagOp, y: mTagY }}
              className="local-text-scrim absolute inset-x-0 mx-auto max-w-[86vw] px-4 py-4"
            >
              <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.26em] text-starlight/85">
                2026 · THE STAR WARS EDITION
              </p>
            </motion.div>

            {/* Beat 2: Stacked THE / LEGACY / CONTINUES. (longest word <= 86vw, 0.25em -> 0.02em) */}
            <motion.div
              style={{ opacity: mTitleOp, scale: mTitleScale }}
              className="local-text-scrim absolute inset-x-0 mx-auto flex max-w-[90vw] flex-col items-center px-3 py-5"
            >
              <div className="relative overflow-hidden py-1">
                <h2
                  className="font-wordmark cinema-legible flex flex-col items-center text-[clamp(1.6rem,8.4vw,2.9rem)] font-extrabold uppercase leading-[1.06] text-starlight transition-[letter-spacing] duration-[1100ms] ease-out"
                  style={{
                    letterSpacing: reduceMotion || entered ? "0.02em" : "0.25em",
                  }}
                >
                  <span>THE</span>
                  <span>LEGACY</span>
                  <span>CONTINUES.</span>
                </h2>

                {!reduceMotion && entered && (
                  <span
                    aria-hidden="true"
                    className="legacy-gold-sheen animate-legacy-sweep font-wordmark pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-[clamp(1.6rem,8.4vw,2.9rem)] font-extrabold uppercase leading-[1.06] tracking-[0.02em]"
                  >
                    <span>THE</span>
                    <span>LEGACY</span>
                    <span>CONTINUES.</span>
                  </span>
                )}
              </div>
            </motion.div>

            {/* Beat 3: Era handoff + sub-line */}
            <motion.div
              style={{ opacity: mEraOp, y: mEraY }}
              className="local-text-scrim absolute inset-x-0 mx-auto flex max-w-[88vw] flex-col items-center px-4 py-5"
            >
              <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.28em] text-stellar">
                2027 · DEEP SPACE
              </p>
              <p className="font-cinema cinema-legible mt-4 max-w-[30ch] text-base font-extralight leading-relaxed text-starlight">
                Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.
                <br />
                Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
              </p>
            </motion.div>

            {/* Beat 4: 3 gold crawl lines shown ONE AT A TIME (never overlapping) */}
            {!reduceMotion && (
              <>
                <motion.p
                  style={{ opacity: mCrawl0Op }}
                  className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-[32ch] px-4 py-4 text-[15px] font-medium leading-relaxed text-stellar"
                >
                  {CRAWL_LINES[0]}
                </motion.p>
                <motion.p
                  style={{ opacity: mCrawl1Op }}
                  className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-[32ch] px-4 py-4 text-[15px] font-medium leading-relaxed text-stellar"
                >
                  {CRAWL_LINES[1]}
                </motion.p>
                <motion.p
                  style={{ opacity: mCrawl2Op }}
                  className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-[32ch] px-4 py-4 text-[15px] font-medium leading-relaxed text-stellar"
                >
                  {CRAWL_LINES[2]}
                </motion.p>
              </>
            )}
          </div>
        ) : (
          /* ================= DESKTOP LAYOUT (> 820px — 100% UNCHANGED) ================= */
          <motion.div
            style={{ opacity: deskCardOpacity, scale: deskCardScale }}
            className="local-text-scrim relative z-10 flex max-w-4xl flex-col items-center px-4 py-6"
          >
            <p className="font-mono-hud text-[11px] uppercase tracking-[0.32em] text-starlight/60 sm:text-xs">
              2026 · THE STAR WARS EDITION
            </p>

            <div className="relative mt-4 overflow-hidden py-1">
              <h2
                className="font-wordmark cinema-legible text-[clamp(1.65rem,4.9vw,4.25rem)] font-extrabold uppercase leading-[1.06] text-starlight transition-[letter-spacing] duration-[1200ms] ease-out"
                style={{
                  letterSpacing: reduceMotion || entered ? "0.02em" : "0.6em",
                }}
              >
                THE LEGACY CONTINUES.
              </h2>

              {!reduceMotion && entered && (
                <span
                  aria-hidden="true"
                  className="legacy-gold-sheen animate-legacy-sweep font-wordmark pointer-events-none absolute inset-0 flex items-center justify-center text-[clamp(1.65rem,4.9vw,4.25rem)] font-extrabold uppercase leading-[1.06] tracking-[0.02em]"
                >
                  THE LEGACY CONTINUES.
                </span>
              )}
            </div>

            <p className="font-mono-hud mt-4 text-xs uppercase tracking-[0.36em] text-stellar sm:text-sm">
              2027 · DEEP SPACE
            </p>

            <p className="font-cinema cinema-legible mt-5 max-w-2xl text-[15px] font-extralight leading-relaxed text-starlight/90 sm:text-xl">
              Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.
              Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
            </p>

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
                    y: deskCrawlY,
                    opacity: deskCrawlOpacity,
                    rotateX: 28,
                  }}
                  className="space-y-2 text-center font-cinema text-sm font-medium leading-snug tracking-[0.04em] text-stellar sm:text-[15px]"
                >
                  {CRAWL_LINES.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </motion.div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  )
}

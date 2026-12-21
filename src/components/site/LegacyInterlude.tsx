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
  runwayHeight = "300svh",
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

  // --- DESKTOP SEQUENTIAL TRANSFORMS (Title clear in top 32%, crawl lines revealed one by one below) ---
  const deskHeaderOp = useTransform(scrollYProgress, [0.02, 0.1, 0.72, 0.82], [0, 1, 1, 0])
  const deskHeaderY = useTransform(scrollYProgress, [0.02, 0.1, 0.72, 0.82], [14, 0, 0, -12])

  // Sub-line first, then each of the 3 crawl lines revealed strictly one by one (never stacked or tilted)
  const deskSubOp = useTransform(scrollYProgress, [0.08, 0.15, 0.28, 0.34], [0, 1, 1, 0])
  const deskCrawl0Op = useTransform(scrollYProgress, [0.34, 0.39, 0.46, 0.50], [0, 1, 1, 0])
  const deskCrawl1Op = useTransform(scrollYProgress, [0.50, 0.55, 0.62, 0.66], [0, 1, 1, 0])
  const deskCrawl2Op = useTransform(scrollYProgress, [0.66, 0.70, 0.76, 0.81], [0, 1, 1, 0])

  // --- MOBILE PORTRAIT SEQUENTIAL TRANSFORMS (Strictly one beat at a time — Part A preserved) ---
  const mTagOp = useTransform(scrollYProgress, [0.01, 0.06, 0.16, 0.20], [0, 1, 1, 0])
  const mTagY = useTransform(scrollYProgress, [0.01, 0.06, 0.20], [14, 0, -10])
  const mTitleOp = useTransform(scrollYProgress, [0.20, 0.25, 0.43, 0.48], [0, 1, 1, 0])
  const mTitleScale = useTransform(scrollYProgress, [0.20, 0.26, 0.48], [0.96, 1, 1.03])
  const mEraOp = useTransform(scrollYProgress, [0.48, 0.52, 0.60, 0.64], [0, 1, 1, 0])
  const mEraY = useTransform(scrollYProgress, [0.48, 0.52, 0.64], [14, 0, -10])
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
      <div className="sticky top-0 flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-5 text-center sm:px-8">
        {isMobile ? (
          /* ================= MOBILE PORTRAIT (SINGLE <h2> NODE — ZERO DUPLICATE LETTERS) ================= */
          <div className="relative flex h-full w-full items-center justify-center">
            <motion.div
              style={{ opacity: mTagOp, y: mTagY }}
              className="local-text-scrim absolute inset-x-0 mx-auto max-w-[86vw] px-4 py-4"
            >
              <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.26em] text-starlight/85">
                2026 · THE STAR WARS EDITION
              </p>
            </motion.div>

            <motion.div
              style={{ opacity: mTitleOp, scale: mTitleScale }}
              className="local-text-scrim absolute inset-x-0 mx-auto flex max-w-[90vw] flex-col items-center px-3 py-5"
            >
              <h2
                className={`font-wordmark cinema-legible flex flex-col items-center text-[clamp(1.6rem,8.4vw,2.9rem)] font-extrabold uppercase leading-[1.06] transition-[letter-spacing] duration-[1000ms] ease-out ${
                  !reduceMotion && entered
                    ? "legacy-single-sheen animate-legacy-single-sweep"
                    : "text-starlight"
                }`}
                style={{
                  letterSpacing: reduceMotion || entered ? "0.02em" : "0.24em",
                }}
              >
                <span>THE</span>
                <span>LEGACY</span>
                <span>CONTINUES.</span>
              </h2>
            </motion.div>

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
          /* ================= DESKTOP LAYOUT (> 820px): Top 32% clear of ship, single-node 2-line title, one-by-one crawl ================= */
          <div className="relative flex h-full w-full flex-col items-center justify-between pb-[12svh] pt-[11svh]">
            {/* Top 32% Band: 2026 tag -> two-line THE LEGACY / CONTINUES. -> 2027 stamp */}
            <motion.div
              style={{ opacity: deskHeaderOp, y: deskHeaderY }}
              className="local-text-scrim relative z-10 flex max-w-4xl flex-col items-center px-8 py-4"
            >
              <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.32em] text-starlight/80">
                2026 · THE STAR WARS EDITION
              </p>

              {/* Single <h2> with built-in gold gradient sweep — zero duplicate DOM text */}
              <h2
                className={`font-wordmark cinema-legible mt-3 flex flex-col items-center text-[clamp(2.2rem,4.5vw,4rem)] font-extrabold uppercase leading-[1.04] transition-[letter-spacing] duration-[1000ms] ease-out ${
                  !reduceMotion && entered
                    ? "legacy-single-sheen animate-legacy-single-sweep"
                    : "text-starlight"
                }`}
                style={{
                  letterSpacing: reduceMotion || entered ? "0.02em" : "0.32em",
                }}
              >
                <span>THE LEGACY</span>
                <span>CONTINUES.</span>
              </h2>

              <p className="font-mono-hud cinema-legible mt-3.5 text-xs uppercase tracking-[0.36em] text-stellar">
                2027 · DEEP SPACE
              </p>
            </motion.div>

            {/* Lower Clear Band (below the ship): sub-line & 3 crawl lines revealed strictly one by one (>=17px, 1.5 lh) */}
            <div className="relative flex h-24 w-full max-w-3xl items-center justify-center">
              <motion.p
                style={{ opacity: deskSubOp }}
                className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-light leading-[1.5] text-starlight"
              >
                Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.{" "}
                Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
              </motion.p>

              {!reduceMotion && (
                <>
                  <motion.p
                    style={{ opacity: deskCrawl0Op }}
                    className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-medium leading-[1.5] text-stellarlight"
                  >
                    {CRAWL_LINES[0]}
                  </motion.p>
                  <motion.p
                    style={{ opacity: deskCrawl1Op }}
                    className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-medium leading-[1.5] text-stellarlight"
                  >
                    {CRAWL_LINES[1]}
                  </motion.p>
                  <motion.p
                    style={{ opacity: deskCrawl2Op }}
                    className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-medium leading-[1.5] text-stellarlight"
                  >
                    {CRAWL_LINES[2]}
                  </motion.p>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

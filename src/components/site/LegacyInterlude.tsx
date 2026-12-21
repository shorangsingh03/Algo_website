import { useEffect, useRef, useState } from "react"
import { getBeatById } from "@/config/beats"
import { getLatestFrameTelemetry, subscribeFrameTelemetry } from "@/lib/frames"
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

function windowAlpha(t: number, a: number, b: number, c: number, d: number): number {
  if (t <= a || t >= d) return 0
  if (t < b) return (t - a) / Math.max(0.001, b - a)
  if (t > c) return (d - t) / Math.max(0.001, d - c)
  return 1
}

export default function LegacyInterlude({
  id = "legacy-bridge",
  frameStart = 142,
  frameEnd = 198,
  runwayHeight = "310svh",
  onLegacy,
}: LegacyInterludeProps) {
  const { liteMode } = useSiteExperience()
  const [entered, setEntered] = useState(false)
  const enteredRef = useRef(false)
  const legacyHookRef = useRef(false)
  const [isMobile, setIsMobile] = useState<boolean>(
    () => typeof window !== "undefined" && window.innerWidth <= 820,
  )

  // Direct DOM refs updated from displayedFrame telemetry (zero React re-renders per frame!)
  const deskHeaderRef = useRef<HTMLDivElement>(null)
  const deskSubRef = useRef<HTMLParagraphElement>(null)
  const deskCrawlRefs = useRef<Array<HTMLParagraphElement | null>>([null, null, null])

  const mTagRef = useRef<HTMLDivElement>(null)
  const mTitleRef = useRef<HTMLDivElement>(null)
  const mEraRef = useRef<HTMLDivElement>(null)
  const mCrawlRefs = useRef<Array<HTMLParagraphElement | null>>([null, null, null])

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

  useEffect(() => {
    const apply = (displayedFrame: number) => {
      const legacyBeat = getBeatById("legacy")
      const start = legacyBeat ? legacyBeat.startFrame : 142
      const end = legacyBeat ? legacyBeat.endFrame : 176
      const uiIn = legacyBeat ? legacyBeat.uiIn : 150 // ~1.2s of pure capital ship before card enters!
      const uiOut = legacyBeat ? legacyBeat.uiOut : 173

      // Normalized progress inside the Legacy card window [0..1]
      const tCard = (displayedFrame - uiIn) / Math.max(1, uiOut - uiIn)
      const inBeat = displayedFrame >= start && displayedFrame <= end + 1

      if (inBeat && displayedFrame >= uiIn && !enteredRef.current) {
        enteredRef.current = true
        setEntered(true)
      }
      if (inBeat && !legacyHookRef.current) {
        legacyHookRef.current = true
        onLegacy?.()
      }

      if (!isMobile) {
        // DESKTOP: Header holds in top 32% clear of ship across [0..1]; sub-line & 3 crawl lines sequence below
        const headerOp = windowAlpha(tCard, 0, 0.1, 0.88, 1)
        const headerY = (1 - headerOp) * (tCard < 0.5 ? 14 : -10)
        if (deskHeaderRef.current) {
          deskHeaderRef.current.style.opacity = headerOp.toFixed(3)
          deskHeaderRef.current.style.transform = `translate3d(0, ${headerY.toFixed(1)}px, 0)`
        }

        const subOp = reduceMotion
          ? headerOp
          : windowAlpha(tCard, 0.04, 0.12, 0.28, 0.34)
        if (deskSubRef.current) {
          deskSubRef.current.style.opacity = subOp.toFixed(3)
        }

        if (!reduceMotion) {
          const wins: Array<[number, number, number, number]> = [
            [0.34, 0.4, 0.5, 0.56],
            [0.56, 0.62, 0.72, 0.78],
            [0.78, 0.83, 0.91, 0.98],
          ]
          for (let i = 0; i < 3; i++) {
            const el = deskCrawlRefs.current[i]
            if (el) el.style.opacity = windowAlpha(tCard, ...wins[i]).toFixed(3)
          }
        }
      } else {
        // MOBILE PORTRAIT: strictly one text beat at a time across [start..end] (0% overlap!)
        const tMob = (displayedFrame - start) / Math.max(1, end - start)
        if (mTagRef.current) {
          mTagRef.current.style.opacity = windowAlpha(tMob, 0.08, 0.14, 0.22, 0.26).toFixed(3)
        }
        if (mTitleRef.current) {
          const op = windowAlpha(tMob, 0.26, 0.31, 0.5, 0.55)
          mTitleRef.current.style.opacity = op.toFixed(3)
          mTitleRef.current.style.transform = `scale(${(0.97 + op * 0.03).toFixed(4)})`
        }
        if (mEraRef.current) {
          mEraRef.current.style.opacity = windowAlpha(
            tMob,
            0.55,
            0.6,
            reduceMotion ? 0.9 : 0.7,
            reduceMotion ? 0.96 : 0.74,
          ).toFixed(3)
        }
        if (!reduceMotion) {
          const mWins: Array<[number, number, number, number]> = [
            [0.74, 0.77, 0.8, 0.82],
            [0.82, 0.85, 0.88, 0.9],
            [0.9, 0.92, 0.95, 0.98],
          ]
          for (let i = 0; i < 3; i++) {
            const el = mCrawlRefs.current[i]
            if (el) el.style.opacity = windowAlpha(tMob, ...mWins[i]).toFixed(3)
          }
        }
      }
    }

    apply(getLatestFrameTelemetry().displayedFrame)
    return subscribeFrameTelemetry(({ displayedFrame }) => apply(displayedFrame))
  }, [isMobile, reduceMotion, onLegacy])

  return (
    <section
      id={id}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: isMobile ? (reduceMotion ? "290svh" : "390svh") : runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div className="sticky top-0 flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-5 text-center sm:px-8">
        {isMobile ? (
          <div className="relative flex h-full w-full items-center justify-center">
            <div
              ref={mTagRef}
              style={{ opacity: 0 }}
              className="local-text-scrim absolute inset-x-0 mx-auto max-w-[86vw] px-4 py-4 will-change-[opacity]"
            >
              <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.26em] text-starlight/85">
                2026 · THE STAR WARS EDITION
              </p>
            </div>

            <div
              ref={mTitleRef}
              style={{ opacity: 0 }}
              className="local-text-scrim absolute inset-x-0 mx-auto flex max-w-[90vw] flex-col items-center px-3 py-5 will-change-[transform,opacity]"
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
            </div>

            <div
              ref={mEraRef}
              style={{ opacity: 0 }}
              className="local-text-scrim absolute inset-x-0 mx-auto flex max-w-[88vw] flex-col items-center px-4 py-5 will-change-[opacity]"
            >
              <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.28em] text-stellar">
                2027 · DEEP SPACE
              </p>
              <p className="font-cinema cinema-legible mt-4 max-w-[30ch] text-base font-extralight leading-relaxed text-starlight">
                Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.
                <br />
                Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
              </p>
            </div>

            {!reduceMotion &&
              CRAWL_LINES.map((line, i) => (
                <p
                  key={i}
                  ref={(el) => {
                    mCrawlRefs.current[i] = el
                  }}
                  style={{ opacity: 0 }}
                  className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-[32ch] px-4 py-4 text-[15px] font-medium leading-relaxed text-stellar will-change-[opacity]"
                >
                  {line}
                </p>
              ))}
          </div>
        ) : (
          /* DESKTOP: Top 32% clear of ship, single-node two-line title, one-by-one crawl below */
          <div className="relative flex h-full w-full flex-col items-center justify-between pb-[12svh] pt-[11svh]">
            <div
              ref={deskHeaderRef}
              style={{ opacity: 0 }}
              className="local-text-scrim relative z-10 flex max-w-4xl flex-col items-center px-8 py-4 will-change-[transform,opacity]"
            >
              <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.32em] text-starlight/80">
                2026 · THE STAR WARS EDITION
              </p>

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
            </div>

            <div className="relative flex h-24 w-full max-w-3xl items-center justify-center">
              <p
                ref={deskSubRef}
                style={{ opacity: 0 }}
                className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-light leading-[1.5] text-starlight will-change-[opacity]"
              >
                Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.{" "}
                Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
              </p>

              {!reduceMotion &&
                CRAWL_LINES.map((line, i) => (
                  <p
                    key={i}
                    ref={(el) => {
                      deskCrawlRefs.current[i] = el
                    }}
                    style={{ opacity: 0 }}
                    className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-medium leading-[1.5] text-stellarlight will-change-[opacity]"
                  >
                    {line}
                  </p>
                ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

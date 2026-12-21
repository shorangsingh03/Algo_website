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

  const deskHeaderRef = useRef<HTMLDivElement>(null)
  const deskSubRef = useRef<HTMLParagraphElement>(null)
  const deskCrawlRefs = useRef<Array<HTMLParagraphElement | null>>([null, null, null])

  const mTagRef = useRef<HTMLDivElement>(null)
  const mTitleRef = useRef<HTMLDivElement>(null)
  const mEraRef = useRef<HTMLDivElement>(null)
  const mSubRef = useRef<HTMLDivElement>(null)
  const mCrawlRefs = useRef<Array<HTMLDivElement | null>>([null, null, null])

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
    const legacyBeat = getBeatById("legacy")
    const start = legacyBeat ? legacyBeat.startFrame : 142
    const end = legacyBeat ? legacyBeat.endFrame : 176
    const uiIn = legacyBeat ? legacyBeat.uiIn : 150
    const uiOut = legacyBeat ? legacyBeat.uiOut : 173
    const deskWins: Array<[number, number, number, number]> = [
      [0.34, 0.4, 0.5, 0.56],
      [0.56, 0.62, 0.72, 0.78],
      [0.78, 0.83, 0.91, 0.98],
    ]
    const mobWins: Array<[number, number, number, number]> = [
      [0.68, 0.71, 0.76, 0.78],
      [0.78, 0.81, 0.86, 0.88],
      [0.88, 0.91, 0.96, 0.99],
    ]

    const setOpacity = (el: HTMLElement | null, value: number) => {
      if (!el) return
      const s = value.toFixed(3)
      if (el.style.opacity !== s) el.style.opacity = s
    }

    let lastApplied = Number.NaN

    const apply = (displayedFrame: number) => {
      const inBeat = displayedFrame >= start && displayedFrame <= end + 1

      if (inBeat && displayedFrame >= (isMobile ? start + 4 : uiIn) && !enteredRef.current) {
        enteredRef.current = true
        setEntered(true)
      }
      if (inBeat && !legacyHookRef.current) {
        legacyHookRef.current = true
        onLegacy?.()
      }

      // Offscreen sections don't need per-frame style writes; IO re-applies on entry.
      if (!inViewRef.current || displayedFrame === lastApplied) return
      lastApplied = displayedFrame

      const tCard = (displayedFrame - uiIn) / Math.max(1, uiOut - uiIn)

      if (!isMobile) {
        // DESKTOP (>820px) — 100% UNCHANGED from Part 2
        const headerOp = windowAlpha(tCard, 0, 0.1, 0.88, 1)
        const headerY = (1 - headerOp) * (tCard < 0.5 ? 14 : -10)
        if (deskHeaderRef.current) {
          setOpacity(deskHeaderRef.current, headerOp)
          const tf = `translate3d(0, ${headerY.toFixed(1)}px, 0)`
          if (deskHeaderRef.current.style.transform !== tf) {
            deskHeaderRef.current.style.transform = tf
          }
        }

        const subOp = reduceMotion
          ? headerOp
          : windowAlpha(tCard, 0.04, 0.12, 0.28, 0.34)
        setOpacity(deskSubRef.current, subOp)

        if (!reduceMotion) {
          for (let i = 0; i < 3; i++) {
            setOpacity(deskCrawlRefs.current[i], windowAlpha(tCard, ...deskWins[i]))
          }
        }
      } else {
        // MOBILE PORTRAIT: strictly ONE text layer at a time across [start..end] (ZERO overlap!)
        // Non-overlapping windows: Tag -> Title -> Era -> Sub-line -> Crawl 1 -> Crawl 2 -> Crawl 3
        const tMob = (displayedFrame - start) / Math.max(1, end - start)

        setOpacity(mTagRef.current, windowAlpha(tMob, 0.04, 0.08, 0.14, 0.18))

        if (mTitleRef.current) {
          const op = windowAlpha(tMob, 0.18, 0.22, 0.38, 0.42)
          setOpacity(mTitleRef.current, op)
          const tf = `scale(${(0.97 + op * 0.03).toFixed(4)})`
          if (mTitleRef.current.style.transform !== tf) {
            mTitleRef.current.style.transform = tf
          }
        }

        setOpacity(mEraRef.current, windowAlpha(tMob, 0.42, 0.45, 0.51, 0.54))
        setOpacity(
          mSubRef.current,
          windowAlpha(
            tMob,
            0.54,
            0.58,
            reduceMotion ? 0.9 : 0.65,
            reduceMotion ? 0.96 : 0.68,
          ),
        )

        if (!reduceMotion) {
          for (let i = 0; i < 3; i++) {
            setOpacity(mCrawlRefs.current[i], windowAlpha(tMob, ...mobWins[i]))
          }
        }
      }
    }

    applyFrameRef.current = apply
    apply(getLatestFrameTelemetry().displayedFrame)
    const unsub = subscribeFrameTelemetry(({ displayedFrame }) => apply(displayedFrame))
    return () => {
      applyFrameRef.current = () => {}
      unsub()
    }
  }, [isMobile, reduceMotion, onLegacy])

  return (
    <section
      ref={sectionRef}
      id={id}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: isMobile ? (reduceMotion ? "290svh" : "390svh") : runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-5 text-center sm:px-8">
        {isMobile ? (
          /* ================= MOBILE PORTRAIT (<= 820px): 100% width, max-w min(92vw, 520px), margin-inline auto, min-w-0 ================= */
          <div className="relative h-full w-full min-w-0">
            {/* Beat 1: Tag Line */}
            <div
              ref={mTagRef}
              style={{ opacity: 0 }}
              className="absolute inset-0 flex w-full min-w-0 items-center justify-center will-change-[opacity]"
            >
              <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                <p className="font-mono-hud cinema-legible w-full text-xs uppercase tracking-[0.24em] text-starlight/90 [text-wrap:balance]">
                  2026 · THE STAR WARS EDITION
                </p>
              </div>
            </div>

            {/* Beat 2: Stacked THE / LEGACY / CONTINUES. (longest word <= 84vw, 0.2em -> 0.02em) */}
            <div
              ref={mTitleRef}
              style={{ opacity: 0 }}
              className="absolute inset-0 flex w-full min-w-0 items-center justify-center will-change-[transform,opacity]"
            >
              <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                <h2
                  className={`font-wordmark cinema-legible flex w-full min-w-0 flex-col items-center text-[clamp(24px,7.4vw,44px)] font-extrabold uppercase leading-[1.08] transition-[letter-spacing] duration-[1000ms] ease-out ${
                    !reduceMotion && entered
                      ? "legacy-single-sheen animate-legacy-single-sweep"
                      : "text-starlight"
                  }`}
                  style={{
                    letterSpacing: reduceMotion || entered ? "0.02em" : "0.2em",
                  }}
                >
                  <span className="block w-full">THE</span>
                  <span className="block w-full">LEGACY</span>
                  <span className="block w-full">CONTINUES.</span>
                </h2>
              </div>
            </div>

            {/* Beat 3: Era Stamp */}
            <div
              ref={mEraRef}
              style={{ opacity: 0 }}
              className="absolute inset-0 flex w-full min-w-0 items-center justify-center will-change-[opacity]"
            >
              <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                <p className="font-mono-hud cinema-legible w-full text-xs uppercase tracking-[0.26em] text-stellar [text-wrap:balance]">
                  2027 · DEEP SPACE
                </p>
              </div>
            </div>

            {/* Beat 4: Full-Width 16px Balanced Sub-line */}
            <div
              ref={mSubRef}
              style={{ opacity: 0 }}
              className="absolute inset-0 flex w-full min-w-0 items-center justify-center will-change-[opacity]"
            >
              <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                <p className="font-cinema cinema-legible w-full text-[16px] font-light leading-[1.55] text-starlight [text-wrap:balance]">
                  Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.
                  Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
                </p>
              </div>
            </div>

            {/* Beat 5-7: 3 Crawl Lines ONE AT A TIME (15px, full width, centred, balanced) */}
            {!reduceMotion &&
              CRAWL_LINES.map((line, i) => (
                <div
                  key={i}
                  ref={(el) => {
                    mCrawlRefs.current[i] = el
                  }}
                  style={{ opacity: 0 }}
                  className="absolute inset-0 flex w-full min-w-0 items-center justify-center will-change-[opacity]"
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <p className="font-cinema cinema-legible w-full text-[15px] font-medium leading-[1.55] text-stellar [text-wrap:balance]">
                      {line}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          /* ================= DESKTOP (> 820px) — 100% UNCHANGED ================= */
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

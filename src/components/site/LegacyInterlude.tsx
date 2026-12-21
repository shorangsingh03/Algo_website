import { useCallback, useEffect, useRef, useState } from "react"
import { LEGACY_CLOCK_SEC, MOTION_EASE, MOTION_SPEC, getMotionScale } from "@/config/motion"
import { useFilmReady } from "@/lib/useFilmReady"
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

type LegacyClockStage =
  | "idle"
  | "ship"
  | "tag"
  | "title"
  | "era"
  | "sub"
  | "crawl0"
  | "crawl1"
  | "crawl2"
  | "exiting"
  | "fast-exit"

export default function LegacyInterlude({
  id = "legacy-bridge",
  frameStart = 142,
  frameEnd = 198,
  runwayHeight = "450svh",
  onLegacy,
}: LegacyInterludeProps) {
  const { liteMode } = useSiteExperience()
  const [stage, setStage] = useState<LegacyClockStage>("idle")
  const [titleCollapsed, setTitleCollapsed] = useState(false)
  const [isMobile, setIsMobile] = useState<boolean>(
    () => typeof window !== "undefined" && window.innerWidth <= 820,
  )

  const timersRef = useRef<number[]>([])
  const activeRunRef = useRef(false)
  const onLegacyRef = useRef(onLegacy)
  onLegacyRef.current = onLegacy

  const clearTimers = useCallback(() => {
    for (const idTimer of timersRef.current) window.clearTimeout(idTimer)
    timersRef.current = []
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

  const handleVisibleChange = useCallback(
    (visible: boolean) => {
      clearTimers()
      if (!visible) {
        if (activeRunRef.current) {
          activeRunRef.current = false
          setStage("fast-exit")
          const fastOutMs = Math.round(MOTION_SPEC.legacyFastExitSec * 1000)
          timersRef.current.push(
            window.setTimeout(() => {
              setStage("idle")
              setTitleCollapsed(false)
            }, fastOutMs),
          )
        } else {
          setStage("idle")
          setTitleCollapsed(false)
        }
        return
      }

      // Clock-driven entrance once triggered by displayedFrame threshold (Task 6)
      activeRunRef.current = true
      onLegacyRef.current?.()
      setStage("ship")
      setTitleCollapsed(false)

      const scale = getMotionScale(liteMode)
      const ms = (sec: number) => Math.round(sec * 1000 * scale)

      const schedule = (sec: number, fn: () => void) => {
        timersRef.current.push(window.setTimeout(fn, ms(sec)))
      }

      // 0..1.2s ship alone -> 1.2s tag -> 1.8s title (1.0s collapse + gold sweep) -> 3.0s era ->
      // 3.4s sub-line -> 3.9s / 4.4s / 4.9s crawl lines -> 5.0s..5.6s card exit
      schedule(LEGACY_CLOCK_SEC.tagIn, () => setStage("tag"))
      schedule(LEGACY_CLOCK_SEC.titleIn, () => {
        setStage("title")
        // Trigger letter-spacing collapse on next paint so CSS transition runs smoothly over 1.0s
        timersRef.current.push(window.setTimeout(() => setTitleCollapsed(true), 30))
      })
      schedule(LEGACY_CLOCK_SEC.eraIn, () => setStage("era"))
      schedule(LEGACY_CLOCK_SEC.subLineIn, () => setStage("sub"))
      if (!reduceMotion) {
        schedule(LEGACY_CLOCK_SEC.crawlIn[0], () => setStage("crawl0"))
        schedule(LEGACY_CLOCK_SEC.crawlIn[1], () => setStage("crawl1"))
        schedule(LEGACY_CLOCK_SEC.crawlIn[2], () => setStage("crawl2"))
      }
      schedule(LEGACY_CLOCK_SEC.cardExitStart, () => setStage("exiting"))
      schedule(LEGACY_CLOCK_SEC.cardExitEnd, () => {
        activeRunRef.current = false
        setStage("idle")
      })
    },
    [clearTimers, liteMode, reduceMotion],
  )

  useEffect(() => () => clearTimers(), [clearTimers])

  // Exclusive coordinator registers Legacy over frames 142..174 (hyperjump 176..198 stays clean!)
  const filmReadyRef = useFilmReady<HTMLDivElement>(142, 174, 2, {
    groupId: "legacy",
    zone: "top",
    mobileZone: "top",
    parallax: false,
    onVisibleChange: handleVisibleChange,
  })

  const rank: Record<LegacyClockStage, number> = {
    idle: 0,
    ship: 1,
    tag: 2,
    title: 3,
    era: 4,
    sub: 5,
    crawl0: 6,
    crawl1: 7,
    crawl2: 8,
    exiting: 9,
    "fast-exit": 10,
  }
  const r = rank[stage]
  const cardExiting = stage === "exiting" || stage === "fast-exit" || stage === "idle"
  const cardFadeMs =
    stage === "fast-exit"
      ? Math.round(MOTION_SPEC.legacyFastExitSec * 1000)
      : Math.round(LEGACY_CLOCK_SEC.cardExitDuration * 1000 * getMotionScale(liteMode))

  const showDeskTag = r >= rank.tag && !cardExiting
  const showDeskTitle = r >= rank.title && !cardExiting
  const showDeskEra = r >= rank.era && !cardExiting
  const showDeskSub = stage === "sub" || (reduceMotion && r >= rank.sub && !cardExiting)
  const activeCrawlIdx =
    stage === "crawl0" ? 0 : stage === "crawl1" ? 1 : stage === "crawl2" ? 2 : -1

  const collapseMs = Math.round(LEGACY_CLOCK_SEC.titleCollapseDuration * 1000 * getMotionScale(liteMode))
  const inEase = MOTION_EASE.inCss
  const outEase = MOTION_EASE.outCss

  return (
    <section
      id={id}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: isMobile ? (reduceMotion ? "290svh" : "390svh") : runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div className="sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-5 pt-[var(--nav-clear-top)] text-center sm:px-8">
        <div
          ref={filmReadyRef}
          className="relative h-full w-full min-w-0 will-change-[transform,opacity]"
        >
          <div
            className="relative h-full w-full min-w-0"
            style={{
              opacity: cardExiting ? 0 : 1,
              transition: `opacity ${cardFadeMs}ms ${cardExiting ? outEase : inEase}`,
            }}
          >
            {isMobile ? (
              /* ================= MOBILE PORTRAIT (<= 820px): STRICTLY ONE LAYER AT A TIME ================= */
              <div className="relative h-full w-full min-w-0">
                {/* 1.2s Tag */}
                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[6svh]"
                  style={{
                    opacity: stage === "tag" ? 1 : 0,
                    transform: stage === "tag" ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                    transition: `opacity 320ms ${inEase}, transform 320ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <p className="font-mono-hud cinema-legible w-full text-xs uppercase tracking-[0.24em] text-starlight/90 [text-wrap:balance]">
                      2026 · THE STAR WARS EDITION
                    </p>
                  </div>
                </div>

                {/* 1.8s Title (1.0s letter-spacing collapse + gold sweep) */}
                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[4svh]"
                  style={{
                    opacity: stage === "title" ? 1 : 0,
                    transform: stage === "title" ? "scale(1)" : "scale(0.97)",
                    transition: `opacity 380ms ${inEase}, transform 380ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <h2
                      className={`font-wordmark cinema-legible flex w-full min-w-0 flex-col items-center text-[clamp(24px,7.4vw,44px)] font-extrabold uppercase leading-[1.08] ${
                        !reduceMotion && titleCollapsed
                          ? "legacy-single-sheen animate-legacy-single-sweep"
                          : "text-starlight"
                      }`}
                      style={{
                        letterSpacing: reduceMotion || titleCollapsed ? "0.02em" : "0.2em",
                        transition: `letter-spacing ${collapseMs}ms ${inEase}`,
                      }}
                    >
                      <span className="block w-full">THE</span>
                      <span className="block w-full">LEGACY</span>
                      <span className="block w-full">CONTINUES.</span>
                    </h2>
                  </div>
                </div>

                {/* 3.0s Era */}
                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[6svh]"
                  style={{
                    opacity: stage === "era" ? 1 : 0,
                    transform: stage === "era" ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                    transition: `opacity 320ms ${inEase}, transform 320ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <p className="font-mono-hud cinema-legible w-full text-xs uppercase tracking-[0.26em] text-stellar [text-wrap:balance]">
                      2027 · DEEP SPACE
                    </p>
                  </div>
                </div>

                {/* 3.4s Sub-line */}
                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[5svh]"
                  style={{
                    opacity: stage === "sub" ? 1 : 0,
                    transform: stage === "sub" ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                    transition: `opacity 340ms ${inEase}, transform 340ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <p className="font-cinema cinema-legible w-full text-[16px] font-light leading-[1.55] text-starlight [text-wrap:balance]">
                      Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.
                      Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
                    </p>
                  </div>
                </div>

                {/* 3.9s / 4.4s / 4.9s Crawl lines one by one */}
                {!reduceMotion &&
                  CRAWL_LINES.map((line, i) => (
                    <div
                      key={i}
                      className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[5svh]"
                      style={{
                        opacity: activeCrawlIdx === i ? 1 : 0,
                        transform: activeCrawlIdx === i ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                        transition: `opacity 320ms ${inEase}, transform 320ms ${inEase}`,
                      }}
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
              /* ================= DESKTOP (> 820px): Top Third Clear of Ship + Exact Clock Sequence ================= */
              <div className="relative flex h-full w-full flex-col items-center justify-between pb-[10svh] pt-[3svh]">
                <div className="local-text-scrim relative z-10 flex max-w-4xl flex-col items-center px-8 py-4">
                  {/* 1.2s Tag */}
                  <p
                    className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.32em] text-starlight/85"
                    style={{
                      opacity: showDeskTag ? 1 : 0,
                      transform: showDeskTag ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                      transition: `opacity 450ms ${inEase}, transform 450ms ${inEase}`,
                    }}
                  >
                    2026 · THE STAR WARS EDITION
                  </p>

                  {/* 1.8s Title: 1.0s letter-spacing collapse + gold sweep */}
                  <h2
                    className={`font-wordmark cinema-legible mt-3 flex flex-col items-center text-[clamp(2.2rem,4.5vw,4rem)] font-extrabold uppercase leading-[1.04] ${
                      !reduceMotion && titleCollapsed
                        ? "legacy-single-sheen animate-legacy-single-sweep"
                        : "text-starlight"
                    }`}
                    style={{
                      opacity: showDeskTitle ? 1 : 0,
                      letterSpacing: reduceMotion || titleCollapsed ? "0.02em" : "0.32em",
                      transition: `opacity 550ms ${inEase}, letter-spacing ${collapseMs}ms ${inEase}`,
                    }}
                  >
                    <span>THE LEGACY</span>
                    <span>CONTINUES.</span>
                  </h2>

                  {/* 3.0s Era Stamp */}
                  <p
                    className="font-mono-hud cinema-legible mt-3.5 text-xs uppercase tracking-[0.36em] text-stellar"
                    style={{
                      opacity: showDeskEra ? 1 : 0,
                      transform: showDeskEra ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                      transition: `opacity 450ms ${inEase}, transform 450ms ${inEase}`,
                    }}
                  >
                    2027 · DEEP SPACE
                  </p>
                </div>

                {/* Lower Clear Band: 3.4s Sub-line -> 3.9s / 4.4s / 4.9s Crawl lines one by one */}
                <div className="relative flex h-24 w-full max-w-3xl items-center justify-center">
                  <p
                    className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-light leading-[1.5] text-starlight"
                    style={{
                      opacity: showDeskSub ? 1 : 0,
                      transform: showDeskSub ? "translate3d(0,0,0)" : "translate3d(0,12px,0)",
                      transition: `opacity 420ms ${inEase}, transform 420ms ${inEase}`,
                    }}
                  >
                    Last year, we <strong className="font-bold text-white">fought</strong> for the galaxy.{" "}
                    Now, the <strong className="font-bold text-white">legacy</strong> enters deep space.
                  </p>

                  {!reduceMotion &&
                    CRAWL_LINES.map((line, i) => (
                      <p
                        key={i}
                        className="local-text-scrim font-cinema cinema-legible absolute inset-x-0 mx-auto max-w-2xl px-6 py-3 text-[18px] font-medium leading-[1.5] text-stellarlight"
                        style={{
                          opacity: activeCrawlIdx === i ? 1 : 0,
                          transform: activeCrawlIdx === i ? "translate3d(0,0,0)" : "translate3d(0,12px,0)",
                          transition: `opacity 380ms ${inEase}, transform 380ms ${inEase}`,
                        }}
                      >
                        {line}
                      </p>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

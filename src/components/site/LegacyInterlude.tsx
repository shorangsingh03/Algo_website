import { useCallback, useEffect, useRef, useState } from "react"
import { MOTION_EASE, MOTION_SPEC, getMotionScale } from "@/config/motion"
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
  runwayHeight = "290svh",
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

      activeRunRef.current = true
      onLegacyRef.current?.()
      setStage("ship")
      setTitleCollapsed(false)

      const scale = getMotionScale(liteMode)
      const ms = (sec: number) => Math.round(sec * 1000 * scale)
      const schedule = (sec: number, fn: () => void) => {
        timersRef.current.push(window.setTimeout(fn, ms(sec)))
      }

      schedule(1.1, () => setStage("tag"))
      schedule(1.75, () => {
        setStage("title")
        timersRef.current.push(window.setTimeout(() => setTitleCollapsed(true), 30))
      })
      schedule(2.95, () => setStage("era"))
      schedule(3.45, () => setStage("sub"))
      if (!reduceMotion) {
        schedule(4.15, () => setStage("crawl0"))
        schedule(4.85, () => setStage("crawl1"))
        schedule(5.55, () => setStage("crawl2"))
      }
      schedule(6.15, () => setStage("exiting"))
      schedule(6.75, () => {
        activeRunRef.current = false
        setStage("idle")
      })
    },
    [clearTimers, liteMode, reduceMotion],
  )

  useEffect(() => () => clearTimers(), [clearTimers])

  const filmReadyRef = useFilmReady<HTMLDivElement>(142, 174, 2, {
    groupId: "legacy",
    zone: "top",
    mobileZone: "top",
    minScrim: 0.45,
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
      : Math.round(500 * getMotionScale(liteMode))

  const showDeskTag = r >= rank.tag && !cardExiting
  const showDeskTitle = r >= rank.title && !cardExiting
  const showDeskEra = r >= rank.era && !cardExiting
  const showDeskSub = stage === "sub" || (reduceMotion && r >= rank.sub && !cardExiting)
  const activeCrawlIdx =
    stage === "crawl0" ? 0 : stage === "crawl1" ? 1 : stage === "crawl2" ? 2 : -1

  const collapseMs = Math.round(1150 * getMotionScale(liteMode))
  const inEase = MOTION_EASE.inCss
  const outEase = MOTION_EASE.outCss

  return (
    <section
      id={id}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: isMobile ? (reduceMotion ? "230svh" : "290svh") : runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div className="section-nav-safe sticky top-0 flex h-[100svh] w-full items-center justify-center overflow-hidden px-5 pb-10 text-center sm:px-8">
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
              <div className="relative h-full w-full min-w-0">
                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[4svh]"
                  style={{
                    opacity: stage === "tag" ? 1 : 0,
                    transform: stage === "tag" ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                    transition: `opacity 300ms ${inEase}, transform 300ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <p className="font-mono-hud cinema-legible w-full text-xs uppercase tracking-[0.22em] text-starlight/90 [text-wrap:balance]">
                      2026 · THE STAR WARS EDITION
                    </p>
                  </div>
                </div>

                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[3svh]"
                  style={{
                    opacity: stage === "title" ? 1 : 0,
                    transform: stage === "title" ? "scale(1)" : "scale(0.97)",
                    transition: `opacity 360ms ${inEase}, transform 360ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <h2
                      className={`font-wordmark cinema-legible flex w-full min-w-0 flex-col items-center text-[clamp(28px,8.2vw,44px)] font-bold uppercase leading-[1.06] ${
                        !reduceMotion && titleCollapsed
                          ? "legacy-single-sheen animate-legacy-single-sweep"
                          : "text-white"
                      }`}
                      style={{
                        letterSpacing: reduceMotion || titleCollapsed ? "0.04em" : "0.2em",
                        transition: `letter-spacing ${collapseMs}ms ${inEase}`,
                      }}
                    >
                      <span className="block w-full">THE</span>
                      <span className="block w-full">LEGACY</span>
                      <span className="block w-full">CONTINUES.</span>
                    </h2>
                  </div>
                </div>

                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[4svh]"
                  style={{
                    opacity: stage === "era" ? 1 : 0,
                    transform: stage === "era" ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                    transition: `opacity 300ms ${inEase}, transform 300ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <p className="font-mono-hud cinema-legible w-full text-xs uppercase tracking-[0.24em] text-stellar [text-wrap:balance]">
                      2027 · DEEP SPACE
                    </p>
                  </div>
                </div>

                <div
                  className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[4svh]"
                  style={{
                    opacity: stage === "sub" ? 1 : 0,
                    transform: stage === "sub" ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                    transition: `opacity 320ms ${inEase}, transform 320ms ${inEase}`,
                  }}
                >
                  <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                    <p className="font-body cinema-legible w-full text-[16px] font-normal leading-[1.6] text-starlight [text-wrap:balance]">
                      Last year, we <strong className="font-semibold text-white">fought</strong> for the galaxy.
                      Now, the <strong className="font-semibold text-white">legacy</strong> enters deep space.
                    </p>
                  </div>
                </div>

                {!reduceMotion &&
                  CRAWL_LINES.map((line, i) => (
                    <div
                      key={i}
                      className="absolute inset-0 flex w-full min-w-0 items-start justify-center pt-[4svh]"
                      style={{
                        opacity: activeCrawlIdx === i ? 1 : 0,
                        transform: activeCrawlIdx === i ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                        transition: `opacity 300ms ${inEase}, transform 300ms ${inEase}`,
                      }}
                    >
                      <div className="local-text-scrim mx-auto w-full min-w-0 max-w-[min(92vw,520px)] p-5 text-center">
                        <p className="font-body cinema-legible w-full text-[15px] font-medium leading-[1.6] text-stellarlight [text-wrap:balance]">
                          {line}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              /* DESKTOP: Strictly centered top third (clear of ship) + strictly centered lower band */
              <div className="relative flex h-full w-full flex-col items-center justify-between pb-[6svh] pt-[2svh]">
                <div className="local-text-scrim relative z-10 flex w-full max-w-4xl flex-col items-center px-8 py-4 text-center">
                  <p
                    className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.28em] text-starlight/85"
                    style={{
                      opacity: showDeskTag ? 1 : 0,
                      transform: showDeskTag ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                      transition: `opacity 420ms ${inEase}, transform 420ms ${inEase}`,
                    }}
                  >
                    2026 · THE STAR WARS EDITION
                  </p>

                  <h2
                    className={`font-wordmark cinema-legible mt-3 flex flex-col items-center text-[clamp(2rem,3.7vw,3.35rem)] font-bold uppercase leading-[1.02] ${
                      !reduceMotion && titleCollapsed
                        ? "legacy-single-sheen animate-legacy-single-sweep"
                        : "text-white"
                    }`}
                    style={{
                      opacity: showDeskTitle ? 1 : 0,
                      letterSpacing: reduceMotion || titleCollapsed ? "0.04em" : "0.28em",
                      transition: `opacity 500ms ${inEase}, letter-spacing ${collapseMs}ms ${inEase}`,
                    }}
                  >
                    <span>THE LEGACY</span>
                    <span>CONTINUES.</span>
                  </h2>

                  <p
                    className="font-mono-hud cinema-legible mt-3.5 text-xs uppercase tracking-[0.32em] text-stellar"
                    style={{
                      opacity: showDeskEra ? 1 : 0,
                      transform: showDeskEra ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
                      transition: `opacity 420ms ${inEase}, transform 420ms ${inEase}`,
                    }}
                  >
                    2027 · DEEP SPACE
                  </p>
                </div>

                {/* Centered lower band — explicitly centered horizontally so sub-line NEVER drifts left */}
                <div className="relative flex h-24 w-full items-center justify-center text-center">
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      opacity: showDeskSub ? 1 : 0,
                      transform: showDeskSub ? "translate3d(0,0,0)" : "translate3d(0,12px,0)",
                      transition: `opacity 400ms ${inEase}, transform 400ms ${inEase}`,
                    }}
                  >
                    <p className="local-text-scrim font-body cinema-legible max-w-2xl px-6 py-3 text-center text-[16px] font-normal leading-[1.55] text-starlight">
                      Last year, we <strong className="font-semibold text-white">fought</strong> for the galaxy.{" "}
                      Now, the <strong className="font-semibold text-white">legacy</strong> enters deep space.
                    </p>
                  </div>

                  {!reduceMotion &&
                    CRAWL_LINES.map((line, i) => (
                      <div
                        key={i}
                        className="absolute inset-0 flex items-center justify-center"
                        style={{
                          opacity: activeCrawlIdx === i ? 1 : 0,
                          transform: activeCrawlIdx === i ? "translate3d(0,0,0)" : "translate3d(0,12px,0)",
                          transition: `opacity 360ms ${inEase}, transform 360ms ${inEase}`,
                        }}
                      >
                        <p className="local-text-scrim font-body cinema-legible max-w-2xl px-6 py-3 text-center text-[16px] font-medium leading-[1.55] text-stellarlight">
                          {line}
                        </p>
                      </div>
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

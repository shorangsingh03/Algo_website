import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowDown, ArrowUpRight } from "lucide-react"
import { EVENTS, FESTIVAL } from "@/content/algorhythm"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import { getLatestFrameTelemetry, isPortraitViewport, subscribeFrameTelemetry } from "@/lib/frames"
import { scrimFor } from "@/lib/frameLuma"
import { useFilmReady } from "@/lib/useFilmReady"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"
import CountdownTimer from "@/components/ui/CountdownTimer"

type HeroStage = "idle" | "prologue" | "hero"
const INTRO_SEEN_KEY = "algorhythm_intro_seen_v1"

function readIntroSeen(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1"
  } catch {
    return false
  }
}

export default function SiteHero({ ignited }: { ignited: boolean }) {
  const { liteMode } = useSiteExperience()
  const [stage, setStage] = useState<HeroStage>("idle")
  const [showIdleHint, setShowIdleHint] = useState(false)
  const [isReturning] = useState<boolean>(() => readIntroSeen())
  const prologueScrimRef = useRef<HTMLParagraphElement>(null)

  const filmReadyRef = useFilmReady<HTMLDivElement>(0, 70, 2, {
    groupId: "hero",
    zone: "left",
    mobileZone: "bottom",
    minScrim: 0.44,
    parallax: true,
  })

  useEffect(() => {
    if (!ignited) return
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

    if (reduceMotion || isReturning) {
      const tFast = window.setTimeout(() => setStage("hero"), reduceMotion ? 200 : 1100)
      return () => window.clearTimeout(tFast)
    }

    const tPrologue = window.setTimeout(() => setStage("prologue"), 1650)
    const tHero = window.setTimeout(() => setStage("hero"), 3950)
    return () => {
      window.clearTimeout(tPrologue)
      window.clearTimeout(tHero)
    }
  }, [ignited, isReturning])

  useEffect(() => {
    if (stage !== "prologue") return
    let lastFrame = -999
    const apply = (frame: number) => {
      const el = prologueScrimRef.current
      if (!el) return
      const portrait = isPortraitViewport()
      const a = scrimFor(frame, "center", portrait ? "portrait" : "landscape")
      el.style.setProperty("--scrim-a", Math.max(0.45, a).toFixed(3))
    }
    const init = getLatestFrameTelemetry().displayedFrame
    apply(init)
    lastFrame = init
    return subscribeFrameTelemetry(({ displayedFrame }) => {
      if (Math.abs(displayedFrame - lastFrame) >= 3) {
        lastFrame = displayedFrame
        apply(displayedFrame)
      }
    })
  }, [stage])

  useEffect(() => {
    if (stage !== "hero") return
    const timer = window.setTimeout(() => {
      if (window.scrollY < 24) setShowIdleHint(true)
    }, 3200)

    const onScroll = () => {
      if (window.scrollY >= 24) {
        window.clearTimeout(timer)
        setShowIdleHint(false)
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("scroll", onScroll)
    }
  }, [stage])

  const prologueDur = scaledSec(0.75, liteMode)
  const heroDur = scaledSec(0.95, liteMode)
  const eventCountLabel = String(EVENTS.length).padStart(2, "0")

  return (
    <section
      data-frame-start="0"
      data-frame-end="72"
      aria-labelledby="hero-title"
      className="section-nav-safe relative flex min-h-[100svh] w-full flex-col justify-end overflow-x-clip px-5 pb-9 sm:min-h-[104svh] sm:px-10 sm:pb-12 lg:px-16"
    >
      <AnimatePresence mode="wait">
        {stage === "prologue" && (
          <motion.div
            key="hero-prologue"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.015 }}
            transition={{ duration: prologueDur, ease: MOTION_EASE.in }}
            className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-5 text-center"
          >
            <p
              ref={prologueScrimRef}
              className="local-text-scrim font-cinema cinema-legible mx-auto w-full max-w-[min(92vw,34ch)] px-5 py-5 text-[clamp(1.25rem,3.6vw,2.2rem)] font-normal leading-[1.36] tracking-[-0.02em] text-starlight/95 [text-wrap:balance] sm:max-w-3xl"
            >
              Have you ever <strong className="font-bold text-white">wondered</strong> what lies
              <br />
              beyond the <strong className="font-bold text-white">event horizon</strong>?
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        ref={filmReadyRef}
        className="mx-auto w-full min-w-0 max-w-[1380px] will-change-[transform,opacity]"
      >
        <motion.div
          initial={false}
          animate={stage === "hero" ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: heroDur, ease: MOTION_EASE.in }}
          className={stage === "hero" ? "pointer-events-auto" : "pointer-events-none"}
        >
          <div className="motion-drift">
            <div className="local-text-scrim w-full min-w-0 lg:max-w-[50vw]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-stellar">
                  {FESTIVAL.organisation}
                </span>
                <span aria-hidden="true" className="hidden h-3 w-px bg-starlight/25 sm:inline-block" />
                <CountdownTimer />
              </div>

              <h1
                id="hero-title"
                data-cursor-text
                className="font-wordmark hero-wordmark-tone mt-3.5 w-full max-w-full text-[clamp(1.85rem,7.2vw,2.9rem)] font-bold uppercase leading-[0.96] tracking-[0.04em] md:text-[clamp(2.6rem,4.8vw,4.35rem)] md:leading-[0.94] md:tracking-[0.05em]"
              >
                {FESTIVAL.name}
              </h1>

              <p className="font-body cinema-legible mt-4 max-w-[46ch] text-[15px] font-normal leading-relaxed text-starlight/90 md:text-[16px]">
                {FESTIVAL.tagline} {EVENTS.length} flagship robotics and coding arenas on{" "}
                <strong className="font-semibold text-white">{FESTIVAL.dateLabel}</strong>.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3 sm:mt-7">
                <a
                  href="#events"
                  data-magnetic
                  onClick={() => spaceAudio.onUi("tick")}
                  className="cinema-link font-mono-hud min-h-[40px] text-[11px] uppercase tracking-[0.18em]"
                >
                  <span>Explore {EVENTS.length} Arenas</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-stellar" />
                </a>

                <a
                  href="#about"
                  onClick={() => spaceAudio.onUi("tick")}
                  className="font-mono-hud inline-flex min-h-[40px] items-center text-[11px] uppercase tracking-[0.18em] text-starlight/75 transition hover:text-white"
                >
                  Mission Briefing
                </a>
              </div>
            </div>

            <div className="local-text-scrim mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-starlight/15 pt-4 sm:mt-11">
              <div className="font-mono-hud cinema-legible flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.15em] text-starlight/85 md:gap-x-8">
                <span>
                  <span className="font-tabular">{FESTIVAL.dateLabel}</span> ·{" "}
                  <span className="font-tabular">{FESTIVAL.startTime}</span> {FESTIVAL.timeZone}
                </span>
                <span>
                  <span className="font-tabular">{eventCountLabel}</span> Arenas
                </span>
                <span>Wadala, Mumbai</span>
              </div>

              <a
                href="#about"
                onClick={() => spaceAudio.onUi("tick")}
                className="font-mono-hud cinema-legible inline-flex min-h-[40px] items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-starlight/85 transition hover:text-stellarlight"
              >
                <span>{showIdleHint ? "Scroll to enter orbit" : "Scroll"}</span>
                <ArrowDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 text-stellar ${showIdleHint ? "animate-scroll-hint" : ""}`}
                />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

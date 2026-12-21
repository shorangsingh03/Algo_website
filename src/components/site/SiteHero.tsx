import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowDown, ArrowUpRight } from "lucide-react"
import { EVENTS, FESTIVAL } from "@/content/algorhythm"
import { spaceAudio } from "@/lib/audio"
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
  const [stage, setStage] = useState<HeroStage>("idle")
  const [showIdleHint, setShowIdleHint] = useState(false)
  const [isReturning] = useState<boolean>(() => readIntroSeen())

  useEffect(() => {
    if (!ignited) return
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

    // Returning visitors (sessionStorage) or reduced-motion skip the prologue hold completely
    if (reduceMotion || isReturning) {
      const tFast = window.setTimeout(() => setStage("hero"), reduceMotion ? 200 : 1150)
      return () => window.clearTimeout(tFast)
    }

    // First-visit timing contract:
    // Prologue enters at 1.65s (0.6s fade-in + 1.6s full hold = 2.2s, then 0.6s AnimatePresence exit = 2.8s total)
    const tPrologue = window.setTimeout(() => setStage("prologue"), 1650)
    const tHero = window.setTimeout(() => setStage("hero"), 3850)
    return () => {
      window.clearTimeout(tPrologue)
      window.clearTimeout(tHero)
    }
  }, [ignited, isReturning])

  // Subtle animated scroll hint after 3s idle on the hero (hides immediately once the user scrolls)
  useEffect(() => {
    if (stage !== "hero") return
    let timer = window.setTimeout(() => {
      if (window.scrollY < 24) setShowIdleHint(true)
    }, 3000)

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

  return (
    <section
      data-frame-start="0"
      data-frame-end="72"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-x-clip px-5 pb-10 pt-24 sm:min-h-[112svh] sm:px-10 sm:pb-16 sm:pt-28 lg:px-16"
      style={{ paddingTop: "calc(5.5rem + env(safe-area-inset-top, 0px))" }}
    >
      {/* Strict state machine: prologue fades out completely (0.6s) BEFORE hero enters */}
      <AnimatePresence mode="wait">
        {stage === "prologue" && (
          <motion.div
            key="hero-prologue"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.015 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-5 text-center"
          >
            <p className="local-text-scrim font-cinema cinema-legible max-w-[34ch] px-6 py-5 text-[clamp(1.3rem,5.4vw,2.6rem)] font-extralight leading-[1.35] tracking-[-0.01em] text-starlight sm:max-w-3xl">
              Have you ever <strong className="font-bold text-white">wondered</strong> what lies
              <br />
              beyond the <strong className="font-bold text-white">event horizon</strong>?
            </p>
          </motion.div>
        )}

        {stage === "hero" && (
          <motion.div
            key="hero-main"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto w-full max-w-[1400px]"
          >
            <div className="local-text-scrim max-w-full lg:max-w-[56vw]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="font-mono-hud text-[11px] uppercase tracking-[0.22em] text-stellar md:text-xs md:tracking-[0.26em]">
                  I · {FESTIVAL.organisation}
                </span>
                <CountdownTimer />
              </div>

              <h1
                id="hero-title"
                data-cursor-text
                className="font-wordmark cinema-legible mt-4 max-w-full text-[clamp(1.45rem,7.2vw,2.75rem)] font-extrabold uppercase leading-[0.96] tracking-[0.015em] text-starlight md:text-[clamp(2rem,6vw,5.2rem)] md:leading-[0.94] md:tracking-[0.02em]"
              >
                {FESTIVAL.name}
              </h1>

              <p className="font-cinema cinema-legible mt-5 max-w-[44ch] text-[15px] font-normal leading-relaxed text-starlight/95 md:text-[18px]">
                {FESTIVAL.tagline} Eight robotics, coding, and drone competitions on{" "}
                <strong className="font-semibold text-white">{FESTIVAL.dateLabel}</strong>.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 sm:mt-8">
                <a
                  href="#events"
                  data-magnetic
                  onClick={() => spaceAudio.onUi("tick")}
                  className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.22em] md:tracking-[0.24em]"
                >
                  <span>Explore {EVENTS.length} Missions</span>
                  <ArrowUpRight className="h-4 w-4 text-stellar" />
                </a>

                <a
                  href="#about"
                  onClick={() => spaceAudio.onUi("tick")}
                  className="font-mono-hud inline-flex min-h-[44px] items-center text-xs uppercase tracking-[0.22em] text-starlight/85 transition hover:text-starlight md:tracking-[0.24em]"
                >
                  Mission Briefing
                </a>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-starlight/[0.16] pt-4 sm:mt-14 sm:pt-5">
              <div className="font-mono-hud flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.18em] text-starlight/85 md:gap-x-8 md:text-xs md:tracking-[0.2em]">
                <span>{FESTIVAL.dateLabel} · {FESTIVAL.startTime} {FESTIVAL.timeZone}</span>
                <span>08 Arenas</span>
                <span>Wadala, Mumbai</span>
              </div>

              <a
                href="#about"
                onClick={() => spaceAudio.onUi("tick")}
                className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-starlight/90 transition hover:text-stellarlight md:text-xs md:tracking-[0.24em]"
              >
                <span>{showIdleHint ? "Scroll to enter orbit" : "Scroll"}</span>
                <ArrowDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 text-stellar ${showIdleHint ? "animate-scroll-hint" : ""}`}
                />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

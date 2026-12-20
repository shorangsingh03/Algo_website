import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowDown, ArrowUpRight } from "lucide-react"
import { EVENTS, FESTIVAL } from "@/content/algorhythm"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"
import CountdownTimer from "@/components/ui/CountdownTimer"

export default function SiteHero({ ignited }: { ignited: boolean }) {
  const { liteMode } = useSiteExperience()
  const [stage, setStage] = useState<"idle" | "prologue" | "hero">("idle")

  useEffect(() => {
    if (!ignited) return
    const tPrologue = window.setTimeout(() => setStage("prologue"), 1750)
    const tHero = window.setTimeout(() => setStage("hero"), 3650)
    return () => {
      window.clearTimeout(tPrologue)
      window.clearTimeout(tHero)
    }
  }, [ignited])

  return (
    <section
      data-frame-start="0"
      data-frame-end="72"
      aria-labelledby="hero-title"
      className="relative flex min-h-[112svh] w-full flex-col justify-end overflow-x-clip px-6 pb-12 pt-28 sm:px-10 sm:pb-16 lg:px-16"
    >
      {/* Opening Cinema Prologue — soft local scrim behind text ONLY */}
      <AnimatePresence>
        {stage === "prologue" && (
          <motion.div
            key="cinema-prologue"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-6 text-center"
          >
            <p className="local-text-scrim font-cinema cinema-legible max-w-3xl px-4 py-3 text-[clamp(1.4rem,3.2vw,2.6rem)] font-extralight leading-[1.35] tracking-[-0.01em] text-starlight">
              Have you ever <strong className="font-bold text-white">wondered</strong> what lies
              <br />
              beyond the <strong className="font-bold text-white">event horizon</strong>?
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Monumental Hero — Lower-left dark void with compositor-only --beat title glow */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={stage === "hero" ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto w-full max-w-[1400px]"
      >
        <div className="local-text-scrim max-w-full lg:max-w-[56vw]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="font-mono-hud text-[11px] uppercase tracking-[0.26em] text-stellar">
              I · {FESTIVAL.organisation}
            </span>
            <CountdownTimer />
          </div>

          <div className="relative mt-4 inline-block max-w-full">
            <h1
              id="hero-title"
              data-cursor-text
              className="font-wordmark cinema-legible max-w-full text-[clamp(2rem,6vw,5.2rem)] font-extrabold uppercase leading-[0.94] tracking-[0.02em] text-starlight"
            >
              {FESTIVAL.name}
            </h1>

            {/* Beat-reactive warm title halo (strictly opacity + screen blend, zero layout cost) */}
            {!liteMode && (
              <span
                aria-hidden="true"
                className="beat-title-glow font-wordmark pointer-events-none absolute inset-0 select-none text-[clamp(2rem,6vw,5.2rem)] font-extrabold uppercase leading-[0.94] tracking-[0.02em] text-stellarlight"
              >
                {FESTIVAL.name}
              </span>
            )}
          </div>

          <p className="font-cinema cinema-legible mt-5 max-w-[44ch] text-[15px] font-normal leading-relaxed text-starlight/90 sm:text-lg">
            {FESTIVAL.tagline} Eight robotics, coding, and drone competitions on{" "}
            <strong className="font-semibold text-white">{FESTIVAL.dateLabel}</strong>.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-8">
            <a
              href="#events"
              data-magnetic
              onClick={() => spaceAudio.onUi("tick")}
              className="cinema-link font-mono-hud text-xs uppercase tracking-[0.24em]"
            >
              <span>Explore {EVENTS.length} Missions</span>
              <ArrowUpRight className="h-4 w-4 text-stellar" />
            </a>

            <a
              href="#about"
              onClick={() => spaceAudio.onUi("tick")}
              className="font-mono-hud text-xs uppercase tracking-[0.24em] text-starlight/75 transition hover:text-starlight"
            >
              Mission Briefing
            </a>
          </div>
        </div>

        {/* Clean Hairline Footer Bar */}
        <div className="torch-ui mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-starlight/16 pt-5">
          <div className="font-mono-hud flex flex-wrap items-center gap-x-8 gap-y-2 text-[11px] uppercase tracking-[0.2em] text-starlight/80">
            <span>{FESTIVAL.dateLabel} · {FESTIVAL.startTime} {FESTIVAL.timeZone}</span>
            <span>08 Arenas</span>
            <span>Wadala, Mumbai</span>
          </div>

          <a
            href="#about"
            onClick={() => spaceAudio.onUi("tick")}
            className="font-mono-hud inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-starlight/85 transition hover:text-stellarlight"
          >
            <span>Scroll</span>
            <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 text-stellar" />
          </a>
        </div>
      </motion.div>
    </section>
  )
}
import { useEffect, useState, type CSSProperties } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { EVENTS, FACTION_META, type FactionId } from "@/content/algorhythm"
import { RUNWAY_HEIGHTS } from "@/config/beats"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import { subscribeFrameTelemetry } from "@/lib/frames"
import { useFilmReady } from "@/lib/useFilmReady"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

const ORDER: FactionId[] = ["rebel", "empire", "neutral"]

export default function FactionsSection() {
  const { faction, setFaction, liteMode } = useSiteExperience()
  const [hideForFlash, setHideForFlash] = useState(false)
  const filmReadyRef = useFilmReady<HTMLDivElement>(198, 213, 3, {
    groupId: "factions",
    zone: "center",
    mobileZone: "center",
    parallax: true,
  })
  const meta = FACTION_META[faction]
  const factionEvents = EVENTS.filter((e) => e.faction === faction)

  useEffect(() => {
    return subscribeFrameTelemetry(({ frame }) => {
      const approachingFlash = frame >= 211 && frame <= 222
      setHideForFlash(approachingFlash)
    })
  }, [])

  const jumpToEventPoster = (eventId: string) => {
    spaceAudio.onUi("tick")
    window.dispatchEvent(new CustomEvent("algorhythm:select-event", { detail: { id: eventId } }))
    const target = document.getElementById("events")
    target?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <section
      id="factions"
      data-frame-start="198"
      data-frame-end="218"
      className="cv-section mobile-section-safe relative min-h-[100svh] px-5 pb-24 pt-[var(--nav-clear-top)] sm:px-10 md:min-h-[var(--runway-h)] md:p-0"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.factions }}
    >
      <div className="section-nav-safe flex min-h-[100svh] w-full items-center md:sticky md:top-0 md:px-10 md:pb-16 lg:px-16">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto w-full min-w-0 max-w-[1360px] will-change-[transform,opacity]"
        >
          <div
            className={`motion-drift transition-opacity duration-300 ease-out ${
              hideForFlash ? "pointer-events-none opacity-0" : "opacity-100"
            }`}
          >
            <div className="local-text-scrim max-w-2xl">
              <span className="reveal-row font-mono-hud block text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.3em]">
                III · Allegiance
              </span>

              <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-[clamp(2rem,4.4vw,3.5rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
                <span className="reveal-line-clip">
                  <span className="reveal-line" style={{ "--stagger-i": 0 } as CSSProperties}>
                    Choose your <strong className="font-bold text-white">side</strong> —
                  </span>
                </span>
                <span className="reveal-line-clip">
                  <span className="reveal-line" style={{ "--stagger-i": 1 } as CSSProperties}>
                    the ship remembers.
                  </span>
                </span>
              </h2>

              <p className="reveal-body font-cinema cinema-legible mt-4 max-w-[50ch] text-[16px] font-normal leading-relaxed text-starlight/95 md:text-[17px]">
                Pick a faction to tint the vessel&apos;s instruments and stamp your Crew Boarding Pass.
              </p>
            </div>

            {/* 3-Column Philosophy Picker: Inactive = 65% opacity (readable over adaptive dark scrim), Active = 100% + gold bar */}
            <div className="local-text-scrim mt-9 grid grid-cols-1 gap-7 border-y border-starlight/[0.2] py-7 md:mt-10 md:grid-cols-3 md:gap-8">
              {ORDER.map((id, idx) => {
                const item = FACTION_META[id]
                const active = faction === id
                return (
                  <div key={id} style={{ "--row-i": idx } as CSSProperties} className="reveal-row">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setFaction(id)
                        spaceAudio.onUi("tick")
                      }}
                      className={`group flex h-full min-h-[44px] w-full min-w-0 flex-col justify-between text-left transition-opacity duration-250 focus:outline-none ${
                        active ? "opacity-100" : "opacity-65 hover:opacity-95"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono-hud cinema-legible text-[11px] uppercase tracking-[0.2em] md:text-xs md:tracking-[0.22em] ${
                              active ? "text-[#E8B35A]" : "text-starlight"
                            }`}
                          >
                            {item.motto}
                          </span>
                          <span
                            className={`font-mono-hud cinema-legible text-[11px] uppercase tracking-[0.18em] md:text-xs ${
                              active ? "font-medium text-[#E8B35A]" : "text-starlight/90"
                            }`}
                          >
                            {active ? "Selected" : "Select"}
                          </span>
                        </div>

                        <p className="font-cinema cinema-legible mt-2 text-2xl font-semibold tracking-[-0.015em] text-white">
                          {item.name}
                        </p>

                        <p className="cinema-legible mt-2 text-[16px] font-normal leading-relaxed text-starlight md:text-[17px]">
                          {item.lore}
                        </p>
                      </div>

                      <div
                        className={`mt-5 w-full transition-all duration-300 md:mt-6 ${
                          active ? "h-[2px] bg-[#E8B35A]" : "h-px bg-starlight/35 group-hover:bg-starlight/65"
                        }`}
                      />
                    </button>
                  </div>
                )
              })}
            </div>

            {/* Event NAMES ONLY over adaptive dark scrim */}
            <AnimatePresence mode="wait">
              <motion.div
                key={faction}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: scaledSec(0.25, liteMode), ease: MOTION_EASE.in }}
                className="local-text-scrim mt-8"
              >
                <p className="font-mono-hud cinema-legible pb-3 text-[11px] uppercase tracking-[0.22em] text-starlight/90 md:text-xs">
                  {meta.name} · Aligned Roster
                </p>

                <div className="grid grid-cols-1 gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                  {factionEvents.map((ev, idx) => (
                    <button
                      key={ev.id}
                      type="button"
                      style={{ "--row-i": idx } as CSSProperties}
                      onClick={() => jumpToEventPoster(ev.id)}
                      className="reveal-row group flex min-h-[48px] w-full min-w-0 items-center justify-between gap-4 border-b border-starlight/[0.2] py-3 text-left transition hover:border-stellar"
                    >
                      <span className="cinema-legible text-[16px] font-medium text-white transition group-hover:text-stellarlight md:text-[17px]">
                        {ev.name}
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-starlight/85 transition group-hover:text-stellar" />
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

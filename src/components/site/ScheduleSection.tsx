import { motion } from "framer-motion"
import { ArrowUpRight, Instagram } from "lucide-react"
import { EVENTS, FESTIVAL } from "@/content/algorhythm"
import { RUNWAY_HEIGHTS } from "@/config/beats"
import { useFilmReady } from "@/lib/useFilmReady"
import { spaceAudio } from "@/lib/audio"

const isPublished = (val: string) => {
  const clean = val.trim().toUpperCase()
  return clean.length > 0 && clean !== "TBA"
}

export default function ScheduleSection() {
  const filmReadyRef = useFilmReady<HTMLDivElement>(324, 352)
  const hasRealSlot = EVENTS.some((ev) => isPublished(ev.slot))
  const hasRealVenue = EVENTS.some((ev) => isPublished(ev.venue))
  const showScheduleTable = hasRealSlot || hasRealVenue

  return (
    <section
      id="schedule"
      data-frame-start="324"
      data-frame-end="352"
      className="cv-section mobile-section-safe relative min-h-[100svh] px-5 pb-24 pt-32 sm:px-10 md:min-h-[var(--runway-h)] md:p-0"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.manifest }}
    >
      <div className="flex min-h-[100svh] w-full items-center md:sticky md:top-0 md:px-10 md:py-24 lg:px-16">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto w-full min-w-0 max-w-[1360px] will-change-[transform,opacity]"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="w-full min-w-0"
          >
            {showScheduleTable ? (
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                <div className="local-text-scrim min-w-0 lg:col-span-5">
                  <span className="font-mono-hud text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.3em]">
                    V · Launch Manifest
                  </span>
                  <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-[clamp(2rem,4.4vw,3.4rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
                    One launch <strong className="font-bold text-white">window</strong>.
                  </h2>

                  <dl className="mt-8 border-t border-starlight/25">
                    <div className="border-b border-starlight/[0.18] py-4">
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/80">
                        Date
                      </dt>
                      <dd className="cinema-legible mt-1 text-xl font-medium text-starlight md:text-2xl">
                        {FESTIVAL.dateLabel}
                      </dd>
                    </div>
                    <div className="border-b border-starlight/[0.18] py-4">
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/80">
                        Start Time
                      </dt>
                      <dd className="cinema-legible mt-1 text-xl font-medium text-starlight md:text-2xl">
                        {FESTIVAL.startTime} {FESTIVAL.timeZone}
                      </dd>
                    </div>
                    <div className="border-b border-starlight/[0.18] py-4">
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/80">
                        Campus Venue
                      </dt>
                      <dd className="cinema-legible mt-1 text-lg font-medium text-starlight md:text-xl">
                        {FESTIVAL.organisation}, {FESTIVAL.campusAddress}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="local-text-scrim min-w-0 lg:col-span-7">
                  <div className="font-mono-hud flex items-center justify-between gap-4 border-b border-starlight/25 pb-3 text-xs uppercase tracking-[0.2em] text-starlight/80">
                    <span className="flex-1">Event</span>
                    {hasRealSlot && <span className="text-right">Slot</span>}
                    {hasRealVenue && <span className="w-24 text-right sm:w-32">Venue</span>}
                  </div>

                  <ul className="divide-y divide-starlight/[0.18]">
                    {EVENTS.map((ev, idx) => (
                      <li
                        key={ev.id}
                        id={`schedule-row-${ev.id}`}
                        className="flex min-h-[48px] scroll-mt-28 items-baseline justify-between gap-4 py-3.5"
                      >
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-mono-hud mr-3 text-xs text-starlight/65">
                            0{idx + 1}
                          </span>
                          <span className="cinema-legible text-[16px] font-medium text-starlight md:text-[17px]">
                            {ev.name}
                          </span>
                        </span>

                        {hasRealSlot && (
                          <span className="font-mono-hud shrink-0 text-right text-xs text-stellarlight">
                            {ev.slot}
                          </span>
                        )}

                        {hasRealVenue && (
                          <span className="font-mono-hud w-24 shrink-0 truncate text-right text-xs text-starlight/85 sm:w-32">
                            {ev.venue}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="local-text-scrim mx-auto w-full min-w-0 max-w-5xl">
                <span className="font-mono-hud text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.3em]">
                  V · Launch Manifest
                </span>

                <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-[clamp(2rem,4.6vw,3.6rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
                  One launch <strong className="font-bold text-white">window</strong>.
                </h2>

                <dl className="mt-9 grid grid-cols-1 gap-7 border-y border-starlight/25 py-8 md:mt-10 md:grid-cols-3 md:gap-8">
                  <div className="min-w-0">
                    <dt className="font-mono-hud text-[11px] uppercase tracking-[0.22em] text-starlight/80 md:text-xs">
                      Launch Date
                    </dt>
                    <dd className="font-cinema cinema-legible mt-2 text-2xl font-semibold text-white md:text-3xl">
                      {FESTIVAL.dateLabel}
                    </dd>
                  </div>

                  <div className="min-w-0">
                    <dt className="font-mono-hud text-[11px] uppercase tracking-[0.22em] text-starlight/80 md:text-xs">
                      Reporting Time
                    </dt>
                    <dd className="font-cinema cinema-legible mt-2 text-2xl font-semibold text-white md:text-3xl">
                      {FESTIVAL.startTime} {FESTIVAL.timeZone}
                    </dd>
                  </div>

                  <div className="min-w-0">
                    <dt className="font-mono-hud text-[11px] uppercase tracking-[0.22em] text-starlight/80 md:text-xs">
                      Campus Venue
                    </dt>
                    <dd className="font-cinema cinema-legible mt-2 text-xl font-semibold leading-snug text-white md:text-2xl">
                      {FESTIVAL.organisation}
                      <span className="mt-1 block text-[16px] font-normal text-starlight/85 md:text-[17px]">
                        {FESTIVAL.campusAddress}
                      </span>
                    </dd>
                  </div>
                </dl>

                <div className="mt-8 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                  <div className="min-w-0">
                    <p className="font-cinema cinema-legible text-xl font-medium text-starlight md:text-2xl">
                      Schedule drops soon.
                    </p>
                    <p className="cinema-legible mt-1.5 max-w-[48ch] text-[16px] text-starlight/85 md:text-[17px]">
                      Round-wise slots and campus room allocations publish first on the Technical Council feed.
                    </p>
                  </div>

                  <a
                    href={FESTIVAL.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => spaceAudio.onUi("tick")}
                    className="font-mono-hud inline-flex min-h-[48px] shrink-0 items-center gap-2.5 border border-starlight/45 px-5 text-xs uppercase tracking-[0.2em] text-starlight transition hover:border-stellar hover:text-stellarlight"
                  >
                    <Instagram className="h-4 w-4 text-stellar" />
                    <span>Get the schedule on Instagram</span>
                    <ArrowUpRight className="h-4 w-4 text-stellar" />
                  </a>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  )
}

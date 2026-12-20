import { motion } from "framer-motion"
import { EVENTS, FESTIVAL } from "@/content/algorhythm"

const isPublished = (val: string) => {
  const clean = val.trim().toUpperCase()
  return clean.length > 0 && clean !== "TBA"
}

export default function ScheduleSection() {
  const hasRealSlot = EVENTS.some((ev) => isPublished(ev.slot))
  const hasRealVenue = EVENTS.some((ev) => isPublished(ev.venue))
  const showScheduleTable = hasRealSlot || hasRealVenue

  return (
    <section
      id="schedule"
      data-frame-start="324"
      data-frame-end="352"
      className="cv-section mobile-section-safe relative flex min-h-[100svh] items-center px-5 pb-24 pt-32 sm:px-10 lg:px-16"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12"
      >
        <div className="local-text-scrim lg:col-span-5">
          <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-stellar">
            V · Launch Manifest
          </span>
          <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-[clamp(2rem,4.4vw,3.4rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
            One launch <strong className="font-bold text-white">window</strong>.
          </h2>

          <dl className="torch-ui mt-8 border-t border-starlight/20">
            <div className="border-b border-starlight/[0.16] py-4">
              <dt className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/75">
                Date
              </dt>
              <dd className="cinema-legible mt-1 text-base font-medium text-starlight">
                {FESTIVAL.dateLabel}
              </dd>
            </div>
            <div className="border-b border-starlight/[0.16] py-4">
              <dt className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/75">
                Start Time
              </dt>
              <dd className="cinema-legible mt-1 text-base font-medium text-starlight">
                {FESTIVAL.startTime} {FESTIVAL.timeZone}
              </dd>
            </div>
            <div className="border-b border-starlight/[0.16] py-4">
              <dt className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/75">
                Campus Venue
              </dt>
              <dd className="cinema-legible mt-1 text-base font-medium text-starlight">
                {FESTIVAL.organisation}, {FESTIVAL.campusAddress}
              </dd>
            </div>
          </dl>
        </div>

        <div className="local-text-scrim lg:col-span-7">
          {showScheduleTable ? (
            <>
              <div className="font-mono-hud flex items-center justify-between gap-4 border-b border-starlight/20 pb-3 text-[11px] uppercase tracking-[0.2em] text-starlight/75">
                <span className="flex-1">Event</span>
                {hasRealSlot && <span className="text-right">Slot</span>}
                {hasRealVenue && <span className="w-24 text-right sm:w-32">Venue</span>}
              </div>

              <ul className="torch-ui divide-y divide-starlight/[0.16]">
                {EVENTS.map((ev, idx) => (
                  <li
                    key={ev.id}
                    id={`schedule-row-${ev.id}`}
                    className="flex min-h-[48px] scroll-mt-28 items-baseline justify-between gap-4 py-3.5"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-mono-hud mr-3 text-[11px] text-starlight/60">
                        0{idx + 1}
                      </span>
                      <span className="cinema-legible text-[15px] font-medium text-starlight sm:text-base">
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
            </>
          ) : (
            <div className="flex h-full flex-col justify-center border-y border-starlight/[0.16] py-10">
              <span className="font-mono-hud text-[11px] uppercase tracking-[0.26em] text-stellar">
                Event Timings &amp; Arena Rooms
              </span>
              <p className="font-cinema cinema-legible mt-3 text-2xl font-extralight text-starlight sm:text-3xl">
                Schedule drops soon.
              </p>
              <p className="cinema-legible mt-3 max-w-[44ch] text-[15px] text-starlight/80">
                Round-wise slots and campus room allocations will publish here once finalized by the Technical Council.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </section>
  )
}

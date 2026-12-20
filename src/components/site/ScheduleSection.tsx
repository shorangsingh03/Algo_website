import { motion } from "framer-motion"
import { EVENTS, FESTIVAL } from "@/content/algorhythm"

export default function ScheduleSection() {
  return (
    <section
      id="schedule"
      data-frame-start="324"
      data-frame-end="352"
      className="cv-section relative flex min-h-[100svh] items-center px-6 pb-24 pt-32 sm:px-10 lg:px-16"
    >
      {/* ONLY place on the site for per-event Slot Time and Campus Venue (no fees or descriptions) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12"
      >
        {/* Fest-level Launch Block */}
        <div className="local-text-scrim lg:col-span-5">
          <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-stellar">
            V · Launch Manifest
          </span>
          <h2 className="font-cinema cinema-legible mt-4 text-[clamp(2rem,4.4vw,3.4rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
            One launch <strong className="font-bold text-white">window</strong>.
          </h2>

          <dl className="torch-ui mt-8 border-t border-starlight/20">
            <div className="border-b border-starlight/16 py-4">
              <dt className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/70">
                Date
              </dt>
              <dd className="cinema-legible mt-1 text-base font-medium text-starlight">
                {FESTIVAL.dateLabel}
              </dd>
            </div>
            <div className="border-b border-starlight/16 py-4">
              <dt className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/70">
                Start Time
              </dt>
              <dd className="cinema-legible mt-1 text-base font-medium text-starlight">
                {FESTIVAL.startTime} {FESTIVAL.timeZone}
              </dd>
            </div>
            <div className="border-b border-starlight/16 py-4">
              <dt className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/70">
                Campus Venue
              </dt>
              <dd className="cinema-legible mt-1 text-base font-medium text-starlight">
                {FESTIVAL.organisation}, {FESTIVAL.campusAddress}
              </dd>
            </div>
          </dl>
        </div>

        {/* Compact Event Index: Name + Slot + Venue ONLY */}
        <div className="local-text-scrim lg:col-span-7">
          <div className="font-mono-hud grid grid-cols-[1fr_auto_auto] gap-4 border-b border-starlight/20 pb-3 text-[11px] uppercase tracking-[0.2em] text-starlight/70">
            <span>Event</span>
            <span className="text-right">Slot</span>
            <span className="w-20 text-right sm:w-28">Venue</span>
          </div>

          <ul className="torch-ui divide-y divide-starlight/16">
            {EVENTS.map((ev, idx) => (
              <li
                key={ev.id}
                id={`schedule-row-${ev.id}`}
                className="grid min-h-12 scroll-mt-28 grid-cols-[1fr_auto_auto] items-baseline gap-4 py-3.5"
              >
                <span className="min-w-0 truncate">
                  <span className="font-mono-hud mr-3 text-[11px] text-starlight/55">
                    0{idx + 1}
                  </span>
                  <span className="cinema-legible text-[15px] font-medium text-starlight sm:text-base">
                    {ev.name}
                  </span>
                </span>

                <span className="font-mono-hud text-right text-xs text-stellarlight">
                  {ev.slot}
                </span>

                <span className="font-mono-hud w-20 truncate text-right text-xs text-starlight/80 sm:w-28">
                  {ev.venue}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </section>
  )
}
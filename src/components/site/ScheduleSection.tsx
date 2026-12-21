import type { CSSProperties } from "react"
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
  const filmReadyRef = useFilmReady<HTMLDivElement>(324, 352, 4, {
    groupId: "manifest",
    zone: "center",
    mobileZone: "center",
    parallax: true,
  })
  const hasRealSlot = EVENTS.some((ev) => isPublished(ev.slot))
  const hasRealVenue = EVENTS.some((ev) => isPublished(ev.venue))
  const showScheduleTable = hasRealSlot || hasRealVenue

  return (
    <section
      id="schedule"
      data-frame-start="324"
      data-frame-end="352"
      className="cv-section mobile-section-safe relative min-h-[100svh] px-5 pb-24 pt-[var(--nav-clear-top)] sm:px-10 md:min-h-[var(--runway-h)] md:p-0"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.manifest }}
    >
      <div className="section-nav-safe flex min-h-[100svh] w-full items-center md:sticky md:top-0 md:px-10 md:pb-16 lg:px-16">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto w-full min-w-0 max-w-[1360px] will-change-[transform,opacity]"
        >
          <div className="motion-drift w-full min-w-0">
            {showScheduleTable ? (
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                <div className="local-text-scrim min-w-0 lg:col-span-5">
                  <span className="reveal-row font-mono-hud block text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.3em]">
                    V · Launch Manifest
                  </span>
                  <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-[clamp(2rem,4.4vw,3.4rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
                    <span className="reveal-line-clip">
                      <span className="reveal-line" style={{ "--stagger-i": 0 } as CSSProperties}>
                        One launch <strong className="font-bold text-white">window</strong>.
                      </span>
                    </span>
                  </h2>

                  <dl className="mt-8 border-t border-starlight/25">
                    <div style={{ "--row-i": 0 } as CSSProperties} className="reveal-row border-b border-starlight/[0.18] py-4">
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/85">
                        Date
                      </dt>
                      <dd className="cinema-legible mt-1 text-xl font-medium text-white md:text-2xl">
                        {FESTIVAL.dateLabel}
                      </dd>
                    </div>
                    <div style={{ "--row-i": 1 } as CSSProperties} className="reveal-row border-b border-starlight/[0.18] py-4">
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/85">
                        Start Time
                      </dt>
                      <dd className="cinema-legible mt-1 text-xl font-medium text-white md:text-2xl">
                        {FESTIVAL.startTime} {FESTIVAL.timeZone}
                      </dd>
                    </div>
                    <div style={{ "--row-i": 2 } as CSSProperties} className="reveal-row border-b border-starlight/[0.18] py-4">
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/85">
                        Campus Venue
                      </dt>
                      <dd className="cinema-legible mt-1 text-lg font-medium text-white md:text-xl">
                        {FESTIVAL.organisation}, {FESTIVAL.campusAddress}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="local-text-scrim min-w-0 lg:col-span-7">
                  <div className="font-mono-hud flex items-center justify-between gap-4 border-b border-starlight/25 pb-3 text-xs uppercase tracking-[0.2em] text-starlight/85">
                    <span className="flex-1">Event</span>
                    {hasRealSlot && <span className="text-right">Slot</span>}
                    {hasRealVenue && <span className="w-24 text-right sm:w-32">Venue</span>}
                  </div>

                  <ul className="divide-y divide-starlight/[0.18]">
                    {EVENTS.map((ev, idx) => (
                      <li
                        key={ev.id}
                        id={`schedule-row-${ev.id}`}
                        style={{ "--row-i": idx } as CSSProperties}
                        className="reveal-row flex min-h-[48px] scroll-mt-28 items-baseline justify-between gap-4 py-3.5"
                      >
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-mono-hud mr-3 text-xs text-starlight/70">
                            0{idx + 1}
                          </span>
                          <span className="cinema-legible text-[16px] font-medium text-white md:text-[17px]">
                            {ev.name}
                          </span>
                        </span>

                        {hasRealSlot && (
                          <span className="font-mono-hud shrink-0 text-right text-xs text-stellarlight">
                            {ev.slot}
                          </span>
                        )}

                        {hasRealVenue && (
                          <span className="font-mono-hud w-24 shrink-0 truncate text-right text-xs text-starlight/90 sm:w-32">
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
                <span className="reveal-row font-mono-hud block text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.3em]">
                  V · Launch Manifest
                </span>

                <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-[clamp(2rem,4.6vw,3.6rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
                  <span className="reveal-line-clip">
                    <span className="reveal-line" style={{ "--stagger-i": 0 } as CSSProperties}>
                      One launch <strong className="font-bold text-white">window</strong>.
                    </span>
                  </span>
                </h2>

                <dl className="mt-9 grid grid-cols-1 gap-7 border-y border-starlight/25 py-8 md:mt-10 md:grid-cols-3 md:gap-8">
                  <div style={{ "--row-i": 0 } as CSSProperties} className="reveal-row min-w-0">
                    <dt className="font-mono-hud cinema-legible text-[11px] uppercase tracking-[0.22em] text-starlight/85 md:text-xs">
                      Launch Date
                    </dt>
                    <dd className="font-cinema cinema-legible mt-2 text-2xl font-semibold text-white md:text-3xl">
                      {FESTIVAL.dateLabel}
                    </dd>
                  </div>

                  <div style={{ "--row-i": 1 } as CSSProperties} className="reveal-row min-w-0">
                    <dt className="font-mono-hud cinema-legible text-[11px] uppercase tracking-[0.22em] text-starlight/85 md:text-xs">
                      Reporting Time
                    </dt>
                    <dd className="font-cinema cinema-legible mt-2 text-2xl font-semibold text-white md:text-3xl">
                      {FESTIVAL.startTime} {FESTIVAL.timeZone}
                    </dd>
                  </div>

                  <div style={{ "--row-i": 2 } as CSSProperties} className="reveal-row min-w-0">
                    <dt className="font-mono-hud cinema-legible text-[11px] uppercase tracking-[0.22em] text-starlight/85 md:text-xs">
                      Campus Venue
                    </dt>
                    <dd className="font-cinema cinema-legible mt-2 text-xl font-semibold leading-snug text-white md:text-2xl">
                      {FESTIVAL.organisation}
                      <span className="mt-1 block text-[16px] font-normal text-starlight/95 md:text-[17px]">
                        {FESTIVAL.campusAddress}
                      </span>
                    </dd>
                  </div>
                </dl>

                {/* Larger, high-contrast "Schedule drops soon." block */}
                <div className="reveal-body mt-8 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                  <div className="min-w-0">
                    <p className="font-cinema cinema-legible text-2xl font-semibold text-white md:text-[28px]">
                      Schedule drops soon.
                    </p>
                    <p className="cinema-legible mt-2 max-w-[48ch] text-[16px] font-normal text-starlight md:text-[18px]">
                      Round-wise slots and campus room allocations publish first on the Technical Council feed.
                    </p>
                  </div>

                  <a
                    href={FESTIVAL.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => spaceAudio.onUi("tick")}
                    className="font-mono-hud inline-flex min-h-[48px] shrink-0 items-center gap-2.5 border border-starlight/55 bg-[#050505]/70 px-5 text-xs uppercase tracking-[0.2em] text-white transition hover:border-stellar hover:text-stellarlight"
                  >
                    <Instagram className="h-4 w-4 text-stellar" />
                    <span>Get the schedule on Instagram</span>
                    <ArrowUpRight className="h-4 w-4 text-stellar" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

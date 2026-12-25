import type { CSSProperties } from "react"
import { ArrowUpRight } from "lucide-react"
import { ABOUT_PARAGRAPHS, EVENTS, FESTIVAL } from "@/content/algorhythm"
import { RUNWAY_HEIGHTS } from "@/config/beats"
import { useFilmReady } from "@/lib/useFilmReady"

export default function AboutSection() {
  const filmReadyRef = useFilmReady<HTMLDivElement>(72, 112, 4, {
    groupId: "about",
    zone: "left",
    mobileZone: "center",
    minScrim: 0.48,
    parallax: true,
  })

  const specs = [
    { term: "Edition", value: `${FESTIVAL.name} · ${FESTIVAL.edition}` },
    { term: "Host", value: `${FESTIVAL.organisation}, ${FESTIVAL.city}` },
    { term: "Launch", value: `${FESTIVAL.dateLabel} · ${FESTIVAL.startTime} ${FESTIVAL.timeZone}` },
    { term: "Arenas", value: `${EVENTS.length} official competitions` },
  ]

  return (
    <section
      id="about"
      data-frame-start="72"
      data-frame-end="112"
      className="cv-section mobile-section-safe relative min-h-[100svh] px-5 pb-20 pt-[var(--nav-clear-top)] sm:px-10 md:min-h-[var(--runway-h)] md:p-0"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.about }}
    >
      <div className="section-nav-safe flex min-h-[100svh] w-full items-center md:sticky md:top-0 md:px-10 md:pb-12 lg:px-16">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto w-full min-w-0 max-w-[1320px] will-change-[transform,opacity]"
        >
          <div className="motion-drift grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="local-text-scrim min-w-0 lg:col-span-7">
              <span className="reveal-row font-mono-hud block text-[11px] uppercase tracking-[0.22em] text-stellar">
                02 · Mission Briefing
              </span>

              <h2 className="mobile-headline font-cinema cinema-legible mt-3 text-[clamp(1.75rem,3.1vw,2.65rem)] font-normal leading-[1.12] tracking-[-0.025em] text-starlight">
                <span className="reveal-line-clip">
                  <span className="reveal-line" style={{ "--stagger-i": 0 } as CSSProperties}>
                    A <strong className="font-bold text-white">battleground</strong>
                  </span>
                </span>
                <span className="reveal-line-clip">
                  <span className="reveal-line" style={{ "--stagger-i": 1 } as CSSProperties}>
                    of intellect.
                  </span>
                </span>
              </h2>

              <div className="reveal-body font-body cinema-legible mt-4 max-w-[52ch] space-y-3.5 text-[15px] font-normal leading-relaxed text-starlight/90 md:text-[15.5px]">
                {ABOUT_PARAGRAPHS.map((p, idx) => (
                  <p key={idx}>
                    {p.highlight && (
                      <strong className="font-semibold text-stellarlight">{p.highlight} </strong>
                    )}
                    {p.highlight ? p.text.replace(p.highlight, "").replace(/^\s*/, "") : p.text}
                  </p>
                ))}
              </div>

              <div className="reveal-body mt-6">
                <a
                  href="#events"
                  className="cinema-link font-mono-hud min-h-[40px] text-[11px] uppercase tracking-[0.18em]"
                >
                  <span>Inspect the {EVENTS.length} arenas</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-stellar" />
                </a>
              </div>
            </div>

            <aside className="local-text-scrim min-w-0 lg:col-span-5">
              <dl className="border-t border-starlight/20">
                {specs.map((item, idx) => (
                  <div
                    key={item.term}
                    style={{ "--row-i": idx } as CSSProperties}
                    className="reveal-row grid grid-cols-1 gap-1 border-b border-starlight/15 py-3 sm:grid-cols-[6.5rem_1fr] sm:gap-4"
                  >
                    <dt className="font-mono-hud cinema-legible text-[11px] uppercase tracking-[0.16em] text-starlight/75">
                      {item.term}
                    </dt>
                    <dd className="font-body cinema-legible text-[14.5px] font-medium text-white md:text-[15px]">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}

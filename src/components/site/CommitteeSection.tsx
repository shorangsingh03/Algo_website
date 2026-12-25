import type { CSSProperties } from "react"
import { COMMITTEE, SPONSORS } from "@/content/algorhythm"
import { RUNWAY_HEIGHTS } from "@/config/beats"
import { useFilmReady } from "@/lib/useFilmReady"

export default function CommitteeSection() {
  const filmReadyRef = useFilmReady<HTMLDivElement>(374, 398, 4, {
    groupId: "credits",
    zone: "center",
    mobileZone: "center",
    minScrim: 0.58,
    parallax: true,
  })

  const sponsorsWithLogos = SPONSORS.filter((s) => Boolean(s.logoUrl))
  const textOnlyInstitutions = SPONSORS.filter(
    (s) => !s.logoUrl && s.monogram.trim().toUpperCase() !== "TBA" && !s.tier.toUpperCase().includes("SLOT"),
  )

  return (
    <section
      id="committee"
      data-frame-start="374"
      data-frame-end="398"
      className="cv-section mobile-section-safe relative min-h-[100svh] px-5 pb-20 pt-[var(--nav-clear-top)] text-center sm:px-10 md:min-h-[var(--runway-h)] md:p-0"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.credits }}
    >
      <div className="section-nav-safe flex min-h-[100svh] w-full flex-col items-center justify-center md:sticky md:top-0 md:px-10 md:pb-12">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto w-full max-w-[1160px] will-change-[transform,opacity]"
        >
          <div className="motion-drift">
            <div className="local-text-scrim mx-auto max-w-2xl">
              <span className="reveal-row font-mono-hud block text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.3em]">
                VI · Closing Credits
              </span>

              <h2 className="mobile-headline font-cinema cinema-legible mx-auto mt-3 text-[clamp(1.75rem,3vw,2.5rem)] font-normal tracking-[-0.025em] text-starlight [text-wrap:balance]">
                <span className="reveal-line-clip">
                  <span className="reveal-line" style={{ "--stagger-i": 0 } as CSSProperties}>
                    Directed by the <strong className="font-bold text-white">Technical Council</strong>
                  </span>
                </span>
              </h2>
            </div>

            <div className="local-text-scrim mx-auto mt-8 max-w-xl space-y-6 sm:mt-9 sm:space-y-7">
              {COMMITTEE.map((member, idx) => (
                <div
                  key={member.email}
                  style={{ "--row-i": idx } as CSSProperties}
                  className="reveal-row flex flex-col items-center"
                >
                  <span className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.22em] text-starlight/85">
                    {member.role}
                  </span>
                  <h3 className="font-cinema cinema-legible mt-1 text-xl font-semibold tracking-[-0.01em] text-white sm:text-[22px]">
                    {member.name}
                  </h3>
                  <div className="font-mono-hud cinema-legible mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-starlight/95">
                    <a
                      href={`mailto:${member.email}`}
                      className="inline-flex min-h-[40px] items-center transition hover:text-stellarlight"
                    >
                      {member.email}
                    </a>
                    <span className="hidden text-starlight/45 sm:inline">·</span>
                    <a
                      href={`tel:${member.phone.replace(/\s/g, "")}`}
                      className="inline-flex min-h-[40px] items-center transition hover:text-stellarlight"
                    >
                      {member.phone}
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {(sponsorsWithLogos.length > 0 || textOnlyInstitutions.length > 0) && (
              <div className="reveal-body local-text-scrim mx-auto mt-9 max-w-3xl border-t border-starlight/[0.2] pt-7">
                <span className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.26em] text-starlight/85">
                  Presented By
                </span>

                {sponsorsWithLogos.length > 0 && (
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-10">
                    {sponsorsWithLogos.map((s) => (
                      <div key={s.name} className="flex flex-col items-center">
                        <img
                          src={s.logoUrl}
                          alt={s.logoAlt}
                          width={160}
                          height={56}
                          loading="lazy"
                          decoding="async"
                          className="h-11 w-auto object-contain"
                        />
                        <span className="font-mono-hud cinema-legible mt-2 text-xs uppercase tracking-[0.16em] text-starlight/90">
                          {s.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {textOnlyInstitutions.length > 0 && (
                  <div className="mt-4 flex flex-col items-center justify-center gap-5 sm:flex-row sm:gap-12">
                    {textOnlyInstitutions.map((inst) => (
                      <div key={inst.name} className="text-center">
                        <p className="font-cinema cinema-legible text-base font-medium text-white md:text-[17px]">
                          {inst.name}
                        </p>
                        <span className="font-mono-hud cinema-legible mt-1 block text-xs uppercase tracking-[0.16em] text-starlight/85">
                          {inst.tier}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

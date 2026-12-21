import { motion } from "framer-motion"
import { COMMITTEE, SPONSORS } from "@/content/algorhythm"
import { RUNWAY_HEIGHTS } from "@/config/beats"
import { useFilmReady } from "@/lib/useFilmReady"
import { useSiteExperience } from "@/lib/factionContext"

export default function CommitteeSection() {
  const { liteMode } = useSiteExperience()
  const filmReadyRef = useFilmReady<HTMLDivElement>(374, 398)

  const sponsorsWithLogos = SPONSORS.filter((s) => Boolean(s.logoUrl))
  const textOnlyInstitutions = SPONSORS.filter(
    (s) => !s.logoUrl && s.monogram.trim().toUpperCase() !== "TBA" && !s.tier.toUpperCase().includes("SLOT"),
  )

  return (
    <section
      id="committee"
      data-frame-start="374"
      data-frame-end="398"
      className="cv-section mobile-section-safe relative min-h-[100svh] px-5 pb-24 pt-32 text-center sm:px-10 md:min-h-[var(--runway-h)] md:p-0"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.credits }}
    >
      <div className="flex min-h-[100svh] w-full flex-col items-center justify-center md:sticky md:top-0 md:px-10 md:py-24">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto w-full max-w-[1160px] will-change-[transform,opacity]"
        >
          <div className="local-text-scrim mx-auto max-w-2xl">
            <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-stellar md:text-xs md:tracking-[0.34em]">
              VI · Closing Credits
            </span>

            <h2 className="mobile-headline font-cinema cinema-legible mx-auto mt-4 text-[clamp(2rem,4.5vw,3.4rem)] font-extralight tracking-[-0.02em] text-starlight [text-wrap:balance]">
              Directed by the <strong className="font-bold text-white">Technical Council</strong>
            </h2>
          </div>

          <motion.div
            initial={liteMode ? false : { opacity: 0, y: 48 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="local-text-scrim mx-auto mt-12 max-w-xl space-y-9 sm:mt-14 sm:space-y-10"
          >
            {COMMITTEE.map((member, idx) => (
              <motion.div
                key={member.email}
                initial={liteMode ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.8, delay: idx * 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center"
              >
                <span className="font-mono-hud text-xs uppercase tracking-[0.26em] text-starlight/80">
                  {member.role}
                </span>
                <h3 className="font-cinema cinema-legible mt-1.5 text-2xl font-semibold tracking-[0.02em] text-white sm:text-3xl">
                  {member.name}
                </h3>
                <div className="font-mono-hud mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-starlight/90">
                  <a
                    href={`mailto:${member.email}`}
                    className="inline-flex min-h-[44px] items-center transition hover:text-stellarlight"
                  >
                    {member.email}
                  </a>
                  <span className="hidden text-starlight/40 sm:inline">·</span>
                  <a
                    href={`tel:${member.phone.replace(/\s/g, "")}`}
                    className="inline-flex min-h-[44px] items-center transition hover:text-stellarlight"
                  >
                    {member.phone}
                  </a>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {(sponsorsWithLogos.length > 0 || textOnlyInstitutions.length > 0) && (
            <div className="local-text-scrim mx-auto mt-16 max-w-3xl border-t border-starlight/[0.18] pt-10 sm:mt-20 sm:pt-12">
              <span className="font-mono-hud text-xs uppercase tracking-[0.28em] text-starlight/80">
                Presented By
              </span>

              {sponsorsWithLogos.length > 0 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-10">
                  {sponsorsWithLogos.map((s) => (
                    <div key={s.name} className="flex flex-col items-center">
                      <img
                        src={s.logoUrl}
                        alt={s.logoAlt}
                        width={160}
                        height={56}
                        loading="lazy"
                        decoding="async"
                        className="h-12 w-auto object-contain"
                      />
                      <span className="font-mono-hud mt-2 text-xs uppercase tracking-[0.16em] text-starlight/80">
                        {s.name}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {textOnlyInstitutions.length > 0 && (
                <div className="mt-6 flex flex-col items-center justify-center gap-5 sm:flex-row sm:gap-12">
                  {textOnlyInstitutions.map((inst) => (
                    <div key={inst.name} className="text-center">
                      <p className="font-cinema cinema-legible text-lg font-medium text-starlight md:text-xl">
                        {inst.name}
                      </p>
                      <span className="font-mono-hud mt-1 block text-xs uppercase tracking-[0.18em] text-starlight/75">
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
    </section>
  )
}

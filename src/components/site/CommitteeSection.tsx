import { motion } from "framer-motion"
import { COMMITTEE, SPONSORS } from "@/content/algorhythm"
import { useSiteExperience } from "@/lib/factionContext"

export default function CommitteeSection() {
  const { liteMode } = useSiteExperience()

  return (
    <section
      id="committee"
      data-frame-start="374"
      data-frame-end="398"
      className="cv-section relative flex min-h-[100svh] flex-col items-center justify-center px-6 pb-24 pt-32 text-center sm:px-10"
    >
      {/* Zero event info here — pure Closing Credits + Partner Emblem Slots */}
      <div className="relative z-10 mx-auto w-full max-w-[1160px]">
        <div className="local-text-scrim mx-auto max-w-2xl">
          <span className="font-mono-hud text-[11px] uppercase tracking-[0.34em] text-stellar">
            VI · Closing Credits
          </span>

          <h2 className="font-cinema cinema-legible mt-4 text-[clamp(2rem,4.5vw,3.4rem)] font-extralight tracking-[-0.02em] text-starlight">
            Directed by the <strong className="font-bold text-white">Technical Council</strong>
          </h2>
        </div>

        <motion.div
          initial={liteMode ? false : { opacity: 0, y: 48 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          className="local-text-scrim torch-ui mx-auto mt-14 max-w-xl space-y-10"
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
              <span className="font-mono-hud text-[11px] uppercase tracking-[0.28em] text-starlight/75">
                {member.role}
              </span>
              <h3 className="font-cinema cinema-legible mt-1.5 text-2xl font-semibold tracking-[0.02em] text-starlight sm:text-3xl">
                {member.name}
              </h3>
              <div className="font-mono-hud mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-starlight/85">
                <a href={`mailto:${member.email}`} className="transition hover:text-stellarlight">
                  {member.email}
                </a>
                <span className="text-starlight/35">·</span>
                <a
                  href={`tel:${member.phone.replace(/\s/g, "")}`}
                  className="transition hover:text-stellarlight"
                >
                  {member.phone}
                </a>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Real Sponsor & Institutional Tile Slots with explicit alt text */}
        <div className="local-text-scrim mt-20 border-t border-starlight/16 pt-12">
          <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-starlight/75">
            Partners &amp; Institutional Sponsors
          </span>

          <div className="torch-ui mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SPONSORS.map((s) => (
              <div
                key={s.name}
                className="flex flex-col items-center justify-center border-b border-starlight/16 px-4 py-6 text-center"
              >
                {s.logoUrl ? (
                  <img
                    src={s.logoUrl}
                    alt={s.logoAlt}
                    width={160}
                    height={56}
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-auto object-contain"
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={s.logoAlt}
                    className="flex h-12 w-28 items-center justify-center border border-starlight/25 font-wordmark text-sm font-extrabold tracking-[0.22em] text-stellar"
                  >
                    {s.monogram}
                  </div>
                )}
                <p className="cinema-legible mt-4 text-sm font-medium text-starlight">{s.name}</p>
                <span className="font-mono-hud mt-1 text-[11px] uppercase tracking-[0.16em] text-starlight/70">
                  {s.tier}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

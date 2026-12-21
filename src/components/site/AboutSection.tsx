import { motion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { ABOUT_PARAGRAPHS, EVENTS, FESTIVAL } from "@/content/algorhythm"
import { RUNWAY_HEIGHTS } from "@/config/beats"
import { useFilmReady } from "@/lib/useFilmReady"

const SPECS = [
  { term: "Edition", value: `${FESTIVAL.name} · ${FESTIVAL.edition}` },
  { term: "Host", value: `${FESTIVAL.organisation}, ${FESTIVAL.city}` },
  { term: "Launch", value: `${FESTIVAL.dateLabel} · ${FESTIVAL.startTime} ${FESTIVAL.timeZone}` },
  { term: "Arenas", value: `${EVENTS.length} open competitions` },
]

export default function AboutSection() {
  const filmReadyRef = useFilmReady<HTMLDivElement>(72, 112)

  return (
    <section
      id="about"
      data-frame-start="72"
      data-frame-end="112"
      className="cv-section mobile-section-safe relative min-h-[100svh] px-5 pb-24 pt-32 sm:px-10 md:min-h-[var(--runway-h)] md:p-0"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.about }}
    >
      <div className="flex min-h-[100svh] w-full items-center md:sticky md:top-0 md:px-10 md:py-24 lg:px-16">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto grid w-full min-w-0 max-w-[1360px] grid-cols-1 gap-10 will-change-[transform,opacity] lg:grid-cols-12 lg:items-end lg:gap-12"
        >
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="local-text-scrim min-w-0 lg:col-span-7"
          >
            <span className="font-mono-hud text-[11px] uppercase tracking-[0.26em] text-stellar md:text-xs md:tracking-[0.28em]">
              II · Mission Briefing
            </span>

            <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-[clamp(2rem,4.4vw,3.5rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight sm:mt-5">
              A <strong className="font-bold text-white">battleground</strong> of intellect.
            </h2>

            <div className="cinema-legible mt-6 max-w-[52ch] space-y-4 text-[16px] font-normal leading-relaxed text-starlight/95 sm:mt-7 sm:space-y-5 md:text-[18px]">
              {ABOUT_PARAGRAPHS.map((p, idx) => (
                <p key={idx}>
                  {p.highlight && (
                    <strong className="font-semibold text-stellarlight">{p.highlight} </strong>
                  )}
                  {p.highlight ? p.text.replace(p.highlight, "").replace(/^\s*/, "") : p.text}
                </p>
              ))}
            </div>

            <div className="mt-8 sm:mt-9">
              <a
                href="#events"
                className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.22em]"
              >
                <span>Inspect the eight missions</span>
                <ArrowUpRight className="h-4 w-4 text-stellar" />
              </a>
            </div>
          </motion.div>

          <motion.aside
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.75, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="local-text-scrim min-w-0 lg:col-span-5"
          >
            <dl className="border-t border-starlight/25">
              {SPECS.map((item) => (
                <div
                  key={item.term}
                  className="grid grid-cols-1 gap-1 border-b border-starlight/[0.18] py-4 sm:grid-cols-[7.5rem_1fr] sm:gap-4"
                >
                  <dt className="font-mono-hud cinema-legible text-[11px] uppercase tracking-[0.2em] text-starlight/85 md:text-xs">
                    {item.term}
                  </dt>
                  <dd className="cinema-legible text-[16px] font-medium text-starlight md:text-[17px]">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.aside>
        </div>
      </div>
    </section>
  )
}

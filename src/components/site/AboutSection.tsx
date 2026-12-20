import { motion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { ABOUT_PARAGRAPHS, EVENTS, FESTIVAL } from "@/content/algorhythm"

const SPECS = [
  { term: "Edition", value: `${FESTIVAL.name} · ${FESTIVAL.edition}` },
  { term: "Host", value: `${FESTIVAL.organisation}, ${FESTIVAL.city}` },
  { term: "Launch", value: `${FESTIVAL.dateLabel} · ${FESTIVAL.startTime} ${FESTIVAL.timeZone}` },
  { term: "Arenas", value: `${EVENTS.length} open competitions` },
]

export default function AboutSection() {
  return (
    <section
      id="about"
      data-frame-start="72"
      data-frame-end="112"
      className="cv-section relative flex min-h-[100svh] items-center px-6 pb-24 pt-32 sm:px-10 lg:px-16"
    >
      {/* Zero full-screen dark veil — black hole footage stays >=90% bright around both text blocks */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12 lg:items-end">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="local-text-scrim lg:col-span-7"
        >
          <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-stellar">
            II · Mission Briefing
          </span>

          <h2 className="font-cinema cinema-legible mt-5 text-[clamp(2rem,4.4vw,3.5rem)] font-extralight leading-[1.1] tracking-[-0.02em] text-starlight">
            A <strong className="font-bold text-white">battleground</strong> of intellect.
          </h2>

          <div className="cinema-legible mt-7 max-w-[52ch] space-y-5 text-[15px] font-normal leading-relaxed text-starlight/90 sm:text-base">
            {ABOUT_PARAGRAPHS.map((p, idx) => (
              <p key={idx}>
                {p.highlight && (
                  <strong className="font-semibold text-stellarlight">{p.highlight} </strong>
                )}
                {p.highlight ? p.text.replace(p.highlight, "").replace(/^\s*/, "") : p.text}
              </p>
            ))}
          </div>

          <div className="mt-9">
            <a
              href="#events"
              className="cinema-link font-mono-hud text-xs uppercase tracking-[0.22em]"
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
          className="local-text-scrim lg:col-span-5"
        >
          <dl className="torch-ui border-t border-starlight/20">
            {SPECS.map((item) => (
              <div
                key={item.term}
                className="grid grid-cols-1 gap-1 border-b border-starlight/16 py-4 sm:grid-cols-[7.5rem_1fr] sm:gap-4"
              >
                <dt className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/70">
                  {item.term}
                </dt>
                <dd className="cinema-legible text-[15px] font-medium text-starlight">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.aside>
      </div>
    </section>
  )
}
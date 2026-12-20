import { ArrowUpRight, Instagram, Ticket } from "lucide-react"
import { COMMITTEE, FESTIVAL, FOOTER_LINKS } from "@/content/algorhythm"
import { useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"

export function ContactSection() {
  const { openPassModal } = useSiteExperience()

  return (
    <section
      id="contact"
      data-frame-start="412"
      data-frame-end="423"
      className="cv-section relative flex min-h-[100svh] flex-col items-center justify-center px-6 pb-24 pt-32 text-center sm:px-10"
    >
      {/* Zero event info here — pure closing CTA & Boarding Pass launch */}
      <div className="local-text-scrim relative z-10 mx-auto max-w-3xl">
        <span className="font-mono-hud text-[11px] uppercase tracking-[0.32em] text-stellar">
          Final Call · {FESTIVAL.dateLabel} · {FESTIVAL.startTime} {FESTIVAL.timeZone}
        </span>

        <h2 className="font-cinema cinema-legible mt-5 text-[clamp(2.2rem,5.4vw,4.4rem)] font-extralight leading-[1.06] tracking-[-0.025em] text-starlight">
          Claim your seat in <strong className="font-bold text-white">orbit</strong>.
        </h2>

        <p className="font-cinema cinema-legible mx-auto mt-5 max-w-[44ch] text-[15px] font-normal leading-relaxed text-starlight/85 sm:text-base">
          Lock your registration in the Observation Deck, then mint and share your personalized Crew Boarding Pass.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-8">
          <a
            href="#events"
            data-magnetic
            onClick={() => spaceAudio.onUi("tick")}
            className="cinema-link font-mono-hud text-xs font-medium uppercase tracking-[0.24em] text-stellarlight"
          >
            <span>Open Observation Deck</span>
            <ArrowUpRight className="h-4 w-4 text-stellar" />
          </a>

          <button
            type="button"
            onClick={() => {
              spaceAudio.onUi("tick")
              openPassModal()
            }}
            className="cinema-link font-mono-hud text-xs uppercase tracking-[0.22em]"
          >
            <Ticket className="h-4 w-4 text-stellar" />
            <span>Generate Crew Boarding Pass</span>
          </button>
        </div>

        <div className="font-mono-hud mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[11px] uppercase tracking-[0.2em] text-starlight/75">
          <a href={`mailto:${COMMITTEE[0].email}`} className="transition hover:text-starlight">
            {COMMITTEE[0].email}
          </a>
          <a
            href={FESTIVAL.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 transition hover:text-stellarlight"
          >
            <Instagram className="h-4 w-4" />
            {FESTIVAL.social.instagramHandle}
          </a>
        </div>
      </div>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer
      className="relative z-10 border-t border-starlight/16 bg-[#050505]/92 px-6 py-10 sm:px-10"
      style={{ paddingBottom: "max(2.5rem, env(safe-area-inset-bottom, 2.5rem))" }}
    >
      <div className="mx-auto flex w-full max-w-[1360px] flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="font-mono-hud flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-starlight/75">
          <span className="font-wordmark text-sm font-extrabold text-stellar">Λ</span>
          <span>ALGORHYTHM 2027 · Technical Council VIT Mumbai</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {FOOTER_LINKS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => spaceAudio.onUi("tick")}
              className="font-mono-hud text-[11px] uppercase tracking-[0.18em] text-starlight/70 transition hover:text-starlight"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <a
          href="#top"
          onClick={() => spaceAudio.onUi("tick")}
          className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-stellar transition hover:text-stellarlight"
        >
          Return to Top ↑
        </a>
      </div>
    </footer>
  )
}

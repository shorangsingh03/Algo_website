import { ArrowUpRight, Instagram, Ticket } from "lucide-react"
import { COMMITTEE, FESTIVAL, FOOTER_LINKS } from "@/content/algorhythm"
import { useFilmReady } from "@/lib/useFilmReady"
import { useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"

export function ContactSection() {
  const { openPassModal, openRegisterSheet } = useSiteExperience()
  const filmReadyRef = useFilmReady<HTMLDivElement>(412, 423)

  return (
    <section
      id="contact"
      data-frame-start="412"
      data-frame-end="423"
      className="cv-section mobile-section-safe relative flex min-h-[100svh] flex-col items-center justify-center px-5 pb-24 pt-32 text-center sm:px-10"
    >
      <div
        ref={filmReadyRef}
        className="local-text-scrim relative z-10 mx-auto max-w-3xl will-change-[transform,opacity]"
      >
        <span className="font-mono-hud text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.32em]">
          Final Call · {FESTIVAL.dateLabel} · {FESTIVAL.startTime} {FESTIVAL.timeZone}
        </span>

        <h2 className="mobile-headline font-cinema cinema-legible mx-auto mt-5 text-[clamp(2.2rem,5.4vw,4.4rem)] font-extralight leading-[1.08] tracking-[-0.025em] text-starlight [text-wrap:balance]">
          Claim your seat in <strong className="font-bold text-white">orbit</strong>.
        </h2>

        <p className="font-cinema cinema-legible mx-auto mt-5 max-w-[44ch] text-[16px] font-normal leading-relaxed text-starlight/90 md:text-[18px]">
          Choose your arena and lock your entry, then mint your personalized Crew Boarding Pass.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-6 sm:mt-10 sm:gap-8">
          <button
            type="button"
            data-magnetic
            onClick={() => {
              spaceAudio.onUi("tick")
              openRegisterSheet()
            }}
            className="font-mono-hud inline-flex min-h-[50px] items-center gap-2.5 bg-[#F3EFE6] px-7 text-xs font-medium uppercase tracking-[0.22em] text-[#050505] transition hover:bg-stellarlight"
          >
            <span>Register Your Squad</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              spaceAudio.onUi("tick")
              openPassModal()
            }}
            className="cinema-link font-mono-hud min-h-[46px] text-xs uppercase tracking-[0.22em]"
          >
            <Ticket className="h-4 w-4 text-stellar" />
            <span>Generate Crew Boarding Pass</span>
          </button>
        </div>

        <div className="font-mono-hud mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.18em] text-starlight/85 sm:mt-14 sm:gap-x-8 md:text-xs">
          <a
            href={`mailto:${COMMITTEE[0].email}`}
            className="inline-flex min-h-[44px] items-center transition hover:text-starlight"
          >
            {COMMITTEE[0].email}
          </a>
          <a
            href={FESTIVAL.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 transition hover:text-stellarlight"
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
      className="relative z-10 border-t border-starlight/[0.16] bg-[#050505]/92 px-5 py-10 sm:px-10"
      style={{ paddingBottom: "max(2.5rem, env(safe-area-inset-bottom, 2.5rem))" }}
    >
      <div className="mx-auto flex w-full max-w-[1360px] flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="font-mono-hud flex items-center gap-3 text-center text-[11px] uppercase tracking-[0.18em] text-starlight/80 md:text-xs">
          <span className="font-wordmark text-sm font-extrabold text-stellar">Λ</span>
          <span>ALGORHYTHM 2027 · Technical Council VIT Mumbai</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap justify-center gap-x-5 gap-y-1">
          {FOOTER_LINKS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => spaceAudio.onUi("tick")}
              className="font-mono-hud inline-flex min-h-[44px] items-center text-[11px] uppercase tracking-[0.16em] text-starlight/80 transition hover:text-starlight md:text-xs"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <a
          href="#top"
          onClick={() => spaceAudio.onUi("tick")}
          className="font-mono-hud inline-flex min-h-[44px] items-center text-[11px] uppercase tracking-[0.2em] text-stellar transition hover:text-stellarlight md:text-xs"
        >
          Return to Top ↑
        </a>
      </div>
    </footer>
  )
}

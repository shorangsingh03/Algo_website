import type { CSSProperties } from "react"
import { ArrowUpRight, Instagram, Ticket } from "lucide-react"
import { COMMITTEE, FESTIVAL, FOOTER_LINKS } from "@/content/algorhythm"
import { useFilmReady } from "@/lib/useFilmReady"
import { useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"

export function ContactSection() {
  const { openPassModal, openRegisterSheet } = useSiteExperience()
  const filmReadyRef = useFilmReady<HTMLDivElement>(412, 423, 6, {
    groupId: "contact",
    zone: "center",
    mobileZone: "center",
    minScrim: 0.6,
    parallax: false,
  })

  return (
    <section
      id="contact"
      data-frame-start="412"
      data-frame-end="423"
      className="cv-section mobile-section-safe section-nav-safe relative flex min-h-[86svh] flex-col items-center justify-center px-5 pb-16 text-center sm:px-10"
    >
      <div
        ref={filmReadyRef}
        className="relative z-10 mx-auto w-full max-w-2xl will-change-[transform,opacity]"
      >
        <div className="local-text-scrim px-4 py-6">
          <span className="reveal-row font-mono-hud cinema-legible block text-[11px] uppercase tracking-[0.22em] text-stellar">
            Final Call · {FESTIVAL.dateLabel} · {FESTIVAL.startTime} {FESTIVAL.timeZone}
          </span>

          <h2 className="mobile-headline font-cinema cinema-legible mx-auto mt-3.5 text-[clamp(1.85rem,3.8vw,3.15rem)] font-normal leading-[1.1] tracking-[-0.025em] text-starlight [text-wrap:balance]">
            <span className="reveal-line-clip">
              <span className="reveal-line" style={{ "--stagger-i": 0 } as CSSProperties}>
                Claim your seat in <strong className="font-bold text-white">orbit</strong>.
              </span>
            </span>
          </h2>

          <p className="reveal-body font-body cinema-legible mx-auto mt-3.5 max-w-[44ch] text-[15px] font-normal leading-relaxed text-starlight/90 md:text-[16px]">
            Choose your arena and lock your entry, then mint your personalized Crew Boarding Pass.
          </p>

          <div className="reveal-body mt-7 flex flex-wrap items-center justify-center gap-6 sm:mt-8 sm:gap-7">
            <button
              type="button"
              data-magnetic
              onClick={() => {
                spaceAudio.onUi("tick")
                openRegisterSheet()
              }}
              className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#050505] transition hover:bg-stellarlight"
            >
              <span>Register Your Squad</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                spaceAudio.onUi("tick")
                openPassModal()
              }}
              className="cinema-link font-mono-hud min-h-[42px] text-[11px] uppercase tracking-[0.18em]"
            >
              <Ticket className="h-3.5 w-3.5 text-stellar" />
              <span>Generate Crew Boarding Pass</span>
            </button>
          </div>

          <div className="reveal-body font-mono-hud cinema-legible mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-[11px] uppercase tracking-[0.14em] text-starlight/85">
            <a
              href={`mailto:${COMMITTEE[0].email}`}
              className="inline-flex min-h-[40px] items-center whitespace-nowrap transition hover:text-white"
            >
              {COMMITTEE[0].email}
            </a>
            <a
              href={FESTIVAL.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap transition hover:text-stellarlight"
            >
              <Instagram className="h-3.5 w-3.5 shrink-0" />
              <span>{FESTIVAL.social.instagramHandle}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer
      className="relative z-20 border-t border-starlight/15 bg-[#050505] px-5 py-6 sm:px-10"
      style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 1.5rem))" }}
    >
      <div className="mx-auto flex w-full max-w-[1380px] flex-col items-center justify-between gap-4 lg:flex-row">
        <div className="font-mono-hud flex shrink-0 items-center gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.14em] text-starlight/75">
          <span className="font-wordmark text-sm font-bold text-stellar">Λ</span>
          <span>ALGORHYTHM 2027 · VIT Mumbai</span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1"
        >
          {FOOTER_LINKS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => spaceAudio.onUi("tick")}
              className="font-mono-hud inline-flex min-h-[36px] items-center whitespace-nowrap text-[11px] uppercase tracking-[0.13em] text-starlight/70 transition hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <a
          href="#top"
          onClick={() => spaceAudio.onUi("tick")}
          className="font-mono-hud inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap text-[11px] uppercase tracking-[0.15em] text-stellar transition hover:text-stellarlight"
        >
          Return to Top ↑
        </a>
      </div>
    </footer>
  )
}

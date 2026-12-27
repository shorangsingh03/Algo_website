import { memo, useEffect, useMemo, useState } from "react"
import { ArrowUpRight, FileText, Phone } from "lucide-react"
import { CODETHON_CONTENT } from "@/content/events/codethon"
import { navigateTo } from "@/lib/router"
import type { PortalContact } from "@/lib/placeholderGuard"
import { CODEATHON_TEXT_V2 } from "@/components/portal/codethon/codethonFlags"
import { CODETHON_V2_SCRIMS } from "@/components/portal/codethon/codethonScrims"
import { getOtherArenasFromContent } from "@/components/portal/codethon/codethonArenas"

interface CountdownState {
  mode: "countdown" | "event-day" | "completed"
  days: number
  hours: number
  mins: number
  secs: number
}

function computeCountdown(eventDateIso: string, startIso: string, endIso: string): CountdownState {
  const now = Date.now()
  const startMs = Date.parse(startIso)
  const endMs = Date.parse(endIso)
  const istYmd = new Date(now + 5.5 * 3600 * 1000).toISOString().slice(0, 10)
  if (istYmd === eventDateIso) return { mode: "event-day", days: 0, hours: 0, mins: 0, secs: 0 }
  if (now > endMs) return { mode: "completed", days: 0, hours: 0, mins: 0, secs: 0 }
  const diff = Math.max(0, Math.floor((startMs - now) / 1000))
  return {
    mode: "countdown",
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    mins: Math.floor((diff % 3600) / 60),
    secs: diff % 60,
  }
}

const V2_TIMELINE_OVERLAY: Array<{ phase: string; detail: string }> = [
  { phase: "Registrations", detail: "Signup & PPT template" },
  { phase: "Round 1 PPT", detail: "Online deck screening" },
  { phase: "Shortlist", detail: "Email & slot lock" },
  { phase: "Final Sprint", detail: "Campus build & demo" },
]

function CodethonScheduleSection({
  chapterTag,
  liveVenue,
  livePrize,
  liveFee,
  liveRulebook,
  validContacts,
  onRegisterClick,
  onUiTick,
  textV2 = CODEATHON_TEXT_V2,
}: {
  chapterTag: string
  liveVenue: string
  livePrize: string
  liveFee: string
  liveRulebook: string
  validContacts: PortalContact[]
  onRegisterClick: () => void
  onUiTick: () => void
  textV2?: boolean
}) {
  const [clock, setClock] = useState<CountdownState>(() =>
    computeCountdown(
      CODETHON_CONTENT.eventDateIso,
      CODETHON_CONTENT.eventStartIso,
      CODETHON_CONTENT.eventEndIso,
    ),
  )

  const otherArenas = useMemo(() => getOtherArenasFromContent(), [])

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(
        computeCountdown(
          CODETHON_CONTENT.eventDateIso,
          CODETHON_CONTENT.eventStartIso,
          CODETHON_CONTENT.eventEndIso,
        ),
      )
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const pad2 = (n: number) => String(n).padStart(2, "0")

  if (!textV2) {
    return (
      <div className="mx-auto w-full max-w-[1220px]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <span className="font-mono-hud ct-label ct-legible block text-[#38BDF8]">
              {chapterTag} · {CODETHON_CONTENT.eventDateLabel}
            </span>
            <h2 className="font-wordmark ct-chapter-title ct-legible mt-1 font-bold uppercase text-white">
              Mission Launch Sequence.
            </h2>
            <ol className="ct-hairline mt-3.5 grid grid-cols-1 gap-x-5 gap-y-3 border-t pt-3.5 sm:grid-cols-2">
              {CODETHON_CONTENT.timeline.map((row, idx) => (
                <li
                  key={row.phase}
                  className={`border-l-2 pl-3 ${
                    idx === CODETHON_CONTENT.timeline.length - 1
                      ? "border-[#E8B35A]"
                      : "border-[#38BDF8]/70"
                  }`}
                >
                  <span className="ct-figure font-mono-hud block text-[11px] tracking-[0.14em] text-[#38BDF8]">
                    {row.window}
                  </span>
                  <span className="ct-legible block text-[14px] font-semibold text-white">
                    {row.phase}
                  </span>
                  <span className="ct-legible block text-[12px] leading-snug text-starlight/85">
                    {row.detail}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="ct-hairline border-t pt-4 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <button
              type="button"
              onClick={onRegisterClick}
              className="font-mono-hud ct-label inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505]"
            >
              <span>Register Your Squad</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  // V2 CENTERED COCKPIT VIEWPORT — sits squarely inside the starry Launch Hangar window
  // so all 4 symmetrical spaceship steel walls stay clearly visible, mirroring the 2027 poster!
  return (
    <div
      className="mx-auto flex w-full max-w-[820px] flex-col items-center px-4 py-4 text-center lg:px-8 lg:py-5"
      style={{ background: CODETHON_V2_SCRIMS.hangarViewport }}
    >
      {/* 1. Centered Eyebrow + Title + Live T-MINUS */}
      <span className="font-mono-hud ct-v2-eyebrow block">
        07 · LAUNCH HANGAR · {CODETHON_CONTENT.eventDateLabel}
      </span>

      <h2 className="font-wordmark ct-v2-chapter-title-sm mt-1.5 font-bold uppercase">
        Mission Launch Sequence.
      </h2>

      {clock.mode === "countdown" && (
        <div
          aria-label="Countdown to Code-A-Thon Final Round"
          className="font-mono-hud ct-figure mt-2 inline-flex items-baseline gap-2.5 border-b border-[#7DD3FC]/50 pb-1 text-[12.5px] text-[#F3EFE6]"
        >
          <span className="ct-v2-eyebrow">T-MINUS</span>
          <span className="ct-figure">
            <strong>{clock.days}</strong>d : <strong>{pad2(clock.hours)}</strong>h :{" "}
            <strong>{pad2(clock.mins)}</strong>m : <strong>{pad2(clock.secs)}</strong>s
          </span>
        </div>
      )}

      {/* 2. Symmetric 4-Step Launch Strip (2x2 on phone, 4-up inside viewport on desktop) */}
      <ol className="mt-4 grid w-full grid-cols-2 gap-3 border-y border-[#F3EFE6]/15 py-3.5 text-left sm:grid-cols-4 sm:gap-4 sm:text-center">
        {CODETHON_CONTENT.timeline.map((row, idx) => {
          const overlay = V2_TIMELINE_OVERLAY[idx]
          const isFinal = idx === CODETHON_CONTENT.timeline.length - 1
          return (
            <li
              key={row.phase}
              className={`border-l-2 pl-2.5 sm:border-l-0 sm:pl-0 ${
                isFinal ? "border-[#E8B35A]" : "border-[#7DD3FC]/65"
              }`}
            >
              <span
                className={`font-mono-hud ct-figure block text-[11px] uppercase tracking-[0.14em] ${
                  isFinal ? "text-[#E8B35A]" : "text-[#7DD3FC]"
                }`}
              >
                {row.window}
              </span>
              <span className="ct-v2-shadow mt-0.5 block text-[14.5px] font-semibold text-[#F3EFE6]">
                {overlay?.phase ?? row.phase}
              </span>
              <span className="ct-v2-caption mt-0.5 block text-[12px]">
                {overlay?.detail ?? row.detail}
              </span>
            </li>
          )
        })}
      </ol>

      {/* 3. Poster-Style Centered Stats + Solid Bone-White CTA */}
      <div className="mt-4 flex w-full flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex items-center justify-center gap-6 sm:justify-start">
          <div className="text-center sm:text-left">
            <span className="font-mono-hud ct-v2-meta-label block">Prize Pool</span>
            <span className="ct-v2-readout-value mt-0.5 block font-semibold text-[#E8B35A]">
              {livePrize}
            </span>
          </div>
          <div className="h-9 w-px bg-[#F3EFE6]/20" aria-hidden="true" />
          <div className="text-center sm:text-left">
            <span className="font-mono-hud ct-v2-meta-label block">Finalist Fee</span>
            <span className="ct-v2-readout-value mt-0.5 block font-semibold text-[#E8B35A]">
              {liveFee}
            </span>
          </div>
          <div className="hidden h-9 w-px bg-[#F3EFE6]/20 md:block" aria-hidden="true" />
          <div className="hidden text-left md:block">
            <span className="font-mono-hud ct-v2-meta-label block">Venue</span>
            <span className="ct-v2-shadow mt-1 block text-[14.5px] font-semibold text-[#F3EFE6]">
              {liveVenue}
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onRegisterClick}
            className="font-mono-hud ct-v2-meta-label inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white sm:w-auto"
            style={{ textShadow: "none", color: "#050505" }}
          >
            <span>Register Your Squad</span>
            <ArrowUpRight className="h-4 w-4 text-[#050505]" />
          </button>

          {liveRulebook && (
            <a
              href={liveRulebook}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onUiTick}
              className="font-mono-hud ct-v2-meta-label inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#F3EFE6]/35 px-4 text-[#F3EFE6] transition hover:border-[#7DD3FC] hover:text-white"
            >
              <FileText className="h-4 w-4 text-[#7DD3FC]" />
              <span>Rulebook</span>
            </a>
          )}
        </div>
      </div>

      {/* 4. Poster-Style Centered Contacts + Single-Line Explore Other Arenas */}
      {validContacts.length > 0 && (
        <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-x-8 gap-y-2 border-t border-[#F3EFE6]/15 pt-3">
          {validContacts.map((c) => (
            <a
              key={`${c.role}-${c.name}`}
              href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
              className="group inline-flex min-h-[44px] items-center gap-2.5"
            >
              <Phone className="h-3.5 w-3.5 text-[#7DD3FC]" aria-hidden="true" />
              <span className="ct-v2-coord-name font-semibold transition group-hover:text-[#7DD3FC]">
                {c.name}
              </span>
              <span className="ct-v2-coord-phone">{c.phone}</span>
            </a>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1">
        <span className="font-mono-hud ct-v2-meta-label text-[#F3EFE6]/55">Other arenas:</span>
        {otherArenas.map((arena) =>
          arena.available ? (
            <button
              key={arena.slug}
              type="button"
              onClick={() => {
                onUiTick()
                navigateTo(arena.path)
              }}
              className="font-mono-hud ct-v2-meta-label ct-figure inline-flex min-h-[36px] items-center gap-1 text-[#7DD3FC] transition hover:text-white"
            >
              <span>
                {arena.number} {arena.name}
              </span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : (
            <span
              key={arena.slug}
              className="font-mono-hud ct-v2-meta-label ct-figure text-[#F3EFE6]/40"
            >
              {arena.number} {arena.name}
            </span>
          ),
        )}
      </div>
    </div>
  )
}

export default memo(CodethonScheduleSection)

import { lazy, memo, Suspense, useEffect, useState } from "react"
import { ArrowUpRight, FileText } from "lucide-react"
import type { PortalConfig } from "@/config/portals"
import type { PortalContact } from "@/lib/placeholderGuard"

const CrossPortalStrip = lazy(() => import("@/components/portal/chapters/CrossPortalStrip"))

interface TimeState {
  mode: "countdown" | "event-day" | "completed"
  days: number
  hours: number
  mins: number
  secs: number
  nowMinutesIst: number
}

function computeEventTimeState(eventDateIso: string, startIso: string, endIso: string): TimeState {
  const now = Date.now()
  const startMs = Date.parse(startIso)
  const endMs = Date.parse(endIso)
  const istDate = new Date(now + 5.5 * 3600 * 1000)
  const istYmd = istDate.toISOString().slice(0, 10)
  const nowMinutesIst = istDate.getUTCHours() * 60 + istDate.getUTCMinutes()

  if (istYmd === eventDateIso) {
    return { mode: "event-day", days: 0, hours: 0, mins: 0, secs: 0, nowMinutesIst }
  }
  if (now > endMs) {
    return { mode: "completed", days: 0, hours: 0, mins: 0, secs: 0, nowMinutesIst }
  }

  const diffSec = Math.max(0, Math.floor((startMs - now) / 1000))
  const days = Math.floor(diffSec / 86400)
  const hours = Math.floor((diffSec % 86400) / 3600)
  const mins = Math.floor((diffSec % 3600) / 60)
  const secs = diffSec % 60
  return { mode: "countdown", days, hours, mins, secs, nowMinutesIst }
}

function ScheduleEntrySection({
  portal,
  chapterTag,
  liveVenue,
  livePrize,
  liveFee,
  liveRulebook,
  validContacts,
  useExternalRegLink,
  onRegisterClick,
  onUiTick,
}: {
  portal: PortalConfig
  chapterTag: string
  liveVenue: string
  livePrize: string
  liveFee: string
  liveRulebook: string
  validContacts: PortalContact[]
  useExternalRegLink: boolean
  onRegisterClick: () => void
  onUiTick: () => void
}) {
  const [clock, setClock] = useState<TimeState>(() =>
    computeEventTimeState(portal.eventDateIso, portal.eventStartIso, portal.eventEndIso),
  )

  useEffect(() => {
    if (!portal.flags.scheduleLiveTimeline) return
    const id = window.setInterval(() => {
      setClock(computeEventTimeState(portal.eventDateIso, portal.eventStartIso, portal.eventEndIso))
    }, 1000)
    return () => window.clearInterval(id)
  }, [portal.flags.scheduleLiveTimeline, portal.eventDateIso, portal.eventStartIso, portal.eventEndIso])

  const pad2 = (n: number) => String(n).padStart(2, "0")

  return (
    <div className="mx-auto w-full max-w-[1160px]">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10">
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-mono-hud portal-label portal-legible block text-stellar">
                {chapterTag} · {liveVenue}
              </span>
              <h2 className="font-wordmark portal-chapter-title portal-legible mt-1 font-bold uppercase text-white">
                Match Day Run.
              </h2>
            </div>

            {portal.flags.scheduleLiveTimeline && clock.mode === "countdown" && (
              <div
                aria-label="Countdown to Robo Wars event day"
                className="font-mono-hud portal-figure flex items-baseline gap-2 border-b border-stellar/45 pb-1 text-[12px] text-white"
              >
                <span className="portal-label text-stellar">T-MINUS</span>
                <span>
                  <strong>{clock.days}</strong>d : <strong>{pad2(clock.hours)}</strong>h :{" "}
                  <strong>{pad2(clock.mins)}</strong>m : <strong>{pad2(clock.secs)}</strong>s
                </span>
              </div>
            )}

            {portal.flags.scheduleLiveTimeline && clock.mode === "event-day" && (
              <span className="font-mono-hud portal-label portal-ember-text inline-flex items-center gap-2">
                <span className="portal-ember-bg h-2 w-2 rounded-full" />
                <span>LIVE ON {liveVenue.toUpperCase()}</span>
              </span>
            )}
          </div>

          <ol className="relative mt-4 ml-1.5 border-l border-starlight/20 pl-5">
            {portal.schedule.map((row) => {
              const isNow =
                portal.flags.scheduleLiveTimeline &&
                clock.mode === "event-day" &&
                clock.nowMinutesIst >= row.startMin &&
                clock.nowMinutesIst < row.endMin

              return (
                <li key={row.time} className="relative pb-2 last:pb-0">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[24px] top-1.5 h-2 w-2 rounded-full border ${
                      isNow
                        ? "border-[#EA6A2B] bg-[#EA6A2B]"
                        : "border-stellar/75 bg-[#050505]"
                    }`}
                  />
                  <div className="portal-row grid grid-cols-1 gap-0.5 sm:grid-cols-[7.6rem_10.2rem_1fr] sm:items-baseline sm:gap-2.5">
                    <span className="portal-figure font-mono-hud flex items-center gap-1.5 text-[12px] text-stellar">
                      <span>{row.time}</span>
                      {isNow && (
                        <span className="portal-ember-bg px-1 py-0.5 text-[9px] font-bold text-[#050505]">
                          NOW
                        </span>
                      )}
                    </span>
                    <span className="portal-legible font-semibold text-white">{row.phase}</span>
                    <span className="portal-legible text-starlight/80">{row.detail}</span>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="portal-hairline border-t pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-1">
          <span className="font-mono-hud portal-label block text-stellar">Lock Your Slot</span>

          <div className="mt-3 grid grid-cols-2 gap-5">
            <div>
              <span className="font-mono-hud portal-label block text-starlight/70">Prize Pool</span>
              <span className="portal-hero-stat-value portal-legible mt-1 block font-semibold">
                {livePrize}
              </span>
            </div>
            <div>
              <span className="font-mono-hud portal-label block text-starlight/70">Entry Fee</span>
              <span className="portal-hero-stat-value portal-legible mt-1 block font-semibold">
                {liveFee}
              </span>
            </div>
          </div>

          <p className="portal-body portal-legible mt-3 text-starlight/85">
            {portal.weightLimitKg} kg class · Up to 4 members per squad · {liveVenue}.
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            {useExternalRegLink && portal.registerUrl ? (
              <a
                href={portal.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onUiTick}
                className="font-mono-hud portal-label inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-stellarlight"
              >
                <span>Register Your Squad</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <button
                type="button"
                onClick={onRegisterClick}
                className="font-mono-hud portal-label inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-stellarlight"
              >
                <span>Register Your Squad</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            )}

            {liveRulebook && (
              <a
                href={liveRulebook}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onUiTick}
                className="font-mono-hud portal-label inline-flex min-h-[44px] items-center justify-center gap-2 border border-starlight/30 px-5 text-starlight transition hover:border-stellar hover:text-stellarlight"
              >
                <FileText className="h-4 w-4 text-stellar" />
                <span>Download Rulebook PDF</span>
              </a>
            )}
          </div>

          {validContacts.length > 0 && (
            <div className="portal-hairline mt-5 border-t pt-3.5">
              <span className="font-mono-hud portal-label block text-starlight/70">
                Event Coordinators
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {validContacts.map((c) => (
                  <div key={`${c.role}-${c.name}`}>
                    <p className="portal-row font-semibold text-white">{c.name}</p>
                    <p className="portal-figure text-[13px] text-starlight/80">{c.phone}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {portal.flags.crossPortalStrip && portal.siblingPortals.length > 0 && (
        <Suspense fallback={null}>
          <CrossPortalStrip
            siblings={portal.siblingPortals}
            currentNumber={portal.arenaNumber}
            currentTitle={portal.title}
            onNavigateTick={onUiTick}
          />
        </Suspense>
      )}
    </div>
  )
}

export default memo(ScheduleEntrySection)

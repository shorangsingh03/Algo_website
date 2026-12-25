import { useEffect, useState } from "react"
import { FESTIVAL } from "@/content/algorhythm"

interface TimeLeft {
  days: number
  hours: number
  minutes: number
  seconds: number
  live: boolean
}

const DEFAULT_LAUNCH_ISO = "2027-01-28T09:00:00+05:30"

function getLaunchTargetMs(): number {
  const f = FESTIVAL as Record<string, unknown>
  const iso =
    (typeof f.dateIso === "string" && f.dateIso) ||
    (typeof f.launchIso === "string" && f.launchIso) ||
    (typeof f.startIso === "string" && f.startIso) ||
    (typeof f.eventIso === "string" && f.eventIso) ||
    DEFAULT_LAUNCH_ISO
  const parsed = new Date(iso).getTime()
  return Number.isFinite(parsed) ? parsed : new Date(DEFAULT_LAUNCH_ISO).getTime()
}

function calc(nowMs = Date.now()): TimeLeft {
  const diff = getLaunchTargetMs() - nowMs
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, live: true }
  const totalSec = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    live: false,
  }
}

const pad = (n: number) => String(n).padStart(2, "0")

export function formatLaunchCountdown(now: number | Date = Date.now()): string {
  const ms = now instanceof Date ? now.getTime() : now
  const t = calc(ms)
  if (t.live) return "LAUNCH ACTIVE"
  return `T-${pad(t.days)}D:${pad(t.hours)}H:${pad(t.minutes)}M:${pad(t.seconds)}S`
}

export default function CountdownTimer({ compact = false }: { compact?: boolean }) {
  const [t, setT] = useState<TimeLeft>(() => calc())

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setT(calc())
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  if (t.live) {
    return (
      <span className="font-mono-hud inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-stellar">
        <span className="h-1.5 w-1.5 rounded-full bg-stellar" />
        Launch Active
      </span>
    )
  }

  if (compact) {
    return (
      <span
        aria-label={`Launch in ${t.days} days, ${t.hours} hours, ${t.minutes} minutes`}
        className="font-tabular inline-flex items-center gap-1 text-[11px] tracking-[0.1em] text-starlight/75"
      >
        <span className="text-starlight/40">T−</span>
        <span>{pad(t.days)}D</span>
        <span className="text-starlight/30">:</span>
        <span>{pad(t.hours)}H</span>
        <span className="text-starlight/30">:</span>
        <span>{pad(t.minutes)}M</span>
        <span className="text-starlight/30">:</span>
        <span className="text-stellar">{pad(t.seconds)}S</span>
      </span>
    )
  }

  return (
    <span
      aria-label={`Launch in ${t.days} days, ${t.hours} hours, ${t.minutes} minutes, ${t.seconds} seconds`}
      className="font-tabular inline-flex items-center gap-1.5 text-[11px] tracking-[0.08em] text-starlight/85"
    >
      <span className="font-mono-hud text-[10px] uppercase tracking-[0.18em] text-starlight/55">
        T-Minus
      </span>
      <span className="text-white">{pad(t.days)}d</span>
      <span className="text-white">{pad(t.hours)}h</span>
      <span className="text-white">{pad(t.minutes)}m</span>
      <span className="text-stellar">{pad(t.seconds)}s</span>
    </span>
  )
}

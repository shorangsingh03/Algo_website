import { useEffect, useState } from "react"
import { FESTIVAL } from "@/content/algorhythm"

interface Parts {
  days: number
  hours: number
  minutes: number
  seconds: number
}

export function calcLaunchRemaining(): Parts {
  const target = new Date(FESTIVAL.dateISO).getTime()
  const diff = Math.max(0, target - Date.now())
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

export function formatLaunchCountdown(t: Parts = calcLaunchRemaining()): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `T-${pad(t.days)}D:${pad(t.hours)}H:${pad(t.minutes)}M:${pad(t.seconds)}S`
}

export default function CountdownTimer({ compact = false }: { compact?: boolean }) {
  const [t, setT] = useState<Parts>(() => calcLaunchRemaining())

  useEffect(() => {
    const id = window.setInterval(() => setT(calcLaunchRemaining()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const pad = (n: number) => String(n).padStart(2, "0")

  if (compact) {
    return (
      <span className="font-mono-hud text-[11px] tabular-nums tracking-[0.18em] text-starlight/80">
        T-{pad(t.days)}D:{pad(t.hours)}H:{pad(t.minutes)}M:{pad(t.seconds)}S
      </span>
    )
  }

  return (
    <div className="font-mono-hud inline-flex items-baseline gap-3 text-starlight">
      <span className="text-[11px] uppercase tracking-[0.22em] text-stellar">T-MINUS</span>
      <span className="text-xs tabular-nums tracking-[0.2em] sm:text-sm">
        {pad(t.days)}<span className="text-starlight/55">D</span>{" "}
        {pad(t.hours)}<span className="text-starlight/55">H</span>{" "}
        {pad(t.minutes)}<span className="text-starlight/55">M</span>{" "}
        {pad(t.seconds)}<span className="text-starlight/55">S</span>
      </span>
    </div>
  )
}

import { memo, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Check, X } from "lucide-react"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import { useCountUp } from "@/components/portal/WeighInGauge"
import type { EventKeyFigure } from "@/content/events/robo-wars"

function SpinDownRing({
  seconds,
  liteMode,
}: {
  seconds: number
  liteMode: boolean
}) {
  const [remaining, setRemaining] = useState(seconds)
  const r = 30
  const circ = 2 * Math.PI * r

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    if (reduced || liteMode) {
      setRemaining(seconds)
      return
    }
    setRemaining(seconds)
    const start = performance.now()
    const animDurMs = 750
    let lastCommit = 0
    let rafId = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / animDurMs)
      if (t >= 1) {
        setRemaining(seconds)
        return
      }
      if (now - lastCommit >= 50) {
        lastCommit = now
        setRemaining(Math.max(0, Math.round(seconds * (1 - t))))
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [seconds, liteMode])

  return (
    <div className="flex items-center gap-3.5">
      <div className="relative h-[68px] w-[68px] shrink-0">
        <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(243,239,230,0.14)" strokeWidth="2.5" />
          <motion.circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="#EA6A2B"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: 0 }}
            animate={{ strokeDashoffset: circ }}
            transition={{ duration: scaledSec(0.75, liteMode), ease: MOTION_EASE.in }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="portal-figure text-[16px] font-semibold text-white">
            {remaining}
            <span className="text-[11px] text-stellar">s</span>
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <span className="font-mono-hud portal-label block text-stellar">Spin-Down Cap</span>
        <p className="portal-row portal-legible mt-0.5 text-starlight/85">
          Full weapon stop within <strong className="portal-figure text-white">{seconds}s</strong> after power cut.
        </p>
      </div>
    </div>
  )
}

function BuildSpecsVisuals({
  keySpecFigures,
  allowed,
  prohibited,
  spinDownSeconds,
  liteMode,
}: {
  keySpecFigures: EventKeyFigure[]
  allowed: string[]
  prohibited: string[]
  spinDownSeconds: number
  liteMode: boolean
}) {
  const cWeight = useCountUp(keySpecFigures[0]?.numericValue ?? 15, true, 380, liteMode)
  const cDim = useCountUp(keySpecFigures[1]?.numericValue ?? 500, true, 420, liteMode)
  const cVolt = useCountUp(keySpecFigures[2]?.numericValue ?? 48, true, 380, liteMode)

  const displayValues = [`${cWeight}`, `${cDim}³`, `${cVolt}`]

  return (
    <div className="mt-4 w-full max-w-[920px] space-y-4">
      <div className="portal-hairline grid grid-cols-2 items-center gap-x-6 gap-y-3 border-y py-3.5 sm:grid-cols-4">
        {keySpecFigures.slice(0, 3).map((item, idx) => (
          <div key={item.id} className="min-w-0">
            <span className="font-mono-hud portal-label block text-starlight/70">{item.label}</span>
            <div className="portal-stat-big portal-legible mt-0.5 font-semibold">
              {displayValues[idx]}
              {item.unit && (
                <span className="ml-1 text-[0.55em] font-normal text-stellar">{item.unit}</span>
              )}
            </div>
            <p className="mt-0.5 text-[12px] leading-snug text-starlight/75">
              {idx === 1 ? "500 × 500 × 500 mm max" : item.note.split(";")[0]}
            </p>
          </div>
        ))}

        <div className="col-span-2 sm:col-span-1">
          <SpinDownRing seconds={spinDownSeconds} liteMode={liteMode} />
        </div>
      </div>

      <div className="portal-hairline grid grid-cols-1 gap-5 border-b pb-3.5 sm:grid-cols-2">
        <div>
          <div className="flex items-center gap-2 text-emerald-300">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span className="font-mono-hud portal-label">Allowed</span>
          </div>
          <ul className="portal-row portal-legible mt-2 space-y-1.5 text-starlight/90">
            {allowed.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-starlight/15 pt-3.5 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <div className="portal-ember-text flex items-center gap-2">
            <X className="h-3.5 w-3.5 shrink-0" />
            <span className="font-mono-hud portal-label">Banned</span>
          </div>
          <ul className="portal-row portal-legible mt-2 space-y-1.5 text-starlight/90">
            {prohibited.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <X className="portal-ember-text mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default memo(BuildSpecsVisuals)

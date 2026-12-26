import { memo, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { MOTION_EASE, scaledSec } from "@/config/motion"

/** Lightweight throttled count-up (avoids 60fps React re-renders while canvas scrubs) */
export function useCountUp(target: number, active: boolean, durationMs = 420, liteMode = false): number {
  const [val, setVal] = useState(0)

  useEffect(() => {
    if (!active) return
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    if (reduced || liteMode || durationMs <= 0) {
      setVal(target)
      return
    }
    let rafId = 0
    const start = performance.now()
    let lastCommit = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      if (t >= 1) {
        setVal(target)
        return
      }
      if (now - lastCommit >= 48) {
        lastCommit = now
        const eased = 1 - Math.pow(1 - t, 3)
        setVal(Math.round(target * eased))
      }
      rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [target, active, durationMs, liteMode])

  return val
}

/** Format Indian currency string (e.g. 200000 -> "₹2,00,000") */
export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`
}

function WeighInGauge({
  weightKg,
  maxKg,
  active,
  liteMode,
}: {
  weightKg: number
  maxKg: number
  active: boolean
  liteMode: boolean
}) {
  const ratio = Math.min(1, Math.max(0, weightKg / Math.max(1, maxKg)))
  // Sweep from -90deg (left 0 kg) to +90deg (right maxKg)
  const targetDeg = -90 + ratio * 180
  const ticks = [0, 5, 10, 15, 20]
  const arcLen = Math.PI * 104 // semi-circle circumference

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-20 right-0 hidden w-[260px] opacity-70 lg:block xl:w-[300px]"
    >
      <svg viewBox="0 0 260 148" className="h-auto w-full overflow-visible">
        {/* Track arc */}
        <path
          d="M 26 130 A 104 104 0 0 1 234 130"
          fill="none"
          stroke="rgba(243,239,230,0.12)"
          strokeWidth="1.5"
        />

        {/* Illuminated swept arc up to weight limit */}
        <motion.path
          d="M 26 130 A 104 104 0 0 1 234 130"
          fill="none"
          stroke="url(#weighin-grad)"
          strokeWidth="3"
          strokeLinecap="butt"
          strokeDasharray={arcLen}
          initial={{ strokeDashoffset: arcLen }}
          animate={{ strokeDashoffset: active ? arcLen * (1 - ratio) : arcLen }}
          transition={{ duration: scaledSec(1.1, liteMode), ease: MOTION_EASE.in }}
        />

        <defs>
          <linearGradient id="weighin-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E8B35A" stopOpacity="0.45" />
            <stop offset="78%" stopColor="#E8B35A" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#EA6A2B" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Scale ticks (0..20 kg) */}
        {ticks.map((kg) => {
          const deg = -180 + (kg / maxKg) * 180
          const rad = (deg * Math.PI) / 180
          const x1 = 130 + Math.cos(rad) * 95
          const y1 = 130 + Math.sin(rad) * 95
          const x2 = 130 + Math.cos(rad) * 108
          const y2 = 130 + Math.sin(rad) * 108
          const lx = 130 + Math.cos(rad) * 80
          const ly = 130 + Math.sin(rad) * 80
          const isLimit = kg === weightKg
          return (
            <g key={kg}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isLimit ? "#EA6A2B" : "rgba(243,239,230,0.35)"}
                strokeWidth={isLimit ? 2 : 1}
              />
              <text
                x={lx}
                y={ly + 3}
                textAnchor="middle"
                fill={isLimit ? "#E8B35A" : "rgba(243,239,230,0.45)"}
                fontSize="10"
                fontFamily="monospace"
              >
                {kg}
              </text>
            </g>
          )
        })}

        {/* Sweeping weigh-in needle */}
        <motion.g
          style={{ transformOrigin: "130px 130px" }}
          initial={{ rotate: -90 }}
          animate={{ rotate: active ? targetDeg : -90 }}
          transition={{ duration: scaledSec(1.15, liteMode), ease: MOTION_EASE.in }}
        >
          <line
            x1="130"
            y1="130"
            x2="130"
            y2="34"
            stroke="#EA6A2B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Pivot hub */}
        <circle cx="130" cy="130" r="5" fill="#050505" stroke="#E8B35A" strokeWidth="1.5" />
        <text
          x="130"
          y="112"
          textAnchor="middle"
          fill="rgba(232,179,90,0.85)"
          fontSize="10"
          letterSpacing="2"
          fontFamily="monospace"
        >
          WEIGH-IN · {weightKg} KG MAX
        </text>
      </svg>
    </div>
  )
}

export default memo(WeighInGauge)

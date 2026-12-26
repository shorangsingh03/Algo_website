import { memo } from "react"
import { motion } from "framer-motion"
import { MOTION_EASE, scaledSec } from "@/config/motion"

interface RuleItem {
  title: string
  body: string
}

function MatchBracketVisual({
  rules,
  scrollProgress,
  boutDurationLabel,
  liteMode,
}: {
  rules: RuleItem[]
  scrollProgress: number
  boutDurationLabel: string
  liteMode: boolean
}) {
  void scrollProgress
  const r32Ys = [24, 42, 64, 82, 104, 122, 144, 162]
  const r16Ys = [33, 73, 113, 153]
  const qfYs = [53, 133]
  const sfY = 93

  const timerR = 26
  const timerCirc = 2 * Math.PI * timerR

  const cols = [
    { label: "32", x: 30 },
    { label: "16", x: 120 },
    { label: "8", x: 210 },
    { label: "4", x: 300 },
    { label: "2", x: 390 },
    { label: "FINAL", x: 486 },
  ]

  const dBase = scaledSec(0.26, liteMode)

  return (
    <div className="mt-4 grid w-full max-w-[1040px] grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center lg:gap-8">
      <div className="lg:col-span-6">
        <div
          tabIndex={0}
          aria-label="Single-elimination tournament bracket from Round of 32 to Final"
          className="portal-stage-scroll overflow-x-auto pb-1"
          style={{ scrollSnapType: "x mandatory" }}
        >
          <div className="min-w-[500px] snap-start">
            <svg viewBox="0 0 540 184" className="h-auto w-full">
              {/* Round Labels */}
              {cols.map((col, idx) => (
                <motion.text
                  key={col.label}
                  x={col.x}
                  y="12"
                  textAnchor="middle"
                  fill={idx === 5 ? "#EA6A2B" : "#E8B35A"}
                  fontSize="10.5"
                  fontFamily="monospace"
                  fontWeight="600"
                  letterSpacing="1.6"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: scaledSec(0.18, liteMode), delay: scaledSec(0.03 * idx, liteMode) }}
                >
                  {col.label}
                </motion.text>
              ))}

              {/* R32 -> R16 */}
              {r32Ys.map((y, idx) => {
                const targetY = r16Ys[Math.floor(idx / 2)]
                return (
                  <motion.path
                    key={`r32-${idx}`}
                    d={`M 14 ${y} L 72 ${y} L 72 ${targetY} L 114 ${targetY}`}
                    fill="none"
                    stroke="rgba(243,239,230,0.72)"
                    strokeWidth="1.5"
                    strokeDasharray={130}
                    initial={{ strokeDashoffset: 130 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: dBase, delay: scaledSec(0.02, liteMode), ease: MOTION_EASE.in }}
                  />
                )
              })}

              {/* R16 -> QF */}
              {r16Ys.map((y, idx) => {
                const targetY = qfYs[Math.floor(idx / 2)]
                return (
                  <motion.path
                    key={`r16-${idx}`}
                    d={`M 114 ${y} L 164 ${y} L 164 ${targetY} L 204 ${targetY}`}
                    fill="none"
                    stroke="rgba(243,239,230,0.88)"
                    strokeWidth="1.6"
                    strokeDasharray={140}
                    initial={{ strokeDashoffset: 140 }}
                    animate={{ strokeDashoffset: 0 }}
                    transition={{ duration: dBase, delay: scaledSec(0.07, liteMode), ease: MOTION_EASE.in }}
                  />
                )
              })}

              {/* QF -> SF */}
              {qfYs.map((y, idx) => (
                <motion.path
                  key={`qf-${idx}`}
                  d={`M 204 ${y} L 260 ${y} L 260 ${sfY} L 300 ${sfY}`}
                  fill="none"
                  stroke="#E8B35A"
                  strokeWidth="1.8"
                  strokeDasharray={170}
                  initial={{ strokeDashoffset: 170 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: dBase, delay: scaledSec(0.12, liteMode), ease: MOTION_EASE.in }}
                />
              ))}

              {/* SF -> Finalists */}
              <motion.path
                d={`M 300 ${sfY} L 390 ${sfY}`}
                fill="none"
                stroke="#E8B35A"
                strokeWidth="2.1"
                strokeDasharray={92}
                initial={{ strokeDashoffset: 92 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: scaledSec(0.22, liteMode), delay: scaledSec(0.17, liteMode), ease: MOTION_EASE.in }}
              />
              <motion.circle
                cx="390"
                cy={sfY}
                r="4.5"
                fill="#E8B35A"
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: scaledSec(0.16, liteMode), delay: scaledSec(0.21, liteMode) }}
              />

              {/* Finalists -> Champion */}
              <motion.path
                d={`M 390 ${sfY} L 486 ${sfY}`}
                fill="none"
                stroke="#EA6A2B"
                strokeWidth="2.4"
                strokeDasharray={98}
                initial={{ strokeDashoffset: 98 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: scaledSec(0.22, liteMode), delay: scaledSec(0.22, liteMode), ease: MOTION_EASE.in }}
              />
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: scaledSec(0.18, liteMode), delay: scaledSec(0.28, liteMode) }}
              >
                <circle cx="486" cy={sfY} r="16" fill="rgba(234,106,43,0.22)" stroke="#EA6A2B" strokeWidth="1.6" />
                <text x="486" y={sfY + 4} textAnchor="middle" fill="#F3EFE6" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                  #1
                </text>
              </motion.g>
            </svg>
          </div>
        </div>

        <div className="portal-hairline mt-3 flex items-center gap-3.5 border-t pt-3">
          <div className="relative h-[62px] w-[62px] shrink-0">
            <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="32" cy="32" r={timerR} fill="none" stroke="rgba(243,239,230,0.18)" strokeWidth="2.5" />
              <motion.circle
                cx="32"
                cy="32"
                r={timerR}
                fill="none"
                stroke="#E8B35A"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={timerCirc}
                initial={{ strokeDashoffset: timerCirc }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: scaledSec(0.5, liteMode), ease: MOTION_EASE.in }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="portal-figure text-[13px] font-semibold text-white">
                {boutDurationLabel}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <span className="font-mono-hud portal-label block text-stellar">3-Minute Bout Clock</span>
            <p className="portal-row portal-legible mt-0.5 text-starlight/90">
              KO (10s immobility), immediate Tap-Out, or 3-Judge Decision at the buzzer.
            </p>
          </div>
        </div>
      </div>

      <ol className="portal-hairline divide-y divide-starlight/15 border-y lg:col-span-6">
        {rules.map((rule, idx) => (
          <li key={rule.title} className="py-2.5">
            <div className="flex items-baseline gap-2.5">
              <span className="portal-figure font-mono-hud text-[11.5px] font-semibold text-stellar">
                0{idx + 1}
              </span>
              <h3 className="portal-legible text-[14.5px] font-semibold text-white">
                {rule.title}
              </h3>
            </div>
            <p className="portal-row portal-legible mt-0.5 pl-6 text-starlight/90">{rule.body}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default memo(MatchBracketVisual)

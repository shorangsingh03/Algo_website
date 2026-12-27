import { memo } from "react"
import { motion } from "framer-motion"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import type { CodethonRound } from "@/content/events/codethon"
import {
  CODEATHON_TEXT_V2,
  getCodethonEntrance,
} from "@/components/portal/codethon/codethonFlags"
import { CODETHON_V2_SCRIMS } from "@/components/portal/codethon/codethonScrims"

export const CodethonFlightPathSvg = memo(function CodethonFlightPathSvg({
  liteMode,
}: {
  liteMode: boolean
}) {
  const drawDur = scaledSec(0.35, liteMode)
  return (
    <div className="mt-3 hidden sm:block" aria-hidden="true">
      <svg viewBox="0 0 900 58" className="h-auto w-full max-w-[920px]">
        <motion.line
          x1="40"
          y1="26"
          x2="860"
          y2="26"
          stroke="rgba(56,189,248,0.55)"
          strokeWidth="1.8"
          strokeDasharray="820"
          initial={{ strokeDashoffset: 820 }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: drawDur, ease: MOTION_EASE.in }}
        />
        {[
          { x: 40, code: "STAGE 01", sub: "ONLINE PPT (₹0)", color: "#38BDF8" },
          { x: 450, code: "STAGE 02", sub: "8-HR BUILD SPRINT", color: "#4FD1C5" },
          { x: 860, code: "STAGE 03", sub: "FINAL LIVE DEMO", color: "#E8B35A" },
        ].map((node, idx) => (
          <motion.g
            key={node.code}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: scaledSec(0.22, liteMode), delay: scaledSec(0.08 * idx, liteMode) }}
          >
            <circle cx={node.x} cy="26" r="9" fill="#050505" stroke={node.color} strokeWidth="2" />
            <circle cx={node.x} cy="26" r="3" fill={node.color} />
            <text
              x={node.x}
              y="11"
              textAnchor={idx === 0 ? "start" : idx === 2 ? "end" : "middle"}
              fill={node.color}
              fontSize="10.5"
              fontFamily="monospace"
              letterSpacing="1.8"
              fontWeight="600"
            >
              {node.code}
            </text>
            <text
              x={node.x}
              y="50"
              textAnchor={idx === 0 ? "start" : idx === 2 ? "end" : "middle"}
              fill="rgba(243,239,230,0.9)"
              fontSize="10.5"
              fontFamily="monospace"
              letterSpacing="1.4"
            >
              {node.sub}
            </text>
          </motion.g>
        ))}
      </svg>
    </div>
  )
})

// Concise overlay summaries for V2 (avoids repeating fee/hour figures without modifying codethon.ts)
const V2_ROUND_SUMMARIES: Record<string, string> = {
  "01": "Submit your proposed architecture using the official Code-A-Thon PPT template.",
  "02": "Shortlisted squads confirm their slot and build live on campus with mentor feedback.",
  "03": "Top-scoring teams pitch and live-demo their deployed product before the final jury.",
}

function CodethonRoundsVisual({
  rounds,
  liteMode = false,
  textV2 = CODEATHON_TEXT_V2,
}: {
  rounds: CodethonRound[]
  liteMode?: boolean
  textV2?: boolean
}) {
  if (!textV2) {
    return (
      <ol className="ct-hairline grid w-full grid-cols-1 divide-y divide-starlight/20 border-t lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {rounds.map((r, idx) => (
          <li key={r.number} className="py-3 lg:px-5 lg:first:pl-0 lg:last:pr-0">
            <div className="flex items-baseline justify-between gap-3">
              <span
                className={`font-mono-hud ct-label ct-figure ${
                  idx === 2 ? "text-[#E8B35A]" : "text-[#38BDF8]"
                }`}
              >
                ROUND {r.number}
              </span>
              <span className="font-mono-hud text-[11px] tracking-[0.14em] text-starlight/75">
                {r.mode}
              </span>
            </div>
            <h3 className="ct-legible mt-1 text-[15.5px] font-semibold text-white">{r.phase}</h3>
            <p className="ct-row ct-legible mt-1 text-starlight/90">{r.summary}</p>
            <ul className="mt-1.5 space-y-1 text-[12px] leading-snug text-starlight/80">
              {r.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#38BDF8]" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    )
  }

  return (
    <div
      className="relative w-full px-1 pb-1 pt-4 lg:px-5 lg:pb-3 lg:pt-6"
      style={{ background: CODETHON_V2_SCRIMS.missionTrack }}
    >
      {/* Desktop Horizontal Track Line (ONE clean stage rail connecting all 3 markers) */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-2 right-2 top-[9px] hidden h-px bg-[#7DD3FC]/40 lg:block"
        />
        {/* Mobile Vertical Track Spine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-[9px] top-[9px] w-px bg-[#7DD3FC]/40 lg:hidden"
        />

        <ol className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          {rounds.slice(0, 3).map((r, idx) => {
            const isFinal = idx === 2
            const summaryText = V2_ROUND_SUMMARIES[r.number] ?? r.summary
            const bullets = r.points.slice(0, 2)

            return (
              <motion.li
                key={r.number}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getCodethonEntrance(liteMode, idx + 1)}
                className="relative pl-8 lg:pl-0"
              >
                {/* Stage Marker attached directly above card (desktop) or left spine (phone) */}
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-[1px] flex h-[19px] w-[19px] items-center justify-center rounded-full border bg-[#050505] lg:static lg:shrink-0 ${
                      isFinal ? "border-[#E8B35A]" : "border-[#7DD3FC]"
                    }`}
                  >
                    <span
                      className={`h-[7px] w-[7px] rounded-full ${
                        isFinal ? "bg-[#E8B35A]" : "bg-[#7DD3FC]"
                      }`}
                    />
                  </span>

                  <span className="font-mono-hud ct-v2-eyebrow ct-figure">
                    Round {r.number}
                  </span>
                </div>

                {/* Round Card attached directly beneath marker */}
                <div className="mt-2 lg:mt-3 lg:border-l lg:border-[#F3EFE6]/15 lg:pl-4">
                  <h3 className="ct-v2-shadow text-[18px] font-semibold leading-snug text-[#F3EFE6] lg:text-[19px]">
                    {r.phase}
                  </h3>
                  <p className="ct-v2-body mt-1.5">{summaryText}</p>
                  <ul className="mt-2.5 space-y-1.5">
                    {bullets.map((pt) => (
                      <li key={pt} className="ct-v2-list-item flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7DD3FC]"
                          aria-hidden="true"
                        />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

export default memo(CodethonRoundsVisual)

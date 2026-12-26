import { memo } from "react"
import { motion } from "framer-motion"
import { BatteryCharging, Lock, Power, ShieldCheck } from "lucide-react"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import type { PortalJudgingRow, PortalPenaltyRow, PortalSafetyRuleItem } from "@/config/portals"

function SafetyIcon({ kind }: { kind: PortalSafetyRuleItem["icon"] }) {
  if (kind === "lock") return <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stellar" aria-hidden="true" />
  if (kind === "power") return <Power className="portal-ember-text mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
  if (kind === "battery") return <BatteryCharging className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stellar" aria-hidden="true" />
  return <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stellar" aria-hidden="true" />
}

function JudgingVisuals({
  judging,
  totalPoints,
  judgingSummary,
  safetyRuleItems,
  penalties,
  liteMode,
}: {
  judging: PortalJudgingRow[]
  totalPoints: number
  judgingSummary: string
  safetyRuleItems: PortalSafetyRuleItem[]
  penalties: PortalPenaltyRow[]
  liteMode: boolean
}) {
  return (
    <div className="mt-4 grid w-full max-w-[1020px] grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-6">
        <div className="flex items-baseline justify-between gap-4">
          <p className="portal-row portal-legible text-starlight/85">{judgingSummary}</p>
          <span className="portal-figure shrink-0 text-[22px] font-semibold leading-none text-stellar">
            {totalPoints}
            <span className="ml-1 font-mono-hud text-[11px] font-normal text-starlight/70">PTS</span>
          </span>
        </div>

        <div className="portal-hairline mt-3 divide-y divide-starlight/15 border-y">
          {judging.map((j, idx) => {
            const pct = Math.min(1, j.points / Math.max(1, totalPoints))
            return (
              <div key={j.category} className="py-2.5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="portal-legible text-[15px] font-semibold text-white">
                    {j.category}
                  </span>
                  <span className="portal-figure text-[17px] font-semibold text-stellar">
                    {String(j.points).padStart(2, "0")}
                    <span className="ml-1 font-mono-hud text-[11px] font-normal text-starlight/70">
                      / {totalPoints}
                    </span>
                  </span>
                </div>

                <div className="mt-1.5 h-[2.5px] w-full overflow-hidden bg-starlight/15">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: pct }}
                    transition={{
                      duration: scaledSec(0.32, liteMode),
                      delay: scaledSec(0.05 * idx, liteMode),
                      ease: MOTION_EASE.in,
                    }}
                    className="h-full origin-left"
                    style={{
                      background:
                        idx === 0
                          ? "linear-gradient(90deg, #E8B35A 0%, #EA6A2B 100%)"
                          : "#E8B35A",
                    }}
                  />
                </div>

                <p className="portal-row portal-legible mt-1.5 text-starlight/80">{j.criteria}</p>
              </div>
            )
          })}
        </div>
      </div>

      <div className="lg:col-span-6">
        <span className="font-mono-hud portal-label portal-ember-text block">
          Pit &amp; Arena Safety · 3 Penalty Pts = DQ
        </span>

        <ul className="portal-hairline portal-row portal-legible mt-2.5 space-y-2 border-t pt-3 text-starlight/90">
          {safetyRuleItems.map((item) => (
            <li key={item.text} className="flex items-start gap-2.5">
              <SafetyIcon kind={item.icon} />
              <span>{item.text}</span>
            </li>
          ))}
        </ul>

        <div className="portal-hairline mt-3.5 divide-y divide-starlight/15 border-y">
          {penalties.map((p) => (
            <div
              key={p.violation}
              className="portal-row flex items-baseline justify-between gap-3 py-1.5"
            >
              <span className="portal-legible text-starlight/85">{p.violation}</span>
              <span className="portal-figure portal-ember-text shrink-0 font-semibold">
                {p.points}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default memo(JudgingVisuals)

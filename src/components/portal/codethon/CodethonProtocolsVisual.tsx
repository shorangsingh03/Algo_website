import { memo, useState } from "react"
import { motion } from "framer-motion"
import { Laptop, Lock, ShieldCheck, Wifi } from "lucide-react"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import {
  CODEATHON_TEXT_V2,
  getCodethonEntrance,
} from "@/components/portal/codethon/codethonFlags"
import { CODETHON_V2_SCRIMS } from "@/components/portal/codethon/codethonScrims"

interface PrizeRow {
  place: string
  amount: string
  numeric: number
  share: number
}

interface ProtocolItem {
  icon: string
  text: string
}

function ProtocolIcon({ kind, textV2 }: { kind: string; textV2: boolean }) {
  const cls = textV2
    ? "mt-1 h-4 w-4 shrink-0 text-[#7DD3FC]"
    : "mt-0.5 h-3.5 w-3.5 shrink-0"

  if (kind === "laptop") {
    return <Laptop className={textV2 ? cls : `${cls} text-[#38BDF8]`} aria-hidden="true" />
  }
  if (kind === "wifi") {
    return <Wifi className={textV2 ? cls : `${cls} text-[#4FD1C5]`} aria-hidden="true" />
  }
  if (kind === "id") {
    return <Lock className={textV2 ? cls : `${cls} text-[#E8B35A]`} aria-hidden="true" />
  }
  return <ShieldCheck className={textV2 ? cls : `${cls} text-[#38BDF8]`} aria-hidden="true" />
}

// Concise overlay phrasing avoiding repetition of ₹400 / 8-hour figures while keeping source untouched
const V2_WAITLIST_OVERLAY = [
  "Unshortlisted teams may be placed on an official priority waitlist.",
  "If a shortlisted squad misses the confirmation deadline, its slot passes to the waitlist.",
  "Offered waitlisted squads must confirm within the emailed window or forfeit.",
]

const V2_CONDUCT_OVERLAY: Record<string, string> = {
  id: "Valid undergraduate college ID is mandatory at in-person check-in.",
  laptop: "Bring your own laptops, chargers, extensions, and IoT hardware kits.",
  wifi: "Basic campus Wi-Fi and refreshments are provided during the sprint.",
  shield: "Professional conduct required; jury and organizing committee decisions are final.",
}

function CodethonProtocolsVisual({
  prizeBreakdown,
  waitlistRules,
  campusProtocols,
  livePrize,
  liteMode,
  textV2 = CODEATHON_TEXT_V2,
}: {
  prizeBreakdown: PrizeRow[]
  waitlistRules: string[]
  campusProtocols: ProtocolItem[]
  livePrize: string
  liteMode: boolean
  textV2?: boolean
}) {
  const [waitlistOpen, setWaitlistOpen] = useState(false)

  if (!textV2) {
    return (
      <div className="mt-4 flex w-full flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="w-full lg:max-w-[400px]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono-hud ct-label text-[#E8B35A]">Prize Distribution</span>
            <span className="ct-figure text-[22px] font-semibold leading-none text-white">
              {livePrize}
            </span>
          </div>

          <div className="ct-hairline mt-2.5 divide-y divide-starlight/20 border-y">
            {prizeBreakdown.map((p, idx) => (
              <div key={p.place} className="py-2">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="ct-legible text-[14px] font-semibold text-white">{p.place}</span>
                  <span
                    className={`ct-figure text-[16px] font-semibold ${
                      idx === 0 ? "text-[#E8B35A]" : "text-[#38BDF8]"
                    }`}
                  >
                    {p.amount}
                  </span>
                </div>
                <div className="mt-1.5 h-[2.5px] w-full overflow-hidden bg-starlight/20">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: p.share }}
                    transition={{
                      duration: scaledSec(0.34, liteMode),
                      delay: scaledSec(0.05 * idx, liteMode),
                      ease: MOTION_EASE.in,
                    }}
                    className="h-full origin-left"
                    style={{
                      background:
                        idx === 0
                          ? "linear-gradient(90deg, #E8B35A 0%, #38BDF8 100%)"
                          : "#38BDF8",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3.5">
            <span className="font-mono-hud ct-label block text-[#4FD1C5]">Waitlist Policy</span>
            <ul className="ct-row ct-legible mt-1.5 space-y-1 text-starlight/90">
              {waitlistRules.map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#4FD1C5]" aria-hidden="true" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="w-full lg:max-w-[390px]">
          <span className="font-mono-hud ct-label block text-[#38BDF8]">
            Check-In, Hardware &amp; Conduct
          </span>

          <ul className="ct-hairline ct-row ct-legible mt-2.5 divide-y divide-starlight/20 border-y text-starlight/95">
            {campusProtocols.map((item) => (
              <li key={item.text} className="flex items-start gap-3 py-2.5">
                <ProtocolIcon kind={item.icon} textV2={false} />
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  const waitlistLines = waitlistRules
    .slice(0, 3)
    .map((orig, idx) => V2_WAITLIST_OVERLAY[idx] ?? orig)

  return (
    <div className="mt-4 grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
      {/* Left: Prize Distribution (large figures, NO repeated total) + Waitlist one-line disclosure */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={getCodethonEntrance(liteMode, 1)}
        className="px-2 py-2 lg:col-span-6 lg:px-5 lg:py-4"
        style={{ background: CODETHON_V2_SCRIMS.protocolsPrizes }}
      >
        <span className="font-mono-hud ct-v2-meta-label block text-[#F3EFE6]">
          Prize Distribution
        </span>

        <div className="mt-3 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15">
          {prizeBreakdown.map((p, idx) => {
            const rankLabel = idx === 0 ? "1st" : idx === 1 ? "2nd" : "3rd"
            const rankSub = p.place.includes("·") ? p.place.split("·")[1].trim() : p.place
            return (
              <div key={p.place} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-hud ct-v2-eyebrow">{rankLabel}</span>
                    <span className="ct-v2-list-item font-medium text-[#F3EFE6]">{rankSub}</span>
                  </div>
                  <span className="ct-v2-prize-figure font-semibold">{p.amount}</span>
                </div>

                <div className="mt-2 h-[3px] w-full overflow-hidden bg-[#F3EFE6]/15">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: p.share }}
                    transition={getCodethonEntrance(liteMode, idx + 1)}
                    className="h-full origin-left"
                    style={{
                      background:
                        idx === 0
                          ? "linear-gradient(90deg, #E8B35A 0%, #7DD3FC 100%)"
                          : "#7DD3FC",
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* One-line Waitlist Policy disclosure expanding in place */}
        <div className="mt-3 border-b border-[#F3EFE6]/15 pb-2">
          <button
            type="button"
            aria-expanded={waitlistOpen}
            aria-controls="codethon-waitlist-disclosure"
            onClick={() => setWaitlistOpen((prev) => !prev)}
            className="font-mono-hud ct-v2-meta-label flex min-h-[44px] w-full items-center justify-between gap-4 text-left text-[#F3EFE6] transition hover:text-[#7DD3FC]"
          >
            <span>Waitlist policy {waitlistOpen ? "−" : "+"}</span>
            <span className="text-[#7DD3FC]">{waitlistOpen ? "Hide" : "Read"}</span>
          </button>

          {waitlistOpen && (
            <ul
              id="codethon-waitlist-disclosure"
              className="mt-1 space-y-1.5 pb-2"
            >
              {waitlistLines.map((rule) => (
                <li key={rule} className="ct-v2-caption flex items-start gap-2.5 text-[#F3EFE6]/90">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7DD3FC]"
                    aria-hidden="true"
                  />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </motion.div>

      {/* Right: Check-In, Hardware & Conduct on feathered black scrim over busy Equinix cables */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={getCodethonEntrance(liteMode, 2)}
        className="px-3 py-3 lg:col-span-6 lg:px-6 lg:py-4"
        style={{ background: CODETHON_V2_SCRIMS.protocolsConduct }}
      >
        <span className="font-mono-hud ct-v2-meta-label block text-[#F3EFE6]">
          Check-In, Hardware &amp; Conduct
        </span>

        <ul className="mt-3 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15">
          {campusProtocols.map((item) => {
            const text = V2_CONDUCT_OVERLAY[item.icon] ?? item.text
            return (
              <li key={item.text} className="ct-v2-list-item flex items-start gap-3 py-3">
                <ProtocolIcon kind={item.icon} textV2 />
                <span>{text}</span>
              </li>
            )
          })}
        </ul>
      </motion.div>
    </div>
  )
}

export default memo(CodethonProtocolsVisual)

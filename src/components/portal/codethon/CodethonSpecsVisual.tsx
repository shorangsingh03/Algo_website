import { memo } from "react"
import { motion } from "framer-motion"
import { Check, X } from "lucide-react"
import {
  CODEATHON_TEXT_V2,
  getCodethonEntrance,
} from "@/components/portal/codethon/codethonFlags"
import { CODETHON_V2_SCRIMS } from "@/components/portal/codethon/codethonScrims"

interface KeySpec {
  id: string
  figure: string
  label: string
  note: string
}

const COMPACT_SPEC_CAPTIONS: Record<string, string> = {
  team: "UG squads, cross-college open",
  sprint: "On-campus build + mentor loops",
  r1: "Free online PPT shortlisting",
  r2: "Per shortlisted squad",
}

const COMPACT_PERMITTED_OVERLAY = [
  "Any language, framework, cloud API, or hardware stack",
  "GenAI & LLM assistants as build accelerators",
  "Cross-college undergraduate squads",
]

const COMPACT_NOT_ACCEPTED_OVERLAY = [
  "Static prompt-only chatbots without backend logic",
  "Rule-only scripts lacking adaptive intelligence",
  "Standalone ML notebooks outside a working app",
]

function CodethonSpecsVisual({
  keySpecs,
  permitted,
  notAccepted,
  liteMode = false,
  textV2 = CODEATHON_TEXT_V2,
}: {
  keySpecs: KeySpec[]
  permitted: string[]
  notAccepted: string[]
  liteMode?: boolean
  textV2?: boolean
}) {
  if (!textV2) {
    return (
      <div className="mt-4 w-full space-y-4">
        <dl className="ct-hairline grid grid-cols-2 gap-x-5 gap-y-3 border-y py-3">
          {keySpecs.map((item, idx) => (
            <div key={item.id} className="min-w-0">
              <dt className="font-mono-hud ct-label text-starlight/75">{item.label}</dt>
              <dd
                className={`ct-stat-big ct-legible mt-0.5 font-semibold ${
                  idx === 3 ? "text-[#E8B35A]" : "text-white"
                }`}
              >
                {item.figure}
              </dd>
              <dd className="mt-0.5 text-[11.5px] leading-snug text-starlight/80">{item.note}</dd>
            </div>
          ))}
        </dl>

        <div className="space-y-3.5">
          <div className="border-l-2 border-[#4FD1C5] pl-3.5">
            <div className="flex items-center gap-2 text-[#4FD1C5]">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono-hud ct-label">Permitted Stack &amp; Tools</span>
            </div>
            <ul className="ct-row ct-legible mt-1.5 space-y-1.5 text-starlight/95">
              {permitted.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4FD1C5]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-l-2 border-[#E8B35A] pl-3.5">
            <div className="flex items-center gap-2 text-[#E8B35A]">
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono-hud ct-label">Not Accepted as Complete</span>
            </div>
            <ul className="ct-row ct-legible mt-1.5 space-y-1.5 text-starlight/95">
              {notAccepted.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E8B35A]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    )
  }

  const permittedLines = permitted
    .slice(0, 3)
    .map((orig, i) => COMPACT_PERMITTED_OVERLAY[i] ?? orig)
  const notAcceptedLines = notAccepted
    .slice(0, 3)
    .map((orig, i) => COMPACT_NOT_ACCEPTED_OVERLAY[i] ?? orig)

  return (
    <div
      className="mx-auto mt-4 w-full max-w-[1000px] px-2 py-2 lg:px-6"
      style={{ background: CODETHON_V2_SCRIMS.engineeringBeamGuard }}
    >
      {/* Middle Numeral Strip: 4 large tabular figures + one 14px caption each */}
      <motion.dl
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={getCodethonEntrance(liteMode, 1)}
        className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-[#F3EFE6]/15 py-4 sm:grid-cols-4"
      >
        {keySpecs.map((item) => {
          const isMoney = item.figure.includes("₹")
          const caption = COMPACT_SPEC_CAPTIONS[item.id] ?? item.note
          return (
            <div key={item.id} className="min-w-0 text-center">
              <dt className="font-mono-hud ct-v2-meta-label">{item.label}</dt>
              <dd
                className={`ct-v2-figure mt-1.5 font-semibold ${
                  isMoney ? "text-[#E8B35A]" : "text-[#F3EFE6]"
                }`}
              >
                {item.figure}
              </dd>
              <dd className="ct-v2-caption mt-1.5">{caption}</dd>
            </div>
          )
        })}
      </motion.dl>

      {/* Two Short Columns Below: Permitted & Not Accepted (3 concise items each) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={getCodethonEntrance(liteMode, 2)}
        className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-10"
      >
        <div>
          <span className="font-mono-hud ct-v2-meta-label block text-[#F3EFE6]">
            Permitted
          </span>
          <ul className="mt-3 space-y-2.5">
            {permittedLines.map((line) => (
              <li key={line} className="ct-v2-list-item flex items-start gap-2.5">
                <Check
                  className="mt-1 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-[#F3EFE6]/15 pt-5 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
          <span className="font-mono-hud ct-v2-meta-label block text-[#F3EFE6]">
            Not Accepted
          </span>
          <ul className="mt-3 space-y-2.5">
            {notAcceptedLines.map((line) => (
              <li key={line} className="ct-v2-list-item flex items-start gap-2.5">
                <X
                  className="mt-1 h-4 w-4 shrink-0 text-amber-400"
                  aria-hidden="true"
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  )
}

export default memo(CodethonSpecsVisual)

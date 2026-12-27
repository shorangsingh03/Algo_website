import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { motion } from "framer-motion"
import { Cpu, Layers } from "lucide-react"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import type { CodethonDomain } from "@/content/events/codethon"
import {
  CODEATHON_TEXT_V2,
  getCodethonEntrance,
} from "@/components/portal/codethon/codethonFlags"
import { CODETHON_V2_SCRIMS } from "@/components/portal/codethon/codethonScrims"

function CodethonDomainsVisual({
  domains,
  liteMode,
  textV2 = CODEATHON_TEXT_V2,
  externalNavSignal,
}: {
  domains: CodethonDomain[]
  liteMode: boolean
  textV2?: boolean
  externalNavSignal?: { dir: 1 | -1; seq: number } | null
}) {
  const [selectedId, setSelectedId] = useState(domains[0]?.id ?? "ai-genai")
  const desktopTabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const mobileChipRefs = useRef<Array<HTMLButtonElement | null>>([])
  const lastSeqRef = useRef(0)

  const selectedIndex = Math.max(
    0,
    domains.findIndex((d) => d.id === selectedId),
  )
  const selected = domains[selectedIndex] ?? domains[0]

  useEffect(() => {
    if (!externalNavSignal || externalNavSignal.seq === lastSeqRef.current) return
    lastSeqRef.current = externalNavSignal.seq
    const nextIdx = (selectedIndex + externalNavSignal.dir + domains.length) % domains.length
    const nextDomain = domains[nextIdx]
    if (nextDomain) setSelectedId(nextDomain.id)
  }, [externalNavSignal, selectedIndex, domains])

  const handleTabKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, idx: number, mode: "desktop" | "mobile") => {
      let nextIdx: number | null = null
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        nextIdx = (idx + 1) % domains.length
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        nextIdx = (idx - 1 + domains.length) % domains.length
      } else if (e.key === "Home") {
        nextIdx = 0
      } else if (e.key === "End") {
        nextIdx = domains.length - 1
      }
      if (nextIdx === null) return
      e.preventDefault()
      e.stopPropagation()
      const nextDomain = domains[nextIdx]
      if (nextDomain) {
        setSelectedId(nextDomain.id)
        const refArr = mode === "desktop" ? desktopTabRefs : mobileChipRefs
        refArr.current[nextIdx]?.focus()
      }
    },
    [domains],
  )

  if (!textV2) {
    return (
      <div className="mt-4 w-full space-y-4">
        <div
          role="tablist"
          aria-label="Code-A-Thon problem statement domains"
          className="ct-hairline grid grid-cols-1 border-t sm:grid-cols-2"
        >
          {domains.map((d, idx) => {
            const isActive = d.id === selected.id
            return (
              <motion.button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedId(d.id)}
                onMouseEnter={() => setSelectedId(d.id)}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: scaledSec(0.2, liteMode),
                  delay: scaledSec(0.025 * idx, liteMode),
                  ease: MOTION_EASE.in,
                }}
                className={`ct-hairline group relative flex min-h-[54px] flex-col justify-center border-b px-3.5 py-2 text-left transition-colors sm:odd:border-r ${
                  isActive ? "bg-[#050505]/80" : "hover:bg-[#050505]/50"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-[2.5px] transition-opacity ${
                    isActive ? "bg-[#38BDF8] opacity-100" : "bg-[#E8B35A] opacity-0 group-hover:opacity-60"
                  }`}
                />
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono-hud ct-label ct-figure ${
                      isActive ? "text-[#38BDF8]" : "text-[#E8B35A]"
                    }`}
                  >
                    {d.number} · {d.shortTitle}
                  </span>
                  <Cpu
                    className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-[#38BDF8]" : "text-starlight/40"}`}
                    aria-hidden="true"
                  />
                </div>
                <span
                  className={`ct-legible mt-0.5 text-[13.5px] font-semibold ${
                    isActive ? "text-white" : "text-starlight/85"
                  }`}
                >
                  {d.title}
                </span>
              </motion.button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          aria-label={selected.title}
          className="border-l-2 border-[#38BDF8] bg-[#050505]/70 py-3 pl-4 pr-3"
        >
          <div className="flex items-center gap-2 text-[#38BDF8]">
            <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="font-mono-hud ct-label">Track {selected.number} Briefing</span>
          </div>
          <p className="ct-row ct-legible mt-1.5 text-white">{selected.overview}</p>
          <p className="ct-row ct-legible mt-1.5 text-starlight/85">
            <strong className="font-semibold text-[#E8B35A]">Challenge:</strong> {selected.challenge}
          </p>

          <div className="ct-hairline mt-3 border-t pt-2.5">
            <span className="font-mono-hud ct-label block text-[#4FD1C5]">Expected Outcomes</span>
            <ul className="ct-row ct-legible mt-1.5 space-y-1 text-starlight/90">
              {selected.outcomes.map((out) => (
                <li key={out} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" aria-hidden="true" />
                  <span>{out}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    )
  }

  const outcomesCapped = selected.outcomes.slice(0, 3)

  return (
    <div className="mt-4 grid w-full grid-cols-1 items-start gap-5 lg:mt-5 lg:grid-cols-12 lg:gap-12">
      {/* Phone / Tablet (< lg): Horizontal Scrollable Chips (min-h-[44px] tap targets) */}
      <div
        role="tablist"
        aria-label="Code-A-Thon problem statement domains"
        aria-orientation="horizontal"
        className="ct-v2-chip-strip flex flex-nowrap gap-2 overflow-x-auto pb-1 lg:hidden"
      >
        {domains.map((d, idx) => {
          const isActive = d.id === selected.id
          return (
            <button
              key={d.id}
              ref={(el) => {
                mobileChipRefs.current[idx] = el
              }}
              id={`codethon-domain-chip-${d.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`codethon-domain-panel-${d.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setSelectedId(d.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx, "mobile")}
              className={`font-mono-hud inline-flex min-h-[44px] shrink-0 items-center gap-2 border px-3.5 text-[12px] uppercase tracking-[0.14em] transition-colors ${
                isActive
                  ? "border-[#7DD3FC] bg-[#050505]/80 font-semibold text-[#F3EFE6]"
                  : "border-[#F3EFE6]/20 bg-[#050505]/50 text-[#F3EFE6]/70 hover:border-[#F3EFE6]/50 hover:text-[#F3EFE6]"
              }`}
            >
              <span className={isActive ? "text-[#7DD3FC]" : "text-[#F3EFE6]/50"}>{d.number}</span>
              <span>{d.shortTitle}</span>
            </button>
          )
        })}
      </div>

      {/* Desktop (>= lg): Left Rail Vertical List (22-26px each, ice-cyan active line) */}
      <div
        role="tablist"
        aria-label="Code-A-Thon problem statement domains"
        aria-orientation="vertical"
        className="hidden divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15 lg:col-span-6 lg:block"
      >
        {domains.map((d, idx) => {
          const isActive = d.id === selected.id
          return (
            <motion.button
              key={d.id}
              ref={(el) => {
                desktopTabRefs.current[idx] = el
              }}
              id={`codethon-domain-tab-${d.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`codethon-domain-panel-${d.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setSelectedId(d.id)}
              onMouseEnter={() => setSelectedId(d.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx, "desktop")}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getCodethonEntrance(liteMode, idx * 0.5)}
              className="group relative flex min-h-[46px] w-full items-baseline gap-3.5 py-2.5 pl-4 pr-3 text-left transition-colors"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-y-2 left-0 w-[3px] transition-opacity duration-200 ${
                  isActive
                    ? "bg-[#7DD3FC] opacity-100"
                    : "bg-[#7DD3FC] opacity-0 group-hover:opacity-40"
                }`}
              />

              <span
                className={`font-mono-hud ct-figure shrink-0 text-[12px] tracking-[0.16em] transition-colors ${
                  isActive ? "text-[#7DD3FC]" : "text-[#F3EFE6]/50 group-hover:text-[#F3EFE6]/80"
                }`}
              >
                {d.number}
              </span>

              <span
                className={`ct-v2-domain-item font-semibold transition-colors ${
                  isActive
                    ? "text-[#F3EFE6]"
                    : "text-[#F3EFE6]/60 group-hover:text-[#F3EFE6]/90"
                }`}
              >
                {d.title}
              </span>
            </motion.button>
          )
        })}
      </div>

      {/* Active Briefing Panel (Right on desktop, below chips on phone) */}
      <motion.div
        key={selected.id}
        id={`codethon-domain-panel-${selected.id}`}
        role="tabpanel"
        aria-label={selected.title}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={getCodethonEntrance(liteMode, 1)}
        className="relative px-2 py-2 lg:col-span-6 lg:px-6 lg:py-4"
        style={{ background: CODETHON_V2_SCRIMS.domainsBriefing }}
      >
        <span className="font-mono-hud ct-v2-eyebrow block">
          Track {selected.number} · Active Briefing
        </span>

        <h3 className="ct-v2-shadow mt-2 text-[20px] font-semibold leading-tight text-[#F3EFE6] lg:text-[24px]">
          {selected.title}
        </h3>

        <p className="ct-v2-body mt-2.5">{selected.overview}</p>

        <p className="ct-v2-body mt-2.5">
          <span className="font-semibold text-[#E8B35A]">Challenge:</span>{" "}
          {selected.challenge}
        </p>

        <div className="mt-3.5 border-t border-[#F3EFE6]/15 pt-3">
          <span className="font-mono-hud ct-v2-meta-label block">Expected Outcomes</span>
          <ul className="mt-2 space-y-2">
            {outcomesCapped.map((out) => (
              <li key={out} className="ct-v2-list-item flex items-start gap-3">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7DD3FC]"
                  aria-hidden="true"
                />
                <span>{out}</span>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  )
}

export default memo(CodethonDomainsVisual)

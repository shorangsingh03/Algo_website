import { memo, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import type { PortalArenaZone } from "@/config/portals"

function ArenaDiagram({
  zones,
  venue,
  liteMode,
}: {
  zones: PortalArenaZone[]
  venue: string
  liteMode: boolean
}) {
  const [litIdx, setLitIdx] = useState(0)

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    if (reduced || liteMode) {
      setLitIdx(zones.length - 1)
      return
    }
    setLitIdx(0)
    const timers: number[] = []
    for (let i = 1; i < zones.length; i++) {
      timers.push(window.setTimeout(() => setLitIdx(i), i * 120))
    }
    return () => {
      for (const t of timers) window.clearTimeout(t)
    }
  }, [zones.length, liteMode])

  const drawDur = scaledSec(0.35, liteMode)

  return (
    <div className="grid w-full max-w-[980px] grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-6">
        <svg
          viewBox="0 0 600 280"
          role="img"
          aria-label={`Top-down schematic of ${venue}: Sealed Combat Cage, Judges' Table, Staging Queue Lane, and Pit Repair Area`}
          className="h-auto w-full max-w-[460px]"
        >
          <motion.rect
            x="12"
            y="14"
            width="576"
            height="252"
            fill="rgba(5,5,5,0.44)"
            stroke="rgba(243,239,230,0.22)"
            strokeWidth="1"
            strokeDasharray="1660"
            initial={{ strokeDashoffset: 1660 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: drawDur, ease: MOTION_EASE.in }}
          />
          <motion.rect
            x="36"
            y="40"
            width="230"
            height="160"
            fill={litIdx >= 0 ? "rgba(232,179,90,0.08)" : "rgba(5,5,5,0.2)"}
            stroke={litIdx >= 0 ? "#E8B35A" : "rgba(243,239,230,0.3)"}
            strokeWidth="1.8"
            strokeDasharray="780"
            initial={{ strokeDashoffset: 780 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: drawDur, delay: 0.03, ease: MOTION_EASE.in }}
          />
          <rect
            x="50"
            y="54"
            width="202"
            height="132"
            fill="none"
            stroke="rgba(234,106,43,0.5)"
            strokeWidth="1"
            strokeDasharray="5 5"
          />
          <circle cx="151" cy="120" r="28" fill="none" stroke="rgba(232,179,90,0.45)" strokeWidth="1" />
          <text x="151" y="84" textAnchor="middle" fill="#F3EFE6" fontSize="11" fontFamily="monospace" letterSpacing="1.6">
            COMBAT CAGE
          </text>
          <text x="151" y="176" textAnchor="middle" fill="#E8B35A" fontSize="10" fontFamily="monospace" letterSpacing="1.2">
            Z-01 · SEALED
          </text>

          <motion.rect
            x="72"
            y="214"
            width="158"
            height="34"
            fill={litIdx >= 1 ? "rgba(232,179,90,0.12)" : "rgba(5,5,5,0.2)"}
            stroke={litIdx >= 1 ? "#E8B35A" : "rgba(243,239,230,0.25)"}
            strokeWidth="1.3"
            strokeDasharray="390"
            initial={{ strokeDashoffset: 390 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: drawDur, delay: 0.08, ease: MOTION_EASE.in }}
          />
          <text x="151" y="235" textAnchor="middle" fill={litIdx >= 1 ? "#F3EFE6" : "rgba(243,239,230,0.5)"} fontSize="10" fontFamily="monospace" letterSpacing="1.3">
            Z-02 · JUDGES
          </text>

          <motion.path
            d="M 266 96 L 378 96 L 378 144 L 266 144"
            fill={litIdx >= 2 ? "rgba(234,106,43,0.10)" : "none"}
            stroke={litIdx >= 2 ? "#EA6A2B" : "rgba(243,239,230,0.25)"}
            strokeWidth="1.3"
            strokeDasharray="320"
            initial={{ strokeDashoffset: 320 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: drawDur, delay: 0.12, ease: MOTION_EASE.in }}
          />
          <text x="322" y="86" textAnchor="middle" fill={litIdx >= 2 ? "#F3EFE6" : "rgba(243,239,230,0.5)"} fontSize="10" fontFamily="monospace" letterSpacing="1.2">
            Z-03 · QUEUE
          </text>

          <motion.rect
            x="378"
            y="40"
            width="184"
            height="208"
            fill={litIdx >= 3 ? "rgba(232,179,90,0.08)" : "rgba(5,5,5,0.2)"}
            stroke={litIdx >= 3 ? "#E8B35A" : "rgba(243,239,230,0.25)"}
            strokeWidth="1.3"
            strokeDasharray="784"
            initial={{ strokeDashoffset: 784 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: drawDur, delay: 0.15, ease: MOTION_EASE.in }}
          />
          <text x="470" y="72" textAnchor="middle" fill={litIdx >= 3 ? "#F3EFE6" : "rgba(243,239,230,0.5)"} fontSize="11" fontFamily="monospace" letterSpacing="1.5">
            PIT REPAIR BAY
          </text>
          <text x="470" y="230" textAnchor="middle" fill={litIdx >= 3 ? "#E8B35A" : "rgba(243,239,230,0.45)"} fontSize="10" fontFamily="monospace" letterSpacing="1.2">
            Z-04 · LIPO SAFE
          </text>

          <text x="24" y="30" fill="rgba(243,239,230,0.55)" fontSize="10" fontFamily="monospace" letterSpacing="1.8">
            {venue.toUpperCase()} · SCHEMATIC
          </text>
        </svg>
      </div>

      <ul className="portal-hairline divide-y divide-starlight/15 border-y lg:col-span-6">
        {zones.map((z, idx) => {
          const active = idx <= litIdx
          return (
            <li
              key={z.id}
              onMouseEnter={() => setLitIdx(idx)}
              className={`py-2 transition-opacity duration-250 ${
                active ? "opacity-100" : "opacity-45"
              }`}
            >
              <div className="flex items-baseline gap-2.5">
                <span
                  className={`font-mono-hud portal-label portal-figure ${
                    idx === litIdx ? "portal-ember-text" : "text-stellar"
                  }`}
                >
                  {z.code}
                </span>
                <span className="portal-row portal-legible font-semibold text-white">
                  {z.label}
                </span>
              </div>
              <p className="portal-row portal-legible mt-0.5 pl-[3.1rem] text-starlight/80">
                {z.detail}
              </p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default memo(ArenaDiagram)

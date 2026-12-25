import { FACTION_META, type FestivalEvent } from "@/content/algorhythm"
import { OFFICIAL_EVENTS } from "@/content/events2027"
import { spaceAudio } from "@/lib/audio"

interface ConstellationMapProps {
  activeIdx: number
  onFocusIdx: (idx: number) => void
  onOpenDossier: (ev: FestivalEvent) => void
}

export default function ConstellationMap({
  activeIdx,
  onFocusIdx,
  onOpenDossier,
}: ConstellationMapProps) {
  const points = OFFICIAL_EVENTS.map((ev) => `${ev.starX},${ev.starY}`).join(" ")

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden border border-starlight/15 bg-[#050505]/85">
      {/* Subtle orbital grid & 5-star constellation polyline */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(243,239,230,0.06)" strokeWidth="0.18" />
        <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(243,239,230,0.06)" strokeWidth="0.18" />
        <ellipse
          cx="50"
          cy="50"
          rx="40"
          ry="34"
          fill="none"
          stroke="rgba(243,239,230,0.08)"
          strokeWidth="0.18"
          strokeDasharray="1 1.6"
        />
        <polyline
          fill="none"
          stroke="rgba(232,179,90,0.38)"
          strokeWidth="0.32"
          points={points}
        />
      </svg>

      {OFFICIAL_EVENTS.map((ev, idx) => {
        const isLit = idx === activeIdx
        const fac = FACTION_META[ev.faction]
        const num = String(idx + 1).padStart(2, "0")

        return (
          <button
            key={ev.id}
            type="button"
            onMouseEnter={() => {
              if (idx !== activeIdx) {
                spaceAudio.onUi("tick")
                onFocusIdx(idx)
              }
            }}
            onFocus={() => onFocusIdx(idx)}
            onClick={() => {
              spaceAudio.onUi("tick")
              if (isLit) onOpenDossier(ev as unknown as FestivalEvent)
              else onFocusIdx(idx)
            }}
            style={{ left: `${ev.starX}%`, top: `${ev.starY}%` }}
            aria-label={`${ev.name} — ${fac.name}. Click to ${isLit ? "open dossier" : "focus"}`}
            className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center focus:outline-none"
          >
            {/* Luminous star node */}
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 ${
                isLit
                  ? "scale-125 border-[#E8B35A] bg-[#E8B35A]/15 shadow-[0_0_26px_rgba(232,179,90,0.55)]"
                  : "border-starlight/30 bg-[#050505]/90 hover:border-starlight/75"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full transition-transform duration-300 group-hover:scale-125"
                style={{ backgroundColor: isLit ? "#FFF8EA" : fac.hex }}
              />
            </span>

            {/* Crisp label */}
            <span
              className={`mt-2 whitespace-nowrap rounded-sm px-2 py-0.5 text-center transition-colors ${
                isLit ? "bg-[#050505]/90 text-white" : "bg-[#050505]/75 text-starlight/75 group-hover:text-white"
              }`}
            >
              <span className="font-tabular mr-1.5 text-[10px] text-stellar">{num}</span>
              <span className="font-cinema text-xs font-medium tracking-[0.02em] sm:text-sm">
                {ev.name}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

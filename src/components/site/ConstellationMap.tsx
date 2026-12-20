import { ArrowUpRight } from "lucide-react"
import { EVENTS, FACTION_META, type FestivalEvent } from "@/content/algorhythm"
import { spaceAudio } from "@/lib/audio"

const CONSTELLATION_EDGES: Array<[number, number, string]> = [
  [2, 3, "#E8B35A"],
  [3, 5, "#E8B35A"],
  [5, 6, "#E8B35A"],
  [6, 7, "#E8B35A"],
  [3, 7, "#E8B35A"],
  [1, 4, "#E09A9E"],
]

export default function ConstellationMap({
  activeIdx,
  onFocusIdx,
  onOpenDossier,
}: {
  activeIdx: number
  onFocusIdx: (idx: number) => void
  onOpenDossier: (ev: FestivalEvent) => void
}) {
  return (
    <div>
      <div className="relative aspect-[4/3] w-full overflow-hidden border-y border-starlight/[0.16] bg-[#050505]/70 sm:aspect-[16/10]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(243,239,230,0.08)" strokeWidth="0.2" strokeDasharray="1 1.5" />
          <circle cx="50" cy="50" r="20" fill="none" stroke="rgba(243,239,230,0.06)" strokeWidth="0.2" />
          {CONSTELLATION_EDGES.map(([a, b, color], idx) => {
            const evA = EVENTS[a]
            const evB = EVENTS[b]
            const highlighted = activeIdx === a || activeIdx === b
            return (
              <line
                key={idx}
                x1={evA.starX}
                y1={evA.starY}
                x2={evB.starX}
                y2={evB.starY}
                stroke={color}
                strokeOpacity={highlighted ? 0.9 : 0.24}
                strokeWidth={highlighted ? 0.5 : 0.24}
              />
            )
          })}
        </svg>

        {EVENTS.map((ev, idx) => {
          const isLit = idx === activeIdx
          const f = FACTION_META[ev.faction]
          return (
            <button
              key={ev.id}
              type="button"
              onMouseEnter={() => {
                onFocusIdx(idx)
                spaceAudio.onUi("tick")
              }}
              onFocus={() => onFocusIdx(idx)}
              onClick={() => {
                onFocusIdx(idx)
                onOpenDossier(ev)
                spaceAudio.onUi("tick")
              }}
              style={{ left: `${ev.starX}%`, top: `${ev.starY}%` }}
              aria-label={`Open ${ev.name} mission dossier`}
              className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center focus:outline-none"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full transition-transform duration-300 ${
                  isLit ? "scale-125" : "opacity-70 hover:opacity-100"
                }`}
                style={{
                  border: `1.5px solid ${f.hex}`,
                  boxShadow: isLit ? `0 0 22px 4px ${f.hex}` : "none",
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: isLit ? "#FFFFFF" : f.hex }}
                />
              </span>
              <span
                className={`font-mono-hud pointer-events-none absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap text-[11px] uppercase tracking-[0.12em] transition-opacity ${
                  isLit ? "text-starlight opacity-100" : "hidden text-starlight/75 opacity-85 sm:block"
                }`}
              >
                {ev.name}
              </span>
            </button>
          )
        })}
      </div>

      {/* Compact tap-safe list fallback on narrow phones (< 640px) if stars feel close */}
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 sm:hidden">
        {EVENTS.map((ev, idx) => {
          const isLit = idx === activeIdx
          const f = FACTION_META[ev.faction]
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => {
                onFocusIdx(idx)
                onOpenDossier(ev)
                spaceAudio.onUi("tick")
              }}
              className={`flex min-h-[44px] items-center justify-between gap-2 border-b border-starlight/[0.16] py-2 text-left ${
                isLit ? "text-starlight" : "text-starlight/80"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: f.hex }}
                />
                <span className="truncate text-sm font-medium">{ev.name}</span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-stellar" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

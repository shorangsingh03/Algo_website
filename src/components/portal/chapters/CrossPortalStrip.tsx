import { ArrowUpRight } from "lucide-react"
import type { CrossPortalLink } from "@/content/events/robo-wars"
import { navigateTo } from "@/lib/router"

export default function CrossPortalStrip({
  siblings,
  currentNumber,
  currentTitle,
  onNavigateTick,
}: {
  siblings: CrossPortalLink[]
  currentNumber: string
  currentTitle: string
  onNavigateTick?: () => void
}) {
  return (
    <nav
      aria-label="Other ALGORHYTHM 2027 arenas"
      className="portal-hairline mt-7 border-t pt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono-hud portal-label text-starlight/65">
          Other Arenas · Currently in {currentNumber} {currentTitle}
        </span>

        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {siblings.map((arena) => (
            <li key={arena.slug}>
              <button
                type="button"
                onClick={() => {
                  onNavigateTick?.()
                  navigateTo(arena.path)
                }}
                className="font-mono-hud portal-label group inline-flex min-h-[44px] items-center gap-1.5 text-starlight/80 transition hover:text-stellarlight"
              >
                <span className="portal-figure text-stellar">{arena.number}</span>
                <span>{arena.name}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-starlight/50 transition group-hover:text-stellar" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

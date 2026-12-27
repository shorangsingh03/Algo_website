import { OFFICIAL_EVENTS } from "@/content/events2027"
import { getPortalConfig } from "@/config/portals"
import { CODETHON_CONTENT } from "@/content/events/codethon"

export interface ArenaCrossLink {
  number: string
  slug: string
  name: string
  path: string
  available: boolean
}

function isPortalLive(slug: string): boolean {
  if (slug === "codethon") return true
  return Boolean(getPortalConfig(slug))
}

/**
 * Resolves Code-A-Thon's canonical 2-digit arena number from OFFICIAL_EVENTS
 * (single source of truth in src/content/events2027.ts -> id "5" => "05").
 */
export function getCodethonArenaNumber(): string {
  const match = OFFICIAL_EVENTS.find((ev) => ev.slug === CODETHON_CONTENT.slug)
  if (match) {
    return String(match.id).padStart(2, "0")
  }
  return CODETHON_CONTENT.arenaNumber
}

/**
 * Canonical eyebrow tag line using OFFICIAL_EVENTS arena number without mutating codethon.ts.
 */
export function getCodethonArenaTag(): string {
  const num = getCodethonArenaNumber()
  return CODETHON_CONTENT.code.replace(/ARENA\s+\d+/i, `ARENA ${num}`)
}

/**
 * Returns all sibling arenas from OFFICIAL_EVENTS in canonical order,
 * marking `available: true` ONLY where a live portal route exists.
 */
export function getOtherArenasFromContent(): ArenaCrossLink[] {
  return OFFICIAL_EVENTS.filter((ev) => ev.slug !== CODETHON_CONTENT.slug).map((ev) => ({
    number: String(ev.id).padStart(2, "0"),
    slug: ev.slug,
    name: ev.name,
    path: ev.portalPath,
    available: isPortalLive(ev.slug),
  }))
}

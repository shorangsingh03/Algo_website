import type { SharedArenaContent } from "@/content/events/arenaTypes"
import { LINE_FOLLOWER_CONTENT } from "@/content/events/line-follower"
import { ROBO_SUMO_CONTENT } from "@/content/events/robo-sumo"
import { ROBO_SOCCER_CONTENT } from "@/content/events/robo-soccer"
import { ROBO_RACE_CONTENT } from "@/content/events/robo-race"

export const SHARED_ARENAS: Record<string, SharedArenaContent> = {
  "line-follower": LINE_FOLLOWER_CONTENT,
  "path-blitz": LINE_FOLLOWER_CONTENT,
  "robo-sumo": ROBO_SUMO_CONTENT,
  "steel-striker": ROBO_SUMO_CONTENT,
  "robo-soccer": ROBO_SOCCER_CONTENT,
  "robo-race": ROBO_RACE_CONTENT,
  "mech-velocity": ROBO_RACE_CONTENT,
}

export function getSharedArenaByPath(pathname: string): SharedArenaContent | null {
  const clean = pathname.replace(/\/+$/, "").toLowerCase()
  const match = clean.match(/^\/events\/([a-z0-9-]+)$/)
  if (!match) return null
  return SHARED_ARENAS[match[1]] ?? null
}

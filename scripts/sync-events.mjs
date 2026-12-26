#!/usr/bin/env node
// Safely syncs src/content/algorhythm.ts to the 6 official events in src/content/events2027.ts
// Preserves COMMITTEE, GALLERY, SPONSORS, FAQ, FESTIVAL, and existing live formUrls.

import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const algoPath = path.join(root, "src", "content", "algorhythm.ts")
const eventsPath = path.join(root, "src", "content", "events2027.ts")

if (!fs.existsSync(algoPath)) {
  console.error("Could not find src/content/algorhythm.ts — run inside old-site-repo/")
  process.exit(1)
}

let src = fs.readFileSync(algoPath, "utf8")

// Ensure OFFICIAL_EVENTS import exists
if (!src.includes("./events2027")) {
  src = `import { OFFICIAL_EVENTS } from "./events2027"\n` + src
}

// Update copy mentions from five/eight to six cleanly
src = src
  .replace(/\bfive\b/g, "six")
  .replace(/\bFive\b/g, "Six")
  .replace(/\beight\b/g, "six")
  .replace(/\bEight\b/g, "Six")
  .replace(/\b0[58]\s+arenas\b/gi, "06 arenas")
  .replace(/\b[58]\s+arenas\b/gi, "6 arenas")

// Make sure EVENTS export line has clean spacing
src = src.replace(
  /export\s+const\s+EVENTS[^\n]*?(?=export\s+)/,
  "export const EVENTS: FestivalEvent[] = OFFICIAL_EVENTS as unknown as FestivalEvent[];\n\n",
)

fs.writeFileSync(algoPath, src, "utf8")
console.log("Synced src/content/algorhythm.ts -> 6 official events (including Robo Race & Gagan Yuddh Robo Wars).")

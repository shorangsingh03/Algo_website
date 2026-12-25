#!/usr/bin/env node
// Safely syncs src/content/algorhythm.ts to the 5 official events from src/content/events2027.ts
// WITHOUT overwriting your real COMMITTEE contacts, GALLERY photos, SPONSORS, FAQ, or INSTAGRAM links.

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

// 1. Preserve any existing live Google Form URLs matching the 5 event names
const eventsSrc = fs.readFileSync(eventsPath, "utf8")
let updatedEventsSrc = eventsSrc
const names = ["Line Follower", "Robo Sumo", "Robo Soccer", "Robo Wars", "Codethon"]

for (const name of names) {
  const blockRe = new RegExp(
    `name:\s*["']${name}["'][\s\S]{0,900}?formUrl:\s*["'](https?:\/\/[^"']+)["']`,
    "i",
  )
  const match = src.match(blockRe)
  if (match && match[1]) {
    const url = match[1]
    const replaceRe = new RegExp(
      `(name:\s*["']${name}["'][\s\S]{0,900}?formUrl:\s*["'])#contact(["'])`,
      "i",
    )
    updatedEventsSrc = updatedEventsSrc.replace(replaceRe, `$1${url}$2`)
    console.log(`  Preserved existing formUrl for ${name}: ${url}`)
  }
}

if (updatedEventsSrc !== eventsSrc) {
  fs.writeFileSync(eventsPath, updatedEventsSrc, "utf8")
}

// 2. Ensure OFFICIAL_EVENTS import exists at top of algorhythm.ts
const importLine = `import { OFFICIAL_EVENTS } from "./events2027"`
if (!src.includes("./events2027")) {
  src = `${importLine}\n${src}`
}

// 3. Replace ONLY the `export const EVENTS ... = [ ... ]` array using balanced bracket matching
const exportIdx = src.search(/export\s+const\s+EVENTS\b/)
if (exportIdx === -1) {
  console.error("Could not locate `export const EVENTS` in src/content/algorhythm.ts")
  process.exit(1)
}

const eqIdx = src.indexOf("=", exportIdx)
const openBracket = src.indexOf("[", eqIdx)
if (openBracket !== -1) {
  let depth = 0
  let inStr = null
  let escaped = false
  let closeBracket = -1

  for (let i = openBracket; i < src.length; i++) {
    const ch = src[i]
    if (inStr) {
      if (escaped) {
        escaped = false
      } else if (ch === "\\") {
        escaped = true
      } else if (ch === inStr) {
        inStr = null
      }
      continue
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inStr = ch
    } else if (ch === "[") {
      depth++
    } else if (ch === "]") {
      depth--
      if (depth === 0) {
        closeBracket = i
        break
      }
    }
  }

  if (closeBracket !== -1) {
    // Also consume optional `as const` or trailing semicolon
    let endPos = closeBracket + 1
    const tail = src.slice(endPos, endPos + 20)
    const asConst = tail.match(/^\s*(as\s+const)?;?/)
    if (asConst) endPos += asConst[0].length

    const replacement = `export const EVENTS: FestivalEvent[] = OFFICIAL_EVENTS as unknown as FestivalEvent[]`
    src = src.slice(0, exportIdx) + replacement + src.slice(endPos)
  }
} else {
  // Already re-exported or non-array assignment
  src = src.replace(
    /export\s+const\s+EVENTS[^\n]+/,
    `export const EVENTS: FestivalEvent[] = OFFICIAL_EVENTS as unknown as FestivalEvent[]`,
  )
}

// 4. Clean up any leftover "8"/"eight"/"drone" mentions in copy strings inside algorhythm.ts
src = src
  .replace(/\beight\b/g, "five")
  .replace(/\bEight\b/g, "Five")
  .replace(/\b08\s+arenas\b/gi, "05 arenas")
  .replace(/\b8\s+arenas\b/gi, "5 arenas")
  .replace(/robotics,\s*coding,\s*and\s*drone/gi, "robotics and coding")
  .replace(/robotics,\s*drones,\s*and\s*code/gi, "robotics and code")

fs.writeFileSync(algoPath, src, "utf8")
console.log("Synced src/content/algorhythm.ts -> 5 official events (COMMITTEE, GALLERY, SPONSORS, FAQ preserved).")

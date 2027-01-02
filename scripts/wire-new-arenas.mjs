#!/usr/bin/env node
/**
 * Safely wires Line Follower (/events/line-follower), Robo Soccer (/events/robo-soccer),
 * and Robo Race / Mech Velocity (/events/robo-race, /events/mech-velocity) into:
 *   1) src/demo.tsx
 *   2) src/config/portals.ts (hasLivePortal)
 *   3) src/content/events2027.ts (updates card summaries/fees/dates)
 * Saves pristine backups in _backup_new_arenas/ (run `--restore` to undo anytime).
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const BAK_DIR = path.join(ROOT, "_backup_new_arenas")

function backupAndReset(absPath) {
  const rel = path.relative(ROOT, absPath)
  const bak = path.join(BAK_DIR, rel)
  if (!fs.existsSync(bak)) {
    fs.mkdirSync(path.dirname(bak), { recursive: true })
    fs.copyFileSync(absPath, bak)
  } else {
    fs.copyFileSync(bak, absPath)
  }
}

if (process.argv.includes("--restore")) {
  if (!fs.existsSync(BAK_DIR)) {
    console.log("[wire-new-arenas] No backups found.")
    process.exit(0)
  }
  const restoreWalk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name)
      if (ent.isDirectory()) restoreWalk(p)
      else {
        const rel = path.relative(BAK_DIR, p)
        fs.copyFileSync(p, path.join(ROOT, rel))
        console.log("[wire-new-arenas] Restored:", rel)
      }
    }
  }
  restoreWalk(BAK_DIR)
  process.exit(0)
}

const report = []

// -----------------------------------------------------------------------------
// 1. src/config/portals.ts — Enable hasLivePortal for all 5 live arenas
// -----------------------------------------------------------------------------
const portalsPath = path.join(ROOT, "src", "config", "portals.ts")
if (fs.existsSync(portalsPath)) {
  backupAndReset(portalsPath)
  let pSrc = fs.readFileSync(portalsPath, "utf8")
  const liveSlugsFn = `export function hasLivePortal(slug: string | null | undefined): boolean {
  if (!slug) return false
  const key = slug.toLowerCase()
  if (
    key === "codethon" ||
    key === "code-a-thon" ||
    key === "codeathon" ||
    key === "line-follower" ||
    key === "path-blitz" ||
    key === "robo-soccer" ||
    key === "robo-race" ||
    key === "mech-velocity"
  ) {
    return true
  }
  return Boolean(PORTALS[key])
}`

  if (/export function hasLivePortal[\s\S]*?\n\}/.test(pSrc)) {
    pSrc = pSrc.replace(/export function hasLivePortal[\s\S]*?\n\}/, liveSlugsFn)
  } else {
    pSrc += "\n\n" + liveSlugsFn + "\n"
  }
  fs.writeFileSync(portalsPath, pSrc, "utf8")
  report.push("Updated hasLivePortal() in src/config/portals.ts (line-follower, robo-soccer, robo-race, codethon, robo-wars)")
}

// -----------------------------------------------------------------------------
// 2. src/demo.tsx — Mount SharedArenaPortalPage for line-follower, robo-soccer, robo-race
// -----------------------------------------------------------------------------
const demoPath = path.join(ROOT, "src", "demo.tsx")
if (fs.existsSync(demoPath)) {
  backupAndReset(demoPath)
  let dSrc = fs.readFileSync(demoPath, "utf8")

  if (!dSrc.includes("getSharedArenaByPath")) {
    dSrc = dSrc.replace(
      'import { getPortalConfig } from "@/config/portals"',
      'import { getPortalConfig } from "@/config/portals"\nimport { getSharedArenaByPath } from "@/content/events/sharedArenas"',
    )
  }

  if (!dSrc.includes("SharedArenaPortalPage")) {
    dSrc = dSrc.replace(
      'const CodethonPortalPage = lazy(() => import("@/components/portal/codethon/CodethonPortalPage"))',
      'const CodethonPortalPage = lazy(() => import("@/components/portal/codethon/CodethonPortalPage"))\nconst SharedArenaPortalPage = lazy(() => import("@/components/portal/arena/SharedArenaPortalPage"))',
    )
  }

  if (!dSrc.includes("activeSharedArena")) {
    dSrc = dSrc.replace(
      "const activePortal = adminRoute || isCodethonRoute ? null : getPortalConfig(portalSlug)",
      `const activeSharedArena = adminRoute || isCodethonRoute ? null : getSharedArenaByPath(pathname)
  const activePortal = adminRoute || isCodethonRoute || activeSharedArena ? null : getPortalConfig(portalSlug)`,
    )
    dSrc = dSrc.replace(
      "if (adminRoute || activePortal || isCodethonRoute)",
      "if (adminRoute || activePortal || isCodethonRoute || activeSharedArena)",
    )
    dSrc = dSrc.replace(
      "[adminRoute, activePortal, isCodethonRoute, ignited]",
      "[adminRoute, activePortal, isCodethonRoute, activeSharedArena, ignited]",
    )
    dSrc = dSrc.replace(
      "  if (activePortal) {",
      `  if (activeSharedArena) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#050505] font-mono-hud text-xs uppercase tracking-[0.24em] text-stellar">
            Entering {activeSharedArena.title} Arena...
          </div>
        }
      >
        <SharedArenaPortalPage arena={activeSharedArena} autoEnter={portalAutoEnter} />
      </Suspense>
    )
  }

  if (activePortal) {`,
    )
  }

  fs.writeFileSync(demoPath, dSrc, "utf8")
  report.push("Wired /events/line-follower, /events/robo-soccer & /events/robo-race in src/demo.tsx")
}

// -----------------------------------------------------------------------------
// 3. src/content/events2027.ts — Update Poster Arc cards with confirmed facts
// -----------------------------------------------------------------------------
const ev27Path = path.join(ROOT, "src", "content", "events2027.ts")
if (fs.existsSync(ev27Path)) {
  backupAndReset(ev27Path)
  let evTxt = fs.readFileSync(ev27Path, "utf8")

  // Update Line Follower card (id "1")
  evTxt = evTxt.replace(
    /(\{\s*id:\s*"1",\s*slug:\s*"line-follower",)[\s\S]*?(\s*starX:\s*14,\s*starY:\s*66,\s*\})/,
    `$1
    code: "LF-01",
    portalPath: "/events/line-follower",
    name: "Line Follower · Path Blitz",
    faction: "rebel",
    poster: "/posters/2027/line-follower.svg",
    posterSmall: "/posters/2027/line-follower.svg",
    posterAlt: "Line Follower Path Blitz — ALGORHYTHM 2027 autonomous robotics arena poster",
    hook: "Build Smart · Follow The Line · Be The Champion.",
    summary:
      "Fully autonomous 1.5 kg bots racing a 12×12 ft flat contrasting course (2 cm black line, 12V DC max). ₹15,000 prize pool on 29 Jan 2027.",
    signatureMoment:
      "Clean high-speed PID recovery through sharp turns, junctions, and track gaps with zero human intervention.",
    format: "Single Timed Autonomous Run",
    teamSize: "1 – 4 Members",
    fee: "₹400",
    slot: "29 Jan 2027",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",$2`,
  )

  // Update Robo Soccer card (id "3")
  evTxt = evTxt.replace(
    /(\{\s*id:\s*"3",\s*slug:\s*"robo-soccer",)[\s\S]*?(\s*starX:\s*44,\s*starY:\s*68,\s*\})/,
    `$1
    code: "RC-03",
    portalPath: "/events/robo-soccer",
    name: "Robo Soccer",
    faction: "neutral",
    poster: "/posters/2027/robo-soccer.svg",
    posterSmall: "/posters/2027/robo-soccer.svg",
    posterAlt: "Robo Soccer — ALGORHYTHM 2027 robotic football duel poster",
    hook: "Battle · Strategy · Conquer inside the 6×4 ft pitch.",
    summary:
      "Head-to-head 5 kg manual robotic football duel (300 mm max, 12V DC, 41 cm goal posts). ₹30,000 prize pool on 30 Jan 2027.",
    signatureMoment:
      "Threading a razor-tight strike past the defender into the 41 cm goal post.",
    format: "1v1 Robotic Football",
    teamSize: "1 – 4 Members",
    fee: "₹400",
    slot: "30 Jan 2027 · 8 AM – 8 PM",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",$2`,
  )

  // Update Robo Race / Mech Velocity card (id "6")
  evTxt = evTxt.replace(
    /(\{\s*id:\s*"6",\s*slug:\s*"robo-race",)[\s\S]*?(\s*starX:\s*88,\s*starY:\s*36,\s*\})/,
    `$1
    code: "RR-06",
    portalPath: "/events/robo-race",
    name: "Robo Race · Mech Velocity",
    faction: "neutral",
    poster: "/posters/2027/robo-race.svg",
    posterSmall: "/posters/2027/robo-race.svg",
    posterAlt: "Robo Race Mech Velocity — ALGORHYTHM 2027 all-terrain obstacle circuit poster",
    hook: "Lights Out · Full Throttle · 7 Terrain Hurdles.",
    summary:
      "3 kg manual all-terrain racers (300 mm ±5%, 12V DC) attacking marble trays, sand pits, hanging bridges, see-saws, and rocky ramps against the stopwatch.",
    signatureMoment:
      "Launching clean across the hanging bridge and rocky ramp sector without taking a +5s touch penalty.",
    format: "Timed 7-Hurdle Circuit",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "29–31 Jan 2027",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",$2`,
  )

  fs.writeFileSync(ev27Path, evTxt, "utf8")
  report.push("Updated Line Follower, Robo Soccer & Robo Race (Mech Velocity) cards in src/content/events2027.ts")
}

console.log("\n=== NEW ARENAS WIRING REPORT ===")
for (const r of report) console.log("  [OK]", r)
console.log("")

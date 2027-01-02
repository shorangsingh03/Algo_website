#!/usr/bin/env node
/**
 * Safely activates Arena 02 (Robo Sumo / Steel Striker) across the site:
 * 1) Adds robo-sumo & steel-striker to hasLivePortal() in src/config/portals.ts
 * 2) Updates the Robo Sumo Poster Arc card in src/content/events2027.ts with verified facts
 * Saves pristine backups in _backup_robo_sumo/ (`--restore` to revert anytime).
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const BAK_DIR = path.join(ROOT, "_backup_robo_sumo")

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
  if (!fs.existsSync(BAK_DIR)) process.exit(0)
  const restoreWalk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name)
      if (ent.isDirectory()) restoreWalk(p)
      else {
        const rel = path.relative(BAK_DIR, p)
        fs.copyFileSync(p, path.join(ROOT, rel))
        console.log("[wire-robo-sumo] Restored:", rel)
      }
    }
  }
  restoreWalk(BAK_DIR)
  process.exit(0)
}

const report = []

// 1. src/config/portals.ts — All 6 arenas now live!
const portalsPath = path.join(ROOT, "src", "config", "portals.ts")
if (fs.existsSync(portalsPath)) {
  backupAndReset(portalsPath)
  let pSrc = fs.readFileSync(portalsPath, "utf8")
  const allSixFn = `export function hasLivePortal(slug: string | null | undefined): boolean {
  if (!slug) return false
  const key = slug.toLowerCase()
  if (
    key === "codethon" ||
    key === "code-a-thon" ||
    key === "codeathon" ||
    key === "line-follower" ||
    key === "path-blitz" ||
    key === "robo-sumo" ||
    key === "steel-striker" ||
    key === "robo-soccer" ||
    key === "robo-race" ||
    key === "mech-velocity"
  ) {
    return true
  }
  return Boolean(PORTALS[key])
}`
  if (/export function hasLivePortal[\s\S]*?\n\}/.test(pSrc)) {
    pSrc = pSrc.replace(/export function hasLivePortal[\s\S]*?\n\}/, allSixFn)
  } else {
    pSrc += "\n\n" + allSixFn + "\n"
  }
  fs.writeFileSync(portalsPath, pSrc, "utf8")
  report.push("Enabled ALL 6 ARENAS in hasLivePortal() (src/config/portals.ts)")
}

// 2. src/content/events2027.ts — Update Robo Sumo card (id "2") with Steel Striker facts
const ev27Path = path.join(ROOT, "src", "content", "events2027.ts")
if (fs.existsSync(ev27Path)) {
  backupAndReset(ev27Path)
  let evTxt = fs.readFileSync(ev27Path, "utf8")
  evTxt = evTxt.replace(
    /(\{\s*id:\s*"2",\s*slug:\s*"robo-sumo",)[\s\S]*?(\s*starX:\s*29,\s*starY:\s*32,\s*\})/,
    `$1
    code: "RS-02",
    portalPath: "/events/robo-sumo",
    name: "Robo Sumo · Steel Striker",
    faction: "empire",
    poster: "/posters/2027/robo-sumo.svg",
    posterSmall: "/posters/2027/robo-sumo.svg",
    posterAlt: "Robo Sumo Steel Striker — ALGORHYTHM 2027 6-foot circular dohyo arena poster",
    hook: "Hold The Ring · Push The Limit · Own The Dohyo.",
    summary:
      "Head-to-head 5 kg manual wedge pushing combat inside a 6-foot 3-zone circular dohyo (300 mm cube, 12V DC, 3 × 1-min point rounds). ₹30,000 prize pool (1st ₹18K · 2nd ₹12K).",
    signatureMoment:
      "Two wedged chassis locked wheel-to-wheel at the red zone edge until raw grip scores the +4 pt ring-out.",
    format: "3 × 1-Min Point Rounds",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "28–31 Jan 2027",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",$2`,
  )
  fs.writeFileSync(ev27Path, evTxt, "utf8")
  report.push("Updated Robo Sumo (Steel Striker) card in src/content/events2027.ts")
}

console.log("\n=== ROBO SUMO WIRING REPORT ===")
for (const r of report) console.log("  [OK]", r)
console.log("")

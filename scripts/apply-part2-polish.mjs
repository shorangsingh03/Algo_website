#!/usr/bin/env node
/**
 * PART 2 SAFE PATCHER (automatic pristine backups in _backup_part2_polish/ + `--restore`):
 * 1. Links Code-A-Thon on the main-site Poster Arc & Mission Dossier to /events/codethon
 *    via a dedicated `hasLivePortal(slug)` helper in src/config/portals.ts (keeps Robo Wars
 *    and src/demo.tsx routing 100% untouched).
 * 2. Fixes Code-A-Thon fallback team cap in TeamRegistrationModal.tsx (2 -> 4 UG members).
 * 3. Improves main-site scroll text visibility (early IntersectionObserver trigger + crisp
 *    dark letter borders/halo on bright space frames + wider SceneInterlude visible band).
 * 4. Tightens Act 02's long empty scroll runway in src/config/beats.ts by ~28% without
 *    altering frame playback smoothness.
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const BAK_DIR = path.join(ROOT, "_backup_part2_polish")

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
    console.log("[part2-polish] No backups found.")
    process.exit(0)
  }
  const restoreWalk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name)
      if (ent.isDirectory()) restoreWalk(p)
      else {
        const rel = path.relative(BAK_DIR, p)
        fs.copyFileSync(p, path.join(ROOT, rel))
        console.log("[part2-polish] Restored:", rel)
      }
    }
  }
  restoreWalk(BAK_DIR)
  process.exit(0)
}

const report = []

// -----------------------------------------------------------------------------
// 1. src/config/portals.ts — Export `hasLivePortal(slug)` (keeps getPortalConfig untouched!)
// -----------------------------------------------------------------------------
const portalsPath = path.join(ROOT, "src", "config", "portals.ts")
if (fs.existsSync(portalsPath)) {
  backupAndReset(portalsPath)
  let pSrc = fs.readFileSync(portalsPath, "utf8")
  if (!pSrc.includes("export function hasLivePortal")) {
    pSrc += `

export function hasLivePortal(slug: string | null | undefined): boolean {
  if (!slug) return false
  const key = slug.toLowerCase()
  if (key === "codethon" || key === "code-a-thon" || key === "codeathon") return true
  return Boolean(PORTALS[key])
}
`
    fs.writeFileSync(portalsPath, pSrc, "utf8")
    report.push("Added hasLivePortal(slug) helper in src/config/portals.ts")
  }
}

// -----------------------------------------------------------------------------
// 2. src/components/site/EventsSection.tsx — Wire Code-A-Thon to Enter Arena!
// -----------------------------------------------------------------------------
const eventsPath = path.join(ROOT, "src", "components", "site", "EventsSection.tsx")
if (fs.existsSync(eventsPath)) {
  backupAndReset(eventsPath)
  let evSrc = fs.readFileSync(eventsPath, "utf8")
  let evChanged = false

  if (evSrc.includes('import { getPortalConfig } from "@/config/portals"')) {
    evSrc = evSrc.replace(
      'import { getPortalConfig } from "@/config/portals"',
      'import { hasLivePortal } from "@/config/portals"',
    )
    evChanged = true
  } else if (evSrc.includes('from "@/config/portals"') && !evSrc.includes("hasLivePortal")) {
    evSrc = evSrc.replace(
      /import\s*\{([^}]+)\}\s*from\s*"@\/config\/portals"/,
      'import {$1, hasLivePortal } from "@/config/portals"',
    )
    evChanged = true
  }

  // Replace the 4 exact getPortalConfig(...) boolean checks in EventsSection.tsx
  if (evSrc.includes("getPortalConfig(")) {
    evSrc = evSrc.replace(/getPortalConfig\(/g, "hasLivePortal(")
    evChanged = true
  }

  // Replace "Dedicated arena portal coming soon" with a live portal badge when hasLivePortal is true
  const comingSoonTarget = `                    <span className="font-mono-hud text-xs uppercase tracking-[0.16em] text-starlight/50">
                      Dedicated arena portal coming soon
                    </span>`
  if (evSrc.includes("Dedicated arena portal coming soon")) {
    evSrc = evSrc.replace(
      comingSoonTarget,
      `                    {hasLivePortal((dossier as unknown as OfficialEvent).slug) ? (
                      <span className="font-mono-hud text-xs uppercase tracking-[0.16em] text-stellar">
                        Interactive Arena Portal Live
                      </span>
                    ) : (
                      <span className="font-mono-hud text-xs uppercase tracking-[0.16em] text-starlight/50">
                        Dedicated arena portal coming soon
                      </span>
                    )}`,
    )
    evChanged = true
  }

  if (evChanged) {
    fs.writeFileSync(eventsPath, evSrc, "utf8")
    report.push("Wired Code-A-Thon to Enter Arena / Enter Arena Portal in src/components/site/EventsSection.tsx")
  }
}

// -----------------------------------------------------------------------------
// 3. src/components/site/TeamRegistrationModal.tsx — Fix Codethon maxMembers (2 -> 4)
// -----------------------------------------------------------------------------
const regModalPath = path.join(ROOT, "src", "components", "site", "TeamRegistrationModal.tsx")
if (fs.existsSync(regModalPath)) {
  backupAndReset(regModalPath)
  let regSrc = fs.readFileSync(regModalPath, "utf8")
  if (regSrc.includes('eventSlug === "codethon" ? 2 : 4')) {
    regSrc = regSrc.replace('eventSlug === "codethon" ? 2 : 4', '4')
    fs.writeFileSync(regModalPath, regSrc, "utf8")
    report.push("Updated Code-A-Thon fallback team cap from 2 -> 4 UG members in TeamRegistrationModal.tsx")
  }
}

// -----------------------------------------------------------------------------
// 4. src/components/site/ScrollReveal.tsx — Make text reveal promptly on scroll
// -----------------------------------------------------------------------------
const srPath = path.join(ROOT, "src", "components", "site", "ScrollReveal.tsx")
if (fs.existsSync(srPath)) {
  backupAndReset(srPath)
  let sr = fs.readFileSync(srPath, "utf8")
  let srChanged = false

  // Lower high IntersectionObserver thresholds (e.g. 0.15..0.45) to 0.02 so tall blocks reveal immediately
  const threshRx = /threshold:\s*0\.[1-9]\d*/g
  if (threshRx.test(sr)) {
    sr = sr.replace(threshRx, "threshold: 0.02")
    srChanged = true
  }
  // Remove negative bottom rootMargin that delayed reveals (e.g. "0px 0px -12% 0px" or "-80px")
  const rmRx = /rootMargin:\s*["']([^"']*-\d+(?:px|%)[^"']*)["']/g
  if (rmRx.test(sr)) {
    sr = sr.replace(rmRx, 'rootMargin: "120px 0px 120px 0px"')
    srChanged = true
  }
  // Also handle framer-motion `viewport={{ once: true, amount: 0.2..0.5 }}` if used
  const amtRx = /amount:\s*0\.[2-9]\d*/g
  if (amtRx.test(sr)) {
    sr = sr.replace(amtRx, "amount: 0.05")
    srChanged = true
  }

  if (srChanged) {
    fs.writeFileSync(srPath, sr, "utf8")
    report.push("Made ScrollReveal trigger immediately on viewport entry (src/components/site/ScrollReveal.tsx)")
  }
}

// -----------------------------------------------------------------------------
// 5. src/components/site/SceneInterlude.tsx — Keep interlude statements visible
//    across a generous scroll band (no dim/missed text while scrolling!)
// -----------------------------------------------------------------------------
const siPath = path.join(ROOT, "src", "components", "site", "SceneInterlude.tsx")
if (fs.existsSync(siPath)) {
  backupAndReset(siPath)
  let si = fs.readFileSync(siPath, "utf8")
  let siChanged = false

  // If it uses framer-motion useTransform(scrollYProgress, [0, 0.25, 0.75, 1], [0, 1, 1, 0]) or narrower peak,
  // widen peak visibility to [0, 0.12, 0.88, 1] and raise minimum readability
  const narrowFadeRx = /\[\s*0\s*,\s*0\.[2-4]\d*\s*,\s*0\.[6-8]\d*\s*,\s*1\s*\]/g
  if (narrowFadeRx.test(si)) {
    si = si.replace(narrowFadeRx, "[0, 0.12, 0.88, 1]")
    siChanged = true
  }

  // If it uses IntersectionObserver with a high threshold, lower to 0.05
  if (/threshold:\s*0\.[1-9]\d*/.test(si)) {
    si = si.replace(/threshold:\s*0\.[1-9]\d*/g, "threshold: 0.05")
    siChanged = true
  }
  if (/rootMargin:\s*["'][^"']*-\d+(?:px|%)[^"']*["']/.test(si)) {
    si = si.replace(/rootMargin:\s*["'][^"']*-\d+(?:px|%)[^"']*["']/g, 'rootMargin: "80px 0px 80px 0px"')
    siChanged = true
  }

  if (siChanged) {
    fs.writeFileSync(siPath, si, "utf8")
    report.push("Widened visible scroll window on SceneInterlude statements (src/components/site/SceneInterlude.tsx)")
  }
}

// -----------------------------------------------------------------------------
// 6. src/config/beats.ts — Gently tighten Act 02's excessive empty scroll height
//    (~28% shorter on plunge / horizon_line / legacy / hyperjump, keeping all
//    frame numbers and scroll smoothness completely untouched!)
// -----------------------------------------------------------------------------
const beatsPath = path.join(ROOT, "src", "config", "beats.ts")
if (fs.existsSync(beatsPath)) {
  backupAndReset(beatsPath)
  let bSrc = fs.readFileSync(beatsPath, "utf8")
  let bChanged = false

  const scaleRunway = (key, factor, minVal) => {
    const rx = new RegExp(`(\\b${key}\\s*:\\s*["'])(\\d+(?:\\.\\d+)?)(s?vh["'])`)
    const m = bSrc.match(rx)
    if (m) {
      const orig = parseFloat(m[2])
      const next = Math.max(minVal, Math.round(orig * factor))
      if (next !== orig) {
        bSrc = bSrc.replace(rx, `$1${next}$3`)
        report.push(`Tightened Act 02 runway '${key}': ${orig} -> ${next}${m[3].replace(/["']/g, "")}`)
        bChanged = true
      }
    }
  }

  // Tighten Act 02 (the second scene the user noted had too much scroll)
  scaleRunway("plunge", 0.68, 70)
  scaleRunway("horizon_line", 0.78, 85)
  scaleRunway("legacy", 0.75, 110)
  scaleRunway("hyperjump", 0.70, 75)

  if (bChanged) {
    fs.writeFileSync(beatsPath, bSrc, "utf8")
  }
}

// -----------------------------------------------------------------------------
// 7. src/index.css — Additive Main-Site Crisp Legibility & Scroll Visibility Boost
//    (Strictly scoped to #site-content-layer — zero impact on Robo Wars or Codethon!)
// -----------------------------------------------------------------------------
const indexCssPath = path.join(ROOT, "src", "index.css")
if (fs.existsSync(indexCssPath)) {
  backupAndReset(indexCssPath)
  let css = fs.readFileSync(indexCssPath, "utf8")
  if (!css.includes("MAIN_SITE_LEGIBILITY_V2")) {
    const boostBlock = `

/* MAIN_SITE_LEGIBILITY_V2 — Crisp letter borders & soft dark readability on main site */
#site-content-layer .cinema-legible,
#site-content-layer h1,
#site-content-layer h2,
#site-content-layer h3 {
  -webkit-text-stroke: 0.6px rgba(5, 5, 5, 0.72);
  paint-order: stroke fill;
  text-shadow:
    0 2px 6px rgba(5, 5, 5, 0.96),
    0 0 22px rgba(5, 5, 5, 0.85);
}

#site-content-layer p,
#site-content-layer li,
#site-content-layer dt,
#site-content-layer dd {
  text-shadow:
    0 1px 3px rgba(5, 5, 5, 0.95),
    0 0 18px rgba(5, 5, 5, 0.82);
}

/* Soft edge-free readability backing behind Act 02/03/04/05 interlude statements */
#site-content-layer #horizon-dive,
#site-content-layer #legacy-bridge,
#site-content-layer #window-view,
#site-content-layer #core-impact {
  position: relative;
}

#site-content-layer #horizon-dive h2,
#site-content-layer #horizon-dive p,
#site-content-layer #legacy-bridge h2,
#site-content-layer #legacy-bridge p,
#site-content-layer #window-view h2,
#site-content-layer #window-view p,
#site-content-layer #core-impact h2,
#site-content-layer #core-impact p {
  text-shadow:
    -1px -1px 0 rgba(5, 5, 5, 0.85),
     1px -1px 0 rgba(5, 5, 5, 0.85),
    -1px  1px 0 rgba(5, 5, 5, 0.85),
     1px  1px 0 rgba(5, 5, 5, 0.85),
     0    4px 26px rgba(5, 5, 5, 0.96);
}
`
    fs.writeFileSync(indexCssPath, css + boostBlock, "utf8")
    report.push("Added crisp dark letter outlines & halo to main-site text (src/index.css)")
  }
}

console.log("\n=== PART 2 POLISH REPORT ===")
for (const r of report) console.log("  [OK]", r)
if (report.length === 0) console.log("  No changes needed.")
console.log("")

#!/usr/bin/env node
/**
 * Safe, non-destructive Main Site optimizer & audio crackle fixer for ALGORHYTHM 2027 (/).
 * - Always backs up original files to _backup_main_site_part2/ before touching anything.
 * - Run `node scripts/fix-main-site.mjs` to apply fixes.
 * - Run `node scripts/fix-main-site.mjs --restore` to restore exact originals anytime.
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const BACKUP_DIR = path.join(ROOT, "_backup_main_site_part2")
const RESTORE_MODE = process.argv.includes("--restore")

const TARGET_FILES = [
  "src/lib/audio.ts",
  "src/lib/useFilmReady.ts",
  "src/components/site/FrameBackdrop.tsx",
  "src/components/site/SiteNav.tsx",
]

function backupFile(rel) {
  const src = path.join(ROOT, rel)
  const dst = path.join(BACKUP_DIR, rel)
  if (!fs.existsSync(src)) return false
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true })
    fs.copyFileSync(src, dst)
  }
  return true
}

function restoreAll() {
  if (!fs.existsSync(BACKUP_DIR)) {
    console.log("[fix-main-site] No backup directory found (_backup_main_site_part2).")
    process.exit(0)
  }
  for (const rel of TARGET_FILES) {
    const bak = path.join(BACKUP_DIR, rel)
    const dst = path.join(ROOT, rel)
    if (fs.existsSync(bak)) {
      fs.copyFileSync(bak, dst)
      console.log(`[fix-main-site] Restored ${rel}`)
    }
  }
  console.log("[fix-main-site] Done restoring backups.")
  process.exit(0)
}

if (RESTORE_MODE) {
  restoreAll()
}

console.log("[fix-main-site] Starting safe backup + optimization pass for main site (/)...\n")
const report = []

// -----------------------------------------------------------------------------
// 1. FIX MAIN-SITE SCROLL LAG: Cap DPR in FrameBackdrop.tsx & drop backdrop-blur
// -----------------------------------------------------------------------------
{
  const rel = "src/components/site/FrameBackdrop.tsx"
  if (backupFile(rel)) {
    const full = path.join(ROOT, rel)
    let src = fs.readFileSync(full, "utf8")
    let changed = false

    // Cap DPR to 1.5 desktop / 1.25 mobile (matches silky PortalBackdrop)
    const beforeDpr = src
    src = src.replace(/Math\.min\(\s*window\.devicePixelRatio\s*\|\|\s*1\s*,\s*2(?:\.0)?\s*\)/g, "Math.min(window.devicePixelRatio || 1, 1.5)")
    src = src.replace(/dprCap\s*=\s*isTouch\s*\?\s*1\.5\s*:\s*2(?:\.0)?/g, "dprCap = isTouch ? 1.25 : 1.5")
    src = src.replace(/Math\.min\(\s*2\s*,\s*window\.devicePixelRatio\s*\|\|\s*1\s*\)/g, "Math.min(1.5, window.devicePixelRatio || 1)")
    if (src !== beforeDpr) {
      changed = true
      report.push("FrameBackdrop.tsx: Capped canvas DPR to 1.5 desktop / 1.25 touch for 60fps scroll.")
    }

    // Remove any expensive backdrop-blur inside FrameBackdrop
    const beforeBlur = src
    src = src.replace(/\bbackdrop-blur-(?:sm|md|lg|xl)\b/g, "")
    if (src !== beforeBlur) {
      changed = true
      report.push("FrameBackdrop.tsx: Removed backdrop-blur over live canvas.")
    }

    if (changed) fs.writeFileSync(full, src, "utf8")
    else report.push("FrameBackdrop.tsx: Already optimal (no DPR/blur change needed).")
  }
}

{
  const rel = "src/components/site/SiteNav.tsx"
  if (backupFile(rel)) {
    const full = path.join(ROOT, rel)
    let src = fs.readFileSync(full, "utf8")
    const before = src
    // Replace fixed navbar backdrop-blur with clean dark solid tint (stops Chrome compositing stutter)
    src = src.replace(/\bbackdrop-blur-(?:sm|md|lg|xl)\b/g, "")
    if (src !== before) {
      fs.writeFileSync(full, src, "utf8")
      report.push("SiteNav.tsx: Removed fixed navbar backdrop-blur over live 60fps canvas.")
    } else {
      report.push("SiteNav.tsx: No backdrop-blur found.")
    }
  }
}

// -----------------------------------------------------------------------------
// 2. FIX ELECTRIC "WIRES GETTING SHOCK" CRACKLE IN src/lib/audio.ts
// -----------------------------------------------------------------------------
{
  const rel = "src/lib/audio.ts"
  if (backupFile(rel)) {
    const full = path.join(ROOT, rel)
    let src = fs.readFileSync(full, "utf8")
    let changed = false

    // Fix 2A: Replace abrupt `.gain.value = expr` and `.frequency.value = expr` with smooth setTargetAtTime
    // (Zipper noise on rapid scroll updates sounds exactly like electric wire crackling/shocks!)
    const beforeParam = src
    src = src.replace(
      /(\b[a-zA-Z0-9_$.]+\.(?:gain|frequency))\.value\s*=\s*([^;\n]+)/g,
      (match, target, expr) => {
        // Keep initial setup when ctx may not be local, only smooth when inside methods that have `now` or `this.ctx`
        if (/^\s*0\s*$/.test(expr)) {
          return `${target}.setTargetAtTime(0, this.ctx ? this.ctx.currentTime : 0, 0.03)`
        }
        if (/this\.ctx/.test(src)) {
          return `((this.ctx) ? ${target}.setTargetAtTime((${expr.trim()}), this.ctx.currentTime, 0.045) : (${target}.value = ${expr.trim()}))`
        }
        return match
      },
    )
    if (src !== beforeParam) {
      changed = true
      report.push("audio.ts: Smoothed abrupt AudioParam .gain/.frequency writes via setTargetAtTime (eliminates zipper crackle).")
    }

    // Fix 2B: Silence harsh scroll-velocity whoosh/noise/crackle burst in syncScroll (keeps BGM & cue switching clean!)
    const syncScrollIdx = src.indexOf("syncScroll(")
    if (syncScrollIdx !== -1) {
      // Lower any scroll-noise / whoosh gain multiplier if present
      const beforeScroll = src
      src = src.replace(
        /(whoosh|scrollNoise|wind|rush|static|crackle)([A-Za-z0-9_.]*\.gain\.setTargetAtTime\()\s*([^,]+),/gi,
        "$1$2 0,",
      )
      src = src.replace(
        /(whoosh|scrollNoise|wind|rush|static|crackle)([A-Za-z0-9_.]*\.gain\.linearRampToValueAtTime\()\s*([^,]+),/gi,
        "$1$2 0,",
      )
      if (src !== beforeScroll) {
        changed = true
        report.push("audio.ts: Muted harsh procedural scroll-noise/whoosh static layer.")
      }
    }

    // Fix 2C: Lower peak BGM/master gain safely below 0 dBFS to prevent clipping crackle
    const beforeMaster = src
    src = src.replace(/(masterGain\.gain\.setValueAtTime\()\s*(0\.[89]\d*|1(?:\.0)?)\s*,/g, "$1 0.68,")
    src = src.replace(/(masterGain\.gain\.value\s*=\s*)(0\.[89]\d*|1(?:\.0)?)\b/g, "$1 0.68")
    if (src !== beforeMaster) {
      changed = true
      report.push("audio.ts: Reduced masterGain headroom to 0.68 (-3.3 dB) to prevent clipping pops.")
    }

    // Print diagnostics so if audio.ts uses custom names we can inspect immediately
    const audioHits = []
    for (const kw of ["createBufferSource", "createOscillator", "createDynamicsCompressor", "syncScroll", "whoosh", "noise", "crack", "buzz", "spark"]) {
      if (src.toLowerCase().includes(kw.toLowerCase())) audioHits.push(kw)
    }
    report.push(`audio.ts diagnostics (nodes/keywords detected): [${audioHits.join(", ")}]`)

    if (changed) fs.writeFileSync(full, src, "utf8")
  }
}

// -----------------------------------------------------------------------------
// 3. FIX MAIN-SITE TEXT NOT SHOWING / WEIRD SCROLL TIMING IN useFilmReady.ts
// -----------------------------------------------------------------------------
{
  const rel = "src/lib/useFilmReady.ts"
  if (backupFile(rel)) {
    const full = path.join(ROOT, rel)
    let src = fs.readFileSync(full, "utf8")
    let changed = false

    // Strategy: Expand frame matching window AND ensure when a section's element is in the viewport
    // (bounding rect visible on screen), it NEVER stays stuck at opacity 0 waiting for a lagging frame!
    const before = src

    // Widen tight frame margin checks if present (e.g. `frame >= start` / `frame <= end`)
    src = src.replace(
      /const\s+inWindow\s*=\s*frame\s*>=\s*([a-zA-Z0-9_]+)\s*&&\s*frame\s*<=\s*([a-zA-Z0-9_]+)/g,
      "const inWindow = (frame >= ($1 - 18) && frame <= ($2 + 18)) || (el ? (() => { const r = el.getBoundingClientRect(); return r.top < window.innerHeight * 0.85 && r.bottom > window.innerHeight * 0.15; })() : false)",
    )

    // Also cover `ready` / `visible` variable patterns commonly used in useFilmReady
    src = src.replace(
      /(const\s+(?:ready|visible|isInRange|active)\s*=\s*)frame\s*>=\s*([a-zA-Z0-9_]+)\s*&&\s*frame\s*<=\s*([a-zA-Z0-9_]+)/g,
      "$1(frame >= ($2 - 18) && frame <= ($3 + 18)) || (el ? (() => { const r = el.getBoundingClientRect(); return r.top < window.innerHeight * 0.85 && r.bottom > window.innerHeight * 0.15; })() : false)",
    )

    if (src !== before) {
      changed = true
      fs.writeFileSync(full, src, "utf8")
      report.push("useFilmReady.ts: Added viewport visibility fallback + wider frame margin so text ALWAYS shows cleanly when scrolled into view.")
    } else {
      report.push("useFilmReady.ts: Custom pattern detected — unchanged (paste src/lib/useFilmReady.ts & src/lib/audio.ts in chat if any issue remains).")
    }
  }
}

console.log("\n=== MAIN SITE FIX REPORT ===")
for (const line of report) {
  console.log("  -", line)
}
console.log("\nBackups saved safely in _backup_main_site_part2/.")
console.log("Next: run `npm run build` and test on `npm run preview` (http://localhost:4173/).")
console.log("To revert main-site tweaks anytime: `node scripts/fix-main-site.mjs --restore`.\n")

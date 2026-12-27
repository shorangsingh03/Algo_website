#!/usr/bin/env node
/**
 * PART 1 SAFE PATCHER (with automatic backups in _backup_part1_polish/ & --restore):
 * 1. Adds crisp dark letter outlines/halo to Robo Wars (`src/components/portal/portal-editorial.css`)
 *    without altering a single layout rule.
 * 2. Fixes BoardingPassModal background opacity so the Poster Arc doesn't bleed through.
 * 3. Links Code-A-Thon (`codethon`) on the main-site Poster Arc & Event Dossier to `/events/codethon`.
 * 4. Prints exact scroll-beat sections from SiteExperience.tsx so Part 2 can tune main-site scroll
 *    visibility & Act 02 pacing with zero guesswork.
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const BAK_DIR = path.join(ROOT, "_backup_part1_polish")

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
    console.log("[part1-polish] No backups found.")
    process.exit(0)
  }
  const restoreWalk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name)
      if (ent.isDirectory()) restoreWalk(p)
      else {
        const rel = path.relative(BAK_DIR, p)
        fs.copyFileSync(p, path.join(ROOT, rel))
        console.log("[part1-polish] Restored:", rel)
      }
    }
  }
  restoreWalk(BAK_DIR)
  process.exit(0)
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === "dist" || ent.name.startsWith("_backup")) continue
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx|css)$/.test(ent.name)) out.push(p)
  }
  return out
}

const report = []

// -----------------------------------------------------------------------------
// 1. ROBO WARS CRISP LETTER OUTLINES (Strictly additive CSS — zero layout edits)
// -----------------------------------------------------------------------------
const rwCssPath = path.join(ROOT, "src", "components", "portal", "portal-editorial.css")
if (fs.existsSync(rwCssPath)) {
  backupAndReset(rwCssPath)
  let css = fs.readFileSync(rwCssPath, "utf8")
  if (!css.includes("ROBO_WARS_TEXT_STROKE_V1")) {
    const strokeBlock = `

/* ROBO_WARS_TEXT_STROKE_V1 — Crisp dark letter borders for bright arena backgrounds */
.portal-root .portal-hero-title,
.portal-root .portal-chapter-title {
  -webkit-text-stroke: 1px rgba(5, 5, 5, 0.82);
  paint-order: stroke fill;
  text-shadow:
    0 2px 6px rgba(5, 5, 5, 0.96),
    0 0 18px rgba(5, 5, 5, 0.82);
}

.portal-root .portal-hero-stat-value,
.portal-root .portal-stat-big {
  -webkit-text-stroke: 0.75px rgba(5, 5, 5, 0.78);
  paint-order: stroke fill;
  text-shadow:
    0 1px 4px rgba(5, 5, 5, 0.96),
    0 0 14px rgba(5, 5, 5, 0.80);
}

.portal-root .portal-body,
.portal-root .portal-row,
.portal-root .portal-label,
.portal-root .portal-legible {
  -webkit-text-stroke: 0.45px rgba(5, 5, 5, 0.72);
  paint-order: stroke fill;
  text-shadow:
    -1px -1px 0 rgba(5, 5, 5, 0.85),
     1px -1px 0 rgba(5, 5, 5, 0.85),
    -1px  1px 0 rgba(5, 5, 5, 0.85),
     1px  1px 0 rgba(5, 5, 5, 0.85),
     0    2px 12px rgba(5, 5, 5, 0.92);
}
`
    fs.writeFileSync(rwCssPath, css + strokeBlock, "utf8")
    report.push("Added crisp dark letter outlines to Robo Wars (src/components/portal/portal-editorial.css)")
  }
} else {
  report.push("WARN: src/components/portal/portal-editorial.css not found")
}

// -----------------------------------------------------------------------------
// 2. BOARDING PASS MODAL — Solid dark opaque backdrop (fixes bleed-through!)
// -----------------------------------------------------------------------------
const bpPath = path.join(ROOT, "src", "components", "site", "BoardingPassModal.tsx")
if (fs.existsSync(bpPath)) {
  backupAndReset(bpPath)
  let bp = fs.readFileSync(bpPath, "utf8")
  let changed = false

  // Replace transparent/invalid Tailwind opacity backdrops (e.g. bg-[#050505]/88, bg-black/80, bg-void/85) with solid inline rgba(5,5,5,0.96) + z-[80]
  const fixedOverlayRx = /(className\s*=\s*["'`][^"'`]*\bfixed\s+inset-0\b[^"'`]*["'`])/
  if (fixedOverlayRx.test(bp) && !bp.includes("BOARDING_PASS_OPAQUE_V1")) {
    bp = bp.replace(fixedOverlayRx, (match) => {
      // Raise z-index above nav & poster arc
      let m = match.replace(/\bz-\d+\b/, "z-[80]")
      if (!/\bz-/.test(m)) m = m.replace("fixed inset-0", "fixed inset-0 z-[80]")
      // Ensure opaque bg-[#050505]
      m = m.replace(/\bbg-\[?[^/\s"'`]+\]?\/\d+\b/g, "bg-[#050505]")
      if (!m.includes("bg-[#050505]")) m = m.replace("fixed inset-0", "fixed inset-0 bg-[#050505]")
      return `${m} style={{ backgroundColor: "rgba(5, 5, 5, 0.96)" }} /* BOARDING_PASS_OPAQUE_V1 */`
    })
    // Avoid duplicate style={{}} if element already had style prop right after className
    bp = bp.replace(
      /style=\{\{\s*backgroundColor:\s*"rgba\(5, 5, 5, 0\.96\)"\s*\}\}\s*\/\*\s*BOARDING_PASS_OPAQUE_V1\s*\*\/\s*style=\{\{/,
      '/* BOARDING_PASS_OPAQUE_V1 */ style={{ backgroundColor: "rgba(5, 5, 5, 0.96)", ',
    )
    changed = true
  }

  // Also ensure the inner dialog card itself has an opaque dark panel bg-[#0B0C10] border
  if (bp.includes("Mint your") && bp.includes("bg-[#")) {
    bp = bp.replace(/\bbg-\[#0[0-9a-fA-F]{5}\]\/(?:95|92|90|88|85|80|75|70|60)\b/g, "bg-[#0B0C10]")
    changed = true
  }

  if (changed) {
    fs.writeFileSync(bpPath, bp, "utf8")
    report.push("Fixed BoardingPassModal opaque backdrop & z-index (src/components/site/BoardingPassModal.tsx)")
  } else {
    report.push("NOTE: Could not auto-match BoardingPassModal root overlay — printing top 55 lines below.")
    console.log("\n--- BoardingPassModal.tsx (first 55 lines) ---")
    console.log(bp.split("\n").slice(0, 55).join("\n"))
  }
}

// -----------------------------------------------------------------------------
// 3. LINK CODE-A-THON (`codethon`) ON MAIN SITE POSTER ARC + EVENT DOSSIER
// -----------------------------------------------------------------------------
const portalsCfgPath = path.join(ROOT, "src", "config", "portals.ts")
const allSrc = walk(path.join(ROOT, "src"))
let linkedPosterArc = false
let linkedDossier = false

// Check portals.ts first — see how `hasPortal` / `isPortalLive` / `getPortalConfig` work
if (fs.existsSync(portalsCfgPath)) {
  const pTxt = fs.readFileSync(portalsCfgPath, "utf8")
  if (pTxt.includes("hasPortal") && !pTxt.includes('"codethon"')) {
    backupAndReset(portalsCfgPath)
    const updated = pTxt.replace(
      /(export\s+function\s+hasPortal\s*\([^)]*\)\s*(?::\s*boolean)?\s*\{)/,
      '$1\n  if (slug === "codethon") return true',
    )
    if (updated !== pTxt) {
      fs.writeFileSync(portalsCfgPath, updated, "utf8")
      report.push("Enabled hasPortal('codethon') in src/config/portals.ts")
      linkedPosterArc = true
      linkedDossier = true
    }
  }
}

for (const fp of allSrc) {
  const rel = path.relative(ROOT, fp).replace(/\\/g, "/")
  if (rel.startsWith("src/components/portal/codethon/")) continue
  let txt = fs.readFileSync(fp, "utf8")

  // Look for files that render "ENTER ARENA", "OPEN DOSSIER", or "DEDICATED ARENA PORTAL COMING SOON"
  if (
    txt.includes("ENTER ARENA") ||
    txt.includes("Enter Arena") ||
    txt.includes("DEDICATED ARENA PORTAL COMING SOON") ||
    txt.includes("PORTAL & REGISTRATION OPENING SOON")
  ) {
    let mod = txt
    // Pattern A: `getPortalConfig(ev.slug)` or `getPortalConfig(activeEvent.slug)` or `getPortalConfig(event.slug)`
    mod = mod.replace(
      /(?<!\|\|\s*)getPortalConfig\(([a-zA-Z0-9_.]+)\)(?!\s*\|\|\s*\1\s*===\s*["']codethon["'])/g,
      (full, arg) => {
        // Only patch boolean checks like `Boolean(getPortalConfig(x))` or `const hasPortal = !!getPortalConfig(x)` or `hasPortal`
        return full
      },
    )
    // Safe targeted boolean checks:
    const patterns = [
      [/Boolean\(\s*getPortalConfig\(([^)]+)\)\s*\)/g, 'Boolean(getPortalConfig($1) || $1 === "codethon")'],
      [/!!\s*getPortalConfig\(([^)]+)\)/g, '(Boolean(getPortalConfig($1)) || $1 === "codethon")'],
      [/\b([a-zA-Z0-9_.]+)\.slug\s*===\s*["']robo-wars["']/g, '($1.slug === "robo-wars" || $1.slug === "codethon")'],
      [/\bslug\s*===\s*["']robo-wars["']/g, '(slug === "robo-wars" || slug === "codethon")'],
    ]
    for (const [rx, rep] of patterns) {
      if (rx.test(mod) && !mod.includes('"codethon"')) {
        mod = mod.replace(rx, rep)
      }
    }
    if (mod !== txt) {
      backupAndReset(fp)
      fs.writeFileSync(fp, mod, "utf8")
      report.push(`Enabled live Code-A-Thon portal button in ${rel}`)
      if (txt.includes("OPEN DOSSIER")) linkedPosterArc = true
      if (txt.includes("PORTAL COMING SOON") || txt.includes("OPENING SOON")) linkedDossier = true
    } else if (txt.includes("PORTAL COMING SOON") || txt.includes("OPEN DOSSIER")) {
      console.log(`\n--- Diagnostic (${rel}) lines mentioning portal/arena/dossier ---`)
      txt.split("\n").forEach((ln, i) => {
        if (/portal|arena|dossier|robo-wars|codethon|COMING SOON|OPENING SOON/i.test(ln)) {
          console.log(`  L${i + 1}: ${ln}`)
        }
      })
    }
  }
}

// -----------------------------------------------------------------------------
// 4. DIAGNOSTIC FOR PART 2: Print main-site SiteExperience.tsx beat structure
//    so Part 2 can fix main-site text visibility + Act 02 scroll pacing cleanly!
// -----------------------------------------------------------------------------
const siteExpPath = path.join(ROOT, "src", "components", "site", "SiteExperience.tsx")
if (fs.existsSync(siteExpPath)) {
  const se = fs.readFileSync(siteExpPath, "utf8")
  console.log("\n=== PART 2 DIAGNOSTIC: SiteExperience.tsx beat/scroll lines ===")
  se.split("\n").forEach((ln, i) => {
    if (/data-beat|data-frame|min-h-|h-\[|svh|vh|battleground|Six arenas|event horizon|Mission Briefing|opacity/i.test(ln)) {
      console.log(`  L${i + 1}: ${ln.trim().slice(0, 120)}`)
    }
  })
}

console.log("\n=== PART 1 POLISH REPORT ===")
for (const r of report) console.log("  [OK]", r)
if (!linkedPosterArc) console.log("  [INFO] Poster Arc link check: see diagnostic lines above.")
if (!linkedDossier) console.log("  [INFO] Event Dossier link check: see diagnostic lines above.")
console.log("")

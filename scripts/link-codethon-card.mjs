#!/usr/bin/env node
/**
 * Safely checks src/config/portals.ts & src/components/site/ for where Robo Wars
 * gets an active portal button on the Poster Arc, and links `codethon` cleanly.
 * Backs up any touched file to _backup_codethon_card/.
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const BAK_DIR = path.join(ROOT, "_backup_codethon_card")

function backupOnce(fp) {
  const rel = path.relative(ROOT, fp)
  const bak = path.join(BAK_DIR, rel)
  if (!fs.existsSync(bak)) {
    fs.mkdirSync(path.dirname(bak), { recursive: true })
    fs.copyFileSync(fp, bak)
  } else {
    fs.copyFileSync(bak, fp)
  }
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === "dist" || ent.name.startsWith("_backup")) continue
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(ent.name)) out.push(p)
  }
  return out
}

const hits = []
for (const fp of walk(path.join(ROOT, "src"))) {
  const txt = fs.readFileSync(fp, "utf8")
  if (txt.includes("OPEN DOSSIER") || txt.includes("hasPortal") || txt.includes("isPortalAvailable")) {
    hits.push(path.relative(ROOT, fp))
  }
}

console.log("\n=== POSTER ARC LINK DIAGNOSTIC ===")
for (const h of hits) {
  console.log("  Found Poster Arc / portal-link file:", h)
  const fp = path.join(ROOT, h)
  const txt = fs.readFileSync(fp, "utf8")
  // Safe targeted check: if `hasPortal` checks `getPortalConfig(ev.slug)` or `ev.slug === "robo-wars"`
  if (txt.includes("getPortalConfig(") && !txt.includes('"codethon"')) {
    backupOnce(fp)
    const updated = txt.replace(
      /Boolean\(\s*getPortalConfig\(([^)]+)\)\s*\)/g,
      'Boolean(getPortalConfig($1) || $1 === "codethon")',
    )
    if (updated !== txt) {
      fs.writeFileSync(fp, updated, "utf8")
      console.log("  [OK] Enabled live portal navigation for 'codethon' in", h)
      continue
    }
  }
  // Check `hasPortal(slug)` helper in src/config/portals.ts
  if (h.replace(/\\/g, "/") === "src/config/portals.ts") {
    if (txt.includes("export function hasPortal") && !txt.includes('"codethon"')) {
      backupOnce(fp)
      const updated = txt.replace(
        /return\s+Boolean\(([^;]+)\)/,
        'if (slug === "codethon") return true\n  return Boolean($1)',
      )
      if (updated !== txt) {
        fs.writeFileSync(fp, updated, "utf8")
        console.log("  [OK] Enabled hasPortal('codethon') in src/config/portals.ts")
        continue
      }
    }
  }
}
console.log("")

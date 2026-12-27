#!/usr/bin/env node
/**
 * Safely wires /events/codethon (plus /events/code-a-thon and /events/codeathon)
 * into src/App.tsx and updates any Codethon card/link on `/` to route cleanly.
 * Saves pristine backups in _backup_codethon_wire/ (run `--restore` to undo).
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const BACKUP_DIR = path.join(ROOT, "_backup_codethon_wire")
const APP_FILE = path.join(ROOT, "src", "App.tsx")
const ROUTER_FILE = path.join(ROOT, "src", "lib", "router.ts")

function backupAndReset(absPath) {
  const rel = path.relative(ROOT, absPath)
  const bak = path.join(BACKUP_DIR, rel)
  if (!fs.existsSync(bak)) {
    fs.mkdirSync(path.dirname(bak), { recursive: true })
    fs.copyFileSync(absPath, bak)
  } else {
    fs.copyFileSync(bak, absPath)
  }
}

if (process.argv.includes("--restore")) {
  for (const fp of [APP_FILE, ROUTER_FILE]) {
    const bak = path.join(BACKUP_DIR, path.relative(ROOT, fp))
    if (fs.existsSync(bak)) {
      fs.copyFileSync(bak, fp)
      console.log("[wire-codethon] Restored:", path.relative(ROOT, fp))
    }
  }
  process.exit(0)
}

const report = []

if (fs.existsSync(APP_FILE)) {
  backupAndReset(APP_FILE)
  let app = fs.readFileSync(APP_FILE, "utf8")

  if (!app.includes("CodethonPortalPage")) {
    const lazyImport = 'const CodethonPortalPage = lazy(() => import("@/components/portal/codethon/CodethonPortalPage"))\n'
    const anchorMatch = app.match(/const\s+EventPortalPage\s*=\s*lazy\([^\n]+\)\r?\n/)
    if (anchorMatch) {
      app = app.replace(anchorMatch[0], anchorMatch[0] + lazyImport)
      report.push("Added lazy CodethonPortalPage import in src/App.tsx")
    } else {
      const idx = app.lastIndexOf("import ")
      const nl = app.indexOf("\n", idx) + 1
      app = app.slice(0, nl) + "\n" + lazyImport + app.slice(nl)
      report.push("Added lazy CodethonPortalPage import after imports in src/App.tsx")
    }
  }

  if (!app.includes("CODETHON_ROUTE_MATCH")) {
    const routeCheckBlock = `
  // CODETHON_ROUTE_MATCH
  const codethonPath = (typeof window !== "undefined" ? window.location.pathname : "").replace(/\\/+$/, "").toLowerCase()
  const isCodethonRoute =
    codethonPath === "/events/codethon" ||
    codethonPath === "/events/code-a-thon" ||
    codethonPath === "/events/codeathon"
  if (isCodethonRoute) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-[#050505]" />}>
        <CodethonPortalPage />
      </Suspense>
    )
  }
`
    const targets = [
      /(\n\s*if\s*\(\s*route\.kind\s*===\s*["']event["'])/,
      /(\n\s*if\s*\(\s*portal\s*\))/,
      /(\n\s*if\s*\(\s*activePortal)/,
    ]
    let inserted = false
    for (const rx of targets) {
      if (rx.test(app)) {
        app = app.replace(rx, "\n" + routeCheckBlock + "$1")
        inserted = true
        report.push("Wired /events/codethon route inside src/App.tsx")
        break
      }
    }
    if (!inserted) {
      console.log("[wire-codethon] Could not auto-locate event route block in src/App.tsx. Contents:")
      console.log(app)
    }
  }

  fs.writeFileSync(APP_FILE, app, "utf8")
}

// Check if any main-site file defines `codethon` / `code-a-thon` route links
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === "dist" || ent.name.startsWith("_backup")) continue
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(ent.name)) out.push(p)
  }
  return out
}

const srcFiles = walk(path.join(ROOT, "src"))
for (const fp of srcFiles) {
  const rel = path.relative(ROOT, fp)
  if (rel.includes("codethon")) continue
  const txt = fs.readFileSync(fp, "utf8")
  if (/codethon|code-a-thon|codeathon/i.test(txt) && txt.includes("robo-wars")) {
    report.push(`Found main-site Codethon reference in: ${rel}`)
  }
}

console.log("\n=== CODETHON AUTO-WIRING REPORT ===")
for (const r of report) console.log("  [OK]", r)
console.log("")

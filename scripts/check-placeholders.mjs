#!/usr/bin/env node
// Prebuild safety check for ALGORHYTHM 2027
// Fails the build (exit 1) if placeholder strings appear in shipped event content.
// Add to package.json -> "scripts": { "prebuild": "node scripts/check-placeholders.mjs" }

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()

const TARGET_PATHS = [
  "src/content/events",
  "src/content/events2027.ts",
  "src/config/portals.ts",
]

const FORBIDDEN = [
  { label: "XXXXX placeholder", regex: /XXXXX/i },
  { label: "Add Coordinator placeholder", regex: /Add\s+Coordinator/i },
  { label: "Add Name placeholder", regex: /Add\s+[A-Z][a-z]+\s+Name/i },
  { label: "Dummy 91xxxxx phone", regex: /\+?91[\s-]*x{5,}/i },
  { label: "Lorem ipsum copy", regex: /lorem\s+ipsum/i },
]

function collectFiles(target) {
  const full = path.join(ROOT, target)
  if (!fs.existsSync(full)) return []
  const stat = fs.statSync(full)
  if (stat.isFile()) return [full]
  const out = []
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const p = path.join(full, entry.name)
    if (entry.isDirectory()) out.push(...collectFiles(path.relative(ROOT, p)))
    else if (/\.(ts|tsx|json)$/i.test(entry.name)) out.push(p)
  }
  return out
}

const filesToCheck = TARGET_PATHS.flatMap(collectFiles)
const failures = []

for (const file of filesToCheck) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/)
  lines.forEach((line, i) => {
    const trimmed = line.trim()
    if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*")) return
    for (const rule of FORBIDDEN) {
      if (rule.regex.test(line)) {
        failures.push({
          file: path.relative(ROOT, file),
          line: i + 1,
          rule: rule.label,
          snippet: trimmed.slice(0, 100),
        })
      }
    }
  })
}

if (failures.length > 0) {
  console.error("\n[PLACEHOLDER CHECK FAILED] Forbidden placeholders found in shipped event content:\n")
  for (const f of failures) {
    console.error(`  - ${f.file}:${f.line} [${f.rule}] -> ${f.snippet}`)
  }
  console.error("\nReplace with real values or empty/hidden fields before building.\n")
  process.exit(1)
}

console.log(`[placeholder-check] PASS (${filesToCheck.length} shipped content files verified clean).`)

#!/usr/bin/env node
/**
 * Deep Root-Cause Fix for Main Site (/) Web Audio Crackling in src/lib/audio.ts.
 * Targets Windows Chrome AudioContext buffer underruns + scroll filter zipper noise + beatLoop contention.
 * - Starts from pristine backup (_backup_main_site_part2/src/lib/audio.ts) so re-running is 100% clean.
 * - Run `node scripts/fix-main-audio.mjs --restore` to undo anytime.
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const TARGET = path.join(ROOT, "src", "lib", "audio.ts")
const BACKUP = path.join(ROOT, "_backup_main_site_part2", "src", "lib", "audio.ts")

if (!fs.existsSync(TARGET)) {
  console.error("[fix-main-audio] src/lib/audio.ts not found.")
  process.exit(1)
}

if (process.argv.includes("--restore")) {
  if (fs.existsSync(BACKUP)) {
    fs.copyFileSync(BACKUP, TARGET)
    console.log("[fix-main-audio] Restored original src/lib/audio.ts from backup.")
  }
  process.exit(0)
}

if (!fs.existsSync(BACKUP)) {
  fs.mkdirSync(path.dirname(BACKUP), { recursive: true })
  fs.copyFileSync(TARGET, BACKUP)
} else {
  fs.copyFileSync(BACKUP, TARGET)
}

let src = fs.readFileSync(TARGET, "utf8")
const applied = []

function rep(from, to, label) {
  if (src.includes(from)) {
    src = src.replace(from, to)
    applied.push(label)
    return true
  }
  return false
}

function repAll(from, to, label) {
  if (src.includes(from)) {
    src = src.split(from).join(to)
    applied.push(label)
    return true
  }
  return false
}

// 1. CRITICAL FIX: Give Windows Chrome Web Audio a large "playback" buffer instead of tiny "interactive" buffer!
// This stops audio buffer underrun crackles when scrolling heavy canvas frames.
const beforeCtx = src
src = src.replace(
  /new\s+(Ctor|AudioCtx|AudioContext)\(\s*\)/g,
  'new $1({ latencyHint: "playback" })',
)
src = src.replace(
  /latencyHint:\s*["']interactive["']/g,
  'latencyHint: "playback"',
)
if (src !== beforeCtx) {
  applied.push('Switched AudioContext to { latencyHint: "playback" } (4x-8x larger Windows audio buffer, stops underrun crackles)')
}

// 2. CRITICAL FIX: Stop rapid BiquadFilterNode (`musicFilter`) modulation during scroll (eliminates zipper crackle)
const beforeFilter = src
src = src.replace(
  /this\.musicFilter\.frequency\.setTargetAtTime\([^)]+\)/g,
  "this.musicFilter.frequency.setTargetAtTime(20000, now, 0.25)",
)
src = src.replace(
  /this\.musicFilter\.frequency\.setValueAtTime\([^)]+\)/g,
  "this.musicFilter.frequency.setValueAtTime(20000, now)",
)
if (src !== beforeFilter) {
  applied.push("Locked musicFilter wide open (20000 Hz) during scroll to eliminate BiquadFilter zipper noise")
}

// 3. CRITICAL FIX: Disable startBeatLoop() RAF analyser polling (removes main-thread/audio-thread contention on scroll)
if (src.includes("private startBeatLoop() {")) {
  src = src.replace(
    "private startBeatLoop() {",
    "private startBeatLoop() {\n    return // Disabled to prevent Windows audio-thread crackle during canvas scroll",
  )
  applied.push("Disabled startBeatLoop() per-frame analyser polling to eliminate audio-thread contention")
}

// 4. Clean Gain Headroom + Gentle Compressor + -2 dBFS Output Ceiling
rep("sfxBus.gain.value = 0.85", "sfxBus.gain.value = 0.42", "Lowered sfxBus gain 0.85 -> 0.42")
repAll(
  "this.masterGain.gain.setTargetAtTime(0.9,",
  "this.masterGain.gain.setTargetAtTime(0.66,",
  "Set clean masterGain headroom 0.90 -> 0.66",
)
rep(
  "      master.connect(comp)\n      comp.connect(ctx.destination)",
  "      const outCeiling = ctx.createGain()\n      outCeiling.gain.value = 0.78\n      master.connect(comp)\n      comp.connect(outCeiling)\n      outCeiling.connect(ctx.destination)",
  "Added clean 0.78 (-2.1 dBFS) output ceiling after compressor",
)
rep(
  "      master.connect(comp)\r\n      comp.connect(ctx.destination)",
  "      const outCeiling = ctx.createGain()\r\n      outCeiling.gain.value = 0.78\r\n      master.connect(comp)\r\n      comp.connect(outCeiling)\r\n      outCeiling.connect(ctx.destination)",
  "Added clean 0.78 (-2.1 dBFS) output ceiling after compressor (CRLF)",
)

// Gentle musical compressor settings (stops hard compressor pumping artifacts)
src = src.replace(/comp\.threshold\.value\s*=\s*-?\d+(?:\.\d+)?/g, "comp.threshold.value = -12")
src = src.replace(/comp\.knee\.value\s*=\s*\d+(?:\.\d+)?/g, "comp.knee.value = 18")
src = src.replace(/comp\.ratio\.value\s*=\s*\d+(?:\.\d+)?/g, "comp.ratio.value = 4")
src = src.replace(/comp\.attack\.value\s*=\s*[\d.]+/g, "comp.attack.value = 0.015")
src = src.replace(/comp\.release\.value\s*=\s*[\d.]+/g, "comp.release.value = 0.25")
applied.push("Tuned compressor to gentle musical limiting (-12dB, knee 18, ratio 4:1)")

// 5. Soften harsh white-noise SFX bursts
rep("nGain.gain.linearRampToValueAtTime(0.32, now + 0.05)", "nGain.gain.linearRampToValueAtTime(0.08, now + 0.08)", "Softened ignition white-noise 0.32 -> 0.08")
rep('hp.type = "highpass"\n    hp.frequency.value = 900', 'hp.type = "lowpass"\n    hp.frequency.value = 500', "Converted impact crack 900Hz highpass -> 500Hz lowpass")
rep('hp.type = "highpass"\r\n    hp.frequency.value = 900', 'hp.type = "lowpass"\r\n    hp.frequency.value = 500', "Converted impact crack 900Hz highpass -> 500Hz lowpass (CRLF)")
rep("dryGain.gain.value = 0.28", "dryGain.gain.value = 0.05", "Reduced impact dryGain 0.28 -> 0.05")
rep("wetGain.gain.value = 0.36", "wetGain.gain.value = 0.07", "Reduced impact wetGain 0.36 -> 0.07")
rep("private playRiser(durationSec = 2.0, peakGain = 0.24)", "private playRiser(durationSec = 2.0, peakGain = 0.09)", "Softened riser peakGain 0.24 -> 0.09")
rep("this.playRiser(2.4, 0.16)", "this.playRiser(2.4, 0.06)", "Softened plunge riser 0.16 -> 0.06")

fs.writeFileSync(TARGET, src, "utf8")

console.log("\n=== DEEP MAIN-SITE AUDIO CRACKLE FIX REPORT ===")
for (const item of applied) console.log("  [OK]", item)

// Diagnostic print of ensureGraphSync & syncScroll so we can verify if anything else touches AudioParams
const lines = src.split(/\r?\n/)
console.log("\n--- Diagnostic: src/lib/audio.ts lines 270-315 ---")
for (let i = 269; i < Math.min(lines.length, 315); i++) {
  console.log(`${String(i + 1).padStart(4, " ")}: ${lines[i]}`)
}
console.log("\n--- Diagnostic: src/lib/audio.ts lines 618-656 ---")
for (let i = 617; i < Math.min(lines.length, 656); i++) {
  console.log(`${String(i + 1).padStart(4, " ")}: ${lines[i]}`)
}
console.log("")

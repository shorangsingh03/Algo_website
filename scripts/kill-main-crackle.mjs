#!/usr/bin/env node
/**
 * Complete, TypeScript-safe crackle elimination for Main Site (/) src/lib/audio.ts.
 * - Restores pristine backup first so it is 100% clean & repeatable.
 * - Run `node scripts/kill-main-crackle.mjs --restore` to revert anytime.
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const TARGET = path.join(ROOT, "src", "lib", "audio.ts")
const BACKUP = path.join(ROOT, "_backup_main_site_part2", "src", "lib", "audio.ts")

if (!fs.existsSync(TARGET)) {
  console.error("[kill-main-crackle] src/lib/audio.ts not found.")
  process.exit(1)
}

if (process.argv.includes("--restore")) {
  if (fs.existsSync(BACKUP)) {
    fs.copyFileSync(BACKUP, TARGET)
    console.log("[kill-main-crackle] Restored original src/lib/audio.ts.")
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

// 1. Large Windows playback buffer on AudioContext
const beforeCtx = src
src = src.replace(/new\s+(Ctor|AudioCtx|AudioContext)\(\s*\)/g, 'new $1({ latencyHint: "playback" })')
src = src.replace(/latencyHint:\s*["']interactive["']/g, 'latencyHint: "playback"')
if (src !== beforeCtx) applied.push('AudioContext switched to { latencyHint: "playback" }')

// 2. Clean Direct Signal Path: bypass musicFilter, analyser, and DynamicsCompressorNode!
// (Stops BiquadFilter zippering, compressor pumping, and analyser lock contention on Windows!)
const oldGraphLF = `      musicBus.connect(musicFilter)
      musicFilter.connect(musicDuck)
      musicDuck.connect(analyser)
      analyser.connect(master)

      sfxBus.connect(master)
      master.connect(comp)
      comp.connect(ctx.destination)`

const newGraphLF = `      // Clean direct path (bypasses musicFilter/analyser/compressor to eliminate Windows crackles)
      musicBus.connect(musicDuck)
      musicDuck.connect(master)

      sfxBus.connect(master)
      const outCeiling = ctx.createGain()
      outCeiling.gain.value = 0.72
      master.connect(outCeiling)
      outCeiling.connect(ctx.destination)`

const oldGraphCRLF = oldGraphLF.replace(/\n/g, "\r\n")
const newGraphCRLF = newGraphLF.replace(/\n/g, "\r\n")

if (!rep(oldGraphLF, newGraphLF, "Bypassed musicFilter/analyser/compressor on main output (LF)")) {
  rep(oldGraphCRLF, newGraphCRLF, "Bypassed musicFilter/analyser/compressor on main output (CRLF)")
}

// 3. Conservative clean headroom on masterGain & sfxBus
rep("sfxBus.gain.value = 0.85", "sfxBus.gain.value = 0.35", "Lowered sfxBus gain 0.85 -> 0.35")
repAll(
  "this.masterGain.gain.setTargetAtTime(0.9,",
  "this.masterGain.gain.setTargetAtTime(0.62,",
  "Lowered masterGain target 0.90 -> 0.62",
)

// 4. Add deduplication fields (`lastTargetMusicGain`, `pendingCueId`) on SpaceAudioEngine
if (src.includes("private decodedCache = new Map<CueId, AudioBuffer>()")) {
  src = src.replace(
    "private decodedCache = new Map<CueId, AudioBuffer>()",
    "private decodedCache = new Map<CueId, AudioBuffer>()\n  private lastTargetMusicGain = -1\n  private pendingCueId: CueId | null = null",
  )
  applied.push("Added lastTargetMusicGain & pendingCueId guards")
}

// 5. Fix syncScroll: stop 60fps AudioParam spam, cap gain <= 0.68 (never 1.05!), guard duplicate cue transitions!
const oldSyncLF = `    const desiredCue = cueForFrame(frame)
    if (desiredCue !== this.activeCueId && !this.fallbackMode) {
      void this.transitionToCue(desiredCue, CROSSFADE_SEC, false)
    }`
const newSyncLF = `    const desiredCue = cueForFrame(frame)
    if (desiredCue !== this.activeCueId && desiredCue !== this.pendingCueId && !this.fallbackMode) {
      this.pendingCueId = desiredCue
      void this.transitionToCue(desiredCue, CROSSFADE_SEC, false).finally(() => {
        if (this.pendingCueId === desiredCue) this.pendingCueId = null
      })
    }`
if (!rep(oldSyncLF, newSyncLF, "Guarded transitionToCue against overlapping async calls during scroll (LF)")) {
  rep(oldSyncLF.replace(/\n/g, "\r\n"), newSyncLF.replace(/\n/g, "\r\n"), "Guarded transitionToCue against overlapping async calls during scroll (CRLF)")
}

const oldMixLF = `    const velNorm = Math.min(1, velocity / 6.5)
    const baseCutoff = inPeak ? 5400 : inFinale ? 1100 : 1650
    const targetCutoff = Math.min(12000, Math.max(400, baseCutoff + velNorm * 9200))
    this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.08)

    const targetMusicGain = inPeak ? 1.05 : inFinale ? 0.62 : 0.84
    this.musicBus.gain.setTargetAtTime(targetMusicGain, now, 0.28)`

const newMixLF = `    void velocity
    const targetMusicGain = inPeak ? 0.68 : inFinale ? 0.50 : 0.60
    if (Math.abs(targetMusicGain - this.lastTargetMusicGain) > 0.01) {
      this.lastTargetMusicGain = targetMusicGain
      this.musicBus.gain.setTargetAtTime(targetMusicGain, now, 0.35)
    }`

if (!rep(oldMixLF, newMixLF, "Removed 60fps musicFilter & musicBus AudioParam spam and capped gain <= 0.68 (LF)")) {
  rep(oldMixLF.replace(/\n/g, "\r\n"), newMixLF.replace(/\n/g, "\r\n"), "Removed 60fps musicFilter & musicBus AudioParam spam and capped gain <= 0.68 (CRLF)")
}

// 6. Silence ALL harsh raw white-noise buffers (Math.random() * 2 - 1) that sound like electric wire shocks!
const beforeWhite = src
// Replace any `Math.random() * 2 - 1` inside audio buffers with `0` (keeps clean sine sub-booms & ticks!)
src = src.replace(/Math\.random\(\)\s*\*\s*2\s*-\s*1/g, "0")
if (src !== beforeWhite) {
  applied.push("Silenced all raw Math.random()*2-1 white-noise buffers (eliminates electric wire shock/static SFX)")
}

// 7. Disable startBeatLoop() per-frame analyser polling
if (src.includes("private startBeatLoop() {")) {
  src = src.replace(
    "private startBeatLoop() {",
    "private startBeatLoop() {\n    return // Disabled to prevent Windows audio-thread crackles",
  )
  applied.push("Disabled startBeatLoop() RAF analyser loop")
}

fs.writeFileSync(TARGET, src, "utf8")

console.log("\n=== MAIN-SITE AUDIO CRACKLE KILL REPORT ===")
for (const item of applied) console.log("  [OK]", item)

// Diagnostic: inspect cue loading & fallbackMode (lines 345-445) in case raw MP3 itself has issues
const lines = src.split(/\r?\n/)
console.log("\n--- Diagnostic: src/lib/audio.ts lines 350-430 ---")
for (let i = 349; i < Math.min(lines.length, 430); i++) {
  console.log(`${String(i + 1).padStart(4, " ")}: ${lines[i]}`)
}
console.log("")

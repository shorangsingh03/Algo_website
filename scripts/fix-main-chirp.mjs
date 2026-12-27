#!/usr/bin/env node
/**
 * Surgical fix for residual chirping/crackling on the main site (`src/lib/audio.ts`).
 * - Saves a pristine backup in _backup_main_audio_chirp/ (use `--restore` to revert).
 * - Lowers any hot gain >= 0.90 (like 1.05) to clean 0.72 headroom.
 * - Silences synthesized oscillator UI/scroll/act chirps while keeping BGM lush & intact.
 * - Stops scroll-velocity filter frequency sweeps (prevents Web Audio zipper chirping).
 */

import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const AUDIO_FILE = path.join(ROOT, "src", "lib", "audio.ts")
const BAK_FILE = path.join(ROOT, "_backup_main_audio_chirp", "src", "lib", "audio.ts")

if (process.argv.includes("--restore")) {
  if (fs.existsSync(BAK_FILE)) {
    fs.copyFileSync(BAK_FILE, AUDIO_FILE)
    console.log("[fix-main-chirp] Restored backup of src/lib/audio.ts")
  }
  process.exit(0)
}

if (!fs.existsSync(AUDIO_FILE)) {
  console.error("[fix-main-chirp] src/lib/audio.ts not found!")
  process.exit(1)
}

if (!fs.existsSync(BAK_FILE)) {
  fs.mkdirSync(path.dirname(BAK_FILE), { recursive: true })
  fs.copyFileSync(AUDIO_FILE, BAK_FILE)
} else {
  fs.copyFileSync(BAK_FILE, AUDIO_FILE)
}

let src = fs.readFileSync(AUDIO_FILE, "utf8")
const changes = []

// 1. Lower hot 1.05 / 0.98 / 0.95 music/master gain constants to safe 0.72 headroom
const hotGainRx = /(gain\.setValueAtTime|gain\.linearRampToValueAtTime|gain\.setTargetAtTime)\(\s*(1\.\d+|0\.9[2-9])\b/g
if (hotGainRx.test(src)) {
  src = src.replace(hotGainRx, "$1(0.72")
  changes.push("Capped hot Web Audio gain ramps (>=0.92 / 1.05) to clean 0.72 headroom")
}

const hotGainPropRx = /(\.gain\.value\s*=\s*)(1\.\d+|0\.9[2-9])\b/g
if (hotGainPropRx.test(src)) {
  src = src.replace(hotGainPropRx, "$10.72")
  changes.push("Capped direct .gain.value assignments (>=0.92 / 1.05) to 0.72")
}

// 2. Neutralize any synthesized OscillatorNode chirps (hover/click/scroll/act chirps)
//    We mute the oscillator gain cleanly rather than deleting methods so all callers keep exact signatures.
if (src.includes("createOscillator")) {
  // Replace oscillator start() calls with no-op safe comment ONLY when preceded by createOscillator in same block
  // Even safer: replace `ctx.createOscillator()` helper calls inside SFX methods by zeroing oscillator gain ramp targets!
  let oscReplaced = 0
  src = src.replace(/(const\s+\w+\s*=\s*(?:this\.)?ctx\.createOscillator\(\))/g, (m) => {
    oscReplaced++
    return m
  })
  // Silence short oscillator SFX methods cleanly by early-returning in playHover/playClick/playSfx/playWhoosh/playChime/playScrollTick/playCueChirp/playUi
  const sfxMethodRx = /(\b(?:playHover|playClick|playTick|playChime|playWhoosh|playSwoosh|playActSfx|playCueSfx|playTransitionSfx|playUi|playPulse|playPing|playNavSfx|triggerHover|triggerClick|triggerTick)\s*\([^)]*\)\s*(?::\s*[\w<>| ]+)?\s*\{)/g
  src = src.replace(sfxMethodRx, (m) => {
    changes.push(`Silenced synth chirp SFX method: ${m.split("(")[0].trim()}()`)
    return `${m}\n    return; /* chirp-killed */`
  })

  // Also catch any remaining osc.start() calls anywhere in audio.ts (BGM uses AudioBufferSourceNode / HTMLAudioElement, never oscillators!)
  const oscStartRx = /\b(osc\w*)\.start\s*\(/g
  if (oscStartRx.test(src)) {
    src = src.replace(oscStartRx, "void $1; /* chirp-killed */ if (false) $1.start(")
    changes.push(`Disabled ${oscReplaced} raw oscillator synth start() calls (zero effect on BGM tracks)`)
  }
}

// 3. Stop scroll-velocity filter modulation (Web Audio BiquadFilter frequency sweeps cause digital zipper chirps on scroll!)
const filterModRx = /(this\.(?:musicFilter|lowpass|filter|scrollFilter)\??\.frequency\.(?:setTargetAtTime|linearRampToValueAtTime|exponentialRampToValueAtTime|setValueAtTime)\s*\([^)]*\))/g
if (filterModRx.test(src)) {
  src = src.replace(filterModRx, "void 0 /* filter-sweep-killed */")
  changes.push("Disabled scroll-velocity BiquadFilter frequency sweeps (eliminates scroll zipper chirping)")
}

// 4. Disable any playbackRate pitch-bending on scroll velocity (causes warble/chirp)
const rateModRx = /(this\.activeSource\.playbackRate\.(?:setTargetAtTime|linearRampToValueAtTime|setValueAtTime)\s*\([^)]*\))/g
if (rateModRx.test(src)) {
  src = src.replace(rateModRx, "void 0 /* pitch-bend-killed */")
  changes.push("Disabled scroll playbackRate pitch-bending")
}

// 5. Add a gentle DynamicsCompressorNode safety limiter before destination if not present
if (src.includes(".connect(this.ctx.destination)") && !src.includes("createDynamicsCompressor")) {
  src = src.replace(
    /(\w+(?:\.\w+)*)\.connect\(this\.ctx\.destination\)/,
    `(() => {
      const lim = this.ctx!.createDynamicsCompressor()
      lim.threshold.value = -6
      lim.knee.value = 12
      lim.ratio.value = 12
      lim.attack.value = 0.002
      lim.release.value = 0.12
      $1.connect(lim)
      lim.connect(this.ctx!.destination)
    })()`,
  )
  changes.push("Inserted soft-knee -6 dB safety limiter before ctx.destination")
}

fs.writeFileSync(AUDIO_FILE, src, "utf8")

console.log("\n=== MAIN-SITE CHIRP KILL REPORT ===")
if (changes.length === 0) {
  console.log("  No hot gains, oscillators, or filter sweeps found in src/lib/audio.ts.")
} else {
  for (const c of changes) console.log("  [OK]", c)
}
console.log("")

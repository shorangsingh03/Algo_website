// SINGLE BEAT TIMING CONTRACT — ALGORHYTHM 2027
// Drives per-beat speed limiting (maxFrameRate), minimum dwell (minDwellMs),
// timed flash envelopes (flashAtMs / flashMs), sound hooks, and displayed-frame UI windows (uiIn / uiOut).
// Live-editable via the `~` Debug Overlay ("Copy beats.ts" exports your tuned values back here).

export type BeatSoundCue = "plunge" | "legacy" | "hyperjump" | "impact"
export type BeatFlashKind = "hyperjump" | "factions" | "impact"

export interface BeatConfig {
  id: string
  label: string
  startFrame: number
  endFrame: number
  /** Minimum dwell time (ms) before the next beat can begin when advancing forward (0 = uncapped) */
  minDwellMs: number
  /** Maximum displayed frame advance rate (frames/sec) inside this beat */
  maxFrameRate: number
  /** Milliseconds after entering this beat to fire the flash envelope (optional) */
  flashAtMs?: number
  /** Total flash duration in ms (rise 80ms + peak <=120ms + soft decay 400ms) */
  flashMs?: number
  flashKind?: BeatFlashKind
  /** Sound hook fired once on beat entry (or at flashAtMs for impact) */
  soundCue?: BeatSoundCue
  /** Displayed frame where beat UI enters */
  uiIn: number
  /** Displayed frame where beat UI exits */
  uiOut: number
}

export const INITIAL_BEATS: BeatConfig[] = [
  {
    id: "hero",
    label: "I · Prologue & Hero",
    startFrame: 0,
    endFrame: 72,
    minDwellMs: 0,
    maxFrameRate: 36,
    uiIn: 0,
    uiOut: 72,
  },
  {
    id: "about",
    label: "II · Mission Briefing",
    startFrame: 72,
    endFrame: 112,
    minDwellMs: 3600,
    maxFrameRate: 11,
    uiIn: 72,
    uiOut: 110,
  },
  {
    id: "plunge",
    label: "II · Black Hole Plunge",
    startFrame: 112,
    endFrame: 130,
    minDwellMs: 4500,
    maxFrameRate: 4.5,
    soundCue: "plunge",
    uiIn: 130,
    uiOut: 130,
  },
  {
    id: "horizon_line",
    label: "II · Where Gravity Bends",
    startFrame: 130,
    endFrame: 142,
    minDwellMs: 2000,
    maxFrameRate: 6.5,
    uiIn: 130,
    uiOut: 141,
  },
  {
    id: "legacy",
    label: "III · Legacy Ship & Card",
    startFrame: 142,
    endFrame: 176,
    minDwellMs: 5000,
    maxFrameRate: 7.2,
    soundCue: "legacy",
    uiIn: 150,
    uiOut: 173,
  },
  {
    id: "hyperjump",
    label: "III · Hyperjump",
    startFrame: 176,
    endFrame: 198,
    minDwellMs: 3000,
    maxFrameRate: 7.8,
    flashAtMs: 2550,
    flashMs: 560,
    flashKind: "hyperjump",
    soundCue: "hyperjump",
    uiIn: 176,
    uiOut: 196,
  },
  {
    id: "factions",
    label: "III · Allegiance",
    startFrame: 198,
    endFrame: 218,
    minDwellMs: 4200,
    maxFrameRate: 6.5,
    flashAtMs: 3750,
    flashMs: 540,
    flashKind: "factions",
    uiIn: 198,
    uiOut: 212,
  },
  {
    id: "window",
    label: "IV · Observation Window",
    startFrame: 218,
    endFrame: 252,
    minDwellMs: 3500,
    maxFrameRate: 10,
    uiIn: 223,
    uiOut: 247,
  },
  {
    id: "poster_arc",
    label: "IV · Poster Arc",
    startFrame: 252,
    endFrame: 294,
    minDwellMs: 0,
    maxFrameRate: 120,
    uiIn: 252,
    uiOut: 294,
  },
  {
    id: "impact",
    label: "V · Core Impact",
    startFrame: 294,
    endFrame: 324,
    minDwellMs: 4000,
    maxFrameRate: 7.8,
    flashAtMs: 140,
    flashMs: 600,
    flashKind: "impact",
    soundCue: "impact",
    uiIn: 300,
    uiOut: 322,
  },
  {
    id: "manifest",
    label: "V · Launch Manifest",
    startFrame: 324,
    endFrame: 352,
    minDwellMs: 3500,
    maxFrameRate: 9,
    uiIn: 324,
    uiOut: 352,
  },
  {
    id: "gallery",
    label: "V · Arena Archive",
    startFrame: 352,
    endFrame: 374,
    minDwellMs: 4000,
    maxFrameRate: 6,
    uiIn: 352,
    uiOut: 374,
  },
  {
    id: "credits",
    label: "VI · Closing Credits",
    startFrame: 374,
    endFrame: 398,
    minDwellMs: 5000,
    maxFrameRate: 5.5,
    uiIn: 374,
    uiOut: 398,
  },
  {
    id: "faq_cta",
    label: "VI · FAQ & Final CTA",
    startFrame: 398,
    endFrame: 423,
    minDwellMs: 0,
    maxFrameRate: 120,
    uiIn: 398,
    uiOut: 423,
  },
]

// Live mutable beat array used by FrameBackdrop & the `~` Debug Overlay
let liveBeats: BeatConfig[] = INITIAL_BEATS.map((b) => ({ ...b }))
const beatChangeListeners = new Set<() => void>()

export function getBeats(): readonly BeatConfig[] {
  return liveBeats
}

export function getBeatForFrame(frame: number): BeatConfig {
  const f = Math.max(0, Math.min(423, frame))
  for (let i = 0; i < liveBeats.length; i++) {
    const b = liveBeats[i]
    if (f >= b.startFrame && (f < b.endFrame || i === liveBeats.length - 1)) {
      return b
    }
  }
  return liveBeats[liveBeats.length - 1]
}

export function getBeatById(id: string): BeatConfig | undefined {
  return liveBeats.find((b) => b.id === id)
}

export function updateBeatTiming(
  id: string,
  patch: Partial<Pick<BeatConfig, "minDwellMs" | "maxFrameRate">>,
) {
  liveBeats = liveBeats.map((b) => {
    if (b.id !== id) return b
    return {
      ...b,
      minDwellMs:
        patch.minDwellMs !== undefined
          ? Math.max(0, Math.round(patch.minDwellMs))
          : b.minDwellMs,
      maxFrameRate:
        patch.maxFrameRate !== undefined
          ? Math.max(1, Math.min(120, Number(patch.maxFrameRate.toFixed(1))))
          : b.maxFrameRate,
    }
  })
  for (const fn of beatChangeListeners) fn()
}

export function resetBeats() {
  liveBeats = INITIAL_BEATS.map((b) => ({ ...b }))
  for (const fn of beatChangeListeners) fn()
}

export function subscribeBeatConfig(fn: () => void): () => void {
  beatChangeListeners.add(fn)
  return () => {
    beatChangeListeners.delete(fn)
  }
}

/** Generates a complete, clean TypeScript snippet for src/config/beats.ts INITIAL_BEATS */
export function exportBeatsTs(): string {
  const body = liveBeats
    .map((b) => {
      const lines = [
        `  {`,
        `    id: ${JSON.stringify(b.id)},`,
        `    label: ${JSON.stringify(b.label)},`,
        `    startFrame: ${b.startFrame},`,
        `    endFrame: ${b.endFrame},`,
        `    minDwellMs: ${b.minDwellMs},`,
        `    maxFrameRate: ${b.maxFrameRate},`,
      ]
      if (b.flashAtMs !== undefined) lines.push(`    flashAtMs: ${b.flashAtMs},`)
      if (b.flashMs !== undefined) lines.push(`    flashMs: ${b.flashMs},`)
      if (b.flashKind !== undefined) lines.push(`    flashKind: ${JSON.stringify(b.flashKind)},`)
      if (b.soundCue !== undefined) lines.push(`    soundCue: ${JSON.stringify(b.soundCue)},`)
      lines.push(`    uiIn: ${b.uiIn},`)
      lines.push(`    uiOut: ${b.uiOut},`)
      lines.push(`  }`)
      return lines.join("\n")
    })
    .join(",\n")

  return `export const INITIAL_BEATS: BeatConfig[] = [\n${body},\n]`
}

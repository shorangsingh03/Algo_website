// SINGLE BEAT TIMING, SAFE-ZONE & SYNC CONTRACT — ALGORHYTHM 2027
// Timing comes from scroll runway heights (RUNWAY_HEIGHTS), NOT from time-based throttling.
// Every behaviour change sits behind a flag here so anything can be switched back cleanly.

export type BeatSoundCue = "plunge" | "legacy" | "hyperjump" | "impact"
export type BeatFlashKind = "hyperjump" | "factions" | "impact"
export type BeatLimiterMode = "off" | "lag-clamped"
export type SafeZone =
  | "left"
  | "right"
  | "top"
  | "bottom"
  | "center"
  | "top-left"
  | "bottom-left"

/** Feature flags (flip here to roll back any repair behaviour without touching components) */
export const BEAT_LIMITER_MODE: BeatLimiterMode = "off"
export const FILM_READY_GATING_ENABLED = true
export const SINGLE_TEXT_LAYER_ENABLED = true
export const ADAPTIVE_SCRIM_ENABLED = true
export const NAV_CLEARANCE_ENABLED = true
export const MAX_LAG_FRAMES_DESKTOP = 10
export const MAX_LAG_FRAMES_MOBILE = 8
export const BEAT_EFFECT_COOLDOWN_MS = 1500

/** Scroll runway heights calibrated for ~55svh/s (600px/s on 1080p) relaxed scroll */
export const RUNWAY_HEIGHTS = {
  about: "220svh",
  plunge: "250svh",
  horizon_line: "110svh",
  legacy: "280svh",
  hyperjump: "170svh",
  factions: "250svh",
  window: "195svh",
  poster_arc: "330svh",
  impact: "220svh",
  manifest: "195svh",
  gallery: "220svh",
  credits: "280svh",
} as const

export interface BeatConfig {
  id: string
  label: string
  sectionId: string
  startFrame: number
  endFrame: number
  /** Clear dark safe zone on desktop footage */
  safeZone: SafeZone
  /** Portrait-aware safe zone on phone footage */
  mobileSafeZone: SafeZone
  /** Minimum dwell time (ms) used ONLY when BEAT_LIMITER_MODE === 'lag-clamped' */
  minDwellMs: number
  /** Maximum displayed frame advance rate (fps) used ONLY when BEAT_LIMITER_MODE === 'lag-clamped' */
  maxFrameRate: number
  /** Optional frame where beat flash triggers when crossed moving forward */
  flashFrame?: number
  flashAtMs?: number
  flashMs?: number
  flashKind?: BeatFlashKind
  /** Sound hook fired once per forward pass on crossing startFrame (with 1.5s cooldown) */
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
    sectionId: "top",
    startFrame: 0,
    endFrame: 72,
    safeZone: "left",
    mobileSafeZone: "bottom",
    minDwellMs: 0,
    maxFrameRate: 36,
    uiIn: 0,
    uiOut: 72,
  },
  {
    id: "about",
    label: "II · Mission Briefing",
    sectionId: "about",
    startFrame: 72,
    endFrame: 112,
    safeZone: "left",
    mobileSafeZone: "center",
    minDwellMs: 3600,
    maxFrameRate: 11,
    uiIn: 72,
    uiOut: 110,
  },
  {
    id: "plunge",
    label: "II · Black Hole Plunge",
    sectionId: "horizon-dive",
    startFrame: 112,
    endFrame: 130,
    safeZone: "bottom",
    mobileSafeZone: "bottom",
    minDwellMs: 4500,
    maxFrameRate: 4.5,
    soundCue: "plunge",
    uiIn: 130,
    uiOut: 130,
  },
  {
    id: "horizon_line",
    label: "II · Where Gravity Bends",
    sectionId: "horizon-dive",
    startFrame: 130,
    endFrame: 142,
    safeZone: "bottom",
    mobileSafeZone: "bottom",
    minDwellMs: 2000,
    maxFrameRate: 6.5,
    uiIn: 130,
    uiOut: 141,
  },
  {
    id: "legacy",
    label: "III · Legacy Ship & Card",
    sectionId: "legacy-bridge",
    startFrame: 142,
    endFrame: 176,
    safeZone: "top",
    mobileSafeZone: "top",
    minDwellMs: 5000,
    maxFrameRate: 7.2,
    soundCue: "legacy",
    uiIn: 142,
    uiOut: 174,
  },
  {
    id: "hyperjump",
    label: "III · Hyperjump",
    sectionId: "legacy-bridge",
    startFrame: 176,
    endFrame: 198,
    safeZone: "center",
    mobileSafeZone: "center",
    minDwellMs: 3000,
    maxFrameRate: 7.8,
    flashFrame: 192,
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
    sectionId: "factions",
    startFrame: 198,
    endFrame: 218,
    safeZone: "center",
    mobileSafeZone: "center",
    minDwellMs: 4200,
    maxFrameRate: 6.5,
    flashFrame: 214,
    flashAtMs: 3750,
    flashMs: 540,
    flashKind: "factions",
    uiIn: 198,
    uiOut: 213,
  },
  {
    id: "window",
    label: "IV · Observation Window",
    sectionId: "window-view",
    startFrame: 218,
    endFrame: 252,
    safeZone: "top-left",
    mobileSafeZone: "top",
    minDwellMs: 3500,
    maxFrameRate: 10,
    uiIn: 222,
    uiOut: 248,
  },
  {
    id: "poster_arc",
    label: "IV · Poster Arc",
    sectionId: "events",
    startFrame: 252,
    endFrame: 294,
    safeZone: "bottom",
    mobileSafeZone: "bottom",
    minDwellMs: 0,
    maxFrameRate: 120,
    uiIn: 252,
    uiOut: 294,
  },
  {
    id: "impact",
    label: "V · Core Impact",
    sectionId: "core-impact",
    startFrame: 294,
    endFrame: 324,
    safeZone: "center",
    mobileSafeZone: "top",
    minDwellMs: 4000,
    maxFrameRate: 7.8,
    flashFrame: 295,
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
    sectionId: "schedule",
    startFrame: 324,
    endFrame: 352,
    safeZone: "center",
    mobileSafeZone: "center",
    minDwellMs: 3500,
    maxFrameRate: 9,
    uiIn: 324,
    uiOut: 352,
  },
  {
    id: "gallery",
    label: "V · Arena Archive",
    sectionId: "gallery",
    startFrame: 352,
    endFrame: 374,
    safeZone: "top",
    mobileSafeZone: "top",
    minDwellMs: 4000,
    maxFrameRate: 6,
    uiIn: 352,
    uiOut: 374,
  },
  {
    id: "credits",
    label: "VI · Closing Credits",
    sectionId: "committee",
    startFrame: 374,
    endFrame: 398,
    safeZone: "center",
    mobileSafeZone: "center",
    minDwellMs: 5000,
    maxFrameRate: 5.5,
    uiIn: 374,
    uiOut: 398,
  },
  {
    id: "faq",
    label: "VI · Process FAQ",
    sectionId: "faq",
    startFrame: 398,
    endFrame: 412,
    safeZone: "center",
    mobileSafeZone: "center",
    minDwellMs: 0,
    maxFrameRate: 120,
    uiIn: 398,
    uiOut: 412,
  },
  {
    id: "contact",
    label: "VI · Final Call",
    sectionId: "contact",
    startFrame: 412,
    endFrame: 423,
    safeZone: "center",
    mobileSafeZone: "center",
    minDwellMs: 0,
    maxFrameRate: 120,
    uiIn: 412,
    uiOut: 423,
  },
]

let liveBeats: BeatConfig[] = INITIAL_BEATS.map((b) => ({ ...b }))
let liveLimiterMode: BeatLimiterMode = BEAT_LIMITER_MODE
const beatChangeListeners = new Set<() => void>()

export function getBeatLimiterMode(): BeatLimiterMode {
  return liveLimiterMode
}

export function setBeatLimiterMode(mode: BeatLimiterMode) {
  if (liveLimiterMode === mode) return
  liveLimiterMode = mode
  for (const fn of beatChangeListeners) fn()
}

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

export function getSectionIdForFrame(frame: number): string {
  return getBeatForFrame(frame).sectionId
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
  liveLimiterMode = BEAT_LIMITER_MODE
  for (const fn of beatChangeListeners) fn()
}

export function subscribeBeatConfig(fn: () => void): () => void {
  beatChangeListeners.add(fn)
  return () => {
    beatChangeListeners.delete(fn)
  }
}

export function exportBeatsTs(): string {
  const body = liveBeats
    .map((b) => {
      const lines = [
        `  {`,
        `    id: ${JSON.stringify(b.id)},`,
        `    label: ${JSON.stringify(b.label)},`,
        `    sectionId: ${JSON.stringify(b.sectionId)},`,
        `    startFrame: ${b.startFrame},`,
        `    endFrame: ${b.endFrame},`,
        `    safeZone: ${JSON.stringify(b.safeZone)},`,
        `    mobileSafeZone: ${JSON.stringify(b.mobileSafeZone)},`,
        `    minDwellMs: ${b.minDwellMs},`,
        `    maxFrameRate: ${b.maxFrameRate},`,
      ]
      if (b.flashFrame !== undefined) lines.push(`    flashFrame: ${b.flashFrame},`)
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

  return `export const BEAT_LIMITER_MODE: BeatLimiterMode = ${JSON.stringify(liveLimiterMode)}\n\nexport const INITIAL_BEATS: BeatConfig[] = [\n${body},\n]`
}

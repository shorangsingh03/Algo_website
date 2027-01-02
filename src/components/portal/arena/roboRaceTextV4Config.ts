// Robo Race (Arena 06, Mech Velocity) V4 Text-Overlay Placement & Contrast Config.
// Keeps every text block strictly outside each chapter's main subject avoid-zone
// and pairs every block with a localized black-tinted feathered scrim (rgba(5,5,5,a),
// alpha 0.35..0.60, +15% bleed) without any full-screen overlay or footage darkening.

export interface NormalizedRect {
  /** Left edge (0..1 of viewport width) */
  x0: number
  /** Top edge (0..1 of viewport height) */
  y0: number
  /** Right edge (0..1 of viewport width) */
  x1: number
  /** Bottom edge (0..1 of viewport height) */
  y1: number
  /** Subject being protected from text overlap */
  subject: string
}

export interface RoboRaceChapterOverlayConfig {
  chapterId: string
  /** Normalized bounding boxes of the car, wheels, or dust burst that text must never overlap. */
  avoidZones: NormalizedRect[]
  /** Peak black-tinted feathered scrim alphas (strictly 0.35..0.60) per localized text block. */
  scrims: Record<string, number>
}

export const ROBO_RACE_V4_CONFIG: Record<string, RoboRaceChapterOverlayConfig> = {
  overview: {
    chapterId: "overview",
    avoidZones: [
      { x0: 0.30, y0: 0.14, x1: 0.70, y1: 0.80, subject: "Overhead launch gantry lights & centered GEN4 car" },
      { x0: 0.34, y0: 0.46, x1: 0.66, y1: 0.80, subject: "Centered GEN4 car inside monolith bay" },
    ],
    scrims: {
      topTag: 0.48,
      heroLockup: 0.56,
      heroActions: 0.52,
    },
  },
  specs: {
    chapterId: "specs",
    avoidZones: [
      { x0: 0.16, y0: 0.30, x1: 0.94, y1: 0.75, subject: "Liquid-chrome car profile, sidepod, rear & front wheels" },
    ],
    scrims: {
      heading: 0.46,
      ticker: 0.54,
      tabs: 0.56,
    },
  },
  rules: {
    chapterId: "rules",
    avoidZones: [
      { x0: 0.0, y0: 0.34, x1: 1.0, y1: 0.73, subject: "High-speed car pass & silver vapor plume" },
    ],
    scrims: {
      heading: 0.50,
      rulesRow: 0.58,
    },
  },
  velocity: {
    chapterId: "velocity",
    avoidZones: [
      { x0: 0.0, y0: 0.12, x1: 0.52, y1: 0.90, subject: "Sculptural chrome rear aero wing & midnight chassis" },
    ],
    scrims: {
      sectorBlock: 0.60,
    },
  },
  entry: {
    chapterId: "entry",
    avoidZones: [
      { x0: 0.12, y0: 0.12, x1: 0.88, y1: 0.62, subject: "Exposed rear powertrain macro & side silhouette" },
    ],
    scrims: {
      entryDock: 0.56,
    },
  },
}

/**
 * Clamps feathered scrim alpha strictly into [0.35, 0.60] and returns a
 * localized black-tinted radial-gradient (no visible edge, never light/grey).
 */
export function buildRoboRaceBlockScrim(alpha: number): string {
  const peak = Math.min(0.60, Math.max(0.35, alpha))
  const mid = Number((peak * 0.70).toFixed(3))
  return `radial-gradient(ellipse 76% 74% at 50% 50%, rgba(5, 5, 5, ${peak.toFixed(2)}) 0%, rgba(5, 5, 5, ${mid}) 58%, rgba(5, 5, 5, 0) 100%)`
}

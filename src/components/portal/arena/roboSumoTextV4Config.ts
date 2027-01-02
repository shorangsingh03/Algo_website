// Robo Sumo (Arena 02, Steel Striker) V4 Overlay Placement & Contrast Config.
// Protects every chapter's heavy armored mech / collision shockwave with avoid-zones
// and localized black-tinted feathered scrims (rgba(5,5,5,a), alpha 0.35..0.60).

export interface SmNormalizedRect {
  x0: number
  y0: number
  x1: number
  y1: number
  subject: string
}

export interface SmChapterOverlayConfig {
  chapterId: string
  avoidZones: SmNormalizedRect[]
  scrims: Record<string, number>
}

export const ROBO_SUMO_V4_CONFIG: Record<string, SmChapterOverlayConfig> = {
  overview: {
    chapterId: "overview",
    avoidZones: [
      { x0: 0.24, y0: 0.14, x1: 0.76, y1: 0.74, subject: "Orbital fire ring & armored mech scanner inside combat pit" },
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
      { x0: 0.12, y0: 0.24, x1: 0.88, y1: 0.72, subject: "Scarred steel armor plates & hydraulic piston lock" },
    ],
    scrims: {
      heading: 0.48,
      ticker: 0.56,
      tabs: 0.56,
    },
  },
  rules: {
    chapterId: "rules",
    avoidZones: [
      { x0: 0.10, y0: 0.24, x1: 0.90, y1: 0.68, subject: "Head-on steel-on-steel collision & electric shockwave" },
    ],
    scrims: {
      heading: 0.48,
      rulesRow: 0.58,
    },
  },
  velocity: {
    chapterId: "velocity",
    avoidZones: [
      { x0: 0.0, y0: 0.12, x1: 0.52, y1: 0.88, subject: "Heavy armored steel titan driving forward" },
    ],
    scrims: {
      statement: 0.58,
    },
  },
  entry: {
    chapterId: "entry",
    avoidZones: [
      { x0: 0.18, y0: 0.10, x1: 0.82, y1: 0.62, subject: "Towering steel titan faceplate & glowing crimson eyes" },
    ],
    scrims: {
      entryDock: 0.56,
    },
  },
}

export function buildRoboSumoBlockScrim(alpha: number): string {
  const peak = Math.min(0.60, Math.max(0.35, alpha))
  const mid = Number((peak * 0.70).toFixed(3))
  return `radial-gradient(ellipse 76% 74% at 50% 50%, rgba(5, 5, 5, ${peak.toFixed(2)}) 0%, rgba(5, 5, 5, ${mid}) 58%, rgba(5, 5, 5, 0) 100%)`
}

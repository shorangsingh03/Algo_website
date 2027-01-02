// Line Follower (Arena 01, Path Blitz) V4 Space-Grid Overlay Placement & Contrast Config.
// Protects every chapter's glowing orbital light path / matrix subject with per-chapter
// avoid-zones and pairs every text block with a localized black-tinted feathered scrim
// (rgba(5,5,5,a), alpha 0.35..0.60, +15% bleed) — zero full-screen darkening!

export interface LfNormalizedRect {
  x0: number
  y0: number
  x1: number
  y1: number
  subject: string
}

export interface LfChapterOverlayConfig {
  chapterId: string
  avoidZones: LfNormalizedRect[]
  scrims: Record<string, number>
}

export const LINE_FOLLOWER_V4_CONFIG: Record<string, LfChapterOverlayConfig> = {
  overview: {
    chapterId: "overview",
    avoidZones: [
      { x0: 0.22, y0: 0.16, x1: 0.78, y1: 0.72, subject: "Symmetrical cyan light-rail corridor & infinite tunnel vanishing point" },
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
      { x0: 0.14, y0: 0.26, x1: 0.86, y1: 0.72, subject: "Top-down illuminated 12x12 cyan matrix grid & twin light trails" },
    ],
    scrims: {
      heading: 0.48,
      ticker: 0.54,
      tabs: 0.56,
    },
  },
  rules: {
    chapterId: "rules",
    avoidZones: [
      { x0: 0.12, y0: 0.26, x1: 0.90, y1: 0.70, subject: "Isometric golden pathfinder spline & white turn chevrons" },
    ],
    scrims: {
      heading: 0.48,
      rulesRow: 0.56,
    },
  },
  velocity: {
    chapterId: "velocity",
    avoidZones: [
      { x0: 0.10, y0: 0.16, x1: 0.90, y1: 0.68, subject: "Symmetrical central golden guide beam & 90-degree cyan perimeter" },
    ],
    scrims: {
      statement: 0.56,
    },
  },
  entry: {
    chapterId: "entry",
    avoidZones: [
      { x0: 0.08, y0: 0.12, x1: 0.92, y1: 0.62, subject: "Multi-level orbital cyan ceiling rings & curving light ribbons" },
    ],
    scrims: {
      entryDock: 0.56,
    },
  },
}

export function buildLineFollowerBlockScrim(alpha: number): string {
  const peak = Math.min(0.60, Math.max(0.35, alpha))
  const mid = Number((peak * 0.70).toFixed(3))
  return `radial-gradient(ellipse 76% 74% at 50% 50%, rgba(5, 5, 5, ${peak.toFixed(2)}) 0%, rgba(5, 5, 5, ${mid}) 58%, rgba(5, 5, 5, 0) 100%)`
}

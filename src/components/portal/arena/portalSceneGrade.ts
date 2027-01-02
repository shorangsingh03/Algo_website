// Per-chapter visibility & exposure grade for the 4 shared arena portals.
// Calibrated for full-bleed 100% canvas rendering (zero CSS filters on <canvas>).

export interface PortalChapterGrade {
  /** Optional gentle shadow lift via 2D canvas "screen" composite (0..0.35). */
  exposureLift: number
  /** Whisper-light outer edge vignette alpha strictly capped at <= 0.14. */
  edgeVignetteAlpha: number
  /** Localized black-tinted feathered scrim alpha behind text blocks (0.35..0.58). */
  scrimAlpha: number
  /** Notes for per-chapter tuning. */
  note: string
}

export const PORTAL_SCENE_GRADE: Record<string, Record<string, PortalChapterGrade>> = {
  "line-follower": {
    overview: {
      exposureLift: 0.02,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.46,
      note: "Symmetrical cyan light-rail corridor -> infinite orbital laser tunnel.",
    },
    specs: {
      exposureLift: 0.04,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.46,
      note: "Top-down 12x12 glowing cyan cosmic matrix grid.",
    },
    rules: {
      exposureLift: 0.02,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Isometric golden pathfinder arc & chevron turn markers on obsidian grid.",
    },
    velocity: {
      exposureLift: 0.02,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Symmetrical 90-degree cyan & amber laser split across mirror deck.",
    },
    entry: {
      exposureLift: 0.02,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.50,
      note: "Wide multi-level orbital light-ribbon arena finale.",
    },
  },
  "robo-sumo": {
    overview: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Zeus matte-black hydraulic pistons igniting -> opposite-corner ring charge.",
    },
    specs: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Armored steel robots facing off under floodlit blue arena glow.",
    },
    rules: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.54,
      note: "Silhouetted metal-on-metal sparks against bright stadium floodlights.",
    },
    velocity: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.50,
      note: "Black steel titan driving opponent backward into the ring edge.",
    },
    entry: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Pure robot dual-optics standoff (cyan & green eyes in dark steel arena).",
    },
  },
  "robo-soccer": {
    overview: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.42,
      note: "Luminous floodlit neon stadium pitch — full punchy contrast.",
    },
    specs: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.46,
      note: "Armored bot drifting on pitch — rich highlights, crisp dark UI.",
    },
    rules: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.46,
      note: "Neon arena speed run — open upper 65%, clean broadcast bottom bar.",
    },
    velocity: {
      exposureLift: 0.06,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.42,
      note: "Metallic bot ball-charge duel with glowing sparks.",
    },
    entry: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Symmetrical luminous orbital hangar viewport finale.",
    },
  },
  "robo-race": {
    overview: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Golden twilight suspension circuit -> twin molten-orange turbines igniting.",
    },
    specs: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.48,
      note: "Metallic turbine housing, conduits & crimson-silver propulsion nacelle macro.",
    },
    rules: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.52,
      note: "High-speed pack racing across golden sand pit with sparks & blue exhausts.",
    },
    velocity: {
      exposureLift: 0.02,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.50,
      note: "Night canyon rush — twin cyan thrusters, headlights & dark volcanic cliffs.",
    },
    entry: {
      exposureLift: 0.0,
      edgeVignetteAlpha: 0.06,
      scrimAlpha: 0.50,
      note: "Symmetrical twin cyan afterburners launching straight into colossal dark hull tunnel.",
    },
  },
}

const DEFAULT_GRADE: PortalChapterGrade = {
  exposureLift: 0.10,
  edgeVignetteAlpha: 0.08,
  scrimAlpha: 0.44,
  note: "Default balanced visibility grade.",
}

export function getPortalChapterGrade(slug: string, chapterId: string): PortalChapterGrade {
  const bySlug = PORTAL_SCENE_GRADE[slug]
  const found = bySlug?.[chapterId] ?? DEFAULT_GRADE
  return {
    exposureLift: Math.min(0.35, Math.max(0, found.exposureLift)),
    edgeVignetteAlpha: Math.min(0.14, Math.max(0, found.edgeVignetteAlpha)),
    scrimAlpha: Math.min(0.58, Math.max(0.35, found.scrimAlpha)),
    note: found.note,
  }
}

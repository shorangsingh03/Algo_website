// SINGLE MEDIA & EXPOSURE CONFIGURATION
// v7 updates portrait & portrait-lite crops (legacy ship focusX 0.35, hyperjump 0.46) with Part 1 contrast grade baked in.
// Desktop remains pinned on v6 (zero visual or performance change).

export type SceneKey =
  | "hero"
  | "plunge"
  | "legacy"
  | "hyperjump"
  | "window"
  | "impact"
  | "finale"

export interface SceneGrade {
  key: SceneKey
  startFrame: number
  endFrame: number
  /** Disabled at runtime (transparent / 0) because contrast grade is baked into exported frames */
  liftColor: string
  liftOpacity: number
  /** Subtle torch specular tint (RGB triplet, desktop soft-light only — never lifts pure black) */
  torchRgb: string
  /** Ambient dust particle tint (RGB triplet) and whether dust renders on this scene */
  dustRgb: string
  dustActive: boolean
}

export interface PortraitFocusStop {
  name: SceneKey
  startFrame: number
  endFrame: number
  focusX: number
  zoom: number
}

export interface SceneRange {
  id: string
  roman: string
  name: string
  coords: string
  href: string
  startFrame: number
  endFrame: number
  summary: string
  mapX: number
  mapY: number
}

// Calibrated for v7 portrait crops: capital ship nose kept cleanly inside frame (0.35), hyperjump thrusters centered (0.46)
export const PORTRAIT_FOCUS_STOPS: PortraitFocusStop[] = [
  { name: "hero", startFrame: 0, endFrame: 111, focusX: 0.82, zoom: 1.0 },
  { name: "plunge", startFrame: 112, endFrame: 141, focusX: 0.5, zoom: 1.0 },
  { name: "legacy", startFrame: 142, endFrame: 175, focusX: 0.35, zoom: 1.0 },
  { name: "hyperjump", startFrame: 176, endFrame: 217, focusX: 0.46, zoom: 1.0 },
  { name: "window", startFrame: 218, endFrame: 293, focusX: 0.4, zoom: 1.0 },
  { name: "impact", startFrame: 294, endFrame: 351, focusX: 0.5, zoom: 1.0 },
  { name: "finale", startFrame: 352, endFrame: 423, focusX: 0.82, zoom: 1.0 },
]

export const SCENE_GRADES: Record<SceneKey, SceneGrade> = {
  hero: {
    key: "hero",
    startFrame: 0,
    endFrame: 111,
    liftColor: "transparent",
    liftOpacity: 0,
    torchRgb: "232, 179, 90",
    dustRgb: "245, 215, 158",
    dustActive: true,
  },
  plunge: {
    key: "plunge",
    startFrame: 112,
    endFrame: 141,
    liftColor: "transparent",
    liftOpacity: 0,
    torchRgb: "255, 148, 66",
    dustRgb: "255, 172, 102",
    dustActive: false,
  },
  legacy: {
    key: "legacy",
    startFrame: 142,
    endFrame: 175,
    liftColor: "transparent",
    liftOpacity: 0,
    torchRgb: "232, 198, 142",
    dustRgb: "232, 198, 142",
    dustActive: false,
  },
  hyperjump: {
    key: "hyperjump",
    startFrame: 176,
    endFrame: 217,
    liftColor: "transparent",
    liftOpacity: 0,
    torchRgb: "155, 214, 255",
    dustRgb: "190, 228, 255",
    dustActive: false,
  },
  window: {
    key: "window",
    startFrame: 218,
    endFrame: 293,
    liftColor: "transparent",
    liftOpacity: 0,
    torchRgb: "238, 208, 166",
    dustRgb: "243, 239, 230",
    dustActive: true,
  },
  impact: {
    key: "impact",
    startFrame: 294,
    endFrame: 351,
    liftColor: "transparent",
    liftOpacity: 0,
    torchRgb: "226, 94, 78",
    dustRgb: "242, 132, 98",
    dustActive: true,
  },
  finale: {
    key: "finale",
    startFrame: 352,
    endFrame: 423,
    liftColor: "transparent",
    liftOpacity: 0,
    torchRgb: "196, 222, 255",
    dustRgb: "224, 238, 255",
    dustActive: true,
  },
}

export const SCENE_GRADE_LIST: SceneGrade[] = [
  SCENE_GRADES.hero,
  SCENE_GRADES.plunge,
  SCENE_GRADES.legacy,
  SCENE_GRADES.hyperjump,
  SCENE_GRADES.window,
  SCENE_GRADES.impact,
  SCENE_GRADES.finale,
]

export const MEDIA_CONFIG = {
  version: "v7",

  desktop: {
    basePath: "/frames-film",
    prefix: "frame_",
    ext: ".webp",
    count: 424,
    versionedFolder: true,
    folderVersion: "v6",
  },
  portrait: {
    basePath: "/frames-film-portrait",
    prefix: "frame_",
    ext: ".webp",
    count: 424,
    versionedFolder: true,
    folderVersion: "v7",
  },
  portraitLite: {
    basePath: "/frames-film-portrait-lite",
    prefix: "frame_",
    ext: ".webp",
    count: 424,
    versionedFolder: true,
    folderVersion: "v7",
  },

  audio: {
    masterTrackUrl: "/audio/bgm.mp3",
  },

  heroIntroEndFrame: 54,
  preloadCount: 60,

  keyframes: [0, 54, 112, 158, 200, 252, 310, 390] as readonly number[],

  beats: {
    letterboxWindows: [
      [112, 142],
      [142, 198],
      [294, 324],
    ] as Array<[number, number]>,
    impactWindow: [298, 316] as [number, number],
    seamFlareFrames: [54, 112, 142, 176, 218, 294, 352],
  },
} as const

export const STORY_SECTORS: SceneRange[] = [
  {
    id: "top",
    roman: "I",
    name: "The Singularity",
    coords: "19.02N · 72.87E",
    href: "#top",
    startFrame: 0,
    endFrame: 72,
    summary: "Light emerges from vacuum into the event horizon.",
    mapX: 12,
    mapY: 72,
  },
  {
    id: "about",
    roman: "II",
    name: "Mission Briefing",
    coords: "EVENT HORIZON",
    href: "#about",
    startFrame: 72,
    endFrame: 142,
    summary: "VIT Mumbai's flagship technical festival across robotics, drones, and code.",
    mapX: 28,
    mapY: 40,
  },
  {
    id: "factions",
    roman: "III",
    name: "Legacy & Allegiance",
    coords: "2026 → 2027",
    href: "#legacy-bridge",
    startFrame: 142,
    endFrame: 218,
    summary: "The legacy continues into deep space. Choose Alliance, Empire, or Neutral.",
    mapX: 46,
    mapY: 64,
  },
  {
    id: "events",
    roman: "IV",
    name: "Observation Deck",
    coords: "08 ARENAS",
    href: "#window-view",
    startFrame: 218,
    endFrame: 294,
    summary: "Eight competitions arranged on the dark poster arc and star constellations.",
    mapX: 64,
    mapY: 32,
  },
  {
    id: "schedule",
    roman: "V",
    name: "Launch Manifest",
    coords: "28 JAN 2027",
    href: "#core-impact",
    startFrame: 294,
    endFrame: 374,
    summary: "One-day campus schedule, entry passes, and floor archives.",
    mapX: 79,
    mapY: 62,
  },
  {
    id: "committee",
    roman: "VI",
    name: "Closing Credits",
    coords: "VIT MUMBAI",
    href: "#committee",
    startFrame: 374,
    endFrame: 423,
    summary: "Technical Council office bearers, partners, FAQ, and Crew Boarding Pass.",
    mapX: 90,
    mapY: 38,
  },
]

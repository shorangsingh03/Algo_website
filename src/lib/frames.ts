import {
  MEDIA_CONFIG,
  PORTRAIT_FOCUS_STOPS,
  SCENE_GRADES,
  SCENE_GRADE_LIST,
  STORY_SECTORS,
  type SceneGrade,
  type SceneKey,
  type SceneRange,
} from "@/config/media"
import {
  BEAT_LIMITER_MODE,
  getBeatForFrame,
  getSectionIdForFrame,
  type BeatFlashKind,
  type BeatLimiterMode,
} from "@/config/beats"

export type FrameSet = {
  id: "landscape" | "portrait" | "portrait-lite"
  base: string
  ext: string
  count: number
}

export const VERSION = MEDIA_CONFIG.version // "v7"

function makeSet(
  id: FrameSet["id"],
  cfg: {
    basePath: string
    prefix: string
    ext: string
    count: number
    versionedFolder: boolean
    folderVersion?: string
  },
): FrameSet {
  const ver = cfg.folderVersion ?? VERSION
  if (cfg.versionedFolder) {
    return {
      id,
      base: `${cfg.basePath}/${ver}/${cfg.prefix}`,
      ext: cfg.ext,
      count: cfg.count,
    }
  }
  return {
    id,
    base: `${cfg.basePath}/${cfg.prefix}`,
    ext: `${cfg.ext}?v=${ver}`,
    count: cfg.count,
  }
}

export const LANDSCAPE: FrameSet = makeSet("landscape", MEDIA_CONFIG.desktop)
export const PORTRAIT: FrameSet = makeSet("portrait", MEDIA_CONFIG.portrait)
export const PORTRAIT_LITE: FrameSet = makeSet("portrait-lite", MEDIA_CONFIG.portraitLite)

export const HERO_INTRO_END_FRAME = MEDIA_CONFIG.heroIntroEndFrame
export const KEYFRAME_INDICES: readonly number[] = MEDIA_CONFIG.keyframes
export { SCENE_GRADES, STORY_SECTORS }
export type { SceneGrade, SceneKey }
export type StorySector = SceneRange

export type LimiterState = "FREE" | "RATE_CAPPED" | "DWELL_HOLD" | "LAG_CLAMPED" | "SKIPPED"

export interface FrameTelemetry {
  frame: number
  displayedFrame: number
  targetFrame: number
  lagFrames: number
  lagSeconds: number
  activeSectionId: string
  footageSectionId: string
  outOfSync: boolean
  outOfSyncDurationMs: number
  progress: number
  velocity: number
  isLetterbox: boolean
  isImpact: boolean
  nearSeam: boolean
  sceneKey: SceneKey
  sceneGrade: SceneGrade
  beatId: string
  beatLabel: string
  beatProgress: number
  beatElapsedMs: number
  beatMinDwellMs: number
  beatMaxFps: number
  limiterMode: BeatLimiterMode
  limiterState: LimiterState
}

export type BeatVisualEvent =
  | { type: "flash"; kind: BeatFlashKind; durationMs: number }
  | { type: "impact" }

type FrameListener = (t: FrameTelemetry) => void
type BeatEventListener = (e: BeatVisualEvent) => void

const frameListeners = new Set<FrameListener>()
const beatEventListeners = new Set<BeatEventListener>()

let lastTelemetry: FrameTelemetry = {
  frame: 0,
  displayedFrame: 0,
  targetFrame: 0,
  lagFrames: 0,
  lagSeconds: 0,
  activeSectionId: "top",
  footageSectionId: "top",
  outOfSync: false,
  outOfSyncDurationMs: 0,
  progress: 0,
  velocity: 0,
  isLetterbox: false,
  isImpact: false,
  nearSeam: false,
  sceneKey: "hero",
  sceneGrade: SCENE_GRADES.hero,
  beatId: "hero",
  beatLabel: "I · Prologue & Hero",
  beatProgress: 0,
  beatElapsedMs: 0,
  beatMinDwellMs: 0,
  beatMaxFps: 36,
  limiterMode: BEAT_LIMITER_MODE,
  limiterState: "FREE",
}

export function getLatestFrameTelemetry(): FrameTelemetry {
  return lastTelemetry
}

export function subscribeFrameTelemetry(fn: FrameListener): () => void {
  frameListeners.add(fn)
  return () => {
    frameListeners.delete(fn)
  }
}

export function emitFrameTelemetry(t: FrameTelemetry) {
  lastTelemetry = t
  for (const fn of frameListeners) fn(t)
}

export function subscribeBeatEvents(fn: BeatEventListener): () => void {
  beatEventListeners.add(fn)
  return () => {
    beatEventListeners.delete(fn)
  }
}

export function emitBeatEvent(e: BeatVisualEvent) {
  for (const fn of beatEventListeners) fn(e)
}

export const getSceneGradeForFrame = (frameIndex: number): SceneGrade =>
  SCENE_GRADE_LIST.find((g) => frameIndex >= g.startFrame && frameIndex <= g.endFrame) ??
  SCENE_GRADES.finale

export const getSectorForFrame = (frameIndex: number): StorySector =>
  STORY_SECTORS.find((s) => frameIndex < s.endFrame) ?? STORY_SECTORS[STORY_SECTORS.length - 1]

export function getFocusXForFrame(frameIndex: number): number {
  const stop =
    PORTRAIT_FOCUS_STOPS.find((s) => frameIndex >= s.startFrame && frameIndex <= s.endFrame) ??
    PORTRAIT_FOCUS_STOPS[PORTRAIT_FOCUS_STOPS.length - 1]
  return stop.focusX
}

export { getBeatForFrame, getSectionIdForFrame }

export const frameUrl = (set: FrameSet, index: number) =>
  `${set.base}${String(index + 1).padStart(3, "0")}${set.ext}`

export const isLandscapePhone = (): boolean =>
  typeof window !== "undefined" &&
  window.innerWidth > window.innerHeight &&
  window.innerHeight < 500

export const isPortraitViewport = (): boolean =>
  typeof window !== "undefined" &&
  window.innerHeight >= window.innerWidth &&
  window.innerWidth <= 820

export const activeSet = (liteMode = false): FrameSet => {
  if (isPortraitViewport()) {
    return liteMode ? PORTRAIT_LITE : PORTRAIT
  }
  return LANDSCAPE
}

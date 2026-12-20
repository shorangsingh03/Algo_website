import {
  MEDIA_CONFIG,
  SCENE_GRADES,
  SCENE_GRADE_LIST,
  STORY_SECTORS,
  type SceneGrade,
  type SceneKey,
  type SceneRange,
} from "@/config/media"

export type FrameSet = { base: string; ext: string; count: number }

function buildBase(dir: string, prefix: string): string {
  if (MEDIA_CONFIG.useVersionedFolder) {
    return `${dir}/${MEDIA_CONFIG.version}/${prefix}`
  }
  return `${dir}/${prefix}`
}

const QUERY = MEDIA_CONFIG.useVersionedFolder ? "" : `?v=${MEDIA_CONFIG.version}`

export const LANDSCAPE: FrameSet = {
  base: buildBase(MEDIA_CONFIG.desktop.basePath, MEDIA_CONFIG.desktop.prefix),
  ext: `${MEDIA_CONFIG.desktop.ext}${QUERY}`,
  count: MEDIA_CONFIG.desktop.count,
}

export const PORTRAIT: FrameSet = {
  base: buildBase(MEDIA_CONFIG.portrait.basePath, MEDIA_CONFIG.portrait.prefix),
  ext: `${MEDIA_CONFIG.portrait.ext}${QUERY}`,
  count: MEDIA_CONFIG.portrait.count,
}

export const HERO_INTRO_END_FRAME = MEDIA_CONFIG.heroIntroEndFrame
export { SCENE_GRADES, STORY_SECTORS }
export type { SceneGrade, SceneKey }
export type StorySector = SceneRange

export interface FrameTelemetry {
  frame: number
  progress: number
  velocity: number
  isLetterbox: boolean
  isImpact: boolean
  nearSeam: boolean
  sceneKey: SceneKey
  sceneGrade: SceneGrade
}

type FrameListener = (t: FrameTelemetry) => void
const frameListeners = new Set<FrameListener>()

export function subscribeFrameTelemetry(fn: FrameListener): () => void {
  frameListeners.add(fn)
  return () => {
    frameListeners.delete(fn)
  }
}

export function emitFrameTelemetry(t: FrameTelemetry) {
  for (const fn of frameListeners) fn(t)
}

export const getSceneGradeForFrame = (frameIndex: number): SceneGrade =>
  SCENE_GRADE_LIST.find((g) => frameIndex >= g.startFrame && frameIndex <= g.endFrame) ??
  SCENE_GRADES.finale

export const getSectorForFrame = (frameIndex: number): StorySector =>
  STORY_SECTORS.find((s) => frameIndex < s.endFrame) ?? STORY_SECTORS[STORY_SECTORS.length - 1]

export const frameUrl = (set: FrameSet, index: number) =>
  `${set.base}${String(index + 1).padStart(3, "0")}${set.ext}`

export const isPortraitViewport = (): boolean =>
  typeof window !== "undefined" &&
  (window.innerHeight > window.innerWidth || window.innerWidth < 820)

export const activeSet = (): FrameSet => (isPortraitViewport() ? PORTRAIT : LANDSCAPE)
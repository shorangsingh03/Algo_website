// SINGLE MOTION SPECIFICATION — ALGORHYTHM 2027

export const CLOCK_MOTION_ENABLED = true

export const MOTION_EASE = {
  in: [0.22, 1, 0.36, 1] as const,
  inCss: "cubic-bezier(0.22, 1, 0.36, 1)",
  out: [0.4, 0, 1, 1] as const,
  outCss: "cubic-bezier(0.4, 0, 1, 1)",
} as const

export const MOTION_SCALE = {
  desktop: 1.0,
  mobile: 0.85,
  reduced: 0.35,
} as const

export const MOTION_SPEC = {
  headlineLineSec: 1.0,
  headlineStaggerSec: 0.1,
  bodyDurationSec: 0.85,
  bodyDelaySec: 0.28,
  bodyRisePx: 14,
  listItemDurationSec: 0.65,
  listStaggerSec: 0.07,
  blurInSec: 0.95,
  blurPx: 0,
  exitSec: 0.48,
  handoffExitMs: 240,
  legacyFastExitSec: 0.3,
  maxParallaxPx: 12,
  hysteresisFrames: 2,
} as const

export const LEGACY_CLOCK_SEC = {
  shipAloneEnd: 1.1,
  tagIn: 1.1,
  titleIn: 1.75,
  titleCollapseDuration: 1.1,
  eraIn: 2.95,
  subLineIn: 3.45,
  crawlIn: [4.15, 4.85, 5.55] as const,
  cardExitStart: 6.1,
  cardExitDuration: 0.65,
  cardExitEnd: 6.75,
} as const

export function getMotionScale(liteMode = false): number {
  if (typeof window === "undefined") return MOTION_SCALE.desktop
  const reduced =
    liteMode ||
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
  if (reduced) return MOTION_SCALE.reduced
  const isPhone =
    window.innerWidth <= 820 ||
    (window.matchMedia?.("(pointer: coarse)").matches ?? false)
  return isPhone ? MOTION_SCALE.mobile : MOTION_SCALE.desktop
}

export function scaledSec(baseSec: number, liteMode = false): number {
  return Number((baseSec * getMotionScale(liteMode)).toFixed(3))
}

export function scaledMs(baseSec: number, liteMode = false): number {
  return Math.round(baseSec * 1000 * getMotionScale(liteMode))
}

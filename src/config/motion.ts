// SINGLE MOTION SPECIFICATION — ALGORHYTHM 2027
// Text entrances are triggered by displayedFrame thresholds and play on a clock (NOT scrubbed by scroll).
// Only gentle parallax drift (<= 12px) is scroll-linked.
// Flip CLOCK_MOTION_ENABLED to false to roll back immediately.

export const CLOCK_MOTION_ENABLED = true

export const MOTION_EASE = {
  /** Decisive cinema arrival */
  in: [0.22, 1, 0.36, 1] as const,
  inCss: "cubic-bezier(0.22, 1, 0.36, 1)",
  /** Crisp departure */
  out: [0.4, 0, 1, 1] as const,
  outCss: "cubic-bezier(0.4, 0, 1, 1)",
} as const

export const MOTION_SCALE = {
  desktop: 1.0,
  mobile: 0.85,
  reduced: 0.35,
} as const

export const MOTION_SPEC = {
  /** Headlines: line-by-line masked reveal */
  headlineLineSec: 0.9,
  headlineStaggerSec: 0.08,

  /** Body: fade + 12px rise starting 0.25s after headline */
  bodyDurationSec: 0.7,
  bodyDelaySec: 0.25,
  bodyRisePx: 12,

  /** Index rows and lists */
  listItemDurationSec: 0.5,
  listStaggerSec: 0.06,

  /** Blur-in titles (8px -> 0 over 0.8s; disabled in lite/reduced) */
  blurInSec: 0.8,
  blurPx: 8,

  /** Exits */
  exitSec: 0.45,
  /** Fast exclusive handoff when another text group takes over during fast scroll */
  handoffExitMs: 200,
  /** Fast exit when user scrolls past the Legacy card early */
  legacyFastExitSec: 0.25,

  /** Gentle scroll-linked parallax ceiling */
  maxParallaxPx: 12,

  /** Hysteresis frames so entrances never retrigger while film settles */
  hysteresisFrames: 2,
} as const

/** Exact clock-driven Legacy Card schedule (seconds from trigger threshold) */
export const LEGACY_CLOCK_SEC = {
  shipAloneEnd: 1.2,
  tagIn: 1.2,
  titleIn: 1.8,
  titleCollapseDuration: 1.0,
  eraIn: 3.0,
  subLineIn: 3.4,
  crawlIn: [3.9, 4.4, 4.9] as const,
  cardExitStart: 5.0,
  cardExitDuration: 0.6,
  cardExitEnd: 5.6,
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

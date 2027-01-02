// Feature flags, entrance helpers, and localized feathered scrim for portal overlays.
// - Flip PORTAL_TEXT_V3 to `false` to restore the previous V2 layout & backdrop.
// - Flip ROBO_RACE_TEXT_V4, LINE_FOLLOWER_TEXT_V4, or ROBO_SUMO_TEXT_V4 to `false`
//   to immediately restore that portal's previous V3 overlay.

import { MOTION_EASE, scaledSec } from "@/config/motion"

export const PORTAL_TEXT_V3 = true
export const ROBO_RACE_TEXT_V4 = true
export const LINE_FOLLOWER_TEXT_V4 = true
export const ROBO_SUMO_TEXT_V4 = true

export const PORTAL_V3_EASE = MOTION_EASE.in
export const PORTAL_V3_DURATION_S = 0.78
export const PORTAL_V3_STAGGER_S = 0.08

export function portalPrefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function getPortalEntrance(liteMode: boolean, staggerIndex = 0) {
  if (portalPrefersReducedMotion()) {
    return {
      duration: 0,
      delay: 0,
      ease: PORTAL_V3_EASE,
    }
  }
  return {
    duration: scaledSec(PORTAL_V3_DURATION_S, liteMode),
    delay: scaledSec(staggerIndex * PORTAL_V3_STAGGER_S, liteMode),
    ease: PORTAL_V3_EASE,
  }
}

/**
 * Builds a strictly black-tinted feathered radial scrim (rgba(5,5,5,a), alpha 0.35-0.60)
 * sized to sit behind an individual text block (+15% bleed) with zero hard edges.
 */
export function buildFeatheredScrim(alpha: number): string {
  const peak = Math.min(0.60, Math.max(0.35, alpha))
  const mid = Number((peak * 0.68).toFixed(3))
  return `radial-gradient(ellipse 74% 72% at 50% 50%, rgba(5, 5, 5, ${peak.toFixed(2)}) 0%, rgba(5, 5, 5, ${mid}) 58%, rgba(5, 5, 5, 0) 100%)`
}

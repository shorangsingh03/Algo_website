// Feature flag and shared entrance timing for the CODE-A-THON Text Overlay V2 pass.
// Flip CODEATHON_TEXT_V2 to `false` to immediately restore the previous layout.

import { MOTION_EASE, scaledSec } from "@/config/motion"

export const CODEATHON_TEXT_V2 = true

/** Standard V2 text entrance curve: cubic-bezier(0.22, 1, 0.36, 1) */
export const CODETHON_V2_EASE = MOTION_EASE.in

/** Clock-triggered entrance duration (0.7-0.9s window) & 0.08s stagger */
export const CODETHON_V2_DURATION_S = 0.78
export const CODETHON_V2_STAGGER_S = 0.08

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function getCodethonEntrance(liteMode: boolean, staggerIndex = 0) {
  const reduced = prefersReducedMotion()
  if (reduced) {
    return {
      duration: 0,
      delay: 0,
      ease: CODETHON_V2_EASE,
    }
  }
  return {
    duration: scaledSec(CODETHON_V2_DURATION_S, liteMode),
    delay: scaledSec(staggerIndex * CODETHON_V2_STAGGER_S, liteMode),
    ease: CODETHON_V2_EASE,
  }
}

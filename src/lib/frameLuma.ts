// Offline Contrast Guard Helper (zero runtime pixel readback)
// Reads precomputed 6x4 luminance grids from src/config/frame-luma.json and returns
// scrim alpha = clamp(0.28 + 0.5 * luma, 0.28, 0.72) for any frame + zone.

import lumaData from "@/config/frame-luma.json"
import { ADAPTIVE_SCRIM_ENABLED, type SafeZone } from "@/config/beats"
import { isPortraitViewport } from "@/lib/frames"

export type ScrimZone = SafeZone | "full"

const COLS = lumaData.cols || 6
const ROWS = lumaData.rows || 4

// Precomputed 6x4 grid cell indices for every zone (row * 6 + col)
function rectCells(c0: number, c1: number, r0: number, r1: number): number[] {
  const out: number[] = []
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      out.push(r * COLS + c)
    }
  }
  return out
}

const ZONE_CELLS: Record<ScrimZone, number[]> = {
  left: rectCells(0, 2, 1, 3),
  right: rectCells(3, 5, 1, 3),
  top: rectCells(1, 4, 0, 1),
  bottom: rectCells(0, 5, 2, 3),
  center: rectCells(1, 4, 1, 2),
  "top-left": rectCells(0, 2, 0, 1),
  "bottom-left": rectCells(0, 3, 2, 3),
  full: rectCells(0, COLS - 1, 0, ROWS - 1),
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Returns sampled mean luminance [0..1] for the given frame and text zone */
export function getZoneLuma(
  frame: number,
  zone: ScrimZone = "center",
  orientation?: "landscape" | "portrait",
): number {
  const usePortrait = orientation ? orientation === "portrait" : isPortraitViewport()
  const table = usePortrait ? lumaData.portrait : lumaData.landscape
  if (!Array.isArray(table) || table.length === 0) return 0.4

  const idx = clamp(Math.round(frame), 0, table.length - 1)
  const grid = table[idx]
  if (!Array.isArray(grid) || grid.length < COLS * ROWS) return 0.4

  const cells = ZONE_CELLS[zone] ?? ZONE_CELLS.center
  let sum = 0
  for (let i = 0; i < cells.length; i++) {
    sum += grid[cells[i]] ?? 0.35
  }
  return sum / Math.max(1, cells.length)
}

/**
 * Returns black-tinted radial scrim peak alpha in [0.28, 0.72]:
 *   alpha = clamp(0.28 + 0.5 * luma, 0.28, 0.72)
 * Falls back to 0.48 if ADAPTIVE_SCRIM_ENABLED is switched off.
 */
export function scrimFor(
  frame: number,
  zone: ScrimZone = "center",
  orientation?: "landscape" | "portrait",
): number {
  if (!ADAPTIVE_SCRIM_ENABLED) return 0.48
  const luma = getZoneLuma(frame, zone, orientation)
  return Number(clamp(0.28 + 0.5 * luma, 0.28, 0.72).toFixed(3))
}

/**
 * Computes WCAG 2.1 contrast ratio of Bone White (#F3EFE6, L=0.869)
 * against a frame zone darkened by rgba(5,5,5, scrimAlpha).
 */
export function estimateContrastRatio(
  frame: number,
  zone: ScrimZone = "center",
  orientation?: "landscape" | "portrait",
): number {
  const luma = getZoneLuma(frame, zone, orientation)
  const alpha = scrimFor(frame, zone, orientation)
  // sRGB compositing of #050505 at `alpha` over perceived brightness `luma`
  const srgbAfter = luma * (1 - alpha) + (5 / 255) * alpha
  const linBg =
    srgbAfter <= 0.04045 ? srgbAfter / 12.92 : Math.pow((srgbAfter + 0.055) / 1.055, 2.4)
  const linFg = 0.869 // #F3EFE6 relative luminance
  return Number(((linFg + 0.05) / (linBg + 0.05)).toFixed(2))
}

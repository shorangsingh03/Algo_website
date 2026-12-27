import { useEffect, useRef, useState } from "react"
import { prefersReducedMotion } from "@/components/portal/codethon/codethonFlags"

export function formatCodethonInr(amount: number): string {
  const rounded = Math.max(0, Math.round(amount))
  return `₹${rounded.toLocaleString("en-IN")}`
}

/**
 * Clock-driven count-up from 0 -> target in strictly `durationMs` (default 900ms)
 * using cubic ease-out, landing on the exact target with zero lingering tail.
 * Honors prefers-reduced-motion and liteMode by snapping immediately to target.
 */
export function useCodethonCountUp(
  target: number,
  active: boolean,
  durationMs = 900,
  liteMode = false,
): number {
  const safeTarget = Math.max(0, Math.round(target))
  const [value, setValue] = useState<number>(() =>
    liteMode || prefersReducedMotion() ? safeTarget : 0,
  )
  const completedTargetRef = useRef<number | null>(null)

  useEffect(() => {
    if (!active) return

    if (liteMode || prefersReducedMotion() || safeTarget <= 0 || durationMs <= 0) {
      completedTargetRef.current = safeTarget
      setValue(safeTarget)
      return
    }

    if (completedTargetRef.current === safeTarget) {
      setValue(safeTarget)
      return
    }

    let rafId = 0
    const startMs = performance.now()
    setValue(0)

    const tick = (now: number) => {
      const elapsed = now - startMs
      const t = Math.min(1, Math.max(0, elapsed / durationMs))
      if (t >= 1) {
        completedTargetRef.current = safeTarget
        setValue(safeTarget)
        return
      }
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(safeTarget * eased))
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [active, safeTarget, durationMs, liteMode])

  return value
}

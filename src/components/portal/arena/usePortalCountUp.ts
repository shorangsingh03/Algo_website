import { useEffect, useRef, useState } from "react"
import { portalPrefersReducedMotion } from "@/components/portal/arena/portalFlags"

export function formatPortalInr(amount: number): string {
  const rounded = Math.max(0, Math.round(amount))
  return `₹${rounded.toLocaleString("en-IN")}`
}

/**
 * Clock-driven count-up from 0 -> target in strictly <= 900ms (default 850ms)
 * using cubic ease-out, plus a hard deadline timer so the readout NEVER stalls
 * mid-count (e.g. "10,889") on tab switch, async settings load, or re-render.
 */
export function usePortalCountUp(
  target: number,
  active: boolean,
  resetKey: string,
  durationMs = 850,
  liteMode = false,
): number {
  const safeTarget = Math.max(0, Math.round(target))
  const clampedDuration = Math.min(900, Math.max(0, durationMs))
  const [value, setValue] = useState<number>(() =>
    liteMode || portalPrefersReducedMotion() ? safeTarget : 0,
  )
  const completedKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const completionToken = `${resetKey}:${safeTarget}`

    if (safeTarget <= 0) {
      setValue(0)
      return
    }

    if (liteMode || portalPrefersReducedMotion() || clampedDuration <= 0) {
      completedKeyRef.current = completionToken
      setValue(safeTarget)
      return
    }

    if (completedKeyRef.current === completionToken) {
      setValue(safeTarget)
      return
    }

    if (!active) {
      return
    }

    let rafId = 0
    let finished = false
    const startMs = performance.now()
    setValue(0)

    const finish = () => {
      if (finished) return
      finished = true
      if (rafId) cancelAnimationFrame(rafId)
      completedKeyRef.current = completionToken
      setValue(safeTarget)
    }

    const tick = (now: number) => {
      if (finished) return
      const elapsed = now - startMs
      const t = Math.min(1, Math.max(0, elapsed / clampedDuration))
      if (t >= 1) {
        finish()
        return
      }
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(safeTarget * eased))
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    // Hard deadline fallback guarantees exact landing even if rAF is throttled
    const deadlineId = window.setTimeout(finish, clampedDuration + 40)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.clearTimeout(deadlineId)
      // If interrupted mid-flight (e.g. async prop refresh), snap rather than freezing mid-count
      if (!finished) {
        completedKeyRef.current = completionToken
        setValue(safeTarget)
      }
    }
  }, [active, safeTarget, resetKey, clampedDuration, liteMode])

  return value
}

import { useEffect, useRef, type RefObject } from "react"
import { FILM_READY_GATING_ENABLED } from "@/config/beats"
import { getLatestFrameTelemetry, subscribeFrameTelemetry } from "@/lib/frames"

const HYSTERESIS_FRAMES = 2

/**
 * Film-ready gating hook for scroll-anchored sections.
 * Subscribes to displayedFrame telemetry and toggles opacity/transform/pointer-events
 * via direct DOM writes (zero React re-renders per frame) with 2-frame hysteresis.
 * Keeps content mounted in the DOM so SEO and accessibility are untouched.
 */
export function useFilmReady<T extends HTMLElement = HTMLDivElement>(
  startFrame: number,
  endFrame: number,
  tolerance = 6,
): RefObject<T | null> {
  const ref = useRef<T | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (!FILM_READY_GATING_ENABLED) {
      el.style.opacity = "1"
      el.style.transform = "translate3d(0, 0, 0)"
      el.style.pointerEvents = "auto"
      return
    }

    const reduceMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)

    const enterLo = startFrame - tolerance
    const enterHi = endFrame + tolerance
    const exitLo = enterLo - HYSTERESIS_FRAMES
    const exitHi = enterHi + HYSTERESIS_FRAMES

    let isVisible: boolean | null = null

    const applyVisual = (visible: boolean, immediate = false) => {
      if (isVisible === visible && !immediate) return
      isVisible = visible

      if (immediate || reduceMotion) {
        el.style.transition = "none"
      } else if (visible) {
        el.style.transition =
          "opacity 300ms cubic-bezier(0.16, 1, 0.3, 1), transform 300ms cubic-bezier(0.16, 1, 0.3, 1)"
      } else {
        el.style.transition =
          "opacity 250ms cubic-bezier(0.16, 1, 0.3, 1), transform 250ms cubic-bezier(0.16, 1, 0.3, 1)"
      }

      if (visible) {
        el.style.opacity = "1"
        el.style.transform = "translate3d(0, 0, 0)"
        el.style.pointerEvents = "auto"
        el.dataset.filmReady = "true"
      } else {
        el.style.opacity = "0"
        el.style.transform = reduceMotion ? "translate3d(0, 0, 0)" : "translate3d(0, 10px, 0)"
        el.style.pointerEvents = "none"
        el.dataset.filmReady = "false"
      }
    }

    const evaluate = (displayedFrame: number, immediate = false) => {
      if (isVisible === true) {
        if (displayedFrame < exitLo || displayedFrame > exitHi) {
          applyVisual(false, immediate)
        }
      } else {
        if (displayedFrame >= enterLo && displayedFrame <= enterHi) {
          applyVisual(true, immediate)
        } else if (isVisible === null) {
          applyVisual(false, true)
        }
      }
    }

    // Apply initial state immediately from latest displayedFrame
    evaluate(getLatestFrameTelemetry().displayedFrame, true)

    return subscribeFrameTelemetry(({ displayedFrame }) => {
      evaluate(displayedFrame, false)
    })
  }, [startFrame, endFrame, tolerance])

  return ref
}

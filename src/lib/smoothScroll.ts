import { useEffect } from "react"
import Lenis from "lenis"

export function useDesktopSmoothScroll(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return

    const isTouch =
      window.matchMedia?.("(pointer: coarse)").matches ||
      "ontouchstart" in window ||
      window.innerWidth < 820
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

    // Phones & touch devices strictly keep crisp native scrolling
    if (isTouch || reduceMotion) return

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
    })

    let rafId = 0
    const raf = (time: number) => {
      if (!document.hidden) {
        lenis.raf(time)
      }
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
    }
  }, [enabled])
}

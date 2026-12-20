"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { useSiteExperience } from "@/lib/factionContext"

/**
 * Minimal <=24px Ring + Dot cinema cursor (zero morphing overlays, zero beige/grey patches)
 * + zero-React-rerender RAF sync that maps viewport pointer coordinates into local --mx/--my
 * on currently visible `.torch-ui` layers so mask-image illumination tracks accurately at any scroll.
 */
export function CursorStage({ children }: { children: ReactNode }) {
  const { liteMode, torchOn } = useSiteExperience()
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const isFine = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (!isFine || reduceMotion) return

    let pointerX = window.innerWidth * 0.5
    let pointerY = window.innerHeight * 0.5
    let ringX = pointerX
    let ringY = pointerY
    let visible = false
    let hoveringInteractive = false
    let pressed = false
    let rafId = 0

    const syncTorchElements = () => {
      if (liteMode || !torchOn) return
      const nodes = document.querySelectorAll<HTMLElement>(".torch-ui")
      if (nodes.length === 0) return

      const vh = window.innerHeight
      // Phase 1: batch all layout reads
      const updates: Array<{ el: HTMLElement; lx: number; ly: number }> = []
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i]
        const rect = el.getBoundingClientRect()
        if (rect.bottom < -120 || rect.top > vh + 120) continue
        updates.push({
          el,
          lx: pointerX - rect.left,
          ly: pointerY - rect.top,
        })
      }
      // Phase 2: batch all style writes (zero layout thrash)
      for (let i = 0; i < updates.length; i++) {
        const u = updates[i]
        u.el.style.setProperty("--mx", `${u.lx.toFixed(1)}px`)
        u.el.style.setProperty("--my", `${u.ly.toFixed(1)}px`)
      }
    }

    const tick = () => {
      if (document.hidden) {
        rafId = 0
        return
      }

      ringX += (pointerX - ringX) * 0.22
      ringY += (pointerY - ringY) * 0.22

      const ring = ringRef.current
      const dot = dotRef.current

      if (dot) {
        dot.style.opacity = visible ? "1" : "0"
        dot.style.transform = `translate3d(${pointerX.toFixed(1)}px, ${pointerY.toFixed(1)}px, 0) translate3d(-50%, -50%, 0)`
      }

      if (ring) {
        // Strict <=24px max: base 20px, hover 24px (1.2x), pressed 16px (0.8x)
        const scale = pressed ? 0.8 : hoveringInteractive ? 1.2 : 1
        ring.style.opacity = visible ? "1" : "0"
        ring.style.borderColor = hoveringInteractive
          ? "var(--accent, #E8B35A)"
          : "rgba(243, 239, 230, 0.72)"
        ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate3d(-50%, -50%, 0) scale(${scale})`
      }

      syncTorchElements()

      const settled =
        Math.abs(pointerX - ringX) < 0.15 && Math.abs(pointerY - ringY) < 0.15
      if (!settled) {
        rafId = requestAnimationFrame(tick)
      } else {
        rafId = 0
      }
    }

    const wake = () => {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const onMove = (e: PointerEvent) => {
      pointerX = e.clientX
      pointerY = e.clientY
      visible = true
      const target = e.target as HTMLElement | null
      hoveringInteractive = Boolean(
        target?.closest("a, button, summary, [role='button'], [data-magnetic]"),
      )
      wake()
    }

    const onDown = () => {
      pressed = true
      wake()
    }

    const onUp = () => {
      pressed = false
      wake()
    }

    const onLeave = () => {
      visible = false
      pressed = false
      wake()
    }

    const onScroll = () => {
      wake()
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("scroll", onScroll, { passive: true })

    wake()

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("scroll", onScroll)
    }
  }, [liteMode, torchOn])

  return (
    <div className="cursor-stage">
      {children}

      {/* Minimal 20px Ring (24px max on hover) — strictly transparent interior */}
      <div
        ref={ringRef}
        data-cursor=""
        aria-hidden="true"
        className="cursor-ring-only pointer-events-none fixed left-0 top-0 z-[95] h-5 w-5 opacity-0 transition-[border-color] duration-150"
      />

      {/* Crisp 4px Center Dot */}
      <div
        ref={dotRef}
        data-cursor=""
        aria-hidden="true"
        className="cursor-center-dot pointer-events-none fixed left-0 top-0 z-[96] h-1 w-1 opacity-0"
      />
    </div>
  )
}
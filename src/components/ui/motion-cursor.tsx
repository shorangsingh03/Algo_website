"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { useSiteExperience } from "@/lib/factionContext"

function canUseDesktopCursor(): boolean {
  if (typeof window === "undefined") return false
  if (window.innerWidth <= 820) return false
  const isFine = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false
  const isCoarse = window.matchMedia?.("(pointer: coarse), (hover: none)").matches ?? false
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  return isFine && !isCoarse && !reduceMotion
}

/**
 * Minimal <=24px Ring + Dot cinema cursor strictly for desktop fine pointers (> 820px).
 * Never renders any DOM node on touch devices or before real mouse pointer coordinates exist.
 */
export function CursorStage({ children }: { children: ReactNode }) {
  const { liteMode, torchOn } = useSiteExperience()
  const [enabled, setEnabled] = useState<boolean>(() => canUseDesktopCursor())
  const [hasCoords, setHasCoords] = useState(false)
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mq = window.matchMedia?.("(hover: hover) and (pointer: fine)")
    const update = () => {
      const ok = canUseDesktopCursor()
      setEnabled(ok)
      if (!ok) setHasCoords(false)
    }
    update()
    mq?.addEventListener?.("change", update)
    window.addEventListener("resize", update, { passive: true })
    return () => {
      mq?.removeEventListener?.("change", update)
      window.removeEventListener("resize", update)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return

    let pointerX = -100
    let pointerY = -100
    let ringX = -100
    let ringY = -100
    let visible = false
    let hoveringInteractive = false
    let pressed = false
    let rafId = 0

    const syncTorchElements = () => {
      if (liteMode || !torchOn || !visible) return
      const nodes = document.querySelectorAll<HTMLElement>(".torch-ui")
      if (nodes.length === 0) return

      const vh = window.innerHeight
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
      for (let i = 0; i < updates.length; i++) {
        const u = updates[i]
        u.el.style.setProperty("--mx", `${u.lx.toFixed(1)}px`)
        u.el.style.setProperty("--my", `${u.ly.toFixed(1)}px`)
      }
    }

    const tick = () => {
      if (document.hidden || !visible) {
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
      if (!rafId && !document.hidden && visible) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      if (!visible) {
        ringX = e.clientX
        ringY = e.clientY
        visible = true
        setHasCoords(true)
      }
      pointerX = e.clientX
      pointerY = e.clientY
      const target = e.target as HTMLElement | null
      hoveringInteractive = Boolean(
        target?.closest("a, button, summary, [role='button'], [data-magnetic]"),
      )
      wake()
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        visible = false
        setHasCoords(false)
        return
      }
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
      setHasCoords(false)
    }

    const onScroll = () => wake()

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("scroll", onScroll, { passive: true })

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("scroll", onScroll)
    }
  }, [enabled, liteMode, torchOn])

  return (
    <div className="cursor-stage">
      {children}

      {enabled && hasCoords && (
        <>
          <div
            ref={ringRef}
            data-cursor=""
            aria-hidden="true"
            className="cursor-ring-only pointer-events-none fixed left-0 top-0 z-[95] h-5 w-5 opacity-0 transition-[border-color] duration-150"
          />
          <div
            ref={dotRef}
            data-cursor=""
            aria-hidden="true"
            className="cursor-center-dot pointer-events-none fixed left-0 top-0 z-[96] h-1 w-1 opacity-0"
          />
        </>
      )}
    </div>
  )
}

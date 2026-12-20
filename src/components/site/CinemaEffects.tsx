import { lazy, Suspense, useEffect, useState } from "react"
import { subscribeFrameTelemetry } from "@/lib/frames"
import { useSiteExperience } from "@/lib/factionContext"

const DustCanvas = lazy(() => import("@/components/site/DustCanvas"))

function checkFinePointer(): boolean {
  if (typeof window === "undefined") return false
  const fine = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false
  const coarse = window.matchMedia?.("(pointer: coarse), (hover: none)").matches ?? false
  return fine && !coarse
}

export default function CinemaEffects() {
  const { liteMode, torchOn } = useSiteExperience()
  const [letterbox, setLetterbox] = useState(false)
  const [seamFlare, setSeamFlare] = useState(false)
  const [isFinePointer, setIsFinePointer] = useState<boolean>(() => checkFinePointer())
  const [isMobileWidth, setIsMobileWidth] = useState<boolean>(
    () => typeof window !== "undefined" && window.innerWidth <= 820,
  )

  useEffect(() => {
    const mq = window.matchMedia?.("(hover: hover) and (pointer: fine)")
    const onResize = () => {
      setIsFinePointer(checkFinePointer())
      setIsMobileWidth(window.innerWidth <= 820)
    }
    onResize()
    mq?.addEventListener?.("change", onResize)
    window.addEventListener("resize", onResize, { passive: true })
    window.addEventListener("orientationchange", onResize, { passive: true })
    return () => {
      mq?.removeEventListener?.("change", onResize)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("orientationchange", onResize)
    }
  }, [])

  useEffect(() => {
    return subscribeFrameTelemetry(({ isLetterbox, nearSeam }) => {
      setLetterbox(isLetterbox)
      setSeamFlare(nearSeam)
    })
  }, [])

  // RAF-driven --mx / --my CSS variables for additive Torch (strictly desktop fine pointers)
  useEffect(() => {
    if (liteMode || !torchOn || !isFinePointer) return

    let targetX = window.innerWidth * 0.52
    let targetY = window.innerHeight * 0.48
    let curX = targetX
    let curY = targetY
    let rafId = 0

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return
      targetX = e.clientX
      targetY = e.clientY
    }

    const tick = () => {
      if (!document.hidden) {
        curX += (targetX - curX) * 0.18
        curY += (targetY - curY) * 0.18
        document.documentElement.style.setProperty("--mx", `${curX.toFixed(1)}px`)
        document.documentElement.style.setProperty("--my", `${curY.toFixed(1)}px`)
      }
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("pointermove", onMove)
    }
  }, [liteMode, torchOn, isFinePointer])

  return (
    <>
      {/* Mobile-only 72px top fade curtain so scrolling text fades cleanly before reaching fixed nav */}
      <div aria-hidden="true" className="mobile-top-fade" />

      {/* Beat-Reactive Warm Screen Glow (strictly opacity 0..0.10, screen blend, off in Lite Mode) */}
      {!liteMode && (
        <div
          aria-hidden="true"
          className="beat-warm-glow pointer-events-none fixed inset-0 z-[3]"
        />
      )}

      {/* Lazy-Loaded Ambient Star Dust Canvas (off in Lite Mode) */}
      {!liteMode && (
        <Suspense fallback={null}>
          <DustCanvas />
        </Suspense>
      )}

      {/* Additive Torch Glow on footage scenes — desktop fine pointers ONLY */}
      {!liteMode && torchOn && isFinePointer && (
        <div
          aria-hidden="true"
          className="torch-additive-glow pointer-events-none fixed inset-0 z-[5]"
        />
      )}

      {/* Tiny Static Tiled 35mm Film Grain */}
      {!liteMode && (
        <div
          aria-hidden="true"
          className="film-grain pointer-events-none fixed inset-0 z-[6] opacity-[0.028] mix-blend-overlay"
        />
      )}

      {/* Coded Horizontal Anamorphic Flare at Scene Seams — intensity modulated by --beat */}
      {!liteMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-1/2 z-[7] h-[2px] -translate-y-1/2 transition-transform duration-500 ease-out"
          style={{
            mixBlendMode: "screen",
            opacity: seamFlare ? "calc(0.48 + var(--beat, 0) * 0.42)" : 0,
            transform: seamFlare
              ? "translate3d(0, -50%, 0) scaleX(1)"
              : "translate3d(0, -50%, 0) scaleX(0.35)",
            background:
              "linear-gradient(90deg, transparent 4%, rgba(var(--torch-rgb), 0.45) 34%, rgba(255,250,240,0.96) 50%, rgba(var(--torch-rgb), 0.45) 66%, transparent 96%)",
            boxShadow: "0 0 26px 4px rgba(var(--torch-rgb), 0.28)",
          }}
        />
      )}

      {/* 2.39:1 Cinema Letterbox Bars — desktop only (disabled below 820px width) */}
      {!liteMode && !isMobileWidth && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-30 bg-[#050505] transition-transform duration-700 ease-out"
            style={{
              height: "7.5svh",
              transform: letterbox ? "translate3d(0, 0%, 0)" : "translate3d(0, -102%, 0)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-[#050505] transition-transform duration-700 ease-out"
            style={{
              height: "7.5svh",
              transform: letterbox ? "translate3d(0, 0%, 0)" : "translate3d(0, 102%, 0)",
            }}
          />
        </>
      )}
    </>
  )
}

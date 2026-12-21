import { lazy, Suspense, useEffect, useState } from "react"
import { motion } from "framer-motion"
import type { BeatFlashKind } from "@/config/beats"
import { subscribeBeatEvents, subscribeFrameTelemetry } from "@/lib/frames"
import { useSiteExperience } from "@/lib/factionContext"

const DustCanvas = lazy(() => import("@/components/site/DustCanvas"))

function checkFinePointer(): boolean {
  if (typeof window === "undefined") return false
  const fine = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false
  const coarse = window.matchMedia?.("(pointer: coarse), (hover: none)").matches ?? false
  return fine && !coarse
}

interface ActiveFlash {
  id: number
  kind: BeatFlashKind
  durationMs: number
}

const FLASH_GRADIENTS: Record<BeatFlashKind, string> = {
  // Impact: warm orange-white core, never a flat white frame
  impact:
    "radial-gradient(circle at 52% 48%, rgba(255,248,236,0.92) 0%, rgba(255,172,82,0.72) 28%, rgba(226,94,54,0.34) 60%, rgba(5,5,5,0) 100%)",
  // Hyperjump: crisp ice-blue core
  hyperjump:
    "radial-gradient(circle at 50% 50%, rgba(235,248,255,0.88) 0%, rgba(132,208,255,0.62) 32%, rgba(68,148,245,0.24) 66%, rgba(5,5,5,0) 100%)",
  // Factions transition: brief warm gold-ivory pulse
  factions:
    "radial-gradient(circle at 50% 50%, rgba(255,247,232,0.78) 0%, rgba(232,179,90,0.42) 38%, rgba(5,5,5,0) 82%)",
}

export default function CinemaEffects() {
  const { liteMode, torchOn } = useSiteExperience()
  const [letterbox, setLetterbox] = useState(false)
  const [seamFlare, setSeamFlare] = useState(false)
  const [activeFlash, setActiveFlash] = useState<ActiveFlash | null>(null)
  const [impactPulseId, setImpactPulseId] = useState(0)
  const [isFinePointer, setIsFinePointer] = useState<boolean>(() => checkFinePointer())
  const [isMobileWidth, setIsMobileWidth] = useState<boolean>(
    () => typeof window !== "undefined" && window.innerWidth <= 820,
  )

  const reduceMotion =
    liteMode ||
    (typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false))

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

  // Subscribe to single-source beat flash & impact events from FrameBackdrop/beats.ts
  useEffect(() => {
    let flashTimer = 0
    let impactTimer = 0
    let seq = 0

    const unsub = subscribeBeatEvents((ev) => {
      if (ev.type === "flash") {
        const id = ++seq
        const dur = Math.max(480, Math.min(700, ev.durationMs))
        setActiveFlash({ id, kind: ev.kind, durationMs: dur })
        window.clearTimeout(flashTimer)
        flashTimer = window.setTimeout(() => setActiveFlash(null), dur + 60)
      } else if (ev.type === "impact" && !reduceMotion) {
        setImpactPulseId(++seq)
        window.clearTimeout(impactTimer)
        impactTimer = window.setTimeout(() => setImpactPulseId(0), 1750)
      }
    })

    return () => {
      unsub()
      window.clearTimeout(flashTimer)
      window.clearTimeout(impactTimer)
    }
  }, [reduceMotion])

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
      <div aria-hidden="true" className="mobile-top-fade" />

      {!liteMode && (
        <div
          aria-hidden="true"
          className="beat-warm-glow pointer-events-none fixed inset-0 z-[2]"
        />
      )}

      {!liteMode && (
        <Suspense fallback={null}>
          <DustCanvas />
        </Suspense>
      )}

      {!liteMode && torchOn && isFinePointer && (
        <div
          aria-hidden="true"
          className="torch-specular-glow pointer-events-none fixed inset-0 z-[3]"
        />
      )}

      {!liteMode && (
        <div
          aria-hidden="true"
          className="film-grain pointer-events-none fixed inset-0 z-[4] opacity-[0.024] mix-blend-overlay"
        />
      )}

      {/* Scene Seam Anamorphic Flare */}
      {!liteMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-1/2 z-[5] h-[2px] -translate-y-1/2 transition-transform duration-500 ease-out"
          style={{
            opacity: seamFlare ? "calc(0.45 + var(--beat, 0) * 0.4)" : 0,
            transform: seamFlare
              ? "translate3d(0, -50%, 0) scaleX(1)"
              : "translate3d(0, -50%, 0) scaleX(0.35)",
            background:
              "linear-gradient(90deg, transparent 4%, rgba(var(--torch-rgb), 0.45) 34%, rgba(255,250,240,0.96) 50%, rgba(var(--torch-rgb), 0.45) 66%, transparent 96%)",
            boxShadow: "0 0 24px 4px rgba(var(--torch-rgb), 0.24)",
          }}
        />
      )}

      {/* Reworked Beat Flash: 80ms fast rise -> <=120ms peak -> 400ms soft warm/ice-blue decay (NEVER >0.25s white) */}
      {activeFlash && (
        <motion.div
          key={activeFlash.id}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: [0, 0.94, 0.9, 0], scale: [0.92, 1.04, 1.08, 1.18] }}
          transition={{
            duration: activeFlash.durationMs / 1000,
            times: [0, 0.14, 0.32, 1],
            ease: [0.16, 1, 0.3, 1],
          }}
          className="pointer-events-none fixed inset-0 z-[8]"
          style={{ background: FLASH_GRADIENTS[activeFlash.kind] }}
        />
      )}

      {/* Impact Moment: Expanding Shockwave Ring (1.6s) + Anamorphic Hit Lens-Flare Streak (transform/opacity only) */}
      {!reduceMotion && impactPulseId > 0 && (
        <div
          key={impactPulseId}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[8] flex items-center justify-center overflow-hidden"
        >
          {/* Primary expanding shockwave ring */}
          <motion.span
            initial={{ scale: 0.12, opacity: 0 }}
            animate={{ scale: [0.12, 5.2, 11.5], opacity: [0, 0.85, 0] }}
            transition={{ duration: 1.6, times: [0, 0.22, 1], ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-28 w-28 rounded-full border-2 border-[#ffb978]"
            style={{
              boxShadow:
                "0 0 28px 4px rgba(255,152,66,0.45), inset 0 0 18px rgba(255,242,224,0.35)",
            }}
          />

          {/* Secondary subtle outer pressure wave */}
          <motion.span
            initial={{ scale: 0.18, opacity: 0 }}
            animate={{ scale: [0.18, 6.4, 13.5], opacity: [0, 0.45, 0] }}
            transition={{ duration: 1.5, delay: 0.09, times: [0, 0.2, 1], ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-28 w-28 rounded-full border border-[#fff2e0]/80"
          />

          {/* Impact horizontal lens-flare streak */}
          <motion.span
            initial={{ scaleX: 0.06, scaleY: 1, opacity: 0 }}
            animate={{ scaleX: [0.06, 1.15, 1.5], scaleY: [1, 2.4, 0.4], opacity: [0, 0.96, 0] }}
            transition={{ duration: 0.9, times: [0, 0.18, 1], ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-[3px] w-screen"
            style={{
              background:
                "linear-gradient(90deg, transparent 2%, rgba(226,94,54,0.5) 26%, rgba(255,248,236,1) 50%, rgba(226,94,54,0.5) 74%, transparent 98%)",
              boxShadow: "0 0 36px 6px rgba(255,156,74,0.45)",
            }}
          />
        </div>
      )}

      {/* 2.39:1 Cinema Letterbox Bars — desktop only */}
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

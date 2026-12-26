import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeft, Shield, Volume2, VolumeX } from "lucide-react"
import type { PortalConfig } from "@/config/portals"
import { navigateTo } from "@/lib/router"

interface PortalEntryHookProps {
  portal: PortalConfig
  autoEnter: boolean
  framesReady: boolean
  onEnter: (withAudio: boolean) => void
}

export default function PortalEntryHook({
  portal,
  autoEnter,
  framesReady,
  onEnter,
}: PortalEntryHookProps) {
  const [phase, setPhase] = useState<"ready" | "priming" | "igniting" | "gone">("ready")
  const pendingAudioRef = useRef<boolean>(true)
  const safetyTimerRef = useRef<number>(0)

  const openShutters = useCallback(
    (withAudio: boolean) => {
      if (safetyTimerRef.current) {
        window.clearTimeout(safetyTimerRef.current)
        safetyTimerRef.current = 0
      }
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
      setPhase("igniting")
      onEnter(withAudio)
      window.setTimeout(() => {
        setPhase("gone")
      }, reduced ? 80 : 760)
    },
    [onEnter],
  )

  const trigger = useCallback(
    (withAudio: boolean) => {
      if (phase !== "ready") return
      pendingAudioRef.current = withAudio
      // Wait for Frame 1 so shutters never part onto a blank black canvas
      if (framesReady) {
        openShutters(withAudio)
      } else {
        setPhase("priming")
        safetyTimerRef.current = window.setTimeout(() => {
          openShutters(pendingAudioRef.current)
        }, 900)
      }
    },
    [phase, framesReady, openShutters],
  )

  // Complete shutter reveal the instant Frame 1 decodes if user clicked early
  useEffect(() => {
    if (phase === "priming" && framesReady) {
      openShutters(pendingAudioRef.current)
    }
  }, [phase, framesReady, openShutters])

  // Arriving from "/" (Enter Arena): wait briefly for Frame 1 then smoothly part shutters
  useEffect(() => {
    if (!autoEnter || phase !== "ready") return
    if (framesReady) {
      const t = window.setTimeout(() => openShutters(true), 120)
      return () => window.clearTimeout(t)
    }
    const fallback = window.setTimeout(() => openShutters(true), 900)
    return () => window.clearTimeout(fallback)
  }, [autoEnter, framesReady, phase, openShutters])

  useEffect(() => {
    return () => {
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (phase === "gone") return
    const prev = document.documentElement.style.overflow
    if ((phase === "ready" || phase === "priming") && !autoEnter) {
      document.documentElement.style.overflow = "hidden"
    }
    return () => {
      document.documentElement.style.overflow = prev
    }
  }, [phase, autoEnter])

  useEffect(() => {
    if (phase !== "ready" || autoEnter) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        trigger(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [phase, autoEnter, trigger])

  if (phase === "gone") return null

  const igniting = phase === "igniting"
  const priming = phase === "priming"

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Enter ${portal.title} Arena`}
      className={`portal-root fixed inset-0 z-50 overflow-hidden ${
        igniting ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* UPPER STEEL SHUTTER (Solid GPU transform -> locked 60fps transform!) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1/2 border-b border-stellar/35 bg-[#050505] will-change-transform"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 65% 95% at 50% 100%, rgba(232,179,90,0.11) 0%, rgba(234,106,43,0.05) 45%, #050505 86%)",
          transform: igniting ? "translate3d(0, -104%, 0)" : "translate3d(0, 0, 0)",
          transition: "transform 620ms cubic-bezier(0.76, 0, 0.24, 1)",
          transitionDelay: igniting ? "100ms" : "0ms",
        }}
      >
        <div
          className="absolute inset-x-0 bottom-0 h-1 opacity-40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, rgba(232,179,90,0.55) 0 10px, transparent 10px 22px)",
          }}
        />
      </div>

      {/* LOWER STEEL SHUTTER */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1/2 border-t border-stellar/25 bg-[#050505] will-change-transform"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 65% 95% at 50% 0%, rgba(232,179,90,0.08) 0%, #050505 72%)",
          transform: igniting ? "translate3d(0, 104%, 0)" : "translate3d(0, 0, 0)",
          transition: "transform 620ms cubic-bezier(0.76, 0, 0.24, 1)",
          transitionDelay: igniting ? "100ms" : "0ms",
        }}
      >
        <div
          className="absolute inset-x-0 top-0 h-1 opacity-30"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, rgba(232,179,90,0.45) 0 10px, transparent 10px 22px)",
          }}
        />
      </div>

      {/* Perimeter HUD */}
      <div
        className="pointer-events-none fixed inset-5 z-20 flex flex-col justify-between transition-opacity duration-200 sm:inset-9"
        style={{ opacity: igniting ? 0 : 1 }}
      >
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTo("/")}
            className="font-mono-hud portal-label pointer-events-auto inline-flex min-h-[44px] items-center gap-2 text-starlight/80 transition hover:text-stellarlight"
          >
            <ArrowLeft className="h-4 w-4 text-stellar" />
            <span>Back to Orbit</span>
          </button>

          <span className="font-mono-hud portal-label hidden items-center gap-2 text-starlight/70 sm:inline-flex">
            <Shield className="h-3.5 w-3.5 text-stellar" />
            <span>ALGORHYTHM 2027 · VIT MUMBAI</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 font-mono-hud portal-label text-starlight/60">
          <span className="flex items-center gap-2 text-stellar">
            <span className="h-1.5 w-1.5 rounded-full bg-stellar" />
            <span>{framesReady ? "ARENA FEED · READY" : "LOADING FIRST FRAME..."}</span>
          </span>
          <span>{portal.venue}</span>
        </div>
      </div>

      {/* Clean Compact Center Hook */}
      <div
        className="relative z-20 flex h-full w-full flex-col items-center justify-center px-6 text-center"
        style={{
          opacity: igniting ? 0 : 1,
          transform: igniting ? "scale(1.04)" : "scale(1)",
          transition: "opacity 200ms ease, transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <span className="font-mono-hud portal-label text-stellar">{portal.code}</span>

        <h1 className="font-wordmark hero-wordmark-tone portal-hero-title mt-3 font-bold uppercase">
          {portal.title}
        </h1>

        <p className="font-mono-hud portal-label portal-figure mt-3 text-starlight/80">
          {portal.hookSubtitle}
        </p>

        <div
          aria-hidden="true"
          className="mt-6 h-px w-40"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(232,179,90,0.8) 50%, transparent 100%)",
          }}
        />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => trigger(true)}
            className="group inline-flex min-h-[46px] items-center justify-center gap-2.5 bg-[#F3EFE6] px-7 font-wordmark text-xs font-bold uppercase tracking-[0.2em] text-[#050505] transition hover:bg-stellarlight"
          >
            <Volume2 className="h-4 w-4" />
            <span>
              {autoEnter || priming ? "OPENING ARENA..." : "ENTER ARENA"}
            </span>
          </button>

          {!autoEnter && (
            <button
              type="button"
              onClick={() => trigger(false)}
              className="font-mono-hud portal-label inline-flex min-h-[46px] items-center gap-2 border border-starlight/25 bg-[#050505] px-5 text-starlight/80 transition hover:border-stellar/60 hover:text-white"
            >
              <VolumeX className="h-4 w-4" />
              <span>Muted</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from "react"
import { ArrowRight, VolumeX } from "lucide-react"
import type { SharedArenaContent } from "@/content/events/arenaTypes"
import { PORTAL_TEXT_V3 } from "@/components/portal/arena/portalFlags"

export default function SharedArenaEntryHook({
  arena,
  autoEnter = false,
  framesReady,
  onEnter,
}: {
  arena: SharedArenaContent
  autoEnter?: boolean
  framesReady: boolean
  onEnter: (withAudio: boolean) => void
}) {
  const [phase, setPhase] = useState<"gate" | "opening" | "done">("gate")
  const primaryBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (phase !== "gate") return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    primaryBtnRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [phase])

  const trigger = (withAudio: boolean) => {
    if (phase !== "gate") return
    setPhase("opening")
    onEnter(withAudio)
    window.setTimeout(() => setPhase("done"), 620)
  }

  useEffect(() => {
    if (autoEnter && framesReady && phase === "gate") {
      const id = window.setTimeout(() => trigger(true), 120)
      return () => window.clearTimeout(id)
    }
    return undefined
  }, [autoEnter, framesReady, phase])

  if (phase === "done") return null

  const cleanEyebrow = arena.subtitle
    ? `ARENA ${arena.arenaNumber} · ${arena.subtitle}`
    : `ARENA ${arena.arenaNumber} · ALGORHYTHM 2027`

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Enter ${arena.title} arena`}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {/* Top & bottom orbital bay shutters */}
      <div
        className="absolute inset-x-0 top-0 h-1/2 bg-[#050505] transition-transform duration-500 ease-out"
        style={{
          transform: phase === "opening" ? "translateY(-102%)" : "translateY(0)",
          borderBottom: `1px solid ${arena.theme.accentHex}44`,
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#050505] transition-transform duration-500 ease-out"
        style={{
          transform: phase === "opening" ? "translateY(102%)" : "translateY(0)",
          borderTop: "1px solid rgba(243,239,230,0.14)",
        }}
      />

      {/* Subtle Orbital Ring & Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: phase === "opening" ? 0 : 1,
          background: `radial-gradient(ellipse 56% 38% at 50% 46%, ${arena.theme.glowRgba} 0%, rgba(5,5,5,0) 72%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-500 sm:h-[460px] sm:w-[460px]"
        style={{
          opacity: phase === "opening" ? 0 : 0.22,
          transform:
            phase === "opening"
              ? "translate(-50%, -50%) scale(1.2)"
              : "translate(-50%, -50%) scale(1)",
          border: `1px solid ${arena.theme.accentHex}`,
        }}
      />

      {/* Minimal 3-Element Launch Lockup (Zero Clutter) */}
      <div
        className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-6 text-center transition-all duration-300"
        style={{
          opacity: phase === "opening" ? 0 : 1,
          transform: phase === "opening" ? "scale(0.96)" : "scale(1)",
        }}
      >
        <span className={PORTAL_TEXT_V3 ? "font-mono-hud ar-v3-eyebrow" : "font-mono-hud ar-eyebrow"}>
          {cleanEyebrow}
        </span>

        <h1
          className={
            PORTAL_TEXT_V3
              ? "font-wordmark ar-v3-hero-title mt-3 font-bold uppercase"
              : "font-wordmark ar-hero-title mt-3 font-bold uppercase"
          }
          style={{
            textShadow: `0 6px 28px rgba(0,0,0,0.95), 0 0 36px ${arena.theme.glowRgba}`,
          }}
        >
          {arena.title}
        </h1>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            ref={primaryBtnRef}
            type="button"
            onClick={() => trigger(true)}
            className="font-mono-hud ar-v3-label inline-flex min-h-[48px] items-center gap-2.5 bg-[#F3EFE6] px-8 font-semibold text-[#050505] transition hover:bg-white"
            style={{ textShadow: "none", color: "#050505" }}
          >
            <span>{framesReady ? arena.gateCtaLabel : "Preparing Arena..."}</span>
            <ArrowRight className="h-4 w-4 text-[#050505]" />
          </button>

          <button
            type="button"
            onClick={() => trigger(false)}
            className="font-mono-hud ar-v3-label inline-flex min-h-[48px] items-center gap-2 border border-[#F3EFE6]/35 bg-[#050505]/70 px-6 text-[#F3EFE6] transition hover:border-white hover:text-white"
          >
            <VolumeX className="h-4 w-4" style={{ color: arena.theme.accentHex }} />
            <span>Enter Muted</span>
          </button>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from "react"
import { ArrowRight, VolumeX } from "lucide-react"
import { CODETHON_CONTENT } from "@/content/events/codethon"
import { CODEATHON_TEXT_V2 } from "@/components/portal/codethon/codethonFlags"
import { getCodethonArenaTag } from "@/components/portal/codethon/codethonArenas"

export default function CodethonEntryHook({
  autoEnter = false,
  framesReady,
  onEnter,
}: {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Enter ${CODETHON_CONTENT.title} bridge`}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {/* Top & bottom cockpit shutters */}
      <div
        className="absolute inset-x-0 top-0 h-1/2 bg-[#050505] transition-transform duration-500 ease-out"
        style={{
          transform: phase === "opening" ? "translateY(-102%)" : "translateY(0)",
          borderBottom: CODEATHON_TEXT_V2
            ? "1px solid rgba(125,211,252,0.24)"
            : "1px solid rgba(56,189,248,0.28)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#050505] transition-transform duration-500 ease-out"
        style={{
          transform: phase === "opening" ? "translateY(102%)" : "translateY(0)",
          borderTop: "1px solid rgba(243,239,230,0.16)",
        }}
      />

      {/* Ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: phase === "opening" ? 0 : 1,
          background: CODEATHON_TEXT_V2
            ? "radial-gradient(ellipse 54% 40% at 50% 48%, rgba(125,211,252,0.10) 0%, rgba(5,5,5,0) 100%)"
            : "radial-gradient(ellipse 56% 42% at 50% 48%, rgba(56,189,248,0.14) 0%, rgba(232,179,90,0.05) 55%, rgba(5,5,5,0) 100%)",
        }}
      />

      {/* Center cockpit launch card */}
      <div
        className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-6 text-center transition-all duration-300"
        style={{
          opacity: phase === "opening" ? 0 : 1,
          transform: phase === "opening" ? "scale(0.96)" : "scale(1)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${CODEATHON_TEXT_V2 ? "bg-[#7DD3FC]" : "bg-[#38BDF8]"}`}
          />
          <span className={CODEATHON_TEXT_V2 ? "font-mono-hud ct-v2-eyebrow" : "font-mono-hud ct-label text-[#38BDF8]"}>
            {CODEATHON_TEXT_V2 ? getCodethonArenaTag() : CODETHON_CONTENT.code}
          </span>
        </div>

        <h1
          className={
            CODEATHON_TEXT_V2
              ? "font-wordmark ct-v2-hero-title mt-3 font-bold uppercase whitespace-nowrap"
              : "font-wordmark ct-hero-title mt-3 font-bold uppercase"
          }
        >
          {CODETHON_CONTENT.title}
        </h1>

        <p
          className={
            CODEATHON_TEXT_V2
              ? "font-mono-hud ct-v2-meta-label mt-4 text-[#F3EFE6]/90"
              : "font-mono-hud ct-label mt-3 text-[#E8B35A]"
          }
        >
          {CODETHON_CONTENT.motto}
        </p>

        <p
          className={
            CODEATHON_TEXT_V2
              ? "font-mono-hud ct-figure ct-v2-meta-label mt-2"
              : "font-mono-hud ct-figure mt-2 text-[12px] tracking-[0.14em] text-starlight/75"
          }
        >
          {CODETHON_CONTENT.hookSubtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          {CODEATHON_TEXT_V2 ? (
            <>
              <button
                ref={primaryBtnRef}
            type="button"
                onClick={() => trigger(true)}
                className="font-mono-hud ct-v2-meta-label inline-flex min-h-[48px] items-center gap-2.5 bg-[#F3EFE6] px-7 font-semibold text-[#050505] transition hover:bg-white"
                style={{ textShadow: "none", color: "#050505" }}
              >
                <span>{framesReady ? "Enter Command Bridge" : "Initializing Decks..."}</span>
                <ArrowRight className="h-4 w-4 text-[#050505]" />
              </button>

              <button
                type="button"
                onClick={() => trigger(false)}
                className="font-mono-hud ct-v2-meta-label inline-flex min-h-[48px] items-center gap-2 border border-[#F3EFE6]/40 bg-transparent px-6 text-[#F3EFE6] transition hover:border-[#7DD3FC] hover:text-white"
              >
                <VolumeX className="h-4 w-4 text-[#7DD3FC]" />
                <span>Enter Muted</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => trigger(true)}
                className="font-mono-hud ct-label inline-flex min-h-[48px] items-center gap-2.5 bg-[#F3EFE6] px-7 font-semibold text-[#050505] transition hover:bg-[#7DD3FC]"
              >
                <span>{framesReady ? "Enter Command Bridge" : "Initializing Decks..."}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => trigger(false)}
                className="font-mono-hud ct-label inline-flex min-h-[48px] items-center gap-2 border border-starlight/30 px-5 text-starlight/80 transition hover:border-[#38BDF8] hover:text-white"
              >
                <VolumeX className="h-4 w-4 text-[#38BDF8]" />
                <span>Enter Muted</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

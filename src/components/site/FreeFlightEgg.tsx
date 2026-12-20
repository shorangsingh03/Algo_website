import { useEffect, useRef } from "react"
import { X } from "lucide-react"
import { useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"

export default function FreeFlightEgg() {
  const { freeFlightOpen, setFreeFlightOpen } = useSiteExperience()
  const hudRef = useRef<HTMLDivElement>(null)

  // Desktop keyboard triggers: press F or type "ignite"
  useEffect(() => {
    let typed = ""
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return

      if (e.key === "Escape" && freeFlightOpen) {
        setFreeFlightOpen(false)
        return
      }
      if ((e.key === "f" || e.key === "F") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setFreeFlightOpen(!freeFlightOpen)
        spaceAudio.playHyperjumpWhoosh()
        return
      }
      if (e.key.length === 1) {
        typed = (typed + e.key.toLowerCase()).slice(-6)
        if (typed === "ignite") {
          typed = ""
          setFreeFlightOpen(true)
          spaceAudio.playHyperjumpWhoosh()
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [freeFlightOpen, setFreeFlightOpen])

  // Apply live pointer-parallax directly to the background FrameBackdrop canvas!
  useEffect(() => {
    if (!freeFlightOpen) return
    const canvas = document.querySelector<HTMLCanvasElement>("#top canvas")
    const contentLayer = document.getElementById("site-content-layer")
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    if (contentLayer) {
      contentLayer.style.transition = "opacity 400ms ease"
      contentLayer.style.opacity = "0"
      contentLayer.style.pointerEvents = "none"
    }

    let targetX = 0
    let targetY = 0
    let curX = 0
    let curY = 0
    let rafId = 0

    const onMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2
      targetY = (e.clientY / window.innerHeight - 0.5) * 2
    }

    const tick = () => {
      curX += (targetX - curX) * 0.08
      curY += (targetY - curY) * 0.08
      if (canvas) {
        canvas.style.transform = `scale(1.12) translate3d(${(-curX * 36).toFixed(1)}px, ${(-curY * 24).toFixed(1)}px, 0)`
      }
      if (hudRef.current) {
        hudRef.current.style.transform = `translate3d(${(curX * 16).toFixed(1)}px, ${(curY * 12).toFixed(1)}px, 0)`
      }
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("pointermove", onMove)
      document.body.style.overflow = prevOverflow
      if (canvas) canvas.style.transform = ""
      if (contentLayer) {
        contentLayer.style.opacity = ""
        contentLayer.style.pointerEvents = ""
      }
    }
  }, [freeFlightOpen])

  if (!freeFlightOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Free-Look Mode"
      className="fixed inset-0 z-[85] pointer-events-none"
    >
      {/* Subtle floating optical reticle tracking pointer parallax */}
      <div className="fixed inset-0 flex items-center justify-center">
        <div
          ref={hudRef}
          className="flex h-28 w-28 items-center justify-center rounded-full border border-starlight/25"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-stellar" />
        </div>
      </div>

      <div className="font-mono-hud pointer-events-auto fixed inset-x-6 top-6 flex items-center justify-between text-[11px] uppercase tracking-[0.24em] text-starlight sm:inset-x-10">
        <span className="cinema-legible text-stellar">Free-Look Mode · Live Frame Parallax</span>
        <button
          type="button"
          onClick={() => setFreeFlightOpen(false)}
          className="inline-flex min-h-10 items-center gap-2 border border-starlight/30 bg-[#050505]/70 px-4 py-2 text-starlight transition hover:border-stellar"
        >
          <X className="h-4 w-4" /> Exit (ESC / F)
        </button>
      </div>

      <div className="font-mono-hud cinema-legible fixed inset-x-6 bottom-8 text-center text-[11px] uppercase tracking-[0.22em] text-starlight/80">
        Move pointer to inspect the current deep-space frame · Press F or ESC to return
      </div>
    </div>
  )
}

import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react"
import { activeSet, frameUrl } from "@/lib/frames"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

const CONCURRENCY = 6
const SAFETY_MS = 8000
const READY_AFTER_DESKTOP = 40
const READY_AFTER_MOBILE = 16
const INTRO_SEEN_KEY = "algorhythm_intro_seen_v1"

function detectTouch(): boolean {
  if (typeof window === "undefined") return false
  return (
    (window.matchMedia?.("(pointer: coarse), (hover: none)").matches ?? false) ||
    window.innerWidth <= 820
  )
}

function readIntroSeen(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1"
  } catch {
    return false
  }
}

export default function SiteLoader({
  onIgnite,
  onWarmExperience,
}: {
  onIgnite: (withAudio: boolean) => void
  onWarmExperience?: () => void
}) {
  const { liteMode } = useSiteExperience()
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [phase, setPhase] = useState<"loading" | "igniting" | "gone">("loading")
  const [isTouchOrMobile, setIsTouchOrMobile] = useState<boolean>(() => detectTouch())
  const [isReturning] = useState<boolean>(() => readIntroSeen())

  useLayoutEffect(() => {
    document.getElementById("boot-loader")?.remove()
  }, [])

  useEffect(() => {
    const onResize = () => setIsTouchOrMobile(detectTouch())
    window.addEventListener("resize", onResize, { passive: true })
    window.addEventListener("orientationchange", onResize, { passive: true })
    return () => {
      window.removeEventListener("resize", onResize)
      window.removeEventListener("orientationchange", onResize)
    }
  }, [])

  useEffect(() => {
    const mobile = detectTouch()
    const set = activeSet(liteMode)
    const step = liteMode ? 2 : 1
    const readyAfter = mobile ? READY_AFTER_MOBILE : READY_AFTER_DESKTOP
    const priorityIndices: number[] = []
    const limit = Math.min(readyAfter, set.count)

    for (let i = 0; i < limit; i += step) {
      priorityIndices.push(i)
    }

    const openTarget = Math.max(1, priorityIndices.length)
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    root.style.overflow = "hidden"
    window.scrollTo(0, 0)

    let cancelled = false
    let loadedPriority = 0
    let pCursor = 0
    let active = 0
    let markedReady = false
    let lastProgressPaintMs = 0

    const markReady = () => {
      if (markedReady || cancelled) return
      markedReady = true
      setProgress(1)
      setReady(true)
    }

    const pumpPriority = () => {
      while (!cancelled && active < CONCURRENCY && pCursor < priorityIndices.length) {
        const index = priorityIndices[pCursor++]
        active++
        fetch(frameUrl(set, index))
          .then((response) => (response.ok ? response.blob() : null))
          .catch(() => null)
          .then(() => {
            active--
            loadedPriority++
            if (!cancelled && !markedReady) {
              const now = performance.now()
              if (loadedPriority >= openTarget || now - lastProgressPaintMs >= 100) {
                lastProgressPaintMs = now
                setProgress(Math.min(loadedPriority, openTarget) / openTarget)
              }
            }
            if (loadedPriority >= openTarget) markReady()
            else pumpPriority()
          })
      }
    }

    const safety = window.setTimeout(markReady, SAFETY_MS)
    const startRaf = requestAnimationFrame(pumpPriority)

    return () => {
      cancelled = true
      cancelAnimationFrame(startRaf)
      window.clearTimeout(safety)
      root.style.overflow = previousOverflow
    }
  }, [liteMode])

  const revealTotalMs = isReturning ? 1400 : 2800
  const speedScale = isReturning ? 0.5 : 1

  const warmSound = () => {
    onWarmExperience?.()
    // Only preload the first music cue when the user shows intent to enter WITH sound.
    void spaceAudio.preloadFirstCue()
  }

  const triggerReveal = (withAudio: boolean) => {
    if (phase !== "loading") return
    onWarmExperience?.()
    spaceAudio.onIgnite(withAudio)
    onIgnite(withAudio)
    document.documentElement.style.overflow = ""
    setPhase("igniting")

    window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(INTRO_SEEN_KEY, "1")
      } catch {
        // ignore private-mode storage errors
      }
    }, 600)

    window.setTimeout(() => setPhase("gone"), revealTotalMs)
  }

  useEffect(() => {
    if (!ready || phase !== "loading") return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        triggerReveal(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [ready, phase])

  if (phase === "gone") return null

  const percent = Math.round(progress * 100)
  const igniting = phase === "igniting"
  const crosshairScale = (0.06 + progress * 0.12).toFixed(3)
  const crosshairOp = (0.25 + progress * 0.25).toFixed(3)

  return (
    <div
      role="status"
      aria-live="polite"
      className={`sl-root${igniting ? " is-igniting" : ""}`}
      style={{ "--ign": String(speedScale) } as CSSProperties}
    >
      <div aria-hidden="true" className="sl-bg" />

      <div className="sl-meta">
        <div className="sl-row">
          <span>VIT MUMBAI · 19.02°N</span>
          <span>ALGORHYTHM · 2027</span>
        </div>
        <div className="sl-row">
          <span style={{ color: "rgba(243,239,230,0.9)" }}>
            {ready ? "HORIZON ALIGNED" : `CALIBRATING ${String(percent).padStart(3, "0")}%`}
          </span>
          <span>72.87°E · DEEP SPACE</span>
        </div>
      </div>

      <div className="sl-stage">
        <div className="sl-ring-wrap">
          <svg viewBox="0 0 360 360" aria-hidden="true" className="sl-svg-cw">
            <circle cx="180" cy="180" r="168" fill="none" stroke="rgba(243,239,230,0.16)" strokeWidth="0.75" strokeDasharray="2 8" />
            <circle
              cx="180"
              cy="180"
              r="142"
              fill="none"
              stroke="rgba(243,239,230,0.3)"
              strokeWidth="0.85"
              strokeDasharray={`${Math.round(progress * 892)} 892`}
              strokeLinecap="round"
              transform="rotate(-90 180 180)"
            />
            <line x1="180" y1="6" x2="180" y2="20" stroke="rgba(243,239,230,0.45)" strokeWidth="1" />
            <line x1="180" y1="340" x2="180" y2="354" stroke="rgba(243,239,230,0.45)" strokeWidth="1" />
            <line x1="6" y1="180" x2="20" y2="180" stroke="rgba(243,239,230,0.45)" strokeWidth="1" />
            <line x1="340" y1="180" x2="354" y2="180" stroke="rgba(243,239,230,0.45)" strokeWidth="1" />
          </svg>

          <svg viewBox="0 0 260 260" aria-hidden="true" className="sl-svg-ccw">
            <circle cx="130" cy="130" r="112" fill="none" stroke="rgba(var(--accent-rgb), 0.34)" strokeWidth="0.85" strokeDasharray="48 18 6 18" />
            <circle cx="130" cy="18" r="2.5" fill="var(--accent)" />
          </svg>

          <div aria-hidden="true" className="sl-fx">
            <span
              className="sl-xh"
              style={igniting ? undefined : { transform: `scaleX(${crosshairScale})`, opacity: crosshairOp }}
            />
            <span
              className="sl-xv"
              style={igniting ? undefined : { transform: `scaleY(${crosshairScale})`, opacity: crosshairOp }}
            />
            {igniting && (
              <>
                <span className="sl-diag sl-diag-a" />
                <span className="sl-diag sl-diag-b" />
                <span className="sl-flare" />
                <span className="sl-shock sl-shock-r" />
                <span className="sl-shock sl-shock-w" />
                <span className="sl-shock sl-shock-b" />
                <span className="sl-bloom" />
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!ready}
            onPointerEnter={warmSound}
            onFocus={warmSound}
            onTouchStart={warmSound}
            onClick={() => triggerReveal(true)}
            aria-label="Enter ALGORHYTHM with sound"
            className={`sl-btn${ready && !igniting ? " is-ready" : ""}`}
          >
            <span className="sl-core" />
            <span className="sl-enter">Enter</span>
          </button>
        </div>

        <div className="sl-copy">
          <p className="sl-sub">
            {ready
              ? isTouchOrMobile
                ? "TAP TO ENTER · SOUND ON"
                : "Select the singularity or press Enter · Sound on"
              : "Aligning optical frames"}
          </p>

          <div className="sl-silent-slot">
            <button
              type="button"
              disabled={!ready}
              tabIndex={ready ? 0 : -1}
              onPointerEnter={onWarmExperience}
              onFocus={onWarmExperience}
              onTouchStart={onWarmExperience}
              onClick={() => triggerReveal(false)}
              className={`sl-silent${ready ? " is-ready" : ""}`}
            >
              Continue silently
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

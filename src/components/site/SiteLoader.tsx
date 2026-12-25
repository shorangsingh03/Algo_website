import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react"
import { MEDIA_CONFIG } from "@/config/media"
import { activeSet, frameUrl } from "@/lib/frames"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

const CONCURRENCY = 6
const SAFETY_MS = 8000
const READY_AFTER_DESKTOP = MEDIA_CONFIG.preloadCount
const READY_AFTER_MOBILE = 24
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
      void spaceAudio.preloadFirstCue()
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
  const crosshairOp = (0.22 + progress * 0.24).toFixed(3)
  const arcLen = Math.round(progress * 905)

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
          <span>
            VIT MUMBAI · <span className="sl-num">19.02°N</span>
          </span>
          <span>
            TECHNICAL COUNCIL · <span className="sl-num">2027</span>
          </span>
        </div>
        <div className="sl-row">
          <span style={{ color: ready ? "rgba(232,179,90,0.88)" : "rgba(243,239,230,0.78)" }}>
            {ready ? (
              "HORIZON LOCKED"
            ) : (
              <>
                CALIBRATING <span className="sl-num">{String(percent).padStart(3, "0")}%</span>
              </>
            )}
          </span>
          <span>
            <span className="sl-num">72.87°E</span> · DEEP SPACE
          </span>
        </div>
      </div>

      <div className="sl-stage">
        <p className="sl-kicker">ALGORHYTHM · 2027</p>

        <div className="sl-ring-wrap">
          <div aria-hidden="true" className="sl-aura" />

          <svg viewBox="0 0 360 360" aria-hidden="true" className="sl-svg-cw">
            <circle
              cx="180"
              cy="180"
              r="168"
              fill="none"
              stroke="rgba(243,239,230,0.12)"
              strokeWidth="0.75"
              strokeDasharray="1 9"
            />
            <circle
              cx="180"
              cy="180"
              r="144"
              fill="none"
              stroke="rgba(243,239,230,0.09)"
              strokeWidth="0.75"
            />
            <circle
              cx="180"
              cy="180"
              r="144"
              fill="none"
              stroke="rgba(232,179,90,0.72)"
              strokeWidth="1.15"
              strokeDasharray={`${arcLen} 905`}
              strokeLinecap="round"
              transform="rotate(-90 180 180)"
            />
            <line x1="180" y1="6" x2="180" y2="18" stroke="rgba(232,179,90,0.55)" strokeWidth="1" />
            <line x1="180" y1="342" x2="180" y2="354" stroke="rgba(232,179,90,0.55)" strokeWidth="1" />
            <line x1="6" y1="180" x2="18" y2="180" stroke="rgba(232,179,90,0.55)" strokeWidth="1" />
            <line x1="342" y1="180" x2="354" y2="180" stroke="rgba(232,179,90,0.55)" strokeWidth="1" />
          </svg>

          <svg viewBox="0 0 260 260" aria-hidden="true" className="sl-svg-ccw">
            <circle
              cx="130"
              cy="130"
              r="112"
              fill="none"
              stroke="rgba(232,179,90,0.26)"
              strokeWidth="0.8"
              strokeDasharray="56 22 4 22"
            />
            <circle cx="130" cy="18" r="2.2" fill="#E8B35A" />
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
            onPointerEnter={onWarmExperience}
            onFocus={onWarmExperience}
            onTouchStart={onWarmExperience}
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
                ? "Tap to enter · Sound on"
                : "Enter experience · Sound on"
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
              Enter muted
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

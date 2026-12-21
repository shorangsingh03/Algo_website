import { useEffect, useLayoutEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { MEDIA_CONFIG } from "@/config/media"
import { activeSet, frameUrl } from "@/lib/frames"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

const CONCURRENCY = 6
const SAFETY_MS = 8000
const READY_AFTER = MEDIA_CONFIG.preloadCount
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

export default function SiteLoader({ onIgnite }: { onIgnite: (withAudio: boolean) => void }) {
  const { liteMode } = useSiteExperience()
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [phase, setPhase] = useState<"loading" | "igniting" | "gone">("loading")
  const [isTouchOrMobile, setIsTouchOrMobile] = useState<boolean>(() => detectTouch())
  // Read returning-visitor state once on mount (before we mark sessionStorage after reveal starts)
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
    void spaceAudio.preloadFirstCue()

    const set = activeSet(liteMode)
    const step = liteMode ? 2 : 1
    const priorityIndices: number[] = []
    const idleIndices: number[] = []

    for (let i = 0; i < set.count; i += step) {
      if (i < READY_AFTER) priorityIndices.push(i)
      else idleIndices.push(i)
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

    const startIdleStream = () => {
      let iCursor = 0
      const schedule =
        typeof window.requestIdleCallback === "function"
          ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 1800 })
          : (cb: () => void) => window.setTimeout(cb, 140)

      const pumpIdle = () => {
        if (cancelled || iCursor >= idleIndices.length) return
        if (document.hidden) {
          schedule(pumpIdle)
          return
        }
        const chunk = idleIndices.slice(iCursor, iCursor + 4)
        iCursor += 4
        void Promise.all(
          chunk.map((idx) =>
            fetch(frameUrl(set, idx), { priority: "low" } as RequestInit)
              .then((r) => (r.ok ? r.blob() : null))
              .catch(() => null),
          ),
        ).then(() => {
          if (!cancelled && iCursor < idleIndices.length) schedule(pumpIdle)
        })
      }

      schedule(pumpIdle)
    }

    const markReady = () => {
      if (markedReady || cancelled) return
      markedReady = true
      setProgress(1)
      setReady(true)
      startIdleStream()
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
              setProgress(Math.min(loadedPriority, openTarget) / openTarget)
            }
            if (loadedPriority >= openTarget) markReady()
            else pumpPriority()
          })
      }
    }

    const safety = window.setTimeout(markReady, SAFETY_MS)
    pumpPriority()

    return () => {
      cancelled = true
      window.clearTimeout(safety)
      root.style.overflow = previousOverflow
    }
  }, [liteMode])

  const revealTotalMs = isReturning ? 1400 : 2800
  const speedScale = isReturning ? 0.5 : 1

  const triggerReveal = (withAudio: boolean) => {
    if (phase !== "loading") return
    spaceAudio.onIgnite(withAudio)
    onIgnite(withAudio)
    document.documentElement.style.overflow = ""
    setPhase("igniting")

    // Mark sessionStorage after FrameBackdrop & SiteHero have read initial returning state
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

  const ringScaleMid = isTouchOrMobile ? 2.1 : 4.8
  const ringScaleEnd = isTouchOrMobile ? 3.2 : 9.2
  const outerRingExit = isTouchOrMobile ? "scale-[1.35] opacity-0" : "scale-[2.2] opacity-0"
  const innerRingExit = isTouchOrMobile ? "scale-[1.6] opacity-0" : "scale-[2.8] opacity-0"

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 overflow-hidden ${igniting ? "pointer-events-none" : ""}`}
    >
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: igniting ? 0 : 1 }}
        transition={{
          duration: 1.35 * speedScale,
          delay: igniting ? 1.15 * speedScale : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute inset-0 bg-[#050505]"
      />

      <div
        className={`font-mono-hud pointer-events-none fixed inset-5 z-10 flex flex-col justify-between text-[11px] uppercase tracking-[0.18em] text-starlight/70 transition-opacity duration-500 sm:inset-10 sm:tracking-[0.22em] md:text-xs ${
          igniting ? "opacity-0" : "opacity-100"
        }`}
        style={{
          paddingTop: "env(safe-area-inset-top, 0px)",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <span>VIT MUMBAI · 19.02°N</span>
          <span className="text-right">ALGORHYTHM · 2027</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-starlight/90">
            {ready ? "HORIZON ALIGNED" : `CALIBRATING ${String(percent).padStart(3, "0")}%`}
          </span>
          <span className="text-right">72.87°E · DEEP SPACE</span>
        </div>
      </div>

      <div className="relative flex h-full w-full flex-col items-center justify-center px-5">
        <div
          className="relative flex items-center justify-center md:h-96 md:w-96"
          style={
            isTouchOrMobile
              ? {
                  width: "min(76vw, 56svh, 300px)",
                  height: "min(76vw, 56svh, 300px)",
                }
              : undefined
          }
        >
          <svg
            viewBox="0 0 360 360"
            aria-hidden="true"
            className={`astrolabe-cw pointer-events-none absolute inset-0 h-full w-full transition-all duration-500 ${
              igniting ? outerRingExit : "opacity-100"
            }`}
          >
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

          <svg
            viewBox="0 0 260 260"
            aria-hidden="true"
            className={`astrolabe-ccw pointer-events-none absolute h-[66%] w-[66%] transition-all duration-500 ${
              igniting ? innerRingExit : "opacity-100"
            }`}
          >
            <circle cx="130" cy="130" r="112" fill="none" stroke="rgba(var(--accent-rgb), 0.34)" strokeWidth="0.85" strokeDasharray="48 18 6 18" />
            <circle cx="130" cy="18" r="2.5" fill="var(--accent)" />
          </svg>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{ mixBlendMode: "screen" }}
          >
            <motion.span
              initial={{ scaleX: 0.04, opacity: 0.2 }}
              animate={
                igniting
                  ? { scaleX: [0.08, 1.15, isTouchOrMobile ? 1.5 : 3.8], opacity: [0.4, 1, 0] }
                  : { scaleX: 0.06 + progress * 0.12, opacity: 0.25 + progress * 0.25 }
              }
              transition={{
                duration: igniting ? 1.15 * speedScale : 0.35,
                delay: igniting ? 0.15 * speedScale : 0,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute h-[1.5px] w-56 sm:w-64"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(232,179,90,0.5) 28%, rgba(255,252,245,1) 50%, rgba(232,179,90,0.5) 72%, transparent 100%)",
              }}
            />
            <motion.span
              initial={{ scaleY: 0.04, opacity: 0.2 }}
              animate={
                igniting
                  ? { scaleY: [0.08, 1.1, isTouchOrMobile ? 1.45 : 2.8], opacity: [0.4, 1, 0] }
                  : { scaleY: 0.06 + progress * 0.12, opacity: 0.25 + progress * 0.25 }
              }
              transition={{
                duration: igniting ? 1.1 * speedScale : 0.35,
                delay: igniting ? 0.18 * speedScale : 0,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute h-56 w-[1.5px] sm:h-64"
              style={{
                background:
                  "linear-gradient(180deg, transparent 0%, rgba(232,179,90,0.5) 28%, rgba(255,252,245,1) 50%, rgba(232,179,90,0.5) 72%, transparent 100%)",
              }}
            />
            {igniting && (
              <>
                <motion.span
                  initial={{ scaleX: 0.05, opacity: 0, rotate: 45 }}
                  animate={{ scaleX: [0.05, 0.85, 1.5], opacity: [0, 0.7, 0], rotate: 45 }}
                  transition={{ duration: 0.95 * speedScale, delay: 0.22 * speedScale, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute h-px w-44 sm:w-48"
                  style={{ background: "linear-gradient(90deg, transparent, rgba(255,244,220,0.9), transparent)" }}
                />
                <motion.span
                  initial={{ scaleX: 0.05, opacity: 0, rotate: -45 }}
                  animate={{ scaleX: [0.05, 0.85, 1.5], opacity: [0, 0.7, 0], rotate: -45 }}
                  transition={{ duration: 0.95 * speedScale, delay: 0.22 * speedScale, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute h-px w-44 sm:w-48"
                  style={{ background: "linear-gradient(90deg, transparent, rgba(255,244,220,0.9), transparent)" }}
                />
                <motion.span
                  initial={{ scaleX: 0.04, scaleY: 1, opacity: 0 }}
                  animate={{ scaleX: [0.04, 1, 1.4], scaleY: [1, 2, 0.6], opacity: [0, 0.98, 0] }}
                  transition={{ duration: 1.3 * speedScale, delay: 0.42 * speedScale, ease: [0.16, 1, 0.3, 1] }}
                  className="fixed left-0 right-0 h-[3px] w-screen"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent 2%, rgba(232,179,90,0.55) 26%, rgba(255,253,246,1) 50%, rgba(232,179,90,0.55) 74%, transparent 98%)",
                    boxShadow: "0 0 42px 8px rgba(232,179,90,0.45)",
                  }}
                />
                <motion.span
                  initial={{ scale: 0.1, opacity: 0, x: -2 }}
                  animate={{ scale: [0.1, ringScaleMid * 0.95, ringScaleEnd * 0.95], opacity: [0, 0.65, 0], x: -4 }}
                  transition={{ duration: 1.15 * speedScale, delay: 0.64 * speedScale, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute h-24 w-24 rounded-full border border-[#ff6b6b] sm:h-28 sm:w-28"
                />
                <motion.span
                  initial={{ scale: 0.1, opacity: 0 }}
                  animate={{ scale: [0.1, ringScaleMid, ringScaleEnd], opacity: [0, 0.85, 0] }}
                  transition={{ duration: 1.18 * speedScale, delay: 0.67 * speedScale, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute h-24 w-24 rounded-full border-[1.5px] border-[#fff7e6] sm:h-28 sm:w-28"
                />
                <motion.span
                  initial={{ scale: 0.1, opacity: 0, x: 2 }}
                  animate={{ scale: [0.1, ringScaleMid * 1.04, ringScaleEnd * 1.04], opacity: [0, 0.65, 0], x: 4 }}
                  transition={{ duration: 1.2 * speedScale, delay: 0.7 * speedScale, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute h-24 w-24 rounded-full border border-[#7cc8ff] sm:h-28 sm:w-28"
                />
                <motion.span
                  initial={{ scale: 0.15, opacity: 0 }}
                  animate={{ scale: [0.15, 3.2, 16, 34], opacity: [0, 0.85, 0.96, 0] }}
                  transition={{
                    duration: 1.75 * speedScale,
                    delay: 0.82 * speedScale,
                    times: [0, 0.28, 0.56, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute h-24 w-24 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255,254,250,1) 0%, rgba(255,244,218,0.82) 18%, rgba(232,179,90,0.34) 44%, rgba(232,179,90,0.08) 70%, rgba(0,0,0,0) 100%)",
                  }}
                />
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!ready}
            onClick={() => triggerReveal(true)}
            aria-label="Enter ALGORHYTHM with sound"
            className={`group relative z-20 flex h-28 w-28 flex-col items-center justify-center rounded-full transition-all duration-500 sm:h-36 sm:w-36 ${
              ready && !igniting
                ? "border border-starlight/30 bg-[#050505]/25 hover:scale-105 hover:border-stellar"
                : "border border-transparent"
            } ${igniting ? "scale-125 opacity-0" : ""}`}
          >
            <span
              className="star-pinpoint h-2.5 w-2.5 rounded-full bg-[#fffdf8]"
              style={{
                boxShadow:
                  "0 0 12px 3px rgba(255,252,244,0.95), 0 0 34px 10px rgba(232,179,90,0.5)",
              }}
            />
            <AnimatePresence>
              {ready && !igniting && (
                <motion.span
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4 }}
                  className="font-mono-hud mt-4 text-[11px] uppercase tracking-[0.28em] text-starlight transition group-hover:text-stellarlight md:text-xs"
                >
                  Enter
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        <div
          className={`mt-5 flex flex-col items-center gap-2 text-center transition-opacity duration-400 ${
            igniting ? "opacity-0" : "opacity-100"
          }`}
        >
          <p className="font-cinema text-xs font-normal uppercase tracking-[0.22em] text-starlight/80">
            {ready
              ? isTouchOrMobile
                ? "TAP TO ENTER · SOUND ON"
                : "Select the singularity or press Enter · Sound on"
              : "Aligning optical frames"}
          </p>

          {ready && (
            <button
              type="button"
              onClick={() => triggerReveal(false)}
              className="font-mono-hud inline-flex min-h-[44px] items-center justify-center px-5 text-[11px] uppercase tracking-[0.22em] text-starlight/75 underline decoration-starlight/35 underline-offset-4 transition hover:text-starlight md:text-xs"
            >
              Continue silently
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

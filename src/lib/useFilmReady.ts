import { useEffect, useRef, type RefObject } from "react"
import {
  ADAPTIVE_SCRIM_ENABLED,
  FILM_READY_GATING_ENABLED,
  SINGLE_TEXT_LAYER_ENABLED,
  type SafeZone,
} from "@/config/beats"
import { CLOCK_MOTION_ENABLED, MOTION_EASE, MOTION_SPEC, getMotionScale } from "@/config/motion"
import { getLatestFrameTelemetry, isPortraitViewport, subscribeFrameTelemetry } from "@/lib/frames"
import { scrimFor, type ScrimZone } from "@/lib/frameLuma"

const HYSTERESIS = MOTION_SPEC.hysteresisFrames

export interface FilmReadyOptions {
  /** Beat/section key for the single-layer exclusive coordinator */
  groupId?: string
  /** Desktop safe zone for offline luma scrim sampling */
  zone?: ScrimZone
  /** Portrait-aware safe zone on phones (defaults to `zone`) */
  mobileZone?: ScrimZone
  /** Enable gentle scroll-linked parallax drift (<= 12px) */
  parallax?: boolean
  /** Callback fired ONLY when visible state flips (not per frame) */
  onVisibleChange?: (visible: boolean) => void
}

interface RegisteredGroup {
  id: string
  startFrame: number
  endFrame: number
  tolerance: number
  setVisible: (visible: boolean, opts: { immediate: boolean; fastExit: boolean; delayMs: number }) => void
}

// ============================================================================
// Single-Layer Exclusive Text Coordinator (Task 4)
// Guarantees only ONE primary text group is visible at any instant.
// During a fast scroll, the outgoing group fades in 200ms BEFORE the incoming enters.
// ============================================================================
const groups = new Map<string, RegisteredGroup>()
let currentActiveId: string | null = null
let pendingEnterTimer = 0
let lastEvaluatedFrame = -1
let coordinatorBound = false

function pickWinnerForFrame(frame: number): string | null {
  const candidates: Array<{ g: RegisteredGroup; dist: number; isCurrent: boolean }> = []

  for (const g of groups.values()) {
    const isCurrent = g.id === currentActiveId
    const pad = g.tolerance + (isCurrent ? HYSTERESIS : 0)
    if (frame >= g.startFrame - pad && frame <= g.endFrame + pad) {
      // Strictly prefer the group whose core [startFrame, endFrame] contains `frame`
      const insideCore = frame >= g.startFrame && frame <= g.endFrame
      const center = (g.startFrame + g.endFrame) * 0.5
      const dist = insideCore ? Math.abs(frame - center) * 0.01 : Math.abs(frame - center) + 100
      candidates.push({ g, dist, isCurrent })
    }
  }

  if (candidates.length === 0) return null
  candidates.sort((a, b) => a.dist - b.dist)

  // Apply 2-frame hysteresis so the current owner stays active near shared boundaries
  const best = candidates[0]
  if (currentActiveId && best.g.id !== currentActiveId) {
    const cur = groups.get(currentActiveId)
    if (cur && frame >= cur.startFrame - HYSTERESIS && frame <= cur.endFrame + HYSTERESIS) {
      // Only switch once displayedFrame moves past the boundary by HYSTERESIS frames
      if (frame >= cur.startFrame - HYSTERESIS && frame <= cur.endFrame + HYSTERESIS) {
        if (!(frame < cur.startFrame - HYSTERESIS || frame > cur.endFrame + HYSTERESIS)) {
          // If inside another group's core past hysteresis, switch cleanly
          if (frame >= best.g.startFrame + HYSTERESIS && frame <= best.g.endFrame - HYSTERESIS) {
            return best.g.id
          }
          return currentActiveId
        }
      }
    }
  }
  return best.g.id
}

function evaluateCoordinator(frame: number, immediate = false) {
  if (!FILM_READY_GATING_ENABLED) return
  lastEvaluatedFrame = frame

  if (!SINGLE_TEXT_LAYER_ENABLED) {
    for (const g of groups.values()) {
      const inWin = frame >= g.startFrame - g.tolerance && frame <= g.endFrame + g.tolerance
      g.setVisible(inWin, { immediate, fastExit: false, delayMs: 0 })
    }
    return
  }

  const nextId = pickWinnerForFrame(frame)
  if (nextId === currentActiveId && !immediate) return

  const prevId = currentActiveId
  currentActiveId = nextId

  if (pendingEnterTimer) {
    window.clearTimeout(pendingEnterTimer)
    pendingEnterTimer = 0
  }

  const hadVisibleOutgoing = prevId !== null && prevId !== nextId && groups.has(prevId)

  // Fade out every non-winning group immediately (fast 200ms handoff when switching)
  for (const g of groups.values()) {
    if (g.id !== nextId) {
      g.setVisible(false, {
        immediate,
        fastExit: hadVisibleOutgoing && nextId !== null,
        delayMs: 0,
      })
    }
  }

  if (nextId) {
    const incoming = groups.get(nextId)
    if (!incoming) return
    if (immediate || !hadVisibleOutgoing) {
      incoming.setVisible(true, { immediate, fastExit: false, delayMs: 0 })
    } else {
      // Wait 200ms for outgoing text group to clear before incoming starts (zero overlap!)
      const targetId = nextId
      pendingEnterTimer = window.setTimeout(() => {
        pendingEnterTimer = 0
        if (currentActiveId === targetId) {
          groups.get(targetId)?.setVisible(true, { immediate: false, fastExit: false, delayMs: 0 })
        }
      }, MOTION_SPEC.handoffExitMs)
    }
  }
}

function ensureCoordinatorBound() {
  if (coordinatorBound || typeof window === "undefined") return
  coordinatorBound = true
  subscribeFrameTelemetry(({ displayedFrame }) => {
    evaluateCoordinator(displayedFrame, false)
  })
}

/** Exposes active visible group count for Sync/Audit verification */
export function getActiveTextGroupId(): string | null {
  return currentActiveId
}

/**
 * Film-ready gating + single-layer guard + adaptive luma scrim hook.
 * Keeps existing signature `useFilmReady(startFrame, endFrame, tolerance = 6, options?)`
 * so all Part 1 call sites remain 100% compatible.
 */
export function useFilmReady<T extends HTMLElement = HTMLDivElement>(
  startFrame: number,
  endFrame: number,
  tolerance = 6,
  options?: FilmReadyOptions,
): RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const onVisibleChangeRef = useRef(options?.onVisibleChange)
  onVisibleChangeRef.current = options?.onVisibleChange

  const groupId = options?.groupId ?? `sec_${startFrame}_${endFrame}`
  const zone: ScrimZone = options?.zone ?? "center"
  const mobileZone: ScrimZone = options?.mobileZone ?? zone
  const parallax = options?.parallax ?? true

  useEffect(() => {
    const el = ref.current
    if (!el) return

    ensureCoordinatorBound()

    const applyAdaptiveScrim = (frame: number) => {
      if (!ADAPTIVE_SCRIM_ENABLED) return
      const portrait = isPortraitViewport()
      const activeZone = portrait ? mobileZone : zone
      const alpha = scrimFor(frame, activeZone, portrait ? "portrait" : "landscape")
      el.style.setProperty("--scrim-a", alpha.toFixed(3))
      // Also push --scrim-a to nested .local-text-scrim elements via CSS inheritance
    }

    if (!FILM_READY_GATING_ENABLED) {
      el.style.opacity = "1"
      el.style.transform = "translate3d(0, 0, 0)"
      el.style.pointerEvents = "auto"
      el.dataset.filmReady = "true"
      el.dataset.motionState = "in"
      applyAdaptiveScrim(getLatestFrameTelemetry().displayedFrame)
      return
    }

    let isVisible: boolean | null = null
    let lastScrimFrame = -999
    const span = Math.max(1, endFrame - startFrame)

    const setVisible = (
      visible: boolean,
      { immediate, fastExit }: { immediate: boolean; fastExit: boolean; delayMs: number },
    ) => {
      if (isVisible === visible && !immediate) return
      isVisible = visible

      const scale = getMotionScale(false)
      const reduceMotion =
        typeof window !== "undefined" &&
        (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)

      if (immediate || reduceMotion) {
        el.style.transition = "none"
      } else if (visible) {
        const durMs = Math.round((CLOCK_MOTION_ENABLED ? 420 : 300) * scale)
        el.style.transition = `opacity ${durMs}ms ${MOTION_EASE.inCss}, transform ${durMs}ms ${MOTION_EASE.inCss}`
      } else {
        const durMs = fastExit
          ? MOTION_SPEC.handoffExitMs
          : Math.round(MOTION_SPEC.exitSec * 1000 * scale)
        el.style.transition = `opacity ${durMs}ms ${MOTION_EASE.outCss}, transform ${durMs}ms ${MOTION_EASE.outCss}`
      }

      if (visible) {
        el.style.opacity = "1"
        el.style.transform = "translate3d(0, 0, 0)"
        el.style.pointerEvents = "auto"
        el.dataset.filmReady = "true"
        el.dataset.motionState = "in"
      } else {
        el.style.opacity = "0"
        el.style.transform = reduceMotion
          ? "translate3d(0, 0, 0)"
          : `translate3d(0, ${MOTION_SPEC.bodyRisePx}px, 0)`
        el.style.pointerEvents = "none"
        el.dataset.filmReady = "false"
        el.dataset.motionState = "out"
      }

      onVisibleChangeRef.current?.(visible)
    }

    const entry: RegisteredGroup = {
      id: groupId,
      startFrame,
      endFrame,
      tolerance,
      setVisible,
    }
    groups.set(groupId, entry)

    const initialFrame =
      lastEvaluatedFrame >= 0 ? lastEvaluatedFrame : getLatestFrameTelemetry().displayedFrame
    applyAdaptiveScrim(initialFrame)
    lastScrimFrame = initialFrame
    evaluateCoordinator(initialFrame, true)

    // Subscribe for >=3-frame luma scrim updates + subtle <=12px parallax drift (direct DOM writes)
    const unsub = subscribeFrameTelemetry(({ displayedFrame }) => {
      if (Math.abs(displayedFrame - lastScrimFrame) >= 3) {
        lastScrimFrame = displayedFrame
        applyAdaptiveScrim(displayedFrame)
      }

      if (parallax && isVisible === true) {
        const reduceMotion =
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
        if (!reduceMotion) {
          const t = Math.max(0, Math.min(1, (displayedFrame - startFrame) / span))
          const driftY = (0.5 - t) * MOTION_SPEC.maxParallaxPx // strictly [-6px..+6px] (12px total)
          el.style.setProperty("--drift-y", `${driftY.toFixed(1)}px`)
        }
      }
    })

    return () => {
      unsub()
      groups.delete(groupId)
      if (currentActiveId === groupId) {
        currentActiveId = null
      }
    }
  }, [groupId, startFrame, endFrame, tolerance, zone, mobileZone, parallax])

  return ref
}

export type { SafeZone }

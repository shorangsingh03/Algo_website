import { useEffect, useRef } from "react"
import { SCENE_GRADES, type SceneGrade } from "@/config/media"
import { subscribeBeatEvents, subscribeFrameTelemetry } from "@/lib/frames"
import { spaceAudio } from "@/lib/audio"

interface DustParticle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alpha: number
  depth: number
}

interface EmberParticle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
}

// Four alpha buckets let us draw all dust particles in 4 batched paths instead of
// 100+ individual fillStyle / beginPath / fill calls per frame.
const BUCKET_ALPHA = [0.24, 0.36, 0.48, 0.58]
const BUCKET_COUNT = BUCKET_ALPHA.length

export default function DustCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneGradeRef = useRef<SceneGrade>(SCENE_GRADES.hero)
  const pointerNormRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const emberBurstUntilRef = useRef<number>(0)
  const emberPoolRef = useRef<EmberParticle[]>([])
  const wakeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return subscribeFrameTelemetry(({ sceneGrade }) => {
      if (sceneGrade.key === sceneGradeRef.current.key) return
      sceneGradeRef.current = sceneGrade
      if (sceneGrade.dustActive) wakeRef.current?.()
    })
  }, [])

  // Spawn 2-second impact ember burst when the Impact beat hits (no extra canvas, zero extra GPU layer)
  useEffect(() => {
    return subscribeBeatEvents((ev) => {
      if (ev.type !== "impact") return
      const now = performance.now()
      emberBurstUntilRef.current = now + 2100
      const isMobile =
        window.innerWidth <= 820 || (window.matchMedia?.("(pointer: coarse)").matches ?? false)
      const emberCount = isMobile ? 28 : 48
      emberPoolRef.current = Array.from({ length: emberCount }, () => {
        const angle = Math.random() * Math.PI * 2
        const speed = 0.0012 + Math.random() * 0.0042
        return {
          x: 0.5 + (Math.random() - 0.5) * 0.08,
          y: 0.48 + (Math.random() - 0.5) * 0.08,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.0008,
          r: 1.1 + Math.random() * 2.0,
          life: 1,
        }
      })
      wakeRef.current?.()
    })
  }, [])

  useEffect(() => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (reduceMotion) return

    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    let cancelled = false
    let timerId: number | null = null
    let w = 0
    let h = 0
    let currentOpacity = 0

    const isMobile =
      window.innerWidth <= 820 || (window.matchMedia?.("(pointer: coarse)").matches ?? false)
    const count = isMobile ? 56 : 108
    // Dust drifts slowly: 30fps timer pacing is visually identical to 60fps rAF and
    // keeps the compositor/rAF queue completely idle while the ambient layer animates.
    const FRAME_MS = 33

    const particles: DustParticle[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -(0.00012 + Math.random() * 0.00028),
      r: 0.7 + Math.random() * 1.4,
      alpha: 0.18 + Math.random() * 0.45,
      depth: 0.4 + Math.random() * 0.9,
    }))

    // Sort by alpha bucket once so each bucket is a contiguous slice of the array.
    const bucketOf = (alpha: number) =>
      Math.max(0, Math.min(BUCKET_COUNT - 1, Math.floor(((alpha - 0.18) / 0.45) * BUCKET_COUNT)))
    particles.sort((a, b) => bucketOf(a.alpha) - bucketOf(b.alpha))
    const bucketEnds: number[] = []
    let cursor = 0
    for (let b = 0; b < BUCKET_COUNT; b++) {
      while (cursor < particles.length && bucketOf(particles[cursor].alpha) <= b) cursor++
      bucketEnds.push(cursor)
    }

    const onMove = (e: PointerEvent) => {
      if (isMobile) return
      pointerNormRef.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2
      pointerNormRef.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
    }

    const resize = () => {
      // Dust is a soft ambient layer — 1x backing store avoids 1.5x full-screen clears.
      const dpr = 1
      w = Math.max(1, window.innerWidth)
      h = Math.max(1, window.innerHeight)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const schedule = () => {
      if (cancelled || document.hidden || timerId !== null) return
      timerId = window.setTimeout(tick, FRAME_MS)
    }

    const tick = () => {
      timerId = null
      if (cancelled || document.hidden) return
      const now = performance.now()
      {
        const grade = sceneGradeRef.current
        const targetOp = grade.dustActive ? 1 : 0
        currentOpacity += (targetOp - currentOpacity) * (isMobile ? 0.14 : 0.08)

        const embersActive = now < emberBurstUntilRef.current && emberPoolRef.current.length > 0
        ctx.clearRect(0, 0, w, h)

        if (currentOpacity > 0.015) {
          const speedScale = isMobile ? 1.8 : 1.0
          const beatBoost = (1 + spaceAudio.getBeat() * 1.4) * speedScale
          const px = isMobile ? 0 : pointerNormRef.current.x * 16
          const py = isMobile ? 0 : pointerNormRef.current.y * 10
          const rgb = grade.dustRgb

          let start = 0
          for (let b = 0; b < BUCKET_COUNT; b++) {
            const end = bucketEnds[b]
            if (end > start) {
              ctx.fillStyle = `rgba(${rgb}, ${(BUCKET_ALPHA[b] * currentOpacity).toFixed(3)})`
              ctx.beginPath()
              for (let i = start; i < end; i++) {
                const p = particles[i]
                p.x += p.vx * beatBoost
                p.y += p.vy * beatBoost
                if (p.y < -0.02) {
                  p.y = 1.02
                  p.x = Math.random()
                }
                if (p.x < -0.02) p.x = 1.02
                if (p.x > 1.02) p.x = -0.02

                const drawX = p.x * w - px * p.depth
                const drawY = p.y * h - py * p.depth
                ctx.moveTo(drawX + p.r, drawY)
                ctx.arc(drawX, drawY, p.r, 0, Math.PI * 2)
              }
              ctx.fill()
            }
            start = end
          }
        }

        // Draw active 2-second Impact embers (batched into 2 paths)
        if (embersActive) {
          const remaining = Math.max(0, (emberBurstUntilRef.current - now) / 2100)
          const embers = emberPoolRef.current
          for (let i = 0; i < embers.length; i++) {
            const e = embers[i]
            e.x += e.vx
            e.y += e.vy
            e.vx *= 0.985
            e.vy = e.vy * 0.985 - 0.00004
          }
          const a = Math.min(0.95, remaining * 1.15)
          const radiusScale = 0.55 + remaining * 0.45

          ctx.fillStyle = `rgba(255, 240, 210, ${a.toFixed(3)})`
          ctx.beginPath()
          for (let i = 0; i < embers.length; i += 3) {
            const e = embers[i]
            ctx.moveTo(e.x * w + e.r * radiusScale, e.y * h)
            ctx.arc(e.x * w, e.y * h, e.r * radiusScale, 0, Math.PI * 2)
          }
          ctx.fill()

          ctx.fillStyle = `rgba(255, 148, 66, ${a.toFixed(3)})`
          ctx.beginPath()
          for (let i = 0; i < embers.length; i++) {
            if (i % 3 === 0) continue
            const e = embers[i]
            ctx.moveTo(e.x * w + e.r * radiusScale, e.y * h)
            ctx.arc(e.x * w, e.y * h, e.r * radiusScale, 0, Math.PI * 2)
          }
          ctx.fill()
        } else if (emberPoolRef.current.length > 0 && now >= emberBurstUntilRef.current) {
          emberPoolRef.current = []
        }

        // Sleep completely while the scene has no dust and no ember burst.
        if (targetOp === 0 && currentOpacity <= 0.015 && !embersActive) {
          currentOpacity = 0
          return
        }
      }

      schedule()
    }

    const wake = () => {
      if (!cancelled && !document.hidden && timerId === null) {
        tick()
      }
    }
    wakeRef.current = wake

    const onVisibility = () => {
      if (document.hidden) {
        if (timerId !== null) {
          window.clearTimeout(timerId)
          timerId = null
        }
      } else {
        wake()
      }
    }

    const onResize = () => {
      resize()
      if (sceneGradeRef.current.dustActive || currentOpacity > 0.015) wake()
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)
    wake()

    return () => {
      cancelled = true
      wakeRef.current = null
      if (timerId !== null) {
        window.clearTimeout(timerId)
        timerId = null
      }
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[4] h-full w-full"
    />
  )
}

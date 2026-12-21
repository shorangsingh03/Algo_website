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

export default function DustCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneGradeRef = useRef<SceneGrade>(SCENE_GRADES.hero)
  const pointerNormRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const emberBurstUntilRef = useRef<number>(0)
  const emberPoolRef = useRef<EmberParticle[]>([])

  useEffect(() => {
    return subscribeFrameTelemetry(({ sceneGrade }) => {
      sceneGradeRef.current = sceneGrade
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
    })
  }, [])

  useEffect(() => {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (reduceMotion) return

    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    let cancelled = false
    let rafId = 0
    let lastDrawMs = 0
    let w = 0
    let h = 0
    let currentOpacity = 0

    const isMobile =
      window.innerWidth <= 820 || (window.matchMedia?.("(pointer: coarse)").matches ?? false)
    const count = isMobile ? 56 : 108
    const minFrameMs = isMobile ? 33 : 0

    const particles: DustParticle[] = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -(0.00012 + Math.random() * 0.00028),
      r: 0.7 + Math.random() * 1.4,
      alpha: 0.18 + Math.random() * 0.45,
      depth: 0.4 + Math.random() * 0.9,
    }))

    const onMove = (e: PointerEvent) => {
      if (isMobile) return
      pointerNormRef.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2
      pointerNormRef.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = Math.max(1, window.innerWidth)
      h = Math.max(1, window.innerHeight)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const tick = (now: number) => {
      if (cancelled || document.hidden) {
        rafId = 0
        return
      }

      if (minFrameMs === 0 || now - lastDrawMs >= minFrameMs) {
        lastDrawMs = now
        const grade = sceneGradeRef.current
        const targetOp = grade.dustActive ? 1 : 0
        currentOpacity += (targetOp - currentOpacity) * (isMobile ? 0.1 : 0.05)

        ctx.clearRect(0, 0, w, h)

        if (currentOpacity > 0.015) {
          const speedScale = isMobile ? 1.8 : 1.0
          const beatBoost = (1 + spaceAudio.getBeat() * 1.4) * speedScale
          const px = isMobile ? 0 : pointerNormRef.current.x * 16
          const py = isMobile ? 0 : pointerNormRef.current.y * 10
          const rgb = grade.dustRgb

          for (let i = 0; i < particles.length; i++) {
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
            ctx.fillStyle = `rgba(${rgb}, ${(p.alpha * currentOpacity).toFixed(3)})`
            ctx.beginPath()
            ctx.arc(drawX, drawY, p.r, 0, Math.PI * 2)
            ctx.fill()
          }
        }

        // Draw active 2-second Impact embers
        if (now < emberBurstUntilRef.current && emberPoolRef.current.length > 0) {
          const remaining = Math.max(0, (emberBurstUntilRef.current - now) / 2100)
          const embers = emberPoolRef.current
          for (let i = 0; i < embers.length; i++) {
            const e = embers[i]
            e.x += e.vx
            e.y += e.vy
            e.vx *= 0.985
            e.vy = e.vy * 0.985 - 0.00004
            const a = Math.min(0.95, remaining * 1.15)
            ctx.fillStyle = i % 3 === 0
              ? `rgba(255, 240, 210, ${a.toFixed(3)})`
              : `rgba(255, 148, 66, ${a.toFixed(3)})`
            ctx.beginPath()
            ctx.arc(e.x * w, e.y * h, e.r * (0.55 + remaining * 0.45), 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    const start = () => {
      if (!cancelled && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
      } else {
        start()
      }
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("resize", resize, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)
    start()

    return () => {
      cancelled = true
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("resize", resize)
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

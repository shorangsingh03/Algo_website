import { useEffect, useRef } from "react"

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  hot: boolean
}

const MAX_PARTICLES = 60

export default function SparkCanvas({
  active,
  liteMode,
}: {
  active: boolean
  liteMode: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    if (!active || liteMode || reduced) return

    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    let cancelled = false
    let rafId = 0
    let isVisible = true
    let w = 0
    let h = 0

    const sparks: Spark[] = []

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = Math.max(1, window.innerWidth)
      h = Math.max(1, window.innerHeight)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const spawn = (initial = false): Spark => {
      const fromRight = Math.random() < 0.65
      return {
        x: fromRight ? w * (0.45 + Math.random() * 0.55) : w * Math.random(),
        y: initial ? h * Math.random() : h * (0.68 + Math.random() * 0.34),
        vx: (Math.random() - 0.52) * 1.15,
        vy: -(0.55 + Math.random() * 1.65),
        life: initial ? Math.random() * 90 : 0,
        maxLife: 70 + Math.random() * 95,
        size: 1.1 + Math.random() * 1.8,
        hot: Math.random() < 0.35,
      }
    }

    resize()
    for (let i = 0; i < MAX_PARTICLES; i++) {
      sparks.push(spawn(true))
    }

    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true
          if (isVisible && !document.hidden && !rafId && !cancelled) {
            rafId = requestAnimationFrame(loop)
          }
        },
        { threshold: 0.05 },
      )
      io.observe(canvas)
    }

    const loop = () => {
      if (cancelled || document.hidden || !isVisible) {
        rafId = 0
        return
      }
      ctx.clearRect(0, 0, w, h)

      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i]
        s.x += s.vx
        s.y += s.vy
        s.vy += 0.008 // subtle gravity drag
        s.life += 1

        if (s.life >= s.maxLife || s.y < -20 || s.x < -20 || s.x > w + 20) {
          sparks[i] = spawn(false)
          continue
        }

        const t = s.life / s.maxLife
        const alpha = Math.sin(t * Math.PI) * 0.68
        ctx.beginPath()
        ctx.strokeStyle = s.hot
          ? `rgba(234, 106, 43, ${alpha.toFixed(3)})`
          : `rgba(232, 179, 90, ${alpha.toFixed(3)})`
        ctx.lineWidth = s.size
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * 3.4, s.y - s.vy * 3.4)
        ctx.stroke()
      }

      rafId = requestAnimationFrame(loop)
    }

    const onVis = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      } else if (!document.hidden && isVisible && !rafId && !cancelled) {
        rafId = requestAnimationFrame(loop)
      }
    }

    window.addEventListener("resize", resize, { passive: true })
    document.addEventListener("visibilitychange", onVis)
    rafId = requestAnimationFrame(loop)

    return () => {
      cancelled = true
      if (rafId) cancelAnimationFrame(rafId)
      io?.disconnect()
      window.removeEventListener("resize", resize)
      document.removeEventListener("visibilitychange", onVis)
    }
  }, [active, liteMode])

  if (!active || liteMode) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] h-full w-full"
    />
  )
}

import { useEffect, useState } from "react"

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·°"

export default function ScrambleText({
  text,
  className = "",
  speedMs = 22,
}: {
  text: string
  className?: string
  speedMs?: number
}) {
  const [display, setDisplay] = useState(text)

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(text)
      return
    }
    let frame = 0
    const total = text.length
    const id = window.setInterval(() => {
      frame += 1.25
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || ch === "·" || ch === ":") return ch
          if (idx < frame) return text[idx]
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
        })
        .join("")
      setDisplay(next)
      if (frame >= total) {
        window.clearInterval(id)
        setDisplay(text)
      }
    }, speedMs)

    return () => window.clearInterval(id)
  }, [text, speedMs])

  return <span className={className}>{display}</span>
}

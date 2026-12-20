import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { GALLERY } from "@/content/algorhythm"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

const GalleryLightbox = lazy(() => import("@/components/site/GalleryLightbox"))

export default function GallerySection() {
  const { liteMode } = useSiteExperience()
  const trackWrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const touchTorchRef = useRef<HTMLDivElement>(null)
  const touchRafRef = useRef<number>(0)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const close = useCallback(() => setOpenIndex(null), [])
  const step = useCallback((delta: number) => {
    setOpenIndex((current) =>
      current === null ? current : (current + delta + GALLERY.length) % GALLERY.length,
    )
  }, [])

  useEffect(() => {
    return () => {
      if (touchRafRef.current) cancelAnimationFrame(touchRafRef.current)
    }
  }, [])

  const scrollTrack = (dir: number) => {
    spaceAudio.playChirp(740)
    trackRef.current?.scrollBy({ left: dir * 420, behavior: "smooth" })
  }

  // Touch-only drag-torch over the gallery strip (zero React re-renders)
  const updateTouchTorch = (clientX: number, clientY: number, show: boolean) => {
    if (liteMode) return
    const wrap = trackWrapRef.current
    const glow = touchTorchRef.current
    if (!wrap || !glow) return
    if (touchRafRef.current) cancelAnimationFrame(touchRafRef.current)
    touchRafRef.current = requestAnimationFrame(() => {
      const r = wrap.getBoundingClientRect()
      glow.style.setProperty("--tx", `${(clientX - r.left).toFixed(1)}px`)
      glow.style.setProperty("--ty", `${(clientY - r.top).toFixed(1)}px`)
      glow.style.opacity = show ? "1" : "0"
    })
  }

  const hideTouchTorch = () => {
    if (touchTorchRef.current) touchTorchRef.current.style.opacity = "0"
  }

  return (
    <section
      id="gallery"
      data-frame-start="352"
      data-frame-end="374"
      className="cv-section relative flex min-h-[100svh] flex-col justify-center pb-28 pt-32"
    >
      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-6 sm:px-10 lg:px-16">
        <div className="local-text-scrim torch-ui mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-starlight/16 pb-5">
          <div>
            <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-stellar">
              V · Archive
            </span>
            <h2 className="font-cinema cinema-legible mt-2 text-2xl font-extralight tracking-[-0.02em] text-starlight sm:text-4xl">
              From the <strong className="font-bold text-white">arena</strong> floor.
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-hud hidden text-[11px] uppercase tracking-[0.2em] text-starlight/70 sm:inline">
              20 Frames
            </span>
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              aria-label="Scroll gallery left"
              className="inline-flex h-11 w-11 items-center justify-center border border-starlight/25 text-starlight transition hover:border-stellar hover:text-stellar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              aria-label="Scroll gallery right"
              className="inline-flex h-11 w-11 items-center justify-center border border-starlight/25 text-starlight transition hover:border-stellar hover:text-stellar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bright, crisp 800px WebP strip with desktop Torch & touch drag-torch */}
      <div
        ref={trackWrapRef}
        onPointerDown={(e) => {
          if (e.pointerType === "touch") updateTouchTorch(e.clientX, e.clientY, true)
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "touch") updateTouchTorch(e.clientX, e.clientY, true)
        }}
        onPointerUp={hideTouchTorch}
        onPointerCancel={hideTouchTorch}
        className="relative z-10"
      >
        {!liteMode && (
          <div
            ref={touchTorchRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300"
            style={{
              mixBlendMode: "screen",
              background:
                "radial-gradient(circle 190px at var(--tx, 50%) var(--ty, 50%), rgba(var(--torch-rgb), 0.22) 0%, rgba(var(--torch-rgb), 0.06) 46%, rgba(0,0,0,0) 100%)",
            }}
          />
        )}

        <div
          ref={trackRef}
          onMouseLeave={() => setHoveredIdx(null)}
          className="torch-ui no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-4 sm:px-10 lg:px-[max(4rem,calc((100vw-1360px)/2+4rem))]"
        >
          {GALLERY.map((item, index) => {
            const isLit = hoveredIdx === null || hoveredIdx === index
            return (
              <button
                key={item.src}
                type="button"
                onMouseEnter={() => setHoveredIdx(index)}
                onFocus={() => setHoveredIdx(index)}
                onClick={() => {
                  spaceAudio.playChirp(900)
                  setOpenIndex(index)
                }}
                className="group relative w-[78vw] shrink-0 snap-start overflow-hidden bg-[#050505] text-left sm:w-[360px] md:w-[420px]"
              >
                <div className="relative aspect-[16/10] overflow-hidden border border-starlight/16">
                  <img
                    src={item.src}
                    alt={item.alt}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className={`h-full w-full object-cover transition-all duration-500 ${
                      isLit
                        ? "scale-[1.02] opacity-100"
                        : "opacity-55 group-hover:opacity-100"
                    }`}
                  />
                  <span className="font-mono-hud cinema-legible absolute bottom-3 left-3 text-[11px] tracking-[0.2em] text-starlight">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {openIndex !== null && (
        <Suspense fallback={null}>
          <GalleryLightbox openIndex={openIndex} onClose={close} onStep={step} />
        </Suspense>
      )}
    </section>
  )
}
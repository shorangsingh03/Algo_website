import { useEffect } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { GALLERY } from "@/content/algorhythm"

export default function GalleryLightbox({
  openIndex,
  onClose,
  onStep,
}: {
  openIndex: number
  onClose: () => void
  onStep: (delta: number) => void
}) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key === "ArrowRight") onStep(1)
      if (e.key === "ArrowLeft") onStep(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [onClose, onStep])

  const photo = GALLERY[openIndex]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Festival floor photo viewer"
      className="fixed inset-0 z-[75] flex items-center justify-center bg-[#050505]/96 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close viewer"
        className="absolute right-5 top-5 inline-flex h-11 w-11 items-center justify-center border border-starlight/25 text-starlight transition hover:border-stellar hover:text-stellar"
      >
        <X className="h-5 w-5" />
      </button>

      <button
        type="button"
        aria-label="Previous photo"
        onClick={(e) => {
          e.stopPropagation()
          onStep(-1)
        }}
        className="absolute left-3 inline-flex h-11 w-11 items-center justify-center border border-starlight/25 bg-[#050505]/80 text-starlight transition hover:border-stellar hover:text-stellar sm:left-6"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      <img
        src={photo.srcLarge}
        alt={photo.alt}
        width={1600}
        height={1067}
        decoding="async"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[84dvh] w-auto max-w-full object-contain shadow-2xl"
      />

      <button
        type="button"
        aria-label="Next photo"
        onClick={(e) => {
          e.stopPropagation()
          onStep(1)
        }}
        className="absolute right-3 inline-flex h-11 w-11 items-center justify-center border border-starlight/25 bg-[#050505]/80 text-starlight transition hover:border-stellar hover:text-stellar sm:right-6"
      >
        <ChevronRight className="h-6 w-6" />
      </button>

      <span className="font-mono-hud absolute bottom-5 text-xs tracking-[0.24em] text-starlight/85">
        {String(openIndex + 1).padStart(2, "0")} / {GALLERY.length}
      </span>
    </div>
  )
}

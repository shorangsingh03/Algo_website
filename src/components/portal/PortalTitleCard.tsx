import { AnimatePresence, motion } from "framer-motion"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import type { EventChapterDef } from "@/content/events/robo-wars"

interface PortalTitleCardProps {
  chapter: EventChapterDef | null
  direction: 1 | -1
  liteMode: boolean
}

export default function PortalTitleCard({
  chapter,
  direction,
  liteMode,
}: PortalTitleCardProps) {
  const reduced =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)

  if (reduced) return null

  return (
    <AnimatePresence>
      {chapter && (
        <motion.div
          key={`titlecard-${chapter.id}`}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: scaledSec(0.16, liteMode), ease: MOTION_EASE.in }}
          className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden"
        >
          {/* Subtle Film Black veil (never a white flash!) */}
          <div className="absolute inset-0 bg-[#050505]/60" />

          {/* Subtle Cinema Letterbox Bars */}
          <motion.div
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            exit={{ scaleY: 0 }}
            transition={{ duration: scaledSec(0.24, liteMode), ease: MOTION_EASE.in }}
            className="absolute inset-x-0 top-0 h-[6.5vh] origin-top bg-[#050505]"
          />
          <motion.div
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            exit={{ scaleY: 0 }}
            transition={{ duration: scaledSec(0.24, liteMode), ease: MOTION_EASE.in }}
            className="absolute inset-x-0 bottom-0 h-[6.5vh] origin-bottom bg-[#050505]"
          />

          {/* Center Huge Numeral + Tag + Hairline Sweep */}
          <motion.div
            initial={{ opacity: 0, y: direction * 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction * -16 }}
            transition={{ duration: scaledSec(0.28, liteMode), ease: MOTION_EASE.in }}
            className="relative flex flex-col items-center px-6 text-center"
          >
            <span className="font-wordmark portal-figure select-none text-[clamp(88px,18vw,210px)] font-bold leading-[0.82] tracking-[-0.02em] text-stellar/20">
              {chapter.number}
            </span>

            <span className="font-mono-hud portal-label -mt-4 text-stellar sm:-mt-6">
              {chapter.tag}
            </span>

            {/* Horizontal hairline sweep */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              exit={{ scaleX: 0 }}
              transition={{ duration: scaledSec(0.42, liteMode), ease: MOTION_EASE.in }}
              className="mt-3 h-px w-48 sm:w-64"
              style={{
                transformOrigin: direction > 0 ? "left center" : "right center",
                background:
                  "linear-gradient(90deg, transparent 0%, #E8B35A 48%, #EA6A2B 72%, transparent 100%)",
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

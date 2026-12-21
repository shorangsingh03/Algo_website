import { useState, type CSSProperties } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, Plus } from "lucide-react"
import { FAQ } from "@/content/algorhythm"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import { useFilmReady } from "@/lib/useFilmReady"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

export default function FaqSection() {
  const { liteMode } = useSiteExperience()
  const [openIdx, setOpenIdx] = useState<number | null>(0)
  const filmReadyRef = useFilmReady<HTMLDivElement>(398, 412, 4, {
    groupId: "faq",
    zone: "center",
    mobileZone: "center",
    parallax: true,
  })

  return (
    <section
      id="faq"
      data-frame-start="398"
      data-frame-end="412"
      className="cv-section mobile-section-safe section-nav-safe relative flex min-h-[100svh] items-center px-5 pb-24 sm:px-10 lg:px-16"
    >
      <div
        ref={filmReadyRef}
        className="relative z-10 mx-auto w-full min-w-0 max-w-[1360px] will-change-[transform,opacity]"
      >
        <div className="motion-drift grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="local-text-scrim min-w-0 lg:col-span-4">
            <span className="reveal-row font-mono-hud block text-[11px] uppercase tracking-[0.28em] text-stellar md:text-xs md:tracking-[0.3em]">
              VI · Process FAQ
            </span>
            <h2 className="mobile-headline font-cinema cinema-legible mt-4 text-3xl font-extralight tracking-[-0.02em] text-starlight sm:text-4xl">
              <span className="reveal-line-clip">
                <span className="reveal-line" style={{ "--stagger-i": 0 } as CSSProperties}>
                  Before you <strong className="font-bold text-white">launch</strong>.
                </span>
              </span>
            </h2>
          </div>

          <div className="local-text-scrim min-w-0 divide-y divide-starlight/[0.18] border-y border-starlight/[0.18] lg:col-span-8">
            {FAQ.map((item, idx) => {
              const isOpen = openIdx === idx
              return (
                <div key={item.question} style={{ "--row-i": idx } as CSSProperties} className="reveal-row">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      spaceAudio.onUi("tick")
                      setOpenIdx(isOpen ? null : idx)
                    }}
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 py-4 text-left"
                  >
                    <span className="cinema-legible text-[16px] font-medium text-white md:text-[18px]">
                      {item.question}
                    </span>
                    <Plus
                      className={`h-4 w-4 shrink-0 text-stellar transition-transform duration-300 ${
                        isOpen ? "rotate-45" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: scaledSec(0.28, liteMode), ease: MOTION_EASE.in }}
                        className="overflow-hidden"
                      >
                        <div className="pb-5">
                          <p className="cinema-legible text-[16px] font-normal leading-relaxed text-starlight/95 md:text-[17px]">
                            {item.answer}
                          </p>
                          {item.linkHref && item.linkLabel && (
                            <a
                              href={item.linkHref}
                              onClick={() => spaceAudio.onUi("tick")}
                              className="cinema-link font-mono-hud mt-4 min-h-[44px] text-xs uppercase tracking-[0.2em]"
                            >
                              <span>{item.linkLabel}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-stellar" />
                            </a>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

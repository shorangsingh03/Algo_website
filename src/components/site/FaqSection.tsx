import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, Plus } from "lucide-react"
import { FAQ } from "@/content/algorhythm"
import { spaceAudio } from "@/lib/audio"

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  return (
    <section
      id="faq"
      data-frame-start="398"
      data-frame-end="412"
      className="cv-section relative flex min-h-[100svh] items-center px-6 pb-24 pt-32 sm:px-10 lg:px-16"
    >
      {/* Process questions ONLY — zero repeated event lists or fees */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="local-text-scrim lg:col-span-4">
          <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-stellar">
            VI · Process FAQ
          </span>
          <h2 className="font-cinema cinema-legible mt-4 text-3xl font-extralight tracking-[-0.02em] text-starlight sm:text-4xl">
            Before you <strong className="font-bold text-white">launch</strong>.
          </h2>
        </div>

        <div className="local-text-scrim torch-ui divide-y divide-starlight/16 border-y border-starlight/16 lg:col-span-8">
          {FAQ.map((item, idx) => {
            const isOpen = openIdx === idx
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    spaceAudio.onUi("tick")
                    setOpenIdx(isOpen ? null : idx)
                  }}
                  className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left"
                >
                  <span className="cinema-legible text-[15px] font-medium text-starlight sm:text-base">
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
                      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-5">
                        <p className="cinema-legible text-[15px] font-normal leading-relaxed text-starlight/90">
                          {item.answer}
                        </p>
                        {item.linkHref && item.linkLabel && (
                          <a
                            href={item.linkHref}
                            onClick={() => spaceAudio.onUi("tick")}
                            className="cinema-link font-mono-hud mt-4 text-[11px] uppercase tracking-[0.2em]"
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
    </section>
  )
}
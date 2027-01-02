import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, X } from "lucide-react"
import { OFFICIAL_EVENTS } from "@/content/events2027"
import { useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"
import { useAllEventSettings } from "@/lib/useEventSettings"
import TeamRegistrationModal from "@/components/site/TeamRegistrationModal"

export default function RegistrationSheet() {
  const { registerSheetOpen, closeRegisterSheet, openPassModal } = useSiteExperience()
  const liveSettings = useAllEventSettings()
  const [modalSlug, setModalSlug] = useState<string | null>(null)
  const swipeStartY = useRef<number | null>(null)

  useEffect(() => {
    if (!registerSheetOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRegisterSheet()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [registerSheetOpen, closeRegisterSheet])

  const openRegistrationForm = (slug: string) => {
    spaceAudio.onUi("tick")
    closeRegisterSheet()
    setModalSlug(slug)
  }

  return (
    <>
      <AnimatePresence>
        {registerSheetOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Register Your Squad"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeRegisterSheet}
            className="fixed inset-0 z-[75] flex items-end justify-end bg-[#050505]/80 backdrop-blur-sm md:items-stretch"
          >
            <motion.aside
              initial={{ y: "100%", x: 0 }}
              animate={{ y: 0, x: 0 }}
              exit={{ y: "100%", x: 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] w-full flex-col border-t border-starlight/25 bg-[#050505] md:h-[100dvh] md:max-h-[100dvh] md:max-w-lg md:border-l md:border-t-0"
            >
              <div
                onTouchStart={(e) => {
                  swipeStartY.current = e.touches[0]?.clientY ?? null
                }}
                onTouchEnd={(e) => {
                  const startY = swipeStartY.current
                  const endY = e.changedTouches[0]?.clientY ?? null
                  swipeStartY.current = null
                  if (startY !== null && endY !== null && endY - startY > 64) {
                    closeRegisterSheet()
                  }
                }}
                className="flex shrink-0 flex-col border-b border-starlight/15 px-6 py-4 sm:px-8"
              >
                <span
                  aria-hidden="true"
                  className="mx-auto mb-2.5 h-1 w-11 rounded-full bg-starlight/30 md:hidden"
                />
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="font-mono-hud text-xs uppercase tracking-[0.2em] text-stellar">
                      06 Official Arenas
                    </span>
                    <h3 className="font-cinema mt-1 text-2xl font-semibold text-white">
                      Register Your Squad
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={closeRegisterSheet}
                    aria-label="Close registration chooser"
                    className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 border border-starlight/25 px-3.5 text-xs uppercase tracking-[0.16em] text-starlight transition hover:border-stellar hover:text-stellar"
                  >
                    <X className="h-4 w-4" /> Close
                  </button>
                </div>
              </div>

              <div
                className="flex-1 overflow-y-auto px-6 py-4 sm:px-8"
                style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 1.5rem))" }}
              >
                <p className="font-mono-hud pb-3 text-xs uppercase tracking-[0.16em] text-starlight/70">
                  Select your competition to register &amp; unlock WhatsApp
                </p>

                <ul className="divide-y divide-starlight/15 border-y border-starlight/15">
                  {OFFICIAL_EVENTS.map((ev, idx) => {
                    const live = liveSettings[ev.slug]
                    const fee = live?.entry_fee || ev.fee
                    const isOpen = live ? live.registration_open : true

                    return (
                      <li key={ev.id}>
                        <button
                          type="button"
                          onClick={() => openRegistrationForm(ev.slug)}
                          className="group flex min-h-[60px] w-full items-center justify-between gap-4 py-3.5 text-left transition hover:pl-1.5"
                        >
                          <span className="flex min-w-0 items-baseline gap-3.5">
                            <span className="font-tabular text-xs text-starlight/55">
                              0{idx + 1}
                            </span>
                            <span className="min-w-0">
                              <span className="font-cinema block truncate text-[17px] font-medium text-starlight transition group-hover:text-white">
                                {ev.name}
                              </span>
                              <span className="font-tabular block text-[11px] text-starlight/55">
                                {fee} · {ev.teamSize}
                              </span>
                            </span>
                          </span>

                          <span
                            className={`font-mono-hud inline-flex shrink-0 items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] transition ${
                              isOpen
                                ? "text-stellar group-hover:text-stellarlight"
                                : "text-starlight/50"
                            }`}
                          >
                            <span>{isOpen ? "Register" : "Closed"}</span>
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <TeamRegistrationModal
        key={modalSlug ?? "closed"}
        open={modalSlug !== null}
        initialEventSlug={modalSlug ?? "robo-wars"}
        onClose={() => setModalSlug(null)}
        onOpenBoardingPass={(eventId) => openPassModal(eventId)}
      />
    </>
  )
}

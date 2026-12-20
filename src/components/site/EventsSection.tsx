import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  FileText,
  Layers,
  Sparkles,
  Ticket,
  Users,
  X,
} from "lucide-react"
import { EVENTS, FACTION_META, type FestivalEvent } from "@/content/algorhythm"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"

const ConstellationMap = lazy(() => import("@/components/site/ConstellationMap"))

type ViewMode = "cylinder" | "constellation"

export default function EventsSection() {
  const { openPassModal, liteMode } = useSiteExperience()
  const [mode, setMode] = useState<ViewMode>("cylinder")
  const [activeIdx, setActiveIdx] = useState(0)
  const [dossier, setDossier] = useState<FestivalEvent | null>(null)
  const [hasInteracted, setHasInteracted] = useState(false)
  const [stageBox, setStageBox] = useState({ w: 1200, h: 520 })

  const stageRef = useRef<HTMLDivElement>(null)
  const touchTorchRef = useRef<HTMLDivElement>(null)
  const touchRafRef = useRef<number>(0)
  const dragStartRef = useRef<{ x: number; moved: boolean } | null>(null)
  const dossierSwipeStartY = useRef<number | null>(null)

  const count = EVENTS.length
  const active = EVENTS[activeIdx]
  const faction = FACTION_META[active.faction]

  const rotateBy = useCallback(
    (delta: number, userInitiated = true) => {
      if (userInitiated) {
        setHasInteracted(true)
        spaceAudio.onUi("swish")
      }
      setActiveIdx((prev) => (prev + delta + count) % count)
    },
    [count],
  )

  // Listen for faction-roster jumps to focus a specific poster immediately
  useEffect(() => {
    const onSelect = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id
      if (!id) return
      const idx = EVENTS.findIndex((ev) => ev.id === id)
      if (idx >= 0) {
        setHasInteracted(true)
        setMode("cylinder")
        setActiveIdx(idx)
      }
    }
    window.addEventListener("algorhythm:select-event", onSelect)
    return () => window.removeEventListener("algorhythm:select-event", onSelect)
  }, [])

  // Idle auto-rotate every 6s until the user interacts (off in Lite Mode / reduced motion / dossier open)
  useEffect(() => {
    if (hasInteracted || liteMode || dossier || mode !== "cylinder") return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setActiveIdx((prev) => (prev + 1) % count)
      }
    }, 6000)
    return () => window.clearInterval(id)
  }, [hasInteracted, liteMode, dossier, mode, count])

  // Measure cylinder container for responsive 62svh poster height & 5-poster arc geometry
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const update = () =>
      setStageBox({
        w: el.clientWidth || window.innerWidth,
        h: el.clientHeight || Math.round(window.innerHeight * 0.62),
      })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode])

  useEffect(() => {
    return () => {
      if (touchRafRef.current) cancelAnimationFrame(touchRafRef.current)
    }
  }, [])

  // Keyboard arrow keys + Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dossier && e.key === "Escape") {
        setDossier(null)
        return
      }
      if (dossier) return
      const sec = document.getElementById("events")
      if (!sec) return
      const rect = sec.getBoundingClientRect()
      const inView = rect.top < window.innerHeight * 0.65 && rect.bottom > window.innerHeight * 0.35
      if (!inView) return
      if (e.key === "ArrowRight") {
        e.preventDefault()
        rotateBy(1, true)
      } else if (e.key === "ArrowLeft") {
        e.preventDefault()
        rotateBy(-1, true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [dossier, rotateBy])

  // Lock background scroll while full-height Mission Dossier is open
  useEffect(() => {
    if (!dossier) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [dossier])

  // Touch-only drag-torch over the Poster Arc
  const updateTouchTorch = (clientX: number, clientY: number, show: boolean) => {
    if (liteMode) return
    const stage = stageRef.current
    const glow = touchTorchRef.current
    if (!stage || !glow) return
    if (touchRafRef.current) cancelAnimationFrame(touchRafRef.current)
    touchRafRef.current = requestAnimationFrame(() => {
      const r = stage.getBoundingClientRect()
      glow.style.setProperty("--tx", `${(clientX - r.left).toFixed(1)}px`)
      glow.style.setProperty("--ty", `${(clientY - r.top).toFixed(1)}px`)
      glow.style.opacity = show ? "1" : "0"
    })
  }

  const hideTouchTorch = () => {
    if (touchTorchRef.current) touchTorchRef.current.style.opacity = "0"
  }

  // Real CSS-3D cylinder geometry: posters up to ~62svh tall, 5 visible simultaneously (-2..+2)
  const posterH = Math.max(250, Math.min(stageBox.h * 0.94, 560))
  const posterW = Math.min(posterH * 0.76, stageBox.w * 0.52)
  const radius = Math.max(stageBox.w * 0.44, posterW * 1.95)
  const stepDeg = stageBox.w < 640 ? 27 : 25

  const signedOffset = (idx: number) => {
    let diff = idx - activeIdx
    if (diff > count / 2) diff -= count
    if (diff < -count / 2) diff += count
    return diff
  }

  const jumpToScheduleRow = (eventId: string) => {
    spaceAudio.onUi("tick")
    setDossier(null)
    window.setTimeout(() => {
      const row = document.getElementById(`schedule-row-${eventId}`) ?? document.getElementById("schedule")
      row?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 200)
  }

  return (
    <section
      id="events"
      data-frame-start="252"
      data-frame-end="294"
      className="cv-section relative flex min-h-[100dvh] flex-col justify-center overflow-x-clip px-5 pb-12 pt-24 sm:px-10 lg:px-14"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col">
        {/* Compact Header */}
        <div className="local-text-scrim torch-ui flex flex-wrap items-end justify-between gap-4 border-b border-starlight/16 pb-3.5">
          <div>
            <span className="font-mono-hud text-[11px] uppercase tracking-[0.3em] text-stellar">
              IV · Observation Deck
            </span>
            <h2 className="font-cinema cinema-legible mt-1.5 text-2xl font-extralight tracking-[-0.02em] text-starlight sm:text-4xl">
              The <strong className="font-bold text-white">Poster</strong> Arc.
            </h2>
          </div>

          <div className="font-mono-hud flex items-center gap-6 text-[11px] uppercase tracking-[0.2em]">
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true)
                setMode("cylinder")
                spaceAudio.onUi("tick")
              }}
              className={`min-h-10 border-b pb-1 transition ${
                mode === "cylinder"
                  ? "border-stellar text-starlight"
                  : "border-transparent text-starlight/70 hover:text-starlight"
              }`}
            >
              Poster Arc
            </button>
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true)
                setMode("constellation")
                spaceAudio.onUi("tick")
              }}
              className={`inline-flex min-h-10 items-center gap-1.5 border-b pb-1 transition ${
                mode === "constellation"
                  ? "border-stellar text-starlight"
                  : "border-transparent text-starlight/70 hover:text-starlight"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-stellar" />
              Constellations
            </button>
          </div>
        </div>

        {/* Gallery-Scale 62svh 5-Poster Cylinder Arc OR Lazy Constellations */}
        {mode === "cylinder" ? (
          <div className="mt-4 flex flex-col items-center">
            <div
              ref={stageRef}
              role="region"
              aria-roledescription="carousel"
              aria-label="ALGORHYTHM 2027 Mission Poster Cylinder"
              onPointerDown={(e) => {
                setHasInteracted(true)
                dragStartRef.current = { x: e.clientX, moved: false }
                if (e.pointerType === "touch") updateTouchTorch(e.clientX, e.clientY, true)
              }}
              onPointerMove={(e) => {
                if (e.pointerType === "touch") updateTouchTorch(e.clientX, e.clientY, true)
                if (!dragStartRef.current) return
                const dx = e.clientX - dragStartRef.current.x
                if (Math.abs(dx) > 40) {
                  dragStartRef.current = { x: e.clientX, moved: true }
                  rotateBy(dx < 0 ? 1 : -1, true)
                }
              }}
              onPointerUp={() => {
                hideTouchTorch()
                window.setTimeout(() => {
                  dragStartRef.current = null
                }, 40)
              }}
              onPointerCancel={() => {
                hideTouchTorch()
                dragStartRef.current = null
              }}
              style={{ perspective: "1400px", touchAction: "pan-y" }}
              className="torch-ui relative flex h-[min(62svh,560px)] min-h-[290px] w-full select-none items-center justify-center overflow-hidden"
            >
              {!liteMode && (
                <div
                  ref={touchTorchRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-30 opacity-0 transition-opacity duration-300"
                  style={{
                    mixBlendMode: "screen",
                    background:
                      "radial-gradient(circle 200px at var(--tx, 50%) var(--ty, 50%), rgba(var(--torch-rgb), 0.22) 0%, rgba(var(--torch-rgb), 0.06) 46%, rgba(0,0,0,0) 100%)",
                  }}
                />
              )}

              {EVENTS.map((ev, idx) => {
                const offset = signedOffset(idx)
                const abs = Math.abs(offset)
                const isLit = offset === 0
                const visible = abs <= 2 // Strictly 5 visible on cylinder arc (-2, -1, 0, +1, +2)
                const angle = offset * stepDeg
                const rad = (angle * Math.PI) / 180
                const tx = Math.sin(rad) * radius
                const tz = (Math.cos(rad) - 1) * radius
                const scale = isLit ? 1 : abs === 1 ? 0.86 : 0.72
                const opacity = !visible ? 0 : isLit ? 1 : abs === 1 ? 0.62 : 0.3

                return (
                  <button
                    key={ev.id}
                    type="button"
                    aria-label={isLit ? `Open ${ev.name} mission dossier` : `Focus ${ev.name}`}
                    onClick={() => {
                      setHasInteracted(true)
                      if (dragStartRef.current?.moved) return
                      if (isLit) {
                        spaceAudio.onUi("tick")
                        setDossier(ev)
                      } else {
                        spaceAudio.onUi("swish")
                        setActiveIdx(idx)
                      }
                    }}
                    style={{
                      width: `${posterW.toFixed(0)}px`,
                      height: `${posterH.toFixed(0)}px`,
                      transform: `translate3d(${tx.toFixed(1)}px, 0px, ${tz.toFixed(1)}px) rotateY(${(-angle * 0.78).toFixed(1)}deg) scale(${scale})`,
                      opacity,
                      zIndex: 20 - abs,
                      pointerEvents: visible ? "auto" : "none",
                    }}
                    className={`group absolute overflow-hidden bg-[#050505] text-left transition-all duration-500 ease-out focus:outline-none ${
                      isLit
                        ? "ring-1 ring-[#E8B35A] shadow-[0_28px_80px_rgba(0,0,0,0.88),0_0_40px_rgba(232,179,90,0.18)]"
                        : "ring-1 ring-starlight/16"
                    }`}
                  >
                    <img
                      src={isLit ? ev.poster : ev.posterSmall}
                      alt={ev.posterAlt}
                      width={640}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full object-cover transition-opacity duration-500 ${
                        isLit ? "opacity-100" : "opacity-55 group-hover:opacity-85"
                      }`}
                    />
                    <span className="font-mono-hud cinema-legible absolute bottom-3 left-3 text-[11px] tracking-[0.2em] text-starlight">
                      0{idx + 1}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Poster Arc Caption: Strictly NAME + FACTION TAG ONLY (zero fees, venues, or summaries) */}
            <div className="local-text-scrim torch-ui mt-4 flex w-full flex-col items-center justify-between gap-4 border-t border-starlight/16 pt-4 sm:flex-row">
              <div className="text-center sm:text-left">
                <span
                  className="font-mono-hud text-[11px] uppercase tracking-[0.24em]"
                  style={{ color: faction.hex }}
                >
                  {faction.name}
                </span>
                <h3 className="font-cinema cinema-legible mt-1 text-2xl font-semibold text-starlight sm:text-3xl">
                  {active.name}
                </h3>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => rotateBy(-1, true)}
                    aria-label="Previous poster"
                    className="inline-flex h-11 w-11 items-center justify-center border border-starlight/25 text-starlight transition hover:border-stellar hover:text-stellar"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateBy(1, true)}
                    aria-label="Next poster"
                    className="inline-flex h-11 w-11 items-center justify-center border border-starlight/25 text-starlight transition hover:border-stellar hover:text-stellar"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setHasInteracted(true)
                    spaceAudio.onUi("tick")
                    setDossier(active)
                  }}
                  className="cinema-link font-mono-hud text-xs uppercase tracking-[0.22em]"
                >
                  <span>Open Dossier</span>
                  <ArrowUpRight className="h-4 w-4 text-stellar" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <Suspense
              fallback={
                <div className="flex aspect-[16/10] w-full items-center justify-center border-y border-starlight/16 font-mono-hud text-xs uppercase tracking-[0.24em] text-starlight/65">
                  Mapping star coordinates...
                </div>
              }
            >
              <ConstellationMap
                activeIdx={activeIdx}
                onFocusIdx={(idx) => {
                  setHasInteracted(true)
                  setActiveIdx(idx)
                }}
                onOpenDossier={(ev) => {
                  setHasInteracted(true)
                  setDossier(ev)
                }}
              />
            </Suspense>
            <div className="local-text-scrim torch-ui mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-starlight/80">
                {active.name} · {faction.name}
              </p>
              <button
                type="button"
                onClick={() => {
                  spaceAudio.onUi("tick")
                  setDossier(active)
                }}
                className="cinema-link font-mono-hud text-xs uppercase tracking-[0.22em]"
              >
                <span>Open Dossier</span>
                <ArrowUpRight className="h-4 w-4 text-stellar" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FULL-HEIGHT MISSION DOSSIER (ONLY place for hook, summary, format, team size, fee, rulebook, Register) */}
      <AnimatePresence>
        {dossier && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${dossier.name} Mission Dossier`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setDossier(null)}
            className="fixed inset-0 z-[70] flex justify-end bg-[#050505]/74"
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: "0%" }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[100dvh] w-full max-w-xl flex-col border-l border-starlight/16 bg-[#050505]"
            >
              {/* Mobile Swipe-Down Handle + Sticky Header */}
              <div
                onTouchStart={(e) => {
                  dossierSwipeStartY.current = e.touches[0]?.clientY ?? null
                }}
                onTouchEnd={(e) => {
                  const startY = dossierSwipeStartY.current
                  const endY = e.changedTouches[0]?.clientY ?? null
                  dossierSwipeStartY.current = null
                  if (startY !== null && endY !== null && endY - startY > 72) {
                    setDossier(null)
                  }
                }}
                className="flex shrink-0 flex-col border-b border-starlight/16 px-6 py-4 sm:px-8"
                style={{ paddingTop: "max(1rem, env(safe-area-inset-top, 1rem))" }}
              >
                <span
                  aria-hidden="true"
                  className="mx-auto mb-3 h-1 w-10 rounded-full bg-starlight/25 sm:hidden"
                />
                <div className="flex items-center justify-between gap-4">
                  <span
                    className="font-mono-hud text-[11px] uppercase tracking-[0.24em]"
                    style={{ color: FACTION_META[dossier.faction].hex }}
                  >
                    Dossier · {FACTION_META[dossier.faction].name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDossier(null)}
                    aria-label="Close mission dossier"
                    className="font-mono-hud inline-flex min-h-10 items-center gap-2 border border-starlight/25 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-starlight transition hover:border-stellar hover:text-stellar"
                  >
                    <X className="h-4 w-4" /> Close
                  </button>
                </div>
              </div>

              {/* Internally Scrollable Dossier Body */}
              <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-start">
                  <img
                    src={dossier.poster}
                    alt={dossier.posterAlt}
                    width={640}
                    height={800}
                    decoding="async"
                    className="aspect-[4/5] w-44 object-cover sm:col-span-5 sm:w-full"
                  />
                  <div className="sm:col-span-7">
                    <h3 className="font-cinema text-3xl font-semibold tracking-[-0.02em] text-starlight">
                      {dossier.name}
                    </h3>
                    <p className="mt-2.5 text-[15px] font-medium leading-snug text-stellarlight">
                      {dossier.hook}
                    </p>
                    <p className="mt-3 text-[15px] leading-relaxed text-starlight/85">
                      {dossier.summary}
                    </p>
                  </div>
                </div>

                {/* Signature Moment */}
                <div className="mt-6 border-l-2 border-stellar pl-4">
                  <span className="font-mono-hud block text-[11px] uppercase tracking-[0.2em] text-starlight/60">
                    Signature Moment
                  </span>
                  <p className="mt-1 text-[15px] italic text-starlight/90">
                    {dossier.signatureMoment}
                  </p>
                </div>

                {/* Exclusive Fact Block: Format, Team Size, Entry Fee (NO venue or slot here!) */}
                <dl className="mt-7 grid grid-cols-1 gap-4 border-y border-starlight/16 py-5 sm:grid-cols-3">
                  <div className="flex items-start gap-2.5">
                    <Layers className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-[11px] uppercase tracking-[0.18em] text-starlight/60">
                        Format
                      </dt>
                      <dd className="mt-0.5 text-sm text-starlight">{dossier.format}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-[11px] uppercase tracking-[0.18em] text-starlight/60">
                        Team Size
                      </dt>
                      <dd className="mt-0.5 text-sm text-starlight">{dossier.teamSize}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-[11px] uppercase tracking-[0.18em] text-starlight/60">
                        Entry Fee
                      </dt>
                      <dd className="font-mono-hud mt-0.5 text-sm text-stellarlight">
                        {dossier.fee}
                      </dd>
                    </div>
                  </div>
                </dl>

                {/* Cross-link to Launch Manifest instead of duplicating venue/slot */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => jumpToScheduleRow(dossier.id)}
                    className="cinema-link font-mono-hud text-[11px] uppercase tracking-[0.2em]"
                  >
                    <Calendar className="h-4 w-4 text-stellar" />
                    <span>See schedule &amp; venue</span>
                  </button>

                  {dossier.rulebookUrl && (
                    <a
                      href={dossier.rulebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => spaceAudio.onUi("tick")}
                      className="cinema-link font-mono-hud text-[11px] uppercase tracking-[0.2em]"
                    >
                      <FileText className="h-4 w-4 text-stellar" />
                      <span>Download rulebook</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Sticky Bottom CTA Bar (always visible inside 100dvh) */}
              <div
                className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-starlight/16 bg-[#050505] px-6 py-4 sm:px-8"
                style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 1rem))" }}
              >
                <a
                  href={dossier.formUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => spaceAudio.onUi("tick")}
                  className="cinema-link font-mono-hud text-xs font-medium uppercase tracking-[0.22em] text-stellarlight"
                >
                  <span>Register Now</span>
                  <ArrowUpRight className="h-4 w-4 text-stellar" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.onUi("tick")
                    const id = dossier.id
                    setDossier(null)
                    openPassModal(id)
                  }}
                  className="font-mono-hud inline-flex min-h-10 items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-starlight/80 transition hover:text-stellarlight"
                >
                  <Ticket className="h-4 w-4 text-stellar" />
                  <span>Boarding Pass</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
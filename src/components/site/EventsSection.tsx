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
  const [isMobile, setIsMobile] = useState<boolean>(
    () => typeof window !== "undefined" && window.innerWidth <= 820,
  )
  const [stageBox, setStageBox] = useState({ w: 1200, h: 520 })

  const stageRef = useRef<HTMLDivElement>(null)
  const mobileTrackRef = useRef<HTMLDivElement>(null)
  const mobileCardRefs = useRef<Array<HTMLButtonElement | null>>([])
  const touchTorchRef = useRef<HTMLDivElement>(null)
  const touchRafRef = useRef<number>(0)
  const dragStartRef = useRef<{ x: number; moved: boolean } | null>(null)
  const dossierSwipeStartY = useRef<number | null>(null)

  const count = EVENTS.length
  const active = EVENTS[activeIdx]
  const faction = FACTION_META[active.faction]

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 820)
    window.addEventListener("resize", onResize, { passive: true })
    window.addEventListener("orientationchange", onResize, { passive: true })
    return () => {
      window.removeEventListener("resize", onResize)
      window.removeEventListener("orientationchange", onResize)
    }
  }, [])

  const scrollMobileTo = useCallback((idx: number) => {
    const card = mobileCardRefs.current[idx]
    if (!card) return
    card.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" })
  }, [])

  const rotateBy = useCallback(
    (delta: number, userInitiated = true) => {
      if (userInitiated) {
        setHasInteracted(true)
        spaceAudio.onUi("swish")
      }
      setActiveIdx((prev) => {
        const next = (prev + delta + count) % count
        if (isMobile) {
          window.setTimeout(() => scrollMobileTo(next), 0)
        }
        return next
      })
    },
    [count, isMobile, scrollMobileTo],
  )

  useEffect(() => {
    const onSelect = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id
      if (!id) return
      const idx = EVENTS.findIndex((ev) => ev.id === id)
      if (idx >= 0) {
        setHasInteracted(true)
        setMode("cylinder")
        setActiveIdx(idx)
        if (window.innerWidth <= 820) {
          window.setTimeout(() => scrollMobileTo(idx), 120)
        }
      }
    }
    window.addEventListener("algorhythm:select-event", onSelect)
    return () => window.removeEventListener("algorhythm:select-event", onSelect)
  }, [scrollMobileTo])

  useEffect(() => {
    if (isMobile || hasInteracted || liteMode || dossier || mode !== "cylinder") return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setActiveIdx((prev) => (prev + 1) % count)
      }
    }, 6000)
    return () => window.clearInterval(id)
  }, [isMobile, hasInteracted, liteMode, dossier, mode, count])

  useEffect(() => {
    if (isMobile) return
    const el = stageRef.current
    if (!el) return
    const update = () =>
      setStageBox({
        w: el.clientWidth || window.innerWidth,
        h: el.clientHeight || Math.round(window.innerHeight * 0.58),
      })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode, isMobile])

  useEffect(() => {
    if (!isMobile || mode !== "cylinder") return
    const track = mobileTrackRef.current
    if (!track) return

    let raf = 0
    const detectCenter = () => {
      raf = 0
      const centerX = track.scrollLeft + track.clientWidth * 0.5
      let bestIdx = 0
      let bestDist = Infinity
      for (let i = 0; i < mobileCardRefs.current.length; i++) {
        const card = mobileCardRefs.current[i]
        if (!card) continue
        const cardCenter = card.offsetLeft + card.offsetWidth * 0.5
        const d = Math.abs(cardCenter - centerX)
        if (d < bestDist) {
          bestDist = d
          bestIdx = i
        }
      }
      setActiveIdx((prev) => {
        if (prev !== bestIdx) spaceAudio.onUi("swish")
        return bestIdx
      })
    }

    const onScroll = () => {
      setHasInteracted(true)
      if (!raf) raf = requestAnimationFrame(detectCenter)
    }

    track.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      track.removeEventListener("scroll", onScroll)
    }
  }, [isMobile, mode])

  useEffect(() => {
    return () => {
      if (touchRafRef.current) cancelAnimationFrame(touchRafRef.current)
    }
  }, [])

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

  useEffect(() => {
    if (!dossier) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [dossier])

  const updateTouchTorch = (container: HTMLElement | null, clientX: number, clientY: number, show: boolean) => {
    if (liteMode || !container) return
    const glow = touchTorchRef.current
    if (!glow) return
    if (touchRafRef.current) cancelAnimationFrame(touchRafRef.current)
    touchRafRef.current = requestAnimationFrame(() => {
      const r = container.getBoundingClientRect()
      glow.style.setProperty("--tx", `${(clientX - r.left).toFixed(1)}px`)
      glow.style.setProperty("--ty", `${(clientY - r.top).toFixed(1)}px`)
      glow.style.opacity = show ? "1" : "0"
    })
  }

  const hideTouchTorch = () => {
    if (touchTorchRef.current) touchTorchRef.current.style.opacity = "0"
  }

  // Desktop 3D cylinder geometry: active poster ~58vh tall, solid #050505 cards (zero see-through bleed!)
  const posterH = Math.max(320, Math.min(stageBox.h * 0.96, 560))
  const posterW = Math.min(posterH * 0.78, stageBox.w * 0.36)
  const radius = Math.max(stageBox.w * 0.44, posterW * 2.05)
  const stepDeg = 25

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
      className="cv-section mobile-section-safe relative flex min-h-[100dvh] flex-col justify-center overflow-x-clip px-5 pb-12 pt-24 sm:px-10 lg:px-14"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col">
        {/* Header Bar — NO torch-ui dim mask; heading 28-32px at 85% opacity */}
        <div className="local-text-scrim flex flex-wrap items-end justify-between gap-3 border-b border-starlight/[0.18] pb-3.5">
          <div>
            <span className="font-mono-hud text-[11px] uppercase tracking-[0.26em] text-stellar md:text-xs md:tracking-[0.3em]">
              IV · Observation Deck
            </span>
            <h2 className="mobile-headline font-cinema cinema-legible mt-1.5 text-2xl font-extralight tracking-[-0.02em] text-starlight/85 md:text-[30px] md:leading-[1.15]">
              The <strong className="font-bold text-white">Poster</strong> Arc.
            </h2>
          </div>

          <div className="font-mono-hud flex items-center gap-5 text-[11px] uppercase tracking-[0.18em] md:gap-6 md:text-xs md:tracking-[0.2em]">
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true)
                setMode("cylinder")
                spaceAudio.onUi("tick")
              }}
              className={`min-h-[44px] border-b pb-1 transition ${
                mode === "cylinder"
                  ? "border-stellar text-starlight"
                  : "border-transparent text-starlight/75 hover:text-starlight"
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
              className={`inline-flex min-h-[44px] items-center gap-1.5 border-b pb-1 transition ${
                mode === "constellation"
                  ? "border-stellar text-starlight"
                  : "border-transparent text-starlight/75 hover:text-starlight"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-stellar" />
              Constellations
            </button>
          </div>
        </div>

        {mode === "cylinder" ? (
          isMobile ? (
            /* ================= MOBILE DEDICATED SCROLL-SNAP POSTER ARC (<= 820px — Part A preserved) ================= */
            <div className="mt-5 flex flex-col items-center">
              <div
                className="relative -mx-5 w-screen overflow-hidden"
                onPointerDown={(e) => {
                  if (e.pointerType === "touch") updateTouchTorch(e.currentTarget, e.clientX, e.clientY, true)
                }}
                onPointerMove={(e) => {
                  if (e.pointerType === "touch") updateTouchTorch(e.currentTarget, e.clientX, e.clientY, true)
                }}
                onPointerUp={hideTouchTorch}
                onPointerCancel={hideTouchTorch}
              >
                {!liteMode && (
                  <div
                    ref={touchTorchRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300"
                    style={{
                      mixBlendMode: "soft-light",
                      background:
                        "radial-gradient(circle 190px at var(--tx, 50%) var(--ty, 50%), rgba(var(--torch-rgb), 0.24) 0%, rgba(var(--torch-rgb), 0.06) 46%, rgba(0,0,0,0) 100%)",
                    }}
                  />
                )}

                <div
                  ref={mobileTrackRef}
                  role="region"
                  aria-roledescription="carousel"
                  aria-label="ALGORHYTHM 2027 Mission Posters"
                  className="no-scrollbar flex snap-x snap-mandatory items-center gap-[2vw] overflow-x-auto px-[14vw] py-2"
                  style={{ scrollSnapType: "x mandatory" }}
                >
                  {EVENTS.map((ev, idx) => {
                    const isLit = idx === activeIdx
                    return (
                      <button
                        key={ev.id}
                        ref={(el) => {
                          mobileCardRefs.current[idx] = el
                        }}
                        type="button"
                        onClick={() => {
                          if (isLit) {
                            spaceAudio.onUi("tick")
                            setDossier(ev)
                          } else {
                            setActiveIdx(idx)
                            scrollMobileTo(idx)
                          }
                        }}
                        aria-label={isLit ? `Open ${ev.name} dossier` : `Center ${ev.name}`}
                        style={{
                          transform: isLit ? "scale(1)" : "scale(0.82)",
                        }}
                        className={`relative aspect-[3/4] max-h-[52svh] w-[72vw] shrink-0 snap-center overflow-hidden bg-[#050505] transition-transform duration-300 ease-out focus:outline-none ${
                          isLit
                            ? "ring-1 ring-[#E8B35A] shadow-[0_20px_54px_rgba(0,0,0,0.88)]"
                            : "ring-1 ring-starlight/[0.18]"
                        }`}
                      >
                        <img
                          src={isLit ? ev.poster : ev.posterSmall}
                          alt={ev.posterAlt}
                          width={640}
                          height={800}
                          loading="lazy"
                          decoding="async"
                          className={`h-full w-full object-cover transition-opacity duration-300 ${
                            isLit ? "opacity-100" : "opacity-45"
                          }`}
                        />
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="local-text-scrim mt-4 flex w-full flex-col items-center text-center">
                <div className="font-mono-hud flex items-center gap-3 text-[11px] uppercase tracking-[0.22em]">
                  <span className="text-starlight/85">
                    {String(activeIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                  </span>
                  <span className="text-starlight/35">·</span>
                  <span style={{ color: faction.hex }}>{faction.name}</span>
                </div>

                <h3 className="font-cinema cinema-legible mt-1.5 text-2xl font-semibold text-starlight">
                  {active.name}
                </h3>

                <div className="mt-4 grid w-full max-w-sm grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      spaceAudio.onUi("tick")
                      setDossier(active)
                    }}
                    className="font-mono-hud inline-flex min-h-[46px] items-center justify-center gap-1.5 border border-starlight/35 px-3 text-[11px] uppercase tracking-[0.18em] text-starlight transition active:scale-[0.98]"
                  >
                    <span>Open Dossier</span>
                  </button>

                  <a
                    href={active.formUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => spaceAudio.onUi("tick")}
                    className="font-mono-hud inline-flex min-h-[46px] items-center justify-center gap-1.5 bg-starlight px-3 text-[11px] font-medium uppercase tracking-[0.18em] text-[#050505] transition active:scale-[0.98]"
                  >
                    <span>Register</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          ) : (
            /* ================= DESKTOP 3D CYLINDER ARC (> 820px): 58vh, ZERO see-through bleed ================= */
            <div className="mt-5 flex flex-col items-center">
              <div
                ref={stageRef}
                role="region"
                aria-roledescription="carousel"
                aria-label="ALGORHYTHM 2027 Mission Poster Cylinder"
                onPointerDown={(e) => {
                  setHasInteracted(true)
                  dragStartRef.current = { x: e.clientX, moved: false }
                }}
                onPointerMove={(e) => {
                  if (!dragStartRef.current) return
                  const dx = e.clientX - dragStartRef.current.x
                  if (Math.abs(dx) > 40) {
                    dragStartRef.current = { x: e.clientX, moved: true }
                    rotateBy(dx < 0 ? 1 : -1, true)
                  }
                }}
                onPointerUp={() => {
                  window.setTimeout(() => {
                    dragStartRef.current = null
                  }, 40)
                }}
                onPointerCancel={() => {
                  dragStartRef.current = null
                }}
                style={{ perspective: "1450px", touchAction: "pan-y" }}
                className="relative flex h-[min(58vh,560px)] min-h-[340px] w-full select-none items-center justify-center overflow-hidden"
              >
                {EVENTS.map((ev, idx) => {
                  const offset = signedOffset(idx)
                  const abs = Math.abs(offset)
                  const isLit = offset === 0
                  const visible = abs <= 2
                  const angle = offset * stepDeg
                  const rad = (angle * Math.PI) / 180
                  const tx = Math.sin(rad) * radius
                  const tz = (Math.cos(rad) - 1) * radius
                  const scale = isLit ? 1 : abs === 1 ? 0.82 : 0.68
                  // Solid #050505 card wrapper stays opacity: 1 when visible (ZERO see-through footage bleed);
                  // dimming happens purely on the <img> inside against pure black!
                  const imgOpacity = isLit ? 1 : abs === 1 ? 0.5 : 0.28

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
                        opacity: visible ? 1 : 0,
                        zIndex: 20 - abs,
                        pointerEvents: visible ? "auto" : "none",
                      }}
                      className={`group absolute overflow-hidden bg-[#050505] text-left transition-all duration-500 ease-out focus:outline-none ${
                        isLit
                          ? "ring-1 ring-[#E8B35A] shadow-[0_28px_80px_rgba(0,0,0,0.92),0_0_38px_rgba(232,179,90,0.2)]"
                          : "ring-1 ring-starlight/20 shadow-[0_20px_54px_rgba(0,0,0,0.86)]"
                      }`}
                    >
                      <img
                        src={isLit ? ev.poster : ev.posterSmall}
                        alt={ev.posterAlt}
                        width={640}
                        height={800}
                        loading="lazy"
                        decoding="async"
                        style={{ opacity: imgOpacity }}
                        className="h-full w-full object-cover transition-opacity duration-500 group-hover:opacity-90"
                      />
                      <span className="font-mono-hud cinema-legible absolute bottom-3 left-3.5 text-xs tracking-[0.2em] text-starlight">
                        0{idx + 1}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Larger Caption, Larger Buttons, and Visible Arrow-Key Hint */}
              <div className="local-text-scrim mt-5 flex w-full flex-col items-center justify-between gap-4 border-t border-starlight/[0.18] pt-5 sm:flex-row">
                <div className="text-center sm:text-left">
                  <div className="font-mono-hud flex items-center justify-center gap-3 text-xs uppercase tracking-[0.24em] sm:justify-start">
                    <span className="text-starlight/75">
                      {String(activeIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                    </span>
                    <span className="text-starlight/35">·</span>
                    <span style={{ color: faction.hex }}>{faction.name}</span>
                  </div>
                  <h3 className="font-cinema cinema-legible mt-1.5 text-3xl font-semibold text-starlight md:text-[34px]">
                    {active.name}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-6">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-hud hidden text-xs uppercase tracking-[0.18em] text-starlight/75 lg:inline">
                      Use ← / → keys or drag
                    </span>
                    <button
                      type="button"
                      onClick={() => rotateBy(-1, true)}
                      aria-label="Previous poster"
                      className="inline-flex h-12 w-12 items-center justify-center border border-starlight/30 text-starlight transition hover:border-stellar hover:text-stellar"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => rotateBy(1, true)}
                      aria-label="Next poster"
                      className="inline-flex h-12 w-12 items-center justify-center border border-starlight/30 text-starlight transition hover:border-stellar hover:text-stellar"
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
                    className="font-mono-hud inline-flex min-h-[46px] items-center gap-2 border border-starlight/40 px-5 text-xs uppercase tracking-[0.22em] text-starlight transition hover:border-stellar hover:text-stellarlight"
                  >
                    <span>Open Dossier</span>
                    <ArrowUpRight className="h-4 w-4 text-stellar" />
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="mt-5">
            <Suspense
              fallback={
                <div className="flex aspect-[16/10] w-full items-center justify-center border-y border-starlight/[0.16] font-mono-hud text-xs uppercase tracking-[0.24em] text-starlight/70">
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
            <div className="local-text-scrim mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/85">
                {active.name} · {faction.name}
              </p>
              <button
                type="button"
                onClick={() => {
                  spaceAudio.onUi("tick")
                  setDossier(active)
                }}
                className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.22em]"
              >
                <span>Open Dossier</span>
                <ArrowUpRight className="h-4 w-4 text-stellar" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MISSION DOSSIER: Bottom Sheet (88dvh) on mobile; Right Drawer (100dvh) on desktop */}
      <AnimatePresence>
        {dossier && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${dossier.name} Mission Dossier`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={() => setDossier(null)}
            className="fixed inset-0 z-[70] flex items-end justify-end bg-[#050505]/76 md:items-stretch"
          >
            <motion.aside
              initial={isMobile ? { y: "100%" } : { x: "100%" }}
              animate={isMobile ? { y: "0%" } : { x: "0%" }}
              exit={isMobile ? { y: "100%" } : { x: "100%" }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] w-full flex-col border-t border-starlight/25 bg-[#050505] md:h-[100dvh] md:max-h-[100dvh] md:max-w-xl md:border-l md:border-t-0"
            >
              <div
                onTouchStart={(e) => {
                  dossierSwipeStartY.current = e.touches[0]?.clientY ?? null
                }}
                onTouchEnd={(e) => {
                  const startY = dossierSwipeStartY.current
                  const endY = e.changedTouches[0]?.clientY ?? null
                  dossierSwipeStartY.current = null
                  if (startY !== null && endY !== null && endY - startY > 64) {
                    setDossier(null)
                  }
                }}
                className="flex shrink-0 flex-col border-b border-starlight/[0.16] px-5 py-3.5 sm:px-8 sm:py-4"
              >
                <span
                  aria-hidden="true"
                  className="mx-auto mb-2.5 h-1 w-11 rounded-full bg-starlight/30 md:hidden"
                />
                <div className="flex items-center justify-between gap-4">
                  <span
                    className="font-mono-hud text-xs uppercase tracking-[0.22em]"
                    style={{ color: FACTION_META[dossier.faction].hex }}
                  >
                    Dossier · {FACTION_META[dossier.faction].name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDossier(null)}
                    aria-label="Close mission dossier"
                    className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 border border-starlight/25 px-3.5 text-xs uppercase tracking-[0.2em] text-starlight transition hover:border-stellar hover:text-stellar"
                  >
                    <X className="h-4 w-4" /> Close
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-start sm:gap-6">
                  <img
                    src={dossier.poster}
                    alt={dossier.posterAlt}
                    width={640}
                    height={800}
                    decoding="async"
                    className="aspect-[4/5] w-36 object-cover sm:col-span-5 sm:w-full"
                  />
                  <div className="sm:col-span-7">
                    <h3 className="font-cinema text-2xl font-semibold tracking-[-0.02em] text-starlight sm:text-3xl">
                      {dossier.name}
                    </h3>
                    <p className="mt-2 text-[15px] font-medium leading-snug text-stellarlight md:text-[17px]">
                      {dossier.hook}
                    </p>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-starlight/90 md:text-[17px]">
                      {dossier.summary}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-l-2 border-stellar pl-4">
                  <span className="font-mono-hud block text-xs uppercase tracking-[0.2em] text-starlight/70">
                    Signature Moment
                  </span>
                  <p className="mt-1 text-[15px] italic text-starlight/95 md:text-[17px]">
                    {dossier.signatureMoment}
                  </p>
                </div>

                <dl className="mt-6 grid grid-cols-1 gap-4 border-y border-starlight/[0.16] py-5 sm:grid-cols-3">
                  <div className="flex items-start gap-2.5">
                    <Layers className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.18em] text-starlight/70">
                        Format
                      </dt>
                      <dd className="mt-0.5 text-[15px] text-starlight">{dossier.format}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.18em] text-starlight/70">
                        Team Size
                      </dt>
                      <dd className="mt-0.5 text-[15px] text-starlight">{dossier.teamSize}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.18em] text-starlight/70">
                        Entry Fee
                      </dt>
                      <dd className="font-mono-hud mt-0.5 text-[15px] text-stellarlight">
                        {dossier.fee}
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => jumpToScheduleRow(dossier.id)}
                    className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.2em]"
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
                      className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.2em]"
                    >
                      <FileText className="h-4 w-4 text-stellar" />
                      <span>Download rulebook</span>
                    </a>
                  )}
                </div>
              </div>

              <div
                className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-starlight/[0.16] bg-[#050505] px-5 py-3.5 sm:px-8 sm:py-4"
                style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 1rem))" }}
              >
                <a
                  href={dossier.formUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => spaceAudio.onUi("tick")}
                  className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 bg-starlight px-5 text-xs font-medium uppercase tracking-[0.2em] text-[#050505] transition hover:bg-stellarlight"
                >
                  <span>Register Now</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.onUi("tick")
                    const id = dossier.id
                    setDossier(null)
                    openPassModal(id)
                  }}
                  className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 text-xs uppercase tracking-[0.2em] text-starlight/85 transition hover:text-stellarlight"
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

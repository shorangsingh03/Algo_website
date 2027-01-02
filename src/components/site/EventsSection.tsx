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
import { FACTION_META, type FestivalEvent } from "@/content/algorhythm"
import { OFFICIAL_EVENTS, type OfficialEvent } from "@/content/events2027"
import { hasLivePortal } from "@/config/portals"
import { navigateTo } from "@/lib/router"
import { RUNWAY_HEIGHTS } from "@/config/beats"
import { useFilmReady } from "@/lib/useFilmReady"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"
import { useAllEventSettings } from "@/lib/useEventSettings"

const ConstellationMap = lazy(() => import("@/components/site/ConstellationMap"))

type ViewMode = "cylinder" | "constellation"

const isExternalUrl = (url?: string) => Boolean(url && /^https?:\/\//i.test(url))

export default function EventsSection() {
  const { openPassModal, liteMode } = useSiteExperience()
  const liveSettings = useAllEventSettings()
  const filmReadyRef = useFilmReady<HTMLDivElement>(252, 294, 4, {
    groupId: "poster_arc",
    zone: "bottom",
    mobileZone: "bottom",
    minScrim: 0.5,
    parallax: false,
  })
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
  const dragStartRef = useRef<{ x: number; moved: boolean } | null>(null)
  const dossierSwipeStartY = useRef<number | null>(null)

  const events = OFFICIAL_EVENTS as unknown as FestivalEvent[]
  const count = events.length
  const active = events[activeIdx] ?? events[0]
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
      const idx = events.findIndex((ev) => ev.id === id)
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
  }, [events, scrollMobileTo])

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
        h: el.clientHeight || Math.round(window.innerHeight * 0.56),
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
    const onKey = (e: KeyboardEvent) => {
      if (dossier && e.key === "Escape") {
        setDossier(null)
        return
      }
      if (dossier) return
      if (e.altKey || e.ctrlKey || e.metaKey) return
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

  // Tuned 5-poster curved cylinder geometry: wider 32° step gives all 5 arenas commanding breathing room
  const posterH = Math.max(240, Math.min(stageBox.h * 0.9, 390))
  const posterW = Math.min(posterH * 0.8, stageBox.w * 0.34)
  const radius = Math.max(stageBox.w * 0.42, posterW * 1.95)
  const stepDeg = 28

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
      className="cv-section relative min-h-[100dvh] overflow-x-clip md:min-h-[var(--runway-h)]"
      style={{ ["--runway-h" as string]: RUNWAY_HEIGHTS.poster_arc }}
    >
      <div className="mobile-poster-section section-nav-safe flex min-h-[100dvh] w-full flex-col justify-start px-5 pb-8 sm:px-10 md:sticky md:top-0 md:justify-center lg:px-14">
        <div
          ref={filmReadyRef}
          className="relative z-10 mx-auto flex w-full min-w-0 max-w-[1400px] flex-col will-change-[transform,opacity]"
        >
          {/* Header Bar */}
          <div className="local-text-scrim flex flex-wrap items-end justify-between gap-2 border-b border-starlight/15 pb-3 md:gap-3">
            <div>
              <span className="font-mono-hud text-[11px] uppercase tracking-[0.22em] text-stellar md:text-xs">
                IV · Observation Deck · 06 Official Arenas
              </span>
              <h2 className="mobile-headline font-cinema cinema-legible mt-1 text-2xl font-normal tracking-[-0.02em] text-starlight/90 md:text-[26px] md:leading-[1.15]">
                The <strong className="font-bold text-white">Poster</strong> Arc.
              </h2>
            </div>

            <div className="font-mono-hud flex items-center gap-5 text-[11px] uppercase tracking-[0.16em] md:gap-6 md:text-xs">
              <button
                type="button"
                onClick={() => {
                  setHasInteracted(true)
                  setMode("cylinder")
                  spaceAudio.onUi("tick")
                }}
                className={`min-h-[40px] border-b pb-1 transition ${
                  mode === "cylinder"
                    ? "border-stellar text-white"
                    : "border-transparent text-starlight/65 hover:text-white"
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
                className={`inline-flex min-h-[40px] items-center gap-1.5 border-b pb-1 transition ${
                  mode === "constellation"
                    ? "border-stellar text-white"
                    : "border-transparent text-starlight/65 hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-stellar" />
                Constellations
              </button>
            </div>
          </div>

          {mode === "cylinder" ? (
            isMobile ? (
              /* ================= MOBILE 5-POSTER ARC (<= 820px) ================= */
              <div className="mt-3 flex w-full min-w-0 flex-col items-center">
                <div className="relative -mx-5 w-screen overflow-hidden">
                  <div
                    ref={mobileTrackRef}
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="ALGORHYTHM 2027 Mission Posters"
                    className="no-scrollbar flex snap-x snap-mandatory items-center gap-[1.5vw] overflow-x-auto px-[17vw] py-1.5"
                    style={{ scrollSnapType: "x mandatory" }}
                  >
                    {events.map((ev, idx) => {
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
                          className={`relative aspect-[4/5] h-[min(46svh,88vw)] max-h-[46svh] w-[66vw] shrink-0 snap-center overflow-hidden bg-[#050505] transition-transform duration-300 ease-out focus:outline-none ${
                            isLit
                              ? "ring-1 ring-[#E8B35A] shadow-[0_18px_46px_rgba(0,0,0,0.88)]"
                              : "ring-1 ring-starlight/15"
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

                <div className="local-text-scrim mt-3 flex w-full min-w-0 flex-col items-center pb-3 text-center">
                  <div className="font-mono-hud cinema-legible flex items-center gap-3 text-xs uppercase tracking-[0.18em]">
                    <span className="font-tabular font-medium text-white">
                      {String(activeIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                    </span>
                    <span className="text-starlight/40">·</span>
                    <span style={{ color: faction.hex }}>{faction.name}</span>
                  </div>

                  <h3 className="font-cinema cinema-legible mt-1 text-2xl font-semibold text-white">
                    {active.name}
                  </h3>

                  <div className="mt-3 grid w-full max-w-sm grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.onUi("tick")
                        setDossier(active)
                      }}
                      className="font-mono-hud inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-starlight/40 bg-[#050505]/70 px-3 text-[11px] uppercase tracking-[0.14em] text-starlight transition active:scale-[0.98]"
                    >
                      <span>Open Dossier</span>
                    </button>

                    {isExternalUrl(active.formUrl) ? (
                      <a
                        href={active.formUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => spaceAudio.onUi("tick")}
                        className="font-mono-hud inline-flex min-h-[44px] items-center justify-center gap-1.5 bg-[#F3EFE6] px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#050505] transition active:scale-[0.98]"
                      >
                        <span>Register</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          spaceAudio.onUi("tick")
                          const off = active as unknown as OfficialEvent
                          if (hasLivePortal(off.slug)) navigateTo(off.portalPath)
                          else setDossier(active)
                        }}
                        className="font-mono-hud inline-flex min-h-[44px] items-center justify-center gap-1.5 bg-[#F3EFE6] px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#050505] transition active:scale-[0.98]"
                      >
                        <span>
                          {hasLivePortal((active as unknown as OfficialEvent).slug) ? "Enter Arena" : "Arena Info"}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* ================= DESKTOP 5-POSTER 3D ARC (> 820px) ================= */
              <div className="mt-4 flex flex-col items-center">
                <div
                  ref={stageRef}
                  role="region"
                  aria-roledescription="carousel"
                  aria-label="ALGORHYTHM 2027 6-Event Poster Arc"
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
                  className="relative flex h-[min(45vh,400px)] min-h-[250px] w-full select-none items-center justify-center overflow-hidden"
                >
                  {events.map((ev, idx) => {
                    const offset = signedOffset(idx)
                    const abs = Math.abs(offset)
                    const isLit = offset === 0
                    const visible = abs <= 2
                    const angle = offset * stepDeg
                    const rad = (angle * Math.PI) / 180
                    const tx = Math.sin(rad) * radius
                    const tz = (Math.cos(rad) - 1) * radius
                    const scale = isLit ? 1 : abs === 1 ? 0.84 : 0.7
                    const imgOpacity = isLit ? 1 : abs === 1 ? 0.55 : 0.3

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
                          transform: `translate3d(${tx.toFixed(1)}px, 0px, ${tz.toFixed(1)}px) rotateY(${(-angle * 0.72).toFixed(1)}deg) scale(${scale})`,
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
                      </button>
                    )
                  })}
                </div>

                {/* Caption & Controls */}
                <div className="local-text-scrim mt-3 flex w-full flex-col items-center justify-between gap-3 border-t border-starlight/20 pt-3 sm:flex-row">
                  <div className="text-center sm:text-left">
                    <div className="font-mono-hud cinema-legible flex items-center justify-center gap-3 text-xs uppercase tracking-[0.2em] sm:justify-start">
                      <span className="font-tabular font-medium text-white">
                        {String(activeIdx + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                      </span>
                      <span className="text-starlight/40">·</span>
                      <span style={{ color: faction.hex }}>{faction.name}</span>
                    </div>
                    <h3 className="font-cinema cinema-legible mt-1 text-2xl font-semibold text-white md:text-[26px]">
                      {active.name}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-6">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-hud cinema-legible hidden text-xs uppercase tracking-[0.14em] text-starlight/80 lg:inline">
                        Use ← / → keys or drag
                      </span>
                      <button
                        type="button"
                        onClick={() => rotateBy(-1, true)}
                        aria-label="Previous poster"
                        className="inline-flex h-11 w-11 items-center justify-center border border-starlight/30 bg-[#050505]/70 text-starlight transition hover:border-stellar hover:text-stellar"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rotateBy(1, true)}
                        aria-label="Next poster"
                        className="inline-flex h-11 w-11 items-center justify-center border border-starlight/30 bg-[#050505]/70 text-starlight transition hover:border-stellar hover:text-stellar"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {hasLivePortal((active as unknown as OfficialEvent).slug) && (
                        <button
                          type="button"
                          onClick={() => {
                            setHasInteracted(true)
                            spaceAudio.onUi("tick")
                            navigateTo((active as unknown as OfficialEvent).portalPath)
                          }}
                          className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#050505] transition hover:bg-stellarlight"
                        >
                          <span>Enter Arena</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setHasInteracted(true)
                          spaceAudio.onUi("tick")
                          setDossier(active)
                        }}
                        className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 border border-starlight/50 bg-[#050505]/80 px-5 text-[11px] uppercase tracking-[0.18em] text-white transition hover:border-stellar hover:text-stellarlight"
                      >
                        <span>Open Dossier</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-stellar" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="mt-4">
              <Suspense
                fallback={
                  <div className="flex aspect-[16/9] w-full items-center justify-center border-y border-starlight/15 font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/70">
                    Mapping 6-star coordinates...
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
                <p className="font-mono-hud cinema-legible text-xs uppercase tracking-[0.18em] text-white">
                  {active.name} · {faction.name}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.onUi("tick")
                    setDossier(active)
                  }}
                  className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.18em]"
                >
                  <span>Open Dossier</span>
                  <ArrowUpRight className="h-4 w-4 text-stellar" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MISSION DOSSIER (Bottom Sheet on phone, Right Drawer on desktop — valid Tailwind v3 opacity) */}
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
            className="fixed inset-0 z-[70] flex items-end justify-end bg-[#050505]/80 backdrop-blur-sm md:items-stretch"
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
                className="flex shrink-0 flex-col border-b border-starlight/15 px-5 py-3.5 sm:px-8 sm:py-4"
              >
                <span
                  aria-hidden="true"
                  className="mx-auto mb-2.5 h-1 w-11 rounded-full bg-starlight/30 md:hidden"
                />
                <div className="flex items-center justify-between gap-4">
                  <span
                    className="font-mono-hud text-xs uppercase tracking-[0.18em]"
                    style={{ color: FACTION_META[dossier.faction].hex }}
                  >
                    Dossier · {FACTION_META[dossier.faction].name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDossier(null)}
                    aria-label="Close mission dossier"
                    className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 border border-starlight/25 px-3.5 text-xs uppercase tracking-[0.16em] text-starlight transition hover:border-stellar hover:text-stellar"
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
                    <h3 className="font-cinema text-2xl font-semibold tracking-[-0.02em] text-white sm:text-3xl">
                      {dossier.name}
                    </h3>
                    <p className="font-body mt-2 text-[16px] font-medium leading-snug text-stellarlight md:text-[17px]">
                      {dossier.hook}
                    </p>
                    <p className="font-body mt-2.5 text-[15px] leading-relaxed text-starlight/90 md:text-[16px]">
                      {dossier.summary}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-l-2 border-stellar pl-4">
                  <span className="font-mono-hud block text-xs uppercase tracking-[0.18em] text-starlight/65">
                    Signature Moment
                  </span>
                  <p className="font-body mt-1 text-[15px] italic text-starlight/95 md:text-[16px]">
                    {dossier.signatureMoment}
                  </p>
                </div>

                <dl className="mt-6 grid grid-cols-1 gap-4 border-y border-starlight/15 py-5 sm:grid-cols-3">
                  <div className="flex items-start gap-2.5">
                    <Layers className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.16em] text-starlight/65">
                        Format
                      </dt>
                      <dd className="font-body mt-0.5 text-[15px] text-white">{dossier.format}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.16em] text-starlight/65">
                        Team Size
                      </dt>
                      <dd className="font-body mt-0.5 text-[15px] text-white">{dossier.teamSize}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                    <div>
                      <dt className="font-mono-hud text-xs uppercase tracking-[0.16em] text-starlight/65">
                        Entry Fee
                      </dt>
                      <dd className="font-tabular mt-0.5 text-[15px] text-stellarlight">
                        {liveSettings[(dossier as unknown as OfficialEvent).slug]?.entry_fee || dossier.fee}
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => jumpToScheduleRow(dossier.id)}
                    className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.16em]"
                  >
                    <Calendar className="h-4 w-4 text-stellar" />
                    <span>See schedule &amp; venue</span>
                  </button>

                  {(liveSettings[(dossier as unknown as OfficialEvent).slug]?.rulebook_url || dossier.rulebookUrl) ? (
                    <a
                      href={liveSettings[(dossier as unknown as OfficialEvent).slug]?.rulebook_url || dossier.rulebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => spaceAudio.onUi("tick")}
                      className="cinema-link font-mono-hud min-h-[44px] text-xs uppercase tracking-[0.16em]"
                    >
                      <FileText className="h-4 w-4 text-stellar" />
                      <span>Download rulebook</span>
                    </a>
                  ) : (
                    <span className="font-mono-hud text-xs uppercase tracking-[0.16em] text-starlight/50">
                      Dedicated arena portal coming soon
                    </span>
                  )}
                </div>
              </div>

              <div
                className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-starlight/15 bg-[#050505] px-5 py-3.5 sm:px-8 sm:py-4"
                style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom, 1rem))" }}
              >
                {hasLivePortal((dossier as unknown as OfficialEvent).slug) ? (
                  <button
                    type="button"
                    onClick={() => {
                      spaceAudio.onUi("tick")
                      const dest = (dossier as unknown as OfficialEvent).portalPath
                      setDossier(null)
                      navigateTo(dest)
                    }}
                    className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#050505] transition hover:bg-stellarlight"
                  >
                    <span>Enter Arena Portal</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                ) : isExternalUrl(dossier.formUrl) ? (
                  <a
                    href={dossier.formUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => spaceAudio.onUi("tick")}
                    className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#050505] transition hover:bg-stellarlight"
                  >
                    <span>Register Now</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : (
                  <span className="font-mono-hud inline-flex min-h-[44px] items-center border border-stellar/45 px-4 text-[11px] uppercase tracking-[0.16em] text-stellar">
                    Portal &amp; Registration Opening Soon
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.onUi("tick")
                    const id = dossier.id
                    setDossier(null)
                    openPassModal(id)
                  }}
                  className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 text-xs uppercase tracking-[0.16em] text-starlight/85 transition hover:text-stellarlight"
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

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowUpRight,
  Compass,
  Flame,
  Instagram,
  Mail,
  Rocket,
  Ticket,
  VolumeX,
  X,
  Zap,
} from "lucide-react"
import { COMMITTEE, EVENTS, FACTION_META, FESTIVAL } from "@/content/algorhythm"
import { STORY_SECTORS, type StorySector } from "@/lib/frames"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"
import CountdownTimer from "@/components/ui/CountdownTimer"
import ScrambleText from "@/components/ui/ScrambleText"

const HIDE_PILL_SECTION_IDS = ["factions", "events", "faq", "committee", "contact"] as const

export default function SiteNav() {
  const {
    faction,
    liteMode,
    setLiteMode,
    torchOn,
    setTorchOn,
    passModalOpen,
    registerSheetOpen,
    freeFlightOpen,
    openPassModal,
    openRegisterSheet,
    setFreeFlightOpen,
  } = useSiteExperience()

  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [pastIntroScroll, setPastIntroScroll] = useState(false)
  const scrolledRef = useRef(false)
  const pastIntroScrollRef = useRef(false)
  const [inHiddenSection, setInHiddenSection] = useState(false)
  const [sheetLocked, setSheetLocked] = useState(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const [audioOn, setAudioOn] = useState(false)
  const [audioBlocked, setAudioBlocked] = useState(false)
  const [hoveredSector, setHoveredSector] = useState<StorySector>(STORY_SECTORS[0])
  const eqRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null])

  useEffect(() => {
    return spaceAudio.subscribeStatus(({ playing, blocked }) => {
      setAudioOn(playing)
      setAudioBlocked(blocked)
    })
  }, [])

  useEffect(() => {
    if (!audioOn) return
    if (liteMode) {
      const staticVals = [0.45, 0.75, 0.55, 0.4]
      for (let i = 0; i < 4; i++) {
        const el = eqRefs.current[i]
        if (el) el.style.transform = `scaleY(${staticVals[i]})`
      }
      return
    }

    // EQ bars only update every 33ms, so a timer chain avoids a second 60fps rAF
    // loop on top of the audio beat analyser.
    let timerId: number | null = null
    const tick = () => {
      timerId = null
      if (document.hidden) return
      const bands = spaceAudio.getEqBands()
      for (let i = 0; i < 4; i++) {
        const el = eqRefs.current[i]
        if (el) el.style.transform = `scaleY(${bands[i].toFixed(3)})`
      }
      timerId = window.setTimeout(tick, 33)
    }
    const onVisibility = () => {
      if (document.hidden) {
        if (timerId !== null) {
          window.clearTimeout(timerId)
          timerId = null
        }
      } else if (timerId === null) {
        tick()
      }
    }
    timerId = window.setTimeout(tick, 33)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      if (timerId !== null) window.clearTimeout(timerId)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [audioOn, liteMode])

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      const nextScrolled = y > 48
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled
        setScrolled(nextScrolled)
      }
      const nextPastIntro = y > 140
      if (nextPastIntro !== pastIntroScrollRef.current) {
        pastIntroScrollRef.current = nextPastIntro
        setPastIntroScroll(nextPastIntro)
      }
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Hide sticky mobile REGISTER pill in Factions, Poster Arc, FAQ, Credits & Final CTA
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return
    const activeHidden = new Set<string>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id
          if (entry.isIntersecting) activeHidden.add(id)
          else activeHidden.delete(id)
        }
        setInHiddenSection(activeHidden.size > 0)
      },
      { threshold: 0.06, rootMargin: "0px 0px -8% 0px" },
    )

    const observed: Element[] = []
    for (const id of HIDE_PILL_SECTION_IDS) {
      const el = document.getElementById(id)
      if (el) {
        io.observe(el)
        observed.push(el)
      }
    }

    return () => {
      for (const el of observed) io.unobserve(el)
      io.disconnect()
    }
  }, [])

  useEffect(() => {
    const checkLock = () => {
      setSheetLocked(
        document.body.style.overflow === "hidden" ||
          document.documentElement.style.overflow === "hidden",
      )
    }
    checkLock()
    const obs = new MutationObserver(checkLock)
    // Only body style toggles scroll locks; observing <html> would re-fire on every
    // --mx/--my/--beat CSS variable write from the cinematic layers.
    obs.observe(document.body, { attributes: true, attributeFilter: ["style"] })
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const onVv = () => {
      setKeyboardOpen(vv.height < window.innerHeight * 0.76)
    }
    vv.addEventListener("resize", onVv, { passive: true })
    return () => vv.removeEventListener("resize", onVv)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) return
      if (e.key === "Escape" && menuOpen) setMenuOpen(false)
      if ((e.key === "m" || e.key === "M") && !e.metaKey && !e.ctrlKey) {
        setMenuOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [menuOpen])

  const jumpToHref = (href: string) => {
    spaceAudio.onUi("tick")
    setMenuOpen(false)
    window.setTimeout(() => {
      const target = document.querySelector(href)
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" })
      } else if (href === "#top") {
        window.scrollTo({ top: 0, behavior: "smooth" })
      }
    }, 180)
  }

  const lightActive = torchOn && !liteMode
  const showStickyMobileCta =
    pastIntroScroll &&
    !inHiddenSection &&
    !menuOpen &&
    !passModalOpen &&
    !registerSheetOpen &&
    !freeFlightOpen &&
    !sheetLocked &&
    !keyboardOpen

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolled
            ? "border-b border-starlight/[0.16] bg-[#050505]/96"
            : "bg-gradient-to-b from-[#050505]/85 via-[#050505]/35 to-transparent"
        }`}
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-2 px-5 sm:gap-4 sm:px-10">
          <a
            href="#top"
            className="group flex min-h-[44px] items-center gap-2.5 text-starlight transition hover:text-stellarlight sm:gap-3"
          >
            <span className="font-wordmark text-lg font-extrabold leading-none text-stellar">Λ</span>
            <span className="font-wordmark text-xs font-extrabold uppercase tracking-[0.22em] sm:tracking-[0.26em]">
              ALGORHYTHM
            </span>
          </a>

          <div className="hidden lg:block">
            <CountdownTimer compact />
          </div>

          <div className="flex items-center gap-2 sm:gap-5 md:gap-6">
            <button
              type="button"
              onClick={() => {
                spaceAudio.onUi("tick")
                openRegisterSheet()
              }}
              className="font-mono-hud hidden min-h-[44px] items-center gap-1.5 border-b border-stellar/60 px-1 text-xs uppercase tracking-[0.2em] text-stellar transition hover:border-stellarlight hover:text-stellarlight md:inline-flex"
            >
              <span>Register</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (liteMode) return
                spaceAudio.onUi("tick")
                setTorchOn(!torchOn)
              }}
              disabled={liteMode}
              aria-pressed={lightActive}
              aria-label={lightActive ? "Turn off torch light" : "Turn on torch light"}
              className={`font-mono-hud hidden min-h-[44px] items-center gap-1.5 text-xs uppercase tracking-[0.2em] transition md:inline-flex ${
                lightActive
                  ? "text-stellar hover:text-stellarlight"
                  : "text-starlight/70 hover:text-starlight"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Light {lightActive ? "On" : "Off"}</span>
            </button>

            <button
              type="button"
              onClick={() => void spaceAudio.toggle()}
              aria-label={
                audioBlocked
                  ? "Sound off - tap to enable"
                  : audioOn
                    ? "Mute audio"
                    : "Unmute audio"
              }
              aria-pressed={audioOn}
              className={`font-mono-hud flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 text-[11px] uppercase tracking-[0.16em] transition md:text-xs ${
                audioBlocked
                  ? "border border-stellar/60 px-2.5 text-stellar"
                  : "text-starlight/90 hover:text-starlight"
              }`}
            >
              {audioBlocked ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-[11px]">Sound off · tap</span>
                </>
              ) : audioOn ? (
                <>
                  <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        ref={(el) => {
                          eqRefs.current[i] = el
                        }}
                        className="h-full w-[2px] origin-bottom bg-stellar"
                        style={{ transform: "scaleY(0.25)" }}
                      />
                    ))}
                  </span>
                  <span className="hidden md:inline">Sound</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" />
                  <span className="hidden md:inline">Muted</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                spaceAudio.onUi("tick")
                setMenuOpen((v) => !v)
              }}
              aria-expanded={menuOpen}
              className="font-mono-hud flex min-h-[44px] items-center gap-2 border-b border-starlight/40 px-1 text-[11px] uppercase tracking-[0.2em] text-starlight transition hover:border-stellar hover:text-stellarlight md:text-xs md:tracking-[0.22em]"
            >
              <Compass className="h-4 w-4 text-stellar" />
              <span>{menuOpen ? "Close" : "Bridge"}</span>
            </button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-full hidden h-7 bg-gradient-to-b from-[#050505]/70 to-transparent transition-opacity duration-300 md:block ${
            scrolled ? "opacity-100" : "opacity-0"
          }`}
        />
      </header>

      {/* Sticky Mobile REGISTER Pill — strictly cinematic sections + Manifest; unmounts cleanly when hidden */}
      <AnimatePresence>
        {showStickyMobileCta && (
          <motion.div
            key="mobile-register-pill"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-5 md:hidden"
            style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom, 0.85rem))" }}
          >
            <button
              type="button"
              onClick={() => {
                spaceAudio.onUi("tick")
                openRegisterSheet()
              }}
              className="font-mono-hud pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full border border-stellar/70 bg-[#050505]/95 px-6 text-[11px] font-medium uppercase tracking-[0.22em] text-starlight shadow-[0_8px_28px_rgba(0,0,0,0.85)]"
            >
              <span>Register</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-stellar" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Screen Spaceship Bridge Console */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Spaceship Bridge Navigation Console"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden bg-[#050505]/98"
          >
            <div
              className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-starlight/[0.16] bg-[#050505] px-5 py-3.5 sm:px-12 sm:py-5"
              style={{ paddingTop: "max(0.85rem, env(safe-area-inset-top, 0.85rem))" }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-wordmark text-lg font-extrabold text-stellar">Λ</span>
                <div className="min-w-0">
                  <p className="font-mono-hud truncate text-xs uppercase tracking-[0.2em] text-stellar sm:tracking-[0.24em]">
                    <ScrambleText text="BRIDGE SYSTEMS ONLINE" />
                  </p>
                  <p className="font-cinema hidden text-sm font-normal text-starlight/80 sm:block">
                    {FESTIVAL.organisation} · Allegiance: {FACTION_META[faction].name}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    spaceAudio.onUi("tick")
                    setMenuOpen(false)
                    openRegisterSheet()
                  }}
                  className="font-mono-hud inline-flex min-h-[44px] items-center gap-1.5 border border-stellar px-3.5 text-xs uppercase tracking-[0.18em] text-stellar transition hover:bg-stellar hover:text-[#050505]"
                >
                  <span>Register</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close Bridge Navigation"
                  className="font-mono-hud inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 border border-starlight/25 px-3 text-xs uppercase tracking-[0.2em] text-starlight transition hover:border-stellar hover:text-stellarlight"
                >
                  <X className="h-4 w-4" />
                  <span className="hidden sm:inline">Close</span>
                </button>
              </div>
            </div>

            <div
              className="flex-1 overflow-y-auto px-5 py-6 sm:px-12 sm:py-8"
              style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom, 2rem))" }}
            >
              <div className="mx-auto grid w-full max-w-[1380px] grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
                <div className="lg:col-span-7">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/75">
                      Flight Trajectory
                    </span>
                    <CountdownTimer compact />
                  </div>

                  <div className="relative aspect-[16/10] w-full overflow-hidden border border-starlight/[0.16] bg-[#070709] sm:aspect-[16/9]">
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                      <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(243,239,230,0.08)" strokeWidth="0.2" />
                      <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(243,239,230,0.08)" strokeWidth="0.2" />
                      <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(243,239,230,0.08)" strokeWidth="0.2" strokeDasharray="1 1.5" />
                      <polyline
                        fill="none"
                        stroke="rgba(var(--accent-rgb), 0.42)"
                        strokeWidth="0.4"
                        points={STORY_SECTORS.map((s) => `${s.mapX},${s.mapY}`).join(" ")}
                      />
                    </svg>

                    {STORY_SECTORS.map((sector) => {
                      const isFocused = hoveredSector.id === sector.id
                      return (
                        <button
                          key={sector.id}
                          type="button"
                          onMouseEnter={() => {
                            setHoveredSector(sector)
                            spaceAudio.onUi("tick")
                          }}
                          onFocus={() => setHoveredSector(sector)}
                          onClick={() => jumpToHref(sector.href)}
                          style={{ left: `${sector.mapX}%`, top: `${sector.mapY}%` }}
                          aria-label={`Sector ${sector.roman}: ${sector.name}`}
                          className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center focus:outline-none"
                        >
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-300 ${
                              isFocused
                                ? "scale-125 border-stellar bg-stellar/15 shadow-[0_0_24px_rgba(var(--accent-rgb),0.55)]"
                                : "border-starlight/35 bg-[#050505] opacity-65 hover:opacity-100"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                isFocused ? "bg-stellarlight" : "bg-starlight/75"
                              }`}
                            />
                          </span>
                          <span
                            className={`font-mono-hud pointer-events-none absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap text-xs uppercase tracking-[0.14em] ${
                              isFocused ? "text-starlight opacity-100" : "text-starlight/70 opacity-85"
                            }`}
                          >
                            <span className="sm:hidden">{sector.roman}</span>
                            <span className="hidden sm:inline">
                              {sector.roman} · {sector.name}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="torch-ui mt-5 grid grid-cols-1 gap-x-6 gap-y-1 border-t border-starlight/[0.16] pt-3 sm:grid-cols-3">
                    {STORY_SECTORS.map((sector) => {
                      const isFocused = hoveredSector.id === sector.id
                      return (
                        <button
                          key={sector.id}
                          type="button"
                          onMouseEnter={() => setHoveredSector(sector)}
                          onClick={() => jumpToHref(sector.href)}
                          className={`flex min-h-[44px] items-center justify-between border-b border-starlight/[0.12] py-2 text-left transition ${
                            isFocused ? "text-starlight" : "text-starlight/80 hover:text-starlight"
                          }`}
                        >
                          <span className="font-mono-hud text-xs uppercase tracking-[0.14em]">
                            {sector.roman} · {sector.name}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-stellar sm:hidden" />
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="flex flex-col justify-between border-t border-starlight/[0.16] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                  <div>
                    <span className="font-mono-hud text-xs uppercase tracking-[0.22em] text-stellar">
                      {hoveredSector.roman} · <ScrambleText text={hoveredSector.coords} />
                    </span>
                    <h2 className="font-cinema mt-2.5 text-2xl font-extralight tracking-[-0.02em] text-starlight sm:text-4xl">
                      {hoveredSector.name}
                    </h2>
                    <p className="font-cinema mt-3 text-[16px] font-normal leading-relaxed text-starlight/85 md:text-[17px]">
                      {hoveredSector.summary}
                    </p>

                    <button
                      type="button"
                      onClick={() => jumpToHref(hoveredSector.href)}
                      className="cinema-link font-mono-hud mt-6 min-h-[44px] text-xs uppercase tracking-[0.22em]"
                    >
                      <span>Engage Course</span>
                      <ArrowUpRight className="h-4 w-4 text-stellar" />
                    </button>
                  </div>

                  <div className="mt-8 space-y-2 border-t border-starlight/[0.16] pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.onUi("tick")
                        setMenuOpen(false)
                        openPassModal()
                      }}
                      className="flex min-h-[44px] w-full items-center justify-between border-b border-starlight/[0.12] py-2 text-left text-starlight/90 transition hover:text-stellarlight"
                    >
                      <span className="font-mono-hud inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.18em]">
                        <Ticket className="h-4 w-4 text-stellar" />
                        Crew Boarding Pass
                      </span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        spaceAudio.onUi("tick")
                        setMenuOpen(false)
                        setFreeFlightOpen(true)
                      }}
                      className="hidden min-h-[44px] w-full items-center justify-between border-b border-starlight/[0.12] py-2 text-left text-starlight/90 transition hover:text-stellarlight md:flex"
                    >
                      <span className="font-mono-hud inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.18em]">
                        <Rocket className="h-4 w-4 text-stellar" />
                        Free-Look Mode (Press F)
                      </span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={liteMode}
                      onClick={() => setTorchOn(!torchOn)}
                      className="hidden min-h-[44px] w-full items-center justify-between border-b border-starlight/[0.12] py-2 text-left text-starlight/85 transition hover:text-starlight disabled:opacity-45 md:flex"
                    >
                      <span className="font-mono-hud inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.18em]">
                        <Flame className="h-4 w-4 text-stellar" />
                        Torch Light
                      </span>
                      <span className="font-mono-hud text-xs uppercase tracking-[0.18em] text-stellar">
                        {lightActive ? "ON" : "OFF"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setLiteMode(!liteMode)}
                      className="flex min-h-[44px] w-full items-center justify-between py-2 text-left text-starlight/85 transition hover:text-starlight"
                    >
                      <span className="font-mono-hud inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.18em]">
                        <Zap className="h-4 w-4 text-starlight/70" />
                        Lite Performance Mode
                      </span>
                      <span className="font-mono-hud text-xs uppercase tracking-[0.18em] text-stellar">
                        {liteMode ? "ON" : "OFF"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="mx-auto mt-8 flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-4 border-t border-starlight/[0.16] pt-5 text-xs text-starlight/75">
                <span className="font-mono-hud uppercase tracking-[0.18em]">
                  {FESTIVAL.edition} · {EVENTS.length} Missions · {FESTIVAL.city}
                </span>
                <div className="flex flex-wrap items-center gap-5">
                  <a
                    href={`mailto:${COMMITTEE[0].email}`}
                    className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 uppercase tracking-[0.16em] transition hover:text-starlight"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Secretary
                  </a>
                  <a
                    href={FESTIVAL.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-hud inline-flex min-h-[44px] items-center gap-2 uppercase tracking-[0.16em] transition hover:text-starlight"
                  >
                    <Instagram className="h-3.5 w-3.5" />
                    {FESTIVAL.social.instagramHandle}
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

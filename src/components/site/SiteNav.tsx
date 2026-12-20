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

export default function SiteNav() {
  const {
    faction,
    liteMode,
    setLiteMode,
    torchOn,
    setTorchOn,
    openPassModal,
    setFreeFlightOpen,
  } = useSiteExperience()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [audioOn, setAudioOn] = useState(false)
  const [hoveredSector, setHoveredSector] = useState<StorySector>(STORY_SECTORS[0])
  const eqRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null])

  useEffect(() => spaceAudio.subscribe(setAudioOn), [])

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

    let rafId = 0
    let lastMs = 0
    const tick = (now: number) => {
      if (!document.hidden && now - lastMs >= 33) {
        lastMs = now
        const bands = spaceAudio.getEqBands()
        for (let i = 0; i < 4; i++) {
          const el = eqRefs.current[i]
          if (el) el.style.transform = `scaleY(${bands[i].toFixed(3)})`
        }
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [audioOn, liteMode])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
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

  const jumpToSector = (sector: StorySector) => {
    spaceAudio.onUi("tick")
    setMenuOpen(false)
    window.setTimeout(() => {
      const target = document.querySelector(sector.href)
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" })
      } else if (sector.href === "#top") {
        window.scrollTo({ top: 0, behavior: "smooth" })
      }
    }, 180)
  }

  const lightActive = torchOn && !liteMode

  return (
    <>
      {/* Top Bar + Soft Top-Edge Fade Curtain so scrolling copy NEVER collides with Nav */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolled
            ? "border-b border-starlight/16 bg-[#050505]/96"
            : "bg-gradient-to-b from-[#050505]/85 via-[#050505]/35 to-transparent"
        }`}
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-10">
          <a
            href="#top"
            className="group flex items-center gap-3 text-starlight transition hover:text-stellarlight"
          >
            <span className="font-wordmark text-lg font-extrabold leading-none text-stellar">Λ</span>
            <span className="font-wordmark text-xs font-extrabold uppercase tracking-[0.26em]">
              ALGORHYTHM
            </span>
          </a>

          <div className="hidden lg:block">
            <CountdownTimer compact />
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <a
              href="#events"
              onClick={() => spaceAudio.onUi("tick")}
              className="font-mono-hud hidden text-[11px] uppercase tracking-[0.2em] text-stellar transition hover:text-stellarlight sm:inline"
            >
              Register
            </a>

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
              className={`font-mono-hud hidden min-h-10 items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] transition md:inline-flex ${
                lightActive
                  ? "text-stellar hover:text-stellarlight"
                  : "text-starlight/65 hover:text-starlight"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Light {lightActive ? "On" : "Off"}</span>
            </button>

            <button
              type="button"
              onClick={() => void spaceAudio.toggle()}
              aria-label={audioOn ? "Mute audio" : "Unmute audio"}
              aria-pressed={audioOn}
              className="font-mono-hud flex min-h-10 items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-starlight/85 transition hover:text-starlight"
            >
              {audioOn ? (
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
                  <span className="hidden sm:inline">Sound</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4" />
                  <span className="hidden sm:inline">Muted</span>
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
              className="font-mono-hud flex min-h-10 items-center gap-2 border-b border-starlight/40 pb-0.5 text-[11px] uppercase tracking-[0.22em] text-starlight transition hover:border-stellar hover:text-stellarlight"
            >
              <Compass className="h-4 w-4 text-stellar" />
              <span>{menuOpen ? "Close" : "Bridge"}</span>
            </button>
          </div>
        </div>

        {/* Soft 28px fade apron below scrolled header so scrolling text melts cleanly beneath it */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-full h-7 bg-gradient-to-b from-[#050505]/70 to-transparent transition-opacity duration-300 ${
            scrolled ? "opacity-100" : "opacity-0"
          }`}
        />
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Spaceship Bridge Navigation Console"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#050505]/98 px-6 py-7 sm:px-12 sm:py-10"
          >
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05 }}
              className="mx-auto flex w-full max-w-[1380px] items-center justify-between border-b border-starlight/16 pb-5"
            >
              <div className="flex items-center gap-4">
                <span className="font-wordmark text-lg font-extrabold text-stellar">Λ</span>
                <div>
                  <p className="font-mono-hud text-[11px] uppercase tracking-[0.24em] text-stellar">
                    <ScrambleText text="BRIDGE SYSTEMS ONLINE · NAVIGATION CONSOLE" />
                  </p>
                  <p className="font-cinema mt-1 text-sm font-normal text-starlight/75">
                    {FESTIVAL.organisation} · Allegiance: {FACTION_META[faction].name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="font-mono-hud inline-flex min-h-10 items-center gap-2 border border-starlight/25 px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-starlight transition hover:border-stellar hover:text-stellarlight"
              >
                <X className="h-4 w-4" />
                Close (ESC)
              </button>
            </motion.div>

            <div className="mx-auto my-auto grid w-full max-w-[1380px] grid-cols-1 gap-10 py-8 lg:grid-cols-12 lg:items-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.08 }}
                className="lg:col-span-7"
              >
                <div className="mb-3 flex items-center justify-between gap-4">
                  <span className="font-mono-hud text-[11px] uppercase tracking-[0.22em] text-starlight/65">
                    Flight Trajectory · Select Coordinates
                  </span>
                  <CountdownTimer compact />
                </div>

                <div className="relative aspect-[16/9] w-full overflow-hidden border border-starlight/16 bg-[#070709]">
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                    <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(243,239,230,0.08)" strokeWidth="0.2" />
                    <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(243,239,230,0.08)" strokeWidth="0.2" />
                    <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(243,239,230,0.08)" strokeWidth="0.2" strokeDasharray="1 1.5" />
                    <polyline
                      fill="none"
                      stroke="rgba(var(--accent-rgb), 0.4)"
                      strokeWidth="0.35"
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
                        onClick={() => jumpToSector(sector)}
                        style={{ left: `${sector.mapX}%`, top: `${sector.mapY}%` }}
                        className="group absolute -translate-x-1/2 -translate-y-1/2 p-3 text-left focus:outline-none"
                      >
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-300 ${
                            isFocused
                              ? "scale-125 border-stellar bg-stellar/15 shadow-[0_0_24px_rgba(var(--accent-rgb),0.55)]"
                              : "border-starlight/30 bg-[#050505] opacity-45 hover:opacity-100"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isFocused ? "bg-stellarlight" : "bg-starlight/65"
                            }`}
                          />
                        </span>
                        <span
                          className={`font-mono-hud pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap text-[11px] uppercase tracking-[0.16em] transition-opacity duration-300 ${
                            isFocused ? "text-starlight opacity-100" : "text-starlight/55 opacity-60"
                          }`}
                        >
                          {sector.roman} · {sector.name}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="torch-ui mt-5 grid grid-cols-2 gap-x-6 gap-y-1 border-t border-starlight/16 pt-4 sm:grid-cols-3">
                  {STORY_SECTORS.map((sector) => {
                    const isFocused = hoveredSector.id === sector.id
                    return (
                      <button
                        key={sector.id}
                        type="button"
                        onMouseEnter={() => setHoveredSector(sector)}
                        onClick={() => jumpToSector(sector)}
                        className={`flex min-h-11 items-center justify-between border-b border-starlight/12 py-2 text-left transition ${
                          isFocused ? "text-starlight" : "text-starlight/75 hover:text-starlight"
                        }`}
                      >
                        <span className="font-mono-hud text-[11px] uppercase tracking-[0.14em]">
                          {sector.roman} · {sector.name}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.14 }}
                className="flex flex-col justify-between border-t border-starlight/16 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0"
              >
                <div>
                  <span className="font-mono-hud text-[11px] uppercase tracking-[0.24em] text-stellar">
                    {hoveredSector.roman} · <ScrambleText text={hoveredSector.coords} />
                  </span>
                  <h2 className="font-cinema mt-3 text-3xl font-extralight tracking-[-0.02em] text-starlight sm:text-4xl">
                    {hoveredSector.name}
                  </h2>
                  <p className="font-cinema mt-4 text-[15px] font-normal leading-relaxed text-starlight/80">
                    {hoveredSector.summary}
                  </p>

                  <button
                    type="button"
                    onClick={() => jumpToSector(hoveredSector)}
                    className="cinema-link font-mono-hud mt-7 text-xs uppercase tracking-[0.22em]"
                  >
                    <span>Engage Course</span>
                    <ArrowUpRight className="h-4 w-4 text-stellar" />
                  </button>
                </div>

                <div className="mt-10 space-y-2 border-t border-starlight/16 pt-6">
                  <button
                    type="button"
                    onClick={() => {
                      spaceAudio.onUi("tick")
                      setMenuOpen(false)
                      openPassModal()
                    }}
                    className="flex min-h-11 w-full items-center justify-between border-b border-starlight/12 py-2 text-left text-starlight/85 transition hover:text-stellarlight"
                  >
                    <span className="font-mono-hud inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em]">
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
                    className="flex min-h-11 w-full items-center justify-between border-b border-starlight/12 py-2 text-left text-starlight/85 transition hover:text-stellarlight"
                  >
                    <span className="font-mono-hud inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em]">
                      <Rocket className="h-4 w-4 text-stellar" />
                      Free-Look Mode (Press F)
                    </span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={liteMode}
                    onClick={() => setTorchOn(!torchOn)}
                    className="flex min-h-11 w-full items-center justify-between border-b border-starlight/12 py-2 text-left text-starlight/80 transition hover:text-starlight disabled:opacity-45"
                  >
                    <span className="font-mono-hud inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em]">
                      <Flame className="h-4 w-4 text-stellar" />
                      Torch Light
                    </span>
                    <span className="font-mono-hud text-[11px] uppercase tracking-[0.18em] text-stellar">
                      {lightActive ? "ON" : "OFF"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLiteMode(!liteMode)}
                    className="flex min-h-11 w-full items-center justify-between py-2 text-left text-starlight/80 transition hover:text-starlight"
                  >
                    <span className="font-mono-hud inline-flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em]">
                      <Zap className="h-4 w-4 text-starlight/65" />
                      Lite Performance Mode
                    </span>
                    <span className="font-mono-hud text-[11px] uppercase tracking-[0.18em] text-stellar">
                      {liteMode ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>
              </motion.div>
            </div>

            <div className="mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-4 border-t border-starlight/16 pt-5 text-[11px] text-starlight/65">
              <span className="font-mono-hud uppercase tracking-[0.18em]">
                {FESTIVAL.edition} · {EVENTS.length} Missions · {FESTIVAL.city}
              </span>
              <div className="flex items-center gap-6">
                <a
                  href={`mailto:${COMMITTEE[0].email}`}
                  className="font-mono-hud inline-flex items-center gap-2 uppercase tracking-[0.16em] transition hover:text-starlight"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Secretary
                </a>
                <a
                  href={FESTIVAL.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-hud inline-flex items-center gap-2 uppercase tracking-[0.16em] transition hover:text-starlight"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  {FESTIVAL.social.instagramHandle}
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence } from "framer-motion"
import { ArrowLeft, ArrowUpRight, VolumeX } from "lucide-react"
import type { SharedArenaContent } from "@/content/events/arenaTypes"
import { OFFICIAL_EVENTS } from "@/content/events2027"
import { hasLivePortal } from "@/config/portals"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import { navigateTo } from "@/lib/router"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"
import { useEventSetting } from "@/lib/useEventSettings"
import { filterValidContacts, isDisplayableStat } from "@/lib/placeholderGuard"
import ArenaChaptersRenderer from "@/components/portal/arena/ArenaChaptersRenderer"
import { PortalAudioController } from "@/components/portal/PortalAudio"
import { PORTAL_TEXT_V3, getPortalEntrance } from "@/components/portal/arena/portalFlags"
import {
  formatPortalInr,
  usePortalCountUp,
} from "@/components/portal/arena/usePortalCountUp"
import SharedArenaBackdrop, { type ArenaIntroPhase } from "@/components/portal/arena/SharedArenaBackdrop"
import SharedArenaEntryHook from "@/components/portal/arena/SharedArenaEntryHook"
import "@/components/portal/arena/shared-arena.css"

const TeamRegistrationModal = lazy(() => import("@/components/site/TeamRegistrationModal"))

const PLACEHOLDER_RX = /^(tba|tbd|n\/a|na|none|null|-+|coming\s*soon|to\s*be\s*(announced|updated|decided))$/i

function pickReal(liveVal: string | null | undefined, fallback: string): string {
  const cleaned = (liveVal ?? "").trim()
  if (!cleaned || PLACEHOLDER_RX.test(cleaned) || !isDisplayableStat(cleaned)) {
    return fallback
  }
  return cleaned
}

export default function SharedArenaPortalPage({
  arena,
  autoEnter = false,
}: {
  arena: SharedArenaContent
  autoEnter?: boolean
}) {
  const { liteMode } = useSiteExperience()
  const [ignited, setIgnited] = useState(false)
  const [introPhase, setIntroPhase] = useState<ArenaIntroPhase>("idle")
  const [skipIntroSignal, setSkipIntroSignal] = useState(0)
  const [stageVisible, setStageVisible] = useState(false)
  const [framesReady, setFramesReady] = useState(false)
  const [activeBeat, setActiveBeat] = useState(arena.chapters[0].id)
  const [scrollDirection, setScrollDirection] = useState<1 | -1>(1)
  const [audioOn, setAudioOn] = useState(false)
  const [debugOpen, setDebugOpen] = useState(false)
  const [registerModalOpen, setRegisterModalOpen] = useState(false)
  const liveSetting = useEventSetting(arena.slug)

  const progressBarRef = useRef<HTMLDivElement>(null)
  const bottomBarRef = useRef<HTMLDivElement>(null)
  const introBarRef = useRef<HTMLDivElement>(null)
  const debugFrameRef = useRef<HTMLSpanElement>(null)
  const debugPeakRef = useRef<HTMLSpanElement>(null)
  const eqRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null])

  // Reset active chapter if user navigates directly between two shared arenas
  useEffect(() => {
    setActiveBeat(arena.chapters[0].id)
    setIgnited(false)
    setStageVisible(false)
    setIntroPhase("idle")
    setFramesReady(false)
    window.scrollTo(0, 0)
  }, [arena.slug, arena.chapters])

  const audioCtrl = useMemo(
    () =>
      new PortalAudioController(arena.bgmUrl, {
        useLimiter: true,
        enableChapterSfx: false,
      }),
    [arena.bgmUrl],
  )

  const chapters = arena.chapters
  const totalChaptersStr = String(chapters.length).padStart(2, "0")
  const currentChapterIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === activeBeat),
  )
  const currentChapter = chapters[currentChapterIndex] ?? chapters[0]

  useLayoutEffect(() => {
    document.getElementById("boot-loader")?.remove()
    document.documentElement.style.overflow = ""
    window.scrollTo(0, 0)
  }, [arena.slug])

  useEffect(() => {
    const prevTitle = document.title
    document.title = arena.seo.title
    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const prevDesc = metaDesc?.content
    if (metaDesc) metaDesc.content = arena.seo.description
    return () => {
      document.title = prevTitle
      if (metaDesc && prevDesc !== undefined) metaDesc.content = prevDesc
    }
  }, [arena.seo])

  useEffect(() => {
    let mainWasPlaying = false
    const unsubMain = spaceAudio.subscribeStatus(({ playing }) => {
      mainWasPlaying = playing
    })
    unsubMain()
    if (mainWasPlaying) void spaceAudio.toggle()
    audioCtrl.preload()
    const unsub = audioCtrl.subscribe(setAudioOn)
    return () => {
      unsub()
      audioCtrl.destroy()
    }
  }, [audioCtrl])

  useEffect(() => {
    if (ignited && introPhase === "docked") {
      setStageVisible(true)
    }
  }, [ignited, introPhase])

  const handleIntroProgress = useCallback((p: number) => {
    const clamped = Math.min(1, Math.max(0, p))
    if (introBarRef.current) introBarRef.current.style.transform = `scaleX(${clamped.toFixed(4)})`
    if (clamped >= 0.88) setStageVisible(true)
  }, [])

  useEffect(() => {
    if (!audioOn && !debugOpen) return
    let rafId = 0
    let lastMs = 0
    const tick = (now: number) => {
      if (!document.hidden && now - lastMs >= 48) {
        lastMs = now
        if (audioOn) {
          const bands = audioCtrl.getEqBands(now)
          for (let i = 0; i < 4; i++) {
            const el = eqRefs.current[i]
            if (el) el.style.transform = `scaleY(${bands[i].toFixed(3)})`
          }
        }
        if (debugOpen && debugPeakRef.current) {
          debugPeakRef.current.textContent = `${audioCtrl.getPeakDbfs().toFixed(1)} dBFS`
        }
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [audioOn, debugOpen, audioCtrl])

  const jumpToChapter = useCallback(
    (id: string) => {
      audioCtrl.playUi("tick")
      window.dispatchEvent(new Event("algorhythm:portal-jump"))
      const el = document.getElementById(`arena-${id}`)
      if (!el) return
      const top = el.getBoundingClientRect().top + window.scrollY
      const isFirst = id === chapters[0]?.id
      const targetY = isFirst ? 0 : top + el.offsetHeight * 0.25
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
      window.scrollTo({ top: Math.max(0, targetY), behavior: reduced ? "auto" : "smooth" })
    },
    [audioCtrl, chapters],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      if (inInput) return
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (import.meta.env.DEV && (e.key === "~" || e.key === "`" || e.code === "Backquote")) {
        e.preventDefault()
        setDebugOpen((prev) => !prev)
        return
      }
      if (!ignited || registerModalOpen) return
      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault()
        const nextIdx = Math.min(chapters.length - 1, currentChapterIndex + 1)
        if (nextIdx !== currentChapterIndex) jumpToChapter(chapters[nextIdx].id)
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault()
        const prevIdx = Math.max(0, currentChapterIndex - 1)
        if (prevIdx !== currentChapterIndex) jumpToChapter(chapters[prevIdx].id)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [ignited, registerModalOpen, chapters, currentChapterIndex, jumpToChapter])

  const handleActiveBeatChange = useCallback(
    (nextId: string, dir: 1 | -1) => {
      setScrollDirection(dir)
      setActiveBeat(nextId)
    },
    [audioCtrl],
  )

  const handleEnter = useCallback(
    (withAudio: boolean) => {
      setIgnited(true)
      if (withAudio) void audioCtrl.play(true)
    },
    [audioCtrl],
  )

  const handleProgress = useCallback((p: number) => {
    const val = Math.min(1, Math.max(0, p)).toFixed(4)
    if (progressBarRef.current) progressBarRef.current.style.transform = `scaleY(${val})`
    if (bottomBarRef.current) bottomBarRef.current.style.transform = `scaleX(${val})`
  }, [])

  const handleFrameChange = useCallback((frameNum: number, total: number) => {
    if (debugFrameRef.current) {
      debugFrameRef.current.textContent = `${String(frameNum).padStart(3, "0")} / ${String(total).padStart(3, "0")}`
    }
  }, [])

  const livePrize = pickReal(liveSetting?.prize_pool, arena.prizePool)
  const liveFee = pickReal(liveSetting?.entry_fee, arena.entryFee)
  const liveVenue = pickReal(liveSetting?.venue, arena.venue)
  const liveRulebook = liveSetting?.rulebook_url || arena.rulebookUrl || ""

  const prizeNumeric = useMemo(() => {
    const firstMatch = livePrize.match(/[0-9][0-9,]*/)?.[0]
    const digits = firstMatch ? firstMatch.replace(/,/g, "") : ""
    return digits ? Number(digits) : arena.prizePoolNumeric
  }, [livePrize, arena.prizePoolNumeric])

  const countedPrize = usePortalCountUp(
    prizeNumeric,
    stageVisible && activeBeat === chapters[0].id && prizeNumeric > 0,
    arena.slug,
    850,
    liteMode,
  )

  const heroMetrics = useMemo(() => {
    const list: Array<{ id: string; label: string; finalVal: string; displayVal: string; isMoney: boolean }> = []
    if (prizeNumeric > 0) {
      list.push({
        id: "prize",
        label: "Prize Pool",
        finalVal: formatPortalInr(prizeNumeric),
        displayVal: formatPortalInr(countedPrize),
        isMoney: true,
      })
    } else if (livePrize) {
      list.push({ id: "prize", label: "Prize Pool", finalVal: livePrize, displayVal: livePrize, isMoney: true })
    }
    list.push({ id: "date", label: "Event Date", finalVal: arena.eventDateLabel, displayVal: arena.eventDateLabel, isMoney: false })
    if (liveFee) {
      list.push({ id: "fee", label: "Entry Fee", finalVal: liveFee, displayVal: liveFee, isMoney: true })
    }
    list.push({ id: "team", label: "Squad Size", finalVal: arena.teamSizeLabel, displayVal: arena.teamSizeLabel, isMoney: false })
    return list
  }, [prizeNumeric, countedPrize, livePrize, arena.eventDateLabel, liveFee, arena.teamSizeLabel])

  const candidateContacts = [
    ...(liveSetting?.coordinator_1_name || liveSetting?.coordinator_1_phone
      ? [{ role: "Event Head 1", name: liveSetting.coordinator_1_name || "", phone: liveSetting.coordinator_1_phone || "" }]
      : []),
    ...(liveSetting?.coordinator_2_name || liveSetting?.coordinator_2_phone
      ? [{ role: "Event Head 2", name: liveSetting.coordinator_2_name || "", phone: liveSetting.coordinator_2_phone || "" }]
      : []),
    ...arena.contacts,
  ]
  const validContacts = filterValidContacts(candidateContacts)

  const otherArenas = useMemo(
    () =>
      OFFICIAL_EVENTS.filter((ev) => ev.slug !== arena.slug).map((ev) => ({
        number: String(ev.id).padStart(2, "0"),
        slug: ev.slug,
        name: ev.name,
        path: ev.portalPath,
        available: hasLivePortal(ev.slug),
      })),
    [arena.slug],
  )

  const handleRegisterClick = () => {
    audioCtrl.playUi("tick")
    setRegisterModalOpen(true)
  }

  const stageTransition = getPortalEntrance(liteMode, 0)
  const stageExitTransition = { duration: scaledSec(0.16, liteMode), ease: MOTION_EASE.in }
  const enterY = scrollDirection * 12
  const exitY = scrollDirection * -10

  const rootStyle = {
    "--ar-accent": arena.theme.accentHex,
    "--ar-secondary": arena.theme.secondaryHex,
    "--ar-gold": arena.theme.goldHex,
  } as React.CSSProperties

  return (
    <div style={rootStyle} className={`arena-root relative w-full bg-[#050505] text-starlight ${PORTAL_TEXT_V3 ? "portal-text-v3" : ""}`}>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {stageVisible ? `Chapter ${currentChapter.number} of ${totalChaptersStr}: ${currentChapter.name}` : ""}
      </div>

      <SharedArenaEntryHook
        arena={arena}
        autoEnter={autoEnter}
        framesReady={framesReady}
        onEnter={handleEnter}
      />

      <SharedArenaBackdrop
        arena={arena}
        activeChapterId={activeBeat}
        ignited={ignited}
        skipIntroSignal={skipIntroSignal}
        liteMode={liteMode}
        onActiveBeatChange={handleActiveBeatChange}
        onProgressChange={handleProgress}
        onIntroPhaseChange={setIntroPhase}
        onIntroProgress={handleIntroProgress}
        onFrameChange={handleFrameChange}
        onReady={() => setFramesReady(true)}
      />

      {/* Intro Letterbox HUD */}
      <div
        aria-hidden={!(ignited && introPhase === "entering" && !stageVisible)}
        className={`pointer-events-none fixed inset-0 z-30 transition-opacity duration-300 ${
          ignited && introPhase === "entering" && !stageVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="absolute inset-x-0 top-0 h-[5vh] bg-[#050505] transition-transform duration-300 ease-out"
          style={{ transform: ignited && introPhase === "entering" && !stageVisible ? "translateY(0)" : "translateY(-100%)" }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[5vh] bg-[#050505] transition-transform duration-300 ease-out"
          style={{ transform: ignited && introPhase === "entering" && !stageVisible ? "translateY(0)" : "translateY(100%)" }}
        />
        <div className="absolute inset-x-0 bottom-[7vh] mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-10">
          <div className="flex items-center gap-3">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: arena.theme.accentHex }} />
            <span className="font-mono-hud ar-eyebrow">{arena.code}</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden h-[2px] w-28 overflow-hidden bg-starlight/20 sm:block">
              <div
                ref={introBarRef}
                className="h-full w-full origin-left"
                style={{ backgroundColor: arena.theme.accentHex, transform: "scaleX(0)" }}
              />
            </div>
            {ignited && introPhase === "entering" && !stageVisible && (
              <button
                type="button"
                onClick={() => {
                  audioCtrl.playUi("tick")
                  setSkipIntroSignal((s) => s + 1)
                }}
                className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} pointer-events-auto min-h-[40px] border-b border-starlight/40 px-1 text-starlight/85 hover:text-white`}
              >
                Skip →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fixed Top Navbar */}
      <header
        className="fixed inset-x-0 top-0 z-40 border-b border-starlight/20 bg-[#050505]/90 transition-opacity duration-300"
        style={{
          paddingTop: "env(safe-area-inset-top, 0px)",
          opacity: stageVisible ? 1 : 0,
          pointerEvents: stageVisible ? "auto" : "none",
        }}
      >
        <div className="mx-auto flex h-[54px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-10">
          <button
            type="button"
            onClick={() => {
              audioCtrl.playUi("tick")
              navigateTo("/")
            }}
            className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} group inline-flex min-h-[44px] items-center gap-2 text-starlight/90 transition hover:text-white`}
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" style={{ color: arena.theme.accentHex }} />
            <span>Back to Orbit</span>
          </button>

          <div className="hidden items-center gap-2.5 md:flex">
            <span className="font-wordmark text-sm font-bold" style={{ color: arena.theme.accentHex }}>Λ</span>
            <span className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} text-starlight/90`}>
              {arena.title} {arena.subtitle ? `· ${arena.subtitle}` : ""} · ALGORHYTHM 2027
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            <button
              type="button"
              onClick={() => void audioCtrl.toggle()}
              aria-pressed={audioOn}
              aria-label={audioOn ? "Mute arena sound" : "Enable arena sound"}
              className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 text-starlight/90 transition hover:text-white`}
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
                        className="h-full w-[2px] origin-bottom"
                        style={{ backgroundColor: arena.theme.accentHex, transform: "scaleY(0.35)" }}
                      />
                    ))}
                  </span>
                  <span className="hidden sm:inline" style={{ color: arena.theme.accentHex }}>Sound</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-starlight/70" />
                  <span className="hidden text-starlight/75 sm:inline">Muted</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRegisterClick}
              className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} inline-flex min-h-[44px] items-center gap-1.5 border-b px-1 transition hover:border-white hover:text-white`}
              style={{ borderColor: `${arena.theme.accentHex}cc`, color: arena.theme.accentHex }}
            >
              <span>Register</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Right-Edge Chapter Rail */}
      <nav
        aria-label="Arena chapters"
        className="pointer-events-auto fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-4 transition-opacity duration-300 md:flex"
        style={{
          opacity: stageVisible ? 1 : 0,
          pointerEvents: stageVisible ? "auto" : "none",
        }}
      >
        <div className="flex flex-col items-end gap-1.5">
          {chapters.map((ch) => {
            const isCurrent = ch.id === activeBeat
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(ch.id)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Jump to chapter ${ch.number}: ${ch.name}`}
                className="group relative flex min-h-[44px] items-center gap-2.5 py-0.5"
              >
                <span className="font-mono-hud pointer-events-none translate-x-1 whitespace-nowrap bg-[#050505] px-2.5 py-1 text-[12px] uppercase tracking-[0.14em] text-starlight/95 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
                  {ch.name}
                </span>
                <span
                  className="text-[12px] tracking-[0.14em] transition-colors"
                  style={{ color: isCurrent ? arena.theme.accentHex : "rgba(243,239,230,0.5)" }}
                >
                  {ch.number}
                </span>
                <span
                  className="block h-px transition-all duration-200"
                  style={{
                    width: isCurrent ? "20px" : "8px",
                    backgroundColor: isCurrent ? arena.theme.accentHex : "rgba(243,239,230,0.3)",
                  }}
                />
              </button>
            )
          })}
        </div>
        <div className="mr-[1px] h-14 w-px overflow-hidden bg-starlight/20">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-top"
            style={{ backgroundColor: arena.theme.accentHex, transform: "scaleY(0)" }}
          />
        </div>
      </nav>

      {/* Fixed Viewport Stage — 5 Distinct Chapters */}
      <div
        className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-center overflow-hidden"
        style={{
          opacity: stageVisible ? 1 : 0,
          transition: "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <ArenaChaptersRenderer
            key={activeBeat}
            arena={arena}
            activeBeat={activeBeat}
            enterY={enterY}
            exitY={exitY}
            stageTransition={stageTransition}
            stageExitTransition={stageExitTransition}
            heroMetrics={heroMetrics}
            livePrize={livePrize}
            liveFee={liveFee}
            liveVenue={liveVenue}
            liveRulebook={liveRulebook}
            validContacts={validContacts}
            otherArenas={otherArenas}
            onRegisterClick={handleRegisterClick}
            onJumpToChapter={jumpToChapter}
            onUiTick={() => audioCtrl.playUi("tick")}
            liteMode={liteMode}
          />
        </AnimatePresence>
      </div>

      {/* Fixed Minimal Bottom Bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-starlight/20 bg-[#050505]/90 transition-opacity duration-300"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          opacity: stageVisible ? 1 : 0,
          pointerEvents: stageVisible ? "auto" : "none",
        }}
      >
        <div className="h-[1.5px] w-full overflow-hidden bg-starlight/10">
          <div
            ref={bottomBarRef}
            className="h-full w-full origin-left"
            style={{ backgroundColor: arena.theme.accentHex, transform: "scaleX(0)" }}
          />
        </div>
        <div className="mx-auto flex h-11 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-10">
          <span className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} text-starlight/90`}>
            <span style={{ color: arena.theme.accentHex }}>{currentChapter.number}</span> /{" "}
            {totalChaptersStr} · {currentChapter.name}
          </span>

          {activeBeat === chapters[chapters.length - 1].id ? (
            <button
              type="button"
              onClick={() => {
                audioCtrl.playUi("tick")
                navigateTo("/")
              }}
              className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} inline-flex min-h-[44px] items-center gap-1.5 transition hover:text-white`}
              style={{ color: arena.theme.accentHex }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Orbit</span>
            </button>
          ) : (
            <span className={`font-mono-hud ${PORTAL_TEXT_V3 ? "ar-v3-label" : "ar-meta-label"} hidden text-starlight/60 sm:inline`}>
              Scroll or ↑ / ↓ keys
            </span>
          )}

          <div className="flex items-center" role="navigation" aria-label="Chapter quick jumps">
            {chapters.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(ch.id)}
                aria-label={`Chapter ${ch.number}: ${ch.name}`}
                aria-current={idx === currentChapterIndex ? "step" : undefined}
                className="flex min-h-[44px] items-center px-1.5"
              >
                <span
                  className="block h-1.5 transition-all duration-200"
                  style={{
                    width: idx === currentChapterIndex ? "24px" : "8px",
                    backgroundColor:
                      idx === currentChapterIndex
                        ? arena.theme.accentHex
                        : idx < currentChapterIndex
                          ? "rgba(243,239,230,0.5)"
                          : "rgba(243,239,230,0.2)",
                  }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Developer Debug HUD (~ key, DEV only) */}
      {import.meta.env.DEV && debugOpen && (
        <aside
          aria-label="Arena debug overlay"
          className="fixed left-4 top-[64px] z-50 border bg-[#050505]/95 px-4 py-3 font-mono-hud text-[12px] text-starlight"
          style={{ borderColor: `${arena.theme.accentHex}88` }}
        >
          <div
            className="flex items-center justify-between gap-6 border-b border-starlight/20 pb-1.5"
            style={{ color: arena.theme.accentHex }}
          >
            <span>{arena.slug.toUpperCase()} DEBUG (~)</span>
            <button
              type="button"
              onClick={() => setDebugOpen(false)}
              className="min-h-[32px] px-1 text-starlight/75 hover:text-white"
            >
              CLOSE (~)
            </button>
          </div>
          <dl className="mt-2 space-y-1 text-[12px]">
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">FRAME</dt>
              <dd ref={debugFrameRef} className="text-white">
                001 / {String(arena.frameCount).padStart(3, "0")}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">CHAPTER</dt>
              <dd style={{ color: arena.theme.accentHex }}>
                {currentChapter.number}/{totalChaptersStr} ({currentChapter.id})
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">AUDIO PEAK</dt>
              <dd ref={debugPeakRef} className="text-[#F3EFE6]">-60.0 dBFS</dd>
            </div>
          </dl>
        </aside>
      )}

      {/* Scroll Runways */}
      <main aria-hidden="true" className="pointer-events-none relative z-10">
        {chapters.map((ch) => (
          <div
            key={ch.id}
            id={`arena-${ch.id}`}
            data-arena-beat={ch.id}
            data-arena-start={ch.startFrame}
            data-arena-end={ch.endFrame}
            style={{ height: ch.runway }}
          />
        ))}
      </main>

      {registerModalOpen && (
        <Suspense fallback={null}>
          <TeamRegistrationModal
            open={registerModalOpen}
            initialEventSlug={arena.slug}
            lockEvent
            onClose={() => setRegisterModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}

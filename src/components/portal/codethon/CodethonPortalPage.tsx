import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowDown, ArrowLeft, ArrowUpRight, VolumeX } from "lucide-react"
import { CODETHON_CONTENT } from "@/content/events/codethon"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import { navigateTo } from "@/lib/router"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"
import { useEventSetting } from "@/lib/useEventSettings"
import { filterValidContacts, isDisplayableStat } from "@/lib/placeholderGuard"
import { PortalAudioController } from "@/components/portal/PortalAudio"
import { formatInr, useCountUp } from "@/components/portal/WeighInGauge"
import CodethonBackdrop, { type CodethonIntroPhase } from "@/components/portal/codethon/CodethonBackdrop"
import CodethonEntryHook from "@/components/portal/codethon/CodethonEntryHook"
import { CodethonFlightPathSvg } from "@/components/portal/codethon/CodethonFlightPathSvg"
import {
  CODEATHON_TEXT_V2,
  getCodethonEntrance,
} from "@/components/portal/codethon/codethonFlags"
import { CODETHON_V2_SCRIMS } from "@/components/portal/codethon/codethonScrims"
import { getCodethonArenaTag } from "@/components/portal/codethon/codethonArenas"
import {
  formatCodethonInr,
  useCodethonCountUp,
} from "@/components/portal/codethon/useCodethonCountUp"
import "@/components/portal/codethon/codethon-editorial.css"

const loadDomainsVisual = () => import("@/components/portal/codethon/CodethonDomainsVisual")
const loadSpecsVisual = () => import("@/components/portal/codethon/CodethonSpecsVisual")
const loadRoundsVisual = () => import("@/components/portal/codethon/CodethonRoundsVisual")
const loadProtocolsVisual = () => import("@/components/portal/codethon/CodethonProtocolsVisual")
const loadScheduleSection = () => import("@/components/portal/codethon/CodethonScheduleSection")

const CodethonDomainsVisual = lazy(loadDomainsVisual)
const CodethonSpecsVisual = lazy(loadSpecsVisual)
const CodethonRoundsVisual = lazy(loadRoundsVisual)
const CodethonProtocolsVisual = lazy(loadProtocolsVisual)
const CodethonScheduleSection = lazy(loadScheduleSection)
const TeamRegistrationModal = lazy(() => import("@/components/site/TeamRegistrationModal"))

const PLACEHOLDER_STAT_RX = /^(tba|tbd|n\/a|na|none|null|-+|coming\s*soon|to\s*be\s*(announced|updated|decided))$/i

function pickRealStat(liveVal: string | null | undefined, fallback: string): string {
  const cleaned = (liveVal ?? "").trim()
  if (!cleaned || PLACEHOLDER_STAT_RX.test(cleaned) || !isDisplayableStat(cleaned)) {
    return fallback
  }
  return cleaned
}

export default function CodethonPortalPage({
  autoEnter = false,
}: {
  autoEnter?: boolean
}) {
  const isV2 = CODEATHON_TEXT_V2
  const { liteMode } = useSiteExperience()
  const [ignited, setIgnited] = useState(false)
  const [introPhase, setIntroPhase] = useState<CodethonIntroPhase>("idle")
  const [skipIntroSignal, setSkipIntroSignal] = useState(0)
  const [stageVisible, setStageVisible] = useState(false)
  const [framesReady, setFramesReady] = useState(false)
  const [activeBeat, setActiveBeat] = useState(CODETHON_CONTENT.chapters[0].id)
  const [scrollDirection, setScrollDirection] = useState<1 | -1>(1)
  const [audioOn, setAudioOn] = useState(false)
  const [debugOpen, setDebugOpen] = useState(false)
  const [registerModalOpen, setRegisterModalOpen] = useState(false)
  const [domainArrowSignal, setDomainArrowSignal] = useState<{ dir: 1 | -1; seq: number } | null>(
    null,
  )
  const liveSetting = useEventSetting(CODETHON_CONTENT.slug)

  const progressBarRef = useRef<HTMLDivElement>(null)
  const bottomBarRef = useRef<HTMLDivElement>(null)
  const warpBarRef = useRef<HTMLDivElement>(null)
  const debugFrameRef = useRef<HTMLSpanElement>(null)
  const debugPeakRef = useRef<HTMLSpanElement>(null)
  const eqRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null])

  const audioCtrl = useMemo(
    () =>
      new PortalAudioController(CODETHON_CONTENT.bgmUrl, {
        useLimiter: true,
        enableChapterSfx: true,
      }),
    [],
  )

  const chapters = CODETHON_CONTENT.chapters
  const totalChaptersStr = String(chapters.length).padStart(2, "0")
  const currentChapterIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === activeBeat),
  )
  const currentChapter = chapters[currentChapterIndex] ?? chapters[0]

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadDomainsVisual()
      void loadSpecsVisual()
      void loadRoundsVisual()
      void loadProtocolsVisual()
      void loadScheduleSection()
    }, 150)
    return () => window.clearTimeout(t)
  }, [])

  useLayoutEffect(() => {
    document.getElementById("boot-loader")?.remove()
    document.documentElement.style.overflow = ""
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const prevTitle = document.title
    document.title = CODETHON_CONTENT.seo.title
    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const prevDesc = metaDesc?.content
    if (metaDesc) metaDesc.content = CODETHON_CONTENT.seo.description
    return () => {
      document.title = prevTitle
      if (metaDesc && prevDesc !== undefined) metaDesc.content = prevDesc
    }
  }, [])

  useEffect(() => {
    let mainWasPlaying = false
    const unsubMain = spaceAudio.subscribeStatus(({ playing }) => {
      mainWasPlaying = playing
    })
    unsubMain()
    if (mainWasPlaying) {
      void spaceAudio.toggle()
    }
    audioCtrl.preload()
    const unsub = audioCtrl.subscribe(setAudioOn)
    return () => {
      unsub()
      audioCtrl.destroy()
    }
  }, [audioCtrl])

  useEffect(() => {
    if (!ignited) return
    if (introPhase === "docked") {
      setStageVisible(true)
    }
  }, [ignited, introPhase])

  const handleIntroProgress = useCallback((p: number) => {
    const clamped = Math.min(1, Math.max(0, p))
    if (warpBarRef.current) {
      warpBarRef.current.style.transform = `scaleX(${clamped.toFixed(4)})`
    }
    if (clamped >= 0.88) {
      setStageVisible(true)
    }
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
      const el = document.getElementById(`codethon-${id}`)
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

      // On Chapter 02 (Data Vault) under V2, ArrowLeft/ArrowRight cycle domains directly;
      // ArrowUp/ArrowDown inside the domain tablist are handled by the tablist itself.
      if (isV2 && activeBeat === chapters[1].id) {
        if (target?.closest('[role="tablist"]')) {
          return
        }
        if (e.key === "ArrowRight") {
          e.preventDefault()
          setDomainArrowSignal((prev) => ({ dir: 1, seq: (prev?.seq ?? 0) + 1 }))
          return
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault()
          setDomainArrowSignal((prev) => ({ dir: -1, seq: (prev?.seq ?? 0) + 1 }))
          return
        }
      }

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
  }, [ignited, registerModalOpen, chapters, currentChapterIndex, jumpToChapter, isV2, activeBeat])

  const handleActiveBeatChange = useCallback(
    (nextId: string, dir: 1 | -1) => {
      setScrollDirection(dir)
      setActiveBeat(nextId)
      audioCtrl.onChapterEnter(nextId)
    },
    [audioCtrl],
  )

  const handleEnter = useCallback(
    (withAudio: boolean) => {
      setIgnited(true)
      if (withAudio) {
        void audioCtrl.play(true)
      }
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

  const handleVelocity = useCallback(
    (v: number) => {
      audioCtrl.syncScrollVelocity(v)
    },
    [audioCtrl],
  )

  const livePrize = pickRealStat(liveSetting?.prize_pool, CODETHON_CONTENT.prizePool)
  const liveFee = pickRealStat(liveSetting?.entry_fee, CODETHON_CONTENT.entryFee)
  const liveVenue = pickRealStat(liveSetting?.venue, CODETHON_CONTENT.venue)
  const liveRulebook = liveSetting?.rulebook_url || CODETHON_CONTENT.rulebookUrl || ""

  const prizeNumeric = useMemo(() => {
    const digits = livePrize.replace(/[^0-9]/g, "")
    return digits ? Number(digits) : CODETHON_CONTENT.prizePoolNumeric
  }, [livePrize])

  // V2 exact 0.9s ease-out count-up (starts at 0, lands exactly on prizeNumeric)
  const v2CountedPrize = useCodethonCountUp(
    prizeNumeric,
    isV2 && stageVisible && activeBeat === chapters[0].id,
    900,
    liteMode,
  )
  // V1 legacy count-up preserved when CODEATHON_TEXT_V2 = false
  const v1CountedPrize = useCountUp(
    prizeNumeric,
    !isV2 && stageVisible && activeBeat === chapters[0].id,
    420,
    liteMode,
  )

  const v2FinalPrizeFormatted = prizeNumeric > 0 ? formatCodethonInr(prizeNumeric) : livePrize
  const v2AnimatedPrizeFormatted =
    prizeNumeric > 0 ? formatCodethonInr(v2CountedPrize) : livePrize
  const v1DisplayedPrize =
    prizeNumeric > 0 ? formatInr(v1CountedPrize || prizeNumeric) : livePrize

  const heroStatsV1 = [
    { id: "prize", label: "Prize Pool", value: v1DisplayedPrize, subline: "1st ₹30K · 2nd ₹12K · 3rd ₹8K" },
    { id: "date", label: "Final Round", value: CODETHON_CONTENT.eventDateLabel, subline: "8-Hour In-Person Sprint" },
    { id: "fee", label: "Entry Fee", value: liveFee, subline: CODETHON_CONTENT.entryFeeSubline },
    { id: "team", label: "Squad Size", value: CODETHON_CONTENT.teamSizeLabel, subline: liveVenue },
  ]

  const heroReadoutV2 = [
    {
      id: "prize",
      label: "Prize Pool",
      finalValue: v2FinalPrizeFormatted,
      displayValue: v2AnimatedPrizeFormatted,
      isMoney: true,
    },
    {
      id: "date",
      label: "Final Round",
      finalValue: CODETHON_CONTENT.eventDateLabel,
      displayValue: CODETHON_CONTENT.eventDateLabel,
      isMoney: false,
    },
    {
      id: "fee",
      label: "Finalist Fee",
      finalValue: liveFee,
      displayValue: liveFee,
      isMoney: true,
    },
    {
      id: "team",
      label: "Squad Size",
      finalValue: CODETHON_CONTENT.teamSizeLabel,
      displayValue: CODETHON_CONTENT.teamSizeLabel,
      isMoney: false,
    },
  ]

  const candidateContacts = [
    ...(liveSetting?.coordinator_1_name || liveSetting?.coordinator_1_phone
      ? [{ role: "Event Head 1", name: liveSetting.coordinator_1_name || "", phone: liveSetting.coordinator_1_phone || "" }]
      : []),
    ...(liveSetting?.coordinator_2_name || liveSetting?.coordinator_2_phone
      ? [{ role: "Event Head 2", name: liveSetting.coordinator_2_name || "", phone: liveSetting.coordinator_2_phone || "" }]
      : []),
    ...CODETHON_CONTENT.contacts,
  ]
  const validContacts = filterValidContacts(candidateContacts)

  const handleRegisterClick = () => {
    audioCtrl.playUi("tick")
    setRegisterModalOpen(true)
  }

  const stageTransition = isV2
    ? getCodethonEntrance(liteMode, 0)
    : { duration: scaledSec(0.24, liteMode), ease: MOTION_EASE.in }
  const stageExitTransition = { duration: scaledSec(0.18, liteMode), ease: MOTION_EASE.in }
  const enterY = scrollDirection * 12
  const exitY = scrollDirection * -10

  const arenaTagV2 = useMemo(() => getCodethonArenaTag(), [])
  const accentTextClass = isV2 ? "text-[#7DD3FC]" : "text-[#38BDF8]"
  const accentBgClass = isV2 ? "bg-[#7DD3FC]" : "bg-[#38BDF8]"

  return (
    <div
      className={`codethon-root relative w-full bg-[#050505] text-starlight ${
        isV2 ? "codethon-text-v2" : ""
      }`}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {stageVisible ? `Deck ${currentChapter.number} of ${totalChaptersStr}: ${currentChapter.name}` : ""}
      </div>

      <CodethonEntryHook
        autoEnter={autoEnter}
        framesReady={framesReady}
        onEnter={handleEnter}
      />

      <CodethonBackdrop
        ignited={ignited}
        skipIntroSignal={skipIntroSignal}
        liteMode={liteMode}
        onActiveBeatChange={handleActiveBeatChange}
        onProgressChange={handleProgress}
        onIntroPhaseChange={setIntroPhase}
        onIntroProgress={handleIntroProgress}
        onFrameChange={handleFrameChange}
        onVelocityChange={handleVelocity}
        onReady={() => setFramesReady(true)}
      />

      {/* Circuit -> Wormhole Intro Letterbox HUD */}
      <div
        aria-hidden={!(ignited && introPhase === "warping" && !stageVisible)}
        className={`pointer-events-none fixed inset-0 z-30 transition-opacity duration-300 ${
          ignited && introPhase === "warping" && !stageVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="absolute inset-x-0 top-0 h-[5vh] bg-[#050505] transition-transform duration-300 ease-out"
          style={{
            transform:
              ignited && introPhase === "warping" && !stageVisible ? "translateY(0)" : "translateY(-100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[5vh] bg-[#050505] transition-transform duration-300 ease-out"
          style={{
            transform:
              ignited && introPhase === "warping" && !stageVisible ? "translateY(0)" : "translateY(100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-[7vh] mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-10">
          <div className="flex items-center gap-3">
            <span className={`h-1.5 w-1.5 rounded-full ${accentBgClass}`} />
            <span className={isV2 ? "font-mono-hud ct-v2-eyebrow" : "font-mono-hud ct-label ct-legible text-starlight/90"}>
              {isV2 ? arenaTagV2 : CODETHON_CONTENT.code} · ENTERING WORMHOLE
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden h-[2px] w-28 overflow-hidden bg-starlight/20 sm:block">
              <div
                ref={warpBarRef}
                className={`h-full w-full origin-left ${accentBgClass}`}
                style={{ transform: "scaleX(0)" }}
              />
            </div>

            {ignited && introPhase === "warping" && !stageVisible && (
              <button
                type="button"
                onClick={() => {
                  audioCtrl.playUi("tick")
                  setSkipIntroSignal((s) => s + 1)
                }}
                className={`font-mono-hud pointer-events-auto min-h-[40px] border-b border-starlight/40 px-1 text-starlight/80 transition hover:border-[#7DD3FC] hover:text-white ${
                  isV2 ? "ct-v2-meta-label" : "ct-label"
                }`}
              >
                Skip →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fixed Top Navbar (54px) */}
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
            className={`font-mono-hud group inline-flex min-h-[44px] items-center gap-2 text-starlight/90 transition hover:text-white ${
              isV2 ? "ct-v2-meta-label" : "ct-label"
            }`}
          >
            <ArrowLeft className={`h-4 w-4 transition-transform group-hover:-translate-x-0.5 ${accentTextClass}`} />
            <span>Back to Orbit</span>
          </button>

          <div className="hidden items-center gap-2.5 md:flex">
            <span className={`font-wordmark text-sm font-bold ${accentTextClass}`}>Λ</span>
            <span className={`font-mono-hud text-starlight/90 ${isV2 ? "ct-v2-meta-label" : "ct-label"}`}>
              {CODETHON_CONTENT.title} · ALGORHYTHM 2027
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            <button
              type="button"
              onClick={() => void audioCtrl.toggle()}
              aria-pressed={audioOn}
              aria-label={audioOn ? "Mute portal sound" : "Enable portal sound"}
              className={`font-mono-hud inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 text-starlight/90 transition hover:text-white ${
                isV2 ? "ct-v2-meta-label" : "ct-label"
              }`}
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
                        className={`h-full w-[2px] origin-bottom ${accentBgClass}`}
                        style={{ transform: "scaleY(0.35)" }}
                      />
                    ))}
                  </span>
                  <span className={`hidden sm:inline ${accentTextClass}`}>Sound</span>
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
              className={`font-mono-hud inline-flex min-h-[44px] items-center gap-1.5 border-b px-1 transition hover:border-white hover:text-white ${
                isV2
                  ? "ct-v2-meta-label border-[#7DD3FC]/80 text-[#7DD3FC]"
                  : "ct-label border-[#38BDF8]/80 text-[#38BDF8]"
              }`}
            >
              <span>Register</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Right-Edge Deck Rail */}
      <nav
        aria-label="Spaceship control decks"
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
                aria-label={`Jump to deck ${ch.number}: ${ch.name}`}
                className="group relative flex min-h-[44px] items-center gap-2.5 py-0.5"
              >
                <span className="font-mono-hud pointer-events-none translate-x-1 whitespace-nowrap bg-[#050505] px-2.5 py-1 text-[12px] uppercase tracking-[0.14em] text-starlight/95 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
                  {ch.name}
                </span>
                <span
                  className={`ct-figure text-[12px] tracking-[0.14em] transition-colors ${
                    isCurrent
                      ? `font-semibold ${accentTextClass}`
                      : "text-starlight/50 group-hover:text-starlight/90"
                  }`}
                >
                  {ch.number}
                </span>
                <span
                  className={`block h-px transition-all duration-200 ${
                    isCurrent
                      ? `w-5 ${accentBgClass}`
                      : "w-2 bg-starlight/30 group-hover:w-3.5 group-hover:bg-starlight/75"
                  }`}
                />
              </button>
            )
          })}
        </div>
        <div className="mr-[1px] h-14 w-px overflow-hidden bg-starlight/20">
          <div
            ref={progressBarRef}
            className={`h-full w-full origin-top ${accentBgClass}`}
            style={{ transform: "scaleY(0)" }}
          />
        </div>
      </nav>

      {/* Fixed Viewport Stage */}
      <div
        className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-center overflow-hidden"
        style={{
          opacity: stageVisible ? 1 : 0,
          transition: "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <AnimatePresence initial={false}>
          {/* ====================================================================
              01 COMMAND BRIDGE
             ==================================================================== */}
          {activeBeat === chapters[0].id &&
            (isV2 ? (
              <motion.section
                key="ct-01-v2"
                aria-label={chapters[0].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-v2-safe-stage ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col overflow-y-auto px-5 sm:px-10 md:overflow-hidden lg:pl-14 lg:pr-20"
              >
                {/* Vertical Right-Edge Readout (right-aligned, label 12px, value 32px, 1 hairline) */}
                <motion.aside
                  aria-label="Key event metrics"
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={getCodethonEntrance(liteMode, 2)}
                  className="pointer-events-auto hidden lg:fixed lg:right-[68px] lg:top-1/2 lg:z-30 lg:block lg:-translate-y-1/2"
                  style={{ background: CODETHON_V2_SCRIMS.heroReadout }}
                >
                  <dl className="divide-y divide-[#F3EFE6]/15 px-4 py-2 text-right">
                    {heroReadoutV2.map((st) => (
                      <div key={st.id} className="py-2.5 first:pt-0 last:pb-0">
                        <dt className="font-mono-hud ct-v2-meta-label">{st.label}</dt>
                        <dd
                          className={`ct-v2-readout-value mt-0.5 font-semibold ${
                            st.isMoney ? "text-[#E8B35A]" : "text-[#F3EFE6]"
                          }`}
                        >
                          {st.id === "prize" ? (
                            <>
                              <span className="sr-only">{st.finalValue}</span>
                              <span aria-hidden="true">{st.displayValue}</span>
                            </>
                          ) : (
                            st.displayValue
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </motion.aside>

                {/* Top flex spacer (2.4x) pushes centered stack to ~58-62% viewport height */}
                <div className="hidden flex-[1.5_1_0%] lg:block" aria-hidden="true" />

                {/* Centered Lower-Middle Hero Stack */}
                <div
                  className="mx-auto flex w-full max-w-[780px] flex-col items-center px-4 py-4 text-center"
                  style={{ background: CODETHON_V2_SCRIMS.heroStack }}
                >
                  <motion.span
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 0)}
                    className="font-mono-hud ct-v2-eyebrow block"
                  >
                    {arenaTagV2}
                  </motion.span>

                  <motion.h1
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 1)}
                    className="font-wordmark ct-v2-hero-title mt-2 font-bold uppercase whitespace-nowrap"
                  >
                    {CODETHON_CONTENT.title}
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 2)}
                    className="font-mono-hud ct-v2-meta-label mt-3 text-[#F3EFE6]/90"
                  >
                    {CODETHON_CONTENT.motto}
                  </motion.p>

                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 3)}
                    className="ct-v2-body mt-3 text-center"
                  >
                    {CODETHON_CONTENT.heroLine}
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 4)}
                    className="mt-6 flex flex-wrap items-center justify-center gap-4"
                  >
                    <button
                      type="button"
                      onClick={handleRegisterClick}
                      className="font-mono-hud ct-v2-meta-label inline-flex min-h-[48px] items-center gap-2 bg-[#F3EFE6] px-7 font-semibold text-[#050505] transition hover:bg-white"
                      style={{ textShadow: "none", color: "#050505" }}
                    >
                      <span>Register Your Squad</span>
                      <ArrowUpRight className="h-4 w-4 text-[#050505]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => jumpToChapter(chapters[1].id)}
                      className="font-mono-hud ct-v2-meta-label inline-flex min-h-[48px] items-center gap-2 border border-[#F3EFE6]/40 bg-transparent px-6 text-[#F3EFE6] transition hover:border-[#7DD3FC] hover:text-white"
                    >
                      <span>Inspect 6 Domains</span>
                      <ArrowDown className="h-4 w-4 text-[#7DD3FC]" />
                    </button>
                  </motion.div>

                  {/* Compact mobile-only readout (< lg) */}
                  <dl className="mt-6 grid w-full max-w-md grid-cols-2 gap-4 border-t border-[#F3EFE6]/15 pt-4 text-left lg:hidden">
                    {heroReadoutV2.map((st) => (
                      <div key={st.id}>
                        <dt className="font-mono-hud ct-v2-meta-label">{st.label}</dt>
                        <dd
                          className={`ct-figure mt-0.5 text-[24px] font-semibold ${
                            st.isMoney ? "text-[#E8B35A]" : "text-[#F3EFE6]"
                          }`}
                        >
                          {st.id === "prize" ? (
                            <>
                              <span className="sr-only">{st.finalValue}</span>
                              <span aria-hidden="true">{st.displayValue}</span>
                            </>
                          ) : (
                            st.displayValue
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Bottom flex spacer (1x) */}
                <div className="hidden flex-[1_1_0%] lg:block" aria-hidden="true" />
              </motion.section>
            ) : (
              <motion.section
                key="ct-01"
                aria-label={chapters[0].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-scrim-bridge ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 pb-[60px] pt-[74px] sm:px-10 md:overflow-hidden lg:pl-14 lg:pr-20"
              >
                <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="max-w-xl">
                    <span className="font-mono-hud ct-label ct-legible block text-[#38BDF8]">
                      {CODETHON_CONTENT.code} · {chapters[0].tag}
                    </span>
                    <div className="mt-1 overflow-hidden">
                      <motion.h1
                        initial={{ y: "100%" }}
                        animate={{ y: "0%" }}
                        transition={{ duration: scaledSec(0.34, liteMode), ease: MOTION_EASE.in }}
                        className="font-wordmark ct-hero-title font-bold uppercase"
                      >
                        {CODETHON_CONTENT.title}
                      </motion.h1>
                    </div>
                    <p className="font-mono-hud ct-label ct-legible mt-2 text-[#E8B35A]">
                      {CODETHON_CONTENT.motto}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-3 lg:max-w-md lg:items-end lg:text-right">
                    <p className="ct-body ct-legible text-starlight/95">{CODETHON_CONTENT.heroLine}</p>
                    <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                      <button
                        type="button"
                        onClick={handleRegisterClick}
                        className="font-mono-hud ct-label inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-[#7DD3FC]"
                      >
                        <span>Register Your Squad</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToChapter(chapters[1].id)}
                        className="cinema-link font-mono-hud ct-label min-h-[44px]"
                      >
                        <span>Inspect 6 Domains</span>
                        <ArrowDown className="h-4 w-4 text-[#38BDF8]" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mx-auto mt-6 w-full max-w-[1280px]">
                  <dl className="ct-hairline grid grid-cols-2 gap-x-6 gap-y-3 border-t pt-3.5 lg:grid-cols-4">
                    {heroStatsV1.map((st) => (
                      <div key={st.id} className="min-w-0">
                        <dt className="font-mono-hud ct-label text-starlight/75">{st.label}</dt>
                        <dd className="ct-stat-value ct-legible mt-0.5 font-semibold">{st.value}</dd>
                        <dd className="ct-figure mt-0.5 text-[12px] text-starlight/80">{st.subline}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </motion.section>
            ))}

          {/* ====================================================================
              02 DATA VAULT
             ==================================================================== */}
          {activeBeat === chapters[1].id &&
            (isV2 ? (
              <motion.section
                key="ct-02-v2"
                aria-label={chapters[1].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-v2-safe-stage ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
                style={{ background: CODETHON_V2_SCRIMS.domainsStage }}
              >
                <div className="mx-auto w-full max-w-[1240px]">
                  <motion.span
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 0)}
                    className="font-mono-hud ct-v2-eyebrow block"
                  >
                    02 · DATA VAULT
                  </motion.span>
                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 1)}
                    className="font-wordmark ct-v2-chapter-title mt-1.5 font-bold uppercase"
                  >
                    Six Problem Domains.
                  </motion.h2>

                  <Suspense fallback={null}>
                    <CodethonDomainsVisual
                      domains={CODETHON_CONTENT.domains}
                      liteMode={liteMode}
                      textV2
                      externalNavSignal={domainArrowSignal}
                    />
                  </Suspense>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="ct-02"
                aria-label={chapters[1].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-scrim-right ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 pb-[64px] pt-[72px] sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-20"
              >
                <div className="w-full lg:ml-auto lg:max-w-[660px]">
                  <span className="font-mono-hud ct-label ct-legible block text-[#38BDF8]">
                    {chapters[1].tag}
                  </span>
                  <h2 className="font-wordmark ct-chapter-title ct-legible mt-1 font-bold uppercase text-white">
                    Six Problem Domains.
                  </h2>
                  <p className="ct-body ct-legible mt-1 text-starlight/90">
                    Select a track to inspect its challenge brief and expected product outcomes.
                  </p>

                  <Suspense fallback={null}>
                    <CodethonDomainsVisual
                      domains={CODETHON_CONTENT.domains}
                      liteMode={liteMode}
                      textV2={false}
                    />
                  </Suspense>
                </div>
              </motion.section>
            ))}

          {/* ====================================================================
              03 ENGINEERING BAY
             ==================================================================== */}
          {activeBeat === chapters[2].id &&
            (isV2 ? (
              <motion.section
                key="ct-03-v2"
                aria-label={chapters[2].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-v2-safe-stage ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
                style={{ background: CODETHON_V2_SCRIMS.engineeringStage }}
              >
                <div className="mx-auto w-full max-w-[1100px]">
                  <div className="text-center">
                    <motion.span
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={getCodethonEntrance(liteMode, 0)}
                      className="font-mono-hud ct-v2-eyebrow block"
                    >
                      03 · ENGINEERING BAY
                    </motion.span>
                    <motion.h2
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={getCodethonEntrance(liteMode, 1)}
                      className="font-wordmark ct-v2-chapter-title mt-1.5 font-bold uppercase"
                    >
                      Build Real Systems.
                    </motion.h2>
                  </div>

                  <Suspense fallback={null}>
                    <CodethonSpecsVisual
                      keySpecs={CODETHON_CONTENT.keySpecs}
                      permitted={CODETHON_CONTENT.permitted}
                      notAccepted={CODETHON_CONTENT.notAccepted}
                      liteMode={liteMode}
                      textV2
                    />
                  </Suspense>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="ct-03"
                aria-label={chapters[2].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-scrim-left ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 pb-[64px] pt-[72px] sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-20"
              >
                <div className="w-full lg:mr-auto lg:max-w-[590px]">
                  <span className="font-mono-hud ct-label ct-legible block text-[#38BDF8]">
                    {chapters[2].tag}
                  </span>
                  <h2 className="font-wordmark ct-chapter-title ct-legible mt-1 font-bold uppercase text-white">
                    Build Real Systems.
                  </h2>

                  <Suspense fallback={null}>
                    <CodethonSpecsVisual
                      keySpecs={CODETHON_CONTENT.keySpecs}
                      permitted={CODETHON_CONTENT.permitted}
                      notAccepted={CODETHON_CONTENT.notAccepted}
                      liteMode={liteMode}
                      textV2={false}
                    />
                  </Suspense>
                </div>
              </motion.section>
            ))}

          {/* ====================================================================
              04 MISSION CONTROL
             ==================================================================== */}
          {activeBeat === chapters[3].id &&
            (isV2 ? (
              <motion.section
                key="ct-04-v2"
                aria-label={chapters[3].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-v2-safe-stage ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start gap-6 overflow-y-auto px-5 sm:px-10 lg:justify-between lg:gap-0 lg:overflow-hidden lg:pl-14 lg:pr-24"
              >
                {/* Small Top-Left Heading leaving center glowing chip 100% clear */}
                <div
                  className="max-w-lg px-2 py-2 lg:px-4"
                  style={{ background: CODETHON_V2_SCRIMS.missionHeader }}
                >
                  <motion.span
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 0)}
                    className="font-mono-hud ct-v2-eyebrow block"
                  >
                    04 · MISSION CONTROL
                  </motion.span>
                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 1)}
                    className="font-wordmark ct-v2-chapter-title-sm mt-1 font-bold uppercase"
                  >
                    Three Stages to Orbit.
                  </motion.h2>
                </div>

                {/* ONE Horizontal Stage Track docked at bottom of safe area (vertical on phone) */}
                <div className="mx-auto w-full max-w-[1240px]">
                  <Suspense fallback={null}>
                    <CodethonRoundsVisual
                      rounds={CODETHON_CONTENT.rounds}
                      liteMode={liteMode}
                      textV2
                    />
                  </Suspense>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="ct-04"
                aria-label={chapters[3].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-scrim-split-tb ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 pb-[60px] pt-[72px] sm:px-10 md:overflow-hidden lg:pl-14 lg:pr-20"
              >
                <div className="mx-auto w-full max-w-[1220px]">
                  <span className="font-mono-hud ct-label ct-legible block text-[#38BDF8]">
                    {chapters[3].tag}
                  </span>
                  <h2 className="font-wordmark ct-chapter-title ct-legible mt-1 font-bold uppercase text-white">
                    Three Stages to Orbit.
                  </h2>
                  <CodethonFlightPathSvg liteMode={liteMode} />
                </div>

                <div className="mx-auto mt-6 w-full max-w-[1220px]">
                  <Suspense fallback={null}>
                    <CodethonRoundsVisual
                      rounds={CODETHON_CONTENT.rounds}
                      liteMode={liteMode}
                      textV2={false}
                    />
                  </Suspense>
                </div>
              </motion.section>
            ))}

          {/* ====================================================================
              05 ORBITAL SPRINT
             ==================================================================== */}
          {activeBeat === chapters[4].id &&
            (isV2 ? (
              <motion.section
                key="ct-05-v2"
                aria-label={chapters[4].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-v2-safe-stage ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:items-end lg:justify-center lg:overflow-hidden lg:pl-14 lg:pr-24"
              >
                <div
                  className="w-full max-w-[540px] px-4 py-5 lg:px-7 lg:py-6 lg:text-right"
                  style={{ background: CODETHON_V2_SCRIMS.sprintCorner }}
                >
                  <motion.span
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 0)}
                    className="font-mono-hud ct-v2-eyebrow block"
                  >
                    05 · ORBITAL SPRINT
                  </motion.span>

                  <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 1)}
                    className="ct-v2-figure mt-3 font-bold text-[#F3EFE6]"
                  >
                    8 HRS
                  </motion.p>

                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 2)}
                    className="font-wordmark ct-v2-chapter-title-sm mt-2 font-bold uppercase"
                  >
                    {CODETHON_CONTENT.sprintStatement.headline}
                  </motion.h2>

                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 3)}
                    className="ct-v2-body mt-3 lg:ml-auto"
                  >
                    {CODETHON_CONTENT.sprintStatement.subline}
                  </motion.p>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="ct-05"
                aria-label={chapters[4].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-scrim-corner-tr pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end px-5 pb-[68px] pt-[80px] sm:px-10 lg:items-end lg:justify-start lg:pl-14 lg:pr-20"
              >
                <div className="w-full max-w-lg lg:text-right">
                  <span className="font-mono-hud ct-label ct-legible block text-[#38BDF8]">
                    {chapters[4].tag}
                  </span>
                  <h2 className="font-wordmark ct-chapter-title ct-legible mt-1.5 font-bold uppercase text-white">
                    {CODETHON_CONTENT.sprintStatement.headline}
                  </h2>
                  <p className="ct-body ct-legible mt-2 text-starlight/95 lg:ml-auto">
                    {CODETHON_CONTENT.sprintStatement.subline}
                  </p>

                  <dl className="ct-hairline mt-4 grid grid-cols-3 gap-4 border-t pt-3 lg:ml-auto">
                    {CODETHON_CONTENT.sprintStatement.figures.map((fig) => (
                      <div key={fig.label}>
                        <dd className="ct-stat-value ct-legible font-semibold text-white">
                          {fig.value}
                        </dd>
                        <dt className="font-mono-hud ct-label mt-0.5 text-starlight/80">
                          {fig.label}
                        </dt>
                      </div>
                    ))}
                  </dl>
                </div>
              </motion.section>
            ))}

          {/* ====================================================================
              06 MAINFRAME PROTOCOLS
             ==================================================================== */}
          {activeBeat === chapters[5].id &&
            (isV2 ? (
              <motion.section
                key="ct-06-v2"
                aria-label={chapters[5].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-v2-safe-stage ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
              >
                <div className="mx-auto w-full max-w-[1240px]">
                  <motion.span
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 0)}
                    className="font-mono-hud ct-v2-eyebrow block"
                  >
                    06 · MAINFRAME PROTOCOLS
                  </motion.span>
                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={getCodethonEntrance(liteMode, 1)}
                    className="font-wordmark ct-v2-chapter-title-sm mt-1.5 font-bold uppercase"
                  >
                    Prizes &amp; Airlock Rules.
                  </motion.h2>

                  <Suspense fallback={null}>
                    <CodethonProtocolsVisual
                      prizeBreakdown={CODETHON_CONTENT.prizeBreakdown}
                      waitlistRules={CODETHON_CONTENT.waitlistRules}
                      campusProtocols={CODETHON_CONTENT.campusProtocols}
                      livePrize={livePrize}
                      liteMode={liteMode}
                      textV2
                    />
                  </Suspense>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="ct-06"
                aria-label={chapters[5].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-scrim-wings ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 pb-[64px] pt-[72px] sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-20"
              >
                <div className="mx-auto w-full max-w-[1260px]">
                  <div className="lg:max-w-[400px]">
                    <span className="font-mono-hud ct-label ct-legible block text-[#38BDF8]">
                      {chapters[5].tag}
                    </span>
                    <h2 className="font-wordmark ct-chapter-title ct-legible mt-1 font-bold uppercase text-white">
                      Prizes &amp; Airlock Rules.
                    </h2>
                  </div>

                  <Suspense fallback={null}>
                    <CodethonProtocolsVisual
                      prizeBreakdown={CODETHON_CONTENT.prizeBreakdown}
                      waitlistRules={CODETHON_CONTENT.waitlistRules}
                      campusProtocols={CODETHON_CONTENT.campusProtocols}
                      livePrize={livePrize}
                      liteMode={liteMode}
                      textV2={false}
                    />
                  </Suspense>
                </div>
              </motion.section>
            ))}

          {/* ====================================================================
              07 LAUNCH HANGAR
             ==================================================================== */}
          {activeBeat === chapters[6].id &&
            (isV2 ? (
              <motion.section
                key="ct-07-v2"
                aria-label={chapters[6].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-v2-safe-stage ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 lg:justify-center lg:overflow-hidden lg:px-20"
                style={{ background: CODETHON_V2_SCRIMS.hangarStage }}
              >
                <Suspense fallback={null}>
                  <CodethonScheduleSection
                    chapterTag={chapters[6].tag}
                    liveVenue={liveVenue}
                    livePrize={livePrize}
                    liveFee={liveFee}
                    liveRulebook={liveRulebook}
                    validContacts={validContacts}
                    onRegisterClick={handleRegisterClick}
                    onUiTick={() => audioCtrl.playUi("tick")}
                    textV2
                  />
                </Suspense>
              </motion.section>
            ) : (
              <motion.section
                key="ct-07"
                aria-label={chapters[6].name}
                initial={{ opacity: 0, y: enterY }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
                transition={stageTransition}
                className="ct-scrim-hangar ct-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 pb-[60px] pt-[72px] sm:px-10 md:justify-end md:overflow-hidden lg:pl-14 lg:pr-20"
              >
                <Suspense fallback={null}>
                  <CodethonScheduleSection
                    chapterTag={chapters[6].tag}
                    liveVenue={liveVenue}
                    livePrize={livePrize}
                    liveFee={liveFee}
                    liveRulebook={liveRulebook}
                    validContacts={validContacts}
                    onRegisterClick={handleRegisterClick}
                    onUiTick={() => audioCtrl.playUi("tick")}
                    textV2={false}
                  />
                </Suspense>
              </motion.section>
            ))}
        </AnimatePresence>
      </div>

      {/* Fixed Minimal Bottom Bar (~46px) */}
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
            className={`h-full w-full origin-left ${accentBgClass}`}
            style={{ transform: "scaleX(0)" }}
          />
        </div>
        <div className="mx-auto flex h-11 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-10">
          <span className={`font-mono-hud ct-figure text-starlight/90 ${isV2 ? "ct-v2-meta-label" : "ct-label"}`}>
            <span className={accentTextClass}>{currentChapter.number}</span> / {totalChaptersStr} ·{" "}
            {currentChapter.name}
          </span>

          {activeBeat === chapters[chapters.length - 1].id ? (
            <button
              type="button"
              onClick={() => {
                audioCtrl.playUi("tick")
                navigateTo("/")
              }}
              className={`font-mono-hud inline-flex min-h-[44px] items-center gap-1.5 transition hover:text-white ${
                isV2 ? "ct-v2-meta-label text-[#7DD3FC]" : "ct-label text-[#38BDF8]"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Orbit</span>
            </button>
          ) : (
            <span className={`font-mono-hud hidden text-starlight/60 sm:inline ${isV2 ? "ct-v2-meta-label" : "ct-label"}`}>
              Scroll or ↑ / ↓ keys
            </span>
          )}

          <div className="hidden items-center sm:flex" role="navigation" aria-label="Deck quick jumps">
            {chapters.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(ch.id)}
                aria-label={`Deck ${ch.number}: ${ch.name}`}
                aria-current={idx === currentChapterIndex ? "step" : undefined}
                className="flex min-h-[44px] items-center px-1.5"
              >
                <span
                  className={`block h-1.5 transition-all duration-200 ${
                    idx === currentChapterIndex
                      ? `w-6 ${accentBgClass}`
                      : idx < currentChapterIndex
                        ? "w-2 bg-starlight/50"
                        : "w-2 bg-starlight/20"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Developer Debug HUD (~ key, DEV only) */}
      {import.meta.env.DEV && debugOpen && (
        <aside
          aria-label="Codethon debug overlay"
          className="fixed left-4 top-[64px] z-50 border border-[#7DD3FC]/50 bg-[#050505]/95 px-4 py-3 font-mono-hud text-[12px] text-starlight"
        >
          <div className="flex items-center justify-between gap-6 border-b border-starlight/20 pb-1.5 text-[#7DD3FC]">
            <span>CODETHON DEBUG (~)</span>
            <button
              type="button"
              onClick={() => setDebugOpen(false)}
              className="min-h-[32px] px-1 text-starlight/75 hover:text-white"
            >
              CLOSE (~)
            </button>
          </div>
          <dl className="ct-figure mt-2 space-y-1 text-[12px]">
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">TEXT V2</dt>
              <dd className="text-[#E8B35A]">{isV2 ? "ON" : "OFF (V1)"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">FRAME</dt>
              <dd ref={debugFrameRef} className="text-white">
                001 / {String(CODETHON_CONTENT.frameCount).padStart(3, "0")}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">DECK</dt>
              <dd className={accentTextClass}>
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

      {/* Contiguous Scroll-Track Runways */}
      <main aria-hidden="true" className="pointer-events-none relative z-10">
        {chapters.map((ch) => (
          <div
            key={ch.id}
            id={`codethon-${ch.id}`}
            data-codethon-beat={ch.id}
            data-codethon-start={ch.startFrame}
            data-codethon-end={ch.endFrame}
            style={{ height: ch.runway }}
          />
        ))}
      </main>

      {registerModalOpen && (
        <Suspense fallback={null}>
          <TeamRegistrationModal
            open={registerModalOpen}
            initialEventSlug={CODETHON_CONTENT.slug}
            lockEvent
            onClose={() => setRegisterModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}

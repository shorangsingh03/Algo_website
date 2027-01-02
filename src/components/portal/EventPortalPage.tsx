import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowDown, ArrowLeft, ArrowUpRight, VolumeX } from "lucide-react"
import type { PortalConfig } from "@/config/portals"
import type { EventChapterDef } from "@/content/events/robo-wars"
import { MOTION_EASE, scaledSec } from "@/config/motion"
import { navigateTo } from "@/lib/router"
import { spaceAudio } from "@/lib/audio"
import { useSiteExperience } from "@/lib/factionContext"
import { useEventSetting } from "@/lib/useEventSettings"
import { filterValidContacts, isDisplayableStat } from "@/lib/placeholderGuard"
import { applyPortalSeo } from "@/lib/portalSeo"
import PortalBackdrop, { type PortalIntroPhase } from "@/components/portal/PortalBackdrop"
import PortalEntryHook from "@/components/portal/PortalEntryHook"
import { PortalAudioController } from "@/components/portal/PortalAudio"
import WeighInGauge, { formatInr, useCountUp } from "@/components/portal/WeighInGauge"
import "@/components/portal/portal-editorial.css"

const SparkCanvas = lazy(() => import("@/components/portal/SparkCanvas"))
const PortalTitleCard = lazy(() => import("@/components/portal/PortalTitleCard"))
const loadArenaDiagram = () => import("@/components/portal/chapters/ArenaDiagram")
const loadBuildSpecsVisuals = () => import("@/components/portal/chapters/BuildSpecsVisuals")
const loadMatchBracketVisual = () => import("@/components/portal/chapters/MatchBracketVisual")
const loadJudgingVisuals = () => import("@/components/portal/chapters/JudgingVisuals")
const loadScheduleEntrySection = () => import("@/components/portal/chapters/ScheduleEntrySection")

const ArenaDiagram = lazy(loadArenaDiagram)
const BuildSpecsVisuals = lazy(loadBuildSpecsVisuals)
const MatchBracketVisual = lazy(loadMatchBracketVisual)
const JudgingVisuals = lazy(loadJudgingVisuals)
const ScheduleEntrySection = lazy(loadScheduleEntrySection)
const TeamRegistrationModal = lazy(() => import("@/components/site/TeamRegistrationModal"))

export default function EventPortalPage({
  portal,
  autoEnter = false,
}: {
  portal: PortalConfig
  autoEnter?: boolean
}) {
  const { liteMode } = useSiteExperience()
  const [ignited, setIgnited] = useState(false)
  const [introPhase, setIntroPhase] = useState<PortalIntroPhase>("idle")
  const [skipIntroSignal, setSkipIntroSignal] = useState(0)
  const [stageVisible, setStageVisible] = useState(false)
  const [framesReady, setFramesReady] = useState(false)
  const [activeBeat, setActiveBeat] = useState(portal.chapters[0]?.id ?? "overview")
  const [scrollDirection, setScrollDirection] = useState<1 | -1>(1)
  const [titleCardChapter, setTitleCardChapter] = useState<EventChapterDef | null>(null)
  const [chapterScrollProgress, setChapterScrollProgress] = useState(0)
  const [impactFlashKey, setImpactFlashKey] = useState(0)
  const [audioOn, setAudioOn] = useState(false)
  const [debugOpen, setDebugOpen] = useState(false)
  const [registerModalOpen, setRegisterModalOpen] = useState(false)
  const liveSetting = useEventSetting(portal.slug)

  const titleCardTimerRef = useRef<number>(0)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const bottomBarRef = useRef<HTMLDivElement>(null)
  const walkBarRef = useRef<HTMLDivElement>(null)
  const stopSfxPlayedRef = useRef(false)
  const debugFrameRef = useRef<HTMLSpanElement>(null)
  const debugPeakRef = useRef<HTMLSpanElement>(null)
  const eqRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null, null])

  const audioCtrl = useMemo(
    () =>
      new PortalAudioController(portal.bgmUrl, {
        useLimiter: portal.flags.audioLimiter,
        enableChapterSfx: portal.flags.chapterAudioSfx,
      }),
    [portal.bgmUrl, portal.flags.audioLimiter, portal.flags.chapterAudioSfx],
  )

  const chapters = portal.chapters
  const totalChaptersStr = String(chapters.length).padStart(2, "0")
  const currentChapterIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === activeBeat),
  )
  const currentChapter = chapters[currentChapterIndex] ?? chapters[0]

  // Warm all 5 chapter UI chunks quietly while user is on the entry gate / Hero (0 KB impact on /)
  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadArenaDiagram()
      void loadBuildSpecsVisuals()
      void loadMatchBracketVisual()
      void loadJudgingVisuals()
      void loadScheduleEntrySection()
    }, 180)
    return () => window.clearTimeout(t)
  }, [])

  useLayoutEffect(() => {
    document.getElementById("boot-loader")?.remove()
    document.documentElement.style.overflow = ""
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!portal.flags.portalSeo) return
    return applyPortalSeo(portal)
  }, [portal])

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
      if (titleCardTimerRef.current) window.clearTimeout(titleCardTimerRef.current)
      unsub()
      audioCtrl.destroy()
    }
  }, [audioCtrl])

  useEffect(() => {
    if (!ignited) return
    if (introPhase === "stopped") {
      if (!stopSfxPlayedRef.current && portal.flags.extendedWalkInHook) {
        stopSfxPlayedRef.current = true
        audioCtrl.playWalkStopLock()
      }
      setStageVisible(true)
    }
  }, [ignited, introPhase, audioCtrl, portal.flags.extendedWalkInHook])

  const handleIntroProgress = useCallback((p: number) => {
    const clamped = Math.min(1, Math.max(0, p))
    if (walkBarRef.current) {
      walkBarRef.current.style.transform = `scaleX(${clamped.toFixed(4)})`
    }
    // Begin soft Hero reveal as the walking robot glides into its final deceleration (80%)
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
          const db = audioCtrl.getPeakDbfs()
          debugPeakRef.current.textContent = `${db.toFixed(1)} dBFS`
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
      const el = document.getElementById(`portal-${id}`)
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

      if (
        import.meta.env.DEV &&
        portal.flags.debugOverlayShortcut &&
        (e.key === "~" || e.key === "`" || e.code === "Backquote")
      ) {
        e.preventDefault()
        setDebugOpen((prev) => !prev)
        return
      }

      if (!ignited || registerModalOpen || !portal.flags.keyboardChapterNav) return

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
  }, [
    ignited,
    registerModalOpen,
    portal.flags.debugOverlayShortcut,
    portal.flags.keyboardChapterNav,
    chapters,
    currentChapterIndex,
    jumpToChapter,
  ])

  const handleActiveBeatChange = useCallback(
    (nextId: string, dir: 1 | -1) => {
      setScrollDirection(dir)
      setActiveBeat(nextId)
      setChapterScrollProgress(0)

      if (portal.flags.chapterAudioSfx) {
        audioCtrl.onChapterEnter(nextId)
      }

      if (portal.flags.chapterTitleCards && ignited) {
        const nextCh = chapters.find((c) => c.id === nextId) ?? null
        if (nextCh) {
          if (titleCardTimerRef.current) window.clearTimeout(titleCardTimerRef.current)
          setTitleCardChapter(nextCh)
          titleCardTimerRef.current = window.setTimeout(() => {
            setTitleCardChapter(null)
            titleCardTimerRef.current = 0
          }, 550)
        }
      }
    },
    [audioCtrl, chapters, ignited, portal.flags.chapterAudioSfx, portal.flags.chapterTitleCards],
  )

  // Kept for prop compatibility; MatchBracketVisual now auto-draws without triggering 25fps parent re-renders
  const handleChapterProgress = useCallback(() => {}, [])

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
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleY(${val})`
    }
    if (bottomBarRef.current) {
      bottomBarRef.current.style.transform = `scaleX(${val})`
    }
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

  const handleImpact = useCallback(() => {
    audioCtrl.playImpact()
    if (!liteMode) setImpactFlashKey((k) => k + 1)
  }, [audioCtrl, liteMode])

  const livePrize = isDisplayableStat(liveSetting?.prize_pool)
    ? liveSetting!.prize_pool
    : portal.heroStats[0]?.value || "TBA"
  const liveFee = isDisplayableStat(liveSetting?.entry_fee)
    ? liveSetting!.entry_fee
    : portal.heroStats[1]?.value || "TBA"
  const liveVenue = isDisplayableStat(liveSetting?.venue)
    ? liveSetting!.venue
    : portal.venue || "TBA"
  const liveTime = isDisplayableStat(liveSetting?.event_time)
    ? liveSetting!.event_time
    : portal.eventTime || ""
  const liveRulebook = liveSetting?.rulebook_url || portal.rulebookUrl || ""

  const prizeNumeric = useMemo(() => {
    const digits = livePrize.replace(/[^0-9]/g, "")
    return digits ? Number(digits) : portal.prizePoolNumeric
  }, [livePrize, portal.prizePoolNumeric])

  const countedPrize = useCountUp(
    prizeNumeric,
    stageVisible && activeBeat === chapters[0]?.id && portal.flags.overviewPrizeCountUp,
    420,
    liteMode,
  )
  const displayedPrize =
    portal.flags.overviewPrizeCountUp && prizeNumeric > 0
      ? formatInr(countedPrize || prizeNumeric)
      : livePrize

  const heroStats = [
    { id: "prize", label: "Prize Pool", value: displayedPrize, subline: portal.heroStats[0]?.subline },
    { id: "fee", label: "Entry Fee", value: liveFee, subline: portal.heroStats[1]?.subline },
    {
      id: "weight",
      label: "Weight Class",
      value: portal.heroStats[2]?.value || "TBA",
      subline: portal.heroStats[2]?.subline,
    },
    { id: "venue", label: "Venue", value: liveVenue, subline: liveTime },
  ].filter((s) => !portal.flags.strictPlaceholderGuard || isDisplayableStat(s.value))

  const candidateContacts = [
    ...(liveSetting?.coordinator_1_name || liveSetting?.coordinator_1_phone
      ? [
          {
            role: "Event Head 1",
            name: liveSetting.coordinator_1_name || "",
            phone: liveSetting.coordinator_1_phone || "",
          },
        ]
      : []),
    ...(liveSetting?.coordinator_2_name || liveSetting?.coordinator_2_phone
      ? [
          {
            role: "Event Head 2",
            name: liveSetting.coordinator_2_name || "",
            phone: liveSetting.coordinator_2_phone || "",
          },
        ]
      : []),
    ...portal.contacts,
  ]
  const validContacts = portal.flags.strictPlaceholderGuard
    ? filterValidContacts(candidateContacts)
    : candidateContacts

  const useExternalRegLink =
    portal.flags.registrationMode === "external" &&
    Boolean(portal.registerUrl && /^https?:\/\//i.test(portal.registerUrl))

  const handleRegisterClick = () => {
    audioCtrl.playUi("tick")
    if (useExternalRegLink && portal.registerUrl) {
      window.open(portal.registerUrl, "_blank", "noopener,noreferrer")
      return
    }
    setRegisterModalOpen(true)
  }

  const chByIdx = (i: number) => chapters[i] ?? chapters[0]
  const stageTransition = {
    duration: scaledSec(0.18, liteMode),
    ease: MOTION_EASE.in,
  }
  const stageExitTransition = {
    duration: scaledSec(0.09, liteMode),
    ease: MOTION_EASE.in,
  }
  const enterY = scrollDirection * 10
  const exitY = scrollDirection * -8

  return (
    <div className="portal-root relative w-full bg-[#050505] text-starlight">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {stageVisible ? `Chapter ${currentChapter.number} of ${totalChaptersStr}: ${currentChapter.name}` : ""}
      </div>

      {/* Crawlable semantic summary always in DOM without needing the gate */}
      <article className="sr-only" aria-label={`${portal.title} Official Event Summary`}>
        <h1>{portal.title} — {portal.seo.festivalName}</h1>
        <p>{portal.heroLine}</p>
        <p>Prize Pool: {livePrize}. Entry Fee: {liveFee}. Weight Limit: {portal.weightLimitKg} kg. Venue: {portal.venueFull}. Time: {liveTime}.</p>
        <h2>Build Specifications</h2>
        <ul>
          {portal.specs.map((sp) => (
            <li key={sp.label}>{sp.label}: {sp.value}. {sp.note}</li>
          ))}
        </ul>
        <h2>Match Rules</h2>
        <ul>
          {portal.formatRules.map((r) => (
            <li key={r.title}>{r.title}: {r.body}</li>
          ))}
        </ul>
        <h2>Judging &amp; Safety</h2>
        <p>{portal.judgingSummary}</p>
        <h2>Schedule</h2>
        <ul>
          {portal.schedule.map((s) => (
            <li key={s.time}>{s.time} — {s.phase}: {s.detail}</li>
          ))}
        </ul>
      </article>

      <PortalEntryHook
        portal={portal}
        autoEnter={autoEnter}
        framesReady={framesReady}
        onEnter={handleEnter}
      />

      <PortalBackdrop
        portal={portal}
        ignited={ignited}
        skipIntroSignal={skipIntroSignal}
        liteMode={liteMode}
        onActiveBeatChange={handleActiveBeatChange}
        onProgressChange={handleProgress}
        onChapterProgressChange={handleChapterProgress}
        onIntroPhaseChange={setIntroPhase}
        onIntroProgress={handleIntroProgress}
        onFrameChange={handleFrameChange}
        onVelocityChange={handleVelocity}
        onImpactTrigger={handleImpact}
        onReady={() => setFramesReady(true)}
      />

      {/* Extended Robot Walk-In Letterbox & Minimal Caption (clears BEFORE Hero appears -> ZERO overlap!) */}
      <div
        aria-hidden={!(ignited && introPhase === "walking" && !stageVisible)}
        className={`pointer-events-none fixed inset-0 z-30 transition-opacity duration-300 ${
          ignited && introPhase === "walking" && !stageVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Subtle 5vh top & bottom cinema letterbox bars */}
        <div
          className="absolute inset-x-0 top-0 h-[5vh] bg-[#050505] transition-transform duration-400 ease-out"
          style={{
            transform:
              ignited && introPhase === "walking" && !stageVisible
                ? "translateY(0)"
                : "translateY(-100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[5vh] bg-[#050505] transition-transform duration-400 ease-out"
          style={{
            transform:
              ignited && introPhase === "walking" && !stageVisible
                ? "translateY(0)"
                : "translateY(100%)",
          }}
        />

        {/* Minimal walk-in HUD bar + subtle Skip trigger */}
        <div className="absolute inset-x-0 bottom-[7vh] mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-10">
          <div className="flex items-center gap-3">
            <span className="h-1.5 w-1.5 rounded-full bg-[#EA6A2B]" />
            <span className="font-mono-hud portal-label portal-legible text-starlight/90">
              {portal.code} · APPROACHING CAGE
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden h-[2px] w-28 overflow-hidden bg-starlight/20 sm:block">
              <div
                ref={walkBarRef}
                className="h-full w-full origin-left bg-[#E8B35A]"
                style={{ transform: "scaleX(0)" }}
              />
            </div>

            {ignited && introPhase === "walking" && !stageVisible && (
              <button
                type="button"
                onClick={() => {
                  audioCtrl.playUi("tick")
                  setSkipIntroSignal((s) => s + 1)
                }}
                className="font-mono-hud portal-label pointer-events-auto min-h-[40px] border-b border-starlight/35 px-1 text-starlight/75 transition hover:border-stellar hover:text-stellarlight"
              >
                Skip →
              </button>
            )}
          </div>
        </div>
      </div>

      {portal.flags.overviewSparkCanvas && (
        <Suspense fallback={null}>
          <SparkCanvas
            active={stageVisible && activeBeat === chByIdx(0).id}
            liteMode={liteMode}
          />
        </Suspense>
      )}

      {portal.flags.chapterTitleCards && (
        <Suspense fallback={null}>
          <PortalTitleCard
            chapter={titleCardChapter}
            direction={scrollDirection}
            liteMode={liteMode}
          />
        </Suspense>
      )}

      {impactFlashKey > 0 && (
        <div
          key={impactFlashKey}
          aria-hidden="true"
          className="portal-impact-flare pointer-events-none fixed inset-x-0 top-1/2 z-30 h-[2px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 8%, rgba(234,106,43,0.8) 32%, #E8B35A 50%, rgba(234,106,43,0.8) 68%, transparent 92%)",
          }}
        />
      )}

      {/* Fixed Top Navbar (opaque dark tint, no GPU blur lag) */}
      <header
        className="fixed inset-x-0 top-0 z-40 border-b border-starlight/15 bg-[#050505]/90 transition-opacity duration-300"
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
            className="font-mono-hud portal-label group inline-flex min-h-[44px] items-center gap-2 text-starlight/85 transition hover:text-stellarlight"
          >
            <ArrowLeft className="h-4 w-4 text-stellar transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Orbit</span>
          </button>

          <div className="hidden items-center gap-2.5 md:flex">
            <span className="font-wordmark text-sm font-bold text-stellar">Λ</span>
            <span className="font-mono-hud portal-label text-starlight/85">
              {portal.title} · ALGORHYTHM 2027
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-6">
            <button
              type="button"
              onClick={() => void audioCtrl.toggle()}
              aria-pressed={audioOn}
              aria-label={audioOn ? "Mute portal sound" : "Enable portal sound"}
              className="font-mono-hud portal-label inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 text-starlight/85 transition hover:text-white"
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
                        style={{ transform: "scaleY(0.35)" }}
                      />
                    ))}
                  </span>
                  <span className="hidden text-stellar sm:inline">Sound</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-starlight/65" />
                  <span className="hidden text-starlight/75 sm:inline">Muted</span>
                </>
              )}
            </button>

            {useExternalRegLink && portal.registerUrl ? (
              <a
                href={portal.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => audioCtrl.playUi("tick")}
                className="font-mono-hud portal-label inline-flex min-h-[44px] items-center gap-1.5 border-b border-stellar/75 px-1 text-stellar transition hover:border-stellarlight hover:text-stellarlight"
              >
                <span>Register</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={handleRegisterClick}
                className="font-mono-hud portal-label inline-flex min-h-[44px] items-center gap-1.5 border-b border-stellar/75 px-1 text-stellar transition hover:border-stellarlight hover:text-stellarlight"
              >
                <span>Register</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Right-Edge Chapter Rail */}
      <nav
        aria-label="Portal chapters"
        className="pointer-events-auto fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-4 transition-opacity duration-300 md:flex"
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
                <span className="font-mono-hud pointer-events-none translate-x-1 whitespace-nowrap bg-[#050505] px-2.5 py-1 text-[11.5px] uppercase tracking-[0.14em] text-starlight/95 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100">
                  {ch.name}
                </span>
                <span
                  className={`portal-figure text-[11.5px] tracking-[0.14em] transition-colors ${
                    isCurrent ? "font-semibold text-stellar" : "text-starlight/45 group-hover:text-starlight/90"
                  }`}
                >
                  {ch.number}
                </span>
                <span
                  className={`block h-px transition-all duration-250 ${
                    isCurrent
                      ? "w-5 bg-[#E8B35A]"
                      : "w-2 bg-starlight/30 group-hover:w-3.5 group-hover:bg-starlight/75"
                  }`}
                />
              </button>
            )
          })}
        </div>
        <div className="mr-[1px] h-14 w-px overflow-hidden bg-starlight/15">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-top bg-[#E8B35A]/85"
            style={{ transform: "scaleY(0)" }}
          />
        </div>
      </nav>

      {/* Fixed Compact Viewport Stage */}
      <div
        className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-center overflow-hidden"
        style={{
          opacity: stageVisible ? 1 : 0,
          transition: "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <AnimatePresence initial={false}>
          {/* 01 OVERVIEW */}
          {activeBeat === chByIdx(0).id && (
            <motion.section
              key="stage-01"
              aria-label={chByIdx(0).name}
              initial={{ opacity: 0, y: enterY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
              transition={stageTransition}
              className="absolute inset-0 portal-scrim-hero portal-stage-scroll pointer-events-auto flex h-full w-full flex-col justify-end overflow-y-auto px-5 pb-[56px] pt-[66px] sm:px-10 md:overflow-hidden lg:px-16"
            >
              <div className="mx-auto w-full max-w-[1280px]">
                <span className="font-mono-hud portal-label portal-legible block text-stellar">
                  {portal.code} · {chByIdx(0).tag}
                </span>

                <div className="mt-1.5 overflow-hidden">
                  <motion.h1
                    initial={{ y: "100%" }}
                    animate={{ y: "0%" }}
                    transition={{ duration: scaledSec(0.34, liteMode), ease: MOTION_EASE.in }}
                    className="font-wordmark hero-wordmark-tone portal-hero-title font-bold uppercase"
                  >
                    {portal.title}
                  </motion.h1>
                </div>

                <p className="font-mono-hud portal-label portal-legible mt-2 text-starlight/85">
                  {portal.motto}
                </p>

                <p className="portal-body portal-legible mt-2.5 text-starlight/90">
                  {portal.heroLine}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-5">
                  {useExternalRegLink && portal.registerUrl ? (
                    <a
                      href={portal.registerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => audioCtrl.playUi("tick")}
                      className="font-mono-hud portal-label inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-stellarlight"
                    >
                      <span>Register Your Squad</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRegisterClick}
                      className="font-mono-hud portal-label inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-stellarlight"
                    >
                      <span>Register Your Squad</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => jumpToChapter(chByIdx(2).id)}
                    className="cinema-link font-mono-hud portal-label min-h-[44px]"
                  >
                    <span>Inspect Build Specs</span>
                    <ArrowDown className="h-4 w-4 text-stellar" />
                  </button>
                </div>

                <div className="relative mt-6">
                  {portal.flags.overviewWeighInGauge && (
                    <Suspense fallback={null}>
                      <WeighInGauge
                        weightKg={portal.weightLimitKg}
                        maxKg={portal.weightGaugeMaxKg}
                        active={stageVisible}
                        liteMode={liteMode}
                      />
                    </Suspense>
                  )}

                  <dl className="portal-hairline relative z-10 grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-4 lg:grid-cols-4">
                    {heroStats.map((st) => (
                      <div key={st.id} className="min-w-0">
                        <dt className="font-mono-hud portal-label text-starlight/70">{st.label}</dt>
                        <dd className="portal-hero-stat-value portal-legible mt-1 font-semibold">
                          {st.value}
                        </dd>
                        {st.subline && (
                          <dd className="portal-figure mt-0.5 text-[12px] text-starlight/75">
                            {st.subline}
                          </dd>
                        )}
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </motion.section>
          )}

          {/* 02 THE ARENA */}
          {activeBeat === chByIdx(1).id && (
            <motion.section
              key="stage-02"
              aria-label={chByIdx(1).name}
              initial={{ opacity: 0, y: enterY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
              transition={stageTransition}
              className="absolute inset-0 portal-scrim-bottom portal-stage-scroll pointer-events-auto flex h-full w-full flex-col justify-start md:justify-center overflow-y-auto px-5 pb-[64px] pt-[70px] sm:px-10 md:overflow-hidden lg:px-16"
            >
              <div className="mx-auto w-full max-w-[1160px]">
                <span className="font-mono-hud portal-label portal-legible block text-stellar">
                  {chByIdx(1).tag}
                </span>
                <h2 className="font-wordmark portal-chapter-title portal-legible mt-1.5 font-bold uppercase text-white">
                  {portal.interludeStatement.line1}
                </h2>
                <p className="portal-body portal-legible mt-1.5 text-starlight/90">
                  <strong className="font-semibold text-white">
                    {portal.interludeStatement.highlight1}
                  </strong>{" "}
                  {portal.interludeStatement.line2}{" "}
                  <strong className="font-semibold text-stellar">
                    {portal.interludeStatement.highlight2}
                  </strong>
                </p>

                {portal.flags.arenaDiagram && (
                  <div className="mt-5">
                    <Suspense fallback={null}>
                      <ArenaDiagram
                        zones={portal.arenaZones}
                        venue={liveVenue}
                        liteMode={liteMode}
                      />
                    </Suspense>
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {/* 03 BUILD SPECS */}
          {activeBeat === chByIdx(2).id && (
            <motion.section
              key="stage-03"
              aria-label={chByIdx(2).name}
              initial={{ opacity: 0, y: enterY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
              transition={stageTransition}
              className="absolute inset-0 portal-scrim-left portal-stage-scroll pointer-events-auto flex h-full w-full items-start md:items-center overflow-y-auto px-5 pb-[64px] pt-[70px] sm:px-10 md:overflow-hidden lg:px-16"
            >
              <div className="mx-auto w-full max-w-[1160px]">
                <span className="font-mono-hud portal-label portal-legible block text-stellar">
                  {chByIdx(2).tag}
                </span>
                <h2 className="font-wordmark portal-chapter-title portal-legible mt-1.5 font-bold uppercase text-white">
                  Built for impact.
                </h2>

                {portal.flags.buildSpecsVisuals ? (
                  <Suspense fallback={null}>
                    <BuildSpecsVisuals
                      keySpecFigures={portal.keySpecFigures}
                      allowed={portal.allowed}
                      prohibited={portal.prohibited}
                      spinDownSeconds={portal.spinDownSeconds}
                      liteMode={liteMode}
                    />
                  </Suspense>
                ) : (
                  <dl className="portal-hairline mt-4 divide-y divide-starlight/15 border-y">
                    {portal.specs.map((sp) => (
                      <div key={sp.label} className="portal-row py-2">
                        <strong className="text-white">{sp.label}:</strong> {sp.value}
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </motion.section>
          )}

          {/* 04 MATCH RULES */}
          {activeBeat === chByIdx(3).id && (
            <motion.section
              key="stage-04"
              aria-label={chByIdx(3).name}
              initial={{ opacity: 0, y: enterY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
              transition={stageTransition}
              className="absolute inset-0 portal-scrim-bottom portal-stage-scroll pointer-events-auto flex h-full w-full items-start md:items-center overflow-y-auto px-5 pb-[64px] pt-[70px] sm:px-10 md:overflow-hidden lg:px-16"
            >
              <div className="mx-auto w-full max-w-[1160px]">
                <span className="font-mono-hud portal-label portal-legible block text-stellar">
                  {chByIdx(3).tag}
                </span>
                <h2 className="font-wordmark portal-chapter-title portal-legible mt-1.5 font-bold uppercase text-white">
                  One survivor.
                </h2>

                {portal.flags.matchRulesBracket ? (
                  <Suspense fallback={null}>
                    <MatchBracketVisual
                      rules={portal.formatRules}
                      scrollProgress={chapterScrollProgress}
                      boutDurationLabel={portal.boutDurationLabel}
                      liteMode={liteMode}
                    />
                  </Suspense>
                ) : (
                  <ol className="portal-hairline mt-4 divide-y divide-starlight/15 border-y">
                    {portal.formatRules.map((r, i) => (
                      <li key={r.title} className="portal-row py-2.5">
                        <span className="mr-3 font-mono-hud text-stellar">0{i + 1}</span>
                        <strong className="text-white">{r.title}:</strong> {r.body}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </motion.section>
          )}

          {/* 05 COMBAT IMPACT */}
          {activeBeat === chByIdx(4).id && (
            <motion.section
              key="stage-05"
              aria-label={chByIdx(4).name}
              initial={{ opacity: 0, y: enterY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
              transition={stageTransition}
              className="absolute inset-0 portal-scrim-center flex h-full w-full flex-col items-center justify-end px-5 pb-[68px] pt-[66px] text-center sm:px-10"
            >
              <div className="w-full max-w-2xl">
                <span className="font-mono-hud portal-label portal-ember-text portal-legible block">
                  {chByIdx(4).tag}
                </span>
                <h2 className="font-wordmark portal-chapter-title portal-legible mt-2 font-bold uppercase text-white">
                  {portal.impactStatement.headline}
                </h2>
                <p className="portal-body portal-legible mx-auto mt-2 text-starlight/90">
                  {portal.impactStatement.subline}
                </p>

                <dl className="portal-hairline mx-auto mt-5 grid max-w-lg grid-cols-3 gap-4 border-t pt-3.5">
                  {portal.impactStatement.figures.map((fig) => (
                    <div key={fig.label}>
                      <dd className="portal-hero-stat-value portal-legible font-semibold text-white">
                        {fig.value}
                      </dd>
                      <dt className="font-mono-hud portal-label mt-0.5 text-starlight/70">
                        {fig.label}
                      </dt>
                    </div>
                  ))}
                </dl>
              </div>
            </motion.section>
          )}

          {/* 06 JUDGING & SAFETY */}
          {activeBeat === chByIdx(5).id && (
            <motion.section
              key="stage-06"
              aria-label={chByIdx(5).name}
              initial={{ opacity: 0, y: enterY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
              transition={stageTransition}
              className="absolute inset-0 portal-scrim-bottom portal-stage-scroll pointer-events-auto flex h-full w-full items-start md:items-center overflow-y-auto px-5 pb-[64px] pt-[70px] sm:px-10 md:overflow-hidden lg:px-16"
            >
              <div className="mx-auto w-full max-w-[1160px]">
                <span className="font-mono-hud portal-label portal-legible block text-stellar">
                  {chByIdx(5).tag}
                </span>
                <h2 className="font-wordmark portal-chapter-title portal-legible mt-1.5 font-bold uppercase text-white">
                  17-Point Decision.
                </h2>

                {portal.flags.judgingVisuals ? (
                  <Suspense fallback={null}>
                    <JudgingVisuals
                      judging={portal.judging}
                      totalPoints={portal.judgingTotalPoints}
                      judgingSummary={portal.judgingSummary}
                      safetyRuleItems={portal.safetyRuleItems}
                      penalties={portal.penalties}
                      liteMode={liteMode}
                    />
                  </Suspense>
                ) : (
                  <p className="portal-body mt-4 text-starlight/90">{portal.judgingSummary}</p>
                )}
              </div>
            </motion.section>
          )}

          {/* 07 SCHEDULE & ENTRY */}
          {activeBeat === chByIdx(6).id && (
            <motion.section
              key="stage-07"
              aria-label={chByIdx(6).name}
              initial={{ opacity: 0, y: enterY }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
              transition={stageTransition}
              className="absolute inset-0 portal-scrim-bottom portal-stage-scroll pointer-events-auto flex h-full w-full items-start md:items-center overflow-y-auto px-5 pb-[64px] pt-[70px] sm:px-10 md:overflow-hidden lg:px-16"
            >
              <Suspense fallback={null}>
                <ScheduleEntrySection
                  portal={portal}
                  chapterTag={chByIdx(6).tag}
                  liveVenue={liveVenue}
                  livePrize={livePrize}
                  liveFee={liveFee}
                  liveRulebook={liveRulebook}
                  validContacts={validContacts}
                  useExternalRegLink={useExternalRegLink}
                  onRegisterClick={handleRegisterClick}
                  onUiTick={() => audioCtrl.playUi("tick")}
                />
              </Suspense>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Fixed Minimal Bottom Bar (opaque dark tint, no GPU blur lag) */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-starlight/15 bg-[#050505]/90 transition-opacity duration-300"
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          opacity: stageVisible ? 1 : 0,
          pointerEvents: stageVisible ? "auto" : "none",
        }}
      >
        <div className="h-[1.5px] w-full overflow-hidden bg-starlight/10">
          <div
            ref={bottomBarRef}
            className="h-full w-full origin-left bg-[#E8B35A]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
        <div className="mx-auto flex h-11 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-10">
          <span className="font-mono-hud portal-label portal-figure text-starlight/90">
            <span className="text-stellar">{currentChapter.number}</span> / {totalChaptersStr} ·{" "}
            {currentChapter.name}
          </span>

          {activeBeat === chByIdx(chapters.length - 1).id ? (
            <button
              type="button"
              onClick={() => {
                audioCtrl.playUi("tick")
                navigateTo("/")
              }}
              className="font-mono-hud portal-label inline-flex min-h-[44px] items-center gap-1.5 text-stellar transition hover:text-stellarlight"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Orbit</span>
            </button>
          ) : (
            <span className="font-mono-hud portal-label hidden text-starlight/60 sm:inline">
              Scroll or ↑ / ↓ keys
            </span>
          )}

          <div className="hidden items-center sm:flex" role="navigation" aria-label="Chapter quick jumps">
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
                  className={`block h-1.5 transition-all duration-250 ${
                    idx === currentChapterIndex
                      ? "w-6 bg-[#E8B35A]"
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

      {/* Developer Debug Overlay (~ key, DEV only) */}
      {import.meta.env.DEV && debugOpen && (
        <aside
          aria-label="Portal debug overlay"
          className="fixed left-4 top-[64px] z-50 border border-stellar/50 bg-[#050505]/95 px-4 py-3 font-mono-hud text-[12px] text-starlight"
        >
          <div className="flex items-center justify-between gap-6 border-b border-starlight/15 pb-1.5 text-stellar">
            <span>PORTAL DEBUG (~)</span>
            <button
              type="button"
              onClick={() => setDebugOpen(false)}
              className="min-h-[32px] px-1 text-starlight/75 hover:text-white"
            >
              CLOSE (~)
            </button>
          </div>
          <dl className="portal-figure mt-2 space-y-1 text-[12px]">
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">FRAME</dt>
              <dd ref={debugFrameRef} className="text-white">
                001 / {String(portal.frameCount).padStart(3, "0")}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">CHAPTER</dt>
              <dd className="text-stellar">
                {currentChapter.number}/{totalChaptersStr} ({currentChapter.id})
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">AUDIO PEAK</dt>
              <dd ref={debugPeakRef} className="text-emerald-300">
                -60.0 dBFS
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">LIMITER</dt>
              <dd className="text-white">
                {portal.flags.audioLimiter ? "ON (-6dB / 20:1 / -1dBFS)" : "OFF"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">REG MODE</dt>
              <dd className="text-white">{portal.flags.registrationMode}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-starlight/60">LITE MODE</dt>
              <dd className="text-white">{liteMode ? "ON" : "OFF"}</dd>
            </div>
          </dl>
        </aside>
      )}

      {/* Contiguous Scroll-Track Runways */}
      <main aria-hidden="true" className="pointer-events-none relative z-10">
        {chapters.map((ch) => (
          <div
            key={ch.id}
            id={`portal-${ch.id}`}
            data-portal-beat={ch.id}
            data-portal-start={ch.startFrame}
            data-portal-end={ch.endFrame}
            style={{ height: ch.runway }}
          />
        ))}
      </main>

      {registerModalOpen && (
        <Suspense fallback={null}>
          <TeamRegistrationModal
            open={registerModalOpen}
            initialEventSlug={portal.slug}
            lockEvent
            onClose={() => setRegisterModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  )
}

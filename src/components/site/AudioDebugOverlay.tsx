import { useEffect, useRef, useState } from "react"
import { Check, Copy, Play, RotateCcw, Square, X } from "lucide-react"
import {
  exportBeatsTs,
  getBeatById,
  getBeatLimiterMode,
  getBeats,
  resetBeats,
  setBeatLimiterMode,
  updateBeatTiming,
  type BeatConfig,
  type BeatLimiterMode,
} from "@/config/beats"
import { getLatestFrameTelemetry, isPortraitViewport, type FrameTelemetry } from "@/lib/frames"
import { estimateContrastRatio, scrimFor } from "@/lib/frameLuma"
import { spaceAudio, type AudioDebugSnapshot, type CueId } from "@/lib/audio"

type TunerTab = "sync" | "beats" | "audio"

interface SimReport {
  speedPxPerSec: number
  limiterMode: BeatLimiterMode
  viewport: string
  totalDurationSec: number
  maxLagFrames: number
  maxLagSeconds: number
  outOfSyncEvents: number
  navClippedBlocks: number
  overlappingTextGroups: number
  minScrimAlpha: number
  minContrastRatio: number
  secondsPerBeat: Record<string, number>
}

export default function AudioDebugOverlay() {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<TunerTab>("sync")
  const [selectedBeatId, setSelectedBeatId] = useState<string>("plunge")
  const [followLiveBeat, setFollowLiveBeat] = useState(true)
  const [telemetry, setTelemetry] = useState<FrameTelemetry>(() => getLatestFrameTelemetry())
  const [beats, setBeats] = useState<readonly BeatConfig[]>(() => getBeats())
  const [limiterMode, setLimiterModeState] = useState<BeatLimiterMode>(() => getBeatLimiterMode())
  const [audioSnap, setAudioSnap] = useState<AudioDebugSnapshot>(() => spaceAudio.getDebugSnapshot())
  const [copiedWhat, setCopiedWhat] = useState<string | null>(null)

  const [simSpeed, setSimSpeed] = useState<number | null>(null)
  const [simProgress, setSimProgress] = useState(0)
  const [simReport, setSimReport] = useState<SimReport | null>(null)
  const simRafRef = useRef<number>(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return
      if (e.code === "Backquote" || e.key === "~" || e.key === "`") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    if (!open) return
    const id = window.setInterval(() => {
      const t = getLatestFrameTelemetry()
      setTelemetry(t)
      setBeats([...getBeats()])
      setLimiterModeState(getBeatLimiterMode())
      setAudioSnap(spaceAudio.getDebugSnapshot())
      if (followLiveBeat) {
        setSelectedBeatId(t.beatId)
      }
    }, 80)
    return () => window.clearInterval(id)
  }, [open, followLiveBeat])

  useEffect(() => {
    return () => {
      if (simRafRef.current) cancelAnimationFrame(simRafRef.current)
    }
  }, [])

  const stopSimulation = () => {
    if (simRafRef.current) {
      cancelAnimationFrame(simRafRef.current)
      simRafRef.current = 0
    }
    setSimSpeed(null)
  }

  const startSimulation = (speedPxPerSec: number) => {
    stopSimulation()
    setSimReport(null)
    setSimSpeed(speedPxPerSec)
    setSimProgress(0)

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    window.scrollTo({ top: 0, behavior: "auto" })

    const secondsPerBeat: Record<string, number> = {}
    let maxLagFrames = 0
    let maxLagSeconds = 0
    let outOfSyncEvents = 0
    let wasOutOfSync = false
    let navClippedBlocks = 0
    let overlappingTextGroups = 0
    let minScrimAlpha = 1
    let minContrastRatio = 21

    const headerEl = document.querySelector("header")
    const startedAt = performance.now()
    let prevMs = startedAt
    let scrollY = 0
    let settleTicks = 0
    let sampleCounter = 0

    const step = (now: number) => {
      const dtSec = Math.min(0.06, Math.max(0.004, (now - prevMs) / 1000))
      prevMs = now

      if (scrollY < maxScroll) {
        scrollY = Math.min(maxScroll, scrollY + speedPxPerSec * dtSec)
        window.scrollTo({ top: scrollY, behavior: "auto" })
        setSimProgress(scrollY / maxScroll)
      } else {
        settleTicks++
      }

      const t = getLatestFrameTelemetry()
      secondsPerBeat[t.beatId] = Number(((secondsPerBeat[t.beatId] ?? 0) + dtSec).toFixed(2))

      const absLag = Math.abs(t.lagFrames)
      if (absLag > maxLagFrames) {
        maxLagFrames = Number(absLag.toFixed(2))
        maxLagSeconds = Number(Math.abs(t.lagSeconds).toFixed(2))
      }

      if (t.outOfSync && !wasOutOfSync) {
        outOfSyncEvents++
        wasOutOfSync = true
      } else if (!t.outOfSync) {
        wasOutOfSync = false
      }

      // Sample DOM nav-clipping, overlapping text groups, scrim alpha & contrast every 4th rAF
      sampleCounter++
      if (sampleCounter % 4 === 0) {
        const navBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 64
        const visibleGroups = Array.from(
          document.querySelectorAll<HTMLElement>('[data-film-ready="true"]'),
        )
        if (visibleGroups.length > 1) {
          overlappingTextGroups = Math.max(overlappingTextGroups, visibleGroups.length - 1)
        }
        for (let i = 0; i < visibleGroups.length; i++) {
          const g = visibleGroups[i]
          const op = parseFloat(window.getComputedStyle(g).opacity || "0")
          if (op < 0.5) continue
          const heading = g.querySelector<HTMLElement>("h1, h2")
          if (heading) {
            const rect = heading.getBoundingClientRect()
            if (rect.height > 0 && rect.bottom > 0 && rect.top < navBottom - 2 && rect.top > -rect.height) {
              navClippedBlocks++
            }
          }
          const scVal = parseFloat(g.style.getPropertyValue("--scrim-a") || "0.48")
          if (!Number.isNaN(scVal) && scVal < minScrimAlpha) minScrimAlpha = scVal
        }

        const beat = getBeatById(t.beatId)
        const portrait = isPortraitViewport()
        const zone = beat ? (portrait ? beat.mobileSafeZone : beat.safeZone) : "center"
        const scrimA = scrimFor(t.displayedFrame, zone, portrait ? "portrait" : "landscape")
        if (scrimA < minScrimAlpha) minScrimAlpha = scrimA
        const cr = estimateContrastRatio(t.displayedFrame, zone, portrait ? "portrait" : "landscape")
        if (cr < minContrastRatio) minContrastRatio = cr
      }

      if (scrollY >= maxScroll && settleTicks >= 18) {
        simRafRef.current = 0
        setSimSpeed(null)
        setSimProgress(1)
        setSimReport({
          speedPxPerSec,
          limiterMode: getBeatLimiterMode(),
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          totalDurationSec: Number(((now - startedAt) / 1000).toFixed(2)),
          maxLagFrames,
          maxLagSeconds,
          outOfSyncEvents,
          navClippedBlocks,
          overlappingTextGroups,
          minScrimAlpha: Number(minScrimAlpha.toFixed(3)),
          minContrastRatio: Number(minContrastRatio.toFixed(2)),
          secondsPerBeat,
        })
        return
      }

      simRafRef.current = requestAnimationFrame(step)
    }

    simRafRef.current = requestAnimationFrame(step)
  }

  if (!open) return null

  const activeBeat = beats.find((b) => b.id === selectedBeatId) ?? beats[0]
  const activeCue = audioSnap.cues.find((c) => c.id === audioSnap.currentCueId) ?? audioSnap.cues[0]

  const nudgeBeat = (dDwell: number, dFps: number) => {
    updateBeatTiming(activeBeat.id, {
      minDwellMs: activeBeat.minDwellMs + dDwell,
      maxFrameRate: activeBeat.maxFrameRate + dFps,
    })
    setBeats([...getBeats()])
  }

  const toggleLimiterMode = (mode: BeatLimiterMode) => {
    setBeatLimiterMode(mode)
    setLimiterModeState(mode)
  }

  const nudgeCue = (id: CueId, ds: number, de: number) => {
    spaceAudio.updateCueLoop(id, ds, de)
    setAudioSnap(spaceAudio.getDebugSnapshot())
  }

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedWhat(label)
      window.setTimeout(() => setCopiedWhat(null), 1800)
    } catch {
      // ignore clipboard permissions
    }
  }

  const sectionsMatch = telemetry.activeSectionId === telemetry.footageSectionId
  const limiterColor =
    telemetry.limiterState === "LAG_CLAMPED"
      ? "text-[#E09A9E]"
      : telemetry.limiterState === "DWELL_HOLD"
        ? "text-[#E8B35A]"
        : telemetry.limiterState === "RATE_CAPPED"
          ? "text-[#8EC8FF]"
          : "text-starlight/85"

  const curBeatCfg = getBeatById(telemetry.beatId)
  const curPortrait = isPortraitViewport()
  const curZone = curBeatCfg ? (curPortrait ? curBeatCfg.mobileSafeZone : curBeatCfg.safeZone) : "center"
  const curScrim = scrimFor(telemetry.displayedFrame, curZone, curPortrait ? "portrait" : "landscape")
  const curContrast = estimateContrastRatio(telemetry.displayedFrame, curZone, curPortrait ? "portrait" : "landscape")

  return (
    <aside
      role="dialog"
      aria-label="Sync, Beat & Audio Debug Tuner"
      className="font-mono-hud fixed bottom-5 left-5 z-[95] max-h-[82dvh] w-[min(430px,calc(100vw-2.5rem))] overflow-y-auto border border-starlight/25 bg-[#050505]/96 p-4 text-[11px] text-starlight shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-starlight/[0.16] pb-2.5">
        <div className="flex items-center gap-3">
          {(["sync", "beats", "audio"] as TunerTab[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`uppercase tracking-[0.18em] ${
                tab === k
                  ? "border-b border-stellar pb-0.5 text-stellar"
                  : "text-starlight/60 hover:text-starlight"
              }`}
            >
              {k === "sync" ? "Sync (~)" : k}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            stopSimulation()
            setOpen(false)
          }}
          className="inline-flex items-center gap-1 text-starlight/75 hover:text-starlight"
        >
          <X className="h-3.5 w-3.5" /> Close
        </button>
      </div>

      {tab === "sync" ? (
        <>
          <div className="mt-3 flex items-center justify-between border-b border-starlight/[0.16] pb-3">
            <span className="uppercase tracking-[0.16em] text-starlight/70">Sync Invariant</span>
            {telemetry.outOfSync ? (
              <span className="bg-[#dc2626] px-2.5 py-0.5 font-semibold uppercase tracking-[0.16em] text-white">
                OUT OF SYNC ({(telemetry.outOfSyncDurationMs / 1000).toFixed(2)}s)
              </span>
            ) : (
              <span
                className={`border px-2 py-0.5 uppercase tracking-[0.14em] ${
                  sectionsMatch
                    ? "border-emerald-400/50 text-emerald-300"
                    : "border-stellar/60 text-stellar"
                }`}
              >
                {sectionsMatch ? "IN SYNC" : `CATCHING UP (${Math.round(telemetry.outOfSyncDurationMs)}ms)`}
              </span>
            )}
          </div>

          <dl className="mt-3 space-y-1.5 border-b border-starlight/[0.16] pb-3">
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Displayed / Target Frame</dt>
              <dd>
                {telemetry.displayedFrame.toFixed(1)} / {telemetry.targetFrame.toFixed(1)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Lag (frames / sec)</dt>
              <dd className={Math.abs(telemetry.lagFrames) > 10 ? "text-[#ff6b6b]" : "text-starlight"}>
                {telemetry.lagFrames >= 0 ? "+" : ""}
                {telemetry.lagFrames.toFixed(1)} f ({telemetry.lagSeconds >= 0 ? "+" : ""}
                {telemetry.lagSeconds.toFixed(2)}s)
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Active / Footage Section</dt>
              <dd className={sectionsMatch ? "text-emerald-300" : "text-stellar"}>
                {telemetry.activeSectionId} / {telemetry.footageSectionId}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Zone Scrim / Contrast</dt>
              <dd>
                {curZone} · a={curScrim.toFixed(2)} · {curContrast}:1
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <dt className="text-starlight/60">BEAT_LIMITER_MODE</dt>
              <dd className="flex gap-1">
                {(["off", "lag-clamped"] as BeatLimiterMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleLimiterMode(m)}
                    className={`border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] ${
                      limiterMode === m
                        ? "border-stellar bg-stellar/15 text-stellar"
                        : "border-starlight/25 text-starlight/65 hover:text-starlight"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </dd>
            </div>
          </dl>

          <div className="mt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="uppercase tracking-[0.16em] text-starlight/75">Simulate Scroll</span>
              {simSpeed !== null && (
                <button
                  type="button"
                  onClick={stopSimulation}
                  className="inline-flex items-center gap-1 border border-[#ff6b6b]/60 px-2 py-0.5 text-[10px] uppercase text-[#ff6b6b]"
                >
                  <Square className="h-2.5 w-2.5" /> Stop ({Math.round(simProgress * 100)}%)
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: "Relaxed", px: 600 },
                { label: "Normal", px: 1500 },
                { label: "Flick", px: 4000 },
              ].map((opt) => (
                <button
                  key={opt.px}
                  type="button"
                  disabled={simSpeed !== null}
                  onClick={() => startSimulation(opt.px)}
                  className={`flex flex-col items-center border px-2 py-1.5 text-[10px] uppercase tracking-[0.1em] transition ${
                    simSpeed === opt.px
                      ? "border-stellar bg-stellar/15 text-stellar"
                      : "border-starlight/25 text-starlight/85 hover:border-stellar hover:text-stellar disabled:opacity-45"
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <Play className="h-2.5 w-2.5" /> {opt.label}
                  </span>
                  <span className="text-[9px] text-starlight/60">{opt.px}px/s</span>
                </button>
              ))}
            </div>

            {simSpeed !== null && (
              <div className="mt-2 h-1 w-full overflow-hidden bg-starlight/15">
                <div
                  className="h-full origin-left bg-stellar"
                  style={{ transform: `scaleX(${simProgress.toFixed(3)})` }}
                />
              </div>
            )}

            {simReport && (
              <div className="mt-3 border border-starlight/20 bg-[#0b0b0e] p-2.5">
                <div className="flex items-center justify-between gap-2 pb-1.5">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-stellar">
                    {simReport.speedPxPerSec}px/s · {simReport.totalDurationSec}s
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText("sim", JSON.stringify(simReport, null, 2))}
                    className="inline-flex items-center gap-1 border border-stellar px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-stellar hover:bg-stellar hover:text-[#050505]"
                  >
                    {copiedWhat === "sim" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedWhat === "sim" ? "Copied JSON" : "Copy JSON"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 border-y border-starlight/15 py-1.5 text-[10px]">
                  <div>
                    Max Lag:{" "}
                    <strong className="text-white">
                      {simReport.maxLagFrames}f ({simReport.maxLagSeconds}s)
                    </strong>
                  </div>
                  <div>
                    OOS Events:{" "}
                    <strong
                      className={simReport.outOfSyncEvents === 0 ? "text-emerald-300" : "text-[#ff6b6b]"}
                    >
                      {simReport.outOfSyncEvents}
                    </strong>
                  </div>
                  <div>
                    Nav Clips:{" "}
                    <strong
                      className={simReport.navClippedBlocks === 0 ? "text-emerald-300" : "text-[#ff6b6b]"}
                    >
                      {simReport.navClippedBlocks}
                    </strong>
                  </div>
                  <div>
                    Overlaps:{" "}
                    <strong
                      className={simReport.overlappingTextGroups === 0 ? "text-emerald-300" : "text-[#ff6b6b]"}
                    >
                      {simReport.overlappingTextGroups}
                    </strong>
                  </div>
                  <div>
                    Min Scrim: <strong className="text-white">{simReport.minScrimAlpha}</strong>
                  </div>
                  <div>
                    Min Contrast: <strong className="text-emerald-300">{simReport.minContrastRatio}:1</strong>
                  </div>
                </div>

                <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] text-starlight/80">
                  {Object.entries(simReport.secondsPerBeat).map(([beatId, sec]) => (
                    <div key={beatId} className="flex justify-between">
                      <span className="truncate text-starlight/60">{beatId}</span>
                      <span>{sec.toFixed(2)}s</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      ) : tab === "beats" ? (
        <>
          <dl className="mt-3 space-y-1.5 border-b border-starlight/[0.16] pb-3">
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Current Beat</dt>
              <dd className="truncate text-stellar">{telemetry.beatLabel}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Displayed / Target Frame</dt>
              <dd>
                {telemetry.displayedFrame.toFixed(1)} / {telemetry.targetFrame.toFixed(1)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Limiter State</dt>
              <dd className={limiterColor}>
                {telemetry.limiterMode === "off" ? "OFF (direct ease)" : telemetry.limiterState}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Beat Dwell</dt>
              <dd>
                {(telemetry.beatElapsedMs / 1000).toFixed(2)}s /{" "}
                {(telemetry.beatMinDwellMs / 1000).toFixed(2)}s
              </dd>
            </div>
          </dl>

          <div className="mt-3 border-b border-starlight/[0.16] pb-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-starlight/65">Edit Beat: {activeBeat.id}</span>
              <button
                type="button"
                onClick={() => setFollowLiveBeat((v) => !v)}
                className="text-[10px] uppercase tracking-[0.14em] text-stellar underline underline-offset-2"
              >
                {followLiveBeat ? "Following Live" : "Pinned"}
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {beats.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setFollowLiveBeat(false)
                    setSelectedBeatId(b.id)
                  }}
                  className={`border px-1.5 py-0.5 text-[10px] uppercase tracking-[0.1em] ${
                    b.id === activeBeat.id
                      ? "border-stellar text-stellar"
                      : b.id === telemetry.beatId
                        ? "border-starlight/50 text-starlight"
                        : "border-starlight/20 text-starlight/60 hover:text-starlight"
                  }`}
                >
                  {b.id.replace("_", " ")}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-starlight/75">
                  minDwellMs: <strong className="text-white">{activeBeat.minDwellMs}ms</strong>
                </span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => nudgeBeat(-250, 0)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">-250</button>
                  <button type="button" onClick={() => nudgeBeat(250, 0)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">+250</button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-starlight/75">
                  maxFrameRate: <strong className="text-white">{activeBeat.maxFrameRate} fps</strong>
                </span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => nudgeBeat(0, -0.5)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">-0.5</button>
                  <button type="button" onClick={() => nudgeBeat(0, 0.5)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">+0.5</button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                resetBeats()
                setBeats([...getBeats()])
                setLimiterModeState(getBeatLimiterMode())
              }}
              className="inline-flex items-center gap-1 border border-starlight/25 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-starlight/75 hover:border-stellar hover:text-starlight"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>

            <button
              type="button"
              onClick={() => void copyText("beats", exportBeatsTs())}
              className="inline-flex items-center gap-1.5 border border-stellar px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-stellar hover:bg-stellar hover:text-[#050505]"
            >
              {copiedWhat === "beats" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedWhat === "beats" ? "Copied beats.ts" : "Copy beats.ts"}
            </button>
          </div>
        </>
      ) : (
        <>
          <dl className="mt-3 space-y-1.5 border-b border-starlight/[0.16] pb-3">
            <div className="flex justify-between">
              <dt className="text-starlight/60">Act</dt>
              <dd className="text-starlight">{audioSnap.currentAct}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-starlight/60">Cue / Mode</dt>
              <dd className="text-stellar">
                {audioSnap.currentCueId} {audioSnap.fallbackMode ? "(bgm fallback)" : "(cues)"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-starlight/60">RAM Buffers (max 2)</dt>
              <dd>{audioSnap.cachedCueIds.join(", ") || "none"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-starlight/60">Scroll Velocity</dt>
              <dd>{audioSnap.scrollVelocity.toFixed(2)} f/tick</dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <dt className="text-starlight/60">--beat</dt>
              <dd className="flex flex-1 items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden bg-starlight/15">
                  <div
                    className="h-full origin-left bg-stellar"
                    style={{ transform: `scaleX(${Math.min(1, audioSnap.beat).toFixed(3)})` }}
                  />
                </div>
                <span className="w-9 text-right">{audioSnap.beat.toFixed(2)}</span>
              </dd>
            </div>
          </dl>

          <div className="mt-3 border-b border-starlight/[0.16] pb-3">
            <div className="flex flex-wrap gap-1.5">
              {audioSnap.cues.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => spaceAudio.jumpToCueForDebug(c.id)}
                  className={`border px-2 py-1 text-[10px] uppercase tracking-[0.12em] ${
                    c.id === audioSnap.currentCueId
                      ? "border-stellar text-stellar"
                      : "border-starlight/20 text-starlight/65 hover:text-starlight"
                  }`}
                >
                  {c.id.split("_")[0]}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-starlight/70">loopStart: {activeCue.loopStart.toFixed(2)}s</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => nudgeCue(activeCue.id, -0.25, 0)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">-0.25</button>
                  <button type="button" onClick={() => nudgeCue(activeCue.id, 0.25, 0)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">+0.25</button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-starlight/70">loopEnd: {activeCue.loopEnd.toFixed(2)}s</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => nudgeCue(activeCue.id, 0, -0.25)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">-0.25</button>
                  <button type="button" onClick={() => nudgeCue(activeCue.id, 0, 0.25)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">+0.25</button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => spaceAudio.onPlunge()} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Plunge</button>
              <button type="button" onClick={() => spaceAudio.onLegacy()} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Legacy</button>
              <button type="button" onClick={() => spaceAudio.onHyperjump()} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Jump</button>
              <button type="button" onClick={() => spaceAudio.onImpact()} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Impact</button>
            </div>

            <button
              type="button"
              onClick={() => void copyText("cues", spaceAudio.getCuesJson())}
              className="inline-flex items-center gap-1.5 border border-stellar px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-stellar hover:bg-stellar hover:text-[#050505]"
            >
              {copiedWhat === "cues" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedWhat === "cues" ? "Copied" : "Copy cues.json"}
            </button>
          </div>
        </>
      )}
    </aside>
  )
}

import { useEffect, useState } from "react"
import { Check, Copy, RotateCcw, X } from "lucide-react"
import {
  exportBeatsTs,
  getBeats,
  resetBeats,
  updateBeatTiming,
  type BeatConfig,
} from "@/config/beats"
import { getLatestFrameTelemetry, type FrameTelemetry } from "@/lib/frames"
import { spaceAudio, type AudioDebugSnapshot, type CueId } from "@/lib/audio"

type TunerTab = "beats" | "audio"

export default function AudioDebugOverlay() {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<TunerTab>("beats")
  const [selectedBeatId, setSelectedBeatId] = useState<string>("plunge")
  const [followLiveBeat, setFollowLiveBeat] = useState(true)
  const [telemetry, setTelemetry] = useState<FrameTelemetry>(() => getLatestFrameTelemetry())
  const [beats, setBeats] = useState<readonly BeatConfig[]>(() => getBeats())
  const [audioSnap, setAudioSnap] = useState<AudioDebugSnapshot>(() => spaceAudio.getDebugSnapshot())
  const [copiedWhat, setCopiedWhat] = useState<string | null>(null)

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
      setAudioSnap(spaceAudio.getDebugSnapshot())
      if (followLiveBeat) {
        setSelectedBeatId(t.beatId)
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [open, followLiveBeat])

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

  const limiterColor =
    telemetry.limiterState === "DWELL_HOLD"
      ? "text-[#E8B35A]"
      : telemetry.limiterState === "RATE_CAPPED"
        ? "text-[#8EC8FF]"
        : telemetry.limiterState === "SKIPPED"
          ? "text-[#E09A9E]"
          : "text-starlight/80"

  return (
    <aside
      role="dialog"
      aria-label="Beat & Audio Debug Tuner"
      className="font-mono-hud fixed bottom-5 left-5 z-[95] w-[min(410px,calc(100vw-2.5rem))] border border-starlight/25 bg-[#050505]/96 p-4 text-[11px] text-starlight shadow-2xl"
    >
      {/* Header + Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-starlight/[0.16] pb-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTab("beats")}
            className={`uppercase tracking-[0.18em] ${
              tab === "beats" ? "border-b border-stellar pb-0.5 text-stellar" : "text-starlight/60 hover:text-starlight"
            }`}
          >
            Beats (~)
          </button>
          <button
            type="button"
            onClick={() => setTab("audio")}
            className={`uppercase tracking-[0.18em] ${
              tab === "audio" ? "border-b border-stellar pb-0.5 text-stellar" : "text-starlight/60 hover:text-starlight"
            }`}
          >
            Audio
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-1 text-starlight/75 hover:text-starlight"
        >
          <X className="h-3.5 w-3.5" /> Close
        </button>
      </div>

      {tab === "beats" ? (
        <>
          {/* Live Beat & Limiter Readout */}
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
              <dd className={limiterColor}>{telemetry.limiterState}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-starlight/60">Beat Dwell</dt>
              <dd>
                {(telemetry.beatElapsedMs / 1000).toFixed(2)}s /{" "}
                {(telemetry.beatMinDwellMs / 1000).toFixed(2)}s
              </dd>
            </div>
          </dl>

          {/* Beat Selector Chips */}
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

            {/* Live minDwellMs & maxFrameRate Controls */}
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

          {/* Export beats.ts + Reset */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                resetBeats()
                setBeats([...getBeats()])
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

import { useEffect, useState } from "react"
import { Copy, Check, X } from "lucide-react"
import { spaceAudio, type AudioDebugSnapshot, type CueId } from "@/lib/audio"

/**
 * Live Audio & Cue Tuning Overlay — toggle anytime with the `~` (Backquote) key.
 * Shows current act, cue, decoded buffer count (<=2), scroll velocity, --beat meter,
 * live loopStart/loopEnd nudging, SFX triggers, and one-click cues.json export.
 */
export default function AudioDebugOverlay() {
  const [open, setOpen] = useState(false)
  const [snap, setSnap] = useState<AudioDebugSnapshot>(() => spaceAudio.getDebugSnapshot())
  const [copied, setCopied] = useState(false)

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
      setSnap(spaceAudio.getDebugSnapshot())
    }, 100)
    return () => window.clearInterval(id)
  }, [open])

  if (!open) return null

  const activeCue = snap.cues.find((c) => c.id === snap.currentCueId) ?? snap.cues[0]

  const nudge = (id: CueId, ds: number, de: number) => {
    spaceAudio.updateCueLoop(id, ds, de)
    setSnap(spaceAudio.getDebugSnapshot())
  }

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(spaceAudio.getCuesJson())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard restrictions
    }
  }

  return (
    <aside
      role="dialog"
      aria-label="Audio Cue Debugger"
      className="font-mono-hud fixed bottom-5 left-5 z-[95] w-[min(370px,calc(100vw-2.5rem))] border border-starlight/25 bg-[#050505]/96 p-4 text-[11px] text-starlight shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-starlight/16 pb-2.5">
        <span className="uppercase tracking-[0.22em] text-stellar">Audio Tuner (~)</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-1 text-starlight/70 hover:text-starlight"
        >
          <X className="h-3.5 w-3.5" /> Close
        </button>
      </div>

      {/* Live Telemetry */}
      <dl className="mt-3 space-y-1.5 border-b border-starlight/16 pb-3">
        <div className="flex justify-between">
          <dt className="text-starlight/55">Act</dt>
          <dd className="text-starlight">{snap.currentAct}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-starlight/55">Cue / Mode</dt>
          <dd className="text-stellar">
            {snap.currentCueId} {snap.fallbackMode ? "(bgm fallback)" : "(cues)"}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-starlight/55">RAM Buffers (max 2)</dt>
          <dd>{snap.cachedCueIds.join(", ") || "none"}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-starlight/55">Scroll Velocity</dt>
          <dd>{snap.scrollVelocity.toFixed(2)} f/tick</dd>
        </div>
        <div className="flex items-center justify-between gap-3 pt-1">
          <dt className="text-starlight/55">--beat</dt>
          <dd className="flex flex-1 items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden bg-starlight/15">
              <div
                className="h-full origin-left bg-stellar"
                style={{ transform: `scaleX(${Math.min(1, snap.beat).toFixed(3)})` }}
              />
            </div>
            <span className="w-9 text-right">{snap.beat.toFixed(2)}</span>
          </dd>
        </div>
      </dl>

      {/* Live Cue Selector & Loop Nudging */}
      <div className="mt-3 border-b border-starlight/16 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {snap.cues.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => spaceAudio.jumpToCueForDebug(c.id)}
              className={`border px-2 py-1 text-[10px] uppercase tracking-[0.12em] ${
                c.id === snap.currentCueId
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
            <span className="text-starlight/65">loopStart: {activeCue.loopStart.toFixed(2)}s</span>
            <div className="flex gap-1">
              <button type="button" onClick={() => nudge(activeCue.id, -0.25, 0)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">-0.25</button>
              <button type="button" onClick={() => nudge(activeCue.id, 0.25, 0)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">+0.25</button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-starlight/65">loopEnd: {activeCue.loopEnd.toFixed(2)}s</span>
            <div className="flex gap-1">
              <button type="button" onClick={() => nudge(activeCue.id, 0, -0.25)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">-0.25</button>
              <button type="button" onClick={() => nudge(activeCue.id, 0, 0.25)} className="border border-starlight/25 px-2 py-0.5 hover:border-stellar">+0.25</button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick SFX Test Row + Copy cues.json */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          <button type="button" onClick={() => spaceAudio.onLegacy()} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Legacy</button>
          <button type="button" onClick={() => spaceAudio.onHyperjump()} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Jump</button>
          <button type="button" onClick={() => spaceAudio.onImpact()} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Impact</button>
          <button type="button" onClick={() => spaceAudio.onUi("swish")} className="border border-starlight/20 px-2 py-1 text-[10px] hover:border-stellar">Swish</button>
        </div>

        <button
          type="button"
          onClick={() => void copyJson()}
          className="inline-flex items-center gap-1.5 border border-stellar px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-stellar hover:bg-stellar hover:text-[#050505]"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy cues.json"}
        </button>
      </div>
    </aside>
  )
}
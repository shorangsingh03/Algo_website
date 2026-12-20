// ALGORHYTHM 2027 — Cue-Based Score, Scroll-Reactive Mix, Synthesized SFX & Beat Analyzer
// Master GainNode (0.9) -> DynamicsCompressor (-18 dB, ratio 3, 10ms/200ms) -> destination
// Separate musicBus & sfxBus; holds at most 2 decoded AudioBuffers in memory; HTMLAudio fallback.

import { MEDIA_CONFIG } from "@/config/media"

export type CueId =
  | "singularity"
  | "plunge_hyperjump"
  | "observation"
  | "rising"
  | "impact"
  | "finale"

export interface AudioCue {
  id: CueId
  act: string
  file: string
  loopStart: number
  loopEnd: number
}

export interface AudioDebugSnapshot {
  playing: boolean
  fallbackMode: boolean
  currentAct: string
  currentCueId: CueId
  cachedCueIds: CueId[]
  scrollVelocity: number
  beat: number
  cues: AudioCue[]
}

const DEFAULT_CUES: AudioCue[] = [
  { id: "singularity", act: "I · Singularity", file: "/audio/cues/cue1_singularity.mp3", loopStart: 0.8, loopEnd: 24.2 },
  { id: "plunge_hyperjump", act: "II-III · Plunge & Jump", file: "/audio/cues/cue2_plunge_hyperjump.mp3", loopStart: 0.8, loopEnd: 29.2 },
  { id: "observation", act: "IV · Observation Deck", file: "/audio/cues/cue3_observation.mp3", loopStart: 0.8, loopEnd: 29.2 },
  { id: "rising", act: "IV-V · Rising Tension", file: "/audio/cues/cue4_rising.mp3", loopStart: 0.8, loopEnd: 24.2 },
  { id: "impact", act: "V · Core Impact", file: "/audio/cues/cue5_impact.mp3", loopStart: 0.8, loopEnd: 29.2 },
  { id: "finale", act: "VI · New Horizon", file: "/audio/cues/cue6_finale.mp3", loopStart: 0.8, loopEnd: 27.2 },
]

// Maps 424-frame playhead to the 6 musical cues
function cueForFrame(frame: number): CueId {
  if (frame < 108) return "singularity"
  if (frame < 216) return "plunge_hyperjump"
  if (frame < 276) return "observation"
  if (frame < 296) return "rising"
  if (frame < 354) return "impact"
  return "finale"
}

function makeEqualPowerCurves(steps = 64) {
  const fadeIn = new Float32Array(steps)
  const fadeOut = new Float32Array(steps)
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1)
    fadeIn[i] = Math.sin(t * Math.PI * 0.5)
    fadeOut[i] = Math.cos(t * Math.PI * 0.5)
  }
  return { fadeIn, fadeOut }
}

const CROSSFADE_SEC = 1.2
const CURVES = makeEqualPowerCurves(64)

type Listener = (playing: boolean) => void

class SpaceAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
  private musicBus: GainNode | null = null
  private musicFilter: BiquadFilterNode | null = null
  private musicDuck: GainNode | null = null
  private sfxBus: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private reverbConvolver: ConvolverNode | null = null
  private freqBins: Uint8Array<ArrayBuffer> | null = null

  // Cue state (max 2 decoded AudioBuffers in memory at any time)
  private cues: AudioCue[] = DEFAULT_CUES.map((c) => ({ ...c }))
  private cuesManifestLoaded = false
  private rawCache = new Map<CueId, ArrayBuffer>()
  private decodedCache = new Map<CueId, AudioBuffer>()
  private inflight = new Map<CueId, Promise<AudioBuffer | null>>()

  private activeCueId: CueId = "singularity"
  private activeSource: AudioBufferSourceNode | null = null
  private activeCueGain: GainNode | null = null

  // Fallback HTMLAudioElement if cues/decode fail
  private fallbackEl: HTMLAudioElement | null = null
  private fallbackSource: MediaElementAudioSourceNode | null = null
  private fallbackMode = false

  // Playback, mix & beat state
  private playing = false
  private muted = false
  private liteMode = false
  private resumeOnVisible = false
  private visibilityBound = false
  private listeners = new Set<Listener>()

  private lastFrame = 0
  private scrollVelocity = 0
  private duckUntilMs = 0

  // Beat analyzer state (written to --beat at <=30 Hz)
  private beatRaf = 0
  private lastBeatWriteMs = 0
  private lastBeatTickMs = 0
  private smoothBeat = 0
  private eqBands: [number, number, number, number] = [0.18, 0.22, 0.2, 0.16]

  // SFX throttles (prevent stacking during fast scroll)
  private sfxLastMs = {
    ignite: 0,
    legacy: 0,
    hyperjump: 0,
    impact: 0,
    ui: 0,
    swish: 0,
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn)
    fn(this.playing && !this.muted)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private emit() {
    const active = this.playing && !this.muted
    for (const fn of this.listeners) fn(active)
  }

  setLiteMode(lite: boolean) {
    this.liteMode = lite
    if (lite) {
      this.smoothBeat = 0
      this.eqBands = [0.25, 0.25, 0.25, 0.25]
      if (typeof document !== "undefined") {
        document.documentElement.style.setProperty("--beat", "0")
      }
      this.stopBeatLoop()
    } else if (this.playing && !this.muted) {
      this.startBeatLoop()
    }
  }

  /** Prefetch cues.json + raw bytes of cue 1 behind the astrolabe (no AudioContext yet -> iOS safe) */
  async preloadFirstCue() {
    if (typeof window === "undefined") return
    await this.loadCuesManifest()
    const first = this.getCue("singularity")
    if (!first || this.rawCache.has(first.id)) return
    try {
      const res = await fetch(first.file)
      if (res.ok) {
        this.rawCache.set(first.id, await res.arrayBuffer())
      }
    } catch {
      // fallback handled seamlessly at playback time
    }
  }

  private async loadCuesManifest() {
    if (this.cuesManifestLoaded) return
    this.cuesManifestLoaded = true
    try {
      const res = await fetch("/audio/cues/cues.json")
      if (!res.ok) return
      const data = (await res.json()) as AudioCue[]
      if (Array.isArray(data) && data.length > 0) {
        this.cues = data
      }
    } catch {
      // keep DEFAULT_CUES
    }
  }

  private getCue(id: CueId): AudioCue {
    return this.cues.find((c) => c.id === id) ?? this.cues[0]
  }

  private getNextCueId(id: CueId): CueId | null {
    const idx = this.cues.findIndex((c) => c.id === id)
    if (idx < 0 || idx >= this.cues.length - 1) return null
    return this.cues[idx + 1].id
  }

  private bindVisibility() {
    if (this.visibilityBound || typeof document === "undefined") return
    this.visibilityBound = true
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (this.playing) {
          this.resumeOnVisible = true
          this.stopBeatLoop()
          if (this.fallbackMode) this.fallbackEl?.pause()
          void this.ctx?.suspend()
        }
      } else if (this.resumeOnVisible && this.playing && !this.muted) {
        this.resumeOnVisible = false
        void this.ctx?.resume()
        if (this.fallbackMode) void this.fallbackEl?.play().catch(() => {})
        if (!this.liteMode) this.startBeatLoop()
      }
    })
  }

  /** Synchronously creates & resumes AudioContext inside user click handler (iOS Safari safe) */
  private ensureGraphSync(): AudioContext | null {
    if (typeof window === "undefined") return null
    this.bindVisibility()

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null

      const ctx = new AudioCtx()

      // Master compressor -> destination
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -18
      comp.knee.value = 12
      comp.ratio.value = 3
      comp.attack.value = 0.01
      comp.release.value = 0.2

      // Master gain (0.9)
      const master = ctx.createGain()
      master.gain.value = 0.9

      // Music bus -> lowpass -> duck -> analyser -> master
      const musicBus = ctx.createGain()
      musicBus.gain.value = 0.0001

      const musicFilter = ctx.createBiquadFilter()
      musicFilter.type = "lowpass"
      musicFilter.frequency.value = 2600
      musicFilter.Q.value = 0.65

      const musicDuck = ctx.createGain()
      musicDuck.gain.value = 1.0

      const analyser = ctx.createAnalyser()
      analyser.fftSize = 1024
      analyser.smoothingTimeConstant = 0.55

      // SFX bus -> master
      const sfxBus = ctx.createGain()
      sfxBus.gain.value = 0.85

      musicBus.connect(musicFilter)
      musicFilter.connect(musicDuck)
      musicDuck.connect(analyser)
      analyser.connect(master)

      sfxBus.connect(master)
      master.connect(comp)
      comp.connect(ctx.destination)

      this.ctx = ctx
      this.compressor = comp
      this.masterGain = master
      this.musicBus = musicBus
      this.musicFilter = musicFilter
      this.musicDuck = musicDuck
      this.sfxBus = sfxBus
      this.analyser = analyser
      this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume()
    }
    return this.ctx
  }

  /** Procedurally generated stereo reverb impulse for impact SFX (zero file download) */
  private getReverb(ctx: AudioContext): ConvolverNode {
    if (this.reverbConvolver) return this.reverbConvolver
    const duration = 2.1
    const length = Math.floor(ctx.sampleRate * duration)
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch)
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.8)
        data[i] = (Math.random() * 2 - 1) * decay
      }
    }
    const convolver = ctx.createConvolver()
    convolver.buffer = impulse
    this.reverbConvolver = convolver
    return convolver
  }

  /** Strict max-2 decoded AudioBuffer cache eviction */
  private enforceBufferLimit(keepA: CueId, keepB: CueId | null) {
    for (const id of [...this.decodedCache.keys()]) {
      if (id !== keepA && id !== keepB) {
        this.decodedCache.delete(id)
      }
    }
    for (const id of [...this.rawCache.keys()]) {
      if (id !== keepA && id !== keepB) {
        this.rawCache.delete(id)
      }
    }
  }

  private async loadAndDecodeCue(id: CueId): Promise<AudioBuffer | null> {
    const cached = this.decodedCache.get(id)
    if (cached) return cached

    const pending = this.inflight.get(id)
    if (pending) return pending

    const ctx = this.ctx
    if (!ctx) return null

    const cue = this.getCue(id)
    const task = (async () => {
      try {
        let raw = this.rawCache.get(id)
        if (!raw) {
          const res = await fetch(cue.file)
          if (!res.ok) return null
          raw = await res.arrayBuffer()
        }
        // Slice copy so decodeAudioData detaching the buffer never breaks retries
        const decoded = await ctx.decodeAudioData(raw.slice(0))
        this.rawCache.delete(id)
        this.decodedCache.set(id, decoded)
        this.enforceBufferLimit(this.activeCueId, this.getNextCueId(this.activeCueId))
        return decoded
      } catch {
        return null
      } finally {
        this.inflight.delete(id)
      }
    })()

    this.inflight.set(id, task)
    return task
  }

  private startFallbackBgm(fadeSec = 0.6) {
    const ctx = this.ctx
    if (!ctx || !this.musicBus) return
    this.fallbackMode = true

    if (!this.fallbackEl) {
      const el = new Audio(MEDIA_CONFIG.audio.masterTrackUrl)
      el.loop = true
      el.preload = "auto"
      el.crossOrigin = "anonymous"
      this.fallbackEl = el
      try {
        this.fallbackSource = ctx.createMediaElementSource(el)
        this.fallbackSource.connect(this.musicBus)
      } catch {
        // already connected or unsupported
      }
    }

    const now = ctx.currentTime
    this.musicBus.gain.cancelScheduledValues(now)
    this.musicBus.gain.setValueAtTime(Math.max(0.0001, this.musicBus.gain.value), now)
    this.musicBus.gain.linearRampToValueAtTime(0.86, now + fadeSec)
    void this.fallbackEl.play().catch(() => {})
  }

  private async transitionToCue(id: CueId, fadeSec = CROSSFADE_SEC, forceRestart = false) {
    if (!this.ctx || !this.musicBus) return
    if (!forceRestart && this.activeCueId === id && this.activeSource) return

    this.activeCueId = id
    const nextId = this.getNextCueId(id)
    this.enforceBufferLimit(id, nextId)

    const buffer = await this.loadAndDecodeCue(id)
    if (!buffer || !this.ctx || !this.musicBus) {
      // Cue file missing or decode failed -> seamless fallback to single bgm.mp3
      if (!this.activeSource && !this.fallbackMode) {
        this.startFallbackBgm(0.6)
      }
      return
    }

    // Abort if user already scrolled to another cue while decoding
    if (this.activeCueId !== id || !this.playing || this.muted) return

    // Shut down fallback element if a real cue succeeded
    if (this.fallbackMode && this.fallbackEl) {
      this.fallbackEl.pause()
      this.fallbackMode = false
    }

    const ctx = this.ctx
    const now = ctx.currentTime
    const cue = this.getCue(id)

    const safeStart = Math.max(0, Math.min(cue.loopStart, Math.max(0, buffer.duration - 1)))
    const safeEnd = Math.max(safeStart + 1, Math.min(cue.loopEnd, buffer.duration))

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopStart = safeStart
    source.loopEnd = safeEnd

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    if (fadeSec >= 0.15) {
      gain.gain.setValueCurveAtTime(CURVES.fadeIn, now, fadeSec)
    } else {
      gain.gain.linearRampToValueAtTime(1, now + 0.05)
    }

    source.connect(gain)
    gain.connect(this.musicBus)
    source.start(now, safeStart)

    // Equal-power fade-out of previous cue
    const prevSource = this.activeSource
    const prevGain = this.activeCueGain
    if (prevSource && prevGain) {
      prevGain.gain.cancelScheduledValues(now)
      prevGain.gain.setValueCurveAtTime(CURVES.fadeOut, now, fadeSec)
      window.setTimeout(() => {
        try {
          prevSource.stop()
          prevSource.disconnect()
          prevGain.disconnect()
        } catch {
          // already stopped
        }
      }, Math.ceil((fadeSec + 0.12) * 1000))
    }

    this.activeSource = source
    this.activeCueGain = gain

    // Bring musicBus up cleanly on first launch
    this.musicBus.gain.cancelScheduledValues(now)
    this.musicBus.gain.setTargetAtTime(0.86, now, 0.25)

    // Lazy-preload strictly the NEXT cue in the background (max 2 decoded buffers)
    if (nextId && !this.decodedCache.has(nextId)) {
      void this.loadAndDecodeCue(nextId)
    }
  }

  /**
   * HOOK 1: Called synchronously inside ENTER click handler.
   * Zero silence gap: resumes AudioContext immediately, fires 45 Hz ignition sub-boom,
   * and fades in Cue 1 over 0.6s (iOS Safari safe).
   */
  onIgnite(withAudio = true) {
    if (!withAudio) {
      this.muted = true
      this.playing = false
      this.emit()
      return
    }

    const ctx = this.ensureGraphSync()
    if (!ctx || !this.musicBus || !this.masterGain) return

    this.muted = false
    this.playing = true

    const now = ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(0.9, now, 0.04)

    // Immediate ignition hit at t=0 (eliminates any 2-second dead gap!)
    this.fireIgnitionSubBoom()

    // Start Cue 1 with 0.6s fade-in right away
    void this.loadCuesManifest().then(() => {
      void this.transitionToCue("singularity", 0.6, true)
    })

    if (!this.liteMode) this.startBeatLoop()
    this.emit()
  }

  /** Backward-compatible play/pause/toggle for Nav Sound control */
  async play(): Promise<boolean> {
    const ctx = this.ensureGraphSync()
    if (!ctx || !this.masterGain) return false
    this.muted = false
    this.playing = true
    const now = ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(0.9, now, 0.15)
    if (this.fallbackMode && this.fallbackEl) {
      await this.fallbackEl.play().catch(() => {})
    } else if (!this.activeSource) {
      await this.loadCuesManifest()
      await this.transitionToCue(this.activeCueId, 0.6, true)
    }
    if (!this.liteMode) this.startBeatLoop()
    this.emit()
    return true
  }

  pause() {
    this.muted = true
    this.resumeOnVisible = false
    this.stopBeatLoop()
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12)
      window.setTimeout(() => {
        if (this.muted) {
          if (this.fallbackMode) this.fallbackEl?.pause()
          void this.ctx?.suspend()
        }
      }, 360)
    } else {
      this.fallbackEl?.pause()
    }
    this.emit()
  }

  async toggle(): Promise<boolean> {
    if (this.playing && !this.muted) {
      this.pause()
      return false
    }
    return this.play()
  }

  /** Scroll-reactive mix: lowpass 400Hz->12kHz, act swells, legacy ducking, finale soften */
  syncScroll(frame: number, velocity: number) {
    this.scrollVelocity = velocity

    if (!this.playing || this.muted || !this.ctx || !this.musicFilter || !this.musicBus || !this.musicDuck) {
      this.lastFrame = frame
      return
    }

    const now = this.ctx.currentTime
    const desiredCue = cueForFrame(frame)
    if (desiredCue !== this.activeCueId && !this.fallbackMode) {
      void this.transitionToCue(desiredCue, CROSSFADE_SEC, false)
    }

    // Lowpass opens cleanly with scroll velocity (400 Hz calm -> 12 kHz peak motion/beats)
    const inPlunge = frame >= 112 && frame <= 142
    const inHyperjump = frame >= 176 && frame <= 216
    const inImpact = frame >= 294 && frame <= 328
    const inFinale = frame >= 374
    const inPeak = inPlunge || inHyperjump || inImpact

    const velNorm = Math.min(1, velocity / 6.5)
    const baseCutoff = inPeak ? 5400 : inFinale ? 1100 : 1650
    const targetCutoff = Math.min(12000, Math.max(400, baseCutoff + velNorm * 9200))
    this.musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.18)

    // Gain swells on plunge / hyperjump / impact, softens in finale
    const targetMusicGain = inPeak ? 1.05 : inFinale ? 0.62 : 0.84
    this.musicBus.gain.setTargetAtTime(targetMusicGain, now, 0.28)

    // Smooth duck recovery when legacy riser ends
    const duckTarget = performance.now() < this.duckUntilMs ? 0.6 : 1.0
    this.musicDuck.gain.setTargetAtTime(duckTarget, now, 0.16)

    // Velocity-gated automatic scroll cues (never fire when scrubbing wildly at >14 frames/tick)
    const steadyScroll = velocity > 0.05 && velocity < 14
    if (steadyScroll) {
      if (this.lastFrame < 116 && frame >= 116) {
        this.playRiser(1.6, 0.18)
      }
      if (this.lastFrame < 178 && frame >= 178) {
        this.onHyperjump()
      }
      if (this.lastFrame < 299 && frame >= 299) {
        this.onImpact()
      }
    }

    this.lastFrame = frame
  }

  // ==================== SYNTHESIZED SFX (SFX BUS, ZERO DOWNLOADS) ====================

  private canFireSfx(key: keyof SpaceAudioEngine["sfxLastMs"], cooldownMs: number): boolean {
    if (!this.playing || this.muted || !this.ctx || !this.sfxBus) return false
    const now = performance.now()
    if (now - this.sfxLastMs[key] < cooldownMs) return false
    this.sfxLastMs[key] = now
    return true
  }

  /** 1. Ignition sub-boom: 45 Hz sine + filtered noise burst, 1.8s decay */
  private fireIgnitionSubBoom() {
    if (!this.canFireSfx("ignite", 1500) || !this.ctx || !this.sfxBus) return
    const ctx = this.ctx
    const now = ctx.currentTime

    // 45 Hz deep sub sine with subtle pitch drop
    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = "sine"
    sub.frequency.setValueAtTime(52, now)
    sub.frequency.exponentialRampToValueAtTime(45, now + 0.25)
    sub.frequency.exponentialRampToValueAtTime(32, now + 1.8)
    subGain.gain.setValueAtTime(0.0001, now)
    subGain.gain.linearRampToValueAtTime(0.62, now + 0.04)
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8)
    sub.connect(subGain)
    subGain.connect(this.sfxBus)
    sub.start(now)
    sub.stop(now + 1.85)

    // Filtered noise burst (airlock/thruster pressure release)
    const len = Math.floor(ctx.sampleRate * 1.8)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.55))
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    const lp = ctx.createBiquadFilter()
    lp.type = "lowpass"
    lp.frequency.setValueAtTime(1600, now)
    lp.frequency.exponentialRampToValueAtTime(160, now + 1.7)
    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.001, now)
    nGain.gain.linearRampToValueAtTime(0.32, now + 0.05)
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8)
    noise.connect(lp)
    lp.connect(nGain)
    nGain.connect(this.sfxBus)
    noise.start(now)
  }

  /** 2. Bandpass noise riser (200 Hz -> 6 kHz, 2s) */
  private playRiser(durationSec = 2.0, peakGain = 0.24) {
    if (!this.ctx || !this.sfxBus || !this.playing || this.muted) return
    const ctx = this.ctx
    const now = ctx.currentTime
    const len = Math.floor(ctx.sampleRate * durationSec)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1

    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = "bandpass"
    bp.Q.value = 2.6
    bp.frequency.setValueAtTime(200, now)
    bp.frequency.exponentialRampToValueAtTime(6000, now + durationSec)

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(peakGain, now + durationSec * 0.86)
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

    src.connect(bp)
    bp.connect(g)
    g.connect(this.sfxBus)
    src.start(now)
    src.stop(now + durationSec + 0.05)
  }

  /** HOOK 2: Legacy title card — ducks music ~40%, triggers soft swell riser + boom on "CONTINUES." */
  onLegacy() {
    if (!this.canFireSfx("legacy", 5500) || !this.ctx || !this.sfxBus) return
    const ctx = this.ctx
    const now = ctx.currentTime

    // Duck music ~40% under the riser
    this.duckUntilMs = performance.now() + 2300
    if (this.musicDuck) {
      this.musicDuck.gain.setTargetAtTime(0.6, now, 0.14)
    }

    // Soft 2.0s riser swell
    this.playRiser(2.0, 0.2)

    // Timed cinema boom hitting right as "THE LEGACY CONTINUES." locks & sweeps gold (+0.55s)
    const hitAt = now + 0.55
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(72, hitAt)
    osc.frequency.exponentialRampToValueAtTime(34, hitAt + 1.3)
    g.gain.setValueAtTime(0.0001, hitAt)
    g.gain.linearRampToValueAtTime(0.48, hitAt + 0.04)
    g.gain.exponentialRampToValueAtTime(0.0001, hitAt + 1.4)
    osc.connect(g)
    g.connect(this.sfxBus)
    osc.start(hitAt)
    osc.stop(hitAt + 1.45)
  }

  /** HOOK 3: Hyperjump whoosh */
  onHyperjump() {
    if (!this.canFireSfx("hyperjump", 4500) || !this.ctx || !this.sfxBus) return
    const ctx = this.ctx
    const now = ctx.currentTime
    const len = Math.floor(ctx.sampleRate * 1.15)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45))
    }

    const src = ctx.createBufferSource()
    src.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = "bandpass"
    bp.Q.value = 1.6
    bp.frequency.setValueAtTime(220, now)
    bp.frequency.exponentialRampToValueAtTime(4200, now + 0.36)
    bp.frequency.exponentialRampToValueAtTime(260, now + 1.1)

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(0.36, now + 0.14)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.12)

    src.connect(bp)
    bp.connect(g)
    g.connect(this.sfxBus)
    src.start(now)
  }

  /** HOOK 4: Impact — low boom + crisp crack + procedural ConvolverNode reverb */
  onImpact() {
    if (!this.canFireSfx("impact", 5000) || !this.ctx || !this.sfxBus) return
    const ctx = this.ctx
    const now = ctx.currentTime

    // Low tectonic boom
    const boom = ctx.createOscillator()
    const bGain = ctx.createGain()
    boom.type = "triangle"
    boom.frequency.setValueAtTime(84, now)
    boom.frequency.exponentialRampToValueAtTime(26, now + 1.4)
    bGain.gain.setValueAtTime(0.0001, now)
    bGain.gain.linearRampToValueAtTime(0.58, now + 0.02)
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55)
    boom.connect(bGain)
    bGain.connect(this.sfxBus)
    boom.start(now)
    boom.stop(now + 1.6)

    // High-energy transient crack -> dry + procedural reverb wet tail
    const crackLen = Math.floor(ctx.sampleRate * 0.22)
    const crackBuf = ctx.createBuffer(1, crackLen, ctx.sampleRate)
    const data = crackBuf.getChannelData(0)
    for (let i = 0; i < crackLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.04))
    }
    const crack = ctx.createBufferSource()
    crack.buffer = crackBuf
    const hp = ctx.createBiquadFilter()
    hp.type = "highpass"
    hp.frequency.value = 900

    const dryGain = ctx.createGain()
    dryGain.gain.value = 0.28

    const wetGain = ctx.createGain()
    wetGain.gain.value = 0.36

    const reverb = this.getReverb(ctx)

    crack.connect(hp)
    hp.connect(dryGain)
    dryGain.connect(this.sfxBus)
    hp.connect(reverb)
    reverb.connect(wetGain)
    wetGain.connect(this.sfxBus)
    crack.start(now)
  }

  /** HOOK 5: UI tick (~1.2 kHz at -30 dB) and poster-rotate swish */
  onUi(kind: "tick" | "swish" = "tick") {
    if (!this.ctx || !this.sfxBus) return
    if (kind === "swish") {
      if (!this.canFireSfx("swish", 110)) return
      const ctx = this.ctx
      const now = ctx.currentTime
      const len = Math.floor(ctx.sampleRate * 0.16)
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const ch = buf.getChannelData(0)
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI)
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      const bp = ctx.createBiquadFilter()
      bp.type = "bandpass"
      bp.Q.value = 1.8
      bp.frequency.setValueAtTime(520, now)
      bp.frequency.exponentialRampToValueAtTime(1900, now + 0.15)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.075, now)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      src.connect(bp)
      bp.connect(g)
      g.connect(this.sfxBus)
      src.start(now)
      return
    }

    if (!this.canFireSfx("ui", 65)) return
    const ctx = this.ctx
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(1200, now)
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.032)
    // -30 dB linear amplitude = 10^(-30/20) ~= 0.0316
    g.gain.setValueAtTime(0.0316, now)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.042)
    osc.connect(g)
    g.connect(this.sfxBus)
    osc.start(now)
    osc.stop(now + 0.048)
  }

  // Compatibility aliases so existing components keep working seamlessly
  playChirp(_freq?: number) {
    void _freq
    this.onUi("tick")
  }
  playHyperjumpWhoosh() {
    this.onHyperjump()
  }

  // ==================== BEAT-REACTIVE ANALYZER (<= 30 Hz, OFF IN LITE MODE) ====================

  private startBeatLoop() {
    if (this.beatRaf || this.liteMode || typeof window === "undefined") return
    this.lastBeatTickMs = performance.now()

    const tick = (now: number) => {
      if (!this.playing || this.muted || this.liteMode || document.hidden) {
        this.beatRaf = 0
        return
      }

      // Cap update rate to <= 30 Hz (33.3 ms)
      if (now - this.lastBeatWriteMs >= 33 && this.analyser && this.freqBins && this.ctx) {
        const dt = Math.min(100, Math.max(16, now - this.lastBeatTickMs))
        this.lastBeatTickMs = now
        this.lastBeatWriteMs = now

        this.analyser.getByteFrequencyData(this.freqBins)

        // Low-band energy strictly under 200 Hz
        const binHz = this.ctx.sampleRate / this.analyser.fftSize
        const maxLowBin = Math.max(1, Math.min(this.freqBins.length - 1, Math.ceil(200 / binHz)))
        let lowSum = 0
        for (let i = 0; i <= maxLowBin; i++) lowSum += this.freqBins[i]
        const rawLow = Math.min(1, (lowSum / ((maxLowBin + 1) * 255)) * 1.45)

        // Asymmetric smoothing: attack 40 ms, release 250 ms
        const tau = rawLow > this.smoothBeat ? 40 : 250
        const alpha = 1 - Math.exp(-dt / tau)
        this.smoothBeat += (rawLow - this.smoothBeat) * alpha

        document.documentElement.style.setProperty("--beat", this.smoothBeat.toFixed(3))

        // 4 real frequency bands for the Nav equalizer (sub-200, 200-600, 600-2k, 2k-6k)
        const bandAvg = (loHz: number, hiHz: number) => {
          const a = Math.max(0, Math.floor(loHz / binHz))
          const b = Math.min(this.freqBins!.length - 1, Math.ceil(hiHz / binHz))
          let s = 0
          for (let k = a; k <= b; k++) s += this.freqBins![k]
          return Math.max(0.14, Math.min(1, (s / (Math.max(1, b - a + 1) * 255)) * 1.4))
        }
        this.eqBands = [
          bandAvg(30, 200),
          bandAvg(200, 600),
          bandAvg(600, 2000),
          bandAvg(2000, 6000),
        ]
      }

      this.beatRaf = requestAnimationFrame(tick)
    }

    this.beatRaf = requestAnimationFrame(tick)
  }

  private stopBeatLoop() {
    if (this.beatRaf) {
      cancelAnimationFrame(this.beatRaf)
      this.beatRaf = 0
    }
  }

  getBeat(): number {
    return this.smoothBeat
  }

  getEqBands(): [number, number, number, number] {
    return this.eqBands
  }

  // ==================== DEBUG OVERLAY API (~ KEY) ====================

  updateCueLoop(id: CueId, deltaStart: number, deltaEnd: number) {
    const idx = this.cues.findIndex((c) => c.id === id)
    if (idx < 0) return
    const c = this.cues[idx]
    const nextStart = Math.max(0, Number((c.loopStart + deltaStart).toFixed(2)))
    const nextEnd = Math.max(nextStart + 1, Number((c.loopEnd + deltaEnd).toFixed(2)))
    this.cues[idx] = { ...c, loopStart: nextStart, loopEnd: nextEnd }

    if (id === this.activeCueId && this.activeSource) {
      const dur = this.activeSource.buffer?.duration ?? nextEnd
      this.activeSource.loopStart = Math.min(nextStart, Math.max(0, dur - 1))
      this.activeSource.loopEnd = Math.min(nextEnd, dur)
    }
  }

  jumpToCueForDebug(id: CueId) {
    if (!this.playing || this.muted) {
      void this.play().then(() => void this.transitionToCue(id, 0.4, true))
      return
    }
    void this.transitionToCue(id, 0.4, true)
  }

  getCuesJson(): string {
    return JSON.stringify(this.cues, null, 2)
  }

  getDebugSnapshot(): AudioDebugSnapshot {
    const current = this.getCue(this.activeCueId)
    return {
      playing: this.playing && !this.muted,
      fallbackMode: this.fallbackMode,
      currentAct: current.act,
      currentCueId: current.id,
      cachedCueIds: [...this.decodedCache.keys()],
      scrollVelocity: this.scrollVelocity,
      beat: this.smoothBeat,
      cues: this.cues,
    }
  }
}

export const spaceAudio = new SpaceAudioEngine()
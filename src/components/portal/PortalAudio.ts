// Broadcast Audio Engine scoped to an Event Portal.
// Includes: per-chapter ambience layer, cooldown-gated Web Audio SFX (servo, spin-up, impact, crowd),
// music bus ducking under SFX, DynamicsCompressorNode master limiter <= -1 dBFS, and tab-hidden auto-pause.

export interface PortalAudioOptions {
  useLimiter?: boolean
  enableChapterSfx?: boolean
}

export type PortalSfxKind = "servo" | "spinup" | "impact" | "crowd"

const CEILING_MINUS_1_DBFS = 0.891 // 10^(-1 / 20)

const CHAPTER_AMBIENCE_PROFILE: Record<string, { freq: number; q: number; level: number }> = {
  overview: { freq: 72, q: 1.8, level: 0.032 },
  "the-arena": { freq: 88, q: 2.2, level: 0.036 },
  "build-specs": { freq: 112, q: 3.0, level: 0.038 },
  "match-rules": { freq: 96, q: 2.4, level: 0.035 },
  "combat-impact": { freq: 64, q: 1.4, level: 0.042 },
  "judging-safety": { freq: 82, q: 2.6, level: 0.03 },
  "schedule-entry": { freq: 76, q: 2.0, level: 0.028 },
}

const CHAPTER_ENTRY_SFX: Record<string, PortalSfxKind> = {
  "the-arena": "servo",
  "build-specs": "spinup",
  "match-rules": "crowd",
  "combat-impact": "impact",
  "judging-safety": "servo",
  "schedule-entry": "crowd",
}

export class PortalAudioController {
  private audio: HTMLAudioElement | null = null
  private ctx: AudioContext | null = null
  private mediaSource: MediaElementAudioSourceNode | null = null
  private musicGain: GainNode | null = null
  private musicDuckGain: GainNode | null = null
  private ambienceOsc: OscillatorNode | null = null
  private ambienceFilter: BiquadFilterNode | null = null
  private ambienceGain: GainNode | null = null
  private sfxGain: GainNode | null = null
  private masterBus: GainNode | null = null
  private limiter: DynamicsCompressorNode | null = null
  private ceilingGain: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private peakBuffer: Float32Array<ArrayBuffer> | null = null

  private useLimiter: boolean
  private enableChapterSfx: boolean
  private playing = false
  private pausedByVisibility = false
  private fadeTimer = 0
  private fadeDelayTimer = 0
  private fadeDoneTimer = 0
  private baseMusicGain = 0.28
  private scrollBoost = 0
  private boostRaf = 0
  private lastPeakDb = -60
  private sfxCooldowns = new Map<PortalSfxKind, number>()
  private listeners = new Set<(playing: boolean) => void>()
  private visHandler: (() => void) | null = null

  constructor(private src: string, options: PortalAudioOptions = {}) {
    this.useLimiter = options.useLimiter ?? true
    this.enableChapterSfx = options.enableChapterSfx ?? true

    if (typeof document !== "undefined") {
      this.visHandler = () => {
        if (document.hidden) {
          if (this.playing) {
            this.pausedByVisibility = true
            this.audio?.pause()
            if (this.ctx && this.ctx.state === "running") {
              void this.ctx.suspend().catch(() => {})
            }
          }
        } else if (this.pausedByVisibility) {
          this.pausedByVisibility = false
          if (this.playing) {
            if (this.ctx && this.ctx.state === "suspended") {
              void this.ctx.resume().catch(() => {})
            }
            void this.audio?.play().catch(() => {})
          }
        }
      }
      document.addEventListener("visibilitychange", this.visHandler)
    }
  }

  private notify() {
    for (const fn of this.listeners) fn(this.playing)
  }

  subscribe(fn: (playing: boolean) => void): () => void {
    this.listeners.add(fn)
    fn(this.playing)
    return () => {
      this.listeners.delete(fn)
    }
  }

  isPlaying(): boolean {
    return this.playing
  }

  getPeakDbfs(): number {
    if (!this.analyser || !this.peakBuffer || !this.playing) return -60
    this.analyser.getFloatTimeDomainData(this.peakBuffer)
    let peak = 0
    for (let i = 0; i < this.peakBuffer.length; i++) {
      const a = Math.abs(this.peakBuffer[i])
      if (a > peak) peak = a
    }
    const db = peak > 0.0001 ? 20 * Math.log10(peak) : -60
    this.lastPeakDb = Math.max(-60, Math.min(0, db))
    return this.lastPeakDb
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioCtx) return null
        const ctx = new AudioCtx()
        this.ctx = ctx

        const masterBus = ctx.createGain()
        masterBus.gain.setValueAtTime(1.0, ctx.currentTime)
        this.masterBus = masterBus

        // Music chain: mediaSource -> musicGain -> musicDuckGain -> masterBus
        const musicDuckGain = ctx.createGain()
        musicDuckGain.gain.setValueAtTime(1.0, ctx.currentTime)
        musicDuckGain.connect(masterBus)
        this.musicDuckGain = musicDuckGain

        const musicGain = ctx.createGain()
        musicGain.gain.setValueAtTime(0, ctx.currentTime)
        musicGain.connect(musicDuckGain)
        this.musicGain = musicGain

        // SFX bus
        const sfxGain = ctx.createGain()
        sfxGain.gain.setValueAtTime(0.42, ctx.currentTime)
        sfxGain.connect(masterBus)
        this.sfxGain = sfxGain

        // Subtle per-chapter ambience drone (starts at 0 until play)
        if (this.enableChapterSfx) {
          const ambOsc = ctx.createOscillator()
          const ambFilter = ctx.createBiquadFilter()
          const ambGain = ctx.createGain()
          ambOsc.type = "sawtooth"
          ambOsc.frequency.setValueAtTime(55, ctx.currentTime)
          ambFilter.type = "lowpass"
          ambFilter.frequency.setValueAtTime(76, ctx.currentTime)
          ambFilter.Q.setValueAtTime(2.0, ctx.currentTime)
          ambGain.gain.setValueAtTime(0, ctx.currentTime)
          ambOsc.connect(ambFilter).connect(ambGain).connect(masterBus)
          ambOsc.start()
          this.ambienceOsc = ambOsc
          this.ambienceFilter = ambFilter
          this.ambienceGain = ambGain
        }

        // Master Limiter (-6 dB threshold, 0 knee, 20:1 ratio, 3ms attack, 120ms release) + -1 dBFS ceiling
        const ceiling = ctx.createGain()
        ceiling.gain.setValueAtTime(CEILING_MINUS_1_DBFS, ctx.currentTime)
        this.ceilingGain = ceiling

        const analyser = ctx.createAnalyser()
        analyser.fftSize = 256
        this.analyser = analyser
        this.peakBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4))

        if (this.useLimiter && typeof ctx.createDynamicsCompressor === "function") {
          const comp = ctx.createDynamicsCompressor()
          comp.threshold.setValueAtTime(-6, ctx.currentTime)
          comp.knee.setValueAtTime(0, ctx.currentTime)
          comp.ratio.setValueAtTime(20, ctx.currentTime)
          comp.attack.setValueAtTime(0.003, ctx.currentTime)
          comp.release.setValueAtTime(0.12, ctx.currentTime)
          this.limiter = comp

          masterBus.connect(comp)
          comp.connect(ceiling)
        } else {
          masterBus.connect(ceiling)
        }

        ceiling.connect(analyser)
        analyser.connect(ctx.destination)
      }

      if (this.ctx.state === "suspended" && !document.hidden) {
        void this.ctx.resume()
      }
      return this.ctx
    } catch {
      return null
    }
  }

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      const el = new Audio(this.src)
      el.crossOrigin = "anonymous"
      el.loop = true
      el.preload = "auto"
      el.volume = 0.28
      this.audio = el
    }
    return this.audio
  }

  private attachMediaToBus(el: HTMLAudioElement) {
    if (this.mediaSource) return
    const ctx = this.ensureContext()
    if (!ctx || !this.musicGain) return
    try {
      el.volume = 1
      this.mediaSource = ctx.createMediaElementSource(el)
      this.mediaSource.connect(this.musicGain)
    } catch {
      el.volume = this.baseMusicGain
    }
  }

  preload() {
    this.ensureAudio()
  }

  /** Smoothly ducks the music bus underneath an SFX event (-5 dB) then recovers */
  private duckMusic(holdSec = 0.35, depth = 0.56) {
    if (!this.ctx || !this.musicDuckGain) return
    const now = this.ctx.currentTime
    this.musicDuckGain.gain.cancelScheduledValues(now)
    this.musicDuckGain.gain.setValueAtTime(this.musicDuckGain.gain.value, now)
    this.musicDuckGain.gain.linearRampToValueAtTime(depth, now + 0.04)
    this.musicDuckGain.gain.setValueAtTime(depth, now + 0.04 + holdSec)
    this.musicDuckGain.gain.linearRampToValueAtTime(1.0, now + 0.04 + holdSec + 0.38)
  }

  private clearFadeTimers() {
    if (this.fadeTimer) {
      window.clearInterval(this.fadeTimer)
      this.fadeTimer = 0
    }
    if (this.fadeDelayTimer) {
      window.clearTimeout(this.fadeDelayTimer)
      this.fadeDelayTimer = 0
    }
    if (this.fadeDoneTimer) {
      window.clearTimeout(this.fadeDoneTimer)
      this.fadeDoneTimer = 0
    }
  }

  private setMusicLevel(target: number, durationMs = 600, delayMs = 0, onDone?: () => void) {
    this.clearFadeTimers()
    const clampedTarget = Math.max(0, Math.min(0.4, target))

    if (this.ctx && this.musicGain && this.mediaSource) {
      const now = this.ctx.currentTime
      const startAt = now + delayMs / 1000
      const endAt = startAt + Math.max(0.03, durationMs / 1000)
      this.musicGain.gain.cancelScheduledValues(now)
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, startAt)
      this.musicGain.gain.linearRampToValueAtTime(clampedTarget, endAt)
      if (onDone) {
        this.fadeDoneTimer = window.setTimeout(() => {
          this.fadeDoneTimer = 0
          onDone()
        }, delayMs + durationMs + 20)
      }
      return
    }

    const el = this.audio
    if (!el) {
      onDone?.()
      return
    }
    const begin = () => {
      this.fadeDelayTimer = 0
      const start = el.volume
      const steps = Math.max(1, Math.round(durationMs / 28))
      let step = 0
      this.fadeTimer = window.setInterval(() => {
        step++
        const t = Math.min(1, step / steps)
        el.volume = Math.max(0, Math.min(0.4, start + (clampedTarget - start) * t))
        if (t >= 1) {
          window.clearInterval(this.fadeTimer)
          this.fadeTimer = 0
          onDone?.()
        }
      }, 28)
    }
    if (delayMs > 0) this.fadeDelayTimer = window.setTimeout(begin, delayMs)
    else begin()
  }

  /** Shifts subtle per-chapter ambience filter & triggers chapter-entry SFX with cooldown */
  onChapterEnter(chapterId: string) {
    if (!this.playing || !this.enableChapterSfx || document.hidden) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const profile = CHAPTER_AMBIENCE_PROFILE[chapterId] ?? CHAPTER_AMBIENCE_PROFILE.overview
    if (this.ambienceFilter && this.ambienceGain) {
      const now = ctx.currentTime
      this.ambienceFilter.frequency.setTargetAtTime(profile.freq, now, 0.25)
      this.ambienceFilter.Q.setTargetAtTime(profile.q, now, 0.25)
      this.ambienceGain.gain.setTargetAtTime(profile.level, now, 0.28)
    }

    const sfx = CHAPTER_ENTRY_SFX[chapterId]
    if (sfx) {
      this.playSfx(sfx)
    }
  }

  /** Cooldown-gated synthesized broadcast SFX (servo, weapon spin-up, impact thud, crowd swell) */
  playSfx(kind: PortalSfxKind) {
    if (!this.playing || !this.enableChapterSfx || document.hidden) return
    const nowMs = performance.now()
    const cooldownMs = kind === "impact" ? 1800 : 1500
    const prev = this.sfxCooldowns.get(kind) ?? 0
    if (nowMs - prev < cooldownMs) return
    this.sfxCooldowns.set(kind, nowMs)

    if (kind === "impact") {
      this.playImpact()
      return
    }

    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    if (kind === "servo") {
      // Mechanical servo whirr (modulated triangle sweep)
      this.duckMusic(0.24, 0.72)
      const osc = ctx.createOscillator()
      const mod = ctx.createOscillator()
      const modGain = ctx.createGain()
      const bp = ctx.createBiquadFilter()
      const g = ctx.createGain()

      osc.type = "triangle"
      osc.frequency.setValueAtTime(260, now)
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.14)
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.34)

      mod.type = "sine"
      mod.frequency.setValueAtTime(28, now)
      modGain.gain.setValueAtTime(22, now)
      mod.connect(modGain).connect(osc.frequency)

      bp.type = "bandpass"
      bp.frequency.setValueAtTime(680, now)
      bp.Q.setValueAtTime(2.6, now)

      g.gain.setValueAtTime(0.001, now)
      g.gain.linearRampToValueAtTime(0.11, now + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.36)

      osc.connect(bp).connect(g).connect(this.sfxGain)
      osc.start(now)
      mod.start(now)
      osc.stop(now + 0.38)
      mod.stop(now + 0.38)
    } else if (kind === "spinup") {
      // Weapon spin-up: rising sawtooth through sweeping lowpass
      this.duckMusic(0.45, 0.62)
      const osc = ctx.createOscillator()
      const lp = ctx.createBiquadFilter()
      const g = ctx.createGain()

      osc.type = "sawtooth"
      osc.frequency.setValueAtTime(85, now)
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.56)

      lp.type = "lowpass"
      lp.frequency.setValueAtTime(220, now)
      lp.frequency.exponentialRampToValueAtTime(1600, now + 0.54)
      lp.Q.setValueAtTime(3.2, now)

      g.gain.setValueAtTime(0.001, now)
      g.gain.linearRampToValueAtTime(0.13, now + 0.12)
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.62)

      osc.connect(lp).connect(g).connect(this.sfxGain)
      osc.start(now)
      osc.stop(now + 0.64)
    } else if (kind === "crowd") {
      // Short arena crowd swell (bandpass-filtered warm noise burst)
      this.duckMusic(0.4, 0.68)
      const dur = 0.68
      const len = Math.floor(ctx.sampleRate * dur)
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      let b0 = 0
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1
        b0 = 0.96 * b0 + white * 0.04
        const env = Math.sin((i / len) * Math.PI)
        data[i] = b0 * 2.8 * env
      }
      const src = ctx.createBufferSource()
      src.buffer = buf

      const bp = ctx.createBiquadFilter()
      bp.type = "bandpass"
      bp.frequency.setValueAtTime(520, now)
      bp.frequency.linearRampToValueAtTime(840, now + dur * 0.5)
      bp.frequency.linearRampToValueAtTime(460, now + dur)
      bp.Q.setValueAtTime(1.1, now)

      const g = ctx.createGain()
      g.gain.setValueAtTime(0.001, now)
      g.gain.linearRampToValueAtTime(0.18, now + 0.22)
      g.gain.exponentialRampToValueAtTime(0.001, now + dur)

      src.connect(bp).connect(g).connect(this.sfxGain)
      src.start(now)
    }
  }

  /** Crisp heavy hydraulic brake + steel lock thud as the walking robot comes to a dead stop */
  playWalkStopLock() {
    if (!this.playing || document.hidden) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    this.duckMusic(0.28, 0.65)
    const now = ctx.currentTime

    // Low mechanical footplant / hydraulic lock thud
    const sub = ctx.createOscillator()
    const sGain = ctx.createGain()
    sub.type = "sine"
    sub.frequency.setValueAtTime(86, now)
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.34)
    sGain.gain.setValueAtTime(0.001, now)
    sGain.gain.linearRampToValueAtTime(0.24, now + 0.02)
    sGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.38)
    sub.connect(sGain).connect(this.sfxGain)
    sub.start(now)
    sub.stop(now + 0.42)

    // Metallic servo latch click
    const latch = ctx.createOscillator()
    const lGain = ctx.createGain()
    const bp = ctx.createBiquadFilter()
    latch.type = "triangle"
    latch.frequency.setValueAtTime(760, now + 0.03)
    latch.frequency.exponentialRampToValueAtTime(280, now + 0.16)
    bp.type = "bandpass"
    bp.frequency.setValueAtTime(1250, now + 0.03)
    bp.Q.setValueAtTime(3.2, now + 0.03)
    lGain.gain.setValueAtTime(0.09, now + 0.03)
    lGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18)
    latch.connect(bp).connect(lGain).connect(this.sfxGain)
    latch.start(now + 0.03)
    latch.stop(now + 0.2)
  }

  /** Controlled sub-bass + metallic latch on arena entry */
  playIgnition() {
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(98, now)
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.65)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.22, now + 0.045)
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.76)
    osc.connect(gain).connect(this.sfxGain)
    osc.start(now)
    osc.stop(now + 0.8)

    const metal = ctx.createOscillator()
    const mGain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    metal.type = "triangle"
    metal.frequency.setValueAtTime(620, now)
    metal.frequency.exponentialRampToValueAtTime(220, now + 0.25)
    filter.type = "bandpass"
    filter.frequency.setValueAtTime(1080, now)
    filter.Q.setValueAtTime(4, now)
    mGain.gain.setValueAtTime(0.1, now)
    mGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.27)
    metal.connect(filter).connect(mGain).connect(this.sfxGain)
    metal.start(now)
    metal.stop(now + 0.29)
  }

  /** Controlled impact thud + spark burst on Chapter 05 */
  playImpact() {
    if (!this.playing) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    this.duckMusic(0.38, 0.54)
    const now = ctx.currentTime

    const sub = ctx.createOscillator()
    const sGain = ctx.createGain()
    sub.type = "sine"
    sub.frequency.setValueAtTime(74, now)
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.38)
    sGain.gain.setValueAtTime(0.22, now)
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44)
    sub.connect(sGain).connect(this.sfxGain)
    sub.start(now)
    sub.stop(now + 0.48)

    const bufLen = Math.floor(ctx.sampleRate * 0.19)
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28))
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = "bandpass"
    bp.frequency.setValueAtTime(1800, now)
    bp.Q.setValueAtTime(1.8, now)
    const nGain = ctx.createGain()
    nGain.gain.setValueAtTime(0.085, now)
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19)
    noise.connect(bp).connect(nGain).connect(this.sfxGain)
    noise.start(now)
  }

  playUi(kind: "tick" | "swish" = "tick") {
    if (!this.playing) return
    const ctx = this.ensureContext()
    if (!ctx || !this.sfxGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    if (kind === "tick") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(960, now)
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045)
      g.gain.setValueAtTime(0.048, now)
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.05)
      osc.connect(g).connect(this.sfxGain)
      osc.start(now)
      osc.stop(now + 0.055)
    } else {
      osc.type = "triangle"
      osc.frequency.setValueAtTime(240, now)
      osc.frequency.exponentialRampToValueAtTime(500, now + 0.085)
      g.gain.setValueAtTime(0.042, now)
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.095)
      osc.connect(g).connect(this.sfxGain)
      osc.start(now)
      osc.stop(now + 0.1)
    }
  }

  syncScrollVelocity(velocity: number) {
    if (!this.playing || !this.audio) return
    const targetBoost = Math.min(0.09, Math.abs(velocity) * 0.028)
    if (targetBoost > this.scrollBoost) {
      this.scrollBoost = targetBoost
    }
    if (!this.boostRaf) {
      const decay = () => {
        if (!this.playing || !this.audio) {
          this.boostRaf = 0
          return
        }
        this.scrollBoost *= 0.92
        const level = Math.min(0.36, this.baseMusicGain + this.scrollBoost)
        if (this.ctx && this.musicGain && this.mediaSource) {
          this.musicGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.08)
        } else if (!this.fadeTimer) {
          this.audio.volume = level
        }
        if (this.scrollBoost > 0.004) {
          this.boostRaf = requestAnimationFrame(decay)
        } else {
          this.scrollBoost = 0
          if (this.ctx && this.musicGain && this.mediaSource) {
            this.musicGain.gain.setTargetAtTime(this.baseMusicGain, this.ctx.currentTime, 0.08)
          } else if (!this.fadeTimer) {
            this.audio.volume = this.baseMusicGain
          }
          this.boostRaf = 0
        }
      }
      this.boostRaf = requestAnimationFrame(decay)
    }
  }

  getEqBands(nowMs: number): [number, number, number, number] {
    if (!this.playing) return [0.2, 0.2, 0.2, 0.2]
    const t = nowMs * 0.0065
    const energy = 0.65 + Math.min(0.35, this.scrollBoost * 2.4)
    return [
      Math.max(0.22, (0.45 + 0.42 * Math.abs(Math.sin(t * 1.1))) * energy),
      Math.max(0.25, (0.55 + 0.42 * Math.abs(Math.sin(t * 1.65 + 1.1))) * energy),
      Math.max(0.22, (0.48 + 0.44 * Math.abs(Math.sin(t * 1.35 + 2.3))) * energy),
      Math.max(0.2, (0.38 + 0.42 * Math.abs(Math.sin(t * 1.9 + 0.5))) * energy),
    ]
  }

  async play(withIgnition = false): Promise<boolean> {
    this.clearFadeTimers()
    const el = this.ensureAudio()
    this.attachMediaToBus(el)
    if (withIgnition) this.playIgnition()
    try {
      await el.play()
      this.playing = true
      this.pausedByVisibility = false
      this.setMusicLevel(this.baseMusicGain, 820, withIgnition ? 180 : 0)
      if (this.ctx && this.ambienceGain && this.enableChapterSfx) {
        this.ambienceGain.gain.setTargetAtTime(0.032, this.ctx.currentTime, 0.45)
      }
      this.notify()
      return true
    } catch {
      this.playing = false
      this.notify()
      return false
    }
  }

  pause() {
    if (!this.audio || !this.playing) return
    this.playing = false
    this.pausedByVisibility = false
    this.scrollBoost = 0
    if (this.boostRaf) {
      cancelAnimationFrame(this.boostRaf)
      this.boostRaf = 0
    }
    if (this.ctx && this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12)
    }
    this.notify()
    this.setMusicLevel(0, 280, 0, () => {
      if (!this.playing) this.audio?.pause()
    })
  }

  async toggle() {
    if (this.playing) this.pause()
    else await this.play(false)
  }

  destroy() {
    if (this.visHandler && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.visHandler)
      this.visHandler = null
    }
    this.clearFadeTimers()
    if (this.boostRaf) cancelAnimationFrame(this.boostRaf)
    this.boostRaf = 0
    if (this.audio) {
      this.audio.pause()
      this.audio.src = ""
      this.audio = null
    }
    if (this.ambienceOsc) {
      try {
        this.ambienceOsc.stop()
      } catch {
        // ignore
      }
      this.ambienceOsc = null
    }
    this.ambienceFilter = null
    this.ambienceGain = null
    this.mediaSource = null
    this.musicGain = null
    this.musicDuckGain = null
    this.sfxGain = null
    this.masterBus = null
    this.limiter = null
    this.ceilingGain = null
    this.analyser = null
    this.peakBuffer = null
    if (this.ctx) {
      void this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this.playing = false
    this.listeners.clear()
  }
}

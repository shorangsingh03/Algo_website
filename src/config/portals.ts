// REUSABLE EVENT PORTAL CONFIGURATION — ALGORHYTHM 2027
// Every Part 1 and Part 2 behaviour change sits behind an independent flag in `flags`.
// All existing export names and prop shapes are preserved for backward compatibility.

import {
  ROBO_WARS_CONTENT,
  type CrossPortalLink,
  type EventChapterDef,
  type EventHeroStat,
  type EventKeyFigure,
} from "@/content/events/robo-wars"

export type RegistrationMode = "external" | "supabase"

/** Default registration mode — external URL / existing chooser behaviour stays default */
export const REGISTRATION_MODE: RegistrationMode = "external"

export interface PortalFeatureFlags {
  /** Part 1: Registration button target behaviour ('external' default; 'supabase' uses in-app DB modal) */
  registrationMode: RegistrationMode
  /** Part 1: Hide raw FRAME counter from production bar (available only behind `~` debug overlay) */
  hideFrameHudInProduction: boolean
  /** Part 1: Use frameless editorial scrims + large typographic stat blocks instead of glass cards */
  editorialLayout: boolean
  /** Part 1: Route portal music & SFX through DynamicsCompressorNode master limiter (-1 dBFS cap) */
  audioLimiter: boolean
  /** Part 1: Hide empty or dummy placeholder blocks at runtime */
  strictPlaceholderGuard: boolean
  /** Part 1: Read public/portals/<slug>/footage.json + v2 manifest when exported */
  useFootageManifest: boolean
  /** Part 1: Allow ArrowUp/Down/Left/Right & PageUp/PageDown chapter navigation */
  keyboardChapterNav: boolean
  /** Part 1: Allow `~` / Backquote key to toggle developer debug overlay */
  debugOverlayShortcut: boolean

  /** Part 2 (Task 1): 0.6s chapter title card + subtle letterbox between chapters */
  chapterTitleCards: boolean
  /** Part 2 (Task 2): Weigh-in gauge needle sweep behind Overview stats */
  overviewWeighInGauge: boolean
  /** Part 2 (Task 2): Subtle spark particle canvas (<= 60 particles, off in lite/reduced motion) */
  overviewSparkCanvas: boolean
  /** Part 2 (Task 2): Animated prize pool count-up */
  overviewPrizeCountUp: boolean
  /** Part 2 (Task 3): Top-down SVG sealed combat cage & Ground 02 diagram */
  arenaDiagram: boolean
  /** Part 2 (Task 4): Count-up limit numerals + 60s spin-down ring + two-column Allowed/Banned */
  buildSpecsVisuals: boolean
  /** Part 2 (Task 5): Scroll-built single-elimination SVG bracket + 3-minute timer ring */
  matchRulesBracket: boolean
  /** Part 2 (Task 6): Animated 17-point score bars + safety icon list */
  judgingVisuals: boolean
  /** Part 2 (Task 7): Vertical timeline with live event-day NOW marker / pre-event countdown */
  scheduleLiveTimeline: boolean
  /** Part 2 (Task 8): Per-chapter ambience + cooldown-gated Web Audio SFX + music ducking */
  chapterAudioSfx: boolean
  /** Part 2 (Task 9): Cross-portal strip at end of Chapter 07 (default OFF until sibling routes exist) */
  crossPortalStrip: boolean
  /** Part 2 (Task 10): Dynamic portal SEO meta tags + Event JSON-LD subEvent */
  portalSeo: boolean
  /** Extended unobstructed robot walk-in sequence that decelerates to a dramatic stop before revealing Hero */
  extendedWalkInHook: boolean
}

export const DEFAULT_PORTAL_FLAGS: PortalFeatureFlags = {
  registrationMode: REGISTRATION_MODE,
  hideFrameHudInProduction: true,
  editorialLayout: true,
  audioLimiter: true,
  strictPlaceholderGuard: true,
  useFootageManifest: true,
  keyboardChapterNav: true,
  debugOverlayShortcut: true,
  chapterTitleCards: false,
  overviewWeighInGauge: false,
  overviewSparkCanvas: false,
  overviewPrizeCountUp: true,
  arenaDiagram: true,
  buildSpecsVisuals: true,
  matchRulesBracket: true,
  judgingVisuals: true,
  scheduleLiveTimeline: true,
  chapterAudioSfx: true,
  crossPortalStrip: false,
  portalSeo: true,
  extendedWalkInHook: true,
}

export interface PortalBeat {
  id: string
  num: string
  label: string
  tag: string
  startFrame: number
  endFrame: number
  runway: string
}

export type PortalChapter = EventChapterDef

export interface PortalSpecItem {
  label: string
  value: string
  note?: string
}

export interface PortalTimelineRow {
  startMin: number
  endMin: number
  time: string
  phase: string
  detail: string
}

export interface PortalJudgingRow {
  category: string
  points: number
  criteria: string
}

export interface PortalPenaltyRow {
  violation: string
  points: string
}

export interface PortalSafetyRuleItem {
  icon: "lock" | "power" | "battery" | "shield"
  text: string
}

export interface PortalArenaZone {
  id: string
  code: string
  label: string
  detail: string
}

export interface PortalConfig {
  slug: string
  arenaNumber: string
  code: string
  title: string
  motto: string
  hookSubtitle: string
  heroLine: string
  accentHex: string
  accentRgb: string
  emberHex: string
  emberRgb: string
  venue: string
  venueFull: string
  eventDateIso: string
  eventStartIso: string
  eventEndIso: string
  eventTime: string
  prizePoolNumeric: number
  entryFeeNumeric: number
  weightLimitKg: number
  weightGaugeMaxKg: number
  spinDownSeconds: number
  boutDurationSeconds: number
  boutDurationLabel: string
  judgingTotalPoints: number
  bracketRounds: Array<{ id: string; label: string; teams: number }>
  arenaZones: PortalArenaZone[]
  cdnBaseUrl: string
  desktopFramesPath: string
  portraitFramesPath: string
  liteFramesPath?: string
  footageManifestUrl?: string
  frameCount: number
  heroIntroEndFrame: number
  heroIntroDurationMs: number
  impactFrame: number
  flashSuppressWindow?: [number, number]
  bgmUrl: string
  posterUrl: string
  rulebookUrl?: string
  registerUrl?: string
  canonicalBase: string
  seo: {
    title: string
    description: string
    festivalName: string
    festivalUrl: string
    organizerName: string
  }
  flags: PortalFeatureFlags
  quickStats: Array<{ label: string; value: string; subline?: string }>
  heroStats: EventHeroStat[]
  keySpecFigures: EventKeyFigure[]
  chapters: EventChapterDef[]
  beats: PortalBeat[]
  interludeStatement: {
    eyebrow: string
    line1: string
    highlight1: string
    line2: string
    highlight2: string
  }
  impactStatement: {
    eyebrow: string
    headline: string
    subline: string
    figures: Array<{ value: string; label: string }>
  }
  specs: PortalSpecItem[]
  allowed: string[]
  prohibited: string[]
  formatRules: Array<{ title: string; body: string }>
  inspectionChecklist: string[]
  judging: PortalJudgingRow[]
  judgingSummary: string
  safetyRules: string[]
  safetyRuleItems: PortalSafetyRuleItem[]
  penalties: PortalPenaltyRow[]
  schedule: PortalTimelineRow[]
  siblingPortals: CrossPortalLink[]
  contacts: Array<{ role: string; name: string; phone: string }>
}

function chaptersToBeats(chapters: EventChapterDef[]): PortalBeat[] {
  return chapters.map((ch) => ({
    id: ch.id,
    num: ch.number,
    label: ch.name,
    tag: ch.tag,
    startFrame: ch.startFrame,
    endFrame: ch.endFrame,
    runway: ch.runway,
  }))
}

export const PORTALS: Record<string, PortalConfig> = {
  "robo-wars": {
    slug: ROBO_WARS_CONTENT.slug,
    arenaNumber: ROBO_WARS_CONTENT.arenaNumber,
    code: ROBO_WARS_CONTENT.code,
    title: ROBO_WARS_CONTENT.title,
    motto: ROBO_WARS_CONTENT.motto,
    hookSubtitle: ROBO_WARS_CONTENT.hookSubtitle,
    heroLine: ROBO_WARS_CONTENT.heroLine,
    accentHex: ROBO_WARS_CONTENT.accentHex,
    accentRgb: ROBO_WARS_CONTENT.accentRgb,
    emberHex: ROBO_WARS_CONTENT.emberHex,
    emberRgb: ROBO_WARS_CONTENT.emberRgb,
    venue: ROBO_WARS_CONTENT.venue,
    venueFull: ROBO_WARS_CONTENT.venueFull,
    eventDateIso: ROBO_WARS_CONTENT.eventDateIso,
    eventStartIso: ROBO_WARS_CONTENT.eventStartIso,
    eventEndIso: ROBO_WARS_CONTENT.eventEndIso,
    eventTime: ROBO_WARS_CONTENT.eventTime,
    prizePoolNumeric: ROBO_WARS_CONTENT.prizePoolNumeric,
    entryFeeNumeric: ROBO_WARS_CONTENT.entryFeeNumeric,
    weightLimitKg: ROBO_WARS_CONTENT.weightLimitKg,
    weightGaugeMaxKg: ROBO_WARS_CONTENT.weightGaugeMaxKg,
    spinDownSeconds: ROBO_WARS_CONTENT.spinDownSeconds,
    boutDurationSeconds: ROBO_WARS_CONTENT.boutDurationSeconds,
    boutDurationLabel: ROBO_WARS_CONTENT.boutDurationLabel,
    judgingTotalPoints: ROBO_WARS_CONTENT.judgingTotalPoints,
    bracketRounds: ROBO_WARS_CONTENT.bracketRounds,
    arenaZones: ROBO_WARS_CONTENT.arenaZones,
    cdnBaseUrl: "",
    desktopFramesPath: ROBO_WARS_CONTENT.desktopFramesPath,
    portraitFramesPath: ROBO_WARS_CONTENT.portraitFramesPath,
    liteFramesPath: ROBO_WARS_CONTENT.liteFramesPath,
    footageManifestUrl: ROBO_WARS_CONTENT.footageManifestUrl,
    frameCount: ROBO_WARS_CONTENT.frameCount,
    heroIntroEndFrame: ROBO_WARS_CONTENT.heroIntroEndFrame,
    heroIntroDurationMs: ROBO_WARS_CONTENT.heroIntroDurationMs,
    impactFrame: ROBO_WARS_CONTENT.impactFrame,
    bgmUrl: ROBO_WARS_CONTENT.bgmUrl,
    posterUrl: ROBO_WARS_CONTENT.posterUrl,
    rulebookUrl: ROBO_WARS_CONTENT.rulebookUrl,
    registerUrl: ROBO_WARS_CONTENT.registerUrl,
    canonicalBase: ROBO_WARS_CONTENT.canonicalBase,
    seo: ROBO_WARS_CONTENT.seo,
    flags: { ...DEFAULT_PORTAL_FLAGS },
    quickStats: ROBO_WARS_CONTENT.heroStats.map((s) => ({
      label: s.label,
      value: s.value,
      subline: s.subline,
    })),
    heroStats: ROBO_WARS_CONTENT.heroStats,
    keySpecFigures: ROBO_WARS_CONTENT.keySpecFigures,
    chapters: ROBO_WARS_CONTENT.chapters,
    beats: chaptersToBeats(ROBO_WARS_CONTENT.chapters),
    interludeStatement: ROBO_WARS_CONTENT.interludeStatement,
    impactStatement: ROBO_WARS_CONTENT.impactStatement,
    specs: ROBO_WARS_CONTENT.specs,
    allowed: ROBO_WARS_CONTENT.allowed,
    prohibited: ROBO_WARS_CONTENT.prohibited,
    formatRules: ROBO_WARS_CONTENT.formatRules,
    inspectionChecklist: ROBO_WARS_CONTENT.inspectionChecklist,
    judging: ROBO_WARS_CONTENT.judging,
    judgingSummary: ROBO_WARS_CONTENT.judgingSummary,
    safetyRules: ROBO_WARS_CONTENT.safetyRules.map((r) => r.text),
    safetyRuleItems: ROBO_WARS_CONTENT.safetyRules as PortalSafetyRuleItem[],
    penalties: ROBO_WARS_CONTENT.penalties,
    schedule: ROBO_WARS_CONTENT.schedule,
    siblingPortals: ROBO_WARS_CONTENT.siblingPortals,
    contacts: ROBO_WARS_CONTENT.contacts,
  },
}

export function getPortalConfig(slug: string | null): PortalConfig | null {
  if (!slug) return null
  return PORTALS[slug.toLowerCase()] ?? null
}


export function hasLivePortal(slug: string | null | undefined): boolean {
  if (!slug) return false
  const key = slug.toLowerCase()
  if (
    key === "codethon" ||
    key === "code-a-thon" ||
    key === "codeathon" ||
    key === "line-follower" ||
    key === "path-blitz" ||
    key === "robo-sumo" ||
    key === "steel-striker" ||
    key === "robo-soccer" ||
    key === "robo-race" ||
    key === "mech-velocity"
  ) {
    return true
  }
  return Boolean(PORTALS[key])
}

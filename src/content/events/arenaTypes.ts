export interface ArenaChapterDef {
  id: string
  number: string
  name: string
  tag: string
  startFrame: number
  endFrame: number
  runway: string
}

export interface ArenaSpecFigure {
  id: string
  figure: string
  label: string
  note: string
}

export interface ArenaRuleBlock {
  number: string
  title: string
  tag: string
  summary: string
  points: string[]
}

export interface ArenaSchematicItem {
  code: string
  label: string
  detail: string
}

export interface SharedArenaContent {
  slug: string
  aliases?: string[]
  arenaNumber: string
  code: string
  title: string
  subtitle?: string
  motto: string
  hookSubtitle: string
  heroLine: string
  gateCtaLabel: string
  /** Visual palette tailored per event */
  theme: {
    accentHex: string
    secondaryHex: string
    goldHex: string
    glowRgba: string
    secondaryGlowRgba: string
    variant: "line-follower" | "robo-soccer" | "robo-race" | "robo-sumo"
  }
  venue: string
  venueFull: string
  eventDateLabel: string
  eventDateIso: string
  eventStartIso: string
  eventEndIso: string
  eventTime: string
  prizePool: string
  prizePoolNumeric: number
  prizeBreakdown?: Array<{ place: string; amount: string }>
  entryFee: string
  teamSizeLabel: string
  desktopFramesPath: string
  portraitFramesPath: string
  liteFramesPath: string
  manifestUrl: string
  bgmUrl: string
  rulebookUrl: string
  frameCount: number
  heroIntroEndFrame: number
  heroIntroDurationMs: number
  seo: {
    title: string
    description: string
  }
  chapters: ArenaChapterDef[]
  /** Chapter 01 schematic / arena highlights */
  schematicTitle: string
  schematicSubtitle: string
  schematicItems: ArenaSchematicItem[]
  /** Chapter 02 bot & power specs */
  specsHeading: string
  keySpecs: ArenaSpecFigure[]
  permittedHeading: string
  permitted: string[]
  prohibitedHeading: string
  prohibited: string[]
  /** Chapter 03 rules / race / match format */
  rulesHeading: string
  ruleBlocks: ArenaRuleBlock[]
  /** Chapter 04 pure cinema beat */
  cinemaBeat: {
    heroFigure: string
    headline: string
    subline: string
  }
  /** Chapter 05 entry & schedule */
  timelineHeading: string
  timeline: Array<{ window: string; phase: string; detail: string }>
  contacts: Array<{ role: string; name: string; phone: string }>
}

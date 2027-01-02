// SINGLE SOURCE OF TRUTH — ROBO WARS (ARENA 04 · ALGORHYTHM 2027)
// All numbers, dates, specs, judging points, schedule rows, and SEO metadata live here.
// Never add dummy placeholder values here — scripts/check-placeholders.mjs fails the build.

export interface EventChapterDef {
  id: string
  number: string
  name: string
  /** Unified tag used across chapter title cards, panel eyebrows, aria labels, and headings */
  tag: string
  startFrame: number
  endFrame: number
  /** Runway height in svh (140-170svh per chapter for paced broadcast storytelling) */
  runway: string
}

export interface EventHeroStat {
  id: string
  label: string
  value: string
  subline?: string
}

export interface EventKeyFigure {
  id: string
  figure: string
  numericValue: number
  suffix?: string
  unit?: string
  label: string
  note: string
}

export interface CrossPortalLink {
  number: string
  slug: string
  name: string
  path: string
  available: boolean
}

export const ROBO_WARS_CHAPTERS: EventChapterDef[] = [
  {
    id: "overview",
    number: "01",
    name: "Overview",
    tag: "01 · OVERVIEW",
    startFrame: 0,
    endFrame: 82,
    runway: "110svh",
  },
  {
    id: "the-arena",
    number: "02",
    name: "The Arena",
    tag: "02 · THE ARENA",
    startFrame: 83,
    endFrame: 138,
    runway: "105svh",
  },
  {
    id: "build-specs",
    number: "03",
    name: "Build Specs",
    tag: "03 · BUILD SPECS",
    startFrame: 139,
    endFrame: 205,
    runway: "115svh",
  },
  {
    id: "match-rules",
    number: "04",
    name: "Match Rules",
    tag: "04 · MATCH RULES",
    startFrame: 206,
    endFrame: 262,
    runway: "115svh",
  },
  {
    id: "combat-impact",
    number: "05",
    name: "Combat Impact",
    tag: "05 · COMBAT IMPACT",
    startFrame: 263,
    endFrame: 320,
    runway: "105svh",
  },
  {
    id: "judging-safety",
    number: "06",
    name: "Judging & Safety",
    tag: "06 · JUDGING & SAFETY",
    startFrame: 321,
    endFrame: 378,
    runway: "115svh",
  },
  {
    id: "schedule-entry",
    number: "07",
    name: "Schedule & Entry",
    tag: "07 · SCHEDULE & ENTRY",
    startFrame: 379,
    endFrame: 444,
    runway: "120svh",
  },
]

export const ROBO_WARS_CONTENT = {
  slug: "robo-wars",
  arenaNumber: "04",
  code: "ARENA 04 · COMBAT ROBOTICS",
  title: "ROBO WARS",
  motto: "Power · Combat · Domination",
  hookSubtitle: "15 KG CLASS · ₹2,00,000 PRIZE POOL · GROUND 02",
  heroLine:
    "A high-voltage armored combat showdown where kinetic weapons, chassis engineering, and raw control decide the last machine standing.",
  accentHex: "#E8B35A",
  accentRgb: "232, 179, 90",
  emberHex: "#EA6A2B",
  emberRgb: "234, 106, 43",
  venue: "Ground 02",
  venueFull: "Ground 02, Vidyalankar Institute of Technology, Wadala, Mumbai",
  eventDateIso: "2027-01-28",
  eventStartIso: "2027-01-28T08:00:00+05:30",
  eventEndIso: "2027-01-28T20:00:00+05:30",
  eventTime: "08:00 AM – 08:00 PM",
  prizePool: "₹2,00,000",
  prizePoolNumeric: 200000,
  entryFee: "₹2,500",
  entryFeeNumeric: 2500,
  weightClass: "15 kg",
  weightLimitKg: 15,
  weightGaugeMaxKg: 20,
  dimensionMm: 500,
  voltageMaxV: 48,
  spinDownSeconds: 60,
  boutDurationSeconds: 180,
  boutDurationLabel: "3:00",
  koCountSeconds: 10,
  judgingTotalPoints: 17,
  bracketRounds: [
    { id: "r32", label: "R32", teams: 32 },
    { id: "r16", label: "R16", teams: 16 },
    { id: "qf", label: "QF", teams: 8 },
    { id: "sf", label: "SF", teams: 4 },
    { id: "final", label: "FINAL", teams: 2 },
    { id: "champ", label: "CHAMP", teams: 1 },
  ],
  arenaZones: [
    {
      id: "cage",
      code: "Z-01",
      label: "Sealed Combat Cage",
      detail: "Polycarbonate & steel arena · 3-minute active-weapon bouts",
    },
    {
      id: "judges",
      code: "Z-02",
      label: "Judges' Table",
      detail: "3-judge 17-point scoring console · tap-out & stop control",
    },
    {
      id: "queue",
      code: "Z-03",
      label: "Staging & Queue Lane",
      detail: "Report 10 min prior · weapon locks removed only inside cage",
    },
    {
      id: "pit",
      code: "Z-04",
      label: "Pit Repair Area",
      detail: "LiPo fire-safe charging bay · closed shoes & eye protection",
    },
  ],
  desktopFramesPath: "/portals/robo-wars/desktop/frame_",
  portraitFramesPath: "/portals/robo-wars/portrait/frame_",
  liteFramesPath: "/portals/robo-wars/v2/lite/frame_",
  footageManifestUrl: "/portals/robo-wars/footage.json",
  bgmUrl: "/portals/robo-wars/bgm.mp3",
  posterUrl: "/posters/2027/robo-wars.webp",
  rulebookUrl: "/rulebooks/robo-wars.pdf",
  /** External registration URL when REGISTRATION_MODE = 'external'; empty keeps existing modal fallback */
  registerUrl: "",
  canonicalBase: "https://algorhythm-vit.pages.dev",
  seo: {
    title: "ROBO WARS (15 kg) | ALGORHYTHM 2027 · VIT Mumbai",
    description:
      "Flagship 15 kg electric combat robotics arena at ALGORHYTHM 2027, VIT Mumbai (Ground 02 · 28 Jan 2027). ₹2,00,000 prize pool, active weapons only, single-elimination 3-minute bouts.",
    festivalName: "ALGORHYTHM 2027 — VIT Mumbai Technical Festival",
    festivalUrl: "https://algorhythm-vit.pages.dev/",
    organizerName: "Technical Council, Vidyalankar Institute of Technology, Mumbai",
  },
  frameCount: 445,
  heroIntroEndFrame: 60,
  heroIntroDurationMs: 2200,
  impactFrame: 291,
  heroStats: [
    { id: "prize", label: "Prize Pool", value: "₹2,00,000", subline: "Cash & Trophies" },
    { id: "fee", label: "Entry Fee", value: "₹2,500", subline: "Per Squad (Up to 4)" },
    { id: "weight", label: "Weight Class", value: "15 kg", subline: "Zero Tolerance" },
    { id: "venue", label: "Venue", value: "Ground 02", subline: "08:00 AM – 08:00 PM" },
  ] as EventHeroStat[],
  chapters: ROBO_WARS_CHAPTERS,
  interludeStatement: {
    eyebrow: ROBO_WARS_CHAPTERS[1].tag,
    line1: "No plain wedges. No second chances.",
    highlight1: "Active weapons",
    line2: "and clean engineering",
    highlight2: "win the cage.",
  },
  impactStatement: {
    eyebrow: ROBO_WARS_CHAPTERS[4].tag,
    headline: "15 kg of kinetic steel.",
    subline: "Three minutes inside the sealed cage. Zero margin for error.",
    figures: [
      { value: "15 kg", label: "Max Combat Mass" },
      { value: "3 MIN", label: "Bout Duration" },
      { value: "10 s", label: "Knockout Count" },
    ],
  },
  keySpecFigures: [
    {
      id: "weight",
      figure: "15",
      numericValue: 15,
      unit: "kg",
      label: "Weight Limit",
      note: "Includes battery & kill switch (zero tolerance; remote excluded)",
    },
    {
      id: "dimensions",
      figure: "500 × 500 × 500",
      numericValue: 500,
      unit: "mm",
      label: "Dimensions",
      note: "Maximum footprint at match start",
    },
    {
      id: "power",
      figure: "48",
      numericValue: 48,
      unit: "V DC",
      label: "Power System",
      note: "Electric only; measured between any two points; sealed cells",
    },
    {
      id: "spindown",
      figure: "60",
      numericValue: 60,
      unit: "s",
      label: "Weapon Spin-Down",
      note: "Spinning weapons must reach full stop after power cut",
    },
  ] as EventKeyFigure[],
  specs: [
    { label: "Weight Limit", value: "15 kg maximum", note: "Includes battery & kill switch (zero tolerance; remote excluded)" },
    { label: "Dimensions", value: "500 × 500 × 500 mm", note: "Maximum footprint at match start" },
    { label: "Power System", value: "Electric · 48 V DC max", note: "Measured between any two points; sealed LiPo/Li-ion/NiMH" },
    { label: "Control & Failsafe", value: "Wireless + Auto-Stop", note: "All drive & weapon motion must halt on signal loss; 2+ channels" },
    { label: "Kill Switch", value: "Mandatory External", note: "Directly reachable outside chassis without opening covers" },
    { label: "Weapon Spindown", value: "≤ 60 Seconds", note: "Spinning weapons must come to full stop after power cut" },
  ],
  allowed: [
    "Floor-based drive: wheels, tracks, or walking mechanisms",
    "Active kinetic weapons: spinners, drums, saws, cutters, hammers, lifters, and flippers",
    "Firmly mounted, armor-protected sealed batteries (LiPo, Li-ion, NiMH)",
  ],
  prohibited: [
    "Plain wedges or push-boxes without an active weapon",
    "Fuel engines, fire, liquids, foam, or any projectile weapon",
    "Pneumatic or hydraulic systems, suction, magnets, or flight",
    "Electric shock weapons, RF jammers, nets, ropes, or entanglers",
  ],
  formatRules: [
    {
      title: "Squad Rules",
      body: "Up to 4 members per squad and 1 robot. Inter-college teams allowed with valid college IDs. One team per member.",
    },
    {
      title: "Single-Elimination Knockout",
      body: "Win to advance; one loss ends your run. Open lot draw at 9:30 AM. Each bout runs 3 minutes with 20+ min rest.",
    },
    {
      title: "Ways to Win",
      body: "Knockout (10s immobility count), immediate Tap-Out, or 3-Judge Decision after 3 minutes. Pinning capped at 10s.",
    },
    {
      title: "Staging & Pit Discipline",
      body: "Report 10 min before your bout (3+ min late = forfeit). Up to 3 members at driver station; move only on official call.",
    },
  ],
  inspectionChecklist: [
    "Weight verified at or under 15 kg (re-checked before bouts)",
    "Fits inside 500 × 500 × 500 mm sizing box",
    "External kill switch & signal-loss failsafe tested live",
    "Weapon lock + sharp-edge covers fitted outside arena",
    "Healthy battery ≤ 48 V DC & multi-channel transmitter",
  ],
  judging: [
    {
      category: "Damage",
      points: 6,
      criteria: "Disabled drive or weapon scores highest, followed by structural deformation; self-damage penalizes.",
    },
    {
      category: "Control",
      points: 6,
      criteria: "Dictating arena tempo, flipping, trapping, and neutralizing opponent weapons without getting stuck.",
    },
    {
      category: "Aggression",
      points: 5,
      criteria: "Purposeful attacks with an active weapon; evading contact loses points.",
    },
  ],
  judgingSummary:
    "3 judges each split 17 points between both bots; 2 of 3 votes wins. One appeal per team within 5 minutes of result.",
  safetyRules: [
    { icon: "lock", text: "Weapon locks stay engaged everywhere outside the sealed arena." },
    { icon: "power", text: "Power on only inside the arena or marked test zone with an official present." },
    { icon: "battery", text: "Charge LiPo packs strictly inside fire-safe bags; swollen cells are banned." },
    { icon: "shield", text: "Closed shoes and eye protection are mandatory in the pit repair bay." },
  ],
  penalties: [
    { violation: "Robot outside arena without weapon lock", points: "1 pt" },
    { violation: "Moving before official start call", points: "1 pt" },
    { violation: "Attacking after tap-out or stop call", points: "2 pts" },
    { violation: "Abusive conduct or baseless arguing", points: "1–2 pts" },
    { violation: "Physical violence / severe safety breach", points: "3 pts (Instant DQ)" },
  ],
  schedule: [
    { startMin: 480, endMin: 570, time: "08:00 – 09:30", phase: "Inspection", detail: "Reporting, weigh-in & safety clearance" },
    { startMin: 570, endMin: 585, time: "09:30 – 09:45", phase: "Briefing & Draw", detail: "Rules recap and open bracket lots" },
    { startMin: 585, endMin: 665, time: "09:45 – 11:05", phase: "Qualifiers", detail: "Opening knockout qualifiers" },
    { startMin: 675, endMin: 835, time: "11:15 – 13:55", phase: "Round of 32", detail: "Main bracket elimination bouts" },
    { startMin: 875, endMin: 955, time: "14:35 – 15:55", phase: "Round of 16", detail: "Afternoon knockout stage" },
    { startMin: 985, endMin: 1070, time: "16:25 – 17:50", phase: "Quarters & Semis", detail: "Final four progression + pit repairs" },
    { startMin: 1110, endMin: 1145, time: "18:30 – 19:05", phase: "3rd Place & Grand Final", detail: "Championship bout on Ground 02" },
    { startMin: 1155, endMin: 1200, time: "19:15 – 20:00", phase: "Awards", detail: "₹2,00,000 prize distribution & closing" },
  ],
  /** Sibling arenas for the flagged cross-portal strip (hidden until routes exist) */
  siblingPortals: [
    { number: "01", slug: "line-follower", name: "Line Follower", path: "/events/line-follower", available: true },
    { number: "02", slug: "robo-sumo", name: "Robo Sumo", path: "/events/robo-sumo", available: true },
    { number: "03", slug: "robo-soccer", name: "Robo Soccer", path: "/events/robo-soccer", available: true },
    { number: "05", slug: "codethon", name: "Code-A-Thon", path: "/events/codethon", available: true },
    { number: "06", slug: "robo-race", name: "Robo Race", path: "/events/robo-race", available: true },
  ] as CrossPortalLink[],
  /** Intentionally empty until verified coordinator names & numbers are added */
  contacts: [] as Array<{ role: string; name: string; phone: string }>,
}

// SINGLE SOURCE OF TRUTH — CODE-A-THON (ARENA 02 · ALGORHYTHM 2027)
// All numbers, dates, 6 domains, 3-stage format, rules, waitlist, and 2027 contacts live here.

export interface CodethonChapterDef {
  id: string
  number: string
  name: string
  deckLabel: string
  tag: string
  startFrame: number
  endFrame: number
  runway: string
}

export interface CodethonDomain {
  id: string
  number: string
  title: string
  shortTitle: string
  overview: string
  challenge: string
  outcomes: string[]
}

export interface CodethonRound {
  number: string
  phase: string
  mode: string
  summary: string
  points: string[]
}

export const CODETHON_CHAPTERS: CodethonChapterDef[] = [
  {
    id: "overview",
    number: "01",
    name: "Command Bridge",
    deckLabel: "DECK 01 · BRIDGE",
    tag: "01 · COMMAND BRIDGE",
    startFrame: 0,
    endFrame: 144,
    runway: "130svh",
  },
  {
    id: "domains",
    number: "02",
    name: "Data Vault · Domains",
    deckLabel: "DECK 02 · DATA VAULT",
    tag: "02 · DATA VAULT · 6 TRACKS",
    startFrame: 145,
    endFrame: 204,
    runway: "140svh",
  },
  {
    id: "specs-rules",
    number: "03",
    name: "Engineering Bay",
    deckLabel: "DECK 03 · ENGINEERING",
    tag: "03 · ENGINEERING BAY · RULES",
    startFrame: 205,
    endFrame: 270,
    runway: "135svh",
  },
  {
    id: "mission-flow",
    number: "04",
    name: "Mission Control",
    deckLabel: "DECK 04 · MISSION CONTROL",
    tag: "04 · MISSION CONTROL · FORMAT",
    startFrame: 271,
    endFrame: 339,
    runway: "140svh",
  },
  {
    id: "sprint-impact",
    number: "05",
    name: "Orbital Sprint",
    deckLabel: "DECK 05 · DEEP SPACE",
    tag: "05 · 8-HOUR INDUSTRIAL SPRINT",
    startFrame: 340,
    endFrame: 411,
    runway: "125svh",
  },
  {
    id: "prizes-protocols",
    number: "06",
    name: "Mainframe Protocols",
    deckLabel: "DECK 06 · PROTOCOLS",
    tag: "06 · PRIZES & PROTOCOLS",
    startFrame: 412,
    endFrame: 470,
    runway: "140svh",
  },
  {
    id: "timeline-entry",
    number: "07",
    name: "Launch Hangar",
    deckLabel: "DECK 07 · LAUNCH HANGAR",
    tag: "07 · LAUNCH HANGAR · ENTRY",
    startFrame: 471,
    endFrame: 556,
    runway: "145svh",
  },
]

export const CODETHON_CONTENT = {
  slug: "codethon",
  arenaNumber: "02",
  code: "ARENA 02 · 8-HOUR INDUSTRIAL HACKATHON",
  title: "CODE-A-THON",
  motto: "Creative Logic · Rapid Coding · Real-World Impact",
  tagline: "Beyond Code, Into Creation",
  hookSubtitle: "6 FEB 2027 · ₹50,000 PRIZE POOL · 6 DOMAINS · 8-HOUR SPRINT",
  heroLine:
    "An intensive 8-hour undergraduate software and hardware hackathon where sharp teams turn real-world problems into deployed, live-demoed systems.",
  accentHex: "#38BDF8",
  cyanHex: "#4FD1C5",
  goldHex: "#E8B35A",
  venue: "VIT Campus, Wadala",
  venueFull: "Vidyalankar Institute of Technology, Vidyalankar College Marg, Wadala (E), Mumbai - 400 037",
  eventDateLabel: "6 Feb 2027",
  eventDateIso: "2027-02-06",
  eventStartIso: "2027-02-06T09:00:00+05:30",
  eventEndIso: "2027-02-06T18:00:00+05:30",
  eventTime: "8-Hour In-Person Sprint",
  prizePool: "₹50,000",
  prizePoolNumeric: 50000,
  entryFee: "₹400",
  entryFeeSubline: "₹0 Round 1 · ₹400 if Shortlisted",
  teamSizeLabel: "2 – 4 UG",
  sprintHours: 8,
  desktopFramesPath: "/portals/codethon/v2/desktop/frame_",
  portraitFramesPath: "/portals/codethon/v2/portrait/frame_",
  liteFramesPath: "/portals/codethon/v2/lite/frame_",
  footageManifestUrl: "/portals/codethon/footage.json",
  bgmUrl: "/portals/codethon/bgm.mp3",
  rulebookUrl: "",
  registerUrl: "",
  frameCount: 557,
  heroIntroEndFrame: 106,
  heroIntroDurationMs: 3200,
  impactFrame: 375,
  canonicalBase: "https://algorhythm-vit.pages.dev",
  seo: {
    title: "CODE-A-THON | ALGORHYTHM 2027 · VIT Mumbai",
    description:
      "8-Hour Industrial Hackathon at ALGORHYTHM 2027, VIT Mumbai on 6 February 2027. ₹50,000 prize pool across 6 domains: AI & Agents, Machine Learning, Social Impact, FinTech, Full Stack, and Hardware & IoT.",
    festivalName: "ALGORHYTHM 2027 — VIT Mumbai Technical Festival",
  },
  heroStats: [
    { id: "prize", label: "Prize Pool", value: "₹50,000", subline: "1st ₹30K · 2nd ₹12K · 3rd ₹8K" },
    { id: "date", label: "Final Round", value: "6 Feb 2027", subline: "8-Hour In-Person Sprint" },
    { id: "fee", label: "Entry Fee", value: "₹400", subline: "₹0 Online PPT · ₹400 Shortlisted" },
    { id: "team", label: "Squad Size", value: "2 – 4 UG", subline: "Cross-College Teams Allowed" },
  ],
  chapters: CODETHON_CHAPTERS,
  domains: [
    {
      id: "ai-genai",
      number: "01",
      title: "AI, GenAI & Intelligent Agents",
      shortTitle: "AI & Agents",
      overview:
        "Autonomous, agentic, and generative systems that reason, plan, and execute workflows beyond simple prompt wrappers.",
      challenge:
        "Demonstrate how AI drives real system behavior, tool orchestration, or autonomous decision-making.",
      outcomes: [
        "Multi-agent or semi-autonomous workflow systems",
        "AI-driven automation integrating external tools and APIs",
        "Interactive adaptive platforms with real reasoning loops",
      ],
    },
    {
      id: "machine-learning",
      number: "02",
      title: "Machine Learning",
      shortTitle: "Machine Learning",
      overview:
        "Data-driven models for forecasting, classification, anomaly detection, and recommendations deployed inside real products.",
      challenge:
        "Integrate trained ML models into a working end-to-end application rather than standalone notebooks.",
      outcomes: [
        "Production ML apps for prediction, vision, or analytics",
        "Real-time inference pipelines driving automated alerts",
        "Interactive data intelligence tools on real datasets",
      ],
    },
    {
      id: "social-impact",
      number: "03",
      title: "Social Impact & Accessibility",
      shortTitle: "Social Impact",
      overview:
        "Inclusive technology engineered to improve public safety, healthcare access, education, and assistive usability.",
      challenge:
        "Build measurable, human-centered systems that expand access and community well-being.",
      outcomes: [
        "Assistive digital tools for people with disabilities",
        "Emergency response, civic safety, or awareness platforms",
        "Community empowerment tools in health and education",
      ],
    },
    {
      id: "fintech",
      number: "04",
      title: "FinTech",
      shortTitle: "FinTech",
      overview:
        "Secure financial platforms focused on transparent payments, risk scoring, fraud detection, and financial literacy.",
      challenge:
        "Deliver trustworthy financial workflows with strong privacy, validation, and real-world utility.",
      outcomes: [
        "Fraud detection, credit scoring, or risk analysis engines",
        "Smart budgeting, lending, or payment management platforms",
        "Transparent digital finance or blockchain-backed utilities",
      ],
    },
    {
      id: "full-stack",
      number: "05",
      title: "Full Stack Development",
      shortTitle: "Full Stack",
      overview:
        "Complete end-to-end digital products uniting clean interfaces, resilient APIs, and persistent databases.",
      challenge:
        "Ship a cohesive, usable product with real backend logic, live state, and seamless UX.",
      outcomes: [
        "End-to-end web or mobile platforms with persistent backends",
        "Scalable marketplaces, dashboards, or operational tools",
        "Workflow automation systems built for real daily use",
      ],
    },
    {
      id: "hardware-iot",
      number: "06",
      title: "Hardware & IoT Solutions",
      shortTitle: "Hardware & IoT",
      overview:
        "Connected embedded devices, sensor networks, and edge-to-cloud telemetry prototypes solving physical problems.",
      challenge:
        "Combine microcontroller hardware, live sensor streams, and software dashboards into a working demo.",
      outcomes: [
        "ESP32, Arduino, or edge-AI sensor prototypes with live UI",
        "Smart campus, energy, industrial, or wearable IoT systems",
        "Closed-loop hardware actuation with real-time monitoring",
      ],
    },
  ] as CodethonDomain[],
  keySpecs: [
    { id: "team", figure: "2–4", label: "Team Size", note: "Undergraduate students only; cross-college encouraged" },
    { id: "sprint", figure: "8 HRS", label: "Build Window", note: "On-campus execution + live mentor review loops" },
    { id: "r1", figure: "₹0", label: "Round 1 PPT", note: "Free online shortlisting using official template" },
    { id: "r2", figure: "₹400", label: "Finalist Fee", note: "Per shortlisted squad to lock on-campus slot" },
  ],
  permitted: [
    "Any programming language, framework, cloud API, or hardware stack relevant to your track",
    "GenAI coding & prototyping assistants (ChatGPT, Gemini, LLMs) as build accelerators",
    "Cross-college undergraduate squads of 2 to 4 currently enrolled students",
  ],
  notAccepted: [
    "Static prompt-only chatbots without meaningful backend or system logic",
    "Rule-only automation scripts lacking real intelligence or adaptive behavior",
    "Standalone ML notebooks not integrated into a working product or interface",
  ],
  rounds: [
    {
      number: "01",
      phase: "Online Shortlisting",
      mode: "ONLINE · ₹0 FEE",
      summary: "Submit your proposed architecture using the official Code-A-Thon PPT template.",
      points: [
        "Strictly follow the official slide template issued by Technical Council",
        "Shortlisted & waitlisted teams notified via official email",
      ],
    },
    {
      number: "02",
      phase: "In-Person Build Sprint",
      mode: "8 HRS · VIT CAMPUS",
      summary: "Shortlisted squads confirm via ₹400 fee and build live with mentor & judge feedback loops.",
      points: [
        "Judges review progress mid-sprint and suggest targeted technical upgrades",
        "Scored on execution, iteration speed, and engineering depth",
      ],
    },
    {
      number: "03",
      phase: "Final Live Demo",
      mode: "TOP SQUADS · STAGE PITCH",
      summary: "Top-scoring teams pitch and live-demo their deployed product before the final jury.",
      points: [
        "Cover problem, architecture, live product demo, and real-world feasibility",
        "Working live demo carries decisive weight over static slides",
      ],
    },
  ] as CodethonRound[],
  sprintStatement: {
    headline: "8 Hours. Build to Ship.",
    subline: "From online blueprint to live working product inside VIT Mumbai.",
    figures: [
      { value: "₹50,000", label: "Cash Prize Pool" },
      { value: "8 HRS", label: "In-Person Sprint" },
      { value: "6 TRACKS", label: "Open Domains" },
    ],
  },
  prizeBreakdown: [
    { place: "1st Place · Grand Winner", amount: "₹30,000", numeric: 30000, share: 0.60 },
    { place: "2nd Place · First Runner-Up", amount: "₹12,000", numeric: 12000, share: 0.24 },
    { place: "3rd Place · Second Runner-Up", amount: "₹8,000", numeric: 8000, share: 0.16 },
  ],
  waitlistRules: [
    "Unshortlisted teams may be placed on an official priority waitlist.",
    "If a shortlisted squad misses the ₹400 confirmation deadline, its slot passes to the waitlist.",
    "Offered waitlisted squads must confirm payment within the emailed window or forfeit.",
  ],
  campusProtocols: [
    { icon: "id", text: "Valid undergraduate college ID is mandatory at in-person check-in." },
    { icon: "laptop", text: "Bring your own laptops, chargers, extensions, and IoT hardware kits." },
    { icon: "wifi", text: "Basic campus Wi-Fi and refreshments are provided during the 8-hour sprint." },
    { icon: "shield", text: "Professional conduct required; jury and organizing committee decisions are final." },
  ],
  timeline: [
    { phase: "Registrations Open", window: "Jan 2027", detail: "Squad signup & official PPT template release (₹0)" },
    { phase: "Round 1 · Online PPT", window: "Late Jan 2027", detail: "Online architecture deck submission & domain review" },
    { phase: "Shortlist & Confirmation", window: "Early Feb 2027", detail: "Email selection notice + ₹400 finalist confirmation" },
    { phase: "Final Round · 8-Hr Sprint", window: "6 Feb 2027", detail: "On-campus build, mentor reviews, live demo & ₹50,000 awards" },
  ],
  contacts: [
    { role: "Event Head", name: "Aarya Tamboli", phone: "8169765020" },
    { role: "Event Head", name: "Abaan Sakarwala", phone: "9833936153" },
  ],
}

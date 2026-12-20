// SINGLE SOURCE OF TRUTH — ALGORHYTHM 2027 (Vidyalankar Institute of Technology, Mumbai)
// Strict anti-duplication schema: missing facts are explicitly marked "TBA".

export const FESTIVAL = {
  name: "ALGORHYTHM",
  edition: "Tech Fest 2027",
  organisation: "Vidyalankar Institute of Technology",
  campusAddress: "Vidyalankar College Marg, Wadala (E), Mumbai",
  city: "Mumbai",
  dateLabel: "28 January 2027",
  dateISO: "2027-01-28T09:00:00+05:30",
  startTime: "09:00",
  timeZone: "IST",
  tagline: "The ultimate convergence of technology and creativity.",
  metaDescription:
    "ALGORHYTHM 2027 is the annual technical festival of Vidyalankar Institute of Technology, Mumbai. Robotics, coding, and drone competitions on 28 January 2027, 09:00 IST.",
  social: {
    instagram:
      "https://www.instagram.com/technical_council.vit?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
    instagramHandle: "@technical_council.vit",
  },
} as const

export const ABOUT_PARAGRAPHS: { text: string; highlight?: string }[] = [
  {
    highlight: "ALGORHYTHM",
    text: "ALGORHYTHM is Vidyalankar Institute of Technology's flagship technical festival — one focused day where engineers, builders, and programmers test real hardware and code under pressure.",
  },
  {
    text: "Choose your allegiance, inspect the dossiers in the Observation Deck, and check the Launch Manifest for live campus coordinates.",
  },
]

export type FactionId = "rebel" | "empire" | "neutral"

export interface FestivalEvent {
  id: string
  name: string
  faction: FactionId
  /** 12 words max */
  hook: string
  /** 2 lines max */
  summary: string
  signatureMoment: string
  format: string
  teamSize: string
  fee: string
  venue: string
  slot: string
  rulebookUrl?: string
  formUrl: string
  poster: string
  posterSmall: string
  posterAlt: string
  starX: number
  starY: number
}

export const FACTION_META: Record<
  FactionId,
  {
    name: string
    motto: string
    lore: string
    hex: string
    hexLight: string
  }
> = {
  rebel: {
    name: "The Alliance",
    motto: "Precision under pressure",
    lore: "Collaborative engineering, steady control, and disciplined execution when conditions shift mid-run.",
    hex: "#C7D8E8",
    hexLight: "#E8F1F8",
  },
  empire: {
    name: "The Empire",
    motto: "Relentless optimization",
    lore: "Algorithmic dominance, ruthless speed, and zero wasted cycles from first compile to final bell.",
    hex: "#E09A9E",
    hexLight: "#F4CFD2",
  },
  neutral: {
    name: "Neutral",
    motto: "Independent contenders",
    lore: "Unaffiliated builders, drone pilots, and heavy-chassis squads answering only to the stopwatch.",
    hex: "#E8B35A",
    hexLight: "#F5D79E",
  },
}

export const EVENTS: FestivalEvent[] = [
  {
    id: "1",
    name: "Aqua Surge",
    faction: "rebel",
    hook: "Steer a custom surface craft through tight water checkpoints.",
    summary:
      "Water robotics built around buoyancy, sealed drive electronics, and clean hydro turns across an open tank course.",
    signatureMoment: "Holding a straight wake through cross-ripples from rival hulls.",
    format: "Boat-based water robotics",
    teamSize: "TBA",
    fee: "₹200",
    venue: "TBA",
    slot: "TBA",
    formUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSdDFDvF5CTE2-s1uRqdpeJ84kVBNW0BZGjW4y4tlc7QjDFkJQ/viewform",
    poster: "/posters/aqua.webp",
    posterSmall: "/posters/aqua-320.webp",
    posterAlt: "Aqua Surge competition poster",
    starX: 16,
    starY: 32,
  },
  {
    id: "2",
    name: "Codeathon",
    faction: "empire",
    hook: "Race the clock on raw algorithms and data structures.",
    summary:
      "Competitive programming where clean complexity bounds and bug-free edge cases decide the leaderboard.",
    signatureMoment: "A last-minute green verdict that jumps your squad ten ranks.",
    format: "Algorithmic programming",
    teamSize: "TBA",
    fee: "₹400",
    venue: "TBA",
    slot: "TBA",
    formUrl: "https://tinyurl.com/5bhsh5n3",
    poster: "/posters/codeathon.webp",
    posterSmall: "/posters/codeathon-320.webp",
    posterAlt: "Codeathon competition poster",
    starX: 74,
    starY: 22,
  },
  {
    id: "3",
    name: "Drone Dynamics",
    faction: "neutral",
    hook: "Thread a tuned racing quad through narrow aerial gates.",
    summary:
      "High-speed multirotor flight demanding sharp PID tuning, throttle discipline, and crisp recovery at altitude.",
    signatureMoment: "Diving cleanly through the final gate at full throttle without clipping a prop.",
    format: "Racing drone time trial",
    teamSize: "TBA",
    fee: "₹350",
    venue: "TBA",
    slot: "TBA",
    formUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSfW9LM5B_FDDSQHUtejVhDSsPFy_jqJj2a5yRUD93TPANEeGg/viewform",
    poster: "/posters/drone.webp",
    posterSmall: "/posters/drone-320.webp",
    posterAlt: "Drone Dynamics competition poster",
    starX: 38,
    starY: 24,
  },
  {
    id: "4",
    name: "Robo Kick",
    faction: "neutral",
    hook: "Program or pilot mechanical strikers in live turf football.",
    summary:
      "Head-to-head robotic soccer combining chassis maneuverability, ball control, and tactical team defense.",
    signatureMoment: "Deflecting a dead-center shot and countering into an open net.",
    format: "Autonomous or RC robot football",
    teamSize: "TBA",
    fee: "₹350",
    venue: "TBA",
    slot: "TBA",
    formUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSfGWYSlmgLzkZfWnqjWVP_gUGGDOv2FJxTuSYEIbC6AuU6sIQ/viewform",
    poster: "/posters/kick.webp",
    posterSmall: "/posters/kick-320.webp",
    posterAlt: "Robo Kick competition poster",
    starX: 52,
    starY: 44,
  },
  {
    id: "5",
    name: "Maze Maverick",
    faction: "empire",
    hook: "Release an autonomous mouse to crack an unseen labyrinth.",
    summary:
      "An autonomous micromouse maps a standard maze corner-to-corner and executes its fastest calculated solve.",
    signatureMoment: "Switching from cautious flood-fill mapping to a full-speed diagonal sprint.",
    format: "Autonomous micromouse",
    teamSize: "TBA",
    fee: "₹200",
    venue: "TBA",
    slot: "TBA",
    formUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSelyhoyvkUrtq9cUsMf7NnjcYeBi0FWM9IR8k6ZmKAhhHufdg/viewform",
    poster: "/posters/maze.webp",
    posterSmall: "/posters/maze-320.webp",
    posterAlt: "Maze Maverick competition poster",
    starX: 84,
    starY: 54,
  },
  {
    id: "6",
    name: "Mech Velocity",
    faction: "neutral",
    hook: "Push a fast chassis across unforgiving terrain and ramps.",
    summary:
      "An all-terrain robot course rewarding torque, suspension durability, and split-second navigation under pressure.",
    signatureMoment: "Clearing the steepest incline without stalling a single motor.",
    format: "Autonomous or RC obstacle course",
    teamSize: "TBA",
    fee: "₹350",
    venue: "TBA",
    slot: "TBA",
    formUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSc8sK6LVkoxdrWcGbHJfVHIsETRaLTrnh3M6Sv-EI6w-DhWWQ/viewform",
    poster: "/posters/mech.webp",
    posterSmall: "/posters/mech-320.webp",
    posterAlt: "Mech Velocity competition poster",
    starX: 34,
    starY: 66,
  },
  {
    id: "7",
    name: "Path Blitz",
    faction: "neutral",
    hook: "Lock optical sensors onto a high-speed autonomous track.",
    summary:
      "Pure line-following speed where sensor calibration and smooth control loops separate podium finishes from overshoots.",
    signatureMoment: "Snapping cleanly through an acute hairpin without losing the line.",
    format: "Autonomous line follower",
    teamSize: "TBA",
    fee: "₹200",
    venue: "TBA",
    slot: "TBA",
    formUrl:
      "https://docs.google.com/forms/d/e/1FAIpQLSdGJD76KQlH-oWZ8BejqlyxizioJ7ZZwOfRvKP5zYnoCotWXg/viewform",
    poster: "/posters/path.webp",
    posterSmall: "/posters/path-320.webp",
    posterAlt: "Path Blitz competition poster",
    starX: 50,
    starY: 78,
  },
  {
    id: "8",
    name: "Steel Striker",
    faction: "neutral",
    hook: "Hold the dohyo ring in head-to-head mechanical sumo.",
    summary:
      "Direct robotic ring combat engineered for low-center grip, wedge geometry, and relentless pushing power.",
    signatureMoment: "Getting your wedge under a heavier rival at the white boundary line.",
    format: "Autonomous or RC dohyo battle",
    teamSize: "TBA",
    fee: "₹300",
    venue: "TBA",
    slot: "TBA",
    formUrl:
      "https://docs.google.com/forms/u/0/d/e/1FAIpQLSdT4zLpvt9PaR6s3JftPrMNM4oaVm4dthVR6gVMgyF7Yaz1Mw/viewform",
    poster: "/posters/steel.webp",
    posterSmall: "/posters/steel-320.webp",
    posterAlt: "Steel Striker competition poster",
    starX: 66,
    starY: 68,
  },
]

export interface CommitteeContact {
  name: string
  role: string
  email: string
  phone: string
}

export const COMMITTEE: CommitteeContact[] = [
  {
    name: "Durgesh Dere",
    role: "Secretary",
    email: "durgesh.dere@vit.edu.in",
    phone: "+91 82685 15454",
  },
  {
    name: "Rahul Ambhore",
    role: "Joint Secretary",
    email: "rahul.ambhore@vit.edu.in",
    phone: "+91 93567 52336",
  },
  {
    name: "Siddhesh Rajguru",
    role: "Joint Secretary",
    email: "siddhesh.rajguru@vit.edu.in",
    phone: "+91 93248 73439",
  },
]

export interface SponsorSlot {
  name: string
  tier: string
  monogram: string
  logoUrl?: string
  logoAlt: string
}

export const SPONSORS: SponsorSlot[] = [
  {
    name: "Vidyalankar Institute of Technology",
    tier: "Host Institution",
    monogram: "VIT",
    logoAlt: "Vidyalankar Institute of Technology official emblem",
  },
  {
    name: "Technical Council VIT",
    tier: "Organizing Body",
    monogram: "TC",
    logoAlt: "Technical Council VIT official emblem",
  },
  {
    name: "Title Partner",
    tier: "2027 Partner Slot",
    monogram: "TBA",
    logoAlt: "ALGORHYTHM 2027 Title Partner slot",
  },
  {
    name: "Associate Partner",
    tier: "2027 Partner Slot",
    monogram: "TBA",
    logoAlt: "ALGORHYTHM 2027 Associate Partner slot",
  },
]

export const GALLERY: { src: string; srcSmall: string; srcLarge: string; alt: string }[] =
  Array.from({ length: 20 }, (_, i) => ({
    src: `/gallery/g${i + 1}-800.webp`,
    srcSmall: `/gallery/g${i + 1}-400.webp`,
    srcLarge: `/gallery/g${i + 1}-1600.webp`,
    alt: `ALGORHYTHM festival floor photograph ${i + 1}`,
  }))

export interface FaqEntry {
  question: string
  answer: string
  linkHref?: string
  linkLabel?: string
}

export const FAQ: FaqEntry[] = [
  {
    question: "How do I register for a competition?",
    answer:
      "Open any mission poster in the Observation Deck to review its format, squad requirements, and entry pass, then use the Register link inside its dossier to submit the official form.",
    linkHref: "#events",
    linkLabel: "Open Observation Deck",
  },
  {
    question: "Where can I check campus reporting times and arena rooms?",
    answer:
      "All festival timings, reporting windows, and room allocations are published in one place on the Launch Manifest as they lock in.",
    linkHref: "#schedule",
    linkLabel: "View Launch Manifest",
  },
  {
    question: "What are the general squad and eligibility rules?",
    answer:
      "Carry a valid college ID card on launch day. Hardware inspections and exact team size limits are listed inside each competition's Mission Dossier and rulebook.",
    linkHref: "#events",
    linkLabel: "Inspect Mission Dossiers",
  },
  {
    question: "Are participation and merit certificates provided?",
    answer:
      "Certificate distribution details and award handoffs are announced on campus by the Technical Council at the close of each competition. Exact breakdown is TBA.",
  },
  {
    question: "Who do I contact for registration or hardware clarifications?",
    answer:
      "Reach out directly to the Technical Council office bearers listed in the Closing Credits via email or phone for any rulebook, power supply, or squad changes.",
    linkHref: "#committee",
    linkLabel: "Contact Office Bearers",
  },
]

export interface NavItem {
  id: string
  label: string
  index: string
}

export const FOOTER_LINKS: NavItem[] = [
  { id: "about", label: "Briefing", index: "II" },
  { id: "factions", label: "Allegiance", index: "III" },
  { id: "events", label: "Observation Deck", index: "IV" },
  { id: "schedule", label: "Launch Manifest", index: "V" },
  { id: "gallery", label: "Archive", index: "V" },
  { id: "committee", label: "Credits", index: "VI" },
  { id: "faq", label: "FAQ", index: "VI" },
]

export const NAV_ITEMS: NavItem[] = FOOTER_LINKS

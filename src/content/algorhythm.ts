import { OFFICIAL_EVENTS } from "./events2027"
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
    "ALGORHYTHM 2027 is the annual technical festival of Vidyalankar Institute of Technology, Mumbai. robotics and coding competitions on 28 January 2027, 09:00 IST.",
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

export const EVENTS: FestivalEvent[] = OFFICIAL_EVENTS as unknown as FestivalEvent[];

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

// OFFICIAL 6-EVENT LINEUP — ALGORHYTHM 2027 (VIT MUMBAI)
// Replace `poster` / `posterSmall` paths once final event posters are ready.
// `portalPath` prepares every event for Step 3's dedicated cinematic portal routes.

import type { FactionId } from "@/content/algorhythm"

export interface OfficialEvent {
  id: string
  slug: string
  code: string
  portalPath: string
  name: string
  faction: FactionId
  poster: string
  posterSmall: string
  posterAlt: string
  hook: string
  summary: string
  signatureMoment: string
  format: string
  teamSize: string
  fee: string
  slot: string
  venue: string
  formUrl: string
  rulebookUrl?: string
  /** Balanced 6-star Constellation Map coordinates (percentage 0..100) */
  starX: number
  starY: number
}

export const OFFICIAL_EVENTS: OfficialEvent[] = [
  {
    id: "1",
    slug: "line-follower",
    code: "LF-01",
    portalPath: "/events/line-follower",
    name: "Line Follower · Path Blitz",
    faction: "rebel",
    poster: "/posters/2027/line-follower.svg",
    posterSmall: "/posters/2027/line-follower.svg",
    posterAlt: "Line Follower Path Blitz — ALGORHYTHM 2027 autonomous robotics arena poster",
    hook: "Build Smart · Follow The Line · Be The Champion.",
    summary:
      "Fully autonomous 1.5 kg bots racing a 12×12 ft flat contrasting course (2 cm black line, 12V DC max). ₹15,000 prize pool on 29 Jan 2027.",
    signatureMoment:
      "Clean high-speed PID recovery through sharp turns, junctions, and track gaps with zero human intervention.",
    format: "Single Timed Autonomous Run",
    teamSize: "1 – 4 Members",
    fee: "₹400",
    slot: "29 Jan 2027",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",
    starX: 14,
    starY: 66,
  },
  {
    id: "2",
    slug: "robo-sumo",
    code: "RS-02",
    portalPath: "/events/robo-sumo",
    name: "Robo Sumo · Steel Striker",
    faction: "empire",
    poster: "/posters/2027/robo-sumo.svg",
    posterSmall: "/posters/2027/robo-sumo.svg",
    posterAlt: "Robo Sumo Steel Striker — ALGORHYTHM 2027 6-foot circular dohyo arena poster",
    hook: "Hold The Ring · Push The Limit · Own The Dohyo.",
    summary:
      "Head-to-head 5 kg manual wedge pushing combat inside a 6-foot 3-zone circular dohyo (300 mm cube, 12V DC, 3 × 1-min point rounds). ₹30,000 prize pool (1st ₹20K · 2nd ₹10K).",
    signatureMoment:
      "Two wedged chassis locked wheel-to-wheel at the red zone edge until raw grip scores the +4 pt ring-out.",
    format: "3 × 1-Min Point Rounds",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "28–31 Jan 2027",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",
    starX: 29,
    starY: 32,
  },
  {
    id: "3",
    slug: "robo-soccer",
    code: "RC-03",
    portalPath: "/events/robo-soccer",
    name: "Robo Soccer",
    faction: "neutral",
    poster: "/posters/2027/robo-soccer.svg",
    posterSmall: "/posters/2027/robo-soccer.svg",
    posterAlt: "Robo Soccer — ALGORHYTHM 2027 robotic football duel poster",
    hook: "Battle · Strategy · Conquer inside the 6×4 ft pitch.",
    summary:
      "Head-to-head 5 kg manual robotic football duel (300 mm max, 12V DC, 41 cm goal posts). ₹30,000 prize pool on 30 Jan 2027.",
    signatureMoment:
      "Threading a razor-tight strike past the defender into the 41 cm goal post.",
    format: "1v1 Robotic Football",
    teamSize: "1 – 4 Members",
    fee: "₹400",
    slot: "30 Jan 2027 · 8 AM – 8 PM",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",
    starX: 44,
    starY: 68,
  },
  {
    id: "4",
    slug: "robo-wars",
    code: "RW-04",
    portalPath: "/events/robo-wars",
    name: "Robo Wars",
    faction: "empire",
    poster: "/posters/2027/robo-wars.svg",
    posterSmall: "/posters/2027/robo-wars.svg",
    posterAlt: "Robo Wars — ALGORHYTHM 2027 flagship combat robotics arena poster",
    hook: "Power · Combat · Domination. Active weapons only inside the sealed cage.",
    summary:
      "The flagship 15 kg electric combat robotics arena (500×500×500 mm, 48 V DC max, mandatory kill switch & failsafe). ₹2,00,000 prize pool across single-elimination 3-minute bouts on Ground 02.",
    signatureMoment:
      "3, 2, 1, Lift-off! Full-speed active-weapon impact lighting up the sealed combat cage.",
    format: "15 kg Single-Elimination Knockout",
    teamSize: "Up to 4 Members",
    fee: "₹2,500",
    slot: "8:00 AM – 8:00 PM",
    venue: "Ground 02",
    formUrl: "#contact",
    starX: 59,
    starY: 28,
  },
  {
    id: "5",
    slug: "codethon",
    code: "CD-05",
    portalPath: "/events/codethon",
    name: "Code-A-Thon",
    faction: "rebel",
    poster: "/posters/2027/codethon.svg",
    posterSmall: "/posters/2027/codethon.svg",
    posterAlt: "Code-A-Thon \u2014 ALGORHYTHM 2027 8-hour industrial hackathon poster",
    hook: "Creative Logic \u00B7 Rapid Coding \u00B7 Real-World Impact.",
    summary:
      "An intensive 8-hour undergraduate software and hardware hackathon across 6 domains (AI & Agents, ML, Social Impact, FinTech, Full Stack, Hardware & IoT). \u20B950,000 prize pool.",
    signatureMoment:
      "Shipping a deployed working prototype under mentor review and live-demoing it before the final jury.",
    format: "Online PPT + 8-Hour In-Person Sprint",
    teamSize: "2 \u2013 4 UG Members",
    fee: "\u20B9400",
    slot: "6 Feb 2027",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",
    starX: 74,
    starY: 64,
  },
  {
    id: "6",
    slug: "robo-race",
    code: "RR-06",
    portalPath: "/events/robo-race",
    name: "Robo Race · Mech Velocity",
    faction: "neutral",
    poster: "/posters/2027/robo-race.svg",
    posterSmall: "/posters/2027/robo-race.svg",
    posterAlt: "Robo Race Mech Velocity — ALGORHYTHM 2027 all-terrain obstacle circuit poster",
    hook: "Lights Out · Full Throttle · 7 Terrain Hurdles.",
    summary:
      "3 kg manual all-terrain racers (300 mm ±5%, 12V DC) attacking marble trays, sand pits, hanging bridges, see-saws, and rocky ramps against the stopwatch. ₹30,000 prize pool (1st ₹20K · 2nd ₹10K).",
    signatureMoment:
      "Launching clean across the hanging bridge and rocky ramp sector without taking a +5s touch penalty.",
    format: "Timed 7-Hurdle Circuit",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "29–31 Jan 2027",
    venue: "VIT Campus, Wadala",
    formUrl: "#contact",
    starX: 88,
    starY: 36,
  },
]

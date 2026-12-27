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
    name: "Line Follower",
    faction: "rebel",
    poster: "/posters/2027/line-follower.svg",
    posterSmall: "/posters/2027/line-follower.svg",
    posterAlt: "Line Follower — ALGORHYTHM 2027 autonomous robotics arena poster placeholder",
    hook: "Zero remote. Pure sensor loops and PID control at full throttle.",
    summary:
      "Build an autonomous bot engineered to read tight hairpins, intersections, and high-speed chicanes faster than every rival on the track.",
    signatureMoment:
      "The final sprint chicane where tuned PID calibration separates clean velocity from overshoot.",
    format: "Timed Autonomous Runs",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "TBA",
    venue: "TBA",
    formUrl: "#contact",
    starX: 14,
    starY: 66,
  },
  {
    id: "2",
    slug: "robo-sumo",
    code: "RS-02",
    portalPath: "/events/robo-sumo",
    name: "Robo Sumo",
    faction: "empire",
    poster: "/posters/2027/robo-sumo.svg",
    posterSmall: "/posters/2027/robo-sumo.svg",
    posterAlt: "Robo Sumo — ALGORHYTHM 2027 dohyo combat arena poster placeholder",
    hook: "Low center of gravity, maximum torque, one ring.",
    summary:
      "Head-to-head mechanical bouts inside the circular dohyo. Out-push, wedge, and force opposing bots across the boundary line to advance.",
    signatureMoment:
      "Two wedged chassis locked wheel-to-wheel at the ring's edge until raw grip decides the bout.",
    format: "1v1 Knockout Rounds",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "TBA",
    venue: "TBA",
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
    posterAlt: "Robo Soccer — ALGORHYTHM 2027 tactical robotics pitch poster placeholder",
    hook: "Fast reflexes, coordinated passing, and ruthless finishing.",
    summary:
      "Pilot agile bots on a live arena pitch. Defend your goal, control the ball through tight tackles, and outscore rival squads before the buzzer.",
    signatureMoment:
      "A last-second counter-attack dribble through two defenders straight into the open net.",
    format: "Matchplay Bracket",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "TBA",
    venue: "TBA",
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
    name: "Robo Race",
    faction: "neutral",
    poster: "/posters/2027/robo-race.svg",
    posterSmall: "/posters/2027/robo-race.svg",
    posterAlt: "Robo Race — ALGORHYTHM 2027 all-terrain obstacle racing arena poster placeholder",
    hook: "Ramps, sand traps, tight chicanes, and raw chassis control.",
    summary:
      "Drive custom-built manual bots through a punishing multi-surface obstacle circuit featuring inclines, switches, bridges, and speed straights against the stopwatch.",
    signatureMoment:
      "Clearing the steep ramp jump at full speed without losing traction into the hairpin.",
    format: "Timed Obstacle Circuit",
    teamSize: "1 – 4 Members",
    fee: "TBA",
    slot: "TBA",
    venue: "TBA",
    formUrl: "#contact",
    starX: 88,
    starY: 36,
  },
]

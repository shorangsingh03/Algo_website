// OFFICIAL 5-EVENT LINEUP — ALGORHYTHM 2027 (VIT MUMBAI)
// Replace `poster` / `posterSmall` paths once final event posters are ready.
// `portalPath` prepares each event for Step 3's dedicated cinematic portal pages.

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
  /** Balanced 5-star Constellation Map coordinates (percentage 0..100) */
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
    starX: 16,
    starY: 64,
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
    starX: 35,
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
    starX: 52,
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
    posterAlt: "Robo Wars — ALGORHYTHM 2027 flagship combat robotics arena poster placeholder",
    hook: "Heavy steel, kinetic weapons, and sparks inside the cage.",
    summary:
      "The flagship combat robotics showdown of ALGORHYTHM 2027. Pit custom armored machines with spinners, lifters, and wedges against each other until only one survives.",
    signatureMoment:
      "Full-speed weapon-on-weapon impact lighting up the polycarbonate arena cage.",
    format: "Armored Cage Knockout",
    teamSize: "2 – 5 Members",
    fee: "TBA",
    slot: "TBA",
    venue: "TBA",
    formUrl: "#contact",
    starX: 70,
    starY: 30,
  },
  {
    id: "5",
    slug: "codethon",
    code: "CD-05",
    portalPath: "/events/codethon",
    name: "Codethon",
    faction: "rebel",
    poster: "/posters/2027/codethon.svg",
    posterSmall: "/posters/2027/codethon.svg",
    posterAlt: "Codethon — ALGORHYTHM 2027 competitive programming arena poster placeholder",
    hook: "Clean logic under pressure. Every millisecond and edge case counts.",
    summary:
      "A high-intensity algorithmic programming showdown testing data structures, optimization, and debugging speed against the clock.",
    signatureMoment:
      "Watching all green test cases lock in on the final hard problem with seconds left.",
    format: "Timed Coding Rounds",
    teamSize: "1 – 2 Members",
    fee: "TBA",
    slot: "TBA",
    venue: "TBA",
    formUrl: "#contact",
    starX: 86,
    starY: 58,
  },
]

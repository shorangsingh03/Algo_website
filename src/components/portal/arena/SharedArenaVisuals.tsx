import { memo } from "react"
import type { SharedArenaContent } from "@/content/events/arenaTypes"
import { PORTAL_TEXT_V3 } from "@/components/portal/arena/portalFlags"

export const ArenaSchematicSvg = memo(function ArenaSchematicSvg({
  variant,
  accentHex,
  secondaryHex,
  goldHex,
  v3Simplified = PORTAL_TEXT_V3,
}: {
  variant: SharedArenaContent["theme"]["variant"]
  accentHex: string
  secondaryHex: string
  goldHex: string
  v3Simplified?: boolean
}) {
  // V3 Simplified Diagrams (Part 1: Line Follower & Robo Sumo) — ALL labels >= 12px, zero repeated figures
  if (v3Simplified && variant === "line-follower") {
    return (
      <svg
        viewBox="0 0 280 154"
        width={280}
        height={154}
        className="h-auto w-[260px] max-w-full sm:w-[280px]"
        aria-label="Line Follower 12 by 12 ft flat contrast track schematic"
      >
        <rect
          x="10"
          y="24"
          width="260"
          height="104"
          fill="rgba(5,5,5,0.48)"
          stroke="rgba(243,239,230,0.28)"
          strokeWidth="1.2"
        />
        <path
          d="M 32 106 L 98 106 L 98 52 C 98 40 144 40 144 64 C 144 88 188 88 188 54 L 244 54 L 244 104 L 176 104"
          fill="none"
          stroke={accentHex}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="176"
          y1="104"
          x2="138"
          y2="104"
          stroke={goldHex}
          strokeWidth="2.4"
          strokeDasharray="5 5"
        />
        <circle cx="32" cy="106" r="5" fill="#050505" stroke={accentHex} strokeWidth="2" />
        <circle cx="138" cy="104" r="5" fill={accentHex} />
        <text x="140" y="16" textAnchor="middle" fill="#F3EFE6" fontSize="12.5" fontFamily="monospace" letterSpacing="1.2">
          12 × 12 FT TRACK
        </text>
        <text x="36" y="146" textAnchor="start" fill="#F3EFE6" fontSize="12" fontFamily="monospace">
          START
        </text>
        <text x="244" y="146" textAnchor="end" fill={accentHex} fontSize="12" fontFamily="monospace">
          GAPS + TURNS
        </text>
      </svg>
    )
  }

  if (v3Simplified && variant === "robo-sumo") {
    return (
      <svg
        viewBox="0 0 340 164"
        width={340}
        height={164}
        className="h-auto w-[280px] max-w-full sm:w-[320px]"
        aria-label="Robo Sumo circular 3-zone dohyo schematic"
      >
        {/* Outer Blue Zone */}
        <circle cx="170" cy="82" r="64" fill="rgba(5,5,5,0.42)" stroke="rgba(243,239,230,0.45)" strokeWidth="1.5" />
        {/* Middle Black Zone */}
        <circle cx="170" cy="82" r="46" fill="rgba(5,5,5,0.58)" stroke="rgba(243,239,230,0.28)" strokeWidth="1.2" />
        {/* Inner Red Zone */}
        <circle cx="170" cy="82" r="24" fill="rgba(249,115,22,0.16)" stroke={accentHex} strokeWidth="1.8" />
        {/* Opposite White Start Lines */}
        <line x1="136" y1="70" x2="136" y2="94" stroke="#F3EFE6" strokeWidth="2.4" />
        <line x1="204" y1="70" x2="204" y2="94" stroke="#F3EFE6" strokeWidth="2.4" />
        <polygon points="126,74 140,82 126,90" fill={accentHex} />
        <polygon points="214,74 200,82 214,90" fill="#F3EFE6" />
        <text x="170" y="14" textAnchor="middle" fill="#F3EFE6" fontSize="12.5" fontFamily="monospace" letterSpacing="1.2">
          3-ZONE CIRCULAR DOHYO
        </text>
        <text x="52" y="86" textAnchor="middle" fill="#F3EFE6" fontSize="12" fontFamily="monospace">
          RED
        </text>
        <text x="292" y="86" textAnchor="middle" fill={accentHex} fontSize="12" fontFamily="monospace">
          RING-OUT
        </text>
      </svg>
    )
  }

  if (v3Simplified && variant === "robo-soccer") {
    return (
      <svg
        viewBox="0 0 320 160"
        width={320}
        height={160}
        className="h-auto w-full max-w-[260px]"
        aria-label="Robo Soccer 6 by 4 ft pitch schematic"
      >
        <text x="160" y="15" textAnchor="middle" fill="#F3EFE6" fontSize="12.5" fontFamily="monospace" letterSpacing="1.4">
          6 × 4 FT PITCH · 1V1
        </text>
        <rect
          x="22"
          y="28"
          width="276"
          height="100"
          fill="rgba(5,5,5,0.62)"
          stroke="rgba(243,239,230,0.42)"
          strokeWidth="1.5"
        />
        {/* Penalty boxes */}
        <rect x="22" y="50" width="32" height="56" fill="none" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.2" />
        <rect x="266" y="50" width="32" height="56" fill="none" stroke="rgba(243,239,230,0.35)" strokeWidth="1.2" />
        {/* Centre line & circle */}
        <line
          x1="160"
          y1="28"
          x2="160"
          y2="128"
          stroke={accentHex}
          strokeOpacity="0.65"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
        <circle cx="160" cy="78" r="22" fill="none" stroke="rgba(243,239,230,0.38)" strokeWidth="1.2" />
        <circle cx="160" cy="78" r="5" fill={accentHex} />
        {/* Left & Right 41 cm Goals */}
        <rect x="8" y="56" width="14" height="44" fill="rgba(56,189,248,0.22)" stroke={accentHex} strokeWidth="2" />
        <rect x="298" y="56" width="14" height="44" fill="rgba(243,239,230,0.14)" stroke="#F3EFE6" strokeWidth="2" />
        {/* Two Competing Bots */}
        <rect x="84" y="68" width="20" height="20" rx="3" fill="#050505" stroke={accentHex} strokeWidth="2" />
        <rect x="216" y="68" width="20" height="20" rx="3" fill="#050505" stroke="#F3EFE6" strokeWidth="2" />
        <text x="160" y="150" textAnchor="middle" fill={accentHex} fontSize="12" fontFamily="monospace" letterSpacing="1.3">
          41 CM GOAL POSTS
        </text>
      </svg>
    )
  }

  if (v3Simplified && variant === "robo-race") {
    return (
      <svg
        viewBox="0 0 320 156"
        width={320}
        height={156}
        className="h-auto w-full max-w-[260px]"
        aria-label="Robo Race Mech Velocity 3-sector obstacle circuit schematic"
      >
        <text x="160" y="15" textAnchor="middle" fill="#F3EFE6" fontSize="12.5" fontFamily="monospace" letterSpacing="1.3">
          3-SECTOR CIRCUIT · 7 HURDLES
        </text>
        <rect
          x="10"
          y="28"
          width="300"
          height="98"
          fill="rgba(5,5,5,0.62)"
          stroke="rgba(243,239,230,0.34)"
          strokeWidth="1.4"
        />
        <path
          d="M 34 104 L 104 104 C 128 104 134 80 112 72 L 78 62 C 58 54 64 44 92 44 L 204 44 C 234 44 240 66 214 74 L 194 80 C 174 86 186 104 216 104 L 286 104"
          fill="none"
          stroke={accentHex}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="34" cy="104" r="5" fill="#050505" stroke="#F3EFE6" strokeWidth="2" />
        <circle cx="116" cy="44" r="5" fill="#050505" stroke={accentHex} strokeWidth="2" />
        <circle cx="216" cy="104" r="5" fill="#050505" stroke={accentHex} strokeWidth="2" />
        <circle cx="286" cy="104" r="5" fill="#F3EFE6" />
        <text x="20" y="146" textAnchor="start" fill="#F3EFE6" fontSize="12" fontFamily="monospace">
          S-01 SAND
        </text>
        <text x="160" y="146" textAnchor="middle" fill={accentHex} fontSize="12" fontFamily="monospace">
          S-02 BRIDGES
        </text>
        <text x="300" y="146" textAnchor="end" fill="#F3EFE6" fontSize="12" fontFamily="monospace">
          S-03 RAMPS
        </text>
      </svg>
    )
  }

  if (variant === "robo-sumo") {
    return (
      <svg
        viewBox="0 0 420 220"
        className="h-auto w-full max-w-[420px]"
        aria-label="Steel Striker Robo Sumo 6-foot 3-zone circular dohyo schematic"
      >
        <rect x="14" y="18" width="392" height="184" fill="rgba(5,5,5,0.45)" stroke="rgba(243,239,230,0.16)" strokeWidth="1" />
        {/* Outer Blue Zone */}
        <circle cx="210" cy="110" r="82" fill="rgba(56,189,248,0.10)" stroke="#38BDF8" strokeWidth="1.6" />
        {/* Middle Black Zone */}
        <circle cx="210" cy="110" r="62" fill="rgba(5,5,5,0.85)" stroke="rgba(243,239,230,0.4)" strokeWidth="1.4" />
        {/* Inner Red Zone */}
        <circle cx="210" cy="110" r="34" fill="rgba(239,68,68,0.18)" stroke={secondaryHex} strokeWidth="1.8" />
        {/* Opposite White Start Lines */}
        <line x1="166" y1="96" x2="166" y2="124" stroke="#F3EFE6" strokeWidth="2.5" />
        <line x1="254" y1="96" x2="254" y2="124" stroke="#F3EFE6" strokeWidth="2.5" />
        {/* Two Wedge Bots Facing Off */}
        <polygon points="158,101 174,110 158,119" fill={accentHex} />
        <polygon points="262,101 246,110 262,119" fill={goldHex} />
        {/* Scoring callouts */}
        <text x="210" y="113" textAnchor="middle" fill="#F3EFE6" fontSize="9.5" fontFamily="monospace" fontWeight="600">
          RED +2 PT
        </text>
        <text x="336" y="72" textAnchor="middle" fill="#38BDF8" fontSize="9" fontFamily="monospace">
          BLUE OUTER
        </text>
        <text x="336" y="85" textAnchor="middle" fill={goldHex} fontSize="9" fontFamily="monospace">
          RING-OUT +4 PT
        </text>
        <text x="210" y="13" textAnchor="middle" fill="#F3EFE6" fontSize="10" fontFamily="monospace" letterSpacing="1.6">
          6 FT DIAMETER · 3-ZONE CIRCULAR DOHYO
        </text>
        <text x="210" y="215" textAnchor="middle" fill={goldHex} fontSize="9.5" fontFamily="monospace" letterSpacing="1.4">
          3 × 1 MIN ROUNDS · 5 KG MAX · PASSIVE WEDGE ONLY
        </text>
      </svg>
    )
  }

  if (variant === "robo-soccer") {
    return (
      <svg
        viewBox="0 0 420 220"
        className="h-auto w-full max-w-[420px]"
        aria-label="Robo Soccer 6 by 4 feet football arena schematic"
      >
        <rect x="28" y="20" width="364" height="180" fill="rgba(5,5,5,0.52)" stroke="rgba(243,239,230,0.3)" strokeWidth="1.5" />
        {/* Center line & circle */}
        <line x1="210" y1="20" x2="210" y2="200" stroke="rgba(243,239,230,0.22)" strokeWidth="1.2" strokeDasharray="4 4" />
        <circle cx="210" cy="110" r="30" fill="none" stroke="rgba(243,239,230,0.24)" strokeWidth="1.2" />
        <circle cx="210" cy="110" r="6" fill={goldHex} />
        {/* Left Goal (Blue - 41 cm) */}
        <rect x="12" y="76" width="16" height="68" fill="rgba(56,189,248,0.14)" stroke={accentHex} strokeWidth="2" />
        <rect x="28" y="60" width="44" height="100" fill="none" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.2" />
        {/* Right Goal (Crimson - 41 cm) */}
        <rect x="392" y="76" width="16" height="68" fill="rgba(244,63,94,0.14)" stroke={secondaryHex} strokeWidth="2" />
        <rect x="348" y="60" width="44" height="100" fill="none" stroke={secondaryHex} strokeOpacity="0.45" strokeWidth="1.2" />
        {/* Bots */}
        <rect x="112" y="96" width="28" height="28" rx="4" fill="#050505" stroke={accentHex} strokeWidth="2" />
        <rect x="280" y="96" width="28" height="28" rx="4" fill="#050505" stroke={secondaryHex} strokeWidth="2" />
        {/* Labels */}
        <text x="210" y="13" textAnchor="middle" fill="#F3EFE6" fontSize="10" fontFamily="monospace" letterSpacing="1.6">
          6 FT × 4 FT ARENA · 1V1 DUEL
        </text>
        <text x="210" y="215" textAnchor="middle" fill={goldHex} fontSize="10" fontFamily="monospace" letterSpacing="1.4">
          GOAL POSTS: 41 CM (16 IN) · 5 KG MAX
        </text>
      </svg>
    )
  }

  if (variant === "robo-race") {
    return (
      <svg
        viewBox="0 0 420 220"
        className="h-auto w-full max-w-[420px]"
        aria-label="Mech Velocity F1-inspired 7-hurdle race circuit schematic"
      >
        <rect x="14" y="18" width="392" height="184" fill="rgba(5,5,5,0.52)" stroke="rgba(243,239,230,0.22)" strokeWidth="1.2" />
        {/* F1 Sector Circuit Path */}
        <path
          d="M 48 164 L 140 164 C 174 164 184 128 154 114 L 96 90 C 66 78 74 44 116 44 L 252 44 C 296 44 304 82 268 96 L 234 110 C 204 122 222 164 266 164 L 368 164"
          fill="none"
          stroke={accentHex}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Sector nodes */}
        {[
          { x: 48, y: 164, lbl: "START", c: goldHex },
          { x: 146, y: 158, lbl: "S1 SAND", c: accentHex },
          { x: 118, y: 44, lbl: "S2 BRIDGES", c: secondaryHex },
          { x: 282, y: 74, lbl: "SEESAW", c: secondaryHex },
          { x: 266, y: 164, lbl: "S3 RAMPS", c: accentHex },
          { x: 368, y: 164, lbl: "FINISH", c: goldHex },
        ].map((n) => (
          <g key={n.lbl}>
            <circle cx={n.x} cy={n.y} r="6.5" fill="#050505" stroke={n.c} strokeWidth="2" />
            <text x={n.x} y={n.y - 12} textAnchor="middle" fill="#F3EFE6" fontSize="9.5" fontFamily="monospace" letterSpacing="1.2">
              {n.lbl}
            </text>
          </g>
        ))}
        <text x="210" y="13" textAnchor="middle" fill={goldHex} fontSize="10" fontFamily="monospace" letterSpacing="1.6">
          MECH VELOCITY · 3 SECTORS · 7 HURDLES
        </text>
        <text x="210" y="215" textAnchor="middle" fill="rgba(243,239,230,0.8)" fontSize="9.5" fontFamily="monospace" letterSpacing="1.4">
          NET TIME RANKING · 3 KG · 12V DC
        </text>
      </svg>
    )
  }

  // Default: Line Follower (PATH BLITZ) 12x12 ft continuous spline track
  return (
    <svg
      viewBox="0 0 420 220"
      className="h-auto w-full max-w-[420px]"
      aria-label="Line Follower Path Blitz 12 by 12 feet autonomous track schematic"
    >
      <rect x="24" y="20" width="372" height="180" fill="rgba(5,5,5,0.52)" stroke="rgba(243,239,230,0.25)" strokeWidth="1.2" />
      {/* Continuous 2 cm contrasting path with sharp turn, junction & gap */}
      <path
        d="M 56 168 L 154 168 L 154 64 C 154 44 218 44 218 80 C 218 116 276 116 276 74 L 352 74 L 352 162 L 244 162"
        fill="none"
        stroke={accentHex}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Dashed discontinuity gap indicator */}
      <line x1="244" y1="162" x2="196" y2="162" stroke={goldHex} strokeWidth="2.5" strokeDasharray="5 6" />
      {/* Start & Finish nodes */}
      <circle cx="56" cy="168" r="6" fill="#050505" stroke={goldHex} strokeWidth="2.2" />
      <circle cx="196" cy="162" r="6" fill={goldHex} />
      <text x="56" y="186" textAnchor="middle" fill={goldHex} fontSize="9.5" fontFamily="monospace">START</text>
      <text x="154" y="54" textAnchor="middle" fill="#F3EFE6" fontSize="9" fontFamily="monospace">90° TURN</text>
      <text x="276" y="60" textAnchor="middle" fill="#F3EFE6" fontSize="9" fontFamily="monospace">CURVE</text>
      <text x="220" y="182" textAnchor="middle" fill={goldHex} fontSize="9" fontFamily="monospace">GAP</text>
      <text x="210" y="13" textAnchor="middle" fill="#F3EFE6" fontSize="10" fontFamily="monospace" letterSpacing="1.6">
        12 FT × 12 FT FLAT CONTRAST ARENA
      </text>
      <text x="210" y="215" textAnchor="middle" fill={secondaryHex} fontSize="9.5" fontFamily="monospace" letterSpacing="1.4">
        2 CM BLACK LINE · 1.5 KG · FULLY AUTONOMOUS
      </text>
    </svg>
  )
})

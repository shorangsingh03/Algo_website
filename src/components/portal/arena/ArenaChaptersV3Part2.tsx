import { memo, useState, type ReactNode } from "react"
import { motion } from "framer-motion"
import { ArrowDown, ArrowUpRight, Check, FileText, Phone, X } from "lucide-react"
import type { ArenaChaptersProps, HeroMetricItem, OtherArenaLink } from "@/components/portal/arena/ArenaChaptersRenderer"
import { ROBO_RACE_TEXT_V4, buildFeatheredScrim, getPortalEntrance } from "@/components/portal/arena/portalFlags"
import RoboRaceChaptersV4 from "@/components/portal/arena/RoboRaceChaptersV4"
import { getPortalChapterGrade } from "@/components/portal/arena/portalSceneGrade"
import { navigateTo } from "@/lib/router"
import { ArenaSchematicSvg } from "@/components/portal/arena/SharedArenaVisuals"

function TextBlockScrim({
  alpha,
  className = "",
  children,
}: {
  alpha: number
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`ar-v3-scrim-wrap ${className}`}>
      <div
        aria-hidden="true"
        className="ar-v3-scrim-bg"
        style={{ background: buildFeatheredScrim(alpha) }}
      />
      <div className="ar-v3-scrim-content">{children}</div>
    </div>
  )
}

function V3MetricValue({ m, goldHex }: { m: HeroMetricItem; goldHex: string }) {
  return (
    <dd
      className="ar-v3-stat font-semibold"
      style={{ color: m.isMoney ? goldHex : "#F3EFE6" }}
    >
      {m.id === "prize" ? (
        <>
          <span className="sr-only">{m.finalVal}</span>
          <span aria-hidden="true">{m.displayVal}</span>
        </>
      ) : (
        m.displayVal
      )}
    </dd>
  )
}

function V3OtherArenasLine({
  otherArenas,
  accentHex,
  onUiTick,
  alignRight = false,
  centered = false,
}: {
  otherArenas: OtherArenaLink[]
  accentHex: string
  onUiTick: () => void
  alignRight?: boolean
  centered?: boolean
}) {
  return (
    <nav
      aria-label="Other arenas"
      className={`mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-[#F3EFE6]/15 pt-2.5 ${
        centered ? "justify-center" : alignRight ? "lg:justify-end" : ""
      }`}
    >
      <span className="font-mono-hud ar-v3-label shrink-0">Arenas</span>
      {otherArenas.map((other) =>
        other.available ? (
          <button
            key={other.slug}
            type="button"
            onClick={() => {
              onUiTick()
              navigateTo(other.path)
            }}
            className="font-mono-hud ar-v3-label ar-tabular inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap transition hover:text-white lg:min-h-[36px]"
            style={{ color: accentHex }}
          >
            <span>
              {other.number} {other.name.split(" · ")[0]}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <span
            key={other.slug}
            className="font-mono-hud ar-v3-label ar-tabular inline-flex min-h-[44px] items-center whitespace-nowrap text-[#F3EFE6]/45 lg:min-h-[36px]"
          >
            {other.number} {other.name}
          </span>
        ),
      )}
    </nav>
  )
}

// Concise V3 copy slices (zero changes to src/content/events/*.ts, strict safe-area compliance)
const RS_SPEC_SHORT: Record<string, string> = {
  dim: "300 mm cube cap",
  weight: "Pre-match weigh-in",
  power: "Protected DC pack",
  ctrl: "2m wire or wireless",
}
const RS_ALLOWED_V3 = [
  "Manual wired (2m wire + spare) or wireless control",
  "12V DC electric power with protected batteries",
  "One designated operator controlling the robot",
]
const RS_NOT_ALLOWED_V3 = [
  "Mid-match battery swap, AC supply, or arena damage",
  "Unnecessary dashing (foul) or extra arena members",
  "Suction cups, glue, sticky treads, or grip aids",
]
const RS_RULES_V3 = [
  {
    num: "01",
    title: "Pre-Match Inspection",
    line: "Full referee clearance before kickoff; every hardware change requires re-inspection.",
  },
  {
    num: "02",
    title: "Slot & Surveillance",
    line: "Report strictly on time under surveillance; missed match slots mean instant DQ.",
  },
  {
    num: "03",
    title: "Fair Play Authority",
    line: "Reckless dashing draws fouls; Referee and Event Manager calls are final.",
  },
]
const RS_TIMELINE_V3 = [
  { win: "08:00 AM", phase: "Reporting & Tech Check" },
  { win: "Morning", phase: "Fixture Draw & Kickoff" },
  { win: "Afternoon", phase: "Knockout Progression" },
  { win: "Evening", phase: "Finals & Podium" },
]

const RR_SPEC_SHORT: Record<string, string> = {
  dim: "300 mm cube (±5%)",
  weight: "Scrutineering cap",
  power: "Sealed + E-stop",
  ctrl: "2m wire or wireless",
}
const RR_HURDLE_SECTORS = [
  { code: "S-01", name: "Traction", detail: "Marble tray & deep sand pit" },
  { code: "S-02", name: "Balance", detail: "Slotted bridges, hanging spans & see-saw" },
  { code: "S-03", name: "Climb", detail: "Rocky ramps & slanting incline" },
]
const RR_PASS_V3 = [
  "Wheels or tracks, manual wired (2m) or wireless",
  "Sealed 12V DC pack + manual disconnect & E-stop",
  "Ready-made gears operated by one driver",
]
const RR_DQ_V3 = [
  "LEGO kits, gripping aids, suction, or glue",
  "AC supply, IC engines, or mid-match battery swap",
  "Arena damage or unprotected battery terminals",
]
const RR_TELEMETRY_V3 = [
  {
    code: "01",
    title: "Qualification & Net Time",
    line: "Pre-run safety check; lowest net time wins. Must move 1 in within 30s.",
  },
  {
    code: "02",
    title: "Pit Stop & Penalties",
    line: "Manual placement adds +5s. One 3-minute pit timeout with own tools.",
  },
  {
    code: "03",
    title: "Track & Stewards",
    line: "One handler inside circuit with valid Student ID. Steward calls are final.",
  },
]

function ArenaChaptersV3Part2(props: ArenaChaptersProps & { liteMode?: boolean }) {
  const {
    arena,
    activeBeat,
    enterY,
    exitY,
    stageExitTransition,
    heroMetrics,
    livePrize,
    liveFee,
    liveVenue,
    liveRulebook,
    validContacts,
    otherArenas,
    onRegisterClick,
    onJumpToChapter,
    onUiTick,
    liteMode = false,
  } = props

  const [rsSpecsTab, setRsSpecsTab] = useState<"allowed" | "banned">("allowed")
  const [rrSpecsTab, setRrSpecsTab] = useState<"pass" | "dq">("pass")
  const chapters = arena.chapters
  const { accentHex, secondaryHex, goldHex } = arena.theme
  const grade = getPortalChapterGrade(arena.slug, activeBeat)
  const scrimAlpha = grade.scrimAlpha
  const stageEnter = getPortalEntrance(liteMode, 0)

  // ============================================================================
  // ROBO SOCCER (CYAN): Frameless Championship Cinema Layout
  // Zero clunky boxes — razor-sharp editorial typography, crisp hairlines,
  // directional edge feathers, zero truncated text, and 70% open cinema!
  // ============================================================================
  if (arena.theme.variant === "robo-soccer") {
    // 01 HERO: Top-left clean tag + top-right frameless pitch lines;
    //          Bottom-anchored monumental ROBO SOCCER + sleek hairline stat bar + buttons.
    if (activeBeat === chapters[0].id) {
      return (
        <motion.section
          key="rs-v3-01"
          aria-label={chapters[0].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-rs-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
        >
          {/* Top Row: Clean Eyebrow Left | Frameless Pitch Diagram Right */}
          <div className="mx-auto flex w-full max-w-[1280px] items-start justify-between gap-4">
            <TextBlockScrim alpha={0.42} className="inline-block">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 0)}
                className="flex items-center gap-2.5"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accentHex, boxShadow: `0 0 10px ${accentHex}` }}
                />
                <span className="font-mono-hud ar-v3-eyebrow tracking-[0.22em]">
                  {arena.code}
                </span>
              </motion.div>
            </TextBlockScrim>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="hidden sm:block"
            >
              <TextBlockScrim alpha={0.38}>
                <div className="w-[215px]">
                  <ArenaSchematicSvg
                    variant="robo-soccer"
                    accentHex={accentHex}
                    secondaryHex={secondaryHex}
                    goldHex={goldHex}
                    v3Simplified
                  />
                </div>
              </TextBlockScrim>
            </motion.div>
          </div>

          {/* Frameless Bottom Cinema Lockup — smooth bottom feather, zero boxy border */}
          <div className="ar-rs-bottom-feather -mx-5 mt-auto px-5 pb-1 pt-12 sm:-mx-10 sm:px-10 lg:-ml-14 lg:-mr-24 lg:pl-14 lg:pr-24">
            <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, 1)}
                  className="font-wordmark ar-rs-hero-display font-bold uppercase whitespace-nowrap"
                >
                  {arena.title}
                </motion.h1>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, 2)}
                  className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1"
                >
                  <span className="h-[2px] w-7 shrink-0" style={{ backgroundColor: accentHex }} aria-hidden="true" />
                  <p className="font-mono-hud ar-v3-label text-[#F3EFE6]">{arena.motto}</p>
                  <span className="font-mono-hud ar-v3-label text-[#F3EFE6]/55">·</span>
                  <span className="font-mono-hud ar-v3-eyebrow">6 × 4 FT PITCH · 41 CM GOALS</span>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, 3)}
                  className="mt-4 flex flex-wrap items-center gap-3.5"
                >
                  <button
                    type="button"
                    onClick={onRegisterClick}
                    className="ar-rs-btn-primary font-mono-hud ar-v3-label inline-flex min-h-[46px] items-center gap-2.5 px-7 font-semibold"
                  >
                    <span>Lock Kickoff Slot</span>
                    <ArrowUpRight className="h-4 w-4 text-[#050505]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToChapter(chapters[1].id)}
                    className="ar-rs-btn-ghost font-mono-hud ar-v3-label inline-flex min-h-[46px] items-center gap-2 px-5 text-[#F3EFE6]"
                  >
                    <span>Machine Specs</span>
                    <ArrowDown className="h-4 w-4" style={{ color: accentHex }} />
                  </button>
                </motion.div>
              </div>

              {/* Frameless Hairline 2x2 Readout (zero boxy card) */}
              <motion.dl
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 3)}
                className="grid w-full grid-cols-2 gap-x-8 gap-y-3 border-t border-[#F3EFE6]/20 pt-3 lg:w-auto lg:min-w-[400px] lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0"
              >
                {heroMetrics.map((m) => (
                  <div key={m.id}>
                    <dt className="font-mono-hud ar-v3-label">{m.label}</dt>
                    <V3MetricValue m={m} goldHex={goldHex} />
                  </div>
                ))}
              </motion.dl>
            </div>
          </div>
        </motion.section>
      )
    }

    // 02 MACHINE SPECS: Frameless Left Editorial Column (<= 485px) over smooth left feather;
    //                   Right 60% shows the razor-sharp robotic assembly arm wide open!
    if (activeBeat === chapters[1].id) {
      return (
        <motion.section
          key="rs-v3-02"
          aria-label={chapters[1].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-rs-stage ar-rs-left-feather ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-center overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
        >
          <div className="mx-auto w-full max-w-[1280px]">
            <div className="w-full lg:max-w-[485px]">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 0)}
                className="flex items-center gap-2.5"
              >
                <span className="h-[2px] w-6" style={{ backgroundColor: accentHex }} aria-hidden="true" />
                <span className="font-mono-hud ar-v3-eyebrow">{chapters[1].tag}</span>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 1)}
                className="font-wordmark ar-rs-chapter-title mt-1.5 font-bold uppercase"
              >
                {arena.specsHeading}
              </motion.h2>

              {/* Frameless 2x2 Key Specs with clean complete notes (ZERO "..." truncation!) */}
              <motion.dl
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 2)}
                className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3.5 border-y border-[#F3EFE6]/20 py-3.5"
              >
                {arena.keySpecs.map((sp) => (
                  <div key={sp.id} className="border-l-2 pl-3" style={{ borderColor: accentHex }}>
                    <dt className="font-mono-hud ar-v3-label">{sp.label}</dt>
                    <dd className="ar-rs-spec-num mt-0.5 font-bold text-[#F3EFE6]">
                      {sp.figure}
                    </dd>
                    <dd className="ar-v3-caption mt-0.5 whitespace-nowrap text-[13px]">
                      {RS_SPEC_SHORT[sp.id] ?? sp.note}
                    </dd>
                  </div>
                ))}
              </motion.dl>

              {/* Clean Underline Allowed / Restricted Switcher */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 3)}
                className="mt-4"
              >
                <div
                  className="flex items-center gap-6 border-b border-[#F3EFE6]/20"
                  role="tablist"
                  aria-label="Robo Soccer build rules"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rsSpecsTab === "allowed"}
                    onClick={() => setRsSpecsTab("allowed")}
                    className="font-mono-hud ar-v3-label min-h-[42px] border-b-2 pb-2 transition lg:min-h-[36px]"
                    style={{
                      borderColor: rsSpecsTab === "allowed" ? accentHex : "transparent",
                      color: rsSpecsTab === "allowed" ? "#F3EFE6" : "rgba(243,239,230,0.55)",
                    }}
                  >
                    Allowed (3)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rsSpecsTab === "banned"}
                    onClick={() => setRsSpecsTab("banned")}
                    className="font-mono-hud ar-v3-label min-h-[42px] border-b-2 pb-2 transition lg:min-h-[36px]"
                    style={{
                      borderColor: rsSpecsTab === "banned" ? "#F59E0B" : "transparent",
                      color: rsSpecsTab === "banned" ? "#F3EFE6" : "rgba(243,239,230,0.55)",
                    }}
                  >
                    Restricted (3)
                  </button>
                </div>

                <ul className="mt-3 space-y-2">
                  {(rsSpecsTab === "allowed" ? RS_ALLOWED_V3 : RS_NOT_ALLOWED_V3).map((line) => (
                    <li key={line} className="ar-v3-list flex items-start gap-2.5 text-[15.5px]">
                      {rsSpecsTab === "allowed" ? (
                        <Check className="mt-1 h-4 w-4 shrink-0" style={{ color: accentHex }} aria-hidden="true" />
                      ) : (
                        <X className="mt-1 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                      )}
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </motion.section>
      )
    }

    // 03 STRICT PITCH DISCIPLINE: Frameless Top-Left Heading + Sleek 3-Column Bottom Strip
    //                             Upper 62% of steady headlights-on-turf shot completely open!
    if (activeBeat === chapters[2].id) {
      return (
        <motion.section
          key="rs-v3-03"
          aria-label={chapters[2].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-rs-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
        >
          <div className="mx-auto w-full max-w-[1280px]">
            <TextBlockScrim alpha={0.42} className="max-w-lg">
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 0)}
                className="font-mono-hud ar-v3-eyebrow block"
              >
                {chapters[2].tag}
              </motion.span>
              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 1)}
                className="font-wordmark ar-rs-chapter-title mt-1 font-bold uppercase"
              >
                {arena.rulesHeading}
              </motion.h2>
            </TextBlockScrim>
          </div>

          <div className="ar-rs-bottom-feather -mx-5 mt-auto px-5 pb-1 pt-10 sm:-mx-10 sm:px-10 lg:-ml-14 lg:-mr-24 lg:pl-14 lg:pr-24">
            <ol className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-5 border-t border-[#F3EFE6]/20 pt-4 lg:grid-cols-3 lg:gap-10">
              {RS_RULES_V3.map((rule, idx) => (
                <motion.li
                  key={rule.num}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, idx + 1)}
                  className="border-t-2 pt-3"
                  style={{ borderColor: accentHex }}
                >
                  <span className="font-mono-hud ar-v3-eyebrow ar-tabular block">
                    RULE {rule.num}
                  </span>
                  <h3 className="ar-v3-shadow mt-1 text-[18px] font-semibold leading-snug text-[#F3EFE6]">
                    {rule.title}
                  </h3>
                  <p className="ar-v3-caption mt-1 text-[#F3EFE6]/90">
                    {rule.line}
                  </p>
                </motion.li>
              ))}
            </ol>
          </div>
        </motion.section>
      )
    }

    // 04 STATEMENT: Pure Cinema Focal Beat — Left-Aligned Monumental Numeral over Ball Charge!
    if (activeBeat === chapters[3].id) {
      return (
        <motion.section
          key="rs-v3-04"
          aria-label={chapters[3].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-rs-stage pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-center px-5 sm:px-10 lg:pl-14 lg:pr-24"
        >
          <div className="mx-auto w-full max-w-[1280px]">
            <TextBlockScrim alpha={0.42} className="w-full max-w-[560px]">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 0)}
                className="flex items-center gap-2.5"
              >
                <span className="h-[2px] w-7" style={{ backgroundColor: accentHex }} aria-hidden="true" />
                <span className="font-mono-hud ar-v3-eyebrow">{chapters[3].tag}</span>
              </motion.div>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 1)}
                className="ar-rs-cinema-figure font-wordmark mt-2 font-bold"
              >
                {arena.cinemaBeat.heroFigure}
              </motion.p>

              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 2)}
                className="font-wordmark ar-rs-chapter-title mt-2 font-bold uppercase"
              >
                {arena.cinemaBeat.headline}
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 3)}
                className="ar-v3-body mt-2.5"
              >
                {arena.cinemaBeat.subline}
              </motion.p>

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 4)}
                className="font-mono-hud ar-v3-eyebrow ar-tabular mt-4"
              >
                41 CM GOALS · 5 KG CLASS · 1V1 DUEL
              </motion.p>
            </TextBlockScrim>
          </div>
        </motion.section>
      )
    }

    // 05 ENTRY: Symmetrical Championship Hangar Finale
    // Full-bleed seamless bottom gradient reaching bottom: 0 (zero floating gap above footer!),
    // symmetrical centered header framed inside the hangar viewport sky, open glowing stadium
    // middle, and a connected 4-stage matchday rail + balanced prize/CTA/contacts dock below.
    return (
      <motion.section
        key="rs-v3-05"
        aria-label={chapters[4].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-rs-stage ar-rs-finale-bg ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:px-16"
      >
        {/* Top-Center Symmetrical Header — sits cleanly in the upper crimson sky, ZERO boxy edge */}
        <div className="mx-auto flex w-full max-w-[960px] flex-col items-center text-center">
          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 0)}
            className="font-mono-hud ar-v3-eyebrow block"
          >
            {chapters[4].tag} · {arena.eventDateLabel} · {arena.eventTime}
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 1)}
            className="font-wordmark ar-rs-finale-title mt-1 font-bold uppercase"
          >
            {arena.timelineHeading}
          </motion.h2>
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={getPortalEntrance(liteMode, 2)}
            aria-hidden="true"
            className="mt-2.5 block h-[2px] w-16 origin-center"
            style={{
              backgroundColor: accentHex,
              boxShadow: `0 0 12px ${accentHex}`,
            }}
          />
        </div>

        {/* Lower Symmetrical Finale Dock — seamlessly grounded to the footer bar (zero exposed seam!) */}
        <div className="mx-auto mt-auto w-full max-w-[1040px]">
          {/* Row 1: Connected 4-Stage Matchday Progression Rail */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 2)}
            className="relative pb-4"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[12%] right-[12%] top-[5px] hidden h-px sm:block"
              style={{
                background: `linear-gradient(90deg, ${accentHex}70 0%, rgba(243,239,230,0.30) 65%, ${goldHex}85 100%)`,
              }}
            />
            <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:text-center">
              {RS_TIMELINE_V3.map((row, idx) => {
                const isFinal = idx === RS_TIMELINE_V3.length - 1
                const dotColor = isFinal ? goldHex : accentHex
                return (
                  <li key={row.phase} className="relative flex flex-col sm:items-center">
                    <span
                      aria-hidden="true"
                      className="mb-2 hidden h-[11px] w-[11px] items-center justify-center rounded-full border bg-[#050505] sm:flex"
                      style={{
                        borderColor: dotColor,
                        boxShadow: `0 0 10px ${dotColor}99`,
                      }}
                    >
                      <span
                        className="h-[5px] w-[5px] rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                    </span>
                    <span
                      className="font-mono-hud ar-v3-eyebrow ar-tabular block"
                      style={{ color: dotColor }}
                    >
                      {row.win}
                    </span>
                    <span className="ar-v3-caption mt-0.5 block font-semibold text-[#F3EFE6]">
                      {row.phase}
                    </span>
                  </li>
                )
              })}
            </ol>
          </motion.div>

          {/* Row 2: Balanced Championship Metrics & Primary CTA */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 3)}
            className="flex flex-col items-center justify-between gap-4 border-y border-[#F3EFE6]/20 py-3.5 lg:flex-row"
          >
            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 lg:justify-start">
              {livePrize && (
                <div className="text-center lg:text-left">
                  <span className="font-mono-hud ar-v3-label block">Prize Pool</span>
                  <span className="ar-v3-stat font-bold" style={{ color: goldHex }}>
                    {livePrize}
                  </span>
                </div>
              )}
              {livePrize && liveFee && (
                <span className="hidden h-8 w-px bg-[#F3EFE6]/20 sm:block" aria-hidden="true" />
              )}
              {liveFee && (
                <div className="text-center lg:text-left">
                  <span className="font-mono-hud ar-v3-label block">Entry Fee</span>
                  <span className="ar-v3-stat font-bold" style={{ color: goldHex }}>
                    {liveFee}
                  </span>
                </div>
              )}
              <span className="hidden h-8 w-px bg-[#F3EFE6]/20 sm:block" aria-hidden="true" />
              <div className="text-center lg:text-left">
                <span className="font-mono-hud ar-v3-label block">Venue</span>
                <span className="ar-v3-list mt-0.5 block whitespace-nowrap font-semibold text-[#F3EFE6]">
                  {liveVenue}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onRegisterClick}
                className="ar-rs-btn-primary font-mono-hud ar-v3-label inline-flex min-h-[46px] items-center gap-2.5 px-7 font-semibold"
              >
                <span>Register Your Squad</span>
                <ArrowUpRight className="h-4 w-4 text-[#050505]" />
              </button>
              {liveRulebook && (
                <a
                  href={liveRulebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onUiTick}
                  className="ar-rs-btn-ghost font-mono-hud ar-v3-label inline-flex min-h-[46px] items-center gap-2 px-5 text-[#F3EFE6]"
                >
                  <FileText className="h-4 w-4" style={{ color: accentHex }} />
                  <span>Rulebook</span>
                </a>
              )}
            </div>
          </motion.div>

          {/* Row 3: Centered Event Heads */}
          {validContacts.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 4)}
              className="mt-2.5 flex flex-wrap items-center justify-center gap-x-7 gap-y-1"
            >
              {validContacts.map((c) => (
                <a
                  key={c.name}
                  href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-[#F3EFE6] transition hover:text-[#38BDF8] lg:min-h-[32px]"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" style={{ color: accentHex }} aria-hidden="true" />
                  <span className="ar-v3-caption whitespace-nowrap font-semibold text-[#F3EFE6]">
                    {c.name}
                  </span>
                  <span className="ar-v3-caption ar-tabular whitespace-nowrap text-[#F3EFE6]/80">
                    {c.phone}
                  </span>
                </a>
              ))}
            </motion.div>
          )}

          {/* Row 4: Centered Single-Line Arenas Switcher */}
          <V3OtherArenasLine
            otherArenas={otherArenas}
            accentHex={accentHex}
            onUiTick={onUiTick}
            centered
          />
        </div>
      </motion.section>
    )
  }

  // Robo Race V4 isolated text-overlay pass behind ROBO_RACE_TEXT_V4 flag
  if (ROBO_RACE_TEXT_V4) {
    return <RoboRaceChaptersV4 {...props} />
  }

  // ============================================================================
  // ROBO RACE (MECH VELOCITY · GEN4 ELECTRIC CINEMA):
  // High-contrast Obsidian + Liquid Chrome + Electric Crimson Motorsport UI.
  // Dramatic typographic craft, zero blandness, zero clutter, 70%+ open cinema!
  // ============================================================================
  // 01 LAUNCH GRID (HERO): Glowing 5-light start gantry top-left + subtle vertical spec rail
  //                        top-right; monumental liquid-chrome ROBO RACE bottom-left +
  //                        crimson-accented CTA! Center 72% leaves the illuminated bay pure!
  if (activeBeat === chapters[0].id) {
    return (
      <motion.section
        key="rr-v3-01"
        aria-label={chapters[0].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-rs-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-6 sm:px-12 lg:overflow-hidden lg:pl-16 lg:pr-24"
      >
        {/* Top Row: Live 5-Light F1 Gantry Left | Minimal Vertical Telemetry Specs Right */}
        <div className="mx-auto flex w-full max-w-[1280px] items-start justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 0)}
            className="ar-rr-badge inline-flex items-center gap-3 px-3.5 py-2"
          >
            <span className="flex items-center gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="ar-f1-light-clean" />
              ))}
            </span>
            <span className="font-mono-hud ar-rr-eyebrow">
              SECTOR 06 · MECH VELOCITY
            </span>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 1)}
            className="hidden items-center gap-6 border-r-2 pr-4 text-right sm:flex"
            style={{ borderColor: secondaryHex }}
          >
            <div>
              <dt className="font-mono-hud ar-rr-micro-label">Class</dt>
              <dd className="font-mono-hud ar-tabular text-[15px] font-semibold text-[#F6F4EF]">3 KG · 12V DC</dd>
            </div>
            <div>
              <dt className="font-mono-hud ar-rr-micro-label">Course</dt>
              <dd className="font-mono-hud ar-tabular text-[15px] font-semibold text-[#F6F4EF]">7 HURDLES</dd>
            </div>
            <div>
              <dt className="font-mono-hud ar-rr-micro-label">Dates</dt>
              <dd className="font-mono-hud ar-tabular text-[15px] font-semibold text-[#F6F4EF]">{arena.eventDateLabel}</dd>
            </div>
          </motion.dl>
        </div>

        {/* Bottom Architectural Lockup — Dramatic Liquid-Chrome Display + Crimson CTA */}
        <div className="ar-rr-bottom-feather -mx-6 mt-auto px-6 pb-2 pt-16 sm:-mx-12 sm:px-12 lg:-ml-16 lg:-mr-24 lg:pl-16 lg:pr-24">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 1)}
                className="font-wordmark ar-rr-chrome-title font-bold uppercase whitespace-nowrap"
              >
                {arena.title}
              </motion.h1>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 2)}
                className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1"
              >
                <span className="h-[2px] w-8 shrink-0" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
                <p className="font-mono-hud ar-rr-subtitle">
                  All-Terrain Electric Rover Circuit · Net-Time Trial
                </p>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                onClick={onRegisterClick}
                className="ar-rr-btn-crimson font-mono-hud ar-v3-label inline-flex min-h-[48px] items-center gap-2.5 px-8 font-semibold"
              >
                <span>Register Squad</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onJumpToChapter(chapters[1].id)}
                className="ar-rr-btn-ghost font-mono-hud ar-v3-label inline-flex min-h-[48px] items-center gap-2 px-5"
              >
                <span>Chassis Specs</span>
                <ArrowDown className="h-4 w-4" style={{ color: secondaryHex }} />
              </button>
            </motion.div>
          </div>
        </div>
      </motion.section>
    )
  }

  // 02 CHASSIS & POWER: Crisp Left Spec Rail beside the gleaming Liquid-Chrome GEN4 Silhouette!
  if (activeBeat === chapters[1].id) {
    return (
      <motion.section
        key="rr-v3-02"
        aria-label={chapters[1].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-rs-stage ar-rr-left-feather ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-center overflow-y-auto px-6 sm:px-12 lg:overflow-hidden lg:pl-16 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <div className="w-full lg:max-w-[490px]">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3"
            >
              <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
              <span className="font-mono-hud ar-rr-eyebrow">{chapters[1].tag}</span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark ar-rs-chapter-title mt-1.5 font-bold uppercase"
            >
              {arena.specsHeading}
            </motion.h2>

            {/* 2x2 Architectural Spec Grid with subtle crimson left ticks */}
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="mt-4 grid grid-cols-2 gap-x-7 gap-y-3.5 border-y border-[#F3EFE6]/15 py-4"
            >
              {arena.keySpecs.map((sp) => (
                <div key={sp.id} className="border-l-2 pl-3.5" style={{ borderColor: secondaryHex }}>
                  <dt className="font-mono-hud ar-rr-micro-label">{sp.label}</dt>
                  <dd className="ar-rs-spec-num mt-0.5 font-bold text-[#F6F4EF]">
                    {sp.figure}
                  </dd>
                  <dd className="ar-rr-muted mt-0.5 whitespace-nowrap">
                    {RR_SPEC_SHORT[sp.id] ?? sp.note}
                  </dd>
                </div>
              ))}
            </motion.dl>

            {/* Clean Underline Permitted / Instant DQ Switcher */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="mt-4"
            >
              <div
                className="flex items-center gap-7 border-b border-[#F3EFE6]/15"
                role="tablist"
                aria-label="Robo Race scrutineering rules"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rrSpecsTab === "pass"}
                  onClick={() => setRrSpecsTab("pass")}
                  className="font-mono-hud ar-rr-micro-label min-h-[42px] border-b-2 pb-2 transition lg:min-h-[36px]"
                  style={{
                    borderColor: rrSpecsTab === "pass" ? "#F6F4EF" : "transparent",
                    color: rrSpecsTab === "pass" ? "#F6F4EF" : "rgba(216,220,228,0.52)",
                  }}
                >
                  Permitted (3)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rrSpecsTab === "dq"}
                  onClick={() => setRrSpecsTab("dq")}
                  className="font-mono-hud ar-rr-micro-label min-h-[42px] border-b-2 pb-2 transition lg:min-h-[36px]"
                  style={{
                    borderColor: rrSpecsTab === "dq" ? secondaryHex : "transparent",
                    color: rrSpecsTab === "dq" ? "#F6F4EF" : "rgba(216,220,228,0.52)",
                  }}
                >
                  Instant DQ (3)
                </button>
              </div>

              <ul className="mt-3 space-y-2">
                {(rrSpecsTab === "pass" ? RR_PASS_V3 : RR_DQ_V3).map((line) => (
                  <li key={line} className="ar-rr-list flex items-start gap-3">
                    {rrSpecsTab === "pass" ? (
                      <Check className="mt-1 h-4 w-4 shrink-0 text-[#E2E8F0]" aria-hidden="true" />
                    ) : (
                      <X className="mt-1 h-4 w-4 shrink-0" style={{ color: secondaryHex }} aria-hidden="true" />
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </motion.section>
    )
  }

  // 03 CIRCUIT RULES: High-speed vapor-plume rush wide open in upper 62% +
  //                   3 editorial bottom columns with crisp oversized crimson index numbers!
  if (activeBeat === chapters[2].id) {
    return (
      <motion.section
        key="rr-v3-03"
        aria-label={chapters[2].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-rs-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-6 sm:px-12 lg:overflow-hidden lg:pl-16 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 0)}
            className="flex items-center gap-3"
          >
            <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
            <span className="font-mono-hud ar-rr-eyebrow">{chapters[2].tag}</span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 1)}
            className="font-wordmark ar-rs-chapter-title mt-1.5 font-bold uppercase"
          >
            {arena.rulesHeading}
          </motion.h2>
        </div>

        <div className="ar-rr-bottom-feather -mx-6 mt-auto px-6 pb-2 pt-14 sm:-mx-12 sm:px-12 lg:-ml-16 lg:-mr-24 lg:pl-16 lg:pr-24">
          <ol className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-6 border-t border-[#F3EFE6]/15 pt-5 lg:grid-cols-3 lg:gap-10">
            {RR_TELEMETRY_V3.map((sec, idx) => (
              <motion.li
                key={sec.code}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, idx + 1)}
                className="flex items-start gap-4"
              >
                <span
                  className="font-wordmark ar-tabular shrink-0 text-[34px] font-bold leading-none"
                  style={{ color: secondaryHex }}
                >
                  {sec.code}
                </span>
                <div>
                  <h3 className="ar-v3-shadow text-[18px] font-semibold leading-snug text-[#F6F4EF]">
                    {sec.title}
                  </h3>
                  <p className="ar-rr-muted mt-1 text-[14.5px] leading-relaxed text-[#E2E8F0]/85">
                    {sec.line}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </motion.section>
    )
  }

  // 04 THE 7 HURDLES (SECTOR BREAKDOWN): High-impact right-aligned display over the chrome aero wing
  //                                      & midnight headlight charge — shows the 3 obstacle sectors clearly!
  if (activeBeat === chapters[3].id) {
    return (
      <motion.section
        key="rr-v3-04"
        aria-label={chapters[3].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-rs-stage ar-rr-right-feather pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-center px-6 sm:px-12 lg:items-end lg:pl-16 lg:pr-24"
      >
        <div className="mx-auto flex w-full max-w-[1280px] lg:justify-end">
          <div className="w-full max-w-[480px] lg:text-right">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3 lg:justify-end"
            >
              <span className="font-mono-hud ar-rr-eyebrow">{chapters[3].tag}</span>
              <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="ar-rr-cinema-figure font-wordmark mt-2 font-bold"
            >
              7 HURDLES
            </motion.p>

            <motion.ol
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="mt-5 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15"
            >
              {RR_HURDLE_SECTORS.map((sec) => (
                <li key={sec.code} className="flex items-baseline justify-between gap-4 py-3 lg:flex-row-reverse">
                  <span className="font-mono-hud ar-tabular shrink-0 text-[12px] font-semibold tracking-[0.18em]" style={{ color: secondaryHex }}>
                    {sec.code} · {sec.name.toUpperCase()}
                  </span>
                  <span className="ar-rr-list text-[15px] text-[#F6F4EF]/90">
                    {sec.detail}
                  </span>
                </li>
              ))}
            </motion.ol>
          </div>
        </div>
      </motion.section>
    )
  }

  // 05 ORBITAL ENTRY (FINALE): Upper 68% showcases the exposed chrome/carbon rear powertrain
  //                            macro completely unobstructed; grounded launch dock strictly below!
  return (
    <motion.section
      key="rr-v3-05"
      aria-label={chapters[4].name}
      initial={{ opacity: 0, y: enterY }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
      transition={stageEnter}
      className="ar-rs-stage ar-rr-finale-bg ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-6 sm:px-12 lg:overflow-hidden lg:px-16"
    >
      <div className="mx-auto mt-auto w-full max-w-[1180px]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={getPortalEntrance(liteMode, 0)}
          className="flex flex-col items-start justify-between gap-5 border-b border-[#F3EFE6]/15 pb-5 lg:flex-row lg:items-end"
        >
          <div>
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
              <span className="font-mono-hud ar-rr-eyebrow ar-tabular">
                05 · ORBITAL ENTRY · {arena.eventDateLabel} · {liveVenue}
              </span>
            </div>
            <h2 className="font-wordmark ar-rs-finale-title mt-1.5 font-bold uppercase">
              {arena.timelineHeading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            {livePrize && (
              <div className="mr-3">
                <span className="font-mono-hud ar-rr-micro-label block">Prize Pool</span>
                <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                  {livePrize}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={onRegisterClick}
              className="ar-rr-btn-crimson font-mono-hud ar-v3-label inline-flex min-h-[48px] items-center gap-2.5 px-8 font-semibold"
            >
              <span>Register Your Squad</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
            {liveRulebook && (
              <a
                href={liveRulebook}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onUiTick}
                className="ar-rr-btn-ghost font-mono-hud ar-v3-label inline-flex min-h-[48px] items-center gap-2 px-5"
              >
                <FileText className="h-4 w-4" style={{ color: secondaryHex }} />
                <span>Rulebook</span>
              </a>
            )}
          </div>
        </motion.div>

        {validContacts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 1)}
            className="mt-3.5 flex flex-wrap items-center gap-x-8 gap-y-1.5"
          >
            {validContacts.map((c) => (
              <a
                key={c.name}
                href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                className="inline-flex min-h-[40px] items-center gap-2 text-[#E2E8F0] transition hover:text-white lg:min-h-[32px]"
              >
                <Phone className="h-3.5 w-3.5 shrink-0" style={{ color: secondaryHex }} aria-hidden="true" />
                <span className="ar-v3-caption whitespace-nowrap font-medium text-[#F6F4EF]">
                  {c.name}
                </span>
                <span className="ar-v3-caption ar-tabular whitespace-nowrap text-[#94A3B8]">
                  {c.phone}
                </span>
              </a>
            ))}
          </motion.div>
        )}

        <V3OtherArenasLine
          otherArenas={otherArenas}
          accentHex="#E2E8F0"
          onUiTick={onUiTick}
        />
      </div>
    </motion.section>
  )
}

export default memo(ArenaChaptersV3Part2)

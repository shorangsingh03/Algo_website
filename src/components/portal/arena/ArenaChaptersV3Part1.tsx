import { memo, useState, type ReactNode } from "react"
import { motion } from "framer-motion"
import { ArrowDown, ArrowUpRight, Check, FileText, Phone, X } from "lucide-react"
import type { ArenaChaptersProps, HeroMetricItem, OtherArenaLink } from "@/components/portal/arena/ArenaChaptersRenderer"
import { LINE_FOLLOWER_TEXT_V4, ROBO_SUMO_TEXT_V4, buildFeatheredScrim, getPortalEntrance } from "@/components/portal/arena/portalFlags"
import LineFollowerChaptersV4 from "@/components/portal/arena/LineFollowerChaptersV4"
import RoboSumoChaptersV4 from "@/components/portal/arena/RoboSumoChaptersV4"
import { getPortalChapterGrade } from "@/components/portal/arena/portalSceneGrade"
import { navigateTo } from "@/lib/router"
import { ArenaSchematicSvg } from "@/components/portal/arena/SharedArenaVisuals"

/** Localized black-tinted feathered scrim sized to text block + 15%, zero hard edges */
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
}: {
  otherArenas: OtherArenaLink[]
  accentHex: string
  onUiTick: () => void
}) {
  return (
    <nav
      aria-label="Other arenas"
      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#F3EFE6]/15 pt-2.5"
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
            className="font-mono-hud ar-v3-label ar-tabular inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap lg:min-h-[36px] transition hover:text-white"
            style={{ color: accentHex }}
          >
            <span>
              {other.number} {other.name}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <span
            key={other.slug}
            className="font-mono-hud ar-v3-label ar-tabular whitespace-nowrap text-[#F3EFE6]/45"
          >
            {other.number} {other.name}
          </span>
        ),
      )}
    </nav>
  )
}

// Concise V3 overlay lines (keeps src/content/events/*.ts 100% unmodified & prevents safe-area overflow)
const LF_PERMITTED_SHORT = [
  "Wheeled or tracked bots with custom sensor arrays",
  "Ready-made motors, wheels, sensors & gears",
  "Insulated, firmly mounted 12V DC battery packs",
]
const LF_PROHIBITED_SHORT = [
  "LEGO or pre-built line-follower kits",
  "Remote or manual control after run start",
  "Suction, glue, magnets, AC power, or battery swap",
]
const LF_RUN_NODES = [
  { num: "01", title: "Single Timed Round", line: "Pre-round test run; lowest net time wins; 1 handler." },
  { num: "02", title: "Hand Touch & Checkpoint", line: "3 failed tries = +5s penalty & shift to next checkpoint." },
  { num: "03", title: "Technical Timeout", line: "One 3-min repair timeout (excluded from run time)." },
]
const LF_TIMELINE_SHORT = [
  { win: "Check-In", phase: "ID & Tech Inspection" },
  { win: "Test", phase: "Pre-Round Calibration" },
  { win: "29 Jan", phase: "Official Timed Run" },
  { win: "Awards", phase: "Podium & E-Certificates" },
]

const SM_PERMITTED_SHORT = [
  "Passive wedges, wheels/tracks & gear assemblies",
  "Wired (2m slack) or wireless, one operator",
  "Onboard sealed battery + disconnect & E-stop",
]
const SM_PROHIBITED_SHORT = [
  "Attacking weapons, lifters, flippers, or jammers",
  "LEGO/gripping kits, suction, glue, or hopping",
  "AC power, IC engines, or mid-match battery swap",
]
const SM_SCOREBOARD_V3 = [
  { figure: "+2 PT", label: "Red Zone Push", line: "Force rival's two wheels into Red (0 pt if pusher enters Red)." },
  { figure: "+4 PT", label: "Ring-Out Reset", line: "Push opponent outside Red zone for 4 pts & center reset." },
  { figure: "3 × 1 MIN", label: "Match & Breaks", line: "Cumulative points win; one 30s break; 30s immobility rule." },
]
const SM_FACTS_ROW = [
  { label: "Check-In", value: "ID & Safety" },
  { label: "Bouts", value: "3 × 1 Min" },
  { label: "Tie-Break", value: "Sudden Death" },
  { label: "Certificates", value: "All Teams" },
]

function ArenaChaptersV3Part1(props: ArenaChaptersProps & { liteMode?: boolean }) {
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

  const [lfSpecsTab, setLfSpecsTab] = useState<"permitted" | "prohibited">("permitted")
  const [smRulesTab, setSmRulesTab] = useState<"permitted" | "prohibited">("permitted")

  const chapters = arena.chapters
  const { accentHex, secondaryHex, goldHex } = arena.theme
  const grade = getPortalChapterGrade(arena.slug, activeBeat)
  const scrimAlpha = grade.scrimAlpha
  const stageEnter = getPortalEntrance(liteMode, 0)

  // ============================================================================
  // LINE FOLLOWER (BLUE): "Left spec column (<= 38vw), open footage on right"
  // ============================================================================
  if (arena.theme.variant === "line-follower") {
    if (LINE_FOLLOWER_TEXT_V4) {
      return <LineFollowerChaptersV4 {...props} />
    }
    // 01 HERO: Left column (title, tagline, vertical stats, buttons) + small track diagram bottom-right
    if (activeBeat === chapters[0].id) {
      return (
        <motion.section
          key="lf-v3-01"
          aria-label={chapters[0].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:overflow-hidden lg:pl-14 lg:pr-24"
        >
          {/* Left Column <= 38vw (Right 55%+ stays completely open!) */}
          <TextBlockScrim alpha={scrimAlpha} className="w-full lg:max-w-[38vw]">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="font-mono-hud ar-v3-eyebrow block"
            >
              {arena.code}
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark ar-v3-hero-title-col mt-1.5 font-bold uppercase"
            >
              {arena.title}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="font-mono-hud ar-v3-label mt-2.5 text-[#F3EFE6]/90"
            >
              {arena.motto}
            </motion.p>

            {/* Vertical hairline stats (never wrap mid-value) */}
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="mt-4 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15"
            >
              {heroMetrics.map((m) => (
                <div key={m.id} className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="font-mono-hud ar-v3-label shrink-0">{m.label}</dt>
                  <V3MetricValue m={m} goldHex={goldHex} />
                </div>
              ))}
            </motion.dl>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 4)}
              className="mt-4 flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                onClick={onRegisterClick}
                className="font-mono-hud ar-v3-label inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
                style={{ textShadow: "none", color: "#050505" }}
              >
                <span>Register Squad</span>
                <ArrowUpRight className="h-4 w-4 text-[#050505]" />
              </button>
              <button
                type="button"
                onClick={() => onJumpToChapter(chapters[1].id)}
                className="font-mono-hud ar-v3-label inline-flex min-h-[44px] items-center gap-2 border border-[#F3EFE6]/40 px-5 text-[#F3EFE6] transition hover:border-white"
              >
                <span>Bot Specs</span>
                <ArrowDown className="h-4 w-4" style={{ color: accentHex }} />
              </button>
            </motion.div>
          </TextBlockScrim>

          {/* Small Simplified Track Diagram Anchored Bottom-Right */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 3)}
            className="mt-6 self-end lg:mt-0 lg:self-end"
          >
            <TextBlockScrim alpha={Math.max(0.35, scrimAlpha - 0.06)}>
              <ArenaSchematicSvg
                variant="line-follower"
                accentHex={accentHex}
                secondaryHex={secondaryHex}
                goldHex={goldHex}
                v3Simplified
              />
            </TextBlockScrim>
          </motion.div>
        </motion.section>
      )
    }

    // 02 SPECS: Left column <= 38vw — 4 figures stacked vertically with hairlines + Permitted / Not Permitted compact below
    if (activeBeat === chapters[1].id) {
      return (
        <motion.section
          key="lf-v3-02"
          aria-label={chapters[1].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
        >
          <TextBlockScrim alpha={scrimAlpha} className="w-full lg:max-w-[38vw]">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="font-mono-hud ar-v3-eyebrow block"
            >
              {chapters[1].tag}
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark ar-v3-chapter-title-col mt-1 font-bold uppercase"
            >
              {arena.specsHeading}
            </motion.h2>

            {/* 4 Figures Stacked Vertically with Hairlines */}
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="mt-3.5 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15"
            >
              {arena.keySpecs.map((sp) => (
                <div key={sp.id} className="flex items-baseline justify-between gap-4 py-2">
                  <div className="min-w-0">
                    <dt className="font-mono-hud ar-v3-label">{sp.label}</dt>
                    <dd className="ar-v3-caption mt-0.5 truncate">{sp.note}</dd>
                  </div>
                  <dd className="ar-v3-stat shrink-0 font-semibold text-[#F3EFE6]">{sp.figure}</dd>
                </div>
              ))}
            </motion.dl>

            {/* Compact Two-Group Toggle (keeps total column height <= 520px at 1366x768) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="mt-3.5"
            >
              <div className="flex items-center gap-5 border-b border-[#F3EFE6]/15 pb-2" role="tablist" aria-label="Build permissions">
                <button
                  type="button"
                  role="tab"
                  aria-selected={lfSpecsTab === "permitted"}
                  onClick={() => setLfSpecsTab("permitted")}
                  className="font-mono-hud ar-v3-label min-h-[44px] border-b-2 pb-1 lg:min-h-[36px] transition"
                  style={{
                    borderColor: lfSpecsTab === "permitted" ? accentHex : "transparent",
                    color: lfSpecsTab === "permitted" ? "#F3EFE6" : "rgba(243,239,230,0.55)",
                  }}
                >
                  Permitted (3)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lfSpecsTab === "prohibited"}
                  onClick={() => setLfSpecsTab("prohibited")}
                  className="font-mono-hud ar-v3-label min-h-[44px] border-b-2 pb-1 lg:min-h-[36px] transition"
                  style={{
                    borderColor: lfSpecsTab === "prohibited" ? accentHex : "transparent",
                    color: lfSpecsTab === "prohibited" ? "#F3EFE6" : "rgba(243,239,230,0.55)",
                  }}
                >
                  Not Permitted (3)
                </button>
              </div>

              <ul className="mt-2.5 space-y-2">
                {(lfSpecsTab === "permitted" ? LF_PERMITTED_SHORT : LF_PROHIBITED_SHORT).map((line) => (
                  <li key={line} className="ar-v3-list flex items-start gap-2.5">
                    {lfSpecsTab === "permitted" ? (
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <X className="mt-1 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </TextBlockScrim>
        </motion.section>
      )
    }

    // 03 RUN & PENALTIES: Left column <= 38vw — VERTICAL timeline with node labels BESIDE the line (never struck through!)
    if (activeBeat === chapters[2].id) {
      return (
        <motion.section
          key="lf-v3-03"
          aria-label={chapters[2].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
        >
          <TextBlockScrim alpha={scrimAlpha} className="w-full lg:max-w-[38vw]">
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
              className="font-wordmark ar-v3-chapter-title-col mt-1 font-bold uppercase"
            >
              {arena.rulesHeading}
            </motion.h2>

            {/* Vertical Timeline: spine strictly at left-2.5; node badges & labels sit cleanly BESIDE the line */}
            <ol className="relative ml-2 mt-5 space-y-5 border-l-2 border-[#60A5FA]/45 pl-7">
              {LF_RUN_NODES.map((node, idx) => (
                <motion.li
                  key={node.num}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, idx + 2)}
                  className="relative"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[35px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 bg-[#050505]"
                    style={{ borderColor: accentHex }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentHex }} />
                  </span>
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-hud ar-v3-eyebrow ar-tabular shrink-0">
                      NODE {node.num}
                    </span>
                    <h3 className="ar-v3-shadow text-[18px] font-semibold leading-snug text-[#F3EFE6]">
                      {node.title}
                    </h3>
                  </div>
                  <p className="ar-v3-list mt-1">{node.line}</p>
                </motion.li>
              ))}
            </ol>
          </TextBlockScrim>
        </motion.section>
      )
    }

    // 04 VELOCITY BEAT: Bottom-right "2 CM ZERO REMOTE. PURE SIGNAL." over localized scrim
    if (activeBeat === chapters[3].id) {
      return (
        <motion.section
          key="lf-v3-04"
          aria-label={chapters[3].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageEnter}
          className="ar-v3-safe pointer-events-auto absolute inset-0 flex h-full w-full flex-col items-end justify-end px-5 sm:px-10 lg:pl-14 lg:pr-24"
        >
          <TextBlockScrim alpha={scrimAlpha} className="w-full max-w-[520px] lg:text-right">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="font-mono-hud ar-v3-eyebrow block"
            >
              {chapters[3].tag}
            </motion.span>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="ar-v3-figure mt-2 font-bold text-[#F3EFE6]"
            >
              {arena.cinemaBeat.heroFigure}
            </motion.p>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="font-wordmark ar-v3-chapter-title mt-1.5 font-bold uppercase"
            >
              {arena.cinemaBeat.headline}
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="ar-v3-body mt-2.5 lg:ml-auto"
            >
              {arena.cinemaBeat.subline}
            </motion.p>
          </TextBlockScrim>
        </motion.section>
      )
    }

    // 05 ENTRY: Timeline in left column (<= 38vw), Register card bottom-right
    return (
      <motion.section
        key="lf-v3-05"
        aria-label={chapters[4].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between gap-6 overflow-y-auto px-5 sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <TextBlockScrim alpha={scrimAlpha} className="w-full lg:max-w-[38vw] lg:self-center">
          <span className="font-mono-hud ar-v3-eyebrow block">
            {chapters[4].tag} · {arena.eventDateLabel}
          </span>
          <h2 className="font-wordmark ar-v3-chapter-title-col mt-1 font-bold uppercase">
            {arena.timelineHeading}
          </h2>
          <ol className="relative ml-2 mt-4 space-y-3 border-l-2 border-[#60A5FA]/45 pl-6">
            {LF_TIMELINE_SHORT.map((row) => (
              <li key={row.phase} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[30px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#60A5FA]"
                />
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-mono-hud ar-v3-eyebrow ar-tabular">{row.win}</span>
                  <span className="ar-v3-list font-semibold text-[#F3EFE6]">{row.phase}</span>
                </div>
              </li>
            ))}
          </ol>
          <V3OtherArenasLine otherArenas={otherArenas} accentHex={accentHex} onUiTick={onUiTick} />
        </TextBlockScrim>

        {/* Bottom-Right Register Card */}
        <TextBlockScrim alpha={scrimAlpha} className="w-full lg:max-w-[400px]">
          <div className="border-t border-[#F3EFE6]/20 pt-4">
            <div className="flex items-baseline justify-between gap-4">
              {livePrize && (
                <div>
                  <span className="font-mono-hud ar-v3-label block">Prize Pool</span>
                  <span className="ar-v3-stat mt-0.5 block font-semibold" style={{ color: goldHex }}>
                    {livePrize}
                  </span>
                </div>
              )}
              {liveFee && (
                <div className="text-right">
                  <span className="font-mono-hud ar-v3-label block">Entry Fee</span>
                  <span className="ar-v3-stat mt-0.5 block font-semibold" style={{ color: goldHex }}>
                    {liveFee}
                  </span>
                </div>
              )}
            </div>
            <p className="ar-v3-caption mt-2 whitespace-nowrap">
              {arena.teamSizeLabel} · {liveVenue}
            </p>
            <div className="mt-3.5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onRegisterClick}
                className="font-mono-hud ar-v3-label inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
                style={{ textShadow: "none", color: "#050505" }}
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
                  className="font-mono-hud ar-v3-label inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#F3EFE6]/35 px-4 text-[#F3EFE6]"
                >
                  <FileText className="h-4 w-4" style={{ color: accentHex }} />
                  <span>Rulebook</span>
                </a>
              )}
            </div>
            {validContacts.length > 0 && (
              <div className="mt-3.5 space-y-1 border-t border-[#F3EFE6]/15 pt-2.5">
                {validContacts.map((c) => (
                  <a
                    key={c.name}
                    href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                    className="flex min-h-[44px] items-center justify-between lg:min-h-[36px] gap-2 text-[#F3EFE6] hover:underline"
                  >
                    <span className="ar-v3-list font-semibold">{c.name}</span>
                    <span className="ar-v3-caption ar-tabular inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Phone className="h-3.5 w-3.5" style={{ color: accentHex }} />
                      {c.phone}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </TextBlockScrim>
      </motion.section>
    )
  }

  if (ROBO_SUMO_TEXT_V4) {
    return <RoboSumoChaptersV4 {...props} />
  }

  // ============================================================================
  // ROBO SUMO (ORANGE): "Oversized title (~70% width upper third), corner anchors"
  // ============================================================================
  // 01 HERO: Tag top-left, oversized title upper-third, simplified Dohyo centered below,
  //          2x2 stats bottom-left, buttons bottom-right
  if (activeBeat === chapters[0].id) {
    return (
      <motion.section
        key="sm-v3-01"
        aria-label={chapters[0].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        {/* Top-Left Tag + Upper-Third Oversized Centered Title + Centered Simplified Dohyo */}
        <div className="mx-auto w-full max-w-[1260px]">
          <TextBlockScrim alpha={Math.max(0.35, scrimAlpha - 0.06)} className="inline-block">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="font-mono-hud ar-v3-eyebrow block"
            >
              {arena.code}
            </motion.span>
          </TextBlockScrim>

          <div className="mt-1 flex flex-col items-center text-center">
            <TextBlockScrim alpha={scrimAlpha} className="w-full max-w-[74vw]">
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={getPortalEntrance(liteMode, 1)}
                className="font-wordmark ar-v3-hero-title font-bold uppercase whitespace-nowrap"
              >
                {arena.title}
              </motion.h1>
            </TextBlockScrim>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="mt-2"
            >
              <ArenaSchematicSvg
                variant="robo-sumo"
                accentHex={accentHex}
                secondaryHex={secondaryHex}
                goldHex={goldHex}
                v3Simplified
              />
            </motion.div>
          </div>
        </div>

        {/* Bottom Corners: 2x2 Stats Bottom-Left | Buttons Bottom-Right */}
        <div className="mx-auto mt-4 flex w-full max-w-[1260px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <TextBlockScrim alpha={scrimAlpha} className="w-full max-w-[440px]">
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="grid grid-cols-2 gap-x-8 gap-y-3 border-t border-[#F3EFE6]/15 pt-3"
            >
              {heroMetrics.map((m) => (
                <div key={m.id}>
                  <dt className="font-mono-hud ar-v3-label">{m.label}</dt>
                  <V3MetricValue m={m} goldHex={goldHex} />
                </div>
              ))}
            </motion.dl>
          </TextBlockScrim>

          <TextBlockScrim alpha={Math.max(0.35, scrimAlpha - 0.06)}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 4)}
              className="flex flex-wrap items-center gap-3.5 lg:justify-end"
            >
              <button
                type="button"
                onClick={onRegisterClick}
                className="font-mono-hud ar-v3-label inline-flex min-h-[46px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
                style={{ textShadow: "none", color: "#050505" }}
              >
                <span>Register Your Squad</span>
                <ArrowUpRight className="h-4 w-4 text-[#050505]" />
              </button>
              <button
                type="button"
                onClick={() => onJumpToChapter(chapters[1].id)}
                className="font-mono-hud ar-v3-label inline-flex min-h-[46px] items-center gap-2 border border-[#F3EFE6]/40 px-5 text-[#F3EFE6] transition hover:border-white"
              >
                <span>Chassis Limits</span>
                <ArrowDown className="h-4 w-4" style={{ color: accentHex }} />
              </button>
            </motion.div>
          </TextBlockScrim>
        </div>
      </motion.section>
    )
  }

  // 02 SPECS: Heading top-left, 4 figures in 2x2 block bottom-left, lists as one compact column bottom-right
  if (activeBeat === chapters[1].id) {
    return (
      <motion.section
        key="sm-v3-02"
        aria-label={chapters[1].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        {/* Top-Left Heading (Center stays completely clear!) */}
        <div className="mx-auto w-full max-w-[1260px]">
          <TextBlockScrim alpha={scrimAlpha} className="max-w-xl">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="font-mono-hud ar-v3-eyebrow block"
            >
              {chapters[1].tag}
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark ar-v3-chapter-title mt-1 font-bold uppercase"
            >
              {arena.specsHeading}
            </motion.h2>
          </TextBlockScrim>
        </div>

        {/* Bottom-Left 2x2 Figures | Bottom-Right Single Column Lists */}
        <div className="mx-auto mt-6 flex w-full max-w-[1260px] flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <TextBlockScrim alpha={scrimAlpha} className="w-full lg:max-w-[460px]">
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#F3EFE6]/15 pt-4"
            >
              {arena.keySpecs.map((sp) => (
                <div key={sp.id}>
                  <dt className="font-mono-hud ar-v3-label">{sp.label}</dt>
                  <dd className="ar-v3-figure mt-1 font-semibold text-[#F3EFE6]">{sp.figure}</dd>
                  <dd className="ar-v3-caption mt-1">{sp.note}</dd>
                </div>
              ))}
            </motion.dl>
          </TextBlockScrim>

          <TextBlockScrim alpha={scrimAlpha} className="w-full lg:max-w-[460px]">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
            >
              <div className="flex items-center gap-5 border-b border-[#F3EFE6]/15 pb-2" role="tablist" aria-label="Sumo rules">
                <button
                  type="button"
                  role="tab"
                  aria-selected={smRulesTab === "permitted"}
                  onClick={() => setSmRulesTab("permitted")}
                  className="font-mono-hud ar-v3-label min-h-[44px] border-b-2 pb-1 lg:min-h-[36px] transition"
                  style={{
                    borderColor: smRulesTab === "permitted" ? accentHex : "transparent",
                    color: smRulesTab === "permitted" ? "#F3EFE6" : "rgba(243,239,230,0.55)",
                  }}
                >
                  Permitted (3)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={smRulesTab === "prohibited"}
                  onClick={() => setSmRulesTab("prohibited")}
                  className="font-mono-hud ar-v3-label min-h-[44px] border-b-2 pb-1 lg:min-h-[36px] transition"
                  style={{
                    borderColor: smRulesTab === "prohibited" ? accentHex : "transparent",
                    color: smRulesTab === "prohibited" ? "#F3EFE6" : "rgba(243,239,230,0.55)",
                  }}
                >
                  Not Permitted (3)
                </button>
              </div>
              <ul className="mt-3 space-y-2.5">
                {(smRulesTab === "permitted" ? SM_PERMITTED_SHORT : SM_PROHIBITED_SHORT).map((line) => (
                  <li key={line} className="ar-v3-list flex items-start gap-2.5">
                    {smRulesTab === "permitted" ? (
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <X className="mt-1 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </TextBlockScrim>
        </div>
      </motion.section>
    )
  }

  // 03 SCORING: Upper-left heading + 3-row scoreboard strip across lower third with large +2 PT / +4 PT numerals
  if (activeBeat === chapters[2].id) {
    return (
      <motion.section
        key="sm-v3-03"
        aria-label={chapters[2].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1220px]">
          <TextBlockScrim alpha={scrimAlpha} className="max-w-lg">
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
              className="font-wordmark ar-v3-chapter-title mt-1 font-bold uppercase"
            >
              {arena.rulesHeading}
            </motion.h2>
          </TextBlockScrim>
        </div>

        <div className="mx-auto mt-6 w-full max-w-[1220px]">
          <TextBlockScrim alpha={scrimAlpha}>
            <ol className="divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/20">
              {SM_SCOREBOARD_V3.map((row, idx) => (
                <motion.li
                  key={row.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, idx + 2)}
                  className="grid grid-cols-1 items-baseline gap-2 py-3 sm:grid-cols-12 sm:gap-6"
                >
                  <span
                    className="ar-v3-figure font-bold sm:col-span-3"
                    style={{ color: idx < 2 ? accentHex : "#F3EFE6" }}
                  >
                    {row.figure}
                  </span>
                  <span className="font-mono-hud ar-v3-label font-semibold text-[#F3EFE6] sm:col-span-3">
                    {row.label}
                  </span>
                  <span className="ar-v3-list sm:col-span-6">{row.line}</span>
                </motion.li>
              ))}
            </ol>
          </TextBlockScrim>
        </div>
      </motion.section>
    )
  }

  // 04 STATEMENT: Centered-lower "6 FT RING. NO WEAPONS. PURE FORCE." with localized feathered scrim
  if (activeBeat === chapters[3].id) {
    return (
      <motion.section
        key="sm-v3-04"
        aria-label={chapters[3].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="ar-v3-safe pointer-events-auto absolute inset-0 flex h-full w-full flex-col items-center justify-end px-5 text-center sm:px-10"
      >
        <TextBlockScrim alpha={scrimAlpha} className="w-full max-w-2xl">
          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 0)}
            className="font-mono-hud ar-v3-eyebrow block"
          >
            {chapters[3].tag}
          </motion.span>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 1)}
            className="ar-v3-figure mt-2 font-bold text-[#F3EFE6]"
          >
            {arena.cinemaBeat.heroFigure}
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 2)}
            className="font-wordmark ar-v3-chapter-title mt-1.5 font-bold uppercase"
          >
            {arena.cinemaBeat.headline}
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 3)}
            className="ar-v3-body mx-auto mt-2.5"
          >
            {arena.cinemaBeat.subline}
          </motion.p>
        </TextBlockScrim>
      </motion.section>
    )
  }

  // 05 ENTRY: Left-aligned stack strictly inside safe area (NO top clipping, NO repeated prizes,
  //           1 row of 4 short facts, Register button, coordinators, 1-line Other arenas above footer)
  return (
    <motion.section
      key="sm-v3-05"
      aria-label={chapters[4].name}
      initial={{ opacity: 0, y: enterY }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
      transition={stageEnter}
      className="ar-v3-safe ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
    >
      <div className="mx-auto w-full max-w-[1220px]">
        <TextBlockScrim alpha={scrimAlpha} className="w-full max-w-[780px]">
          <span className="font-mono-hud ar-v3-eyebrow block">
            {chapters[4].tag} · {arena.eventDateLabel}
          </span>
          <h2 className="font-wordmark ar-v3-chapter-title mt-1 font-bold uppercase">
            {arena.timelineHeading}
          </h2>

          {/* Two Prize Figures (shown ONCE — no repeat in timeline!) */}
          <div className="mt-3.5 flex flex-wrap items-baseline gap-8 border-y border-[#F3EFE6]/15 py-3">
            <div>
              <span className="font-mono-hud ar-v3-label block">1st Position</span>
              <span className="ar-v3-figure font-semibold" style={{ color: goldHex }}>
                ₹20,000
              </span>
            </div>
            <div>
              <span className="font-mono-hud ar-v3-label block">2nd Position</span>
              <span className="ar-v3-figure font-semibold" style={{ color: goldHex }}>
                ₹10,000
              </span>
            </div>
          </div>

          {/* One Row of Four Short Facts */}
          <dl className="mt-3.5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {SM_FACTS_ROW.map((f) => (
              <div key={f.label}>
                <dt className="font-mono-hud ar-v3-label">{f.label}</dt>
                <dd className="ar-v3-list mt-0.5 whitespace-nowrap font-semibold text-[#F3EFE6]">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Register CTA + Coordinators */}
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onRegisterClick}
              className="font-mono-hud ar-v3-label inline-flex min-h-[46px] items-center gap-2 bg-[#F3EFE6] px-7 font-semibold text-[#050505] transition hover:bg-white"
              style={{ textShadow: "none", color: "#050505" }}
            >
              <span>Register For Steel Striker</span>
              <ArrowUpRight className="h-4 w-4 text-[#050505]" />
            </button>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              {validContacts.map((c) => (
                <a
                  key={c.name}
                  href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 lg:min-h-[40px] text-[#F3EFE6] hover:underline"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" style={{ color: accentHex }} aria-hidden="true" />
                  <span className="ar-v3-list whitespace-nowrap font-semibold">{c.name}</span>
                  <span className="ar-v3-caption ar-tabular whitespace-nowrap">{c.phone}</span>
                </a>
              ))}
            </div>
          </div>

          {/* One Clean Line of Other Arenas strictly >= 32px above footer bar */}
          <V3OtherArenasLine otherArenas={otherArenas} accentHex={accentHex} onUiTick={onUiTick} />
        </TextBlockScrim>
      </div>
    </motion.section>
  )
}

export default memo(ArenaChaptersV3Part1)

import { memo, useState, type ReactNode } from "react"
import { motion } from "framer-motion"
import { ArrowUpRight, Check, FileText, Phone, X } from "lucide-react"
import type { ArenaChaptersProps, OtherArenaLink } from "@/components/portal/arena/ArenaChaptersRenderer"
import { getPortalEntrance } from "@/components/portal/arena/portalFlags"
import {
  LINE_FOLLOWER_V4_CONFIG,
  buildLineFollowerBlockScrim,
} from "@/components/portal/arena/lineFollowerTextV4Config"
import { navigateTo } from "@/lib/router"
import "@/components/portal/arena/line-follower-v4.css"

const CYAN_HEX = "#38BDF8"

function LfFeatheredBlock({
  alpha,
  className = "",
  children,
}: {
  alpha: number
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`lf-v4-scrim ${className}`}>
      <div
        aria-hidden="true"
        className="lf-v4-scrim-bg"
        style={{ background: buildLineFollowerBlockScrim(alpha) }}
      />
      <div className="lf-v4-scrim-inner">{children}</div>
    </div>
  )
}

function LfOtherArenasRow({
  otherArenas,
  onUiTick,
}: {
  otherArenas: OtherArenaLink[]
  onUiTick: () => void
}) {
  return (
    <nav
      aria-label="Other arenas"
      className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#F3EFE6]/20 pt-2.5 lg:flex-nowrap"
    >
      <span className="font-mono-hud lf-v4-label shrink-0">Arenas</span>
      {otherArenas.map((other) =>
        other.available ? (
          <button
            key={other.slug}
            type="button"
            onClick={() => {
              onUiTick()
              navigateTo(other.path)
            }}
            className="font-mono-hud lf-v4-label lf-v4-tabular inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap text-[#F3EFE6] transition hover:text-[#38BDF8] lg:min-h-[36px]"
          >
            <span>
              {other.number} {other.name.split(" · ")[0]}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" style={{ color: CYAN_HEX }} aria-hidden="true" />
          </button>
        ) : (
          <span
            key={other.slug}
            className="font-mono-hud lf-v4-label lf-v4-tabular inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-[#F3EFE6]/60 lg:min-h-[36px]"
          >
            {other.number} {other.name}
          </span>
        ),
      )}
    </nav>
  )
}

const LF_V4_PERMITTED = [
  "Wheeled or tracked bot with onboard sensors",
  "Ready-made motors, sensors, wheels & gears",
  "Sealed 12V DC battery, fully insulated",
]

const LF_V4_PROHIBITED = [
  "LEGO kits or pre-built line-follower bots",
  "Any remote or manual control after start",
  "Suction, glue, magnets, AC, or battery swaps",
]

const LF_V4_RULES = [
  {
    code: "01",
    title: "Single Timed Run",
    line: "One calibration trial before kickoff. Lowest net time wins with one handler inside.",
  },
  {
    code: "02",
    title: "Checkpoints & Penalties",
    line: "Three failed attempts add a +5 second penalty and advance to the next checkpoint.",
  },
  {
    code: "03",
    title: "Technical Timeout",
    line: "Teams get one 3-minute repair timeout, paused from the official run clock.",
  },
]

const LF_V4_TRACK_NODES = [
  { code: "T-01", name: "Course", detail: "12 × 12 ft flat high-contrast arena" },
  { code: "T-02", name: "Turns", detail: "2 cm black path with 90° bends & junctions" },
  { code: "T-03", name: "Line Gaps", detail: "Breaks demanding pure onboard logic" },
]

function LineFollowerChaptersV4(props: ArenaChaptersProps & { liteMode?: boolean }) {
  const {
    arena,
    activeBeat,
    enterY,
    exitY,
    stageExitTransition,
    livePrize,
    liveFee,
    liveVenue,
    liveRulebook,
    validContacts,
    otherArenas,
    onRegisterClick,
    onUiTick,
    liteMode = false,
  } = props

  const [specsTab, setSpecsTab] = useState<"permitted" | "prohibited">("permitted")
  const chapters = arena.chapters
  const { goldHex } = arena.theme
  const stageEnter = getPortalEntrance(liteMode, 0)
  const ch2Heading = arena.specsHeading.replace(/-/g, "\u2011")

  if (activeBeat === chapters[0].id) {
    const cfg = LINE_FOLLOWER_V4_CONFIG.overview
    return (
      <motion.section
        key="lf-v4-01"
        aria-label={chapters[0].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="lf-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto flex w-full max-w-[1280px] items-start">
          <LfFeatheredBlock alpha={cfg.scrims.topTag} className="inline-block">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="lf-v4-pill inline-flex items-center gap-3 px-3.5 py-2"
            >
              <span className="lf-v4-sensor-dot" aria-hidden="true" />
              <span className="font-mono-hud lf-v4-eyebrow">01 · PATH BLITZ</span>
            </motion.div>
          </LfFeatheredBlock>
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <LfFeatheredBlock alpha={cfg.scrims.heroLockup} className="max-w-[740px]">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark lf-v4-hero-title font-bold uppercase whitespace-nowrap"
            >
              {arena.title}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="font-mono-hud lf-v4-hero-tagline mt-2"
            >
              Autonomous High-Speed Optical Tracking
            </motion.p>

            <motion.dl
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#F3EFE6]/20 pt-2.5 sm:flex-nowrap"
            >
              {livePrize && (
                <>
                  <div className="flex items-baseline gap-2">
                    <dt className="font-mono-hud lf-v4-ticker-label">Prize</dt>
                    <dd className="font-mono-hud lf-v4-ticker-val lf-v4-tabular" style={{ color: goldHex }}>
                      {livePrize}
                    </dd>
                  </div>
                  <span className="h-3.5 w-px shrink-0 bg-[#F3EFE6]/30" aria-hidden="true" />
                </>
              )}
              {liveFee && (
                <>
                  <div className="flex items-baseline gap-2">
                    <dt className="font-mono-hud lf-v4-ticker-label">Fee</dt>
                    <dd className="font-mono-hud lf-v4-ticker-val lf-v4-tabular" style={{ color: goldHex }}>
                      {liveFee}
                    </dd>
                  </div>
                  <span className="h-3.5 w-px shrink-0 bg-[#F3EFE6]/30" aria-hidden="true" />
                </>
              )}
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud lf-v4-ticker-label">Track</dt>
                <dd className="font-mono-hud lf-v4-ticker-val lf-v4-tabular">12 × 12 FT</dd>
              </div>
              <span className="hidden h-3.5 w-px shrink-0 bg-[#F3EFE6]/30 sm:inline-block" aria-hidden="true" />
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud lf-v4-ticker-label">Date</dt>
                <dd className="font-mono-hud lf-v4-ticker-val lf-v4-tabular">{arena.eventDateLabel}</dd>
              </div>
            </motion.dl>
          </LfFeatheredBlock>

          <LfFeatheredBlock alpha={cfg.scrims.heroActions} className="shrink-0">
            <motion.button
              type="button"
              onClick={onRegisterClick}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="lf-v4-btn-primary font-mono-hud inline-flex min-h-[48px] items-center gap-2.5 px-8"
            >
              <span>Register Squad</span>
              <ArrowUpRight className="h-4 w-4 text-[#050505]" aria-hidden="true" />
            </motion.button>
          </LfFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[1].id) {
    const cfg = LINE_FOLLOWER_V4_CONFIG.specs
    return (
      <motion.section
        key="lf-v4-02"
        aria-label={chapters[1].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="lf-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <LfFeatheredBlock alpha={cfg.scrims.heading} className="inline-block max-w-full">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3"
            >
              <span className="h-[2px] w-6" style={{ backgroundColor: CYAN_HEX }} aria-hidden="true" />
              <span className="font-mono-hud lf-v4-eyebrow">{chapters[1].tag}</span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark lf-v4-chapter-title mt-1.5 font-bold uppercase lg:whitespace-nowrap"
            >
              {ch2Heading}
            </motion.h2>
          </LfFeatheredBlock>
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <LfFeatheredBlock alpha={cfg.scrims.ticker} className="w-full lg:flex-1">
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[#F3EFE6]/20 pt-3 sm:grid-cols-4"
            >
              {arena.keySpecs.map((sp) => (
                <div key={sp.id} className="border-l-2 pl-3" style={{ borderColor: CYAN_HEX }}>
                  <dt className="font-mono-hud lf-v4-label whitespace-nowrap">{sp.label}</dt>
                  <dd className="lf-v4-spec-val mt-0.5">{sp.figure}</dd>
                </div>
              ))}
            </motion.dl>
          </LfFeatheredBlock>

          <LfFeatheredBlock alpha={cfg.scrims.tabs} className="w-full lg:w-[465px] lg:shrink-0">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
            >
              <div
                className="flex items-center gap-6 border-b border-[#F3EFE6]/20"
                role="tablist"
                aria-label="Line Follower build rules"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={specsTab === "permitted"}
                  onClick={() => setSpecsTab("permitted")}
                  className="font-mono-hud lf-v4-tab-btn inline-flex min-h-[44px] items-center border-b-2 pb-1 transition lg:min-h-[36px]"
                  style={{
                    borderColor: specsTab === "permitted" ? CYAN_HEX : "transparent",
                    color: specsTab === "permitted" ? "#F3EFE6" : "rgba(243,239,230,0.68)",
                  }}
                >
                  Permitted (3)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={specsTab === "prohibited"}
                  onClick={() => setSpecsTab("prohibited")}
                  className="font-mono-hud lf-v4-tab-btn inline-flex min-h-[44px] items-center border-b-2 pb-1 transition lg:min-h-[36px]"
                  style={{
                    borderColor: specsTab === "prohibited" ? "#F59E0B" : "transparent",
                    color: specsTab === "prohibited" ? "#F3EFE6" : "rgba(243,239,230,0.68)",
                  }}
                >
                  Prohibited (3)
                </button>
              </div>

              <ul className="mt-2.5 space-y-1.5">
                {(specsTab === "permitted" ? LF_V4_PERMITTED : LF_V4_PROHIBITED).map((line) => (
                  <li key={line} className="lf-v4-body flex items-center gap-2.5 lg:whitespace-nowrap">
                    {specsTab === "permitted" ? (
                      <Check className="h-4 w-4 shrink-0" style={{ color: CYAN_HEX }} aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </LfFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[2].id) {
    const cfg = LINE_FOLLOWER_V4_CONFIG.rules
    return (
      <motion.section
        key="lf-v4-03"
        aria-label={chapters[2].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="lf-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <LfFeatheredBlock alpha={cfg.scrims.heading} className="inline-block max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3"
            >
              <span className="h-[2px] w-6" style={{ backgroundColor: CYAN_HEX }} aria-hidden="true" />
              <span className="font-mono-hud lf-v4-eyebrow">{chapters[2].tag}</span>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark lf-v4-chapter-title mt-1.5 font-bold uppercase"
            >
              {arena.rulesHeading}
            </motion.h2>
          </LfFeatheredBlock>
        </div>

        <div className="mx-auto mt-auto w-full max-w-[1280px]">
          <LfFeatheredBlock alpha={cfg.scrims.rulesRow}>
            <ol className="grid grid-cols-1 gap-6 border-t border-[#F3EFE6]/20 pt-4 lg:grid-cols-3 lg:gap-10">
              {LF_V4_RULES.map((rule, idx) => (
                <motion.li
                  key={rule.code}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, idx + 1)}
                  className="flex items-start gap-4"
                >
                  <span
                    className="font-wordmark lf-v4-tabular lf-v4-shadow shrink-0 text-[34px] font-bold leading-none"
                    style={{ color: CYAN_HEX }}
                  >
                    {rule.code}
                  </span>
                  <div>
                    <h3 className="lf-v4-shadow text-[18px] font-semibold leading-snug text-[#F3EFE6]">
                      {rule.title}
                    </h3>
                    <p className="lf-v4-body mt-1">{rule.line}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
          </LfFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[3].id) {
    const cfg = LINE_FOLLOWER_V4_CONFIG.velocity
    return (
      <motion.section
        key="lf-v4-04"
        aria-label={chapters[3].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="lf-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:items-end lg:justify-center lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto flex w-full max-w-[1280px] lg:justify-end">
          <LfFeatheredBlock
            alpha={cfg.scrims.statement}
            className="w-full max-w-[540px] lg:text-right"
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3 lg:justify-end"
            >
              <span className="font-mono-hud lf-v4-eyebrow">{chapters[3].tag}</span>
              <span className="h-[2px] w-6" style={{ backgroundColor: CYAN_HEX }} aria-hidden="true" />
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="lf-v4-ch4-figure font-wordmark mt-2 font-bold"
            >
              {arena.cinemaBeat.heroFigure}
            </motion.p>

            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="font-wordmark lf-v4-chapter-title mt-1.5 font-bold uppercase"
            >
              {arena.cinemaBeat.headline}
            </motion.h2>

            <motion.ol
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="mt-4 divide-y divide-[#F3EFE6]/20 border-y border-[#F3EFE6]/20"
            >
              {LF_V4_TRACK_NODES.map((node) => (
                <li
                  key={node.code}
                  className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-5 lg:flex-row-reverse"
                >
                  <span className="font-mono-hud lf-v4-ch4-tag lf-v4-tabular inline-flex shrink-0 items-center gap-2 lg:flex-row-reverse">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: CYAN_HEX }}
                      aria-hidden="true"
                    />
                    <span>
                      {node.code} · {node.name}
                    </span>
                  </span>
                  <span className="lf-v4-ch4-list">{node.detail}</span>
                </li>
              ))}
            </motion.ol>
          </LfFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  const cfg = LINE_FOLLOWER_V4_CONFIG.entry
  return (
    <motion.section
      key="lf-v4-05"
      aria-label={chapters[4].name}
      initial={{ opacity: 0, y: enterY }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
      transition={stageEnter}
      className="lf-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
    >
      <div className="mx-auto mt-auto w-full max-w-[1220px]">
        <LfFeatheredBlock alpha={cfg.scrims.entryDock}>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 0)}
            className="flex flex-col items-start justify-between gap-4 border-b border-[#F3EFE6]/20 pb-4 lg:flex-row lg:items-end"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-6" style={{ backgroundColor: CYAN_HEX }} aria-hidden="true" />
                <span className="font-mono-hud lf-v4-eyebrow lf-v4-tabular">
                  {chapters[4].tag} · {arena.eventDateLabel} · {arena.teamSizeLabel} · {liveVenue}
                </span>
              </div>
              <h2 className="font-wordmark lf-v4-chapter-title mt-1.5 font-bold uppercase">
                {arena.timelineHeading}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {livePrize && (
                <div>
                  <span className="font-mono-hud lf-v4-label block">Prize Pool</span>
                  <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                    {livePrize}
                  </span>
                </div>
              )}
              {liveFee && (
                <div className="mr-1">
                  <span className="font-mono-hud lf-v4-label block">Entry Fee</span>
                  <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                    {liveFee}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={onRegisterClick}
                className="lf-v4-btn-primary font-mono-hud inline-flex min-h-[48px] items-center gap-2.5 px-7"
              >
                <span>Register Your Squad</span>
                <ArrowUpRight className="h-4 w-4 text-[#050505]" aria-hidden="true" />
              </button>
              {liveRulebook && (
                <a
                  href={liveRulebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onUiTick}
                  className="lf-v4-btn-ghost font-mono-hud inline-flex min-h-[48px] items-center gap-2 px-5"
                >
                  <FileText className="h-4 w-4" style={{ color: CYAN_HEX }} aria-hidden="true" />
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
              className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-1.5"
            >
              {validContacts.map((c) => (
                <a
                  key={c.name}
                  href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                  className="lf-v4-contact inline-flex min-h-[44px] items-center gap-2 transition hover:text-white lg:min-h-[36px]"
                >
                  <Phone className="h-4 w-4 shrink-0" style={{ color: CYAN_HEX }} aria-hidden="true" />
                  <span className="whitespace-nowrap font-semibold">{c.name}</span>
                  <span className="lf-v4-tabular whitespace-nowrap text-[#E2E8F0]">{c.phone}</span>
                </a>
              ))}
            </motion.div>
          )}

          <LfOtherArenasRow otherArenas={otherArenas} onUiTick={onUiTick} />
        </LfFeatheredBlock>
      </div>
    </motion.section>
  )
}

export default memo(LineFollowerChaptersV4)

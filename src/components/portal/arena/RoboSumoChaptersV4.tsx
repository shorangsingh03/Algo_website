import { memo, useState, type ReactNode } from "react"
import { motion } from "framer-motion"
import { ArrowUpRight, Check, FileText, Phone, X } from "lucide-react"
import type { ArenaChaptersProps, OtherArenaLink } from "@/components/portal/arena/ArenaChaptersRenderer"
import { getPortalEntrance } from "@/components/portal/arena/portalFlags"
import {
  ROBO_SUMO_V4_CONFIG,
  buildRoboSumoBlockScrim,
} from "@/components/portal/arena/roboSumoTextV4Config"
import { navigateTo } from "@/lib/router"
import "@/components/portal/arena/robo-sumo-v4.css"

const ORANGE_HEX = "#F97316"

function SmFeatheredBlock({
  alpha,
  className = "",
  children,
}: {
  alpha: number
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`sm-v4-scrim ${className}`}>
      <div
        aria-hidden="true"
        className="sm-v4-scrim-bg"
        style={{ background: buildRoboSumoBlockScrim(alpha) }}
      />
      <div className="sm-v4-scrim-inner">{children}</div>
    </div>
  )
}

function SmOtherArenasRow({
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
      <span className="font-mono-hud sm-v4-label shrink-0">Arenas</span>
      {otherArenas.map((other) =>
        other.available ? (
          <button
            key={other.slug}
            type="button"
            onClick={() => {
              onUiTick()
              navigateTo(other.path)
            }}
            className="font-mono-hud sm-v4-label sm-v4-tabular inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap text-[#F3EFE6] transition hover:text-[#F97316] lg:min-h-[36px]"
          >
            <span>
              {other.number} {other.name.split(" · ")[0]}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" style={{ color: ORANGE_HEX }} aria-hidden="true" />
          </button>
        ) : (
          <span
            key={other.slug}
            className="font-mono-hud sm-v4-label sm-v4-tabular inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-[#F3EFE6]/60 lg:min-h-[36px]"
          >
            {other.number} {other.name}
          </span>
        ),
      )}
    </nav>
  )
}

const SM_V4_PERMITTED = [
  "Passive wedges, wheels or tracks & gear drives",
  "Wired (2m slack) or wireless · single operator",
  "Sealed onboard 12V DC pack + disconnect & E-stop",
]

const SM_V4_PROHIBITED = [
  "Weapons, lifters, flippers, entanglers, or jammers",
  "LEGO kits, suction, glue, sticky treads, or hopping",
  "AC supply, IC engines, or mid-match battery swaps",
]

const SM_V4_SCORING = [
  {
    figure: "+2 PT",
    title: "Red Zone Push",
    line: "Force two rival wheels into Red. Zero points if pusher also enters Red.",
  },
  {
    figure: "+4 PT",
    title: "Ring-Out Reset",
    line: "Drive your opponent completely outside the Red zone for 4 points and reset.",
  },
  {
    figure: "3 × 1M",
    title: "Rounds & Mobility",
    line: "Cumulative points win. One 30s break per match; must move 1 in every 30s.",
  },
]

const SM_V4_ZONES = [
  { code: "Z-01", name: "Dohyo", detail: "6 ft circular 3-zone combat ring" },
  { code: "Z-02", name: "Start", detail: "Opposite white lines · 1 handler only" },
  { code: "Z-03", name: "Podium", detail: "1st ₹20,000 · 2nd ₹10,000 + E-Certificates" },
]

function RoboSumoChaptersV4(props: ArenaChaptersProps & { liteMode?: boolean }) {
  const {
    arena,
    activeBeat,
    enterY,
    exitY,
    stageExitTransition,
    livePrize,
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

  // 01 HERO (THE DOHYO)
  if (activeBeat === chapters[0].id) {
    const cfg = ROBO_SUMO_V4_CONFIG.overview
    return (
      <motion.section
        key="sm-v4-01"
        aria-label={chapters[0].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="sm-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto flex w-full max-w-[1280px] items-start">
          <SmFeatheredBlock alpha={cfg.scrims.topTag} className="inline-block">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="sm-v4-pill inline-flex items-center gap-3 px-3.5 py-2"
            >
              <span className="sm-v4-ember-dot" aria-hidden="true" />
              <span className="font-mono-hud sm-v4-eyebrow">02 · STEEL STRIKER</span>
            </motion.div>
          </SmFeatheredBlock>
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <SmFeatheredBlock alpha={cfg.scrims.heroLockup} className="max-w-[740px]">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark sm-v4-hero-title font-bold uppercase whitespace-nowrap"
            >
              {arena.title}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="font-mono-hud sm-v4-subtitle mt-2"
            >
              6 FT Circular Dohyo · Heavy Push Combat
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
                    <dt className="font-mono-hud sm-v4-ticker-label">Prize</dt>
                    <dd className="font-mono-hud sm-v4-ticker-val sm-v4-tabular" style={{ color: goldHex }}>
                      {livePrize}
                    </dd>
                  </div>
                  <span className="h-3.5 w-px shrink-0 bg-[#F3EFE6]/30" aria-hidden="true" />
                </>
              )}
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud sm-v4-ticker-label">Class</dt>
                <dd className="font-mono-hud sm-v4-ticker-val sm-v4-tabular">5 KG · 12V DC</dd>
              </div>
              <span className="h-3.5 w-px shrink-0 bg-[#F3EFE6]/30" aria-hidden="true" />
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud sm-v4-ticker-label">Format</dt>
                <dd className="font-mono-hud sm-v4-ticker-val sm-v4-tabular">3 × 1 MIN</dd>
              </div>
              <span className="hidden h-3.5 w-px shrink-0 bg-[#F3EFE6]/30 sm:inline-block" aria-hidden="true" />
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud sm-v4-ticker-label">Dates</dt>
                <dd className="font-mono-hud sm-v4-ticker-val sm-v4-tabular">{arena.eventDateLabel}</dd>
              </div>
            </motion.dl>
          </SmFeatheredBlock>

          <SmFeatheredBlock alpha={cfg.scrims.heroActions} className="shrink-0">
            <motion.button
              type="button"
              onClick={onRegisterClick}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="sm-v4-btn-primary font-mono-hud inline-flex min-h-[48px] items-center gap-2.5 px-8"
            >
              <span>Register Squad</span>
              <ArrowUpRight className="h-4 w-4 text-[#050505]" aria-hidden="true" />
            </motion.button>
          </SmFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  // 02 CHASSIS & POWER
  if (activeBeat === chapters[1].id) {
    const cfg = ROBO_SUMO_V4_CONFIG.specs
    return (
      <motion.section
        key="sm-v4-02"
        aria-label={chapters[1].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="sm-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <SmFeatheredBlock alpha={cfg.scrims.heading} className="inline-block max-w-full">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3"
            >
              <span className="h-[2px] w-6" style={{ backgroundColor: ORANGE_HEX }} aria-hidden="true" />
              <span className="font-mono-hud sm-v4-eyebrow">{chapters[1].tag}</span>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark sm-v4-chapter-title mt-1.5 font-bold uppercase lg:whitespace-nowrap"
            >
              {arena.specsHeading}
            </motion.h2>
          </SmFeatheredBlock>
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <SmFeatheredBlock alpha={cfg.scrims.ticker} className="w-full lg:flex-1">
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[#F3EFE6]/20 pt-3 sm:grid-cols-4"
            >
              {arena.keySpecs.map((sp) => (
                <div key={sp.id} className="border-l-2 pl-3" style={{ borderColor: ORANGE_HEX }}>
                  <dt className="font-mono-hud sm-v4-label whitespace-nowrap">{sp.label}</dt>
                  <dd className="sm-v4-spec-val mt-0.5">{sp.figure}</dd>
                </div>
              ))}
            </motion.dl>
          </SmFeatheredBlock>

          <SmFeatheredBlock alpha={cfg.scrims.tabs} className="w-full lg:w-[480px] lg:shrink-0">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
            >
              <div
                className="flex items-center gap-6 border-b border-[#F3EFE6]/20"
                role="tablist"
                aria-label="Robo Sumo build rules"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={specsTab === "permitted"}
                  onClick={() => setSpecsTab("permitted")}
                  className="font-mono-hud sm-v4-tab-btn inline-flex min-h-[44px] items-center border-b-2 pb-1 transition lg:min-h-[36px]"
                  style={{
                    borderColor: specsTab === "permitted" ? ORANGE_HEX : "transparent",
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
                  className="font-mono-hud sm-v4-tab-btn inline-flex min-h-[44px] items-center border-b-2 pb-1 transition lg:min-h-[36px]"
                  style={{
                    borderColor: specsTab === "prohibited" ? "#EF4444" : "transparent",
                    color: specsTab === "prohibited" ? "#F3EFE6" : "rgba(243,239,230,0.68)",
                  }}
                >
                  Prohibited (3)
                </button>
              </div>

              <ul className="mt-2.5 space-y-1.5">
                {(specsTab === "permitted" ? SM_V4_PERMITTED : SM_V4_PROHIBITED).map((line) => (
                  <li key={line} className="sm-v4-body flex items-center gap-2.5 lg:whitespace-nowrap">
                    {specsTab === "permitted" ? (
                      <Check className="h-4 w-4 shrink-0" style={{ color: ORANGE_HEX }} aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </SmFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  // 03 SCORING & RULES
  if (activeBeat === chapters[2].id) {
    const cfg = ROBO_SUMO_V4_CONFIG.rules
    return (
      <motion.section
        key="sm-v4-03"
        aria-label={chapters[2].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="sm-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <SmFeatheredBlock alpha={cfg.scrims.heading} className="inline-block max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3"
            >
              <span className="h-[2px] w-6" style={{ backgroundColor: ORANGE_HEX }} aria-hidden="true" />
              <span className="font-mono-hud sm-v4-eyebrow">{chapters[2].tag}</span>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark sm-v4-chapter-title mt-1.5 font-bold uppercase"
            >
              {arena.rulesHeading}
            </motion.h2>
          </SmFeatheredBlock>
        </div>

        <div className="mx-auto mt-auto w-full max-w-[1280px]">
          <SmFeatheredBlock alpha={cfg.scrims.rulesRow}>
            <ol className="grid grid-cols-1 gap-6 border-t border-[#F3EFE6]/20 pt-4 lg:grid-cols-3 lg:gap-10">
              {SM_V4_SCORING.map((item, idx) => (
                <motion.li
                  key={item.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, idx + 1)}
                  className="flex flex-col gap-1"
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-wordmark sm-v4-score-num">{item.figure}</span>
                    <h3 className="sm-v4-shadow text-[18px] font-semibold leading-snug text-[#F3EFE6]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="sm-v4-body mt-0.5">{item.line}</p>
                </motion.li>
              ))}
            </ol>
          </SmFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  // 04 RAW TORQUE
  if (activeBeat === chapters[3].id) {
    const cfg = ROBO_SUMO_V4_CONFIG.velocity
    return (
      <motion.section
        key="sm-v4-04"
        aria-label={chapters[3].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="sm-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:items-end lg:justify-center lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto flex w-full max-w-[1280px] lg:justify-end">
          <SmFeatheredBlock
            alpha={cfg.scrims.statement}
            className="w-full max-w-[540px] lg:text-right"
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3 lg:justify-end"
            >
              <span className="font-mono-hud sm-v4-eyebrow">{chapters[3].tag}</span>
              <span className="h-[2px] w-6" style={{ backgroundColor: ORANGE_HEX }} aria-hidden="true" />
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="sm-v4-ch4-figure font-wordmark mt-2 font-bold"
            >
              {arena.cinemaBeat.heroFigure}
            </motion.p>

            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="font-wordmark sm-v4-chapter-title mt-1.5 font-bold uppercase"
            >
              {arena.cinemaBeat.headline}
            </motion.h2>

            <motion.ol
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="mt-4 divide-y divide-[#F3EFE6]/20 border-y border-[#F3EFE6]/20"
            >
              {SM_V4_ZONES.map((z) => (
                <li
                  key={z.code}
                  className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-5 lg:flex-row-reverse"
                >
                  <span className="font-mono-hud sm-v4-ch4-tag sm-v4-tabular inline-flex shrink-0 items-center gap-2 lg:flex-row-reverse">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: ORANGE_HEX }}
                      aria-hidden="true"
                    />
                    <span>
                      {z.code} · {z.name}
                    </span>
                  </span>
                  <span className="sm-v4-ch4-list">{z.detail}</span>
                </li>
              ))}
            </motion.ol>
          </SmFeatheredBlock>
        </div>
      </motion.section>
    )
  }

  // 05 ENTRY & PODIUM
  const cfg = ROBO_SUMO_V4_CONFIG.entry
  return (
    <motion.section
      key="sm-v4-05"
      aria-label={chapters[4].name}
      initial={{ opacity: 0, y: enterY }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
      transition={stageEnter}
      className="sm-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
    >
      <div className="mx-auto mt-auto w-full max-w-[1220px]">
        <SmFeatheredBlock alpha={cfg.scrims.entryDock}>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 0)}
            className="flex flex-col items-start justify-between gap-4 border-b border-[#F3EFE6]/20 pb-4 lg:flex-row lg:items-end"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-6" style={{ backgroundColor: ORANGE_HEX }} aria-hidden="true" />
                <span className="font-mono-hud sm-v4-eyebrow sm-v4-tabular">
                  {chapters[4].tag} · {arena.eventDateLabel} · {arena.teamSizeLabel} · {liveVenue}
                </span>
              </div>
              <h2 className="font-wordmark sm-v4-chapter-title mt-1.5 font-bold uppercase">
                {arena.timelineHeading}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {livePrize && livePrize !== arena.prizePool ? (
                <div className="mr-1">
                  <span className="font-mono-hud sm-v4-label block">Prize Pool</span>
                  <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                    {livePrize}
                  </span>
                </div>
              ) : (
                <>
                  <div>
                    <span className="font-mono-hud sm-v4-label block">1st Place</span>
                    <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                      ₹20,000
                    </span>
                  </div>
                  <div className="mr-1">
                    <span className="font-mono-hud sm-v4-label block">2nd Place</span>
                    <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                      ₹10,000
                    </span>
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={onRegisterClick}
                className="sm-v4-btn-primary font-mono-hud inline-flex min-h-[48px] items-center gap-2.5 px-7"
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
                  className="sm-v4-btn-ghost font-mono-hud inline-flex min-h-[48px] items-center gap-2 px-5"
                >
                  <FileText className="h-4 w-4" style={{ color: ORANGE_HEX }} aria-hidden="true" />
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
                  className="sm-v4-contact inline-flex min-h-[44px] items-center gap-2 transition hover:text-white lg:min-h-[36px]"
                >
                  <Phone className="h-4 w-4 shrink-0" style={{ color: ORANGE_HEX }} aria-hidden="true" />
                  <span className="whitespace-nowrap font-semibold">{c.name}</span>
                  <span className="sm-v4-tabular whitespace-nowrap text-[#E8E4DC]">{c.phone}</span>
                </a>
              ))}
            </motion.div>
          )}

          <SmOtherArenasRow otherArenas={otherArenas} onUiTick={onUiTick} />
        </SmFeatheredBlock>
      </div>
    </motion.section>
  )
}

export default memo(RoboSumoChaptersV4)

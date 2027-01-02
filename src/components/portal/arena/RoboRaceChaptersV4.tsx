import { memo, useState, type ReactNode } from "react"
import { motion } from "framer-motion"
import { ArrowUpRight, Check, FileText, Phone, X } from "lucide-react"
import type { ArenaChaptersProps, OtherArenaLink } from "@/components/portal/arena/ArenaChaptersRenderer"
import { getPortalEntrance } from "@/components/portal/arena/portalFlags"
import {
  ROBO_RACE_V4_CONFIG,
  buildRoboRaceBlockScrim,
} from "@/components/portal/arena/roboRaceTextV4Config"
import { navigateTo } from "@/lib/router"
import "@/components/portal/arena/robo-race-v4.css"

function FeatheredTextBlock({
  alpha,
  className = "",
  children,
}: {
  alpha: number
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`rr-v4-scrim ${className}`}>
      <div
        aria-hidden="true"
        className="rr-v4-scrim-bg"
        style={{ background: buildRoboRaceBlockScrim(alpha) }}
      />
      <div className="rr-v4-scrim-inner">{children}</div>
    </div>
  )
}

function RoboRaceOtherArenasRow({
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
      <span className="font-mono-hud rr-v4-label shrink-0">Arenas</span>
      {otherArenas.map((other) =>
        other.available ? (
          <button
            key={other.slug}
            type="button"
            onClick={() => {
              onUiTick()
              navigateTo(other.path)
            }}
            className="font-mono-hud rr-v4-label rr-v4-tabular inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap text-[#F3EFE6] transition hover:text-white lg:min-h-[36px]"
          >
            <span>
              {other.number} {other.name.split(" · ")[0]}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        ) : (
          <span
            key={other.slug}
            className="font-mono-hud rr-v4-label rr-v4-tabular inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-[#F3EFE6]/60 lg:min-h-[36px]"
          >
            {other.number} {other.name}
          </span>
        ),
      )}
    </nav>
  )
}

const RR_V4_PERMITTED = [
  "Wheels or tracks · 2m wired or wireless",
  "Sealed 12V DC pack + disconnect & E-stop",
  "Ready-made gears · single driver only",
]

const RR_V4_INSTANT_DQ = [
  "LEGO kits, suction, glue, or grip aids",
  "AC supply, IC engines, or battery swap",
  "Arena damage or exposed terminals",
]

const RR_V4_RULES = [
  {
    code: "01",
    title: "Net Time Wins",
    line: "Safety check before start; lowest net time wins. Must move 1 in within 30s.",
  },
  {
    code: "02",
    title: "Touch Penalties",
    line: "Each hand placement adds +5s. One 3-minute pit timeout with own tools.",
  },
  {
    code: "03",
    title: "Track Rules",
    line: "One handler inside circuit with valid Student ID. Steward calls are final.",
  },
]

const RR_V4_SECTORS = [
  { code: "S-01", name: "Traction", detail: "Marble tray & deep sand pit" },
  { code: "S-02", name: "Balance", detail: "Hanging bridges & see-saw planks" },
  { code: "S-03", name: "Climb", detail: "Rocky ramps & slanting incline" },
]

function RoboRaceChaptersV4(props: ArenaChaptersProps & { liteMode?: boolean }) {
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

  const [specsTab, setSpecsTab] = useState<"pass" | "dq">("pass")
  const chapters = arena.chapters
  const { secondaryHex, goldHex } = arena.theme
  const stageEnter = getPortalEntrance(liteMode, 0)
  const ch2Heading = arena.specsHeading.replace(/race-spec/i, "Race\u2011Spec")

  if (activeBeat === chapters[0].id) {
    const cfg = ROBO_RACE_V4_CONFIG.overview
    return (
      <motion.section
        key="rr-v4-01"
        aria-label={chapters[0].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="rr-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto flex w-full max-w-[1280px] items-start">
          <FeatheredTextBlock alpha={cfg.scrims.topTag} className="inline-block">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="rr-v4-pill inline-flex items-center gap-3 px-3.5 py-2"
            >
              <span className="flex items-center gap-1.5" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className="rr-v4-light" />
                ))}
              </span>
              <span className="font-mono-hud rr-v4-eyebrow">06 · MECH VELOCITY</span>
            </motion.div>
          </FeatheredTextBlock>
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <FeatheredTextBlock alpha={cfg.scrims.heroLockup} className="max-w-[680px]">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark rr-v4-hero-title font-bold uppercase whitespace-nowrap"
            >
              {arena.title}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="font-mono-hud rr-v4-hero-tagline mt-2"
            >
              Off-World All-Terrain Rover Circuit
            </motion.p>

            <motion.dl
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#F3EFE6]/20 pt-2.5 sm:flex-nowrap"
            >
              {livePrize && (
                <>
                  <div className="flex items-baseline gap-2">
                    <dt className="font-mono-hud rr-v4-ticker-label">Prize</dt>
                    <dd className="font-mono-hud rr-v4-ticker-val rr-v4-tabular" style={{ color: goldHex }}>
                      {livePrize}
                    </dd>
                  </div>
                  <span className="h-3.5 w-px shrink-0 bg-[#F3EFE6]/30" aria-hidden="true" />
                </>
              )}
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud rr-v4-ticker-label">Class</dt>
                <dd className="font-mono-hud rr-v4-ticker-val rr-v4-tabular">3 KG · 12V DC</dd>
              </div>
              <span className="h-3.5 w-px shrink-0 bg-[#F3EFE6]/30" aria-hidden="true" />
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud rr-v4-ticker-label">Course</dt>
                <dd className="font-mono-hud rr-v4-ticker-val rr-v4-tabular">7 HURDLES</dd>
              </div>
              <span className="hidden h-3.5 w-px shrink-0 bg-[#F3EFE6]/30 sm:inline-block" aria-hidden="true" />
              <div className="flex items-baseline gap-2">
                <dt className="font-mono-hud rr-v4-ticker-label">Dates</dt>
                <dd className="font-mono-hud rr-v4-ticker-val rr-v4-tabular">{arena.eventDateLabel}</dd>
              </div>
            </motion.dl>
          </FeatheredTextBlock>

          <FeatheredTextBlock alpha={cfg.scrims.heroActions} className="shrink-0">
            <motion.button
              type="button"
              onClick={onRegisterClick}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
              className="rr-v4-btn-primary font-mono-hud inline-flex min-h-[48px] items-center gap-2.5 px-8"
            >
              <span>Register Squad</span>
              <ArrowUpRight className="h-4 w-4 text-[#050505]" aria-hidden="true" />
            </motion.button>
          </FeatheredTextBlock>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[1].id) {
    const cfg = ROBO_RACE_V4_CONFIG.specs
    return (
      <motion.section
        key="rr-v4-02"
        aria-label={chapters[1].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="rr-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <FeatheredTextBlock alpha={cfg.scrims.heading} className="inline-block max-w-full">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3"
            >
              <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
              <span className="font-mono-hud rr-v4-eyebrow">{chapters[1].tag}</span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark rr-v4-ch2-title mt-1.5 font-bold uppercase lg:whitespace-nowrap"
            >
              {ch2Heading}
            </motion.h2>
          </FeatheredTextBlock>
        </div>

        <div className="mx-auto mt-auto flex w-full max-w-[1280px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <FeatheredTextBlock alpha={cfg.scrims.ticker} className="w-full lg:flex-1">
            <motion.dl
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[#F3EFE6]/20 pt-3 sm:grid-cols-4"
            >
              {arena.keySpecs.map((sp) => (
                <div key={sp.id} className="border-l-2 pl-3" style={{ borderColor: secondaryHex }}>
                  <dt className="font-mono-hud rr-v4-label whitespace-nowrap">{sp.label}</dt>
                  <dd className="rr-v4-spec-val mt-0.5">{sp.figure}</dd>
                </div>
              ))}
            </motion.dl>
          </FeatheredTextBlock>

          <FeatheredTextBlock alpha={cfg.scrims.tabs} className="w-full lg:w-[445px] lg:shrink-0">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 3)}
            >
              <div
                className="flex items-center gap-6 border-b border-[#F3EFE6]/20"
                role="tablist"
                aria-label="Robo Race scrutineering rules"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={specsTab === "pass"}
                  onClick={() => setSpecsTab("pass")}
                  className="font-mono-hud rr-v4-tab-btn inline-flex min-h-[44px] items-center border-b-2 pb-1 transition lg:min-h-[36px]"
                  style={{
                    borderColor: specsTab === "pass" ? "#F3EFE6" : "transparent",
                    color: specsTab === "pass" ? "#F3EFE6" : "rgba(243,239,230,0.68)",
                  }}
                >
                  Permitted (3)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={specsTab === "dq"}
                  onClick={() => setSpecsTab("dq")}
                  className="font-mono-hud rr-v4-tab-btn inline-flex min-h-[44px] items-center border-b-2 pb-1 transition lg:min-h-[36px]"
                  style={{
                    borderColor: specsTab === "dq" ? secondaryHex : "transparent",
                    color: specsTab === "dq" ? "#F3EFE6" : "rgba(243,239,230,0.68)",
                  }}
                >
                  Instant DQ (3)
                </button>
              </div>

              <ul className="mt-2.5 space-y-1.5">
                {(specsTab === "pass" ? RR_V4_PERMITTED : RR_V4_INSTANT_DQ).map((line) => (
                  <li key={line} className="rr-v4-body flex items-center gap-2.5 lg:whitespace-nowrap">
                    {specsTab === "pass" ? (
                      <Check className="h-4 w-4 shrink-0 text-[#F3EFE6]" aria-hidden="true" />
                    ) : (
                      <X className="h-4 w-4 shrink-0" style={{ color: secondaryHex }} aria-hidden="true" />
                    )}
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </FeatheredTextBlock>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[2].id) {
    const cfg = ROBO_RACE_V4_CONFIG.rules
    return (
      <motion.section
        key="rr-v4-03"
        aria-label={chapters[2].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="rr-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto w-full max-w-[1280px]">
          <FeatheredTextBlock alpha={cfg.scrims.heading} className="inline-block max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3"
            >
              <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
              <span className="font-mono-hud rr-v4-eyebrow">{chapters[2].tag}</span>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="font-wordmark rr-v4-chapter-title mt-1.5 font-bold uppercase"
            >
              {arena.rulesHeading}
            </motion.h2>
          </FeatheredTextBlock>
        </div>

        <div className="mx-auto mt-auto w-full max-w-[1280px]">
          <FeatheredTextBlock alpha={cfg.scrims.rulesRow}>
            <ol className="grid grid-cols-1 gap-6 border-t border-[#F3EFE6]/20 pt-4 lg:grid-cols-3 lg:gap-10">
              {RR_V4_RULES.map((sec, idx) => (
                <motion.li
                  key={sec.code}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={getPortalEntrance(liteMode, idx + 1)}
                  className="flex items-start gap-4"
                >
                  <span
                    className="font-wordmark rr-v4-tabular rr-v4-shadow shrink-0 text-[34px] font-bold leading-none"
                    style={{ color: secondaryHex }}
                  >
                    {sec.code}
                  </span>
                  <div>
                    <h3 className="rr-v4-shadow text-[18px] font-semibold leading-snug text-[#F3EFE6]">
                      {sec.title}
                    </h3>
                    <p className="rr-v4-body mt-1">{sec.line}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
          </FeatheredTextBlock>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[3].id) {
    const cfg = ROBO_RACE_V4_CONFIG.velocity
    return (
      <motion.section
        key="rr-v4-04"
        aria-label={chapters[3].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageEnter}
        className="rr-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-center overflow-y-auto px-5 sm:px-10 lg:items-end lg:overflow-hidden lg:pl-14 lg:pr-24"
      >
        <div className="mx-auto flex w-full max-w-[1280px] lg:justify-end">
          <FeatheredTextBlock
            alpha={cfg.scrims.sectorBlock}
            className="w-full max-w-[520px] lg:text-right"
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 0)}
              className="flex items-center gap-3 lg:justify-end"
            >
              <span className="font-mono-hud rr-v4-eyebrow">{chapters[3].tag}</span>
              <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 1)}
              className="rr-v4-ch4-figure font-wordmark mt-2 font-bold"
            >
              {arena.cinemaBeat.heroFigure}
            </motion.p>

            <motion.ol
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={getPortalEntrance(liteMode, 2)}
              className="mt-5 divide-y divide-[#F3EFE6]/20 border-y border-[#F3EFE6]/20"
            >
              {RR_V4_SECTORS.map((sec) => (
                <li
                  key={sec.code}
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-5 lg:flex-row-reverse"
                >
                  <span className="font-mono-hud rr-v4-ch4-tag rr-v4-tabular inline-flex shrink-0 items-center gap-2 lg:flex-row-reverse">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: secondaryHex }}
                      aria-hidden="true"
                    />
                    <span>
                      {sec.code} · {sec.name}
                    </span>
                  </span>
                  <span className="rr-v4-ch4-list">{sec.detail}</span>
                </li>
              ))}
            </motion.ol>
          </FeatheredTextBlock>
        </div>
      </motion.section>
    )
  }

  const cfg = ROBO_RACE_V4_CONFIG.entry
  return (
    <motion.section
      key="rr-v4-05"
      aria-label={chapters[4].name}
      initial={{ opacity: 0, y: enterY }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
      transition={stageEnter}
      className="rr-v4-root ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
    >
      <div className="mx-auto mt-auto w-full max-w-[1220px]">
        <FeatheredTextBlock alpha={cfg.scrims.entryDock}>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={getPortalEntrance(liteMode, 0)}
            className="flex flex-col items-start justify-between gap-4 border-b border-[#F3EFE6]/20 pb-4 lg:flex-row lg:items-end"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-6" style={{ backgroundColor: secondaryHex }} aria-hidden="true" />
                <span className="font-mono-hud rr-v4-eyebrow rr-v4-tabular">
                  {chapters[4].tag} · {arena.eventDateLabel} · {arena.teamSizeLabel} · {liveVenue}
                </span>
              </div>
              <h2 className="font-wordmark rr-v4-chapter-title mt-1.5 font-bold uppercase">
                {arena.timelineHeading}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {livePrize && livePrize !== arena.prizePool ? (
                <div className="mr-1">
                  <span className="font-mono-hud rr-v4-label block">Prize Pool</span>
                  <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                    {livePrize}
                  </span>
                </div>
              ) : (
                <>
                  <div>
                    <span className="font-mono-hud rr-v4-label block">1st Place</span>
                    <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                      ₹20,000
                    </span>
                  </div>
                  <div className="mr-1">
                    <span className="font-mono-hud rr-v4-label block">2nd Place</span>
                    <span className="ar-v3-stat font-semibold" style={{ color: goldHex }}>
                      ₹10,000
                    </span>
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={onRegisterClick}
                className="rr-v4-btn-primary font-mono-hud inline-flex min-h-[48px] items-center gap-2.5 px-7"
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
                  className="rr-v4-btn-ghost font-mono-hud inline-flex min-h-[48px] items-center gap-2 px-5"
                >
                  <FileText className="h-4 w-4" style={{ color: secondaryHex }} aria-hidden="true" />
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
                  className="rr-v4-contact inline-flex min-h-[44px] items-center gap-2 transition hover:text-white lg:min-h-[36px]"
                >
                  <Phone className="h-4 w-4 shrink-0" style={{ color: secondaryHex }} aria-hidden="true" />
                  <span className="whitespace-nowrap font-semibold">{c.name}</span>
                  <span className="rr-v4-tabular whitespace-nowrap text-[#E8E4DC]">{c.phone}</span>
                </a>
              ))}
            </motion.div>
          )}

          <RoboRaceOtherArenasRow otherArenas={otherArenas} onUiTick={onUiTick} />
        </FeatheredTextBlock>
      </div>
    </motion.section>
  )
}

export default memo(RoboRaceChaptersV4)

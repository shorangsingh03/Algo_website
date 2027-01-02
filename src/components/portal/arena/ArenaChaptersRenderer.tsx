import { memo } from "react"
import { motion } from "framer-motion"
import { ArrowDown, ArrowUpRight, Check, FileText, Phone, X } from "lucide-react"
import type { SharedArenaContent } from "@/content/events/arenaTypes"
import type { PortalContact } from "@/lib/placeholderGuard"
import { navigateTo } from "@/lib/router"
import { ArenaSchematicSvg } from "@/components/portal/arena/SharedArenaVisuals"
import { PORTAL_TEXT_V3 } from "@/components/portal/arena/portalFlags"
import ArenaChaptersV3Part1 from "@/components/portal/arena/ArenaChaptersV3Part1"
import ArenaChaptersV3Part2 from "@/components/portal/arena/ArenaChaptersV3Part2"

export interface HeroMetricItem {
  id: string
  label: string
  finalVal: string
  displayVal: string
  isMoney: boolean
}

export interface OtherArenaLink {
  number: string
  slug: string
  name: string
  path: string
  available: boolean
}

export interface ArenaChaptersProps {
  arena: SharedArenaContent
  activeBeat: string
  enterY: number
  exitY: number
  stageTransition: Record<string, unknown>
  stageExitTransition: Record<string, unknown>
  heroMetrics: HeroMetricItem[]
  livePrize: string
  liveFee: string
  liveVenue: string
  liveRulebook: string
  validContacts: PortalContact[]
  otherArenas: OtherArenaLink[]
  onRegisterClick: () => void
  onJumpToChapter: (id: string) => void
  onUiTick: () => void
  liteMode?: boolean
}

const SCRIM = {
  center:
    "radial-gradient(ellipse 76% 68% at 50% 52%, rgba(5,5,5,0.58) 0%, rgba(5,5,5,0.40) 58%, rgba(5,5,5,0) 100%)",
  topBottom:
    "linear-gradient(to bottom, rgba(5,5,5,0.62) 0%, rgba(5,5,5,0.34) 24%, rgba(5,5,5,0) 42%), linear-gradient(to top, rgba(5,5,5,0.66) 0%, rgba(5,5,5,0.38) 26%, rgba(5,5,5,0) 46%)",
  left:
    "linear-gradient(90deg, rgba(5,5,5,0.64) 0%, rgba(5,5,5,0.48) 46%, rgba(5,5,5,0.18) 68%, rgba(5,5,5,0) 86%)",
  right:
    "linear-gradient(270deg, rgba(5,5,5,0.66) 0%, rgba(5,5,5,0.50) 48%, rgba(5,5,5,0.18) 70%, rgba(5,5,5,0) 88%)",
  wings:
    "linear-gradient(90deg, rgba(5,5,5,0.62) 0%, rgba(5,5,5,0.42) 32%, rgba(5,5,5,0) 48%), linear-gradient(270deg, rgba(5,5,5,0.62) 0%, rgba(5,5,5,0.42) 32%, rgba(5,5,5,0) 48%)",
  bottom:
    "linear-gradient(to top, rgba(5,5,5,0.66) 0%, rgba(5,5,5,0.52) 56%, rgba(5,5,5,0.30) 82%, rgba(5,5,5,0) 100%)",
  cornerTL:
    "radial-gradient(ellipse 68% 64% at 20% 24%, rgba(5,5,5,0.60) 0%, rgba(5,5,5,0.36) 58%, rgba(5,5,5,0) 100%)",
  cornerTR:
    "radial-gradient(ellipse 68% 64% at 80% 24%, rgba(5,5,5,0.60) 0%, rgba(5,5,5,0.36) 58%, rgba(5,5,5,0) 100%)",
  cornerBL:
    "radial-gradient(ellipse 68% 64% at 22% 80%, rgba(5,5,5,0.60) 0%, rgba(5,5,5,0.36) 58%, rgba(5,5,5,0) 100%)",
}

function MetricVal({ m, goldHex }: { m: HeroMetricItem; goldHex: string }) {
  return (
    <dd className="ar-readout-val mt-0.5 font-semibold" style={{ color: m.isMoney ? goldHex : "#F3EFE6" }}>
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

function OtherArenasRow({
  otherArenas,
  accentHex,
  onUiTick,
  centered = false,
}: {
  otherArenas: OtherArenaLink[]
  accentHex: string
  onUiTick: () => void
  centered?: boolean
}) {
  return (
    <div className={`mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 ${centered ? "justify-center" : ""}`}>
      <span className="font-mono-hud ar-meta-label text-[#F3EFE6]/55">Other arenas:</span>
      {otherArenas.map((other) =>
        other.available ? (
          <button
            key={other.slug}
            type="button"
            onClick={() => {
              onUiTick()
              navigateTo(other.path)
            }}
            className="font-mono-hud ar-meta-label inline-flex min-h-[36px] items-center gap-1 transition hover:text-white"
            style={{ color: accentHex }}
          >
            <span>
              {other.number} {other.name}
            </span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : (
          <span key={other.slug} className="font-mono-hud ar-meta-label text-[#F3EFE6]/40">
            {other.number} {other.name}
          </span>
        ),
      )}
    </div>
  )
}

function ArenaChaptersRenderer(props: ArenaChaptersProps) {
  const {
    arena,
    activeBeat,
    enterY,
    exitY,
    stageTransition,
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
  } = props

  const chapters = arena.chapters
  const variant = arena.theme.variant

  // V3 signature layouts for all 4 shared arenas behind PORTAL_TEXT_V3
  if (PORTAL_TEXT_V3) {
    if (variant === "line-follower" || variant === "robo-sumo") {
      return <ArenaChaptersV3Part1 {...props} />
    }
    if (variant === "robo-soccer" || variant === "robo-race") {
      return <ArenaChaptersV3Part2 {...props} />
    }
  }
  const { accentHex, secondaryHex, goldHex } = arena.theme

  // ============================================================================
  // VARIANT A: LINE FOLLOWER (PATH BLITZ) — Autonomous LiDAR Telemetry HUD
  // ============================================================================
  if (variant === "line-follower") {
    if (activeBeat === chapters[0].id) {
      return (
        <motion.section
          key="lf-01"
          aria-label={chapters[0].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.topBottom }}
        >
          {/* Top-Left Title + Top-Right Horizontal Sensor Readout */}
          <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-xl">
              <span className="font-mono-hud ar-eyebrow block">{arena.code}</span>
              <h1 className="font-wordmark ar-hero-title mt-1.5 font-bold uppercase">{arena.title}</h1>
              <p className="font-mono-hud ar-meta-label mt-2 text-[#E8B35A]">{arena.motto}</p>
              <p className="ar-body mt-2.5">{arena.heroLine}</p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onRegisterClick}
                  className="font-mono-hud ar-meta-label inline-flex min-h-[44px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
                  style={{ textShadow: "none", color: "#050505" }}
                >
                  <span>Register Your Squad</span>
                  <ArrowUpRight className="h-4 w-4 text-[#050505]" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToChapter(chapters[1].id)}
                  className="font-mono-hud ar-meta-label inline-flex min-h-[44px] items-center gap-2 border border-[#F3EFE6]/40 px-5 text-[#F3EFE6] transition hover:border-white"
                >
                  <span>Sensor &amp; Bot Specs</span>
                  <ArrowDown className="h-4 w-4" style={{ color: accentHex }} />
                </button>
              </div>
            </div>

            <dl className="ar-hud-corners grid grid-cols-2 gap-x-6 gap-y-3 p-4 sm:grid-cols-4 lg:grid-cols-2 lg:text-right">
              {heroMetrics.map((m) => (
                <div key={m.id}>
                  <dt className="font-mono-hud ar-meta-label">{m.label}</dt>
                  <MetricVal m={m} goldHex={goldHex} />
                </div>
              ))}
            </dl>
          </div>

          {/* Bottom-Left Track Specs Strip + Bottom-Right Glowing Track SVG */}
          <div className="mx-auto mt-6 flex w-full max-w-[1240px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <ul className="grid max-w-xl grid-cols-1 gap-3 border-t border-[#F3EFE6]/15 pt-3 sm:grid-cols-3">
              {arena.schematicItems.map((it) => (
                <li key={it.code}>
                  <span className="font-mono-hud ar-eyebrow block">{it.code} · {it.label}</span>
                  <span className="ar-caption mt-0.5 block">{it.detail}</span>
                </li>
              ))}
            </ul>
            <div className="ar-hud-corners p-2">
              <ArenaSchematicSvg variant={variant} accentHex={accentHex} secondaryHex={secondaryHex} goldHex={goldHex} />
            </div>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[1].id) {
      return (
        <motion.section
          key="lf-02"
          aria-label={chapters[1].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.left }}
        >
          <div className="mx-auto grid w-full max-w-[1160px] grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left Vertical Telemetry Ladder */}
            <div className="lg:col-span-5">
              <span className="font-mono-hud ar-eyebrow block">{chapters[1].tag}</span>
              <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.specsHeading}</h2>
              <dl className="mt-4 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15">
                {arena.keySpecs.map((sp) => (
                  <div key={sp.id} className="flex items-baseline justify-between gap-4 py-3">
                    <div>
                      <dt className="font-mono-hud ar-meta-label">{sp.label}</dt>
                      <dd className="ar-caption mt-0.5">{sp.note}</dd>
                    </div>
                    <dd className="ar-readout-val shrink-0 font-semibold text-[#F3EFE6]">{sp.figure}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Right Compliance Panel */}
            <div className="ar-hud-corners space-y-5 p-5 lg:col-span-6 lg:col-start-7" style={{ background: SCRIM.center }}>
              <div>
                <span className="font-mono-hud ar-meta-label block text-[#F3EFE6]">{arena.permittedHeading}</span>
                <ul className="mt-2.5 space-y-2">
                  {arena.permitted.map((item) => (
                    <li key={item} className="ar-list-item flex items-start gap-2.5">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-[#F3EFE6]/15 pt-4">
                <span className="font-mono-hud ar-meta-label block text-[#F3EFE6]">{arena.prohibitedHeading}</span>
                <ul className="mt-2.5 space-y-2">
                  {arena.prohibited.map((item) => (
                    <li key={item} className="ar-list-item flex items-start gap-2.5">
                      <X className="mt-1 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[2].id) {
      return (
        <motion.section
          key="lf-03"
          aria-label={chapters[2].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
        >
          <div className="mx-auto w-full max-w-[1180px] p-4 lg:p-6" style={{ background: SCRIM.center }}>
            <span className="font-mono-hud ar-eyebrow block">{chapters[2].tag}</span>
            <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.rulesHeading}</h2>

            {/* Horizontal Autonomous Path Line connecting 3 sensor nodes */}
            <div className="relative mt-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-2 right-2 top-[9px] hidden h-[2px] lg:block"
                style={{ background: `linear-gradient(90deg, ${accentHex}, ${goldHex})` }}
              />
              <ol className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
                {arena.ruleBlocks.map((blk, idx) => (
                  <li key={blk.number} className="relative">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-2 bg-[#050505]"
                        style={{ borderColor: idx === 2 ? goldHex : accentHex }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: idx === 2 ? goldHex : accentHex }}
                        />
                      </span>
                      <span className="font-mono-hud ar-eyebrow">NODE {blk.number} · {blk.tag}</span>
                    </div>
                    <h3 className="ar-shadow mt-3 text-[18px] font-semibold text-[#F3EFE6]">{blk.title}</h3>
                    <p className="ar-body mt-1">{blk.summary}</p>
                    <ul className="mt-2.5 space-y-1.5">
                      {blk.points.map((pt) => (
                        <li key={pt} className="ar-list-item flex items-start gap-2">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentHex }} />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[3].id) {
      return (
        <motion.section
          key="lf-04"
          aria-label={chapters[3].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end px-5 sm:px-10 lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.cornerBL }}
        >
          <div className="ar-hud-corners max-w-[520px] p-5">
            <span className="font-mono-hud ar-eyebrow block">{chapters[3].tag}</span>
            <p className="ar-figure mt-2 font-bold text-[#F3EFE6]">{arena.cinemaBeat.heroFigure}</p>
            <h2 className="font-wordmark ar-chapter-title mt-1.5 font-bold uppercase">{arena.cinemaBeat.headline}</h2>
            <p className="ar-body mt-2">{arena.cinemaBeat.subline}</p>
          </div>
        </motion.section>
      )
    }

    // Chapter 05: Left Checkpoint Log + Right Registration Console
    return (
      <motion.section
        key="lf-05"
        aria-label={chapters[4].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageTransition}
        className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 lg:justify-center lg:overflow-hidden lg:pl-14 lg:pr-24"
        style={{ background: SCRIM.center }}
      >
        <div className="mx-auto grid w-full max-w-[1160px] grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="font-mono-hud ar-eyebrow block">{chapters[4].tag} · {arena.eventDateLabel}</span>
            <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.timelineHeading}</h2>
            <ol className="relative ml-2 mt-5 space-y-4 border-l border-[#60A5FA]/40 pl-5">
              {arena.timeline.map((row, idx) => (
                <li key={row.phase} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border bg-[#050505]"
                    style={{ borderColor: idx === arena.timeline.length - 1 ? goldHex : accentHex }}
                  />
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-mono-hud ar-eyebrow">{row.window}</span>
                    <span className="ar-shadow text-[16px] font-semibold text-[#F3EFE6]">{row.phase}</span>
                  </div>
                  <p className="ar-caption mt-0.5">{row.detail}</p>
                </li>
              ))}
            </ol>
            <OtherArenasRow otherArenas={otherArenas} accentHex={accentHex} onUiTick={onUiTick} />
          </div>

          <div className="ar-hud-corners p-5 lg:col-span-5">
            <span className="font-mono-hud ar-eyebrow block">Autonomous Entry</span>
            <div className="mt-3 grid grid-cols-2 gap-4">
              {livePrize && (
                <div>
                  <span className="font-mono-hud ar-meta-label block">Prize Pool</span>
                  <span className="ar-readout-val mt-0.5 block font-semibold" style={{ color: goldHex }}>{livePrize}</span>
                </div>
              )}
              {liveFee && (
                <div>
                  <span className="font-mono-hud ar-meta-label block">Entry Fee</span>
                  <span className="ar-readout-val mt-0.5 block font-semibold" style={{ color: goldHex }}>{liveFee}</span>
                </div>
              )}
            </div>
            <p className="ar-caption mt-2">{arena.teamSizeLabel} · {liveVenue}</p>
            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRegisterClick}
                className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center justify-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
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
                  className="font-mono-hud ar-meta-label inline-flex min-h-[44px] items-center justify-center gap-2 border border-[#F3EFE6]/35 px-4 text-[#F3EFE6]"
                >
                  <FileText className="h-4 w-4" style={{ color: accentHex }} />
                  <span>Rulebook</span>
                </a>
              )}
            </div>
            {validContacts.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-[#F3EFE6]/15 pt-3">
                <span className="font-mono-hud ar-meta-label block">Coordinators</span>
                {validContacts.map((c) => (
                  <a
                    key={c.name}
                    href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                    className="flex min-h-[38px] items-center justify-between gap-3 text-[#F3EFE6] hover:underline"
                  >
                    <span className="ar-shadow text-[14.5px] font-semibold">{c.name}</span>
                    <span className="ar-caption inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" style={{ color: accentHex }} />
                      {c.phone}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.section>
    )
  }

  // ============================================================================
  // VARIANT B: ROBO SUMO (STEEL STRIKER) — Brutalist Heavy-Steel Dohyo Ring
  // ============================================================================
  if (variant === "robo-sumo") {
    if (activeBeat === chapters[0].id) {
      return (
        <motion.section
          key="sm-01"
          aria-label={chapters[0].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.topBottom }}
        >
          {/* Upper Monumental Centered Title — leaves center circular steel mech unobstructed */}
          <div className="mx-auto max-w-3xl text-center">
            <span className="font-mono-hud ar-eyebrow block">{arena.code}</span>
            <h1 className="font-wordmark ar-hero-title mt-1 font-bold uppercase">{arena.title}</h1>
            <p className="font-mono-hud ar-meta-label mt-2 text-[#E8B35A]">{arena.motto}</p>
          </div>

          {/* Bottom Split: Dohyo Ring Schematic Left / Heavy Combat Stats + CTAs Right */}
          <div className="mx-auto mt-6 grid w-full max-w-[1220px] grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div className="flex flex-col items-start lg:col-span-5">
              <ArenaSchematicSvg variant={variant} accentHex={accentHex} secondaryHex={secondaryHex} goldHex={goldHex} />
            </div>

            <div className="lg:col-span-7 lg:text-right">
              <p className="ar-body lg:ml-auto">{arena.heroLine}</p>
              <dl className="mt-4 grid grid-cols-3 gap-4 border-y border-[#F3EFE6]/15 py-3">
                {heroMetrics.map((m) => (
                  <div key={m.id}>
                    <dt className="font-mono-hud ar-meta-label">{m.label}</dt>
                    <MetricVal m={m} goldHex={goldHex} />
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-4 lg:justify-end">
                <button
                  type="button"
                  onClick={onRegisterClick}
                  className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
                  style={{ textShadow: "none", color: "#050505" }}
                >
                  <span>Register Your Squad</span>
                  <ArrowUpRight className="h-4 w-4 text-[#050505]" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToChapter(chapters[1].id)}
                  className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 border border-[#F3EFE6]/40 px-5 text-[#F3EFE6] transition hover:border-white"
                >
                  <span>Chassis Limits</span>
                  <ArrowDown className="h-4 w-4" style={{ color: accentHex }} />
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[1].id) {
      return (
        <motion.section
          key="sm-02"
          aria-label={chapters[1].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.wings }}
        >
          {/* Split-Wing Anvil Layout — Wide Open Center Over Steel Armor */}
          <div className="mx-auto flex w-full max-w-[1240px] flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="w-full lg:max-w-[410px]">
              <span className="font-mono-hud ar-eyebrow block">{chapters[1].tag}</span>
              <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.specsHeading}</h2>
              <dl className="mt-5 grid grid-cols-2 gap-4">
                {arena.keySpecs.map((sp) => (
                  <div key={sp.id} className="ar-sumo-badge px-3.5 py-3">
                    <dt className="font-mono-hud ar-meta-label">{sp.label}</dt>
                    <dd className="ar-readout-val mt-1 font-semibold text-[#F3EFE6]">{sp.figure}</dd>
                    <dd className="ar-caption mt-1 text-[12px]">{sp.note}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="w-full space-y-5 lg:max-w-[430px]">
              <div className="ar-sumo-badge p-4">
                <span className="font-mono-hud ar-meta-label block text-[#F3EFE6]">{arena.permittedHeading}</span>
                <ul className="mt-2.5 space-y-2">
                  {arena.permitted.map((item) => (
                    <li key={item} className="ar-list-item flex items-start gap-2.5">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-l-[3px] border-amber-400 bg-[#050505]/70 p-4">
                <span className="font-mono-hud ar-meta-label block text-[#F3EFE6]">{arena.prohibitedHeading}</span>
                <ul className="mt-2.5 space-y-2">
                  {arena.prohibited.map((item) => (
                    <li key={item} className="ar-list-item flex items-start gap-2.5">
                      <X className="mt-1 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[2].id) {
      return (
        <motion.section
          key="sm-03"
          aria-label={chapters[2].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.bottom }}
        >
          {/* Heavy Combat Scoreboard Docked Lower Half */}
          <div className="mx-auto w-full max-w-[1160px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono-hud ar-eyebrow block">{chapters[2].tag}</span>
                <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.rulesHeading}</h2>
              </div>
              <div className="flex items-center gap-4 font-mono-hud text-[12px] uppercase tracking-[0.16em]">
                <span className="border border-[#EF4444]/60 bg-[#050505]/80 px-3 py-1 text-[#F3EFE6]">
                  RED ZONE <strong className="text-[#E8B35A]">+2 PT</strong>
                </span>
                <span className="border border-[#F97316]/70 bg-[#050505]/80 px-3 py-1 text-[#F3EFE6]">
                  RING-OUT <strong className="text-[#E8B35A]">+4 PT</strong>
                </span>
              </div>
            </div>

            <ol className="mt-4 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/20">
              {arena.ruleBlocks.map((blk) => (
                <li key={blk.number} className="grid grid-cols-1 gap-3 py-3.5 lg:grid-cols-12 lg:items-baseline">
                  <div className="lg:col-span-3">
                    <span className="font-mono-hud ar-eyebrow block">{blk.tag}</span>
                    <h3 className="ar-shadow text-[17px] font-semibold text-[#F3EFE6]">{blk.title}</h3>
                  </div>
                  <p className="ar-body lg:col-span-4">{blk.summary}</p>
                  <ul className="space-y-1 lg:col-span-5">
                    {blk.points.map((pt) => (
                      <li key={pt} className="ar-caption flex items-start gap-2 text-[#F3EFE6]/90">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentHex }} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[3].id) {
      return (
        <motion.section
          key="sm-04"
          aria-label={chapters[3].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage pointer-events-auto absolute inset-0 flex h-full w-full flex-col items-center justify-end px-5 text-center sm:px-10"
          style={{ background: SCRIM.bottom }}
        >
          <div className="max-w-2xl pb-2">
            <span className="font-mono-hud ar-eyebrow block">{chapters[3].tag}</span>
            <p className="ar-figure mt-2 font-bold text-[#E8B35A]">{arena.cinemaBeat.heroFigure}</p>
            <h2 className="font-wordmark ar-chapter-title mt-1.5 font-bold uppercase">{arena.cinemaBeat.headline}</h2>
            <p className="ar-body mx-auto mt-2">{arena.cinemaBeat.subline}</p>
          </div>
        </motion.section>
      )
    }

    // Chapter 05: Symmetrical Podium Ring-Card
    return (
      <motion.section
        key="sm-05"
        aria-label={chapters[4].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageTransition}
        className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 lg:justify-center lg:overflow-hidden lg:px-20"
      >
        <div
          className="mx-auto flex w-full max-w-[860px] flex-col items-center px-5 py-5 text-center"
          style={{ background: SCRIM.center }}
        >
          <span className="font-mono-hud ar-eyebrow block">{chapters[4].tag} · {arena.eventDateLabel}</span>
          <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.timelineHeading}</h2>

          {/* 1st / 2nd Podium Cash Split */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-8 border-y border-[#F3EFE6]/15 py-3.5">
            <div>
              <span className="font-mono-hud ar-meta-label block">1st Position</span>
              <span className="ar-figure font-semibold" style={{ color: goldHex }}>₹18,000</span>
            </div>
            <div className="h-10 w-px bg-[#F3EFE6]/20" aria-hidden="true" />
            <div>
              <span className="font-mono-hud ar-meta-label block">2nd Position</span>
              <span className="ar-figure font-semibold text-[#F3EFE6]">₹12,000</span>
            </div>
            <div className="hidden h-10 w-px bg-[#F3EFE6]/20 sm:block" aria-hidden="true" />
            <div>
              <span className="font-mono-hud ar-meta-label block">Squad Size</span>
              <span className="ar-readout-val mt-1 block font-semibold text-[#F3EFE6]">{arena.teamSizeLabel}</span>
            </div>
          </div>

          <ol className="mt-4 grid w-full grid-cols-2 gap-3 text-left sm:grid-cols-4 sm:text-center">
            {arena.timeline.map((row) => (
              <li key={row.phase}>
                <span className="font-mono-hud ar-eyebrow block text-[11px]">{row.window}</span>
                <span className="ar-shadow block text-[14.5px] font-semibold text-[#F3EFE6]">{row.phase}</span>
                <span className="ar-caption block text-[12px]">{row.detail}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onRegisterClick}
              className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 bg-[#F3EFE6] px-7 font-semibold text-[#050505] transition hover:bg-white"
              style={{ textShadow: "none", color: "#050505" }}
            >
              <span>Register For Steel Striker</span>
              <ArrowUpRight className="h-4 w-4 text-[#050505]" />
            </button>
          </div>

          {validContacts.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-[#F3EFE6]/15 pt-3">
              {validContacts.map((c) => (
                <a
                  key={c.name}
                  href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                  className="inline-flex min-h-[40px] items-center gap-2 text-[#F3EFE6] hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" style={{ color: accentHex }} />
                  <span className="ar-shadow text-[14.5px] font-semibold">{c.name}</span>
                  <span className="ar-caption">{c.phone}</span>
                </a>
              ))}
            </div>
          )}

          <OtherArenasRow otherArenas={otherArenas} accentHex={accentHex} onUiTick={onUiTick} centered />
        </div>
      </motion.section>
    )
  }

  // ============================================================================
  // VARIANT C: ROBO SOCCER — Blue vs Crimson Matchday Broadcast Layout
  // ============================================================================
  if (variant === "robo-soccer") {
    if (activeBeat === chapters[0].id) {
      return (
        <motion.section
          key="rs-01"
          aria-label={chapters[0].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.center }}
        >
          {/* Top Matchday Broadcast Ribbon */}
          <div className="mx-auto flex w-full max-w-[1220px] flex-wrap items-center justify-between gap-3 border-b border-[#F3EFE6]/15 pb-3">
            <span className="font-mono-hud ar-eyebrow">{arena.code}</span>
            <div className="flex items-center gap-3 font-mono-hud text-[11.5px] uppercase tracking-[0.16em]">
              <span style={{ color: accentHex }}>BLUE BOT</span>
              <span className="text-[#F3EFE6]/50">VS</span>
              <span style={{ color: secondaryHex }}>CRIMSON BOT</span>
              <span className="text-[#F3EFE6]/40">·</span>
              <span className="text-[#E8B35A]">{arena.eventDateLabel}</span>
            </div>
          </div>

          {/* Center-Lower Split: Hero Left / Pitch Schematic Right */}
          <div className="mx-auto my-auto grid w-full max-w-[1220px] grid-cols-1 items-center gap-8 py-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="font-wordmark ar-hero-title font-bold uppercase">{arena.title}</h1>
              <p className="font-mono-hud ar-meta-label mt-2 text-[#F3EFE6]/90">{arena.motto}</p>
              <p className="ar-body mt-3">{arena.heroLine}</p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onRegisterClick}
                  className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
                  style={{ textShadow: "none", color: "#050505" }}
                >
                  <span>Lock Kickoff Slot</span>
                  <ArrowUpRight className="h-4 w-4 text-[#050505]" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToChapter(chapters[1].id)}
                  className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 border border-[#F3EFE6]/40 px-5 text-[#F3EFE6]"
                >
                  <span>Machine Specs</span>
                  <ArrowDown className="h-4 w-4" style={{ color: accentHex }} />
                </button>
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#F3EFE6]/15 pt-4 sm:grid-cols-4">
                {heroMetrics.map((m) => (
                  <div key={m.id}>
                    <dt className="font-mono-hud ar-meta-label">{m.label}</dt>
                    <MetricVal m={m} goldHex={goldHex} />
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex flex-col items-start lg:col-span-5 lg:items-end">
              <ArenaSchematicSvg variant={variant} accentHex={accentHex} secondaryHex={secondaryHex} goldHex={goldHex} />
              <ul className="mt-3 w-full max-w-[420px] divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15">
                {arena.schematicItems.map((it) => (
                  <li key={it.code} className="flex items-baseline gap-3 py-2">
                    <span className="font-mono-hud ar-eyebrow shrink-0">{it.code}</span>
                    <span className="ar-caption">
                      <strong className="font-semibold text-[#F3EFE6]">{it.label}:</strong> {it.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[1].id) {
      return (
        <motion.section
          key="rs-02"
          aria-label={chapters[1].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
        >
          {/* Blue Allowed vs Crimson Banned Duel Split */}
          <div className="mx-auto w-full max-w-[1080px] p-4 lg:p-6" style={{ background: SCRIM.center }}>
            <div className="text-center">
              <span className="font-mono-hud ar-eyebrow block">{chapters[1].tag}</span>
              <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.specsHeading}</h2>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-y border-[#F3EFE6]/15 py-4 sm:grid-cols-4">
              {arena.keySpecs.map((sp) => (
                <div key={sp.id} className="text-center">
                  <dt className="font-mono-hud ar-meta-label">{sp.label}</dt>
                  <dd className="ar-figure mt-1 font-semibold text-[#F3EFE6]">{sp.figure}</dd>
                  <dd className="ar-caption mt-1">{sp.note}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="border-t-2 pt-3" style={{ borderColor: accentHex }}>
                <span className="font-mono-hud text-[12px] font-semibold uppercase tracking-[0.18em]" style={{ color: accentHex }}>
                  {arena.permittedHeading}
                </span>
                <ul className="mt-2.5 space-y-2">
                  {arena.permitted.map((item) => (
                    <li key={item} className="ar-list-item flex items-start gap-2.5">
                      <Check className="mt-1 h-4 w-4 shrink-0" style={{ color: accentHex }} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t-2 pt-3" style={{ borderColor: secondaryHex }}>
                <span className="font-mono-hud text-[12px] font-semibold uppercase tracking-[0.18em]" style={{ color: secondaryHex }}>
                  {arena.prohibitedHeading}
                </span>
                <ul className="mt-2.5 space-y-2">
                  {arena.prohibited.map((item) => (
                    <li key={item} className="ar-list-item flex items-start gap-2.5">
                      <X className="mt-1 h-4 w-4 shrink-0" style={{ color: secondaryHex }} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[2].id) {
      return (
        <motion.section
          key="rs-03"
          aria-label={chapters[2].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 md:justify-center md:overflow-hidden lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.right }}
        >
          {/* Right-Anchored Referee Briefs — Leaves Left 48% Wide Open Over Stadium Pitch */}
          <div className="w-full lg:ml-auto lg:max-w-[580px]">
            <span className="font-mono-hud ar-eyebrow block">{chapters[2].tag}</span>
            <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.rulesHeading}</h2>
            <ol className="mt-4 divide-y divide-[#F3EFE6]/15 border-y border-[#F3EFE6]/15">
              {arena.ruleBlocks.map((blk, idx) => (
                <li key={blk.number} className="py-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span
                      className="font-mono-hud text-[11.5px] font-semibold uppercase tracking-[0.16em]"
                      style={{ color: idx === 1 ? secondaryHex : accentHex }}
                    >
                      RULE {blk.number} · {blk.tag}
                    </span>
                  </div>
                  <h3 className="ar-shadow mt-1 text-[17px] font-semibold text-[#F3EFE6]">{blk.title}</h3>
                  <p className="ar-caption mt-1 text-[#F3EFE6]/90">{blk.summary}</p>
                  <ul className="mt-1.5 space-y-1">
                    {blk.points.map((pt) => (
                      <li key={pt} className="ar-caption flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentHex }} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </motion.section>
      )
    }

    if (activeBeat === chapters[3].id) {
      return (
        <motion.section
          key="rs-04"
          aria-label={chapters[3].name}
          initial={{ opacity: 0, y: enterY }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
          transition={stageTransition}
          className="ar-safe-stage pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start px-5 sm:px-10 lg:pl-14 lg:pr-24"
          style={{ background: SCRIM.cornerTL }}
        >
          {/* Top-Left Broadcast Scoreboard Callout — Leaves Lower-Right Ball Charge Unobstructed */}
          <div className="max-w-[500px] border-l-2 pl-5" style={{ borderColor: secondaryHex }}>
            <span className="font-mono-hud ar-eyebrow block">{chapters[3].tag}</span>
            <p className="ar-figure mt-1.5 font-bold text-[#F3EFE6]">{arena.cinemaBeat.heroFigure}</p>
            <h2 className="font-wordmark ar-chapter-title mt-1.5 font-bold uppercase">{arena.cinemaBeat.headline}</h2>
            <p className="ar-body mt-2">{arena.cinemaBeat.subline}</p>
          </div>
        </motion.section>
      )
    }

    // Chapter 05: Matchday Ticket Split
    return (
      <motion.section
        key="rs-05"
        aria-label={chapters[4].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageTransition}
        className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start overflow-y-auto px-5 sm:px-10 lg:justify-center lg:overflow-hidden lg:px-16"
        style={{ background: SCRIM.center }}
      >
        <div className="mx-auto grid w-full max-w-[1140px] grid-cols-1 items-center gap-8 border-y border-[#F3EFE6]/15 py-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="font-mono-hud ar-eyebrow block">{chapters[4].tag} · {arena.eventDateLabel}</span>
            <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.timelineHeading}</h2>
            <p className="font-mono-hud ar-meta-label mt-1.5">{arena.eventTime} · {liveVenue}</p>
            <ol className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {arena.timeline.map((row, idx) => (
                <li
                  key={row.phase}
                  className="border-l-2 pl-3"
                  style={{ borderColor: idx % 2 === 0 ? accentHex : secondaryHex }}
                >
                  <span className="font-mono-hud ar-eyebrow block text-[11px]">{row.window}</span>
                  <span className="ar-shadow block text-[15.5px] font-semibold text-[#F3EFE6]">{row.phase}</span>
                  <span className="ar-caption block">{row.detail}</span>
                </li>
              ))}
            </ol>
            <OtherArenasRow otherArenas={otherArenas} accentHex={accentHex} onUiTick={onUiTick} />
          </div>

          <div className="border-t border-[#F3EFE6]/15 pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <span className="font-mono-hud ar-eyebrow block">Matchday Pass</span>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <span className="font-mono-hud ar-meta-label block">Prize Pool</span>
                <span className="ar-readout-val mt-0.5 block font-semibold" style={{ color: goldHex }}>{livePrize}</span>
              </div>
              <div>
                <span className="font-mono-hud ar-meta-label block">Entry Fee</span>
                <span className="ar-readout-val mt-0.5 block font-semibold" style={{ color: goldHex }}>{liveFee}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onRegisterClick}
              className="font-mono-hud ar-meta-label mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
              style={{ textShadow: "none", color: "#050505" }}
            >
              <span>Register Your Squad</span>
              <ArrowUpRight className="h-4 w-4 text-[#050505]" />
            </button>
            {validContacts.length > 0 && (
              <div className="mt-4 space-y-1.5 border-t border-[#F3EFE6]/15 pt-3">
                <span className="font-mono-hud ar-meta-label block">Match Officials</span>
                {validContacts.map((c) => (
                  <a
                    key={c.name}
                    href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                    className="flex min-h-[38px] items-center justify-between gap-2 text-[#F3EFE6] hover:underline"
                  >
                    <span className="ar-shadow text-[14.5px] font-semibold">{c.name}</span>
                    <span className="ar-caption inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" style={{ color: accentHex }} />
                      {c.phone}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.section>
    )
  }

  // ============================================================================
  // VARIANT D: ROBO RACE (MECH VELOCITY — F1 EDITION) — Motorsport Timing Tower
  // ============================================================================
  if (activeBeat === chapters[0].id) {
    return (
      <motion.section
        key="rr-01"
        aria-label={chapters[0].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageTransition}
        className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
        style={{ background: SCRIM.topBottom }}
      >
        {/* Top Row: F1 5-Red Starting Lights + Title Left | Compact F1 Timing Tower Right */}
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className="ar-f1-light" />
                ))}
              </span>
              <span className="font-mono-hud ar-eyebrow">{arena.code}</span>
            </div>
            <h1 className="font-wordmark ar-hero-title mt-2 font-bold uppercase">{arena.title}</h1>
            <p className="font-mono-hud ar-meta-label mt-2 text-[#E8B35A]">
              {arena.subtitle} · {arena.motto}
            </p>
            <p className="ar-body mt-2.5">{arena.heroLine}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onRegisterClick}
                className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 bg-[#F3EFE6] px-6 font-semibold text-[#050505] transition hover:bg-white"
                style={{ textShadow: "none", color: "#050505" }}
              >
                <span>Enter Starting Grid</span>
                <ArrowUpRight className="h-4 w-4 text-[#050505]" />
              </button>
              <button
                type="button"
                onClick={() => onJumpToChapter(chapters[1].id)}
                className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 border border-[#F3EFE6]/40 px-5 text-[#F3EFE6]"
              >
                <span>Scrutineering</span>
                <ArrowDown className="h-4 w-4" style={{ color: accentHex }} />
              </button>
            </div>
          </div>

          {/* F1 Timing Tower */}
          <dl className="w-full max-w-[260px] divide-y divide-[#F3EFE6]/15 border-l-2 bg-[#050505]/70 px-4 py-2" style={{ borderColor: accentHex }}>
            <div className="pb-2">
              <span className="font-mono-hud text-[11px] font-semibold uppercase tracking-[0.18em] text-[#EF4444]">
                RACE TIMING TOWER
              </span>
            </div>
            {heroMetrics.map((m) => (
              <div key={m.id} className="flex items-baseline justify-between gap-3 py-2">
                <dt className="font-mono-hud ar-meta-label">{m.label}</dt>
                <dd className="font-mono-hud text-[15px] font-semibold text-[#F3EFE6]">{m.displayVal}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3 pt-2">
              <dt className="font-mono-hud ar-meta-label">Class</dt>
              <dd className="font-mono-hud text-[15px] font-semibold text-[#E8B35A]">3 KG · 12V</dd>
            </div>
          </dl>
        </div>

        {/* Bottom Row: 3 Circuit Sectors Left | F1 Circuit SVG Right */}
        <div className="mx-auto mt-6 flex w-full max-w-[1240px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <ul className="grid max-w-2xl grid-cols-1 gap-3 border-t border-[#F3EFE6]/15 pt-3 sm:grid-cols-3">
            {arena.schematicItems.map((it) => (
              <li key={it.code} className="border-l-2 pl-3" style={{ borderColor: accentHex }}>
                <span className="font-mono-hud ar-eyebrow block">{it.code} · {it.label}</span>
                <span className="ar-caption mt-0.5 block">{it.detail}</span>
              </li>
            ))}
          </ul>
          <ArenaSchematicSvg variant={variant} accentHex={accentHex} secondaryHex={secondaryHex} goldHex={goldHex} />
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[1].id) {
    return (
      <motion.section
        key="rr-02"
        aria-label={chapters[1].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageTransition}
        className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
        style={{ background: SCRIM.topBottom }}
      >
        {/* Top Scrutineering Spec Strip — Leaves Center Exposed F1 Suspension Wide Open */}
        <div className="mx-auto w-full max-w-[1200px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono-hud ar-eyebrow block">{chapters[1].tag}</span>
              <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.specsHeading}</h2>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 border-y border-[#F3EFE6]/15 py-3.5 sm:grid-cols-4">
            {arena.keySpecs.map((sp) => (
              <div key={sp.id} className="border-l-2 pl-3" style={{ borderColor: accentHex }}>
                <dt className="font-mono-hud ar-meta-label">{sp.label}</dt>
                <dd className="ar-readout-val mt-0.5 font-semibold text-[#F3EFE6]">{sp.figure}</dd>
                <dd className="ar-caption mt-0.5 text-[12px]">{sp.note}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Bottom Docked Scrutineering Pass vs Instant DQ */}
        <div className="mx-auto mt-6 grid w-full max-w-[1200px] grid-cols-1 gap-5 border-t border-[#F3EFE6]/15 pt-4 sm:grid-cols-2 sm:gap-10">
          <div>
            <span className="font-mono-hud ar-meta-label block text-[#F3EFE6]">{arena.permittedHeading}</span>
            <ul className="mt-2 space-y-1.5">
              {arena.permitted.map((item) => (
                <li key={item} className="ar-list-item flex items-start gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <span className="font-mono-hud ar-meta-label block text-[#F3EFE6]">{arena.prohibitedHeading}</span>
            <ul className="mt-2 space-y-1.5">
              {arena.prohibited.map((item) => (
                <li key={item} className="ar-list-item flex items-start gap-2.5">
                  <X className="mt-1 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[2].id) {
    return (
      <motion.section
        key="rr-03"
        aria-label={chapters[2].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageTransition}
        className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-end overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
        style={{ background: SCRIM.bottom }}
      >
        {/* Bottom-Pinned F1 3-Sector Timing Board — Upper 55% Crimson Laser Carve Completely Clear */}
        <div className="mx-auto w-full max-w-[1220px]">
          <span className="font-mono-hud ar-eyebrow block">{chapters[2].tag}</span>
          <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.rulesHeading}</h2>
          <ol className="mt-4 grid grid-cols-1 gap-5 border-t border-[#F3EFE6]/20 pt-4 lg:grid-cols-3 lg:gap-8">
            {arena.ruleBlocks.map((blk, idx) => (
              <li
                key={blk.number}
                className="border-t-2 pt-3"
                style={{ borderColor: idx === 0 ? accentHex : idx === 1 ? secondaryHex : goldHex }}
              >
                <span className="font-mono-hud ar-eyebrow block">SECTOR 0{idx + 1} · {blk.tag}</span>
                <h3 className="ar-shadow mt-1 text-[17.5px] font-semibold text-[#F3EFE6]">{blk.title}</h3>
                <p className="ar-caption mt-1 text-[#F3EFE6]/90">{blk.summary}</p>
                <ul className="mt-2 space-y-1">
                  {blk.points.map((pt) => (
                    <li key={pt} className="ar-caption flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: accentHex }} />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </motion.section>
    )
  }

  if (activeBeat === chapters[3].id) {
    return (
      <motion.section
        key="rr-04"
        aria-label={chapters[3].name}
        initial={{ opacity: 0, y: enterY }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
        transition={stageTransition}
        className="ar-safe-stage pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-start px-5 sm:px-10 lg:items-end lg:pl-14 lg:pr-24"
        style={{ background: SCRIM.cornerTR }}
      >
        {/* Upper-Right Fastest-Lap Telemetry Callout — Keeps Tarmac Sparks Below 100% Open */}
        <div className="max-w-[480px] border-r-2 pr-5 lg:text-right" style={{ borderColor: accentHex }}>
          <span className="font-mono-hud ar-eyebrow block">{chapters[3].tag}</span>
          <p className="ar-figure mt-1.5 font-bold text-[#F3EFE6]">{arena.cinemaBeat.heroFigure}</p>
          <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.cinemaBeat.headline}</h2>
          <p className="ar-body mt-2 lg:ml-auto">{arena.cinemaBeat.subline}</p>
        </div>
      </motion.section>
    )
  }

  // Chapter 05: F1 Pit-Lane Race Control Bar
  return (
    <motion.section
      key="rr-05"
      aria-label={chapters[4].name}
      initial={{ opacity: 0, y: enterY }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: exitY, transition: stageExitTransition }}
      transition={stageTransition}
      className="ar-safe-stage ar-stage-scroll pointer-events-auto absolute inset-0 flex h-full w-full flex-col justify-between overflow-y-auto px-5 sm:px-10 lg:overflow-hidden lg:pl-14 lg:pr-24"
      style={{ background: SCRIM.topBottom }}
    >
      {/* Top Weekend Schedule Strip — Leaves Center Obsidian F1 Silhouette Wide Open */}
      <div className="mx-auto w-full max-w-[1220px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-hud ar-eyebrow block">{chapters[4].tag} · {arena.eventDateLabel}</span>
            <h2 className="font-wordmark ar-chapter-title mt-1 font-bold uppercase">{arena.timelineHeading}</h2>
          </div>
          <span className="font-mono-hud ar-meta-label">{arena.eventTime} · {liveVenue}</span>
        </div>
        <ol className="mt-4 grid grid-cols-2 gap-4 border-y border-[#F3EFE6]/15 py-3.5 sm:grid-cols-4">
          {arena.timeline.map((row, idx) => (
            <li key={row.phase} className="border-l-2 pl-3" style={{ borderColor: idx === 3 ? goldHex : accentHex }}>
              <span className="font-mono-hud ar-eyebrow block text-[11px]">{row.window}</span>
              <span className="ar-shadow block text-[15px] font-semibold text-[#F3EFE6]">{row.phase}</span>
              <span className="ar-caption block text-[12px]">{row.detail}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Bottom Pit-Lane Entry CTA + Race Stewards / Contacts */}
      <div className="mx-auto mt-6 w-full max-w-[1220px]">
        <div className="flex flex-col items-start justify-between gap-4 border-t border-[#F3EFE6]/15 pt-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {validContacts.map((c) => (
              <a
                key={c.name}
                href={`tel:+91${c.phone.replace(/[^0-9]/g, "")}`}
                className="inline-flex min-h-[40px] items-center gap-2 text-[#F3EFE6] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" style={{ color: accentHex }} />
                <span className="ar-shadow text-[14.5px] font-semibold">{c.name}</span>
                <span className="ar-caption">{c.phone}</span>
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={onRegisterClick}
            className="font-mono-hud ar-meta-label inline-flex min-h-[46px] items-center gap-2 bg-[#F3EFE6] px-7 font-semibold text-[#050505] transition hover:bg-white"
            style={{ textShadow: "none", color: "#050505" }}
          >
            <span>Register For Mech Velocity</span>
            <ArrowUpRight className="h-4 w-4 text-[#050505]" />
          </button>
        </div>

        <OtherArenasRow otherArenas={otherArenas} accentHex={accentHex} onUiTick={onUiTick} />
      </div>
    </motion.section>
  )
}

export default memo(ArenaChaptersRenderer)

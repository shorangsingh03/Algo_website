import { type ReactNode } from "react"
import { getBeatById, type SafeZone } from "@/config/beats"
import { useFilmReady } from "@/lib/useFilmReady"

interface SceneInterludeProps {
  id?: string
  beatId?: string
  frameStart: number
  frameEnd: number
  runwayHeight?: string
  numeral?: string
  statement?: ReactNode
  mobilePosition?: "center" | "top"
  desktopPosition?: "center" | "top-left"
}

function resolveZoneClasses(zone: SafeZone, isDesktop: boolean): string {
  if (!isDesktop) {
    switch (zone) {
      case "top":
      case "top-left":
        return "items-start justify-center pt-[calc(var(--nav-clear-top)+5svh)] text-center"
      case "bottom":
      case "bottom-left":
        return "items-end justify-center pb-[calc(15svh+env(safe-area-inset-bottom,0px))] text-center"
      default:
        return "items-center justify-center pt-[var(--nav-clear-top)] text-center"
    }
  }
  switch (zone) {
    case "top-left":
      return "md:items-start md:justify-start md:px-16 md:pt-[calc(var(--nav-clear-top)+6svh)] md:pb-12 md:text-left"
    case "top":
      return "md:items-start md:justify-center md:pt-[calc(var(--nav-clear-top)+5svh)] md:pb-12 md:text-center"
    case "bottom":
      return "md:items-end md:justify-center md:pt-[var(--nav-clear-top)] md:pb-[12svh] md:text-center"
    case "bottom-left":
      return "md:items-end md:justify-start md:px-16 md:pt-[var(--nav-clear-top)] md:pb-[12svh] md:text-left"
    case "left":
      return "md:items-center md:justify-start md:px-16 md:pt-[var(--nav-clear-top)] md:pb-12 md:text-left"
    case "right":
      return "md:items-center md:justify-end md:px-16 md:pt-[var(--nav-clear-top)] md:pb-12 md:text-right"
    default:
      return "md:items-center md:justify-center md:pt-[var(--nav-clear-top)] md:pb-12 md:text-center"
  }
}

function InterludeTextLayer({
  beatId,
  frameStart,
  frameEnd,
  numeral,
  statement,
  deskZone,
  mobZone,
}: {
  beatId?: string
  frameStart: number
  frameEnd: number
  numeral?: string
  statement: ReactNode
  deskZone: SafeZone
  mobZone: SafeZone
}) {
  const beat = beatId ? getBeatById(beatId) : undefined
  const uiIn = beat ? beat.uiIn : frameStart + 2
  const uiOut = beat ? beat.uiOut : frameEnd - 2

  const filmReadyRef = useFilmReady<HTMLDivElement>(uiIn, uiOut, 2, {
    groupId: beatId ?? `interlude_${frameStart}_${frameEnd}`,
    zone: deskZone,
    mobileZone: mobZone,
    minScrim: 0.44,
    parallax: true,
  })

  const alignItems =
    deskZone === "top-left" || deskZone === "left" || deskZone === "bottom-left"
      ? "items-center md:max-w-xl md:items-start"
      : deskZone === "right"
        ? "items-center md:max-w-xl md:items-end"
        : "items-center md:max-w-4xl"

  return (
    <div
      ref={filmReadyRef}
      className="relative z-10 w-full max-w-[34ch] md:w-auto md:max-w-4xl will-change-[transform,opacity]"
    >
      <div className="motion-drift">
        <div className={`local-text-scrim flex flex-col px-6 py-5 ${alignItems}`}>
          {numeral && (
            <span className="reveal-body font-mono-hud mb-3 text-[11px] uppercase tracking-[0.26em] text-stellar">
              {numeral}
            </span>
          )}
          <div className="reveal-blur font-cinema cinema-legible text-[clamp(1.35rem,3.4vw,2.4rem)] font-normal leading-[1.24] tracking-[-0.025em] text-starlight">
            {statement}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SceneInterlude({
  id,
  beatId,
  frameStart,
  frameEnd,
  runwayHeight = "120svh",
  numeral,
  statement,
  mobilePosition,
  desktopPosition,
}: SceneInterludeProps) {
  const beat = beatId ? getBeatById(beatId) : undefined
  const deskZone: SafeZone = desktopPosition ?? beat?.safeZone ?? "center"
  const mobZone: SafeZone = mobilePosition ?? beat?.mobileSafeZone ?? "center"

  const mobileClasses = resolveZoneClasses(mobZone, false)
  const desktopClasses = resolveZoneClasses(deskZone, true)

  return (
    <section
      id={id}
      data-frame-start={frameStart}
      data-frame-end={frameEnd}
      style={{ height: runwayHeight }}
      className="pointer-events-none relative w-full"
    >
      <div
        className={`sticky top-0 flex h-[100svh] w-full overflow-hidden px-5 sm:px-6 ${mobileClasses} ${desktopClasses}`}
      >
        {statement && (
          <InterludeTextLayer
            beatId={beatId}
            frameStart={frameStart}
            frameEnd={frameEnd}
            numeral={numeral}
            statement={statement}
            deskZone={deskZone}
            mobZone={mobZone}
          />
        )}
      </div>
    </section>
  )
}

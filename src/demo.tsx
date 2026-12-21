import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { SiteExperienceProvider, useSiteExperience } from "@/lib/factionContext"
import { useDesktopSmoothScroll } from "@/lib/smoothScroll"
import { spaceAudio } from "@/lib/audio"
import FrameBackdrop from "@/components/site/FrameBackdrop"
import CinemaEffects from "@/components/site/CinemaEffects"
import SiteLoader from "@/components/site/SiteLoader"
import SiteHero from "@/components/site/SiteHero"
import SiteNav from "@/components/site/SiteNav"
import SceneInterlude from "@/components/site/SceneInterlude"
import LegacyInterlude from "@/components/site/LegacyInterlude"
import AboutSection from "@/components/site/AboutSection"
import FactionsSection from "@/components/site/FactionsSection"
import EventsSection from "@/components/site/EventsSection"
import ScheduleSection from "@/components/site/ScheduleSection"
import GallerySection from "@/components/site/GallerySection"
import CommitteeSection from "@/components/site/CommitteeSection"
import FaqSection from "@/components/site/FaqSection"
import { ContactSection, SiteFooter } from "@/components/site/ContactSection"
import RegistrationSheet from "@/components/site/RegistrationSheet"
import FreeFlightEgg from "@/components/site/FreeFlightEgg"
import AudioDebugOverlay from "@/components/site/AudioDebugOverlay"
import { CursorStage } from "@/components/ui/motion-cursor"

const BoardingPassModal = lazy(() => import("@/components/site/BoardingPassModal"))

interface DemoProps {
  onNavigate?: (path: string) => void
  onIgnite?: (withAudio: boolean) => void
  onLegacy?: () => void
}

function SiteShell({
  onIgniteProp,
  onLegacyProp,
}: {
  onIgniteProp?: (withAudio: boolean) => void
  onLegacyProp?: () => void
}) {
  const { liteMode, passModalOpen } = useSiteExperience()
  const [ignited, setIgnited] = useState(false)

  useEffect(() => {
    spaceAudio.setLiteMode(liteMode)
  }, [liteMode])

  useDesktopSmoothScroll(ignited && !liteMode)

  const handleIgnite = useCallback(
    (withAudio: boolean) => {
      setIgnited(true)
      onIgniteProp?.(withAudio)
    },
    [onIgniteProp],
  )

  const handleLegacy = useCallback(() => {
    // spaceAudio.onLegacy() is fired directly from FrameBackdrop via src/config/beats.ts
    onLegacyProp?.()
  }, [onLegacyProp])

  return (
    <CursorStage>
      <main id="top" className="relative min-h-screen w-full bg-[#050505] text-starlight">
        <FrameBackdrop ignited={ignited} />
        <CinemaEffects />
        <SiteNav />

        <div id="site-content-layer" className="relative z-10">
          {/* I. Prologue (2.8s) + Hero (3s -> scroll hint) (Frames 0 -> 72) */}
          <SiteHero ignited={ignited} />

          {/* II. Mission Briefing (4s) (Frames 72 -> 112) */}
          <AboutSection />

          {/* II. NASA 4K Plunge (4.5s, no text + bass swell, 112..130) + "Where gravity bends light" (2s, 130..142) */}
          <SceneInterlude
            id="horizon-dive"
            beatId="horizon_line"
            frameStart={112}
            frameEnd={142}
            runwayHeight="225svh"
            numeral="II"
            statement={
              <>
                Where gravity bends <strong className="font-bold text-white">light</strong>,
                <br />
                engineering bends the <strong className="font-bold text-white">future</strong>.
              </>
            }
          />

          {/* III. Legacy (5s: 1.2s ship / 3.2s card / 0.6s out) -> Hyperjump (3s + ice-blue flash) (Frames 142 -> 198) */}
          <LegacyInterlude
            id="legacy-bridge"
            frameStart={142}
            frameEnd={198}
            runwayHeight="310svh"
            onLegacy={handleLegacy}
          />

          {/* III. Factions (4.5s; UI fades before 0.25s peak transition flash) (Frames 198 -> 218) */}
          <FactionsSection />

          {/* IV. Observation Window (3.5s hold; top-left text readable 2.2s+) (Frames 218 -> 252) */}
          <SceneInterlude
            id="window-view"
            beatId="window"
            frameStart={218}
            frameEnd={252}
            runwayHeight="185svh"
            numeral="IV"
            mobilePosition="top"
            desktopPosition="top-left"
            statement={
              <>
                Eight arenas wait beyond the <strong className="font-bold text-white">glass</strong>.
              </>
            }
          />

          {/* IV. Poster Arc (interactive, uncapped) (Frames 252 -> 294) */}
          <EventsSection />

          {/* V. Core Impact (4s: 0.2s orange-white flash / 1.6s shockwave + 6f shake + 2s embers / aftermath) (Frames 294 -> 324) */}
          <SceneInterlude
            id="core-impact"
            beatId="impact"
            frameStart={294}
            frameEnd={324}
            runwayHeight="200svh"
            numeral="V"
            statement={
              <>
                One launch window. <strong className="font-bold text-white">Zero</strong> margin for error.
              </>
            }
          />

          {/* V. Launch Manifest (3.5s) (Frames 324 -> 352) */}
          <ScheduleSection />

          {/* V. Arena Archive Gallery (4s dedicated sticky runway, brighter tiles) (Frames 352 -> 374) */}
          <GallerySection />

          {/* VI. Closing Credits (5s) (Frames 374 -> 398) */}
          <CommitteeSection />

          {/* VI. FAQ & Final CTA (uncapped) (Frames 398 -> 423) */}
          <FaqSection />
          <ContactSection />
          <SiteFooter />
        </div>

        <SiteLoader onIgnite={handleIgnite} />
        <RegistrationSheet />
        {passModalOpen && (
          <Suspense fallback={null}>
            <BoardingPassModal />
          </Suspense>
        )}
        <FreeFlightEgg />
        <AudioDebugOverlay />
      </main>
    </CursorStage>
  )
}

export default function Demo({ onNavigate, onIgnite, onLegacy }: DemoProps) {
  void onNavigate
  return (
    <SiteExperienceProvider>
      <SiteShell onIgniteProp={onIgnite} onLegacyProp={onLegacy} />
    </SiteExperienceProvider>
  )
}

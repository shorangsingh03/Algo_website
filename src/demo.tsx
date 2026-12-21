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
    onLegacyProp?.()
  }, [onLegacyProp])

  return (
    <CursorStage>
      <main id="top" className="relative min-h-screen w-full bg-[#050505] text-starlight">
        <FrameBackdrop ignited={ignited} />
        <CinemaEffects ignited={ignited} />
        <SiteNav />

        <div id="site-content-layer" className="relative z-10">
          <SiteHero ignited={ignited} />
          <AboutSection />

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

          <LegacyInterlude
            id="legacy-bridge"
            frameStart={142}
            frameEnd={198}
            runwayHeight="310svh"
            onLegacy={handleLegacy}
          />

          <FactionsSection />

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

          <EventsSection />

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

          <ScheduleSection />
          <GallerySection />
          <CommitteeSection />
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

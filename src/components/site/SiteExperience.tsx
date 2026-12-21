import { lazy, Suspense, useEffect } from "react"
import { useSiteExperience } from "@/lib/factionContext"
import { useDesktopSmoothScroll } from "@/lib/smoothScroll"
import CinemaEffects from "@/components/site/CinemaEffects"
import SiteNav from "@/components/site/SiteNav"
import SiteHero from "@/components/site/SiteHero"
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

export default function SiteExperience({
  ignited,
  onLegacy,
}: {
  ignited: boolean
  onLegacy: () => void
}) {
  const { liteMode, passModalOpen } = useSiteExperience()

  useDesktopSmoothScroll(ignited && !liteMode)

  // Notify FrameBackdrop immediately after sections mount so [data-frame-start/end] anchors measure cleanly
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"))
    })
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <CursorStage>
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
          onLegacy={onLegacy}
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

      <RegistrationSheet />
      {passModalOpen && (
        <Suspense fallback={null}>
          <BoardingPassModal />
        </Suspense>
      )}
      <FreeFlightEgg />
      <AudioDebugOverlay />
    </CursorStage>
  )
}

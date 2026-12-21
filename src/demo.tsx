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
    spaceAudio.onLegacy()
    onLegacyProp?.()
  }, [onLegacyProp])

  return (
    <CursorStage>
      <main id="top" className="relative min-h-screen w-full bg-[#050505] text-starlight">
        <FrameBackdrop ignited={ignited} />
        <CinemaEffects />
        <SiteNav />

        <div id="site-content-layer" className="relative z-10">
          {/* I. Hero + Prologue (Frames 0 -> 72) */}
          <SiteHero ignited={ignited} />

          {/* II. Mission Briefing (Frames 72 -> 112) */}
          <AboutSection />

          {/* Threshold Interlude — NASA 4K Black Hole Plunge (Frames 112 -> 142) */}
          <SceneInterlude
            id="horizon-dive"
            frameStart={112}
            frameEnd={142}
            runwayHeight="175svh"
            numeral="II"
            statement={
              <>
                Where gravity bends <strong className="font-bold text-white">light</strong>,
                <br />
                engineering bends the <strong className="font-bold text-white">future</strong>.
              </>
            }
          />

          {/* III. Dedicated Legacy Title Card over Capital Ship -> Hyperjump (Frames 142 -> 198) */}
          <LegacyInterlude
            id="legacy-bridge"
            frameStart={142}
            frameEnd={198}
            runwayHeight="300svh"
            onLegacy={handleLegacy}
          />

          {/* Factions (Frames 198 -> 218) */}
          <FactionsSection />

          {/* IV. Window Interlude — Top-left clear dark sky on desktop, top-third on portrait phones */}
          <SceneInterlude
            id="window-view"
            frameStart={218}
            frameEnd={252}
            runwayHeight="165svh"
            numeral="IV"
            mobilePosition="top"
            desktopPosition="top-left"
            statement={
              <>
                Eight arenas wait beyond the <strong className="font-bold text-white">glass</strong>.
              </>
            }
          />

          {/* Curved Dark Poster Wall (Desktop) / Scroll-Snap Arc + Bottom Sheet (Mobile) */}
          <EventsSection />

          {/* V. Core Impact Interlude (Frames 294 -> 324) */}
          <SceneInterlude
            id="core-impact"
            frameStart={294}
            frameEnd={324}
            runwayHeight="155svh"
            numeral="V"
            statement={
              <>
                One launch window. <strong className="font-bold text-white">Zero</strong> margin for error.
              </>
            }
          />

          {/* Launch Manifest (Frames 324 -> 352) */}
          <ScheduleSection />

          {/* Own-Viewport Floor Archive Gallery (Frames 352 -> 374) */}
          <GallerySection />

          {/* VI. Auto-Rolling Credits + Partners (Frames 374 -> 398) */}
          <CommitteeSection />

          {/* FAQ (Frames 398 -> 412) */}
          <FaqSection />

          {/* Final CTA + Footer (Frames 412 -> 423) */}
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

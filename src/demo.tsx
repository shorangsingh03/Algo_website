import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { SiteExperienceProvider, useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"
import FrameBackdrop from "@/components/site/FrameBackdrop"
import SiteLoader from "@/components/site/SiteLoader"

const loadSiteExperience = () => import("@/components/site/SiteExperience")
const SiteExperience = lazy(loadSiteExperience)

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
  const { liteMode } = useSiteExperience()
  const [ignited, setIgnited] = useState(false)

  useEffect(() => {
    spaceAudio.setLiteMode(liteMode)
  }, [liteMode])

  const warmExperience = useCallback(() => {
    void loadSiteExperience()
  }, [])

  const handleIgnite = useCallback(
    (withAudio: boolean) => {
      void loadSiteExperience()
      setIgnited(true)
      onIgniteProp?.(withAudio)
    },
    [onIgniteProp],
  )

  const handleLegacy = useCallback(() => {
    onLegacyProp?.()
  }, [onLegacyProp])

  return (
    <main id="top" className="relative min-h-screen w-full bg-[#050505] text-starlight">
      <FrameBackdrop ignited={ignited} />

      {ignited && (
        <Suspense fallback={null}>
          <SiteExperience ignited={ignited} onLegacy={handleLegacy} />
        </Suspense>
      )}

      <SiteLoader onIgnite={handleIgnite} onWarmExperience={warmExperience} />
    </main>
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

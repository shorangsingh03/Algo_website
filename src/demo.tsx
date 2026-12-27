import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from "react"
import { SiteExperienceProvider, useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"
import { getPortalConfig } from "@/config/portals"
import { consumeInAppPortalEntry, getPortalSlugFromPath, isAdminPath } from "@/lib/router"
import FrameBackdrop from "@/components/site/FrameBackdrop"
import SiteLoader from "@/components/site/SiteLoader"

const loadSiteExperience = () => import("@/components/site/SiteExperience")
const SiteExperience = lazy(loadSiteExperience)
const EventPortalPage = lazy(() => import("@/components/portal/EventPortalPage"))
const CodethonPortalPage = lazy(() => import("@/components/portal/codethon/CodethonPortalPage"))
const AdminDashboard = lazy(() => import("@/components/admin/AdminDashboard"))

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
  const [skipLoaderOnReturn, setSkipLoaderOnReturn] = useState(false)
  const [portalAutoEnter, setPortalAutoEnter] = useState(false)
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname : "/",
  )

  useLayoutEffect(() => {
    if (typeof window === "undefined") return
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual"
    }
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const sync = () => {
      const nextPath = window.location.pathname
      if (getPortalSlugFromPath(nextPath)) {
        setPortalAutoEnter(consumeInAppPortalEntry())
      } else {
        setPortalAutoEnter(false)
      }
      setPathname(nextPath)
    }
    window.addEventListener("popstate", sync)
    window.addEventListener("algorhythm:navigate", sync)
    return () => {
      window.removeEventListener("popstate", sync)
      window.removeEventListener("algorhythm:navigate", sync)
    }
  }, [])

  useEffect(() => {
    spaceAudio.setLiteMode(liteMode)
  }, [liteMode])

  const adminRoute = isAdminPath(pathname)
  const portalSlug = adminRoute ? null : getPortalSlugFromPath(pathname)
  const cleanPath = pathname.replace(/\/+$/, "").toLowerCase()
  const isCodethonRoute =
    !adminRoute &&
    (portalSlug === "codethon" ||
      portalSlug === "code-a-thon" ||
      portalSlug === "codeathon" ||
      cleanPath === "/events/codethon" ||
      cleanPath === "/events/code-a-thon" ||
      cleanPath === "/events/codeathon")
  const activePortal = adminRoute || isCodethonRoute ? null : getPortalConfig(portalSlug)

  useLayoutEffect(() => {
    if (adminRoute || activePortal || isCodethonRoute) {
      document.getElementById("boot-loader")?.remove()
      document.documentElement.style.overflow = ""
      if (ignited) {
        setSkipLoaderOnReturn(true)
      }
    }
  }, [adminRoute, activePortal, isCodethonRoute, ignited])

  const handleIgnite = useCallback(
    (withAudio: boolean) => {
      void loadSiteExperience()
      window.scrollTo(0, 0)
      setIgnited(true)
      onIgniteProp?.(withAudio)
    },
    [onIgniteProp],
  )

  const handleLegacy = useCallback(() => {
    onLegacyProp?.()
  }, [onLegacyProp])

  if (adminRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#050505] font-mono-hud text-xs uppercase tracking-[0.22em] text-stellar">
            Loading Host Admin Console...
          </div>
        }
      >
        <AdminDashboard />
      </Suspense>
    )
  }

  if (isCodethonRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#050505] font-mono-hud text-xs uppercase tracking-[0.24em] text-[#38BDF8]">
            Entering CODE-A-THON Bridge...
          </div>
        }
      >
        <CodethonPortalPage autoEnter={portalAutoEnter} />
      </Suspense>
    )
  }

  if (activePortal) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#050505] font-mono-hud text-xs uppercase tracking-[0.24em] text-stellar">
            Entering {activePortal.title} Arena...
          </div>
        }
      >
        <EventPortalPage portal={activePortal} autoEnter={portalAutoEnter} />
      </Suspense>
    )
  }

  return (
    <main id="top" className="relative min-h-screen w-full bg-[#050505] text-starlight">
      <FrameBackdrop ignited={ignited} />

      {ignited && (
        <Suspense fallback={null}>
          <SiteExperience ignited={ignited} onLegacy={handleLegacy} />
        </Suspense>
      )}

      {!skipLoaderOnReturn && <SiteLoader onIgnite={handleIgnite} />}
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
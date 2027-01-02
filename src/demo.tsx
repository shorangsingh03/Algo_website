import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from "react"
import { SiteExperienceProvider, useSiteExperience } from "@/lib/factionContext"
import { spaceAudio } from "@/lib/audio"
import { getPortalConfig } from "@/config/portals"
import { getSharedArenaByPath } from "@/content/events/sharedArenas"
import { consumeInAppPortalEntry, getPortalSlugFromPath, isAdminPath, navigateTo } from "@/lib/router"

const loadFrameBackdrop = () => import("@/components/site/FrameBackdrop")
const loadSiteLoader = () => import("@/components/site/SiteLoader")
const loadSiteExperience = () => import("@/components/site/SiteExperience")

const FrameBackdrop = lazy(loadFrameBackdrop)
const SiteLoader = lazy(loadSiteLoader)
const SiteExperience = lazy(loadSiteExperience)
const EventPortalPage = lazy(() => import("@/components/portal/EventPortalPage"))
const CodethonPortalPage = lazy(() => import("@/components/portal/codethon/CodethonPortalPage"))
const SharedArenaPortalPage = lazy(() => import("@/components/portal/arena/SharedArenaPortalPage"))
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

  const cleanPath = pathname.replace(/\/+$/, "").toLowerCase() || "/"
  const adminRoute = isAdminPath(pathname)
  const portalSlug = adminRoute ? null : getPortalSlugFromPath(pathname)
  const isCodethonRoute =
    !adminRoute &&
    (portalSlug === "codethon" ||
      portalSlug === "code-a-thon" ||
      portalSlug === "codeathon" ||
      cleanPath === "/events/codethon" ||
      cleanPath === "/events/code-a-thon" ||
      cleanPath === "/events/codeathon")
  const activeSharedArena = adminRoute || isCodethonRoute ? null : getSharedArenaByPath(pathname)
  const activePortal = adminRoute || isCodethonRoute || activeSharedArena ? null : getPortalConfig(portalSlug)
  const isHomeRoute = cleanPath === "/" || cleanPath === "/index.html"
  const isNotFoundRoute =
    !isHomeRoute && !adminRoute && !isCodethonRoute && !activeSharedArena && !activePortal

  // Pause main-site audio cleanly whenever navigating to admin, portals, or 404
  useEffect(() => {
    if (adminRoute || activePortal || isCodethonRoute || activeSharedArena || isNotFoundRoute) {
      let mainPlaying = false
      const unsub = spaceAudio.subscribeStatus(({ playing }) => {
        mainPlaying = playing
      })
      unsub()
      if (mainPlaying) spaceAudio.pause()
    }
  }, [adminRoute, activePortal, isCodethonRoute, activeSharedArena, isNotFoundRoute])

  useLayoutEffect(() => {
    if (adminRoute || activePortal || isCodethonRoute || activeSharedArena || isNotFoundRoute) {
      document.getElementById("boot-loader")?.remove()
      document.documentElement.style.overflow = ""
      if (ignited) {
        setSkipLoaderOnReturn(true)
      }
    }
  }, [adminRoute, activePortal, isCodethonRoute, activeSharedArena, isNotFoundRoute, ignited])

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

  if (activeSharedArena) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#050505] font-mono-hud text-xs uppercase tracking-[0.24em] text-stellar">
            Entering {activeSharedArena.title} Arena...
          </div>
        }
      >
        <SharedArenaPortalPage
          key={activeSharedArena.slug}
          arena={activeSharedArena}
          autoEnter={portalAutoEnter}
        />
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
        <EventPortalPage key={activePortal.slug} portal={activePortal} autoEnter={portalAutoEnter} />
      </Suspense>
    )
  }

  if (isNotFoundRoute) {
    return (
      <main className="flex min-h-screen w-full flex-col items-center justify-center bg-[#050505] px-6 text-center text-starlight">
        <span className="font-mono-hud text-xs uppercase tracking-[0.24em] text-stellar">
          SIGNAL LOST · 404
        </span>
        <h1 className="font-wordmark mt-3 text-4xl font-bold uppercase tracking-[0.06em] text-white sm:text-5xl">
          Sector Not Found
        </h1>
        <p className="font-body mt-3 max-w-md text-[16px] leading-relaxed text-starlight/75">
          The coordinates <code className="font-tabular text-stellar">{pathname}</code> do not match an active ALGORHYTHM 2027 arena.
        </p>
        <button
          type="button"
          onClick={() => navigateTo("/")}
          className="font-mono-hud mt-7 inline-flex min-h-[48px] items-center gap-2 bg-[#F3EFE6] px-7 text-xs font-semibold uppercase tracking-[0.18em] text-[#050505] transition hover:bg-white"
        >
          Return to Orbit
        </button>
      </main>
    )
  }

  return (
    <main id="top" className="relative min-h-screen w-full bg-[#050505] text-starlight">
      <Suspense fallback={null}>
        <FrameBackdrop ignited={ignited} />
      </Suspense>

      {ignited && (
        <Suspense fallback={null}>
          <SiteExperience ignited={ignited} onLegacy={handleLegacy} />
        </Suspense>
      )}

      {!skipLoaderOnReturn && (
        <Suspense fallback={null}>
          <SiteLoader onIgnite={handleIgnite} />
        </Suspense>
      )}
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

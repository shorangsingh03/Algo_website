// Zero-dependency SPA router helper for ALGORHYTHM 2027 portals & Host Admin

let inAppPortalEntry = false

export function getPortalSlugFromPath(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "")
  const match = clean.match(/^\/events\/([a-z0-9-]+)$/i)
  return match ? match[1].toLowerCase() : null
}

export function isAdminPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, "").toLowerCase()
  return clean === "/admin"
}

export function consumeInAppPortalEntry(): boolean {
  const val = inAppPortalEntry
  inAppPortalEntry = false
  return val
}

export function navigateTo(path: string) {
  if (typeof window === "undefined") return
  const normalized = path.startsWith("/") ? path : `/${path}`
  if (getPortalSlugFromPath(normalized)) {
    inAppPortalEntry = true
  }
  if (window.location.pathname !== normalized) {
    window.history.pushState({}, "", normalized)
  }
  window.scrollTo({ top: 0, behavior: "auto" })
  window.dispatchEvent(new CustomEvent("algorhythm:navigate", { detail: { path: normalized } }))
}

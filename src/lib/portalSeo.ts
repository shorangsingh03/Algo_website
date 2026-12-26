// Dynamic SEO + Event JSON-LD injector scoped exclusively to Event Portals.
// Restores main-site metadata cleanly on unmount; never modifies static index.html or main SEO files.

import type { PortalConfig } from "@/config/portals"

interface SavedTag {
  el: Element
  existed: boolean
  attrName: string
  prevValue: string | null
}

function upsertMeta(attr: "name" | "property", key: string, content: string, saved: SavedTag[]) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  const existed = Boolean(el)
  const prevValue = el ? el.getAttribute("content") : null
  if (!el) {
    el = document.createElement("meta")
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute("content", content)
  saved.push({ el, existed, attrName: "content", prevValue })
}

function upsertCanonical(href: string, saved: SavedTag[]) {
  let el = document.head.querySelector('link[rel="canonical"]')
  const existed = Boolean(el)
  const prevValue = el ? el.getAttribute("href") : null
  if (!el) {
    el = document.createElement("link")
    el.setAttribute("rel", "canonical")
    document.head.appendChild(el)
  }
  el.setAttribute("href", href)
  saved.push({ el, existed, attrName: "href", prevValue })
}

export function buildPortalJsonLd(portal: PortalConfig): Record<string, unknown> {
  const base = portal.canonicalBase.replace(/\/+$/, "")
  const canonical = `${base}/events/${portal.slug}`
  const imageAbs = portal.posterUrl.startsWith("http")
    ? portal.posterUrl
    : `${base}${portal.posterUrl}`

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    "@id": `${canonical}#event`,
    name: `${portal.title} — ${portal.seo.festivalName}`,
    description: portal.seo.description,
    url: canonical,
    image: [imageAbs],
    startDate: portal.eventStartIso,
    endDate: portal.eventEndIso,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: portal.venueFull,
      address: {
        "@type": "PostalAddress",
        streetAddress: "Vidyalankar College Marg, Wadala East",
        addressLocality: "Mumbai",
        addressRegion: "Maharashtra",
        postalCode: "400037",
        addressCountry: "IN",
      },
    },
    organizer: {
      "@type": "Organization",
      name: portal.seo.organizerName,
      url: portal.seo.festivalUrl,
    },
    superEvent: {
      "@type": "Festival",
      name: portal.seo.festivalName,
      url: portal.seo.festivalUrl,
      startDate: portal.eventDateIso,
    },
    offers: {
      "@type": "Offer",
      price: String(portal.entryFeeNumeric),
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: portal.registerUrl || canonical,
    },
  }
}

export function applyPortalSeo(portal: PortalConfig): () => void {
  if (typeof document === "undefined") return () => {}

  const prevTitle = document.title
  const saved: SavedTag[] = []
  const base = portal.canonicalBase.replace(/\/+$/, "")
  const canonical = `${base}/events/${portal.slug}`
  const imageAbs = portal.posterUrl.startsWith("http")
    ? portal.posterUrl
    : `${base}${portal.posterUrl}`

  document.title = portal.seo.title
  upsertMeta("name", "description", portal.seo.description, saved)
  upsertCanonical(canonical, saved)

  // Open Graph
  upsertMeta("property", "og:type", "website", saved)
  upsertMeta("property", "og:site_name", portal.seo.festivalName, saved)
  upsertMeta("property", "og:title", portal.seo.title, saved)
  upsertMeta("property", "og:description", portal.seo.description, saved)
  upsertMeta("property", "og:url", canonical, saved)
  upsertMeta("property", "og:image", imageAbs, saved)

  // Twitter
  upsertMeta("name", "twitter:card", "summary_large_image", saved)
  upsertMeta("name", "twitter:title", portal.seo.title, saved)
  upsertMeta("name", "twitter:description", portal.seo.description, saved)
  upsertMeta("name", "twitter:image", imageAbs, saved)

  // Event JSON-LD script
  const scriptId = `algorhythm-portal-jsonld-${portal.slug}`
  let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null
  if (!ldScript) {
    ldScript = document.createElement("script")
    ldScript.id = scriptId
    ldScript.type = "application/ld+json"
    document.head.appendChild(ldScript)
  }
  ldScript.textContent = JSON.stringify(buildPortalJsonLd(portal))

  return () => {
    document.title = prevTitle
    for (const item of saved) {
      if (!item.existed) {
        item.el.remove()
      } else if (item.prevValue !== null) {
        item.el.setAttribute(item.attrName, item.prevValue)
      }
    }
    document.getElementById(scriptId)?.remove()
  }
}

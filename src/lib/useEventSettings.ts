import { useEffect, useState } from "react"
import { isSupabaseConfigured, supabase, type PublicEventSetting } from "@/lib/supabase"

let cachedSettings: Record<string, PublicEventSetting> | null = null
let inflight: Promise<Record<string, PublicEventSetting>> | null = null

async function fetchPublicSettings(): Promise<Record<string, PublicEventSetting>> {
  if (!supabase || !isSupabaseConfigured) return {}
  if (cachedSettings) return cachedSettings
  if (!inflight) {
    inflight = Promise.resolve(
      supabase
        .from("public_event_settings")
        .select("*")
        .then(({ data, error }) => {
          if (error || !data) return {}
          const map: Record<string, PublicEventSetting> = {}
          for (const row of data as PublicEventSetting[]) {
            map[row.slug] = row
          }
          cachedSettings = map
          return map
        }),
    ).finally(() => {
      inflight = null
    })
  }
  return inflight
}

export function invalidateEventSettingsCache() {
  cachedSettings = null
}

export function useAllEventSettings(): Record<string, PublicEventSetting> {
  const [settings, setSettings] = useState<Record<string, PublicEventSetting>>(
    () => cachedSettings ?? {},
  )

  useEffect(() => {
    let active = true
    void fetchPublicSettings().then((map) => {
      if (active) setSettings(map)
    })
    return () => {
      active = false
    }
  }, [])

  return settings
}

export function useEventSetting(slug: string | null): PublicEventSetting | null {
  const all = useAllEventSettings()
  if (!slug) return null
  return all[slug.toLowerCase()] ?? null
}

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import type { FactionId } from "@/content/algorhythm"

interface SiteExperienceState {
  faction: FactionId
  setFaction: (f: FactionId) => void
  liteMode: boolean
  setLiteMode: (v: boolean) => void
  torchOn: boolean
  setTorchOn: (v: boolean) => void
  searchlightOn: boolean
  setSearchlightOn: (v: boolean) => void
  lowPower: boolean
  setLowPower: (v: boolean) => void
  passModalOpen: boolean
  passEventId: string
  openPassModal: (eventId?: string) => void
  closePassModal: () => void
  registerSheetOpen: boolean
  openRegisterSheet: () => void
  closeRegisterSheet: () => void
  freeFlightOpen: boolean
  setFreeFlightOpen: (v: boolean) => void
}

const Ctx = createContext<SiteExperienceState | null>(null)
const FACTION_KEY = "algorhythm_faction_v2"
const TORCH_KEY = "algorhythm_torch_v1"

function detectAutoLiteMode(): boolean {
  if (typeof window === "undefined") return false
  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean }
      deviceMemory?: number
    }
    if (nav.connection?.saveData) return true
    if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) return true
    if (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4) {
      return true
    }
  } catch {
    // ignore restricted browser APIs
  }
  return false
}

export function SiteExperienceProvider({ children }: { children: ReactNode }) {
  const [faction, setFactionState] = useState<FactionId>(() => {
    if (typeof window === "undefined") return "neutral"
    try {
      const saved = window.localStorage.getItem(FACTION_KEY)
      if (saved === "rebel" || saved === "empire" || saved === "neutral") return saved
    } catch {
      // ignore storage errors
    }
    return "neutral"
  })

  const [liteMode, setLiteMode] = useState<boolean>(() => detectAutoLiteMode())

  const [torchOn, setTorchOnState] = useState<boolean>(() => {
    if (typeof window === "undefined") return true
    try {
      const saved = window.localStorage.getItem(TORCH_KEY)
      if (saved === "0") return false
      if (saved === "1") return true
    } catch {
      // ignore storage errors
    }
    return true
  })

  const [passModalOpen, setPassModalOpen] = useState(false)
  const [passEventId, setPassEventId] = useState("1")
  const [registerSheetOpen, setRegisterSheetOpen] = useState(false)
  const [freeFlightOpen, setFreeFlightOpen] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute("data-faction", faction)
    try {
      window.localStorage.setItem(FACTION_KEY, faction)
    } catch {
      // ignore private-mode quota errors
    }
  }, [faction])

  useEffect(() => {
    const active = torchOn && !liteMode
    document.documentElement.setAttribute("data-torch", active ? "on" : "off")
    try {
      window.localStorage.setItem(TORCH_KEY, torchOn ? "1" : "0")
    } catch {
      // ignore storage errors
    }
  }, [torchOn, liteMode])

  const setFaction = (next: FactionId) => setFactionState(next)
  const setTorchOn = (next: boolean) => setTorchOnState(next)

  const openPassModal = (eventId?: string) => {
    if (eventId) setPassEventId(eventId)
    setRegisterSheetOpen(false)
    setPassModalOpen(true)
  }

  const closePassModal = () => setPassModalOpen(false)

  const openRegisterSheet = () => {
    setPassModalOpen(false)
    setRegisterSheetOpen(true)
  }

  const closeRegisterSheet = () => setRegisterSheetOpen(false)

  return (
    <Ctx.Provider
      value={{
        faction,
        setFaction,
        liteMode,
        setLiteMode,
        torchOn,
        setTorchOn,
        searchlightOn: torchOn,
        setSearchlightOn: setTorchOn,
        lowPower: liteMode,
        setLowPower: setLiteMode,
        passModalOpen,
        passEventId,
        openPassModal,
        closePassModal,
        registerSheetOpen,
        openRegisterSheet,
        closeRegisterSheet,
        freeFlightOpen,
        setFreeFlightOpen,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useSiteExperience() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useSiteExperience must be used within SiteExperienceProvider")
  return ctx
}

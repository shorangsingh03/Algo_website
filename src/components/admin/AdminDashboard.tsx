import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type FormEvent } from "react"
import type * as XlsxType from "@e965/xlsx"
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  LogOut,
  RefreshCw,
  Save,
  Search,
  Settings,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react"
import {
  isSupabaseConfigured,
  supabase,
  type AdminEventSetting,
  type RegistrationRecord,
} from "@/lib/supabase"
import { invalidateEventSettingsCache } from "@/lib/useEventSettings"
import { navigateTo } from "@/lib/router"

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return iso
  }
}

function buildExportRows(rows: RegistrationRecord[], eventNames: Record<string, string>) {
  return rows.map((r) => {
    const m = Array.isArray(r.members) ? r.members : []
    return {
      "Reg Code": r.registration_code,
      Event: eventNames[r.event_slug] || r.event_slug,
      "Squad Name": r.team_name,
      "Robot Name": r.bot_name || "-",
      College: r.college_name,
      "Team Size": r.team_size,
      "Leader Name": r.leader_name,
      "Leader Phone": r.leader_phone,
      "Leader Email": r.leader_email,
      "Academic Year": r.leader_year || "-",
      "Member 2": m[0] ? `${m[0].name} (${m[0].phone || m[0].email || "-"})` : "-",
      "Member 3": m[1] ? `${m[1].name} (${m[1].phone || m[1].email || "-"})` : "-",
      "Member 4": m[2] ? `${m[2].name} (${m[2].phone || m[2].email || "-"})` : "-",
      "Payment UTR": r.payment_utr || "-",
      "Payment Status": r.payment_status.toUpperCase(),
      "Checked In": r.checked_in ? "YES" : "NO",
      "Registered At": formatDateTime(r.created_at),
    }
  })
}

function autoFitSheet(ws: XlsxType.WorkSheet, rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return
  const keys = Object.keys(rows[0])
  ws["!cols"] = keys.map((k) => {
    const maxLen = Math.max(
      k.length,
      ...rows.map((r) => String(r[k] ?? "").length),
    )
    return { wch: Math.min(40, Math.max(12, maxLen + 3)) }
  })
}

export default function AdminDashboard() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [emailInput, setEmailInput] = useState("")
  const [passwordInput, setPasswordInput] = useState("")
  const [authError, setAuthError] = useState("")
  const [signingIn, setSigningIn] = useState(false)

  const [tab, setTab] = useState<"registrations" | "events">("registrations")
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([])
  const [events, setEvents] = useState<AdminEventSetting[]>([])
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState("")
  const [savingSlug, setSavingSlug] = useState<string | null>(null)
  const [savedSlug, setSavedSlug] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [eventFilter, setEventFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "verified" | "rejected">("all")
  const [selectedSquad, setSelectedSquad] = useState<RegistrationRecord | null>(null)

  useLayoutEffect(() => {
    document.getElementById("boot-loader")?.remove()
    document.documentElement.style.overflow = ""
    document.title = "Host Admin | ALGORHYTHM 2027 · VIT Mumbai"
    return () => {
      document.title = "ALGORHYTHM 2027 | VIT Mumbai Technical Festival"
    }
  }, [])

  // Check Supabase auth session
  useEffect(() => {
    if (!supabase) {
      setAuthChecking(false)
      return
    }
    void supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user?.email ?? null)
      setAuthChecking(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null)
    })
    return () => {
      sub.subscription.unsubscribe()
    }
  }, [])

  const loadAll = useCallback(async () => {
    if (!supabase || !userEmail) return
    setLoadingData(true)
    setDataError("")
    try {
      const evPromise = supabase
        .from("event_settings")
        .select("*")
        .order("code", { ascending: true })

      // Paginate registrations in 1,000-row batches so KPIs & Excel exports never truncate
      const PAGE_SIZE = 1000
      const allRegs: RegistrationRecord[] = []
      let from = 0
      while (true) {
        const regRes = await supabase
          .from("registrations")
          .select("*")
          .order("created_at", { ascending: false })
          .range(from, from + PAGE_SIZE - 1)
        if (regRes.error) {
          throw new Error(
            regRes.error.message ||
              "Access denied. Ensure your email is inserted into public.admin_users.",
          )
        }
        const batch = (regRes.data as RegistrationRecord[]) ?? []
        allRegs.push(...batch)
        if (batch.length < PAGE_SIZE) break
        from += PAGE_SIZE
      }

      const evRes = await evPromise
      if (evRes.error) {
        throw new Error(evRes.error.message)
      }
      setRegistrations(allRegs)
      setEvents((evRes.data as AdminEventSetting[]) ?? [])
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to load dashboard data.")
    } finally {
      setLoadingData(false)
    }
  }, [userEmail])

  useEffect(() => {
    if (userEmail) void loadAll()
  }, [userEmail, loadAll])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setAuthError("")
    setSigningIn(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password: passwordInput,
      })
      if (error) throw error
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid admin credentials.")
    } finally {
      setSigningIn(false)
    }
  }

  const handleLogout = async () => {
    await supabase?.auth.signOut()
    setRegistrations([])
    setEvents([])
  }

  const eventNameMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const ev of events) map[ev.slug] = ev.name
    return map
  }, [events])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return registrations.filter((r) => {
      if (eventFilter !== "all" && r.event_slug !== eventFilter) return false
      if (statusFilter !== "all" && r.payment_status !== statusFilter) return false
      if (!q) return true
      return (
        r.registration_code.toLowerCase().includes(q) ||
        r.team_name.toLowerCase().includes(q) ||
        r.bot_name.toLowerCase().includes(q) ||
        r.leader_name.toLowerCase().includes(q) ||
        r.leader_phone.toLowerCase().includes(q) ||
        r.leader_email.toLowerCase().includes(q) ||
        r.college_name.toLowerCase().includes(q) ||
        r.payment_utr.toLowerCase().includes(q)
      )
    })
  }, [registrations, search, eventFilter, statusFilter])

  const kpis = useMemo(() => {
    let totalParticipants = 0
    let verified = 0
    let pending = 0
    let checkedIn = 0
    for (const r of registrations) {
      totalParticipants += r.team_size || 1
      if (r.payment_status === "verified") verified++
      else if (r.payment_status === "pending") pending++
      if (r.checked_in) checkedIn++
    }
    return {
      squads: registrations.length,
      participants: totalParticipants,
      verified,
      pending,
      checkedIn,
    }
  }, [registrations])

  const updatePaymentStatus = async (
    id: string,
    status: "pending" | "verified" | "rejected",
  ) => {
    if (!supabase) return
    setDataError("")
    const { data, error } = await supabase
      .from("registrations")
      .update({ payment_status: status })
      .eq("id", id)
      .select("id")
    if (error) {
      setDataError(`Failed to update payment status: ${error.message}`)
      return
    }
    if (!data || data.length === 0) {
      setDataError("Payment update was blocked (0 rows updated). Verify your admin_users permission.")
      return
    }
    setRegistrations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, payment_status: status } : r)),
    )
    setSelectedSquad((prev) => (prev && prev.id === id ? { ...prev, payment_status: status } : prev))
  }

  const toggleCheckIn = async (id: string, next: boolean) => {
    if (!supabase) return
    setDataError("")
    const { data, error } = await supabase
      .from("registrations")
      .update({ checked_in: next })
      .eq("id", id)
      .select("id")
    if (error) {
      setDataError(`Failed to update check-in status: ${error.message}`)
      return
    }
    if (!data || data.length === 0) {
      setDataError("Check-in update was blocked (0 rows updated). Verify your admin_users permission.")
      return
    }
    setRegistrations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, checked_in: next } : r)),
    )
    setSelectedSquad((prev) => (prev && prev.id === id ? { ...prev, checked_in: next } : prev))
  }

  const deleteRegistration = async (id: string, code: string) => {
    if (!supabase) return
    if (!window.confirm(`Permanently delete registration ${code}?`)) return
    setDataError("")
    const { data, error } = await supabase
      .from("registrations")
      .delete()
      .eq("id", id)
      .select("id")
    if (error) {
      setDataError(`Failed to delete ${code}: ${error.message}`)
      return
    }
    if (!data || data.length === 0) {
      setDataError(`Delete for ${code} was blocked (0 rows deleted). Verify your admin_users permission.`)
      return
    }
    setRegistrations((prev) => prev.filter((r) => r.id !== id))
    if (selectedSquad?.id === id) setSelectedSquad(null)
  }

  const updateLocalEvent = (slug: string, patch: Partial<AdminEventSetting>) => {
    setEvents((prev) => prev.map((ev) => (ev.slug === slug ? { ...ev, ...patch } : ev)))
  }

  const saveEventSetting = async (ev: AdminEventSetting) => {
    if (!supabase) return
    setSavingSlug(ev.slug)
    setDataError("")
    try {
      const { data, error } = await supabase
        .from("event_settings")
        .update({
          entry_fee: ev.entry_fee.trim(),
          prize_pool: ev.prize_pool.trim(),
          venue: ev.venue.trim(),
          event_date: ev.event_date.trim(),
          event_time: ev.event_time.trim(),
          team_size_max: Number(ev.team_size_max) || 4,
          max_teams: Number(ev.max_teams) || 120,
          registration_open: ev.registration_open,
          whatsapp_invite_url: ev.whatsapp_invite_url.trim(),
          upi_id: ev.upi_id.trim(),
          banner_url: ev.banner_url.trim(),
          rulebook_url: ev.rulebook_url.trim(),
          coordinator_1_name: ev.coordinator_1_name.trim(),
          coordinator_1_phone: ev.coordinator_1_phone.trim(),
          coordinator_2_name: ev.coordinator_2_name.trim(),
          coordinator_2_phone: ev.coordinator_2_phone.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("slug", ev.slug)
        .select("slug")
      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error("Settings update was blocked (0 rows updated). Verify your admin_users permission.")
      }
      invalidateEventSettingsCache()
      setSavedSlug(ev.slug)
      window.setTimeout(() => setSavedSlug(null), 2000)
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Could not save event settings.")
    } finally {
      setSavingSlug(null)
    }
  }

  // Export 1: Filtered view as single-sheet .xlsx (dynamically loads xlsx only on demand)
  const exportFilteredExcel = async () => {
    const XLSX = await import("@e965/xlsx")
    const rows = buildExportRows(filtered, eventNameMap)
    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Notice: "No matching registrations" }])
    autoFitSheet(ws, rows)
    XLSX.utils.book_append_sheet(wb, ws, "Filtered Squads")
    const stamp = new Date().toISOString().slice(0, 10)
    XLSX.writeFile(wb, `ALGORHYTHM-2027-${eventFilter}-${stamp}.xlsx`)
  }

  // Export 2: Master multi-sheet .xlsx (All Squads + 1 tab per official event)
  const exportMasterExcel = async () => {
    const XLSX = await import("@e965/xlsx")
    const wb = XLSX.utils.book_new()
    const allRows = buildExportRows(registrations, eventNameMap)
    const wsAll = XLSX.utils.json_to_sheet(allRows.length > 0 ? allRows : [{ Notice: "No registrations yet" }])
    autoFitSheet(wsAll, allRows)
    XLSX.utils.book_append_sheet(wb, wsAll, "All Squads")

    for (const ev of events) {
      const evRegs = registrations.filter((r) => r.event_slug === ev.slug)
      const evRows = buildExportRows(evRegs, eventNameMap)
      const ws = XLSX.utils.json_to_sheet(evRows.length > 0 ? evRows : [{ Notice: `No squads in ${ev.name} yet` }])
      autoFitSheet(ws, evRows)
      const safeSheetName = ev.name.slice(0, 31).replace(/[\/?*[\]:]/g, "")
      XLSX.utils.book_append_sheet(wb, ws, safeSheetName)
    }

    const stamp = new Date().toISOString().slice(0, 10)
    XLSX.writeFile(wb, `ALGORHYTHM-2027-MASTER-${stamp}.xlsx`)
  }

  return (
    <div className="min-h-screen w-full bg-[#050505] text-starlight">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-starlight/15 bg-[#050505]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigateTo("/")}
              className="font-mono-hud inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-starlight/80 transition hover:text-stellarlight"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-stellar" />
              <span>Site</span>
            </button>
            <span className="h-3.5 w-px bg-starlight/20" />
            <div className="flex items-center gap-2">
              <span className="font-wordmark text-base font-bold text-stellar">Λ</span>
              <span className="font-mono-hud text-[11px] uppercase tracking-[0.2em] text-white">
                Host Admin Console
              </span>
            </div>
          </div>

          {userEmail && (
            <div className="flex items-center gap-4">
              <span className="font-tabular hidden text-[11px] text-starlight/65 sm:inline">
                {userEmail}
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="font-mono-hud inline-flex min-h-[36px] items-center gap-1.5 border border-starlight/25 px-3 text-[11px] uppercase tracking-[0.16em] text-starlight transition hover:border-stellar hover:text-stellarlight"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8">
        {!isSupabaseConfigured ? (
          <div className="mx-auto max-w-xl border border-stellar/40 bg-[#0a0a0c] p-7">
            <div className="flex items-center gap-2 text-stellar">
              <AlertCircle className="h-5 w-5" />
              <span className="font-mono-hud text-xs uppercase tracking-[0.2em]">
                Supabase Setup Required
              </span>
            </div>
            <h1 className="font-cinema mt-2 text-2xl font-semibold text-white">
              Connect your Supabase project
            </h1>
            <p className="font-body mt-2 text-[14px] leading-relaxed text-starlight/80">
              Create a free project at supabase.com, paste <code className="font-tabular text-stellar">supabase/schema.sql</code> into the SQL Editor, and add <code className="font-tabular">VITE_SUPABASE_URL</code> + <code className="font-tabular">VITE_SUPABASE_ANON_KEY</code> to <code className="font-tabular">.env.local</code> (and Cloudflare Pages Environment Variables). See <code className="font-tabular">SETUP_STEP4.md</code>.
            </p>
          </div>
        ) : authChecking ? (
          <div className="py-24 text-center font-mono-hud text-xs uppercase tracking-[0.2em] text-starlight/60">
            Checking host session...
          </div>
        ) : !userEmail ? (
          /* =================== ADMIN LOGIN SCREEN =================== */
          <div className="mx-auto mt-12 max-w-md border border-starlight/20 bg-[#0a0a0c] p-7">
            <div className="flex items-center gap-2 text-stellar">
              <Lock className="h-4 w-4" />
              <span className="font-mono-hud text-[11px] uppercase tracking-[0.22em]">
                VIT Technical Council
              </span>
            </div>
            <h1 className="font-cinema mt-2 text-2xl font-semibold text-white">
              Host Admin Login
            </h1>
            <p className="font-body mt-1.5 text-[13.5px] text-starlight/75">
              Sign in with your authorized Supabase coordinator account to manage squads, WhatsApp gates, and Excel exports.
            </p>

            {authError && (
              <div className="mt-4 flex items-start gap-2 border border-[#E09A9E]/45 bg-[#E09A9E]/10 p-3 text-[13px] text-[#F4CFD2]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="font-mono-hud block text-[10.5px] uppercase tracking-[0.16em] text-starlight/75">
                  Admin Email
                </label>
                <input
                  required
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="coordinator@vit.edu.in"
                  className="mt-1.5 w-full border border-starlight/25 bg-[#050505] px-3.5 py-2.5 text-[14px] text-white focus:border-stellar focus:outline-none"
                />
              </div>

              <div>
                <label className="font-mono-hud block text-[10.5px] uppercase tracking-[0.16em] text-starlight/75">
                  Password
                </label>
                <input
                  required
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full border border-starlight/25 bg-[#050505] px-3.5 py-2.5 text-[14px] text-white focus:border-stellar focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={signingIn}
                className="font-mono-hud inline-flex min-h-[44px] w-full items-center justify-center bg-[#F3EFE6] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#050505] transition hover:bg-stellarlight disabled:opacity-50"
              >
                {signingIn ? "Authenticating..." : "Enter Host Console"}
              </button>
            </form>
          </div>
        ) : (
          /* =================== AUTHENTICATED HOST DASHBOARD =================== */
          <div className="space-y-6">
            {/* Top Tabs & Export Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-starlight/15 pb-4">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setTab("registrations")}
                  className={`font-mono-hud inline-flex items-center gap-2 border-b pb-2 text-[11px] uppercase tracking-[0.18em] transition ${
                    tab === "registrations"
                      ? "border-stellar text-white"
                      : "border-transparent text-starlight/60 hover:text-white"
                  }`}
                >
                  <Users className="h-3.5 w-3.5 text-stellar" />
                  <span>Registrations ({registrations.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("events")}
                  className={`font-mono-hud inline-flex items-center gap-2 border-b pb-2 text-[11px] uppercase tracking-[0.18em] transition ${
                    tab === "events"
                      ? "border-stellar text-white"
                      : "border-transparent text-starlight/60 hover:text-white"
                  }`}
                >
                  <Settings className="h-3.5 w-3.5 text-stellar" />
                  <span>Event Details, Contacts &amp; WhatsApp</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void loadAll()}
                  disabled={loadingData}
                  className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 border border-starlight/25 px-3 text-[11px] uppercase tracking-[0.15em] text-starlight transition hover:border-stellar hover:text-white"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>

                <button
                  type="button"
                  onClick={() => void exportFilteredExcel()}
                  className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 border border-stellar/50 px-3.5 text-[11px] uppercase tracking-[0.15em] text-stellar transition hover:border-stellar hover:text-stellarlight"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Filtered .xlsx</span>
                </button>

                <button
                  type="button"
                  onClick={() => void exportMasterExcel()}
                  className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 bg-[#F3EFE6] px-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#050505] transition hover:bg-stellarlight"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Export Master Workbook .xlsx</span>
                </button>
              </div>
            </div>

            {dataError && (
              <div className="flex items-start gap-2.5 border border-[#E09A9E]/45 bg-[#E09A9E]/10 p-3.5 text-[13px] text-[#F4CFD2]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{dataError}</span>
              </div>
            )}

            {tab === "registrations" ? (
              <>
                {/* KPI Strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    { label: "Total Squads", value: kpis.squads, tone: "text-white" },
                    { label: "Total Participants", value: kpis.participants, tone: "text-white" },
                    { label: "Verified Payments", value: kpis.verified, tone: "text-emerald-300" },
                    { label: "Pending Review", value: kpis.pending, tone: "text-stellar" },
                    { label: "Checked In", value: kpis.checkedIn, tone: "text-sky-300" },
                  ].map((k) => (
                    <div key={k.label} className="border border-starlight/15 bg-[#0a0a0c] p-4">
                      <span className="font-mono-hud block text-[10px] uppercase tracking-[0.18em] text-starlight/60">
                        {k.label}
                      </span>
                      <span className={`font-tabular mt-1 block text-2xl font-semibold ${k.tone}`}>
                        {k.value}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Per-Event Quick Filter Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEventFilter("all")}
                    className={`font-mono-hud border px-3 py-1.5 text-[10.5px] uppercase tracking-[0.15em] transition ${
                      eventFilter === "all"
                        ? "border-stellar bg-stellar/15 text-white"
                        : "border-starlight/20 text-starlight/70 hover:text-white"
                    }`}
                  >
                    All ({registrations.length})
                  </button>
                  {events.map((ev) => {
                    const cnt = registrations.filter((r) => r.event_slug === ev.slug).length
                    return (
                      <button
                        key={ev.slug}
                        type="button"
                        onClick={() => setEventFilter(ev.slug)}
                        className={`font-mono-hud border px-3 py-1.5 text-[10.5px] uppercase tracking-[0.15em] transition ${
                          eventFilter === ev.slug
                            ? "border-stellar bg-stellar/15 text-white"
                            : "border-starlight/20 text-starlight/70 hover:text-white"
                        }`}
                      >
                        {ev.name} ({cnt})
                      </button>
                    )
                  })}
                </div>

                {/* Search & Status Filter */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-starlight/45" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search code, team, bot, leader, phone, college, UTR..."
                      className="w-full border border-starlight/20 bg-[#0a0a0c] py-2 pl-9 pr-3 text-[13.5px] text-white placeholder:text-starlight/40 focus:border-stellar focus:outline-none"
                    />
                  </div>

                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as "all" | "pending" | "verified" | "rejected")
                    }
                    className="border border-starlight/20 bg-[#0a0a0c] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                {/* Registrations Table */}
                <div className="overflow-x-auto border border-starlight/15 bg-[#0a0a0c]">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-starlight/15 font-mono-hud text-[10.5px] uppercase tracking-[0.16em] text-starlight/65">
                        <th className="px-3.5 py-3">Code</th>
                        <th className="px-3.5 py-3">Event</th>
                        <th className="px-3.5 py-3">Squad / Bot</th>
                        <th className="px-3.5 py-3">Leader &amp; College</th>
                        <th className="px-3.5 py-3">UTR</th>
                        <th className="px-3.5 py-3">Payment</th>
                        <th className="px-3.5 py-3">Check-In</th>
                        <th className="px-3.5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-starlight/10">
                      {filtered.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-10 text-center text-starlight/55">
                            No registrations match your filter.
                          </td>
                        </tr>
                      ) : (
                        filtered.map((r) => (
                          <tr key={r.id} className="hover:bg-starlight/5">
                            <td className="px-3.5 py-3">
                              <button
                                type="button"
                                onClick={() => setSelectedSquad(r)}
                                className="font-tabular text-xs font-medium text-stellar hover:underline"
                              >
                                {r.registration_code}
                              </button>
                              <span className="block text-[11px] text-starlight/50">
                                {formatDateTime(r.created_at)}
                              </span>
                            </td>
                            <td className="px-3.5 py-3 font-medium text-white">
                              {eventNameMap[r.event_slug] || r.event_slug}
                              <span className="block text-[11px] text-starlight/60">
                                {r.team_size} member{r.team_size > 1 ? "s" : ""}
                              </span>
                            </td>
                            <td className="px-3.5 py-3">
                              <span className="font-medium text-white">{r.team_name}</span>
                              {r.bot_name && (
                                <span className="block text-[11.5px] text-stellarlight">
                                  Bot: {r.bot_name}
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3">
                              <span className="text-white">{r.leader_name}</span>
                              <span className="font-tabular block text-[11.5px] text-starlight/75">
                                {r.leader_phone} · {r.leader_email}
                              </span>
                              <span className="block text-[11.5px] text-starlight/55">
                                {r.college_name}
                              </span>
                            </td>
                            <td className="font-tabular px-3.5 py-3 text-xs text-starlight/85">
                              {r.payment_utr || "—"}
                            </td>
                            <td className="px-3.5 py-3">
                              <span
                                className={`font-mono-hud inline-block border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
                                  r.payment_status === "verified"
                                    ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                                    : r.payment_status === "rejected"
                                      ? "border-[#E09A9E]/40 bg-[#E09A9E]/10 text-[#E09A9E]"
                                      : "border-stellar/40 bg-stellar/10 text-stellar"
                                }`}
                              >
                                {r.payment_status}
                              </span>
                            </td>
                            <td className="px-3.5 py-3">
                              <button
                                type="button"
                                onClick={() => void toggleCheckIn(r.id, !r.checked_in)}
                                className={`font-mono-hud border px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] transition ${
                                  r.checked_in
                                    ? "border-sky-400/50 bg-sky-500/15 text-sky-300"
                                    : "border-starlight/20 text-starlight/60 hover:border-starlight/50 hover:text-white"
                                }`}
                              >
                                {r.checked_in ? "Checked In" : "Mark In"}
                              </button>
                            </td>
                            <td className="px-3.5 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  title="Verify Payment"
                                  onClick={() => void updatePaymentStatus(r.id, "verified")}
                                  className="border border-emerald-400/35 p-1.5 text-emerald-300 transition hover:bg-emerald-500/15"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Reject Payment"
                                  onClick={() => void updatePaymentStatus(r.id, "rejected")}
                                  className="border border-[#E09A9E]/35 p-1.5 text-[#E09A9E] transition hover:bg-[#E09A9E]/15"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete Entry"
                                  onClick={() => void deleteRegistration(r.id, r.registration_code)}
                                  className="border border-starlight/20 p-1.5 text-starlight/60 transition hover:border-[#E09A9E] hover:text-[#E09A9E]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              /* =================== EVENT SETTINGS / WHATSAPP / CONTACTS EDITOR =================== */
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {events.map((ev) => (
                  <div key={ev.slug} className="border border-starlight/15 bg-[#0a0a0c] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-starlight/15 pb-3.5">
                      <div>
                        <span className="font-tabular text-[11px] text-stellar">{ev.code}</span>
                        <h3 className="font-cinema text-lg font-semibold text-white">{ev.name}</h3>
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="flex cursor-pointer items-center gap-2 font-mono-hud text-[10.5px] uppercase tracking-[0.15em] text-starlight/85">
                          <input
                            type="checkbox"
                            checked={ev.registration_open}
                            onChange={(e) =>
                              updateLocalEvent(ev.slug, { registration_open: e.target.checked })
                            }
                            className="h-4 w-4 accent-[#E8B35A]"
                          />
                          <span>{ev.registration_open ? "Open" : "Closed"}</span>
                        </label>

                        <button
                          type="button"
                          disabled={savingSlug === ev.slug}
                          onClick={() => void saveEventSetting(ev)}
                          className="font-mono-hud inline-flex min-h-[36px] items-center gap-1.5 bg-[#F3EFE6] px-3.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#050505] transition hover:bg-stellarlight disabled:opacity-50"
                        >
                          {savedSlug === ev.slug ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Save className="h-3.5 w-3.5" />
                              <span>{savingSlug === ev.slug ? "Saving..." : "Save"}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Entry Fee
                        </label>
                        <input
                          value={ev.entry_fee}
                          onChange={(e) => updateLocalEvent(ev.slug, { entry_fee: e.target.value })}
                          placeholder="₹2,500"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Prize Pool
                        </label>
                        <input
                          value={ev.prize_pool}
                          onChange={(e) => updateLocalEvent(ev.slug, { prize_pool: e.target.value })}
                          placeholder="₹2,00,000"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Venue
                        </label>
                        <input
                          value={ev.venue}
                          onChange={(e) => updateLocalEvent(ev.slug, { venue: e.target.value })}
                          placeholder="Ground 02"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          UPI ID (for Entry Fee)
                        </label>
                        <input
                          value={ev.upi_id}
                          onChange={(e) => updateLocalEvent(ev.slug, { upi_id: e.target.value })}
                          placeholder="vitcouncil@okaxis"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-stellar">
                          Gated WhatsApp Group Invite URL (Private — Revealed Only After Registration)
                        </label>
                        <input
                          value={ev.whatsapp_invite_url}
                          onChange={(e) =>
                            updateLocalEvent(ev.slug, { whatsapp_invite_url: e.target.value })
                          }
                          placeholder="https://chat.whatsapp.com/..."
                          className="mt-1 w-full border border-stellar/40 bg-[#050505] px-3 py-2 text-[13px] text-white placeholder:text-starlight/35 focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Banner / Poster URL
                        </label>
                        <input
                          value={ev.banner_url}
                          onChange={(e) => updateLocalEvent(ev.slug, { banner_url: e.target.value })}
                          placeholder="/posters/2027/robo-wars.webp"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Rulebook PDF URL
                        </label>
                        <input
                          value={ev.rulebook_url}
                          onChange={(e) => updateLocalEvent(ev.slug, { rulebook_url: e.target.value })}
                          placeholder="/rulebooks/robo-wars.pdf"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Coordinator 1 Name
                        </label>
                        <input
                          value={ev.coordinator_1_name}
                          onChange={(e) =>
                            updateLocalEvent(ev.slug, { coordinator_1_name: e.target.value })
                          }
                          placeholder="Head 1 Name"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Coordinator 1 Phone
                        </label>
                        <input
                          value={ev.coordinator_1_phone}
                          onChange={(e) =>
                            updateLocalEvent(ev.slug, { coordinator_1_phone: e.target.value })
                          }
                          placeholder="+91 98XXXXXXXX"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Coordinator 2 Name
                        </label>
                        <input
                          value={ev.coordinator_2_name}
                          onChange={(e) =>
                            updateLocalEvent(ev.slug, { coordinator_2_name: e.target.value })
                          }
                          placeholder="Head 2 Name"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="font-mono-hud block text-[10px] uppercase tracking-[0.15em] text-starlight/65">
                          Coordinator 2 Phone
                        </label>
                        <input
                          value={ev.coordinator_2_phone}
                          onChange={(e) =>
                            updateLocalEvent(ev.slug, { coordinator_2_phone: e.target.value })
                          }
                          placeholder="+91 98XXXXXXXX"
                          className="mt-1 w-full border border-starlight/20 bg-[#050505] px-3 py-2 text-[13px] text-white focus:border-stellar focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Squad Detail Modal */}
      {selectedSquad && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedSquad(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/80 p-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto border border-starlight/25 bg-[#050505] p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-starlight/15 pb-3">
              <div>
                <span className="font-tabular text-xs text-stellar">
                  {selectedSquad.registration_code} ·{" "}
                  {eventNameMap[selectedSquad.event_slug] || selectedSquad.event_slug}
                </span>
                <h3 className="font-cinema mt-1 text-xl font-semibold text-white">
                  {selectedSquad.team_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSquad(null)}
                className="text-starlight/65 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-[13.5px]">
              <div className="flex justify-between gap-4">
                <dt className="text-starlight/60">Robot Name</dt>
                <dd className="text-white">{selectedSquad.bot_name || "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-starlight/60">College</dt>
                <dd className="text-right text-white">{selectedSquad.college_name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-starlight/60">Leader</dt>
                <dd className="text-right text-white">
                  {selectedSquad.leader_name} ({selectedSquad.leader_year || "—"})
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-starlight/60">Phone / Email</dt>
                <dd className="font-tabular text-right text-xs text-starlight/90">
                  {selectedSquad.leader_phone} · {selectedSquad.leader_email}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-starlight/60">Payment UTR</dt>
                <dd className="font-tabular text-stellar">{selectedSquad.payment_utr || "—"}</dd>
              </div>
            </dl>

            {Array.isArray(selectedSquad.members) && selectedSquad.members.length > 0 && (
              <div className="mt-5 border-t border-starlight/15 pt-4">
                <span className="font-mono-hud block text-[10.5px] uppercase tracking-[0.18em] text-starlight/65">
                  Squad Members
                </span>
                <ul className="mt-2 space-y-2 text-[13px]">
                  {selectedSquad.members.map((m, idx) => (
                    <li
                      key={idx}
                      className="flex items-baseline justify-between gap-3 border-b border-starlight/10 pb-1.5"
                    >
                      <span className="text-white">{m.name}</span>
                      <span className="font-tabular text-xs text-starlight/75">
                        {m.phone || m.email || "—"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

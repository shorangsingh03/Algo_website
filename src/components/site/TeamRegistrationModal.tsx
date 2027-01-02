import { useEffect, useState, type FormEvent } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react"
import { OFFICIAL_EVENTS } from "@/content/events2027"
import {
  isSupabaseConfigured,
  lookupSquadRegistration,
  submitSquadRegistration,
  type RegistrationReceipt,
  type SquadMember,
} from "@/lib/supabase"
import { useAllEventSettings } from "@/lib/useEventSettings"

interface TeamRegistrationModalProps {
  open: boolean
  initialEventSlug?: string
  lockEvent?: boolean
  onClose: () => void
  onOpenBoardingPass?: (eventId?: string) => void
}

const YEAR_OPTIONS = ["FE / 1st Year", "SE / 2nd Year", "TE / 3rd Year", "BE / 4th Year", "Diploma / PG"]

function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "")
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1)
  return digits
}

export default function TeamRegistrationModal({
  open,
  initialEventSlug,
  lockEvent = false,
  onClose,
  onOpenBoardingPass,
}: TeamRegistrationModalProps) {
  const liveSettings = useAllEventSettings()
  const [mode, setMode] = useState<"register" | "lookup">("register")
  const [eventSlug, setEventSlug] = useState(initialEventSlug || "robo-wars")

  // Registration fields
  const [teamName, setTeamName] = useState("")
  const [botName, setBotName] = useState("")
  const [collegeName, setCollegeName] = useState("")
  const [leaderName, setLeaderName] = useState("")
  const [leaderEmail, setLeaderEmail] = useState("")
  const [leaderPhone, setLeaderPhone] = useState("")
  const [leaderYear, setLeaderYear] = useState(YEAR_OPTIONS[1])
  const [members, setMembers] = useState<SquadMember[]>([])
  const [paymentUtr, setPaymentUtr] = useState("")
  const [agreed, setAgreed] = useState(false)

  // Lookup fields
  const [lookupCode, setLookupCode] = useState("")
  const [lookupPhone, setLookupPhone] = useState("")

  // UI state
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const [receipt, setReceipt] = useState<RegistrationReceipt | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) {
      if (initialEventSlug) setEventSlug(initialEventSlug)
      setMode("register")
      setReceipt(null)
      setErrorMsg("")
      setCopied(false)
    }
  }, [open, initialEventSlug])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [open, onClose])

  const selectedOfficial =
    OFFICIAL_EVENTS.find((ev) => ev.slug === eventSlug) ?? OFFICIAL_EVENTS[0]
  const liveEvent = liveSettings[eventSlug]
  const minMembers = liveEvent?.team_size_min ?? (eventSlug === "codethon" ? 2 : 1)
  const maxMembers = Math.max(minMembers, liveEvent?.team_size_max ?? 4)
  const needsBotName = liveEvent?.needs_bot_name ?? eventSlug !== "codethon"
  const entryFee = liveEvent?.entry_fee || selectedOfficial.fee
  const upiId = liveEvent?.upi_id || ""
  const registrationOpen = liveEvent ? liveEvent.registration_open : true

  // Sync additional member slots when switching between events with different min/max team caps
  useEffect(() => {
    const minExtra = Math.max(0, minMembers - 1)
    const maxExtra = Math.max(minExtra, maxMembers - 1)
    setMembers((prev) => {
      if (prev.length > maxExtra) return prev.slice(0, maxExtra)
      if (prev.length < minExtra) {
        return [
          ...prev,
          ...Array.from({ length: minExtra - prev.length }, () => ({ name: "", email: "", phone: "" })),
        ]
      }
      return prev
    })
  }, [minMembers, maxMembers])

  const addMember = () => {
    if (members.length + 1 >= maxMembers) return
    setMembers((prev) => [...prev, { name: "", email: "", phone: "" }])
  }

  const updateMember = (idx: number, key: keyof SquadMember, val: string) => {
    setMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, [key]: val } : m)))
  }

  const removeMember = (idx: number) => {
    if (members.length <= Math.max(0, minMembers - 1)) return
    setMembers((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg("")

    if (!registrationOpen) {
      setErrorMsg("Registrations for this event are currently closed.")
      return
    }
    if (!agreed) {
      setErrorMsg("Please confirm that your squad accepts the official event rules and safety guidelines.")
      return
    }

    const cleanLeaderPhone = normalizeIndianPhone(leaderPhone)
    if (cleanLeaderPhone.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit WhatsApp mobile number for the squad leader.")
      return
    }

    const cleanedMembers = members
      .map((m) => ({
        name: m.name.trim(),
        email: m.email.trim(),
        phone: normalizeIndianPhone(m.phone),
      }))
      .filter((m) => m.name.length > 0)

    for (let i = 0; i < cleanedMembers.length; i++) {
      const p = cleanedMembers[i].phone
      if (p.length > 0 && p.length !== 10) {
        setErrorMsg(`Member 0${i + 2}'s phone number must be 10 digits (or leave it blank).`)
        return
      }
    }

    const totalSquadSize = 1 + cleanedMembers.length
    if (totalSquadSize < minMembers) {
      setErrorMsg(
        `${selectedOfficial.name} requires at least ${minMembers} squad members (leader + ${minMembers - 1} additional member${minMembers - 1 > 1 ? "s" : ""}).`,
      )
      return
    }

    setSubmitting(true)
    try {
      const res = await submitSquadRegistration({
        event_slug: eventSlug,
        team_name: teamName.trim(),
        bot_name: needsBotName ? botName.trim() : "",
        college_name: collegeName.trim(),
        leader_name: leaderName.trim(),
        leader_email: leaderEmail.trim(),
        leader_phone: cleanLeaderPhone,
        leader_year: leaderYear,
        members: cleanedMembers,
        payment_utr: paymentUtr.trim(),
      })
      setReceipt(res)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Registration failed. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg("")
    const cleanLookupPhone = normalizeIndianPhone(lookupPhone)
    if (cleanLookupPhone.length !== 10) {
      setErrorMsg("Please enter the leader's 10-digit WhatsApp mobile number.")
      return
    }
    setSubmitting(true)
    try {
      const res = await lookupSquadRegistration(lookupCode.trim(), cleanLookupPhone)
      setReceipt(res)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not locate your registration.")
    } finally {
      setSubmitting(false)
    }
  }

  const copyCode = () => {
    if (!receipt) return
    void navigator.clipboard?.writeText(receipt.registration_code)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  const resetForm = () => {
    setReceipt(null)
    setErrorMsg("")
    setTeamName("")
    setBotName("")
    setLeaderName("")
    setLeaderEmail("")
    setLeaderPhone("")
    setMembers([])
    setPaymentUtr("")
    setAgreed(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Squad Registration"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-end justify-end bg-[#050505]/80 backdrop-blur-sm md:items-stretch"
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full flex-col border-t border-starlight/20 bg-[#050505] md:h-[100dvh] md:max-h-[100dvh] md:max-w-xl md:border-l md:border-t-0"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-starlight/15 px-5 py-4 sm:px-7">
              <div>
                <span className="font-mono-hud block text-[10.5px] uppercase tracking-[0.22em] text-stellar">
                  ALGORHYTHM 2027 · Official Entry
                </span>
                <h2 className="font-cinema mt-0.5 text-xl font-semibold text-white">
                  {receipt ? "Registration Confirmed" : "Squad Registration"}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close registration modal"
                className="font-mono-hud inline-flex min-h-[44px] items-center gap-1.5 border border-starlight/25 px-3 text-[11px] uppercase tracking-[0.16em] text-starlight transition hover:border-stellar hover:text-stellar"
              >
                <X className="h-4 w-4" /> Close
              </button>
            </div>

            {/* Body */}
            <div
              className="flex-1 overflow-y-auto px-5 py-5 sm:px-7"
              style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 1.5rem))" }}
            >
              {!isSupabaseConfigured && (
                <div className="mb-5 flex items-start gap-2.5 border border-stellar/40 bg-stellar/10 p-3.5 text-[13px] text-stellarlight">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-stellar" />
                  <div>
                    <p className="font-medium text-white">Supabase not connected yet</p>
                    <p className="mt-0.5 text-[12.5px] text-starlight/85">
                      Add <code className="font-tabular">VITE_SUPABASE_URL</code> and{" "}
                      <code className="font-tabular">VITE_SUPABASE_ANON_KEY</code> to{" "}
                      <code className="font-tabular">.env.local</code> and run{" "}
                      <code className="font-tabular">supabase/schema.sql</code> to activate live submissions and WhatsApp gating.
                    </p>
                  </div>
                </div>
              )}

              {receipt ? (
                /* =================== SUCCESS + GATED WHATSAPP UNLOCK =================== */
                <div className="space-y-6">
                  <div className="border border-emerald-400/35 bg-emerald-500/10 p-5">
                    <div className="flex items-center gap-2 text-emerald-300">
                      <CheckCircle2 className="h-5 w-5" />
                      <span className="font-mono-hud text-[11px] uppercase tracking-[0.2em]">
                        Slot Locked · {receipt.event_name}
                      </span>
                    </div>

                    <p className="font-cinema mt-2 text-2xl font-semibold text-white">
                      {receipt.team_name}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-starlight/15 pt-3.5">
                      <div>
                        <span className="font-mono-hud block text-[10px] uppercase tracking-[0.18em] text-starlight/65">
                          Registration Code
                        </span>
                        <span className="font-tabular text-lg font-medium tracking-[0.12em] text-stellar">
                          {receipt.registration_code}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={copyCode}
                        className="font-mono-hud inline-flex min-h-[38px] items-center gap-1.5 border border-starlight/30 px-3 text-[11px] uppercase tracking-[0.15em] text-starlight transition hover:border-stellar hover:text-white"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? "Copied" : "Copy Code"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Gated WhatsApp Group Card — ONLY unlocked from server RPC response */}
                  <div className="border border-stellar/40 bg-[#050505] p-5">
                    <div className="flex items-center gap-2 text-stellar">
                      <MessageCircle className="h-4 w-4" />
                      <span className="font-mono-hud text-[11px] uppercase tracking-[0.2em]">
                        Verified Squad WhatsApp Group
                      </span>
                    </div>

                    {receipt.whatsapp_invite_url ? (
                      <>
                        <p className="font-body mt-2 text-[13.5px] leading-relaxed text-starlight/85">
                          Join the official <strong className="text-white">{receipt.event_name}</strong>{" "}
                          participants group for reporting slots, bracket draws, and arena alerts. Do not share this link with unregistered teams.
                        </p>
                        <a
                          href={receipt.whatsapp_invite_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono-hud mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#F3EFE6] px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#050505] transition hover:bg-stellarlight"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Join Official WhatsApp Group</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      </>
                    ) : (
                      <p className="font-body mt-2 text-[13.5px] leading-relaxed text-starlight/80">
                        Your registration is saved! The official WhatsApp group link will appear here as soon as event coordinators publish it—use{" "}
                        <strong className="text-white">Check Status</strong> anytime with code{" "}
                        <span className="font-tabular text-stellar">{receipt.registration_code}</span>.
                      </p>
                    )}
                  </div>

                  {/* Summary Details */}
                  <dl className="divide-y divide-starlight/15 border-y border-starlight/15 text-[13.5px]">
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-mono-hud text-[11px] uppercase tracking-[0.14em] text-starlight/65">
                        Payment Status
                      </dt>
                      <dd className="font-mono-hud uppercase tracking-[0.14em] text-stellar">
                        {receipt.payment_status}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-mono-hud text-[11px] uppercase tracking-[0.14em] text-starlight/65">
                        Entry Fee
                      </dt>
                      <dd className="font-tabular text-white">{receipt.entry_fee}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="font-mono-hud text-[11px] uppercase tracking-[0.14em] text-starlight/65">
                        Venue &amp; Date
                      </dt>
                      <dd className="font-body text-right text-white">
                        {receipt.venue} · {receipt.event_date}
                      </dd>
                    </div>
                    {receipt.coordinator_1_name && (
                      <div className="flex justify-between gap-4 py-2.5">
                        <dt className="font-mono-hud text-[11px] uppercase tracking-[0.14em] text-starlight/65">
                          Coordinator
                        </dt>
                        <dd className="font-body text-right text-white">
                          {receipt.coordinator_1_name}{" "}
                          {receipt.coordinator_1_phone && (
                            <span className="font-tabular text-starlight/80">
                              ({receipt.coordinator_1_phone})
                            </span>
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    {onOpenBoardingPass && (
                      <button
                        type="button"
                        onClick={() => {
                          const ev = OFFICIAL_EVENTS.find((x) => x.slug === receipt.event_slug)
                          onClose()
                          onOpenBoardingPass(ev?.id)
                        }}
                        className="cinema-link font-mono-hud min-h-[40px] text-[11px] uppercase tracking-[0.18em]"
                      >
                        <span>Mint Crew Boarding Pass</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-stellar" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={resetForm}
                      className="font-mono-hud text-[11px] uppercase tracking-[0.16em] text-starlight/70 transition hover:text-white"
                    >
                      Register Another Squad
                    </button>
                  </div>
                </div>
              ) : (
                /* =================== FORM / STATUS LOOKUP =================== */
                <>
                  <div className="mb-5 flex items-center gap-6 border-b border-starlight/15">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("register")
                        setErrorMsg("")
                      }}
                      className={`font-mono-hud min-h-[44px] border-b pb-2 text-[11px] uppercase tracking-[0.18em] transition ${
                        mode === "register"
                          ? "border-stellar text-white"
                          : "border-transparent text-starlight/60 hover:text-white"
                      }`}
                    >
                      New Registration
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("lookup")
                        setErrorMsg("")
                      }}
                      className={`font-mono-hud inline-flex min-h-[44px] items-center gap-1.5 border-b pb-2 text-[11px] uppercase tracking-[0.18em] transition ${
                        mode === "lookup"
                          ? "border-stellar text-white"
                          : "border-transparent text-starlight/60 hover:text-white"
                      }`}
                    >
                      <Search className="h-3.5 w-3.5 text-stellar" />
                      <span>Check Status / WhatsApp</span>
                    </button>
                  </div>

                  {errorMsg && (
                    <div className="mb-4 flex items-start gap-2.5 border border-[#E09A9E]/45 bg-[#E09A9E]/10 p-3 text-[13px] text-[#F4CFD2]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {mode === "register" ? (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                      {/* Event Selector */}
                      <div>
                        <label htmlFor="reg-event-slug" className="font-mono-hud block text-[11px] uppercase tracking-[0.18em] text-starlight/85">
                          Competition Arena
                        </label>
                        <select
                          id="reg-event-slug"
                          value={eventSlug}
                          disabled={lockEvent}
                          onChange={(e) => setEventSlug(e.target.value)}
                          className="mt-1.5 w-full border border-starlight/25 bg-[#0a0a0c] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-white focus:border-stellar focus:outline-none disabled:opacity-75"
                        >
                          {OFFICIAL_EVENTS.map((ev) => (
                            <option key={ev.slug} value={ev.slug} className="bg-[#050505]">
                              {ev.code} · {ev.name}
                            </option>
                          ))}
                        </select>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono-hud text-[10.5px] uppercase tracking-[0.14em] text-starlight/65">
                          <span>Fee: {entryFee}</span>
                          <span>Squad: {minMembers === maxMembers ? `${maxMembers}` : `${minMembers}–${maxMembers}`} Members</span>
                          <span className={registrationOpen ? "text-emerald-300" : "text-[#E09A9E]"}>
                            {registrationOpen ? "Open" : "Closed"}
                          </span>
                        </div>
                      </div>

                      {/* Squad & Bot Identity */}
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="reg-team-name" className="font-mono-hud block text-[11px] uppercase tracking-[0.16em] text-starlight/85">
                            Squad / Team Name *
                          </label>
                          <input
                            id="reg-team-name"
                            required
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="e.g. Obsidian Strikers"
                            className="mt-1.5 w-full border border-starlight/25 bg-[#0a0a0c] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                          />
                        </div>

                        {needsBotName && (
                          <div>
                            <label htmlFor="reg-bot-name" className="font-mono-hud block text-[11px] uppercase tracking-[0.16em] text-starlight/85">
                              Robot Name *
                            </label>
                            <input
                              id="reg-bot-name"
                              required
                              value={botName}
                              onChange={(e) => setBotName(e.target.value)}
                              placeholder="e.g. APEX-15"
                              className="mt-1.5 w-full border border-starlight/25 bg-[#0a0a0c] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                            />
                          </div>
                        )}
                      </div>

                      <div>
                        <label htmlFor="reg-college-name" className="font-mono-hud block text-[11px] uppercase tracking-[0.16em] text-starlight/85">
                          College / Institute Name *
                        </label>
                        <input
                          id="reg-college-name"
                          required
                          value={collegeName}
                          onChange={(e) => setCollegeName(e.target.value)}
                          placeholder="e.g. Vidyalankar Institute of Technology, Mumbai"
                          className="mt-1.5 w-full border border-starlight/25 bg-[#0a0a0c] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                        />
                      </div>

                      {/* Team Leader */}
                      <div className="border-t border-starlight/15 pt-4">
                        <span className="font-mono-hud block text-[10.5px] uppercase tracking-[0.2em] text-stellar">
                          Squad Leader Details
                        </span>
                        <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                          <div>
                            <label htmlFor="reg-leader-name" className="font-mono-hud block text-[11px] uppercase tracking-[0.15em] text-starlight/85">
                              Full Name *
                            </label>
                            <input
                              id="reg-leader-name"
                              required
                              value={leaderName}
                              onChange={(e) => setLeaderName(e.target.value)}
                              placeholder="Leader full name"
                              className="mt-1 w-full border border-starlight/25 bg-[#0a0a0c] px-3 py-2 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                            />
                          </div>

                          <div>
                            <label htmlFor="reg-leader-phone" className="font-mono-hud block text-[11px] uppercase tracking-[0.15em] text-starlight/85">
                              WhatsApp Number (10 digits) *
                            </label>
                            <input
                              id="reg-leader-phone"
                              required
                              type="tel"
                              inputMode="numeric"
                              value={leaderPhone}
                              onChange={(e) => setLeaderPhone(e.target.value)}
                              placeholder="98XXXXXXXX"
                              className="mt-1 w-full border border-starlight/25 bg-[#0a0a0c] px-3 py-2 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                            />
                          </div>

                          <div>
                            <label htmlFor="reg-leader-email" className="font-mono-hud block text-[11px] uppercase tracking-[0.15em] text-starlight/85">
                              Email Address *
                            </label>
                            <input
                              id="reg-leader-email"
                              required
                              type="email"
                              value={leaderEmail}
                              onChange={(e) => setLeaderEmail(e.target.value)}
                              placeholder="leader@college.edu"
                              className="mt-1 w-full border border-starlight/25 bg-[#0a0a0c] px-3 py-2 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                            />
                          </div>

                          <div>
                            <label htmlFor="reg-leader-year" className="font-mono-hud block text-[11px] uppercase tracking-[0.15em] text-starlight/85">
                              Academic Year
                            </label>
                            <select
                              id="reg-leader-year"
                              value={leaderYear}
                              onChange={(e) => setLeaderYear(e.target.value)}
                              className="mt-1 w-full border border-starlight/25 bg-[#0a0a0c] px-3 py-2 text-[16px] sm:text-[14px] text-white focus:border-stellar focus:outline-none"
                            >
                              {YEAR_OPTIONS.map((yr) => (
                                <option key={yr} value={yr} className="bg-[#050505]">
                                  {yr}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Additional Squad Members */}
                      {maxMembers > 1 && (
                        <div className="border-t border-starlight/15 pt-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono-hud text-[10.5px] uppercase tracking-[0.18em] text-starlight/80">
                              Additional Members ({members.length} / {maxMembers - 1})
                            </span>
                            {members.length + 1 < maxMembers && (
                              <button
                                type="button"
                                onClick={addMember}
                                className="font-mono-hud inline-flex min-h-[44px] items-center gap-1.5 border border-starlight/35 px-3.5 text-[11px] uppercase tracking-[0.14em] text-stellar transition hover:border-stellar"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add Member</span>
                              </button>
                            )}
                          </div>

                          {members.length > 0 && (
                            <div className="mt-3 space-y-3">
                              {members.map((m, idx) => (
                                <div
                                  key={idx}
                                  className="border border-starlight/15 bg-[#0a0a0c] p-3"
                                >
                                  <div className="mb-2 flex items-center justify-between">
                                    <span className="font-mono-hud text-[10px] uppercase tracking-[0.16em] text-starlight/60">
                                      Member 0{idx + 2}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => removeMember(idx)}
                                      aria-label={`Remove member ${idx + 2}`}
                                      className="text-starlight/55 transition hover:text-[#E09A9E]"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <input
                                      required
                                      value={m.name}
                                      onChange={(e) => updateMember(idx, "name", e.target.value)}
                                      placeholder="Full name *"
                                      className="border border-starlight/20 bg-[#050505] px-2.5 py-1.5 text-[16px] sm:text-[13px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                                    />
                                    <input
                                      type="email"
                                      value={m.email}
                                      onChange={(e) => updateMember(idx, "email", e.target.value)}
                                      placeholder="Email"
                                      className="border border-starlight/20 bg-[#050505] px-2.5 py-1.5 text-[16px] sm:text-[13px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                                    />
                                    <input
                                      type="tel"
                                      value={m.phone}
                                      onChange={(e) => updateMember(idx, "phone", e.target.value)}
                                      placeholder="Phone"
                                      className="border border-starlight/20 bg-[#050505] px-2.5 py-1.5 text-[16px] sm:text-[13px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Payment UTR / Reference */}
                      <div className="border-t border-starlight/15 pt-4">
                        <label htmlFor="reg-payment-utr" className="font-mono-hud block text-[11px] uppercase tracking-[0.16em] text-starlight/85">
                          UPI Transaction ID / UTR {upiId ? "(Optional if paying on desk)" : "(Optional)"}
                        </label>
                        {upiId && (
                          <p className="mt-1 text-[12.5px] text-stellarlight">
                            Pay <strong className="text-white">{entryFee}</strong> to UPI:{" "}
                            <span className="font-tabular text-white">{upiId}</span>
                          </p>
                        )}
                        <input
                          id="reg-payment-utr"
                          value={paymentUtr}
                          onChange={(e) => setPaymentUtr(e.target.value)}
                          placeholder="12-digit UTR / Reference Number (leave blank if paying later)"
                          className="mt-1.5 w-full border border-starlight/25 bg-[#0a0a0c] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                        />
                      </div>

                      {/* Agreement */}
                      <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[12.5px] leading-relaxed text-starlight/85">
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={(e) => setAgreed(e.target.checked)}
                          className="mt-1 h-4 w-4 accent-[#E8B35A]"
                        />
                        <span>
                          Our squad carries valid college IDs and accepts the official ALGORHYTHM 2027 event rules, inspection standards, and arena safety code.
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={submitting || !registrationOpen}
                        className="font-mono-hud mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#F3EFE6] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#050505] transition hover:bg-stellarlight disabled:opacity-50"
                      >
                        <span>
                          {submitting ? "Locking Squad Slot..." : "Confirm Registration & Unlock WhatsApp"}
                        </span>
                        {!submitting && <ArrowUpRight className="h-4 w-4" />}
                      </button>
                    </form>
                  ) : (
                    /* =================== CHECK STATUS / RE-GET WHATSAPP LINK =================== */
                    <form onSubmit={handleLookupSubmit} className="space-y-4">
                      <p className="font-body text-[13.5px] leading-relaxed text-starlight/80">
                        Already registered? Enter your Registration Code and the leader&apos;s 10-digit WhatsApp number to check payment verification and unlock your event WhatsApp group link.
                      </p>

                      <div>
                        <label htmlFor="reg-lookup-code" className="font-mono-hud block text-[11px] uppercase tracking-[0.16em] text-starlight/85">
                          Registration Code *
                        </label>
                        <input
                          id="reg-lookup-code"
                          required
                          value={lookupCode}
                          onChange={(e) => setLookupCode(e.target.value)}
                          placeholder="e.g. ALGO-RW-001"
                          className="font-tabular mt-1.5 w-full border border-starlight/25 bg-[#0a0a0c] px-3.5 py-2.5 text-[16px] sm:text-[14px] uppercase text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="reg-lookup-phone" className="font-mono-hud block text-[11px] uppercase tracking-[0.16em] text-starlight/85">
                          Leader WhatsApp Number (10 digits) *
                        </label>
                        <input
                          id="reg-lookup-phone"
                          required
                          type="tel"
                          inputMode="numeric"
                          value={lookupPhone}
                          onChange={(e) => setLookupPhone(e.target.value)}
                          placeholder="98XXXXXXXX"
                          className="mt-1.5 w-full border border-starlight/25 bg-[#0a0a0c] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-white placeholder:text-starlight/55 focus:border-stellar focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="font-mono-hud inline-flex min-h-[46px] w-full items-center justify-center gap-2 bg-[#F3EFE6] px-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#050505] transition hover:bg-stellarlight disabled:opacity-50"
                      >
                        <span>{submitting ? "Searching..." : "Retrieve Pass & WhatsApp Link"}</span>
                        {!submitting && <ArrowUpRight className="h-4 w-4" />}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

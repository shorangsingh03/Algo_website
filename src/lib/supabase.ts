import { createClient, type SupabaseClient } from "@supabase/supabase-js"

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? ""
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? ""

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null

export interface PublicEventSetting {
  slug: string
  code: string
  name: string
  entry_fee: string
  prize_pool: string
  venue: string
  event_date: string
  event_time: string
  team_size_min: number
  team_size_max: number
  needs_bot_name: boolean
  registration_open: boolean
  max_teams: number
  upi_id: string
  banner_url: string
  rulebook_url: string
  coordinator_1_name: string
  coordinator_1_phone: string
  coordinator_2_name: string
  coordinator_2_phone: string
  has_whatsapp_group: boolean
  updated_at: string
}

export interface AdminEventSetting extends Omit<PublicEventSetting, "has_whatsapp_group"> {
  whatsapp_invite_url: string
}

export interface SquadMember {
  name: string
  email: string
  phone: string
  college?: string
}

export interface RegistrationRecord {
  id: string
  registration_code: string
  event_slug: string
  team_name: string
  bot_name: string
  college_name: string
  leader_name: string
  leader_email: string
  leader_phone: string
  leader_year: string
  members: SquadMember[]
  team_size: number
  payment_utr: string
  payment_status: "pending" | "verified" | "rejected"
  checked_in: boolean
  notes: string
  created_at: string
}

export interface RegistrationReceipt {
  registration_code: string
  event_slug: string
  event_name: string
  team_name: string
  payment_status: "pending" | "verified" | "rejected"
  checked_in?: boolean
  entry_fee: string
  venue: string
  event_date: string
  whatsapp_invite_url: string
  coordinator_1_name: string
  coordinator_1_phone: string
}

export interface RegisterSquadPayload {
  event_slug: string
  team_name: string
  bot_name: string
  college_name: string
  leader_name: string
  leader_email: string
  leader_phone: string
  leader_year: string
  members: SquadMember[]
  payment_utr: string
}

export async function submitSquadRegistration(
  payload: RegisterSquadPayload,
): Promise<RegistrationReceipt> {
  if (!supabase) {
    throw new Error(
      "Supabase is not connected yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local (see SETUP_STEP4.md).",
    )
  }

  const { data, error } = await supabase.rpc("register_squad", {
    p_event_slug: payload.event_slug,
    p_team_name: payload.team_name,
    p_bot_name: payload.bot_name,
    p_college_name: payload.college_name,
    p_leader_name: payload.leader_name,
    p_leader_email: payload.leader_email,
    p_leader_phone: payload.leader_phone,
    p_leader_year: payload.leader_year,
    p_members: payload.members,
    p_payment_utr: payload.payment_utr,
  })

  if (error) {
    throw new Error(error.message || "Could not complete registration. Please try again.")
  }

  return data as RegistrationReceipt
}

export async function lookupSquadRegistration(
  code: string,
  phone: string,
): Promise<RegistrationReceipt> {
  if (!supabase) {
    throw new Error("Supabase is not connected yet.")
  }

  const { data, error } = await supabase.rpc("lookup_registration", {
    p_code: code,
    p_phone: phone,
  })

  if (error) {
    throw new Error(error.message || "Registration not found.")
  }

  return data as RegistrationReceipt
}

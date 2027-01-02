-- ============================================================================
-- ALGORHYTHM 2027 (VIT MUMBAI) — SUPABASE SCHEMA, STRICT RLS & WHATSAPP GATING
-- Paste this entire file into: Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. AUTHORIZED HOST ADMINS TABLE
create table if not exists public.admin_users (
  email text primary key,
  role text not null default 'host',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Helper: check if the current authenticated JWT belongs to an authorized admin
create or replace function public.is_algorhythm_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "Admins can view admin list" on public.admin_users;
create policy "Admins can view admin list"
  on public.admin_users
  for select
  to authenticated
  using (public.is_algorhythm_admin());

-- 2. EVENT SETTINGS TABLE (Stores PRIVATE gated WhatsApp invite URLs + editable details)
create table if not exists public.event_settings (
  slug text primary key,
  code text not null,
  name text not null,
  entry_fee text not null default 'TBA',
  prize_pool text not null default 'TBA',
  venue text not null default 'VIT Campus, Wadala',
  event_date text not null default '28 January 2027',
  event_time text not null default '09:00 AM IST',
  team_size_min int not null default 1,
  team_size_max int not null default 4,
  needs_bot_name boolean not null default true,
  registration_open boolean not null default true,
  max_teams int not null default 120,
  whatsapp_invite_url text not null default '',
  upi_id text not null default '',
  banner_url text not null default '',
  rulebook_url text not null default '',
  coordinator_1_name text not null default '',
  coordinator_1_phone text not null default '',
  coordinator_2_name text not null default '',
  coordinator_2_phone text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.event_settings enable row level security;

-- IMPORTANT: anon CANNOT select event_settings directly, so whatsapp_invite_url is NEVER leaked!
drop policy if exists "Admins full access to event_settings" on public.event_settings;
create policy "Admins full access to event_settings"
  on public.event_settings
  for all
  to authenticated
  using (public.is_algorhythm_admin())
  with check (public.is_algorhythm_admin());

-- Public view exposing everything EXCEPT whatsapp_invite_url
create or replace view public.public_event_settings as
select
  slug,
  code,
  name,
  entry_fee,
  prize_pool,
  venue,
  event_date,
  event_time,
  team_size_min,
  team_size_max,
  needs_bot_name,
  registration_open,
  max_teams,
  upi_id,
  banner_url,
  rulebook_url,
  coordinator_1_name,
  coordinator_1_phone,
  coordinator_2_name,
  coordinator_2_phone,
  (length(trim(whatsapp_invite_url)) > 0) as has_whatsapp_group,
  updated_at
from public.event_settings;

grant select on public.public_event_settings to anon, authenticated;

-- Seed all 6 official ALGORHYTHM 2027 events (safe to re-run)
insert into public.event_settings (
  slug, code, name, entry_fee, prize_pool, venue, event_date, event_time,
  team_size_min, team_size_max, needs_bot_name, registration_open, max_teams,
  banner_url, rulebook_url
) values
  ('line-follower', 'LF-01', 'Line Follower', 'TBA', 'TBA', 'VIT Mumbai', '28 January 2027', '09:00 AM IST', 1, 4, true, true, 120, '/posters/2027/line-follower.svg', ''),
  ('robo-sumo',     'RS-02', 'Robo Sumo',     'TBA', '₹30,000', 'VIT Campus, Wadala', '28–31 Jan 2027', '3 Rounds × 1 Min', 1, 4, true, true, 120, '/posters/2027/robo-sumo.svg', ''),
  ('robo-soccer',   'RC-03', 'Robo Soccer',   'TBA', 'TBA', 'VIT Mumbai', '28 January 2027', '09:00 AM IST', 1, 4, true, true, 120, '/posters/2027/robo-soccer.svg', ''),
  ('robo-wars',     'RW-04', 'Robo Wars',     '₹2,500', '₹2,00,000', 'Ground 02', '28 January 2027', '08:00 AM – 08:00 PM', 1, 4, true, true, 96, '/posters/2027/robo-wars.svg', '/rulebooks/robo-wars.pdf'),
  ('codethon',      'CD-05', 'Code-A-Thon',   '₹400', '₹50,000', 'VIT Campus, Wadala', '6 Feb 2027', '8-Hour Sprint', 2, 4, false, true, 200, '/posters/2027/codethon.svg', ''),
  ('robo-race',     'RR-06', 'Robo Race',     'TBA', '₹30,000', 'VIT Campus, Wadala', '29–31 Jan 2027', 'Timed Obstacle Circuit', 1, 4, true, true, 120, '/posters/2027/robo-race.svg', '')
on conflict (slug) do nothing;

-- 3. REGISTRATIONS TABLE (Zero public read access — student PII stays strictly private)
create sequence if not exists public.registration_seq start 1;

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  registration_code text not null unique,
  event_slug text not null references public.event_settings(slug) on update cascade,
  team_name text not null,
  bot_name text not null default '',
  college_name text not null,
  leader_name text not null,
  leader_email text not null,
  leader_phone text not null,
  leader_year text not null default '',
  members jsonb not null default '[]'::jsonb,
  team_size int not null default 1,
  payment_utr text not null default '',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'verified', 'rejected')),
  checked_in boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- Prevent duplicate registrations for the same event by email or phone
create unique index if not exists idx_reg_unique_event_email
  on public.registrations (event_slug, lower(leader_email));

create unique index if not exists idx_reg_unique_event_phone
  on public.registrations (event_slug, leader_phone);

create index if not exists idx_reg_event_created
  on public.registrations (event_slug, created_at desc);

alter table public.registrations enable row level security;

-- Only authenticated authorized admins can read/update/delete student registrations
drop policy if exists "Admins full access to registrations" on public.registrations;
create policy "Admins full access to registrations"
  on public.registrations
  for all
  to authenticated
  using (public.is_algorhythm_admin())
  with check (public.is_algorhythm_admin());

-- 4. SERVER-GATED REGISTRATION RPC (SECURITY DEFINER)
-- Validates inputs, inserts registration, and returns the gated WhatsApp link ONLY after commit!
create or replace function public.register_squad(
  p_event_slug text,
  p_team_name text,
  p_bot_name text,
  p_college_name text,
  p_leader_name text,
  p_leader_email text,
  p_leader_phone text,
  p_leader_year text,
  p_members jsonb,
  p_payment_utr text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.event_settings%rowtype;
  v_clean_phone text;
  v_clean_email text;
  v_clean_team text;
  v_clean_college text;
  v_clean_leader text;
  v_members jsonb;
  v_team_size int;
  v_current_count int;
  v_seq bigint;
  v_code_prefix text;
  v_reg_code text;
begin
  select * into v_event from public.event_settings where slug = lower(trim(p_event_slug));
  if not found then
    raise exception 'Selected event does not exist.';
  end if;

  if not v_event.registration_open then
    raise exception 'Registrations for % are currently closed.', v_event.name;
  end if;

  select count(*) into v_current_count from public.registrations where event_slug = v_event.slug;
  if v_event.max_teams > 0 and v_current_count >= v_event.max_teams then
    raise exception 'Maximum team capacity (%) reached for %.', v_event.max_teams, v_event.name;
  end if;

  v_clean_team := trim(coalesce(p_team_name, ''));
  v_clean_college := trim(coalesce(p_college_name, ''));
  v_clean_leader := trim(coalesce(p_leader_name, ''));
  v_clean_email := lower(trim(coalesce(p_leader_email, '')));
  v_clean_phone := regexp_replace(coalesce(p_leader_phone, ''), '[^0-9]', '', 'g');
  if length(v_clean_phone) = 12 and left(v_clean_phone, 2) = '91' then
    v_clean_phone := right(v_clean_phone, 10);
  end if;

  if length(v_clean_team) < 2 then
    raise exception 'Please enter a valid squad name (at least 2 characters).';
  end if;
  if length(v_clean_college) < 2 then
    raise exception 'Please enter your college or institute name.';
  end if;
  if length(v_clean_leader) < 2 then
    raise exception 'Please enter the squad leader''s full name.';
  end if;
  if v_clean_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'Please enter a valid email address.';
  end if;
  if length(v_clean_phone) <> 10 then
    raise exception 'Please enter a valid 10-digit WhatsApp mobile number.';
  end if;

  v_members := case when jsonb_typeof(p_members) = 'array' then p_members else '[]'::jsonb end;
  v_team_size := 1 + jsonb_array_length(v_members);

  if v_team_size < v_event.team_size_min or v_team_size > v_event.team_size_max then
    raise exception 'Team size for % must be between % and % members.',
      v_event.name, v_event.team_size_min, v_event.team_size_max;
  end if;

  if exists (
    select 1 from public.registrations
    where event_slug = v_event.slug
      and (lower(leader_email) = v_clean_email or leader_phone = v_clean_phone)
  ) then
    raise exception 'A squad with this email or phone is already registered for %. Use "Check Status" to retrieve your pass and WhatsApp link.', v_event.name;
  end if;

  v_seq := nextval('public.registration_seq');
  v_code_prefix := upper(split_part(v_event.code, '-', 1));
  v_reg_code := 'ALGO-' || v_code_prefix || '-' || lpad(v_seq::text, 3, '0');

  insert into public.registrations (
    registration_code, event_slug, team_name, bot_name, college_name,
    leader_name, leader_email, leader_phone, leader_year,
    members, team_size, payment_utr, payment_status
  ) values (
    v_reg_code,
    v_event.slug,
    v_clean_team,
    trim(coalesce(p_bot_name, '')),
    v_clean_college,
    v_clean_leader,
    v_clean_email,
    v_clean_phone,
    trim(coalesce(p_leader_year, '')),
    v_members,
    v_team_size,
    trim(coalesce(p_payment_utr, '')),
    'pending'
  );

  return jsonb_build_object(
    'registration_code', v_reg_code,
    'event_slug', v_event.slug,
    'event_name', v_event.name,
    'team_name', v_clean_team,
    'payment_status', 'pending',
    'entry_fee', v_event.entry_fee,
    'venue', v_event.venue,
    'event_date', v_event.event_date,
    'whatsapp_invite_url', v_event.whatsapp_invite_url,
    'coordinator_1_name', v_event.coordinator_1_name,
    'coordinator_1_phone', v_event.coordinator_1_phone
  );
end;
$$;

grant execute on function public.register_squad(
  text, text, text, text, text, text, text, text, jsonb, text
) to anon, authenticated;

-- 5. GATED STATUS LOOKUP RPC (Re-unlock WhatsApp link ONLY with exact code + matching phone)
create or replace function public.lookup_registration(
  p_code text,
  p_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_phone text;
  v_reg public.registrations%rowtype;
  v_event public.event_settings%rowtype;
begin
  v_clean_phone := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if length(v_clean_phone) = 12 and left(v_clean_phone, 2) = '91' then
    v_clean_phone := right(v_clean_phone, 10);
  end if;

  select * into v_reg
  from public.registrations
  where upper(registration_code) = upper(trim(coalesce(p_code, '')))
    and leader_phone = v_clean_phone
  limit 1;

  if not found then
    raise exception 'No matching registration found. Check your Registration Code and 10-digit WhatsApp number.';
  end if;

  select * into v_event from public.event_settings where slug = v_reg.event_slug;

  return jsonb_build_object(
    'registration_code', v_reg.registration_code,
    'event_slug', v_reg.event_slug,
    'event_name', v_event.name,
    'team_name', v_reg.team_name,
    'payment_status', v_reg.payment_status,
    'checked_in', v_reg.checked_in,
    'entry_fee', v_event.entry_fee,
    'venue', v_event.venue,
    'event_date', v_event.event_date,
    'whatsapp_invite_url', v_event.whatsapp_invite_url,
    'coordinator_1_name', v_event.coordinator_1_name,
    'coordinator_1_phone', v_event.coordinator_1_phone
  );
end;
$$;

grant execute on function public.lookup_registration(text, text) to anon, authenticated;

-- ============================================================================
-- FINAL STEP AFTER RUNNING THIS SCRIPT:
-- 1. Go to Supabase -> Authentication -> Users -> Add User (create your admin email & password)
-- 2. Run this line (replacing with your exact admin email):
--    insert into public.admin_users (email, role) values ('your-email@gmail.com', 'superadmin') on conflict do nothing;
-- ============================================================================

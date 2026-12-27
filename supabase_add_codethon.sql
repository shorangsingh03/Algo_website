-- Run once in Supabase SQL Editor so CODE-A-THON appears in /admin Event Settings
insert into public.event_settings (
  event_slug,
  event_name,
  prize_pool,
  entry_fee,
  venue,
  event_time,
  coordinator_1_name,
  coordinator_1_phone,
  coordinator_2_name,
  coordinator_2_phone,
  is_open
) values (
  'codethon',
  'CODE-A-THON',
  '₹50,000',
  '₹400',
  'VIT Campus, Wadala',
  '6 Feb 2027 · 8-Hour Sprint',
  'Aarya Tamboli',
  '8169765020',
  'Abaan Sakarwala',
  '9833936153',
  true
)
on conflict (event_slug) do update set
  event_name = excluded.event_name,
  prize_pool = excluded.prize_pool,
  entry_fee = excluded.entry_fee,
  coordinator_1_name = excluded.coordinator_1_name,
  coordinator_1_phone = excluded.coordinator_1_phone,
  coordinator_2_name = excluded.coordinator_2_name,
  coordinator_2_phone = excluded.coordinator_2_phone;

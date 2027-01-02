-- Run once in Supabase SQL Editor so ROBO SUMO (STEEL STRIKER) appears in /admin
insert into public.event_settings (
  event_slug, event_name, prize_pool, entry_fee, venue, event_time,
  coordinator_1_name, coordinator_1_phone, coordinator_2_name, coordinator_2_phone, is_open
) values (
  'robo-sumo', 'ROBO SUMO · STEEL STRIKER', '₹30,000', '', 'VIT Campus, Wadala', '28–31 Jan 2027',
  'Divyam Golambare', '9757252431', 'Rajsee Sonawane', '7420073627', true
)
on conflict (event_slug) do update set
  event_name = excluded.event_name,
  prize_pool = excluded.prize_pool,
  venue = excluded.venue,
  event_time = excluded.event_time,
  coordinator_1_name = excluded.coordinator_1_name,
  coordinator_1_phone = excluded.coordinator_1_phone,
  coordinator_2_name = excluded.coordinator_2_name,
  coordinator_2_phone = excluded.coordinator_2_phone;

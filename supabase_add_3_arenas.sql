-- Run once in Supabase SQL Editor so Line Follower, Robo Soccer & Robo Race appear in /admin
insert into public.event_settings (
  event_slug, event_name, prize_pool, entry_fee, venue, event_time,
  coordinator_1_name, coordinator_1_phone, coordinator_2_name, coordinator_2_phone, is_open
) values
  ('line-follower', 'LINE FOLLOWER · PATH BLITZ', '₹15,000', '₹400', 'VIT Campus, Wadala', '29 Jan 2027', 'Yashvardhan Mondhe', '7709296447', 'Shambhavi Parab', '9322043917', true),
  ('robo-soccer', 'ROBO SOCCER', '₹30,000', '₹400', 'VIT Campus, Wadala', '30 Jan 2027 · 8 AM – 8 PM', 'Kartik Patil', '8169165818', 'Swanandi Deshmukh', '8591079848', true),
  ('robo-race', 'ROBO RACE · MECH VELOCITY', '', '', 'VIT Campus, Wadala', '29–31 Jan 2027', 'Manasi Kadam', '8779968313', 'Harshit Choubey', '9653309815', true)
on conflict (event_slug) do update set
  event_name = excluded.event_name,
  prize_pool = excluded.prize_pool,
  entry_fee = excluded.entry_fee,
  venue = excluded.venue,
  event_time = excluded.event_time,
  coordinator_1_name = excluded.coordinator_1_name,
  coordinator_1_phone = excluded.coordinator_1_phone,
  coordinator_2_name = excluded.coordinator_2_name,
  coordinator_2_phone = excluded.coordinator_2_phone;

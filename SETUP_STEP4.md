# ALGORHYTHM 2027 — Step 4 Setup Guide (Supabase + WhatsApp Gating + Host Admin + Excel)

## 1. Install the 2 Packages
Run inside `old-site-repo`:
```powershell
npm install @supabase/supabase-js @e965/xlsx
```

## 2. Create Your Free Supabase Project & Run Schema
1. Go to https://supabase.com -> New Project (Free tier, Mumbai region `ap-south-1` for lowest latency at VIT!).
2. Open **SQL Editor -> New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Authentication -> Users -> Add user -> Create new user** (enter your admin email & strong password, tick "Auto Confirm User").
4. Back in **SQL Editor**, authorize that email as Host Admin:
```sql
insert into public.admin_users (email, role)
values ('YOUR_ADMIN_EMAIL@gmail.com', 'superadmin')
on conflict do nothing;
```

## 3. Add Your Keys Locally & on Cloudflare Pages
1. Copy **Project URL** and **anon / publishable key** from **Supabase -> Project Settings -> API**.
2. Create `old-site-repo/.env.local` (do NOT commit `.env.local` to Git):
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```
3. Add those exact same two variables in **Cloudflare Dashboard -> Workers & Pages -> algorhythm-vit -> Settings -> Environment Variables** (Production & Preview).

## 4. Fill In Your Real Contacts, WhatsApp Links, Fees & Banners Live in `/admin`
1. Run `npm run build && npm run preview` and open **`http://localhost:4173/admin`**.
2. Sign in with your admin email & password.
3. Click the **Event Details, Contacts & WhatsApp** tab:
   - Paste each event's private **WhatsApp Group Invite Link** (`https://chat.whatsapp.com/...`) — stored privately in PostgreSQL, NEVER exposed to the browser until a team registers!
   - Fill in real **Coordinator 1 & 2 Names & Phones**, **UPI ID**, **Entry Fee**, **Prize Pool**, **Banner URL**, and **Rulebook PDF URL**, then hit **Save**.
4. Test registering a squad on `/` or `/events/robo-wars` -> watch the Registration Code (`ALGO-RW-001`) + gated WhatsApp button unlock -> refresh `/admin` -> click **Export Master Workbook .xlsx**!

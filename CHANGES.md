# ALGORHYTHM 2027 — Step 2 (5 Official Events, Placeholder Posters & 5-Star Constellation)

## What Changed
1. **Official 5-Event Lineup (`src/content/events2027.ts` + `scripts/sync-5-events.mjs`):**
   - Trimmed the entire site strictly to **Line Follower**, **Robo Sumo**, **Robo Soccer**, **Robo Wars**, and **Codethon**.
   - Added portal-ready slugs (`line-follower`, `robo-sumo`, `robo-soccer`, `robo-wars`, `codethon`) and balanced faction assignments (Alliance: Line Follower & Codethon; Empire: Robo Wars & Robo Sumo; Neutral: Robo Soccer).
   - Included `scripts/sync-5-events.mjs` so `src/content/algorhythm.ts` re-exports the 5 events cleanly (including for `BoardingPassModal.tsx`) **without** overwriting your real `COMMITTEE` contacts, `GALLERY` photos, `SPONSORS`, `FAQ`, or Instagram links.
2. **Minimalist Deep-Space Placeholder Posters (`public/posters/2027/*.svg`):**
   - Created 5 bespoke 4:5 obsidian-and-gold SVG schematic posters matching the Gargantua aesthetic. Swap them 1-for-1 later in `src/content/events2027.ts` when final event posters are designed.
3. **5-Poster Arc & 5-Star Constellation (`EventsSection.tsx`, `ConstellationMap.tsx`):**
   - Retuned desktop 3D cylinder step angle to `32°` for the 5-event lineup and rebuilt `ConstellationMap.tsx` as a balanced 5-star orbital map.
   - Fixed Tailwind v3 modal backdrop opacity (`bg-[#050505]/80 backdrop-blur-sm`) on both Mission Dossier and `RegistrationSheet.tsx`.
4. **Updated Arena Counts (`src/config/media.ts`, `SiteExperience.tsx`):**
   - Updated sector metadata and Window interlude copy from 8 arenas to **5 arenas** (`"Five arenas wait beyond the glass."`).

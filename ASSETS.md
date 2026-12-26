# ALGORHYTHM 2027 — Robo Wars Portal Asset Provenance & License Audit

Every visual and audio asset referenced by the **Robo Wars** portal (`/events/robo-wars`) is tracked below.
Any clip originating from a commercial film, TV show, video game, or broadcast is explicitly flagged **`[REPLACE REQUIRED]`** for replacement via `public/portals/robo-wars/footage.json` + `scripts/export-portal-frames.ps1` (zero code changes required).

| Asset / File | Used In | Source | License Status | Action / Flag |
| :--- | :--- | :--- | :--- | :--- |
| `01_ac6_opening.mp4` | Chapters `01`, `02`, `05`, `06`, `07` (current `v1` placeholder frames) | *Armored Core VI: Fires of Rubicon* Official Reveal Trailer (YouTube `pfSccaxCqyE` · FromSoftware / Bandai Namco) | Copyrighted Video Game Trailer — **No commercial / event redistribution licence** | **[REPLACE REQUIRED — Game Footage]** Swap in `footage.json` with original VIT/royalty-free clips per shot list below. |
| `03_real_steel.mp4` | Chapter `03` (current `v1` placeholder frames) | *Real Steel* (2011 · DreamWorks / Touchstone Pictures) via YouTube | Copyrighted Feature Film — **No redistribution licence** | **[REPLACE REQUIRED — Film Footage]** Replace with macro spinning-weapon / CNC machining / welding footage. |
| `02_rotb_action.mp4` | Chapter `04` (current `v1` placeholder frames) | *Transformers: Rise of the Beasts* (2023 · Paramount Pictures) via YouTube | Copyrighted Feature Film — **No redistribution licence** | **[REPLACE REQUIRED — Film Footage]** Replace with slow-motion real combat-bot clash footage. |
| `01_cybertron.mp4` | Unused in current `v1` (retired in raw folder) | *Bumblebee* (2018 · Paramount Pictures) via YouTube | Copyrighted Feature Film — **No redistribution licence** | **[FLAGGED — Film Footage / Retired]** Do not ship. |
| `public/portals/robo-wars/bgm.mp3` (`robowars_bgm.mp3`) | Portal background music | *Mech Revolt — Mechanical Aggressive Trailer Intro* by Vasil Yatsevich (YouTube `Pd1wsmtMOH8`) | Royalty-Free Track (verify attribution / YouTube channel terms before public launch) | **Keep / Verify Attribution** — peak-limited to ≤ `-1 dBFS` in `PortalAudio.ts`. |
| Procedural Portal SFX (Ignition, Impact, UI Ticks) | Portal Entry Gate, Chapter 05 Impact, Rail/Tabs | Synthesized in-browser via Web Audio API (`PortalAudio.ts`) | Original / 100% Owned by ALGORHYTHM 2027 | **Clear for Production** |
| `public/posters/2027/robo-wars.svg` | Main site Poster Arc placeholder | In-repo SVG placeholder | Original / 100% Owned | Replace with finalized 2027 poster once date (`2027`) & real coordinator contacts are locked. |
| `public/rulebooks/robo-wars.pdf` | Portal Rulebook download link | VIT Mumbai Technical Council Official Rulebook | Official Fest Document | **Clear for Production** |

---

## Replacement Shot List (Source Clean Royalty-Free or In-House VIT Robotics Clips)

Record on campus (VIT Robotics Lab / previous Robo Wars footage with permission) or source licensed CC0 / royalty-free clips (Pexels, Mixkit, Pixabay, Artgrid/Envato with licence receipt) for each chapter, drop them into `robowars-raw/`, update `public/portals/robo-wars/footage.json`, and run `scripts/export-portal-frames.ps1`:

1. **01 · Overview (`overview`):** Slow push-in on a combat bot in a cage with sparks.
2. **02 · The Arena (`the-arena`):** Cage and crowd wide shots.
3. **03 · Build Specs (`build-specs`):** Close-ups of a spinning weapon, welding, machining.
4. **04 · Match Rules (`match-rules`):** Bot-vs-bot clash in slow motion.
5. **05 · Combat Impact (`combat-impact`):** Peak kinetic impact / spark shower against dark arena floor (ember-orange highlight beat).
6. **06 · Judging & Safety (`judging-safety`):** Judges' table and scoreboard.
7. **07 · Schedule & Entry (`schedule-entry`):** Pit area with teams working.

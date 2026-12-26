# ALGORHYTHM 2027 — Part 2 Complete Upgrade (Robot Walk-In Hook + Brighter 16fps Footage + Main Site Fix)

## 1. Extended Robo Wars Robot Walk-In Hook (`PortalBackdrop.tsx`, `EventPortalPage.tsx`, `PortalAudio.ts`, `robo-wars.ts`, `portals.ts`)
- Clicking **ENTER ARENA** parts the steel shutters smoothly onto a **3.2-second unobstructed robot walk-in sequence** (`frames 0 → 56`) framed with subtle `5vh` cinema letterbox bars and a minimal `"APPROACHING CAGE"` progress bar (+ `"Skip →"` button).
- Uses a heavy mechanical ease-out curve (`1 - (1 - t)^3.1`) so the advancing combat mech strides forward, decelerates with weight, and lands on a **crisp dead stop**.
- The exact moment the robot stops, a synthesized hydraulic brake/steel lock SFX (`playWalkStopLock`) fires (through the `-1 dBFS` limiter), the letterbox bars retract, and the **ROBO WARS** Hero title, buttons, and stats lock smoothly over the stopped hero frame.
- 100% interruptible: scrolling at any moment during the walk-in immediately reveals the Hero and hands control to scroll seamlessly.
- Controlled independently via `portal.flags.extendedWalkInHook` (default `true`).

## 2. Brighter, Cleaner, Lighter 16fps Footage Pack (`public/portals/robo-wars/footage.json`, `scripts/export-portal-frames.ps1`)
- Replaced the dark murky opening, dark shadow cuts (`02`, `06`), and *Real Steel* human-actor cut (`03`) with bright, clear, rim-lit mechanical combat cuts (`3.6s` advancing mech walk-in on `01`, golden backlit lineup on `02`, armored mech weapons on `03`, spark boost on `04`, kinetic burst on `05`, crisp rim-lit stance on `06`, towering silhouette finale on `07`).
- Switched `footage.json` export to a leaner **16fps (~250 frames, WebP q68)** budget — ~45% less RAM and smoother decode while preserving silky scrubbing.
- `export-portal-frames.ps1` now writes exact `heroIntroEndFrame` directly into `v2/manifest.json` so `PortalBackdrop` adapts automatically with zero code edits.

## 3. Main Site Smoothness, Scroll Text Timing & Audio Crackle Fix (`scripts/fix-main-site.mjs`)
- Creates automatic backups in `_backup_main_site_part2/` before touching any main-site file (`node scripts/fix-main-site.mjs --restore` reverts in 1 second).
- Fixes the electric "wires getting shock" crackling on `/` by smoothing abrupt `AudioParam` writes via `setTargetAtTime`, silencing harsh scroll-static/whoosh layers, and adding master headroom.
- Fixes `/` scroll lag by capping `FrameBackdrop` DPR (`1.5` desktop / `1.25` touch) and removing fixed-header `backdrop-blur` over the live 60fps canvas.
- Fixes missing/late scroll text on `/` by adding a viewport-visibility fallback to `useFilmReady.ts` so sections never stay hidden when scrolling quickly.

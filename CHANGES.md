# ALGORHYTHM 2027 — Part 2 Beat Pacing, Impact & Timing Changelog

## 1. Single-Source Beat Pacing Engine (`src/config/beats.ts`, `src/lib/frames.ts`, `src/components/site/FrameBackdrop.tsx`)
- Created `src/config/beats.ts` defining 14 timed beats (`hero`, `about`, `plunge`, `horizon_line`, `legacy`, `hyperjump`, `factions`, `window`, `poster_arc`, `impact`, `manifest`, `gallery`, `credits`, `faq_cta`) with `{id, startFrame, endFrame, minDwellMs, maxFrameRate, flashAtMs, flashMs, flashKind, soundCue, uiIn, uiOut}`.
- Implemented a non-locking per-beat speed limiter (`maxFrameRate`) and forward minimum dwell (`minDwellMs`) directly inside `FrameBackdrop.tsx`'s existing rAF loop. Native scroll is never locked or hijacked; `End` key bypasses limiters immediately; `prefers-reduced-motion` and `liteMode` cut dwell to 35% and floor `maxFrameRate` at `36 fps`.

## 2. Displayed-Frame Text Sync & Timing Contract (`SiteHero.tsx`, `SceneInterlude.tsx`, `LegacyInterlude.tsx`, `demo.tsx`)
- **`SiteHero.tsx`**: Enforced 2.8s prologue (`0.6s` in / `1.6s` hold / `0.6s` out) on first visit, skipped prologue hold for returning session visitors, and added a subtle animated scroll hint (`animate-scroll-hint`) after 3s idle on the hero.
- **`SceneInterlude.tsx` & `LegacyInterlude.tsx`**: Switched text animation states from scroll position to `displayedFrame` telemetry (`uiIn`/`uiOut` from `beats.ts`) via direct DOM `transform`/`opacity` writes (zero React re-renders per frame). Ensures Plunge (`112..130`, 4.5s) is unobstructed with bass swell before `"Where gravity bends light"` (`130..142`, 2s) enters, and Legacy shows `1.2s` of ship before the `3.2s` card hold.

## 3. Reworked Flashes & Impact Moment (`CinemaEffects.tsx`, `DustCanvas.tsx`, `FrameBackdrop.tsx`, `src/index.css`)
- Replaced flat white flashes with timed radial envelopes (`80ms` rise, `<= 120ms` peak, `400ms` soft decay—never `> 0.25s` white): orange-white core on Impact, ice-blue core on Hyperjump, warm ivory-gold pulse on Factions.
- Added the CSS/canvas Impact moment: expanding dual shockwave rings (`1.6s`), horizontal hit lens-flare streak, finite 6-frame backdrop camera shake (`.impact-shake-6f`, transform-only, off in Lite Mode / reduced motion), and a 2-second ember burst inside `DustCanvas.tsx`.

## 4. Single-Source Beat Sound Hooks (`src/lib/audio.ts`, `FrameBackdrop.tsx`)
- Added `onPlunge()` deep gravity bass swell and removed hardcoded frame triggers from `syncScroll`; `FrameBackdrop` fires `onPlunge`, `onLegacy`, `onHyperjump`, and `onImpact` strictly from `beats.ts`.

## 5. Returning-Visitor Fast Path (`SiteLoader.tsx`, `SiteHero.tsx`, `FrameBackdrop.tsx`)
- Persists `algorhythm_intro_seen_v1` in `sessionStorage` after the first reveal; subsequent visits in the same session run a `1.4s` ENTER reveal and skip the prologue hold.

## 6. Live Beat & Audio Debug Overlay (`AudioDebugOverlay.tsx`) & Brighter 4s Gallery (`GallerySection.tsx`)
- Upgraded `~` overlay with a **Beats** tab displaying current beat, displayed/target frames, limiter state (`FREE` / `RATE_CAPPED` / `DWELL_HOLD` / `SKIPPED`), dwell timer, live `minDwellMs`/`maxFrameRate` nudging, Reset, and **`Copy beats.ts`**, alongside the existing **Audio** tab.
- Gave `GallerySection.tsx` its own `155svh` sticky 4s runway with brighter, 100% opaque 800px WebP tiles.

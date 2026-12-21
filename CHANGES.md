# ALGORHYTHM 2027 — Part 3 Mobile Polish & v7 Portrait Crops Changelog

All changes are strictly scoped behind mobile conditions (`max-width: 820px` or `(pointer: coarse), (hover: none)`), leaving desktop/laptop visuals, framing, and performance 100% unchanged.

## 1. Mobile Legacy Card Rebuild (`src/components/site/LegacyInterlude.tsx`)
- Replaced narrow-collapsing/clipped portrait layers with centered full-width blocks (`w-full min-w-0 max-w-[min(92vw,520px)] mx-auto p-5`).
- Stacked `THE` / `LEGACY` / `CONTINUES.` sized at `clamp(24px, 7.4vw, 44px)` so the longest word stays `<= 84vw` across `320px–412px`, animating `letter-spacing` from `0.2em` to `0.02em`.
- Strictly sequenced one text layer at a time (zero overlap): `2026 · THE STAR WARS EDITION` -> stacked Title -> `2027 · DEEP SPACE` -> balanced `16px` sub-line -> 3 `15px` crawl lines shown individually.

## 2. Grey-Smear Immunity & Phone Pacing (`src/components/site/FrameBackdrop.tsx`)
- Validated `Content-Type: image/*`, blob size, and `bitmap.width/height >= 16` before storing frames in both the Web Worker and fallback path.
- Never clears the canvas or draws partial/detached bitmaps: holds `lastDrawnBitmap` cleanly when the target frame is still decoding within 24 frames, with 8 permanent keyframes as anchor-jump fallback (`+40 / -15` directional prefetch, `<= 60` decoded cap).
- Restored phone-only per-rAF jump cap (`<= 2.2` frames/rAF) so fast thumb flicks glide without smears.
- Reduced beat `minDwellMs` by `15%` (`0.85x`) on phones while preserving each beat's `maxFrameRate` speed limiter; desktop unchanged.

## 3. Zero Milky Bands & Crisp Mobile Scrims (`src/index.css`, `SiteHero.tsx`, `AboutSection.tsx`, `ScheduleSection.tsx`, `FactionsSection.tsx`, `FaqSection.tsx`)
- Hard-disabled full-screen blend layers (`.film-grain`, `.beat-warm-glow`, `.torch-specular-glow`) on `<= 820px` so mobile GPUs keep pure `#050505` blacks with zero milky grey bands.
- Tuned `.local-text-scrim::before` on phones to hit `rgba(5,5,5,0)` at `92%` of `closest-side` with `inset: -14% -6%` (no vertical clipping edges).
- Added `.local-text-scrim` + `.cinema-legible` behind the hero bottom info line (`28 JANUARY 2027 · 09:00 IST · 08 ARENAS`) and confirmed `16px` mobile body copy across About, Factions, Manifest, Dossier, and FAQ.

## 4. Scoped Sticky Mobile `REGISTER` Pill & Zero Stuck Cursor Dot (`SiteNav.tsx`, `motion-cursor.tsx`, `src/index.css`)
- Sticky mobile `REGISTER` pill now displays ONLY in cinematic sections (after hero through window + Manifest), automatically hiding via `IntersectionObserver` in `#factions`, `#events`, `#faq`, `#committee`, and `#contact`, plus whenever any sheet, Bridge console, or keyboard is open, and unmounting cleanly via `AnimatePresence`.
- Added `padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px))` to every `.mobile-section-safe` section on phones (`<= 820px`).
- `CursorStage` (`motion-cursor.tsx`) now refuses to mount cursor ring/dot DOM nodes on `(pointer: coarse)`, `(hover: none)`, `<= 820px`, or whenever valid mouse coordinates do not yet exist — eliminating any stuck dark dot.

## 5. Mobile Poster Arc Fit (`EventsSection.tsx`, `src/index.css`)
- Reserved top nav clearance (`74px + safe-area`) and `112px + safe-area` at the bottom (`.mobile-poster-section`).
- Centered active poster capped at `max-h-[46svh]` and `w-[66vw]`, with `px-[17vw] gap-[1.5vw]` giving `~10vw` peeking neighbors at `scale(0.82)` and `opacity: 0.45`, followed by caption and `44px` `OPEN DOSSIER` / `REGISTER` buttons cleanly above the bottom edge on `375x667` and `360x800`.

## 6. Calibrated `v7` Portrait Crops (`src/config/media.ts`, `src/lib/frames.ts`, `index.html`)
- Bumped `VERSION` to `v7` for `portrait` and `portraitLite` (`/frames-film-portrait/v7/`, `/frames-film-portrait-lite/v7/`) with `legacy` `focusX: 0.35` (capital ship nose stays in frame) and `hyperjump` `focusX: 0.46`, while keeping desktop pinned to `/frames-film/v6/` untouched.

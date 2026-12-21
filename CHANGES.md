# ALGORHYTHM 2027 — Targeted Sync Repair Changelog (Parts 1 & 2)

## Summary of Fix
Removed time-based frame throttling by default (`BEAT_LIMITER_MODE = "off"` in `src/config/beats.ts`) so `displayedFrame` always tracks the scroll target in lockstep with the section on screen, moved cinematic beat timing to scroll runway heights (`RUNWAY_HEIGHTS`), gated every scroll-anchored section with `useFilmReady`, switched beat effects (sound cues, flashes, impact shockwave & embers) to frame-crossing detection so they still fire on 4000px/s flicks, and added a live Sync Meter + Scroll Simulator to the `~` debug overlay.

## Changed Files (Part 1 + Part 2)
- **`src/config/beats.ts`**: Added `BEAT_LIMITER_MODE: 'off' | 'lag-clamped'` (default `'off'`), `FILM_READY_GATING_ENABLED = true`, `MAX_LAG_FRAMES_DESKTOP = 10`, `MAX_LAG_FRAMES_MOBILE = 8`, `BEAT_EFFECT_COOLDOWN_MS = 1500`, `RUNWAY_HEIGHTS`, `sectionId`/`flashFrame` per beat, and runtime mode switcher while preserving all existing exports.
- **`src/lib/frames.ts`**: Added sync telemetry (`lagFrames`, `lagSeconds`, `activeSectionId`, `footageSectionId`, `outOfSync`, `outOfSyncDurationMs`, `limiterMode`) with zero breaking export changes.
- **`src/lib/useFilmReady.ts`** *(new)*: Shared film-ready gating hook subscribing directly to `displayedFrame` telemetry (direct DOM `opacity`/`transform`/`pointer-events` writes, 0 React re-renders/frame, 2-frame hysteresis, 300ms in / 250ms out, content stays in DOM for SEO/a11y).
- **`src/components/site/FrameBackdrop.tsx`**: Restored pre-Part-2 easing when `BEAT_LIMITER_MODE === 'off'` (`0.10` damping in legacy/hyperjump, adaptive ease elsewhere), enforced hard `<= maxLagFrames` clamp in both scroll directions for `'lag-clamped'`, added crossing-based beat effect dispatcher (1.5s cooldown, resets above beat), and emitted live sync mismatch telemetry (`> 0.5s` raises `outOfSync`).
- **`src/components/site/AudioDebugOverlay.tsx`**: Added default **Sync (`~`)** tab with live lag readout, active vs footage section IDs, red `OUT OF SYNC` alert (`> 0.5s`), live `BEAT_LIMITER_MODE` toggle, and **Simulate Scroll** runner (`600` / `1500` / `4000 px/s`) with copyable JSON report.
- **`src/components/site/SiteExperience.tsx`, `src/demo.tsx`**: Wired calibrated `RUNWAY_HEIGHTS` (`plunge 250svh`, `horizon_line 110svh`, `legacy+hyperjump 450svh`, `window 195svh`, `impact 220svh`) while preserving every `data-frame-start/end` anchor and lazy-boot compatibility.
- **`AboutSection.tsx`, `FactionsSection.tsx`, `EventsSection.tsx`, `ScheduleSection.tsx`, `GallerySection.tsx`, `CommitteeSection.tsx`, `FaqSection.tsx`, `ContactSection.tsx`**: Wrapped UI blocks in `useFilmReady(start, end, 6)` and applied desktop sticky `RUNWAY_HEIGHTS` (`about 220svh`, `factions 250svh`, `poster_arc 330svh`, `manifest 195svh`, `gallery 220svh`, `credits 280svh`, `faq`/`contact` free). Modals (`Dossier`, `GalleryLightbox`, `SiteFooter`) remain outside the gated wrapper. Phone layouts untouched.

## Unchanged (Per Hard Rules)
Frame WebP files (`v6`/`v7`), FFmpeg export scripts, `VERSION`, `public/_headers`, `index.html`, `src/lib/audio.ts`, `SiteLoader.tsx`, `SiteNav.tsx`, `RegistrationSheet.tsx`, `BoardingPassModal.tsx`, `CinemaEffects.tsx`, `DustCanvas.tsx`, portrait crops, and mobile layouts.

## Regression Checklist
> Note: This sandbox has no headless Chrome/live browser runtime, so numerical sync math was verified via a 60fps kinematic simulation of `FrameBackdrop`'s exact equations at 1080p & 375x667 (`600` / `1500` / `4000 px/s`), and code paths were verified by static inspection. Items requiring live browser execution are marked `PENDING LOCAL VERIFY` with the exact verification step.

| Check | Status | Notes |
| --- | --- | --- |
| Scroll up & down through whole film (`600` / `1500` / `4000 px/s`) | **PASS (Simulated) / PENDING LOCAL VERIFY** | 60fps simulation at `1080p` & `375x667` recorded `0` OOS (`>0.5s`) events across all 3 speeds (`maxLag 7.40f` desktop, `8.00f` clamped / `11.44f` off mobile); relaxed beat times within `-1.9%..+2.8%` of contract. Run `~` -> **Simulate Scroll** locally to confirm. |
| `End` key bypass | **PASS (Static)** | `FrameBackdrop.tsx` retains `e.key === "End"` handler setting `skipUntilMs = now + 2500` and waking rAF. |
| Lite mode | **PASS (Static)** | `liteMode` preserves `0.35x` dwell / `>=36fps` in `lag-clamped`, `44`-bitmap cap, `portrait-lite/v7`, and disables shake/dust/beat overlays. |
| Reduced motion (`prefers-reduced-motion`) | **PASS (Static)** | `useFilmReady` sets `transition: none` & `translate3d(0,0,0)`; `FrameBackdrop` skips intro tween and impact shake. |
| Phone widths `375x667` & `360x800` | **PASS (Static) / PENDING LOCAL VERIFY** | Sticky runways gated to `md:` on tall sections (`About`, `Factions`, `Schedule`, `Committee`, `Events`) so Part 3 phone layouts and `mobile-poster-section` fit are untouched. |
| Audio cues fire once per beat (incl. fast flick) | **PASS (Static) / PENDING LOCAL VERIFY** | `processCrossedBeatEffects` fires `onPlunge`/`onLegacy`/`onHyperjump`/`onImpact` on crossing `startFrame`, enforces `1.5s` cooldown, and resets when `displayedFrame < startFrame - 2`. |
| Impact flash never exceeds `0.25s` pure white | **PASS (Static)** | `CinemaEffects.tsx` untouched (`80ms` rise, `<=120ms` orange-white peak, `400ms` soft decay). |
| Boarding Pass & Register chooser open | **PASS (Static) / PENDING LOCAL VERIFY** | `SiteExperience.tsx`, `SiteNav.tsx`, `ContactSection.tsx`, `RegistrationSheet.tsx`, `BoardingPassModal.tsx` exports/props unchanged. |
| Poster Arc dossier opens & closes | **PASS (Static) / PENDING LOCAL VERIFY** | Dossier `<AnimatePresence>` mounted outside `filmReadyRef` in `EventsSection.tsx`; swipe-down, Escape, backdrop click, and Close button intact. |
| No console errors | **PENDING LOCAL VERIFY** | Run `npm run build` + Chrome Incognito DevTools Console check after deploy. |
| No new long tasks `> 50ms` during scroll | **PASS (Static) / PENDING LOCAL VERIFY** | `useFilmReady` uses direct DOM `style` writes (0 React re-renders per scroll tick) and `FrameBackdrop` performs only O(15) beat crossing checks per rAF. Confirm in DevTools Performance panel (`4x CPU`). |

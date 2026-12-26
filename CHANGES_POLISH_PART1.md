# ALGORHYTHM 2027 — Robo Wars Declutter, Sync & Smoothness Polish (Part 1 of 2)

## What Changed (Portal-Scoped Only — Main Site Untouched)

1. **Balanced Typography & Zero Clipping (`portal-editorial.css`, `EventPortalPage.tsx`, `chapters/*`):**
   - Scaled down oversized display and body sizes for comfortable 1280×720 / 1366×768 laptop and phone reading:
     - Hero title: `clamp(42px, 5.2vw, 76px)` (down from `clamp(64px, 9vw, 160px)`)
     - Chapter titles: `clamp(26px, 2.7vw, 40px)` (down from `clamp(36px, 3.6vw, 64px)`)
     - Body: `14px` phone / `15px` desktop; Table/list rows: `13–14px`; Hero stat values: `20–26px`.
   - Compacted `ArenaDiagram`, `BuildSpecsVisuals`, `MatchBracketVisual`, `JudgingVisuals`, and `ScheduleEntrySection` so every chapter fits cleanly inside one 720p viewport with **zero top-bar clipping** and **zero desktop inner scrollbars** (`md:overflow-hidden`).
   - Disabled `overviewWeighInGauge` by default so nothing collides with `VENUE · Ground 02` (flag remains toggleable in `src/config/portals.ts`).

2. **Smooth Opening Hook (`PortalEntryHook.tsx`):**
   - Waits for Frame 1 (`framesReady`, with 900ms fallback cap) before unlatching the steel shutters so the gate never opens onto a pitch-black screen.
   - Removed blur compositing from the shutters so the opening animation runs at locked 60fps.

3. **Instant Chapter Sync `01–07` & Zero Skipped Chapter 05 (`PortalBackdrop.tsx`, `src/config/portals.ts`):**
   - Turned `chapterTitleCards` OFF by default so full-screen title cards never interrupt reading or overlap old text (flag remains available in `src/config/portals.ts`).
   - Driven active chapter transitions directly from the scroll probe (`sy + vh * 0.48`) against contiguous runways (`115–130svh`), guaranteeing `01 → 02 → 03 → 04 → 05 → 06 → 07` trigger in exact order with zero skips.

4. **GPU & Frame-Pacing Optimization (`EventPortalPage.tsx`, `PortalBackdrop.tsx`, `src/config/portals.ts`):**
   - Removed `backdrop-blur` from the fixed portal header, bottom bar, and entry shutters (eliminates expensive per-frame Gaussian blur over live `<canvas>`).
   - Disabled `overviewSparkCanvas` by default (stops a second full-screen canvas loop competing with the video canvas).
   - Capped canvas DPR at `1.5` desktop / `1.25` touch and tightened lerp (`0.14–0.24`) + subtle brightness lift (`1.18`) for dark v1 frames until Part 2 swaps in brighter robotics footage.

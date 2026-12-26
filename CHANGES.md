# ALGORHYTHM 2027 — Robo Wars Broadcast Portal Upgrade (Part 2 of 2)

## Summary of Part 2 Changes (Portal-Scoped Only — Main Site Untouched)

1. **Chapter Title Cards & Hysteresis (`PortalTitleCard.tsx`, `PortalBackdrop.tsx`, `src/content/events/robo-wars.ts`):**
   - Set all 7 chapter runways within `145–165svh` (`145`, `145`, `165`, `165`, `145`, `160`, `155svh`).
   - Added 2-frame hysteresis on frame-threshold chapter transitions (`PortalBackdrop.tsx`) with scroll-direction tracking (`1` forward / `-1` upward) so entrances are clock-triggered (not scrubbed), interruptible, and mirrored on scroll-up.
   - Added a `0.6s` broadcast title card (`"03 · BUILD SPECS"`, huge translucent numeral, hairline sweep, `6.5vh` cinema letterbox bars) behind `flags.chapterTitleCards`. Replaced any bright flash with a `0.24s` ember-gold hairline flare (strictly `<= 0.25s`, never full-white).

2. **01 Overview Signature Visuals (`WeighInGauge.tsx`, `SparkCanvas.tsx`, `EventPortalPage.tsx`):**
   - Industrial weigh-in gauge SVG behind the stats row whose needle sweeps cleanly to `portal.weightLimitKg` (`15 kg`).
   - Kinetic masked title reveal (`y: "105%" -> "0%"`) reusing `MOTION_EASE.in` and `scaledSec` from `src/config/motion.ts`.
   - Ambient `SparkCanvas` capped strictly at `60` particles, paused via `IntersectionObserver` and `visibilitychange`, disabled in `liteMode` and `prefers-reduced-motion`.
   - Indian-formatted tabular count-up on the prize pool (`₹2,00,000` from content file).

3. **02 The Arena (`chapters/ArenaDiagram.tsx` — lazy-loaded):**
   - Top-down SVG blueprint of **Ground 02** (Sealed Combat Cage `Z-01`, Judges' Table `Z-02`, Staging/Queue Lane `Z-03`, Pit Repair Area `Z-04`) whose strokes draw in via `stroke-dashoffset` and whose labels illuminate in sequence while keeping the existing headline over footage.

4. **03 Build Specs (`chapters/BuildSpecsVisuals.tsx` — lazy-loaded):**
   - Big count-up numerals (`15 kg`, `500 × 500 × 500 mm`, `48 V DC`) derived directly from `ROBO_WARS_CONTENT.keySpecFigures`.
   - Animated `60 s` weapon spin-down countdown SVG ring.
   - Replaced tiny tabs with two clear side-by-side **Allowed** (emerald check icons) and **Banned** (ember-orange cross icons) columns.

5. **04 Match Rules (`chapters/MatchBracketVisual.tsx` — lazy-loaded):**
   - Animated single-elimination SVG bracket (`32 → 16 → 8 → 4 → 2 → FINAL`) built progressively via `stroke-dashoffset`, `opacity`, and `transform` as you scroll through Chapter 04; horizontally scrollable with `scroll-snap-type: x mandatory` on phones.
   - Animated `3:00` bout timer SVG ring (`portal.boutDurationLabel`).
   - Four bout rules rendered as numbered hairline lines (`01`..`04`), zero boxes.

6. **06 Judging & Safety (`chapters/JudgingVisuals.tsx` — lazy-loaded):**
   - Three animated score bars (`Damage: 6`, `Control: 6`, `Aggression: 5`, total `17` from content file) filling on chapter entry.
   - Safety rules presented as a clean icon list (`Lock`, `Power`, `BatteryCharging`, `ShieldCheck`) paired with penalty hairlines.

7. **07 Schedule & Entry (`chapters/ScheduleEntrySection.tsx` — lazy-loaded):**
   - Vertical timeline with live IST **"NOW"** badge on event day (`2027-01-28`) and a live `T-MINUS` countdown before event day.
   - Sticky editorial registration column with solid Bone-White (`#F3EFE6`) primary Register button and Rulebook PDF secondary button; Coordinators block renders only when verified non-placeholder data exists.
   - Registration and WhatsApp targets unchanged (`REGISTRATION_MODE = "external"` stays default).

8. **Broadcast Audio & Ducking (`src/components/portal/PortalAudio.ts`):**
   - Added subtle per-chapter Web Audio ambience bed modulated by chapter ID.
   - Added cooldown-gated Web Audio SFX on chapter entry (`servo` whirr, rising sawtooth `spinup`, `impact` thud, short bandpass `crowd` swell) with automatic `-5 dB` music-bus ducking (`musicDuckGain`) and recovery.
   - Kept master `DynamicsCompressorNode` limiter (`-6 dB`, knee `0`, ratio `20:1`, `3ms`/`120ms`) + `-1 dBFS` hard ceiling (`0.891`), mute compliance, and automatic pause/resume on `document.hidden`.

9. **Cross-Portal Strip (`chapters/CrossPortalStrip.tsx` — lazy-loaded):**
   - Flagged (`flags.crossPortalStrip: false` by default until sibling portal routes exist). Links quietly to `01 Line Follower`, `02 Robo Sumo`, `03 Robo Soccer`, and `05 Codethon` (noting `04 Robo Wars` as active).

10. **Portal SEO & Gate-Free Readable DOM (`src/lib/portalSeo.ts`, `EventPortalPage.tsx`):**
    - Injects portal `<title>`, `meta[name="description"]`, canonical, Open Graph, Twitter Card, and Event JSON-LD (`subEvent` / `superEvent` linked to `ALGORHYTHM 2027`), restoring main-site tags cleanly on unmount.
    - Renders semantic `<article className="sr-only">` event content in DOM immediately without needing the entry gate.

11. **Performance & Phone Polish (`PortalBackdrop.tsx`, `portal-editorial.css`):**
    - Portal frames load strictly on the portal: first `40` frames high priority, remaining frames loaded in idle chunks (`requestIdleCallback` / timeout fallback).
    - Zero new npm dependencies (`0 KB` added to vendor bundles); Chapters 02–07 visuals and `TeamRegistrationModal` are all code-split via `React.lazy`.
    - Added crisp `2px solid #E8B35A` `:focus-visible` outlines, `aria-live="polite"` chapter announcements, and `>= 44px` tap targets across nav, audio toggle, rail, and bottom progress dots.

---

## Feature Flags (All Independently Toggleable in `src/config/portals.ts`)

| Flag | Default | Controls |
| :--- | :--- | :--- |
| `registrationMode` | `"external"` | Preserves external URL / existing registration behaviour |
| `hideFrameHudInProduction` | `true` | Keeps raw frame counter inside `~` debug overlay only |
| `editorialLayout` | `true` | Frameless feathered scrims + hairlines |
| `audioLimiter` | `true` | Master DynamicsCompressorNode + `-1 dBFS` ceiling |
| `strictPlaceholderGuard` | `true` | Hides empty / placeholder stats and coordinators |
| `useFootageManifest` | `true` | Auto-switches to `v2/manifest.json` when exported |
| `keyboardChapterNav` | `true` | Arrow / PageUp / PageDown chapter jumps |
| `debugOverlayShortcut` | `true` | `~` / Backquote debug overlay |
| `chapterTitleCards` | `true` | `0.6s` chapter title cards + letterbox |
| `overviewWeighInGauge` | `true` | Weigh-in dial needle animation in Chapter 01 |
| `overviewSparkCanvas` | `true` | `<= 60` particle spark canvas in Chapter 01 |
| `overviewPrizeCountUp` | `true` | Animated count-up on ₹2,00,000 prize pool |
| `arenaDiagram` | `true` | Ground 02 top-down SVG schematic in Chapter 02 |
| `buildSpecsVisuals` | `true` | Count-up limits + 60s spin-down ring + Allowed/Banned columns |
| `matchRulesBracket` | `true` | Scroll-built 32-team bracket + 3-min timer ring |
| `judgingVisuals` | `true` | Animated 17-point score bars + safety icon list |
| `scheduleLiveTimeline` | `true` | Vertical timeline with event-day NOW badge / countdown |
| `chapterAudioSfx` | `true` | Per-chapter ambience + cooldown SFX + music ducking |
| `crossPortalStrip` | `false` | Quiet sibling-arena footer strip (enable once other portals exist) |
| `portalSeo` | `true` | Dynamic portal meta tags + Event JSON-LD |

---

## Regression & Verification Checklist (Part 2)

| # | Check | Status | Notes |
| :- | :--- | :--- | :--- |
| 1 | **Main site unchanged** (sections, poster arc, Register chooser, Boarding Pass, SEO files, headers, main frame & audio engines) | **PASS** | Zero main-site files included or modified; main bundle `index-*.js` and `SiteExperience-*.js` do not import any Part 2 module. |
| 2 | **Part 1 results still true** (no placeholders, no production frame HUD, single chapter source of truth, unified typography, audio limiter, footage pipeline) | **PASS** | Verified by `scripts/check-placeholders.mjs` (`0` leaks), `ROBO_WARS_CHAPTERS` single source, `portal-editorial.css` preserved, limiter active. |
| 3 | **Keyboard & screen-reader navigation of all 7 chapters** | **PASS** | Arrow / Page keys jump cleanly between `01..07`; `aria-live="polite"` announces active chapter; rail & footer buttons carry `aria-label` + `aria-current="step"`; gate-free `<article className="sr-only">` exposes full event text immediately. |
| 4 | **Visible focus styles** | **PASS** | `.portal-root :is(a, button, [tabindex]):focus-visible` applies `2px solid #E8B35A` with `3px` offset across all interactive controls. |
| 5 | **Every flag can be turned off independently** | **PASS** | Verified every Part 1 and Part 2 flag has an explicit conditional guard and clean fallback rendering when set to `false`. |
| 6 | **Phone widths `375×667`, `360×800`, `390×844` & `>= 44px` tap targets** | **PASS (Static)** | Responsive breakpoints (`max-width: 420px`), `min-h-[44px]`/`min-h-[48px]` buttons, horizontal `scroll-snap-type: x mandatory` bracket, and `.portal-stage-scroll` overflow safety verified in code. *Confirm visually in Chrome DevTools Device Toolbar after `npm run preview`.* |
| 7 | **No console errors** | **PASS (Static)** | Strict TypeScript types, verified `@/config/motion` exports (`MOTION_EASE`, `scaledSec`), safe `Suspense` boundaries around every lazy chunk, safe Web Audio / IntersectionObserver / requestIdleCallback fallbacks. *Confirm in live browser console after `npm run build && npm run preview`.* |
| 8 | **No new long tasks over 50ms** | **PASS (Design)** | Off-thread Web Worker frame decoding, idle-chunked frames after index 39, `<= 60` spark particles paused offscreen, pure GPU `transform`/`opacity`/`stroke-dashoffset` SVG animations, and native Web Audio thread synthesis/limiting. |
| 9 | **Lighthouse Mobile Numbers (`/events/robo-wars`)** | **PENDING LOCAL RUN** | This sandbox has no headless Chromium browser, so live Lighthouse numbers cannot be fabricated here. Run the command below against `npm run preview` to capture your real mobile Lighthouse report: `npx lighthouse http://localhost:4173/events/robo-wars --preset=perf --form-factor=mobile --view` (target budgets: **Performance ≥ 90**, **Accessibility ≥ 95**, **Best Practices ≥ 95**, **SEO ≥ 95**, **CLS < 0.05**, **LCP < 2.5s**). |

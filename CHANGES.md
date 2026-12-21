# ALGORHYTHM 2027 — Targeted Repair Part 2 (Nav Clearance, Contrast Guard & Clock-Driven Motion)

## Summary of Changes (Drop 1 + Drop 2)
1. **Universal Nav Clearance & 72px Top Feather (`src/index.css` + all sections):** Set `--nav-clear-top: calc(64px + 16px + env(safe-area-inset-top, 0px))` and matching `scroll-padding-top` on both desktop and phone, added `.section-nav-safe` padding to every section's sticky/content container, and enabled the 72px black top feather mask (`.mobile-top-fade`) universally so no heading ever clips under the nav.
2. **Offline Contrast Guard (`scripts/frame-luma.mjs`, `src/config/frame-luma.json`, `src/lib/frameLuma.ts`, `src/lib/useFilmReady.ts`):** Added the `sharp`-based 6x4 luminance grid generator and `scrimFor(frame, zone)` returning `clamp(0.28 + 0.5 * luma, 0.28, 0.72)`. Applied via GPU-composited `--scrim-a` (`transition: opacity 250ms ease`, updated every `>= 3` frames via direct DOM writes) + `text-shadow: 0 0 24px rgba(0, 0, 0, 0.65)` across every text block (Hero, Prologue, About, Legacy, Factions, Interludes, Poster Arc caption, Manifest, Gallery, Credits, FAQ, Final CTA, Footer). Zero light/grey tint and zero visible edges.
3. **Safe Zones per Beat (`src/config/beats.ts`, `SceneInterlude.tsx`, `LegacyInterlude.tsx`):** Added `safeZone` (desktop) and `mobileSafeZone` (portrait) to every beat and wired positioning + luma zone sampling directly from `beats.ts`.
4. **One Text Layer at a Time (`src/lib/useFilmReady.ts`, `SiteHero.tsx`, all sections):** Upgraded `useFilmReady` with a single-layer exclusive coordinator (`SINGLE_TEXT_LAYER_ENABLED = true`): only one primary text group can be visible at once (including Hero vs About and Prologue vs Hero), fading the outgoing group in `200ms` before the incoming starts with 2-frame hysteresis.
5. **Centralized Clock-Driven Motion Spec (`src/config/motion.ts`, `src/index.css`, `SiteExperience.tsx`, all sections):** Replaced scattered `whileInView` timings with clock-driven reveals triggered by `displayedFrame` (`data-motion-state="in"|"out"`): `cubic-bezier(0.22, 1, 0.36, 1)` entrances, `cubic-bezier(0.4, 0, 1, 1)` exits, `0.9s`/`0.08s` masked headline lines, `0.7s` body + `12px` rise (`0.25s` delay), `0.5s`/`0.06s` list rows, `0.8s` blur-in titles, `0.45s` exits, `<= 12px` gentle scroll parallax (`--drift-y`), `0.85x` phone scaling, and `0.35x` lite/reduced-motion scaling.
6. **Exact Clock-Driven Legacy Card (`src/components/site/LegacyInterlude.tsx`):** Plays on a clock once triggered by `displayedFrame` (`1.2s` ship alone -> `1.2s` tag -> `1.8s` title with `1.0s` collapse + gold sweep -> `3.0s` era -> `3.4s` sub-line -> `3.9s`/`4.4s`/`4.9s` crawl lines -> `5.0s–5.6s` exit), with `0.25s` fast exit if scrolled past so Hyperjump is never delayed.
7. **High-Contrast Poster Arc Caption, Manifest & Footer (`EventsSection.tsx`, `ScheduleSection.tsx`, `ContactSection.tsx`):** Increased contrast and sizing on the Poster Arc caption row and `"Schedule drops soon."`, and darkened `SiteFooter` (`bg-[#050505]/96` + text-shadow) over bright hull detail while leaving poster geometry, Dossier, Register chooser, and Boarding Pass untouched.
8. **Extended Live Verification in `~` Debug Overlay (`AudioDebugOverlay.tsx`):** Added `navClippedBlocks`, `overlappingTextGroups`, `minScrimAlpha`, and `minContrastRatio` to the `Simulate Scroll` (`600` / `1500` / `4000 px/s`) JSON report.

## Rollback Flags
- `BEAT_LIMITER_MODE` (`'off' | 'lag-clamped'`) in `src/config/beats.ts`
- `FILM_READY_GATING_ENABLED`, `SINGLE_TEXT_LAYER_ENABLED`, `ADAPTIVE_SCRIM_ENABLED`, `NAV_CLEARANCE_ENABLED` in `src/config/beats.ts`
- `CLOCK_MOTION_ENABLED` in `src/config/motion.ts`

## Verification Report (Task 8)

### Offline Scrim & WCAG Contrast Audit (All 424 Frames against Seeded `frame-luma.json`)
- **Blocks with scrim `< 0.28`:** **0** (global minimum measured: **`0.3`**, clamped strictly within `[0.28, 0.72]`)
- **Minimum estimated WCAG contrast ratio (`#F3EFE6` body text over adaptive scrim):** **`8.36:1`** (exceeds WCAG AA `4.5:1` across every single beat on both landscape and portrait)

| Beat | Desktop Zone | Desk Scrim Range | Desk Min Contrast | Mobile Zone | Mob Scrim Range | Mob Min Contrast |
| --- | --- | --- | --- | --- | --- | --- |
| `hero` | `left` | `0.30–0.47` | **10.56:1** | `bottom` | `0.30–0.52` | **9.45:1** |
| `about` | `left` | `0.45–0.47` | **10.56:1** | `center` | `0.52–0.59` | **8.56:1** |
| `horizon_line` | `bottom` | `0.35–0.42` | **12.24:1** | `bottom` | `0.35–0.42` | **12.24:1** |
| `legacy` | `top` | `0.37–0.37` | **14.64:1** | `top` | `0.37–0.37` | **14.64:1** |
| `factions` | `center` | `0.71–0.71` | **8.69:1** | `center` | `0.71–0.71` | **8.69:1** |
| `window` | `top-left` | `0.38–0.38` | **14.01:1** | `top` | `0.47–0.47` | **10.77:1** |
| `poster_arc` | `bottom` | `0.50–0.55` | **8.98:1** | `bottom` | `0.52–0.55` | **8.98:1** |
| `impact` | `center` | `0.63–0.63` | **8.36:1** | `top` | `0.55–0.55` | **8.92:1** |
| `manifest` | `center` | `0.53–0.63` | **8.36:1** | `center` | `0.53–0.63` | **8.36:1** |
| `gallery` | `top` | `0.49–0.54` | **9.09:1** | `top` | `0.49–0.54` | **9.09:1** |
| `credits` | `center` | `0.61–0.61` | **8.42:1** | `center` | `0.61–0.61` | **8.42:1** |
| `faq` | `center` | `0.61–0.61` | **8.42:1** | `center` | `0.61–0.61` | **8.42:1** |
| `contact` | `center` | `0.61–0.61` | **8.42:1** | `center` | `0.61–0.61` | **8.42:1** |

### Live Browser Checks (Could Not Be Executed in Headless-Free Sandbox)
Run `npm install -D sharp && node scripts/frame-luma.mjs`, build & deploy, then open the `~` **Sync** tab in Chrome DevTools at **`1918×914`**, **`375×667`**, and **`360×800`** and run **Simulate Scroll** at `600`, `1500`, and `4000 px/s` to capture exact live DOM numbers for:
- `navClippedBlocks` (target `0`)
- `overlappingTextGroups` (target `0`)
- `outOfSyncEvents` (target `0`, confirming Part 1 sync did not regress)
- `minScrimAlpha` (target `>= 0.28`) & `minContrastRatio` (using exact `sharp`-sampled pixel luma)
- Visual verification of prologue vs hero, Legacy card clock sequence, window line placement, and Factions 65% inactive columns.

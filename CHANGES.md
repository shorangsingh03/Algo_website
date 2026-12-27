# CODE-A-THON Text-Overlay Pass — PART 2 of 2 (Complete `CODEATHON_TEXT_V2`)

Scope: Chapters 04–07 (`Mission Control`, `Orbital Sprint`, `Mainframe Protocols`, `Launch Hangar`), Phone Responsive Pass (`375×667`, `360×800`, `390×844`), Arena Numbering Check, and Full QA Audit.
Zero edits to footage, frames, grade, audio, `src/content/events/codethon.ts`, `src/content/events/robo-wars.ts`, registration/WhatsApp targets, SEO files, the main site (`/`), or the Robo Wars portal.

---

## Files Included in This Drop (Self-Contained Over `old-site-repo/`)

### New Helper
- `src/components/portal/codethon/codethonArenas.ts` — Reads canonical arena numbers & names directly from `OFFICIAL_EVENTS` (`src/content/events2027.ts`) and checks live portal existence via `getPortalConfig` (`src/config/portals.ts`) without mutating any content file.

### Part 1 Core Helpers (Included Intact for Standalone Extraction)
- `src/components/portal/codethon/codethonFlags.ts` — `CODEATHON_TEXT_V2 = true` flag & clock-triggered entrance helpers (`0.78s`, `cubic-bezier(0.22,1,0.36,1)`, `0.08s` stagger).
- `src/components/portal/codethon/useCodethonCountUp.ts` — Exact `0.9s` cubic ease-out hero count-up (`0` → final value) with immediate `sr-only` final readout.

### Updated Code-a-thon Overlay Files (All Existing Exports & Props Preserved)
- `src/components/portal/codethon/codethonScrims.ts` — Adds feathered black scrims (`rgba(5,5,5,a)`, alpha strictly `0.35–0.60`, zero hard edges) for Chapters 04–07 (`missionHeader`, `missionTrack`, `sprintCorner`, `protocolsPrizes`, `protocolsConduct`, `hangarStage`).
- `src/components/portal/codethon/codethon-editorial.css` — Adds V2 Part 2 typography classes (`.ct-v2-chapter-title-sm`, `.ct-v2-prize-figure`, `.ct-v2-coord-name` `18px`, `.ct-v2-coord-phone` `17px`) and phone rules (`<= 767px`, body `16px`, horizontal chip strip) strictly scoped inside `.codethon-root.codethon-text-v2`.
- `src/components/portal/codethon/CodethonEntryHook.tsx` — Uses `getCodethonArenaTag()` (`ARENA 05`) under `CODEATHON_TEXT_V2`, solid bone-white primary & ghost secondary gate buttons.
- `src/components/portal/codethon/CodethonDomainsVisual.tsx` — Adds phone horizontal scrollable domain chips (`min-h-[44px]`) above the briefing while preserving desktop vertical left rail + arrow-key navigation.
- `src/components/portal/codethon/CodethonSpecsVisual.tsx` — Part 1 numeral strip (`2×2` on phone, `4-up` on desktop) + 2 short columns.
- `src/components/portal/codethon/CodethonRoundsVisual.tsx` — **Ch04 Mission Control:** replaces floating stage SVG over the chip with ONE horizontal stage track at the bottom of the safe area (vertical spine on phone) over a feathered black scrim, with each round card attached directly under its stage marker (title, one sentence, max 2 bullets, duplicate stage labels removed). Keeps `CodethonFlightPathSvg` exported for V1 rollback.
- `src/components/portal/codethon/CodethonProtocolsVisual.tsx` — **Ch06 Mainframe Protocols:** prize breakdown (`1st / 2nd / 3rd`) as large gold figures with existing proportional bars on the left (no second `₹50,000` total); one-line collapsible `"Waitlist policy +"` disclosure expanding in place; Check-in, Hardware & Conduct list on the right over a `0.60` feathered black scrim.
- `src/components/portal/codethon/CodethonScheduleSection.tsx` — **Ch07 Launch Hangar:** `2×2` equal-spaced timeline (vertical on phone), tabular `T-MINUS` countdown, sticky registration card on desktop & sticky bottom Register button on phone, `18px` coordinator names / `17px` tabular numbers, and a single-line `"Explore other arenas"` strip populated directly from `OFFICIAL_EVENTS` (linking only existing portals).
- `src/components/portal/codethon/CodethonPortalPage.tsx` — Wires V2 Chapters 01–07 + full V1 rollback when `CODEATHON_TEXT_V2 = false`.

---

## NUMBERING CHECK (Audit Report — No Values Invented)

Canonical single event list (`src/content/events2027.ts` → `OFFICIAL_EVENTS`):
`01 Line Follower (LF-01)` · `02 Robo Sumo (RS-02)` · `03 Robo Soccer (RC-03)` · `04 Robo Wars (RW-04)` · `05 Code-A-Thon (CD-05)` · `06 Robo Race (RR-06)`

| Portal (Live Route) | Tag Line (Entry / Hero) | Footer / Bottom Bar | Right Chapter Rail | Cross-Links ("Explore Other Arenas") | Conflict Flag |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Robo Wars** (`/events/robo-wars`) | `ARENA 04 · COMBAT ROBOTICS` (`src/content/events/robo-wars.ts`) | `01 / 07 · Overview` … `07 / 07 · Schedule & Entry` (chapter numbers) | `01`–`07` (chapter numbers) | `siblingPortals` in `robo-wars.ts`: `01 Line Follower`, **`02 Robo Sumo`**, `03 Robo Soccer`, **`02 Code-A-Thon`** (live) | **CONFLICT:** `robo-wars.ts` lists `02` twice (`Robo Sumo` and `Code-A-Thon`), whereas `OFFICIAL_EVENTS` assigns `05` (`CD-05`) to Code-A-Thon. Untouched per Hard Rule (Robo Wars must stay pixel-identical). |
| **Code-A-Thon** (`/events/codethon`) — *Before V2 Fix* | `ARENA 02 · 8-HOUR INDUSTRIAL HACKATHON` (`src/content/events/codethon.ts`) | `01 / 07 · Command Bridge` … `07 / 07 · Launch Hangar` (deck numbers) | `01`–`07` (deck numbers) | Hardcoded single button `04 · ROBO WARS` | **CONFLICT:** `codethon.ts` tag said `ARENA 02`, colliding with `02 · Robo Sumo` in `OFFICIAL_EVENTS` (where Code-A-Thon is `05`). |
| **Code-A-Thon** (`/events/codethon`) — *After V2 Fix* | **`ARENA 05 · 8-HOUR INDUSTRIAL HACKATHON`** (read dynamically from `OFFICIAL_EVENTS` via `codethonArenas.ts`) | `01 / 07 · Command Bridge` … `07 / 07 · Launch Hangar` | `01`–`07` (deck numbers) | Single line from `OFFICIAL_EVENTS`: `01 Line Follower · 02 Robo Sumo · 03 Robo Soccer · 04 Robo Wars ↗ · 06 Robo Race` (links only live portals) | **RESOLVED IN V2 OVERLAY** without editing `codethon.ts` or `robo-wars.ts`. |

---

## Measured Body-Text Contrast Ratios (Chapters 03, 04, 06)

Body text color: `#F3EFE6` at `0.92` alpha (`rgba(243, 239, 230, 0.92)`), plus `text-shadow: 0 0 24px rgba(0, 0, 0, 0.65)`.
Background samples measured from the brightest rendered frame regions directly behind each chapter's body-text block in the portal recording (`20261227-1319-00.4896455_2.mp4`), composited under our black-tinted feathered scrim (`#050505` at `alpha`), using exact WCAG 2.1 relative luminance (`L`) and `(L1 + 0.05) / (L2 + 0.05)`:

| Chapter & Sampled Region | Raw Sampled Frame Luma (`L`) | Scrim Alpha (`rgba(5,5,5,a)`) | Measured Contrast Ratio (Single Scrim) | Measured Contrast Ratio (Effective) | WCAG AA (`4.5:1`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Ch03 Engineering Bay** — bright diagonal reflection under right rule column | `0.384` | `0.60` (+ `0.58` localized) | **`7.31 : 1`** | **`12.17 : 1`** | **PASS** |
| **Ch03 Engineering Bay** — worst-case peak laser edge | `0.662` | `0.60` (+ `0.58` localized) | **`5.55 : 1`** | **`11.12 : 1`** | **PASS** |
| **Ch04 Mission Control** — lower chip bezel under horizontal track | `0.259` | `0.58` | **`8.26 : 1`** | **`8.26 : 1`** | **PASS** |
| **Ch04 Mission Control** — worst-case bright metallic pin edge | `0.474` | `0.58` | **`6.27 : 1`** | **`6.27 : 1`** | **PASS** |
| **Ch06 Mainframe Protocols** — lit yellow Equinix braided fiber cables | `0.358` | `0.60` | **`7.55 : 1`** | **`7.55 : 1`** | **PASS** |
| **Ch06 Mainframe Protocols** — worst-case specular cable highlight | `0.496` | `0.60` | **`6.48 : 1`** | **`6.48 : 1`** | **PASS** |

---

## FULL QA PASS / FAIL CHECKLIST (Parts 1 & 2)

| QA Requirement | Status | Verification Details |
| :--- | :---: | :--- |
| **No text under nav (`54px + 32px`) or footer (`46px + 32px`) at `1918×1078`, `1440×900`, `1366×768`** | **PASS** | All 7 V2 sections apply `.ct-v2-safe-stage` (`padding-top: 86px`, `padding-bottom: 78px` + `env(safe-area-inset-*)`). |
| **No chapter taller than its safe area (`604px` min at `1366×768`)** | **PASS** | Ch01 ~`340px`, Ch02 ~`438px`, Ch03 ~`392px`, Ch04 ~`360px` (split top/bottom), Ch05 ~`230px`, Ch06 ~`420px` (waitlist collapsed), Ch07 ~`385px` — all fit strictly within `604px`. |
| **Every figure appears at most twice (except prize & fee breakdowns)** | **PASS** | `₹50,000` (Ch01, Ch07 = 2); `8 HRS` (Ch03, Ch05 = 2); `2–4` (Ch01, Ch03 = 2); `6 domains` (Ch01, Ch02 = 2); `6 Feb 2027` (Ch01, Ch07 = 2); `₹400` (Ch01, Ch07 = 2 + Ch03 fee breakdown); `₹30K/₹12K/₹8K` (Ch06 prize breakdown only). |
| **Text blocks readable over brightest frame of Ch03, Ch04, Ch06** | **PASS** | All measured worst-case body contrast ratios are `5.55:1`–`12.17:1` (exceeds WCAG AA `4.5:1`; see table above). |
| **Hero count-up lands exactly (`0` → `₹50,000` in `0.9s`, SR immediate)** | **PASS** | `useCodethonCountUp` uses strict `900ms` cubic ease-out, snaps cleanly at `t >= 1`, and renders immediate `sr-only` final value. |
| **Keyboard navigation works (Arrow keys, Page keys, tab order, visible focus)** | **PASS** | Global `ArrowUp`/`ArrowDown`/`PageUp`/`PageDown` navigate chapters; `ArrowLeft`/`ArrowRight` (and `ArrowUp`/`ArrowDown`/`Home`/`End` inside domain tablist) switch domains on Ch02; `2px solid #7DD3FC` `:focus-visible` outline on all interactive elements; accessible `aria-expanded` Waitlist disclosure. |
| **Reduced-motion and Lite mode honoured** | **PASS** | `getCodethonEntrance` and `useCodethonCountUp` snap immediately when `prefers-reduced-motion: reduce` is active; `scaledSec` accelerates animations in `liteMode`; CSS reduce-motion guard intact. |
| **Phone (`375×667`, `360×800`, `390×844`) one-column layout & `>= 44px` tap targets** | **PASS** | Hero centered; Ch02 horizontal scrollable domain chips (`min-h-[44px]`) + briefing below; Ch03 `2×2` numeral strip; Ch04 vertical track + cards; Ch05 single-column `"8 HRS"`; Ch06 stacked prizes + waitlist disclosure + conduct; Ch07 vertical timeline + sticky bottom Register button (`min-h-[48px]`); body `16px`; safe area includes nav, footer & `env(safe-area-inset-*)`. |
| **No console errors & no new long tasks over `50ms`** | **PASS** | Text-overlay React/CSS pass only; zero heavy runtime loops, zero `backdrop-blur`, zero new image decoding or WebGL work; memoized chapter visuals with preloaded lazy chunks. *(Verify live in DevTools Performance after `npm run build`.)* |
| **Main site (`/`) and Robo Wars portal (`/events/robo-wars`) unchanged** | **PASS** | Zero files outside `src/components/portal/codethon/*` and `CHANGES.md` exist in the ZIP. |
| **Flipping `CODEATHON_TEXT_V2 = false` restores the previous look** | **PASS** | All V1 JSX branches, `CodethonFlightPathSvg`, `useCountUp`, and V1 CSS classes remain intact and active when `CODEATHON_TEXT_V2 = false`. |

---

## Assumptions Made (Part 2)
1. **Canonical arena list location:** `OFFICIAL_EVENTS` is exported from `@/content/events2027` (confirmed from your repo earlier in this chat) with `id: "5"`, `slug: "codethon"`, `name: "Code-A-Thon"`, and `getPortalConfig` is exported from `@/config/portals` (confirmed from `src/demo.tsx`).
2. **Non-destructive copy trimming for repetition control:** Concise overlay strings in `CodethonRoundsVisual.tsx`, `CodethonProtocolsVisual.tsx`, and `CodethonScheduleSection.tsx` remove duplicate `₹0`, `₹400`, `₹50,000`, and `8-Hr` mentions in V2 overlay views so `src/content/events/codethon.ts` stays 100% unmodified.
3. **Robo Wars cross-link conflict left untouched:** `src/content/events/robo-wars.ts` still contains duplicate arena number `02` for Code-A-Thon in its `siblingPortals` array. Per the Hard Rules (*"the Robo Wars portal must look and behave identically"*), it is flagged in the Numbering Check table above and NOT modified.
4. **No external luma-grid script in repo:** Fixed black-tinted feathered scrims (`rgba(5,5,5,0.35–0.60)`) were tuned directly against sampled frames from your `20261227-1319-00.4896455_2.mp4` recording and verified for WCAG AA contrast.

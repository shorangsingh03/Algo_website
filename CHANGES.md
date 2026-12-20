# ALGORHYTHM 2027 — Upgrade Changelog

## A. Bug Fixes & Performance Engineering
1. **Nav & About Collision Fixed (`SiteNav.tsx`, `AboutSection.tsx`):** Header transitions to opaque `#050505/95` on scroll; About trimmed to 2 short editorial paragraphs + hairline specs with `pt-32` clearance.
2. **Legacy Intertitle Clarity Fixed (`SceneInterlude.tsx`):** Crisp fade-in, long 100% opaque readable hold over a dark radial vignette, clean fade-out; animates only `transform` and `opacity` (no heavy mobile CSS blur).
3. **Factions Ghosting & Contrast Fixed (`FactionsSection.tsx`):** Removed double-layer overlap, raised inactive contrast to `70%` (`>= 4.5:1`), added unmistakable `Selected` badge and `2px` accent bar.
4. **Zero Blank/Grey Flash Guarantee (`FrameBackdrop.tsx`):** Canvas paints `#050505` on resize, retains `lastDrawnBitmap`, searches outward for the nearest loaded bitmap, caps sliding GPU memory window at `36–56` bitmaps, pauses on `visibilitychange`, uses portrait frames for `width < 820px` or portrait orientation, and caps DPR at `1.5` mobile / `2.0` desktop.
5. **Lite Mode Auto-Detection (`factionContext.tsx`):** Auto-enables on `prefers-reduced-motion`, `saveData`, `deviceMemory <= 4`, or `hardwareConcurrency <= 4`; drops every second frame and disables grain, searchlight veil, letterbox bars, and impact shake.
6. **Code-Splitting & Fast Load (`demo.tsx`, `SiteLoader.tsx`, `EventsSection.tsx`, `GallerySection.tsx`):** Preloads first 60 frames at high priority behind the astrolabe and idle-streams the rest; lazy-loads `BoardingPassModal` + `qrcode`, `ConstellationMap`, and `GalleryLightbox`.
7. **Typography & Contrast (`index.css`, `index.html`):** Minimum `11px` mono, `15px` mobile body, tabular numerals on T-minus countdown, Plus Jakarta Sans 200/700 + Syne wordmark only + JetBrains Mono.
8. **Single Swappable Media Config (`src/config/media.ts`):** All frame sets, beat windows, and audio URLs live in one file.

## B. Signature Features
1. **Searchlight Mode (`CinemaEffects.tsx`):** ~8% ambient brightness outside a smooth RAF-driven radial torch (zero React re-renders), touch drag-to-reveal + first-view auto-sweep, toggleable in Bridge Nav.
2. **Curved CSS-3D Poster Cylinder + Full-Height Dossier (`EventsSection.tsx`, `ConstellationMap.tsx`):** Hover, drag, swipe, or arrow-key 3D poster arc; full-height `100dvh` slide-in dossier with internal scroll, rules, optional `rulebookUrl` download link, and lazy Constellations star-map toggle.
3. **Persistent Faction Memory (`factionContext.tsx`, `FactionsSection.tsx`):** Alliance / Empire / Neutral persisted in `localStorage` (`try/catch`), shifts site accent tint, filters events, and stamps Boarding Pass.
4. **Crew Boarding Pass Generator (`BoardingPassModal.tsx`):** Real scannable QR code (`qrcode`) to the selected event's registration form, live T-minus value, 900x1200 PNG export, and Web Share API on phones with download fallback.
5. **Spaceship Bridge Navigation (`SiteNav.tsx`):** Full-screen star-chart map (`M` shortcut), coordinate scramble-decode, sound/searchlight/lite toggles.
6. **Scroll-Driven Audio (`src/lib/audio.ts`):** Master score with Web Audio low-pass filter & gain modulation per act, synthesized SFX (ignition, hyperjump, impact, chirp), automatic `visibilitychange` pause.
7. **Auto-Rolling Film-Credits Finale + Partner Logo Row (`CommitteeSection.tsx`):** Credits roll gently into view above a dedicated 4-slot partner/sponsor monogram grid, leading into FAQ and "Claim your seat in orbit".
8. **Easter Egg Free-Look Mode (`FreeFlightEgg.tsx`):** Press `F` or type `"ignite"` on desktop for pointer-parallax inspection of the live current space frame.

## C. Deployment & Content
- Added `public/_headers`, `public/_redirects`, `.gitignore`, `ASSETS.md`, OG/Twitter meta tags, inline SVG favicon, and `<noscript>` fallback.
- Verified `28 January 2027, 09:00 IST` and consistent `ALGORHYTHM` spelling across all files.

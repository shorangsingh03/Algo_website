# ALGORHYTHM 2027 — Part 1 Visual Restoration & Desktop Polish Changelog

## 1. Deep Blacks & Baked Film Contrast Grade (`v6`)
- **`src/config/media.ts`, `src/lib/frames.ts`, `index.html`**: Bumped `VERSION` to `v6` with versioned folders for all three sets (`/frames-film/v6/`, `/frames-film-portrait/v6/`, `/frames-film-portrait-lite/v6/`). Disabled runtime `mix-blend-mode: screen` exposure lift (`liftColor: "transparent"`, `liftOpacity: 0`) so contrast is baked at FFmpeg export time with zero runtime black-level lift and zero changes to `FrameBackdrop.tsx` smoothness.
- **`src/components/site/CinemaEffects.tsx`, `src/index.css`**: Replaced `mix-blend-mode: screen` on torch and beat glow layers with `mix-blend-mode: soft-light` at `z-[2]`/`z-[3]` (strictly behind text, never lifting `#050505` black to grey, never forming a rectangle).

## 2. Edge-Free Black-Only Scrims
- **`src/index.css`**: Replaced `.local-text-scrim::before` with `radial-gradient(ellipse closest-side at 50% 50%, rgba(5,5,5,0.48) 0%, rgba(5,5,5,0.32) 48%, rgba(5,5,5,0.10) 76%, rgba(5,5,5,0) 100%)` + `isolation: isolate` + `inset: -15%`. Because `closest-side` hits `0` alpha before reaching the pseudo-element border, hard rectangular scrim edges are mathematically eliminated everywhere (Hero, About, Legacy, Factions, Window, Poster Arc, Manifest, Credits, FAQ, Contact).

## 3. One Text Layer at a Time & Duplicate-Text Fix
- **`src/components/site/SiteHero.tsx`**: Wrapped prologue and main hero in `<AnimatePresence mode="wait">` so the prologue completely exits and unmounts before the hero wordmark enters (fixes ghosting at 0:07.8). Removed the screen-blended `.beat-title-glow` overlay over the hero text.
- **`src/components/site/LegacyInterlude.tsx`, `src/index.css`**: Eliminated the duplicate sheen `<span>` that caused `"CONTINUES.N"` double letters; rebuilt using a single `<h2>` with `.legacy-single-sheen` (`background-clip: text` one-time gold sweep). Positioned desktop two-line `THE LEGACY` / `CONTINUES.` in the top 32% of the viewport clear of the capital ship, with `"2026 · THE STAR WARS EDITION"` above, `"2027 · DEEP SPACE"` below, and `18px` (`1.5` line-height) sub-line and 3 crawl lines revealed strictly one by one.

## 4. Legibility, Factions Flash Fade & Window Placement
- **`src/index.css`, `AboutSection.tsx`, `FaqSection.tsx`, `SiteNav.tsx`, `ContactSection.tsx`**: Enforced `>= 12px` desktop mono labels, `17–18px` desktop body copy, and removed `.torch-ui` dim masking from reading copy and About facts (`85%` label opacity / `100%` values).
- **`src/components/site/FactionsSection.tsx`**: Inactive faction columns now render at readable `65%` opacity, active faction at `100%` with a `2px` gold `#E8B35A` underline, and the whole Factions UI fades out cleanly (`duration-300`) before the hyperjump/window white flash (`frame >= 211`).
- **`src/components/site/SceneInterlude.tsx`, `src/demo.tsx`**: Added `desktopPosition="top-left"` on `#window-view` so `"Eight arenas wait beyond the glass."` sits in the clear upper-left sky away from the pilot silhouette.

## 5. Poster Arc, Manifest, Credits & Registration Chooser
- **`src/components/site/EventsSection.tsx`**: Removed `.torch-ui` from the Poster Arc stage; active poster is fully opaque at `~58vh` tall, neighbours sit at `scale(0.82)` on solid `#050505` backing with `img` at `opacity: 0.5` (zero see-through footage bleed), heading is `30px` at `85%` opacity, caption and buttons enlarged, and a visible `Use ← / → keys or drag` hint added. Mobile Part A layout preserved.
- **`src/components/site/ScheduleSection.tsx`**: Enlarged Date, Reporting Time, and Campus Venue; when slots are `TBA`, displays a balanced `"Schedule drops soon."` block with a `"Get the schedule on Instagram"` CTA button linking to `FESTIVAL.social.instagram` (no empty whitespace).
- **`src/components/site/CommitteeSection.tsx`**: Added `[text-wrap:balance]` on heading, `>= 24px` names, and hid all placeholder monogram/logo tiles lacking a real `logoUrl` (renders clean text-only institution credits).
- **`src/components/site/RegistrationSheet.tsx`, `factionContext.tsx`, `ContactSection.tsx`, `SiteNav.tsx`, `demo.tsx`**: Added a solid Bone-White `#F3EFE6` `"REGISTER YOUR SQUAD"` primary CTA in the final section and a desktop `REGISTER` button in the nav that open a unified Registration Chooser sheet (event names + `Register ↗` links to official forms only — zero duplicated fees, venues, or descriptions).

# WanderLux Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild all five WanderLux pages on one editorial design system with GSAP/Lenis motion while keeping every existing feature working.

**Architecture:** Static multi-page site, no build step. Shared tokens/components in `css/base.css` + `css/components.css`, shared behaviour (motion, header, menu, clocks) in `js/main.js`, one CSS file and at most one JS file per page. Regression tests are plain Node scripts driving the preinstalled Playwright against a local `python3 -m http.server`.

**Tech Stack:** HTML, CSS, vanilla JS; GSAP 3.15.1 + ScrollTrigger + SplitText, Lenis 1.3.32 (vendored in `vendor/`); Google Fonts; Unsplash images; Playwright (tests only).

**Spec:** `docs/superpowers/specs/2026-12-21-wanderlux-redesign-design.md`
**Design system reference (written in Task 1, read by every later task):** `docs/design-system.md`

## Global Constraints

- No framework, no bundler, no package.json; site must work when opened from a static server at `/` with the same URLs as today (`index.html`, `pages/*.html`).
- Libraries load only from `vendor/` (no CDN scripts). Fonts from Google Fonts only.
- Palette (from design-system.md): Salt `#F4F4F0`, Mist `#E2E9E6`, Abyss `#0E2326`, Lagoon `#123A3E`, Marigold `#E9A23B`, Slate `#55666A`. No cream `#F4F1EA`, no terracotta.
- Type: Bodoni Moda (display, headings), Schibsted Grotesk (UI and body). No all-caps eyebrow labels, no single-word italic accents in headlines, no "→" appended to button text, no "A · B · C" meta strings.
- Numbered markers only on real sequences (planning steps, itinerary days).
- Content must be visible when JS is off, when GSAP/Lenis fail to load, and under `prefers-reduced-motion: reduce`.
- The 9 destinations and per-day prices are identical everywhere: santorini 340, maldives 480, swiss 400, bali 260, africa 340, paris 300, iceland 310, dubai 360, tokyo 280.
- Calculator pricing model unchanged: stay = price × travelers × days; styled = stay × style (classic 1, luxury 1.45, ultra 1.95) × season (off 0.9, regular 1, peak 1.25); flights = travelers × 380; insurance = travelers × days × 12; fee = styled × 0.08; total = styled + flights + insurance + fee.
- Itinerary localStorage key stays `wanderlux_itinerary`, items `{name, theme, price}`.
- No horizontal overflow at 360 px. Visible keyboard focus everywhere.
- Footer credit: "Concept site designed and built by Krish Shah" linking to https://kreesh.me.

## Review Focus

1. Returning visitors with old or corrupt itinerary data (old names like "Bali Serenity", or non-JSON) — page must render and the list must be editable. Test in Task 3.
2. Out-of-range calculator input (0 or 25 travelers, 0 or 90 days, negative) — show a clear error, never a negative or absurd total. Test in Task 2.
3. Animation library missing, JS disabled, or reduced motion — all content visible. Test in Task 1.
4. Phone widths 360–414 px — pinned horizontal section, giant type and the drawer must not cause sideways scrolling. Test in Task 1 (all pages) and each page task.
5. Keyboard-only use of custom widgets — atlas rows swap image on focus, drawer opens/closes with Escape and returns focus, accordion and carousel operable. Tests in Tasks 2 and 3.

---

### Task 1: Foundation (design system, shared shell, motion core, test harness)

**Files:**
- Create: `docs/design-system.md`, `tests/run.js`, `tests/site.test.js`, `vendor/*` (done), 
- Modify: `css/base.css`, `css/components.css`, `js/main.js`, `js/forms.js`, `assets/logo.svg`

**Interfaces:**
- Produces (documented with exact markup in `docs/design-system.md`):
  - Header/footer markup for root and `pages/` variants; nav: Home, Destinations, About, Contact + button "Book a consultation".
  - CSS components: `.btn` (`.btn--primary|--ghost|--light`), `.link`, `.field` (label + control + `.field-error`), `.chip`, `.accordion` (on `<details>`), `.drawer`, `.page-hero`, `.caption`, `.section`, `.container`, `.grid-12`.
  - Motion attributes handled by `main.js`: `data-split` (headline line reveal), `data-reveal` (fade), `data-reveal="clip"` (image clip reveal), `data-parallax="<-1..1>"`, `data-count="<n>"`; clock elements `<time data-tz="Area/City">`.
  - `window.WL.lenis` (or null) and `window.WL.scrollTo(target)` for programmatic scrolling.
  - `forms.js`: `attachValidation(formId, feedbackId, successMessage)` validating `[required]` inside `.field`, email and phone patterns as today.
  - Tests: `tests/run.js` starts a static server on a free port, loads every `tests/*.test.js` (each exports `async (ctx) => void` with `ctx = {base, browser, assert, step}`), prints PASS/FAIL per step, exits non-zero on failure.
- [ ] Step 1: write `tests/site.test.js`: every page returns 200, no console errors, no 404 for local files; at 360×780 `scrollWidth <= innerWidth` on every page; with `reducedMotion: 'reduce'` and with `javaScriptEnabled: false` every `[data-reveal]`, `[data-split]` element has computed opacity 1; mobile menu toggles open, Escape closes and focus returns to the toggle.
- [ ] Step 2: run `node tests/run.js` → FAIL (old site has no menu Escape handling, etc.).
- [ ] Step 3: implement tokens, components, header/footer on all five pages (old page bodies may remain temporarily), `main.js` motion core, logo.
- [ ] Step 4: `node tests/run.js` → all site steps PASS.
- [ ] Step 5: commit.

### Task 2: Home page

**Files:** Modify `index.html`, `css/home.css`, `js/calculator.js`; Create `js/home.js`, `tests/home.test.js`
**Interfaces:** Consumes Task 1 components/attributes. Produces calculator field IDs unchanged (`destination, travelers, days, style, season, flights, insurance, calc-result`, form `#calculator-form`, section `#trip-calculator`).
Sections in order: hero (rotating destination photos with caption + coordinates, headline, hero planner: where/when/who/how → "Estimate cost"), atlas index (signature: 9 rows with coordinates, live local time, price; hover/focus swaps full-bleed photo), ways to travel (pinned horizontal strip on ≥1024 px, swipe on mobile), how we plan (4 numbered steps), a week in Santorini (7-day timeline with scroll-linked progress line), testimonials (scroll-snap carousel + prev/next), cost estimator (ticket-style, live update + submit), FAQ (accordion, 6 questions incl. the 3 existing), closing CTA, footer.
- [ ] Step 1: write `tests/home.test.js`: maldives/2/5/luxury/peak/flights/insurance → `#calc-result` contains `$10,276`; empty submit → result contains "to see your estimate"; travelers 0 and 25, days 0 and 90 → error naming the field, no `$` total; hero planner (bali, 3 travelers, luxury) → calculator fields equal those values and `#trip-calculator` is in viewport; focusing each atlas row sets that row's image active; FAQ toggles with keyboard; carousel next button scrolls the track.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: implement.
- [ ] Step 4: run → PASS; screenshots at 1440×900 and 390×844 reviewed against design-system.md.
- [ ] Step 5: commit.

### Task 3: Destinations page

**Files:** Modify `pages/destinations.html`, `css/destinations.css`, `js/destinations.js`; Create `tests/destinations.test.js`
**Interfaces:** Cards `.dest-card[data-name][data-theme][data-price]` for all 9 destinations; themes `island|wellness|adventure|nature|city`; itinerary drawer `#itinerary-drawer` opened by `#itinerary-toggle` (shows count `#itinerary-count`), list `#itinerary-list`, `#clear-itinerary`, link "Plan this trip" to `appointment.html`.
- [ ] Step 1: write tests: 9 cards; search "par" → 1 visible; theme city → 3; sort low → first visible price 260, high → 480; search "zzz" → empty state visible with a reset button that restores 9; add Bali twice → count 1, survives reload; remove → 0; clear → 0; drawer: opens, focus inside, Escape closes, focus back on toggle; localStorage `"not json"` → page loads, count 0; old item `{name:"Bali Serenity",theme:"wellness",price:220}` renders and is removable; item name `<img src=x onerror=window.__x=1>` renders as text and `window.__x` undefined; each card price × 1.08 equals home calculator total for 1 traveler/1 day/classic/regular.
- [ ] Steps 2–5: fail, implement, pass + screenshots, commit.

### Task 4: Appointment page

**Files:** Modify `pages/appointment.html`, `css/appointment.css`; Create `tests/appointment.test.js` (uses `js/forms.js` from Task 1; page-only prefill logic inline in a small `js/appointment.js` if needed)
**Interfaces:** Form `#appointment-form`, feedback `#appointment-feedback`; fields name, email, phone, date, destination interest, travelers, budget, notes. If the itinerary has items, the notes field is prefilled with "Interested in: A, B".
- [ ] Step 1: tests: empty submit → every required field shows an error and feedback text; bad email → email error; valid submit → success message and form reset; itinerary [Bali, Paris] → notes contains "Bali" and "Paris"; date input min is today.
- [ ] Steps 2–5.

### Task 5: About page

**Files:** Modify `pages/about.html`, `css/about.css`; Create `tests/about.test.js`
Story, values, team (3 planners with the places they know), closing CTA.
- [ ] Step 1: tests: h1 present, all images have non-empty alt and load (naturalWidth > 0), CTA links to appointment.html.
- [ ] Steps 2–5.

### Task 6: Contact page

**Files:** Modify `pages/contact.html`, `css/contact.css`; Create `tests/contact.test.js`
Contact details, office hours (moved from home), form, map embed with a visible text address fallback.
- [ ] Step 1: tests: empty submit → errors; valid submit → success + reset; office hours list has 3 rows; `mailto:` and `tel:` links present.
- [ ] Steps 2–5.

### Task 7: Cross-site review and polish

- [ ] Fresh reviewers check consistency between pages, accessibility (contrast, focus, landmarks, alt), responsiveness (360, 768, 1024, 1440), performance (image sizes, `loading="lazy"` below the fold, no layout shift from fonts), console errors; findings verified, then fixed; `node tests/run.js` all PASS.
- [ ] Update `README.md` (new structure, how to run tests, credits).
- [ ] Commit and push to `claude/clever-lamport-cjbqcy`.

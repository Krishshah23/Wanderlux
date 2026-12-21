# WanderLux redesign: design

Date: 2026-12-21 · Status: approved by Krish ("done go for it")

## Intent

WanderLux is a concept luxury travel agency site and a portfolio piece. Right now it looks like a generic
dark SaaS template (neon gradients, glass cards), and two featured images are wrong (Swiss Alps shows the
Eiffel Tower, Santorini shows a backpacker in an alley). The goal is a redesign at the level of top
editorial travel sites, so someone opening it from the portfolio immediately sees design taste and
frontend skill.

Reference: the Ulivara Webflow template (https://ulivara.webflow.io). We take its design *language*
(quiet luxury, big serif headings, generous whitespace, full-bleed photography, numbered lists, calm
palette), not its layout or content. Ulivara is a paid template, and a clone would hurt the portfolio.

## Goals

- Light, editorial, quiet-luxury look with its own identity: warm cream paper, deep ink-green sections,
  sand/gold accent, elegant display serif + clean sans.
- More motion than Ulivara ("crazy glowup"): smooth scrolling, headline line reveals, image clip reveals,
  parallax, a pinned horizontal section, counters, hover image swaps. All off under prefers-reduced-motion.
- All 5 pages on one shared design system: Home, Destinations, Appointment, About, Contact.
- Every current feature keeps working: trip cost calculator, destination search/filter/sort, itinerary
  saved in localStorage, appointment and contact form validation.
- Fully responsive (phone, tablet, desktop), accessible (keyboard, focus states, contrast, alt text).
- Correct, consistent photography and data (the 9 destinations and their prices match everywhere).

## Non-goals

- No framework migration, no build step, no backend. Plain HTML/CSS/JS stays, so the Vercel deploy is
  unchanged.
- No real booking/payment. Forms stay client-side demos.

## Anti-goals (fails even if it "works")

- Looks like a Ulivara clone, or like another generic template.
- Content hidden if JavaScript or an animation library fails to load.
- Janky scrolling or animations on mobile; layout breaking at any common width.
- Any existing feature silently lost.

## Approach

Considered: (1) restyle the existing markup with new CSS only, (2) rebuild the markup and CSS on a new
design system in plain HTML/CSS/JS with GSAP + Lenis vendored locally, (3) migrate to React/Vite.
Picked (2): (1) cannot reach the target because the current page structure is the problem; (3) changes
the deploy and adds risk with no visual gain. Libraries are vendored from npm into `vendor/` so the
site does not depend on a CDN.

## Design (as approved)

- Look: cream background, ink-green dark sections, sand/gold accent; large display serif headings,
  small uppercase tracked labels, big correct photography.
- Motion: smooth scroll (Lenis), GSAP ScrollTrigger reveals, headline line reveals, image reveals and
  parallax, horizontal destination strip, premium hover states; reduced-motion respected.
- Home: full-screen hero with a "plan your trip" bar; manifesto + stats; destinations showcase (list on
  one side, large image swaps on hover); ways-to-travel horizontal strip; how-we-plan numbered steps;
  sample 7-day itinerary timeline; testimonials with ratings; restyled live cost estimator; FAQ;
  big image CTA; rich footer.
- Destinations: editorial cards, search/theme/sort, itinerary as a slide-out drawer.
- About, Contact, Appointment: same system.
- Afterwards: walk Krish through the key techniques one at a time so he can explain them in interviews.

## Left to the builder

Exact copy, section order details, font choice within the brief, image selection (must be verified to
show the named place), animation timings.

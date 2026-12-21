# WanderLux

A concept website for a small travel agency whose planners only sell nine places they know
first-hand. Built with plain HTML, CSS and JavaScript (no framework, no build step), with an
editorial "travel magazine" design, smooth scrolling and scroll-driven animation.

Live: https://wanderlux.kreesh.me

## What's on the site

| Page | What you can do |
| --- | --- |
| Home (`index.html`) | Plan a trip from the hero bar, explore the nine places in the Atlas index (hover a place and the whole section becomes it, with live local time and coordinates), scroll the ways-to-travel strip, read a sample week in Santorini, read reviews, estimate a trip's cost and read the FAQ. |
| Destinations (`pages/destinations.html`) | Search, filter by kind of trip, sort by price and save places to an itinerary drawer that persists in the browser. |
| Book a consultation (`pages/appointment.html`) | Request a free call. The form is prefilled from your saved itinerary and validated in the browser. |
| About (`pages/about.html`) | The team, how they work and what they believe. |
| Contact (`pages/contact.html`) | Email, phone, office hours with a live "open now" status for New York, and a message form. |

## Design

- **Palette "sea and sun":** Salt `#f4f4f0`, Mist `#e2e9e6`, Lagoon `#123a3e`, Abyss `#0e2326`, Marigold `#e9a23b`.
- **Type:** Bodoni Moda for headings (the didone look of travel and fashion magazines) and Schibsted Grotesk for text.
- **Motion:** [Lenis](https://github.com/darkroomengineering/lenis) smooth scrolling and [GSAP](https://gsap.com) ScrollTrigger + SplitText for headline reveals, image reveals, parallax and the pinned horizontal section.
- **Always readable:** content stays visible with JavaScript off, with "reduce motion" turned on, or if the animation libraries fail to load.

The full design system (tokens, components with markup, motion rules, copy rules, data and a
checked photo catalog) is in [`docs/design-system.md`](docs/design-system.md). The design brief and
plan are in [`docs/superpowers/`](docs/superpowers).

## Project structure

```text
Wanderlux/
├── index.html                 Home
├── pages/                     Destinations, appointment, about, contact
├── css/
│   ├── base.css               Tokens, reset, typography, layout primitives
│   ├── components.css         Header, menu, footer, buttons, fields, accordion, drawer, page hero
│   └── <page>.css             One stylesheet per page
├── js/
│   ├── main.js                Shared: motion system, header, mobile menu, drawers, clocks, newsletter
│   ├── forms.js               Shared form validation
│   ├── calculator.js          Trip cost calculator (home)
│   ├── home.js                Hero slideshow, Atlas index, horizontal strip, carousel
│   ├── destinations.js        Search, filters, sorting, itinerary drawer
│   ├── appointment.js         Date limits and itinerary prefill
│   └── contact.js             Live New York time and open/closed status
├── vendor/                    GSAP, ScrollTrigger, SplitText, Lenis (copied from npm, no CDN)
├── assets/logo.svg
├── tests/                     Playwright tests and a screenshot helper
└── docs/                      Design system, design brief, implementation plan
```

## Run it locally

It is a static site, so any static server works:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## Tests

The tests use [Playwright](https://playwright.dev) and start their own server.

```bash
node tests/run.js
```

`node tests/run.js home destinations` runs only those files. They cover the calculator's pricing
model and validation, the hero planner, search/filter/sort, the itinerary (including old or broken
saved data and HTML in names), both forms, keyboard use of the menu, drawer, accordion and carousel,
no sideways scrolling at 360px, and that content is visible without JavaScript or animation.

To take a screenshot of any page:

```bash
node tests/shoot.js /index.html home.png --full
```

## Credits

Concept, design and code by [Krish Shah](https://kreesh.me). WanderLux is not a real agency: the
team, reviews and prices are made up for this project. Photography from
[Unsplash](https://unsplash.com). GSAP is used under its standard no-charge license; Lenis is MIT
licensed.

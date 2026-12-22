# WanderLux design system

The reference for everyone building or changing a page. Read it fully before writing markup.
Spec: `docs/superpowers/specs/2026-12-21-wanderlux-redesign-design.md`.

## 1. Identity

WanderLux is a concept travel agency whose planners only sell nine places they know well. The site
should feel like a **travel magazine with a planner behind it**: calm, editorial, photo-led, precise.

- **Sea and sun palette.** Light Salt paper, pale Mist panels, deep Lagoon sections, Abyss ink, one
  Marigold accent (the sun). Never cream `#F4F1EA`, never terracotta, never gradients as decoration.
- **Magazine typography.** Bodoni Moda (a didone, like travel and fashion magazine mastheads) for
  headings and the wordmark; Schibsted Grotesk (a news-media grotesk) for everything else.
- **Captions carry facts.** Under or over photos we print what a magazine prints: the place, and where
  useful its coordinates (`36.42°N 25.43°E`) or local time. Facts, not decoration.
- **One signature per page.** Home's signature is the Atlas index (hover a place, the whole section
  becomes that place). Spend boldness there; keep everything around it quiet and disciplined.
- **Left-aligned, asymmetric, 12-column.** Headings left, generous whitespace, big photos that break
  the grid. Centre alignment only for very short closing lines.

## 2. Tokens (defined in `css/base.css`, do not redefine)

| Token | Value | Use |
| --- | --- | --- |
| `--salt` | `#f4f4f0` | page background, text on dark |
| `--mist` | `#e2e9e6` | alternate light sections, image placeholders, tags |
| `--abyss` | `#0e2326` | body text, dark buttons, darkest sections (`.section--abyss`) |
| `--lagoon` | `#123a3e` | dark sections (`.section--dark`), footer, mobile menu |
| `--lagoon-2` | `#1a484d` | tone-on-tone details on Lagoon |
| `--marigold` | `#e9a23b` | primary buttons, active states, highlights on dark. Never body text on light backgrounds (contrast too low) |
| `--slate` | `#55666a` | secondary text on light backgrounds |
| `--foam` | salt at 74% | secondary text on dark backgrounds |
| `--line`, `--line-strong`, `--line-light` | | hairlines on light / emphasised / on dark |
| `--error`, `--error-light`, `--success` | | form states on light / on dark |

Type scale: `--step--2` 12px, `--step--1` 13px (labels, captions), `--step-0` 17px (body),
`--step-1` 19–22 (lead), `--step-2` 24–36 (`h3`), `--step-3` 36–64 (`h2`), `--step-4` 44–96 (`h1`),
`--step-5` 50–152 (`.display`, home hero only).
Classes: `.display .h1 .h2 .h3 .h4 .lead .muted .label .numeric .prose`.
Space: `--space-2xs … --space-2xl`, `--space-section` (section padding), `--gutter`.
Layout: `.container` (max 1440 with gutters), `.container--narrow` (980), `.grid-12`, `.stack`, `.cluster`,
`.section`, `.section--tight`, `.section--mist`, `.section--dark`, `.section--abyss`, `.on-dark`.
Motion: `--ease-out` cubic-bezier(.16,1,.3,1), `--ease-in-out`.

**Focus ring.** `:focus-visible` draws a 2px Abyss outline (about 14:1 on Salt). Inside
`.section--dark`, `.section--abyss`, `.on-dark`, `.page-hero`, the footer, the mobile menu and the
transparent header it switches to Marigold (about 7:1 on Lagoon). Marigold on Salt or Mist is only
about 2:1, below the 3:1 WCAG asks of focus indicators, so a light panel inside a dark area (a form
card on a photo, for example) sets `outline-color: var(--abyss)` again. Fields show focus with their
underline instead of an outline.

**List reset.** base.css resets classed lists with `:where(ul[class], ol[class])`, which has zero
specificity, so a single class such as `.my-list { margin-top: 2rem }` wins. (It used to be
`ul[class]`, which silently beat one-class rules; some page CSS still uses two-class selectors from
that time, which is harmless.)

## 3. Copy rules

- Sentence case everywhere. **No all-caps labels**, no tracked-out eyebrows above headings. Most
  headings need no label at all.
- No single word in italic or colour inside a headline. No `→` appended to buttons or links. No
  meta strings joined with middle dots (`A · B · C`): use separate elements, a small table or a list.
- Write from the traveller's side, plain verbs, specific facts. "A planner replies within one working
  day" beats "Seamless concierge excellence".
- Calls to action keep the same name everywhere: **Book a consultation** (to appointment),
  **Estimate cost** (hero planner), **Calculate estimate** (calculator submit),
  **Add to itinerary** / **Remove**, **Your itinerary**, **Plan this trip**, **Send request**
  (appointment form), **Send message** (contact form).
- Errors say what is wrong and how to fix it, in the interface's voice, without apologising.
  Empty states invite an action ("No places match 'zzz'. Clear the search to see all nine.").
- Numbered markers (`01`, `Day 3`) only on real sequences: planning steps, itinerary days. Not on
  destinations, FAQs, values or team members.

## 4. Page shell (already in every page, do not change)

Every page has, in this order: the head (fonts, `vendor/lenis.css`, `css/base.css`,
`css/components.css`, one page stylesheet), the skip link, `header.site-header`, `nav#mobile-menu`,
`<main id="main" tabindex="-1">`, `footer.site-footer`, then scripts with `defer`: the four vendor
files, `js/main.js`, then page scripts. Build only inside `<main>`. Drawers go directly after
`</main>` (see 6.8).

- Pages whose first section is a full-bleed photo use `class="site-header site-header--overlay"`
  (transparent with light text until scrolled). Pages that start on Salt drop `--overlay`.
- The footer already holds the office address, phone, email, office hours, newsletter and the credit.
  Don't repeat office hours elsewhere except on the contact page.
- `<title>` and `meta description` are set; edit them only if the page's content changes meaning.

## 5. Motion system (handled by `js/main.js`)

Attributes, all optional:

| Attribute | Effect | Use on |
| --- | --- | --- |
| `data-split` | heading rises line by line when it scrolls into view | `h1`/`h2` of major sections only |
| `data-split="hero"` | same, plays on page load | the page's main headline |
| `data-reveal` | fades up 26px when it enters | a block of supporting content, sparingly |
| `data-reveal="clip"` | frame wipes open, photo settles from 1.22× | the 1–3 largest photos on a page, on the frame (`.media`) |
| `data-parallax="0.3–1"` | image drifts inside its frame | an `img` inside `.media` or `.page-hero__media` |
| `data-count="3200"` | counts up from 0 (text content is the final value) | rarely |

Rules: motion draws attention to one thing at a time. Don't put `data-reveal` on every paragraph,
card or section; never animate small UI (labels, buttons, form fields). Interaction feedback (hover,
open, add-to-itinerary confirmation) is welcome when it shows what changed. Everything must also
work and be visible with JS off, with reduced motion, and when `vendor/` fails; main.js and the CSS
already guarantee this for the attributes above. Your own JS animations must check `WL.motion`
first and leave content visible when it is `false`. Don't put `data-reveal` inside a pinned/
horizontally-scrolling track (its trigger positions are wrong there).

## 6. Components (CSS in `css/components.css`)

### 6.1 Buttons
`<a class="btn btn--primary" href="…">Book a consultation</a>` — variants: `btn--primary` (Marigold),
default (Abyss), `btn--light` (Salt), `btn--ghost` (outline, inherits colour); size `btn--sm`;
`btn--block`. Round icon button: `<button class="icon-btn" aria-label="Next"><svg …/></button>`.
Text link with underline: `<a class="link" href="…">`.

### 6.2 Fields (used by `js/forms.js`)
```html
<div class="field">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" autocomplete="email" required
         aria-describedby="email-error" data-msg-required="Enter your email address.">
  <p class="field-error" id="email-error"></p>
</div>
```
`select` and `textarea` work the same. Checkbox: `<label class="check"><input type="checkbox" id="x"> Include flights</label>`.
Status line: `<p id="…-feedback" class="form-feedback" role="status" aria-live="polite"></p>`
(`.is-error` / `.is-success` are set by JS). Fields restyle automatically inside `.section--dark` /
`.on-dark`.

`js/forms.js` exposes `attachValidation(formId, feedbackId, successMessage)` and already wires
`#appointment-form`/`#appointment-feedback` and `#contact-form`/`#contact-feedback`. It validates
every enabled input/select/textarea (not checkboxes): `required` (message from `data-msg-required`),
email format, phone (`type="tel"` or `name="phone"`: 7–20 characters of digits `+ - ( )` and
spaces, with at least 7 digits), date `min`, number (whole numbers unless `step` says otherwise,
`min`/`max`, and input the browser could not read). On a valid submit it shows the success message,
resets the form, marks it as sent (a second Send does nothing until a field changes) and fires
`wl:submitted` on the form with `detail` = the submitted values.

Forms that need JavaScript (`#hero-planner`, `#calculator-form`, `#appointment-form`,
`#contact-form`) are hidden when it is off. Put a `<p class="nojs-only">` with the phone number and
email next to each one; it shows only when JavaScript is off.

### 6.3 Chips and tags
Filter chip: `<button class="chip" type="button" aria-pressed="true">All</button>`.
Small label: `<span class="tag">Island</span>`.

### 6.4 Accordion
```html
<details class="accordion">
  <summary>Is flight booking included? <span class="accordion__icon" aria-hidden="true"></span></summary>
  <div class="accordion__body"><p>…</p></div>
</details>
```
Height animates in browsers that support `::details-content`; elsewhere it opens instantly.

### 6.5 Media and captions
```html
<figure>
  <div class="media media--4x5" data-reveal="clip">
    <img src="…" alt="…" width="1200" height="1500" loading="lazy" data-parallax="0.5">
  </div>
  <figcaption class="caption"><span>Oia, Santorini</span><span class="coords">36.46°N 25.38°E</span></figcaption>
</figure>
```
Ratios: `media--4x5 --3x4 --1x1 --16x10 --21x9`; `media--rounded` for the few places that want 10px
corners (default is square-cornered, like print).

### 6.6 Section head
```html
<header class="section-head">
  <h2 class="section-head__title" data-split>Nine places we know by heart</h2>
  <p class="section-head__intro">One or two sentences that say what this section helps you do.</p>
</header>
```

### 6.7 Page hero (inner pages with a photo)
```html
<section class="page-hero" aria-labelledby="page-title">
  <div class="page-hero__media"><img src="…w=2400…" alt="" data-parallax="0.6" fetchpriority="high"></div>
  <div class="container">
    <div class="page-hero__inner">
      <h1 class="page-hero__title" id="page-title" data-split="hero">Destinations</h1>
      <p class="page-hero__intro">…</p>
    </div>
    <p class="page-hero__caption caption"><span>Oia, Santorini</span><span class="coords">36.46°N 25.38°E</span></p>
  </div>
</section>
```
Pages without a photo hero use `<section class="page-intro"><div class="container">…</div></section>`.

### 6.8 Drawer
```html
<!-- directly after </main> -->
<div class="drawer-backdrop" data-drawer-backdrop="itinerary-drawer"></div>
<aside class="drawer" id="itinerary-drawer" role="dialog" aria-modal="true"
       aria-labelledby="itinerary-title" tabindex="-1" inert>
  <div class="drawer__head"><h2 id="itinerary-title" class="h3">Your itinerary</h2>
    <button class="icon-btn" type="button" data-drawer-close aria-label="Close itinerary">…</button></div>
  <div class="drawer__body" data-lenis-prevent>…</div>
  <div class="drawer__foot">…</div>
</aside>
```
Open with `WL.openDrawer(drawerEl, openerButton)`; close with `WL.closeDrawer(drawerEl)`, Escape,
the backdrop or any `[data-drawer-close]`. main.js traps Tab, locks page scroll, makes the page
behind inert and returns focus to the opener (which gets `aria-expanded`).

## 7. JavaScript API (`window.WL`, from `js/main.js`)

- `WL.motion` — `true` when GSAP is available and reduced motion is off. Check before animating.
- `WL.reduceMotion` — user preference.
- `WL.lenis` — the Lenis instance or `null`. Scrollable inner panels need `data-lenis-prevent`.
- `WL.scrollTo(elOrSelector, { offset, immediate, focus })` — scroll below the fixed header.
- `WL.openDrawer(el, opener)`, `WL.closeDrawer(el)`.
- Live clocks: `<time data-tz="Europe/Athens">--:--</time>` is updated every 20 s (24-hour HH:MM).
- In-page `href="#id"` links already scroll smoothly below the header.
- GSAP, ScrollTrigger and SplitText are globals (`gsap`, `ScrollTrigger`, `SplitText`) when loaded.
  Pinned sections: create them in the page script; main.js calls `ScrollTrigger.sort()` and
  `refresh()` on `load`. Use `gsap.matchMedia()` so pins only exist at ≥ 1024px and when motion is
  allowed; below that, use native horizontal scrolling with `scroll-snap`.
- Page scripts are plain scripts (no modules), wrapped in an IIFE, `"use strict"` optional, no globals
  except where a test needs one.

## 8. Destinations (single source of truth)

Prices, keys and themes must match exactly on every page and in `js/calculator.js`.

| key | Name | Card line | Region | theme | $/day | coords | time zone |
| --- | --- | --- | --- | --- | --- | --- | --- |
| santorini | Santorini | Caldera suites and sunset sailing | Cyclades, Greece | island | 340 | 36.42°N 25.43°E | Europe/Athens |
| maldives | Maldives | Overwater villas on a quiet atoll | Baa Atoll, Maldives | island | 480 | 5.12°N 73.07°E | Indian/Maldives |
| swiss | Swiss Alps | Chalets, glacier trains and alpine lakes | Bernese Oberland, Switzerland | nature | 400 | 46.59°N 7.91°E | Europe/Zurich |
| bali | Bali | Jungle villas and temple mornings | Ubud, Indonesia | wellness | 260 | 8.51°S 115.26°E | Asia/Makassar |
| africa | Serengeti | Tented camps and the Great Migration | Serengeti, Tanzania | adventure | 340 | 2.33°S 34.83°E | Africa/Dar_es_Salaam |
| paris | Paris | Left Bank hotels and private ateliers | Île-de-France, France | city | 300 | 48.86°N 2.35°E | Europe/Paris |
| iceland | Iceland | Glacier walks and northern lights | South Coast, Iceland | nature | 310 | 63.42°N 19.01°W | Atlantic/Reykjavik |
| dubai | Dubai | Desert camps and skyline suites | Dubai, United Arab Emirates | city | 360 | 25.20°N 55.27°E | Asia/Dubai |
| tokyo | Tokyo | Ryokan nights and neon evenings | Tokyo, Japan | city | 280 | 35.68°N 139.69°E | Asia/Tokyo |

Theme labels for filters: Island, Wellness, Adventure, Nature, City.
Travel styles (calculator): Classic ×1, Luxury ×1.45, Ultra luxury ×1.95. Seasons: Off-season ×0.9,
Regular ×1, Peak ×1.25. Add-ons: flights $380 per traveller, insurance $12 per traveller per day,
planning fee 8% of the styled stay.

## 9. Photography (every ID below was downloaded and checked by eye)

URL: `https://images.unsplash.com/photo-<ID>?auto=format&fit=crop&w=<W>&q=80`
Widths: full-bleed hero `w=2400`, large `w=1600`, cards `w=900`, thumbnails `w=480`; portraits
`&w=240&h=240&crop=faces`. Exceptions on Home: the Ways cards request their 4:5 crop
(`w=480&h=600`, `720/900`, `1080/1350` in `srcset`) because the frame throws away half of a 3:2
photo, and Atlas rows after the first ship 320–640w files and receive their large sizes from
`js/home.js` the first time the row is shown. Give every `img` `width`/`height` (or an aspect-ratio frame), real `alt`
text describing the scene (decorative duplicates get `alt=""`), and `loading="lazy"` unless it is in
the first viewport. Never use an image for a place it doesn't show.

**Santorini:** `1570077188670-e3a8d69ac5ff` Oia's white houses at golden hour ·
`1613395877344-13d4a8e0d49e` blue domes over the sea · `1533105079780-92b9be482077` caldera view from
a white terrace with flowers.
**Maldives:** `1514282401047-d79a71a590e8` aerial of overwater villas on a turquoise lagoon ·
`1573843981267-be1999ff37cd` overwater resort and jetty · `1590523277543-a94d2e4eb00b` row of
overwater bungalows · `1544550581-5f7ceaf7f992` wooden jetty leading to thatched villas ·
`1540202404-a2f29016b523` aerial villa beside a sandbank · `1512100356356-de1b84283e18` seaplane on a
palm-lined beach · `1507525428034-b723cf961d3e` empty beach at sunrise.
**Swiss Alps:** `1530122037265-a5f1f91d3b99` Lauterbrunnen valley, chalets and waterfall cliffs ·
`1491555103944-7c647fd857e6` hiker in a red jacket facing the Matterhorn · `1527668752968-14dc70a27c95`
alpine lake under snowy peaks · `1521292270410-a8c4d716d518` green Grindelwald valley ·
`1506905925346-21bda4d32df4` peaks above a sea of clouds.
**Bali:** `1537996194471-e657df975ab4` Ulun Danu Beratan temple on the lake (moody) ·
`1604999333679-b86d54738315` Ulun Danu Beratan on a bright day · `1544644181-1484b3fdfc62` Ulun Danu
with flowers · `1555400038-63f5ba517a47` rice terraces in the jungle · `1558005530-a7958896ec60` rice
terraces at sunrise · `1518548419970-58e3b4079ab2` Tanah Lot temple at sunset ·
`1573790387438-4da905039392` Nusa Penida cliffs and cove.
**Serengeti:** `1516426122078-c23e76319801` safari vehicle in tall grass at sunset ·
`1523805009345-7448845a9e53` giraffe beside an acacia at dusk · `1535941339077-2dd1c7963098` elephant
on open grassland · `1489392191049-fc10c97e64b6` Kilimanjaro above the plains ·
`1516026672322-bc52d61a55d5` lone acacia at sunset · `1547471080-7cc2caa01a7e` acacia at sunrise.
**Paris:** `1502602898657-3e91760cbb34` Eiffel Tower and the Seine at dusk · `1499856871958-5b9627545d1a`
Pont Alexandre III lamps at blue hour · `1549144511-f099e773c147` Eiffel Tower seen down a Paris
street · `1503917988258-f87a78e3c995` Paris rooftops along the Seine · `1431274172761-fca41d930114`
Eiffel Tower in spring.
**Iceland:** `1531366936337-7c912a4589a7` northern lights over snow · `1529963183134-61a90db47eaf`
aurora over glacier ice · `1476610182048-b716b8518aae` Seljalandsfoss waterfall ·
`1504829857797-ddff29c27927` Vestrahorn mountain over a black sand beach · `1474690870753-1b92efa1f2d8`
Hallgrímskirkja church, Reykjavík · `1504893524553-b855bce32c67` Fjaðrárgljúfur canyon.
**Dubai:** `1512453979798-5ea266f8880c` skyline and Burj Khalifa at sunrise · `1518684079-3c830dcef090`
Burj Al Arab from above · `1546412414-e1885259563a` Burj Al Arab from the beach ·
`1580674684081-7617fbf3d745` Burj Khalifa from the waterfront · `1526495124232-a04e1849168c` downtown at
night.
**Tokyo:** `1540959733332-eab4deabeeaf` neon shopping street · `1542051841857-5f90071e7989` Shibuya
crossing at night · `1513407030348-c983a97b98d8` Tokyo Tower over the city at dusk ·
`1503899036084-c55cdd92da26` stacked neon signs · `1536098561742-ca998e48cbcc` Tokyo Tower from a
street · `1490806843957-31f4c9a91c65` Mount Fuji with cherry blossom (a day trip, caption it as such) ·
`1528164344705-47542687000d` Chureito pagoda and Fuji.
**Ways to travel / experiences:** `1414235077428-338989a2e8c0` fine dining table ·
`1544161515-4ab6ce6db874` spa massage · `1540555700478-4be289fbecef` spa still life ·
`1544551763-46a013bb70d5` scuba diver in a school of fish · `1551632811-561732d1e306` hikers on a
mountain trail · `1530789253388-582c481c54b0` couple watching hot-air balloons (Cappadocia) ·
`1539635278303-d4002c07eae3` friends laughing on a mountain hike · `1504432842672-1a79f78e4084`
traveller with arms raised on a hilltop · `1469854523086-cc02fe5d8800` camper van on a desert road ·
`1436491865332-7a61a109cc05` aeroplane wing above clouds · `1488085061387-422e29b40080` sunset through
a plane window · `1488646953014-85cb44e25828` map, notebook and camera on a desk (planning) ·
`1530521954074-e64f6810b32d` traveller relaxing in an airport lounge.
**Hotels:** `1520250497591-112f2f40a3f4` tropical resort pool · `1566073771259-6a8506099945` resort
lodge and pool · `1571896349842-33c89424de2d` hotel pool at dusk · `1582719508461-905c673771fd`
infinity deck over the sea · `1551882547-ff40c63fe5fa` white resort with palms at dusk.
**Other scenery (no destination claim):** `1501785888041-af3ef285b470` boat on a turquoise alpine lake
(Lago di Braies) · `1476514525535-07fb3b4ae5f1` bow of a wooden boat on a mountain lake ·
`1506929562872-bb421503ef21` aerial beach with boats · `1508672019048-805c876b67e2` person on a
jetty by a fjord.
**Portraits (guests, planners):** women `1494790108377-be9c29b29330`, `1544005313-94ddf0286df2`,
`1580489944761-15a19d654956`, `1531123897727-8f129e1688ce`, `1534528741775-53994a69daeb`,
`1508214751196-bcfd4ca60f91`, `1573496359142-b8d87734a5a2`, `1438761681033-6461ffad8d80`,
`1524504388940-b1c1722653e1`; men `1507003211169-0a1dd7228f2d`, `1506794778202-cad84cf45f1d`,
`1527980965255-d3b416303d12`, `1472099645785-5658abf4ff4e`, `1500648767791-00dcc994a43e`,
`1560250097-0b93528c311a`, `1539571696357-5a69c17a67c6`, `1519085360753-af0119f7cbe7`.

## 10. Files, ownership and tests

| File | Owner |
| --- | --- |
| `css/base.css`, `css/components.css`, `js/main.js`, `js/forms.js`, `vendor/*`, shell markup | shared: don't edit from a page task; report what you need |
| `index.html`, `css/home.css`, `js/home.js`, `js/calculator.js`, `tests/home.test.js` | home |
| `pages/destinations.html`, `css/destinations.css`, `js/destinations.js`, `tests/destinations.test.js` | destinations |
| `pages/appointment.html`, `css/appointment.css`, `js/appointment.js`, `tests/appointment.test.js` | appointment |
| `pages/about.html`, `css/about.css`, `tests/about.test.js` | about |
| `pages/contact.html`, `css/contact.css`, `tests/contact.test.js` | contact |

Page CSS only styles that page's own classes; prefix them with the page name (`.home-…`, `.dest-…`)
or a clear block name, and never restyle shared components globally.

Tests: `node tests/run.js` runs everything; `node tests/run.js home site` runs chosen files; `SITE_PAGES=/pages/about.html node tests/run.js site` limits the site-wide checks to one page. Each
`tests/<name>.test.js` exports `async ({ step, open, assert, browser, base }) => {}`; `open(path,
{ viewport, reducedMotion, javaScriptEnabled })` returns `{ page, context, errors, failed }` (console
errors and failed local requests). Close contexts when done.

Screenshots: `node tests/shoot.js <path> <out.png> [--w 1440] [--h 900] [--full] [--at "#selector"]`
starts its own server, scrolls the page to trigger animations and saves a PNG. Look at desktop
(1440×900) and phone (390×844) before calling a page done.

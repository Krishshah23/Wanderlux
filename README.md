# WanderLux

WanderLux is a premium travel agency landing site built with plain HTML, CSS, and JavaScript. It presents a luxury travel brand with multiple destination pages, interactive trip planning tools, itinerary management, and validated contact/appointment forms.

## Overview

The site is structured as a multi-page experience:

- `index.html` for the homepage and trip cost calculator
- `pages/destinations.html` for destination browsing and itinerary shortlisting
- `pages/appointment.html` for booking a consultation
- `pages/about.html` for the brand story and team
- `pages/contact.html` for contact details and message form

It uses shared styling and behavior through the `css/` and `js/` folders.

## Features

- Responsive navigation with a mobile menu toggle
- Intro loader and scroll reveal animations
- Premium hero section with featured destinations
- Interactive trip cost calculator
- Destination search, theme filtering, and price sorting
- Local itinerary builder with `localStorage` persistence
- Appointment request form with validation
- Contact form with validation and feedback messages
- Embedded map on the contact page
- Consistent luxury-inspired visual design across all pages

## Pages

### Home

The homepage introduces the WanderLux brand, highlights featured destinations, shows a destination price chart, lists office hours, answers common questions, and includes a trip budget estimator.

### Destinations

The destinations page lets visitors:

- Search destinations by name
- Filter by theme
- Sort by price
- Add destinations to a saved itinerary
- Remove items individually or clear the list

### Appointment

The appointment page contains a consultation request form with fields for name, email, phone number, preferred date, and travel notes.

### About

The about page explains the brand mission and introduces the team behind WanderLux.

### Contact

The contact page provides business details, office location, and a message form for direct inquiries.

## Project Structure

```text
Wanderlux/
├── index.html
├── pages/
│   ├── about.html
│   ├── appointment.html
│   ├── contact.html
│   └── destinations.html
├── assets/
│   └── logo.svg
├── css/
│   ├── base.css
│   ├── components.css
│   ├── home.css
│   ├── about.css
│   ├── appointment.css
│   ├── contact.css
│   └── destinations.css
└── js/
    ├── main.js
    ├── calculator.js
    ├── destinations.js
    └── forms.js
```

## JavaScript Behavior

- `js/main.js`
  - Mobile menu toggle
  - Section reveal animations
  - Loader fade-out
  - Button ripple effect

- `js/calculator.js`
  - Trip budget estimation
  - Destination, style, season, flights, and insurance pricing logic

- `js/destinations.js`
  - Destination search
  - Theme filtering
  - Price sorting
  - Itinerary add/remove/clear actions
  - `localStorage` persistence

- `js/forms.js`
  - Shared validation for appointment and contact forms
  - Inline field-level error messages
  - Success and feedback states after submission

## Screenshots

Add screenshots to a folder such as `assets/screenshots/` and reference them below.

### Suggested screenshot set

- `assets/screenshots/homepage.png`
- `assets/screenshots/destinations.png`
- `assets/screenshots/appointment.png`
- `assets/screenshots/about.png`
- `assets/screenshots/contact.png`

### Example markdown

```md
![WanderLux homepage](assets/screenshots/homepage.png)
![WanderLux destinations page](assets/screenshots/destinations.png)
![WanderLux appointment page](assets/screenshots/appointment.png)
![WanderLux about page](assets/screenshots/about.png)
![WanderLux contact page](assets/screenshots/contact.png)
```

## Setup

This is a static site, so no build step is required.

1. Clone the repository.
2. Open `index.html` directly in a browser, or serve the folder with a local static server.

### Optional local server

If you want cleaner navigation and asset loading during development, run a simple local server from the project root.

## Notes

- The site loads external images from Unsplash and Google Maps.
- Fonts are loaded from Google Fonts.
- The itinerary is stored in the browser using `localStorage`.

## License

Add a license here if you plan to publish the project publicly.

// Home page behaviour: hero slideshow and planner, Atlas index, Ways strip,
// sample week, reviews carousel. Everything works without GSAP; motion is
// layered on only when main.js has marked the page "motion-ready".
(function () {
  "use strict";

  const root = document.documentElement;
  const WL = window.WL || {};
  const motion = root.classList.contains("motion-ready") && window.gsap && window.ScrollTrigger;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scrolls to the calculator and moves keyboard focus with the view, so the
  // next Tab continues from there. ready = the estimate is shown; otherwise
  // focus goes to the field that still needs an answer.
  function scrollToCalculator(ready) {
    const target = document.getElementById("trip-calculator");
    if (!target) return;
    if (WL.scrollTo) WL.scrollTo(target);
    else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    const field = target.querySelector('#calculator-form [aria-invalid="true"]')
      || document.getElementById("destination");
    const focusTarget = ready ? document.getElementById("calc-title") : field;
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  // ---------- Hero slideshow ----------
  // The progress bar's CSS animation is the timer: when it ends, the next
  // slide shows. Pausing the animation pauses the slideshow.
  (function heroSlideshow() {
    const hero = document.querySelector(".home-hero");
    if (!hero) return;
    const slides = [...hero.querySelectorAll(".home-hero__slide")];
    const captions = [...hero.querySelectorAll(".home-hero__caption")];
    const controls = hero.querySelector(".home-hero__controls");
    const bars = [...hero.querySelectorAll(".home-hero__progress span")];
    const toggle = hero.querySelector(".hero-toggle");
    if (slides.length < 2 || !toggle) return;

    const SLIDE_MS = 7000;
    let index = 0;
    let playing = !reduceMotion;
    let visible = true;
    let timer = 0;

    const running = () => playing && visible && !document.hidden;

    // With reduced motion the CSS timer is switched off (animations last
    // 0.01ms), so a plain timeout advances the slides if the user presses play.
    function schedule() {
      window.clearTimeout(timer);
      if (reduceMotion && running()) timer = window.setTimeout(next, SLIDE_MS);
    }

    // Slides after the first load one at a time, just before they are needed,
    // and not at all while the show is paused (or under reduced motion).
    let pageLoaded = document.readyState === "complete";
    const load = (img) => {
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; img.removeAttribute("data-srcset"); }
      if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute("data-src"); }
    };
    const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 2000 }) : window.setTimeout(fn, 200));
    const preloadNext = () => {
      if (!pageLoaded || !playing) return;
      const upcoming = slides[(index + 1) % slides.length];
      idle(() => load(upcoming));
    };
    if (!pageLoaded) window.addEventListener("load", () => { pageLoaded = true; preloadNext(); }, { once: true });

    function render() {
      load(slides[index]); // in case it was skipped while paused
      slides.forEach((img, i) => img.classList.toggle("is-active", i === index));
      captions.forEach((cap, i) => { cap.hidden = i !== index; cap.classList.toggle("is-active", i === index); });
      bars.forEach((bar, i) => {
        bar.classList.toggle("is-done", i < index);
        bar.classList.remove("is-running");
      });
      // Restart the running bar's animation on the next frame.
      window.requestAnimationFrame(() => {
        if (bars[index]) bars[index].classList.add("is-running");
      });
      schedule();
      preloadNext();
    }

    function syncState() {
      hero.classList.toggle("is-paused", !running());
      toggle.setAttribute("aria-label", playing ? "Pause slideshow" : "Play slideshow");
      toggle.classList.toggle("is-playing", playing);
      schedule();
    }

    function next() {
      index = (index + 1) % slides.length;
      render();
    }

    bars.forEach((bar) => bar.addEventListener("animationend", () => {
      if (!reduceMotion && bar === bars[index] && playing) next();
    }));

    toggle.addEventListener("click", () => {
      playing = !playing;
      syncState();
      preloadNext(); // pressing Play fetches the next slide; it shows 7 s later
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncState(); }).observe(hero);
    }
    document.addEventListener("visibilitychange", syncState);

    controls.hidden = false;
    hero.classList.add("has-slideshow");
    render();
    syncState();
  })();

  // ---------- Hero planner: copy into the calculator ----------
  const planner = document.getElementById("hero-planner");
  if (planner) {
    planner.addEventListener("submit", (event) => {
      event.preventDefault();
      let ready = false;
      if (window.WLCalculator) {
        ready = window.WLCalculator.fill({
          destination: planner.elements["hp-destination"].value,
          travelers: planner.elements["hp-travelers"].value,
          days: planner.elements["hp-days"].value,
          style: planner.elements["hp-style"].value,
        });
      }
      scrollToCalculator(ready);
    });
  }

  // ---------- Sample week: "Estimate this week" ----------
  document.querySelectorAll("[data-estimate-week]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!window.WLCalculator) return; // plain anchor link still works
      event.preventDefault();
      const ready = window.WLCalculator.fill({
        destination: link.dataset.destination,
        days: link.dataset.days,
        travelers: link.dataset.travelers,
        style: link.dataset.style,
      });
      scrollToCalculator(ready);
    });
  });

  // ---------- Atlas: one active row; the photo follows hover and focus ----------
  (function atlas() {
    const rows = [...document.querySelectorAll(".atlas__row")];
    if (!rows.length) return;
    // Only the first photo ships at full size. The others start as small
    // files (all a phone's thumbnails need) and get their large sizes the
    // first time their row is shown, so a desktop visit doesn't fetch nine
    // full-screen photos for one visible background.
    const upgrade = (row) => {
      const img = row.querySelector(".atlas__media img[data-srcset]");
      if (!img) return;
      img.srcset = img.dataset.srcset;
      img.removeAttribute("data-srcset");
    };
    const activate = (row) => {
      upgrade(row);
      rows.forEach((r) => r.classList.toggle("is-active", r === row));
    };
    rows.forEach((row) => {
      row.addEventListener("pointerenter", () => activate(row));
      row.addEventListener("focus", () => activate(row));
    });
  })();

  // ---------- Reviews carousel ----------
  (function voices() {
    const track = document.querySelector(".voices__track");
    const prev = document.querySelector(".voices__prev");
    const next = document.querySelector(".voices__next");
    if (!track || !prev || !next) return;

    const step = () => {
      const card = track.querySelector(".voice");
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      const atStart = track.scrollLeft <= 2;
      const atEnd = track.scrollLeft >= max;
      // A disabled button drops keyboard focus to <body>; hand it to the other arrow first.
      if (atStart && document.activeElement === prev && !atEnd) next.focus();
      if (atEnd && document.activeElement === next && !atStart) prev.focus();
      prev.disabled = atStart;
      next.disabled = atEnd;
    };
    const move = (dir) => track.scrollBy({ left: dir * step(), behavior: reduceMotion ? "auto" : "smooth" });

    prev.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();

  if (!motion) return;

  // ================= Motion (GSAP available, reduced motion off) =================
  const { gsap, ScrollTrigger } = window;

  try {
    // Intro paragraph: words fill in as it scrolls through the viewport.
    const intro = document.querySelector("[data-words]");
    if (intro && window.SplitText) {
      window.SplitText.create(intro, {
        type: "words",
        aria: "none",
        autoSplit: true,
        onSplit(self) {
          return gsap.fromTo(self.words, { opacity: 0.2 }, {
            opacity: 1,
            ease: "none",
            stagger: 0.08,
            scrollTrigger: { trigger: intro, start: "top 85%", end: "bottom 62%", scrub: 0.6 },
          });
        },
      });
    }

    // Atlas rows draw their rule and slide in as the list arrives.
    ScrollTrigger.batch(".atlas__row", {
      start: "top 92%",
      once: true,
      onEnter: (batch) => batch.forEach((row, i) => {
        window.setTimeout(() => row.classList.add("is-in"), i * 70);
      }),
    });

    const mm = gsap.matchMedia();

    // Ways: pin the section and move the cards sideways (wide screens only).
    mm.add("(min-width: 1024px)", () => {
      const section = document.querySelector(".ways");
      const pin = document.querySelector(".ways__pin");
      const track = document.querySelector(".ways__track");
      if (!section || !pin || !track) return undefined;
      section.classList.add("is-pinned");
      const distance = () => Math.max(0, track.scrollWidth - track.clientWidth);
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
      return () => {
        tween.scrollTrigger && tween.scrollTrigger.kill();
        tween.kill();
        gsap.set(track, { clearProps: "transform" });
        section.classList.remove("is-pinned");
      };
    });

    // Sample week: the line fills as you read; the current day lights up.
    const timeline = document.querySelector(".week__timeline");
    const progress = document.querySelector(".week__progress");
    if (timeline && progress) {
      gsap.fromTo(progress, { scaleY: 0 }, {
        scaleY: 1,
        ease: "none",
        scrollTrigger: { trigger: timeline, start: "top 65%", end: "bottom 65%", scrub: 0.4 },
      });
      document.querySelectorAll(".week__day").forEach((day) => {
        ScrollTrigger.create({
          trigger: day,
          start: "top 65%",
          end: "bottom 65%",
          toggleClass: { targets: day, className: "is-current" },
        });
        ScrollTrigger.create({
          trigger: day,
          start: "top 65%",
          onEnter: () => day.classList.add("is-past"),
          onLeaveBack: () => day.classList.remove("is-past"),
        });
      });
    }

    // Hero copy drifts up and fades slightly as the page scrolls away.
    gsap.to(".home-hero__copy", {
      yPercent: -12,
      opacity: 0.35,
      ease: "none",
      scrollTrigger: { trigger: ".home-hero", start: "top top", end: "bottom top", scrub: true },
    });

    root.classList.add("home-motion");
  } catch (error) {
    // A failed effect must never hide content.
    root.classList.remove("home-motion");
    if (window.console) console.warn("Home motion skipped:", error);
  }
})();

// WanderLux shared behaviour: header, mobile menu, drawers, clocks, newsletter,
// and the motion system (Lenis smooth scroll + GSAP ScrollTrigger/SplitText).
// Every page loads this file first; page scripts can use window.WL.
(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const SplitText = window.SplitText;
  // The head script adds "no-motion" if this file took longer than 2.5 s to run.
  // By then the content has been revealed, so do not hide it again to animate it.
  const canAnimate = !prefersReducedMotion && Boolean(gsap && ScrollTrigger)
    && !root.classList.contains("no-motion");

  // "#caf%C3%A9" -> "café". A malformed hash such as "#%E0%A4%A" would make
  // decodeURIComponent throw, so fall back to the raw text.
  const idFromHash = (hash) => {
    const raw = String(hash || "").replace(/^#/, "");
    try { return decodeURIComponent(raw); } catch { return raw; }
  };

  const header = document.querySelector(".site-header");
  const headerOffset = () => (header ? header.offsetHeight : 0) + 16;

  // Public API for page scripts.
  const WL = (window.WL = {
    motion: canAnimate,
    reduceMotion: prefersReducedMotion,
    lenis: null,
    idFromHash,

    // Scrolls to an element (or selector) below the fixed header.
    scrollTo(target, options = {}) {
      const el = typeof target === "string" ? document.querySelector(target) : target;
      if (!el) return;
      const offset = options.offset ?? -headerOffset();
      if (WL.lenis) {
        WL.lenis.scrollTo(el, { offset, immediate: Boolean(options.immediate), duration: 1.4 });
      } else {
        const top = el.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top, behavior: options.immediate || prefersReducedMotion ? "auto" : "smooth" });
      }
      if (options.focus) el.focus({ preventScroll: true });
    },

    openDrawer,
    closeDrawer,
  });

  // ---------- Scroll locking (menu and drawers) ----------
  const backgroundRegions = () => document.querySelectorAll("main, .site-footer");

  function lockPage(lock, { keepHeader = false } = {}) {
    backgroundRegions().forEach((node) => { node.inert = lock; });
    if (header && !keepHeader) header.inert = lock;
    document.body.style.overflow = lock ? "hidden" : "";
    if (WL.lenis) (lock ? WL.lenis.stop() : WL.lenis.start());
  }

  // ---------- Header: solid after scrolling, hides on the way down ----------
  if (header) {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle("is-scrolled", y > 40);
      const hide = y > lastY && y > 320 &&
        !root.classList.contains("menu-open") &&
        !header.contains(document.activeElement);
      header.classList.toggle("is-hidden", hide);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
    onScroll();
  }

  // ---------- Mobile menu ----------
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");

  function setMenu(open, { returnFocus = true } = {}) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.querySelector(".sr-only").textContent = open ? "Close menu" : "Menu";
    mobileMenu.classList.toggle("is-open", open);
    mobileMenu.inert = !open;
    root.classList.toggle("menu-open", open);
    lockPage(open, { keepHeader: true });
    if (open) {
      const first = mobileMenu.querySelector("a");
      window.setTimeout(() => first && first.focus({ preventScroll: true }), 300);
    } else if (returnFocus) {
      menuToggle.focus();
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });
    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false, { returnFocus: false }));
    });
    window.matchMedia("(min-width: 901px)").addEventListener("change", (event) => {
      if (event.matches && root.classList.contains("menu-open")) setMenu(false, { returnFocus: false });
    });
  }

  // ---------- Drawers (dialog panels, e.g. the itinerary) ----------
  // Markup contract: <aside class="drawer" id="x" role="dialog" aria-modal="true"
  // aria-labelledby="..." tabindex="-1" inert> as a direct child of <body>,
  // plus <div class="drawer-backdrop" data-drawer-backdrop="x"></div>.
  let openDrawerEl = null;

  function focusables(container) {
    return [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
  }

  function openDrawer(drawer, opener) {
    if (!drawer || openDrawerEl === drawer) return;
    if (openDrawerEl) closeDrawer(openDrawerEl, { returnFocus: false });
    const backdrop = document.querySelector(`[data-drawer-backdrop="${drawer.id}"]`);
    drawer._opener = opener || document.activeElement;
    drawer.inert = false;
    drawer.classList.add("is-open");
    if (backdrop) backdrop.classList.add("is-open");
    if (opener) opener.setAttribute("aria-expanded", "true");
    openDrawerEl = drawer;
    lockPage(true);
    window.setTimeout(() => {
      const target = drawer.querySelector("[autofocus]") || drawer;
      target.focus({ preventScroll: true });
    }, 60);
    drawer.dispatchEvent(new CustomEvent("wl:drawer-open"));
  }

  function closeDrawer(drawer, { returnFocus = true } = {}) {
    if (!drawer || !drawer.classList.contains("is-open")) return;
    const backdrop = document.querySelector(`[data-drawer-backdrop="${drawer.id}"]`);
    drawer.classList.remove("is-open");
    if (backdrop) backdrop.classList.remove("is-open");
    drawer.inert = true;
    if (drawer._opener && drawer._opener.setAttribute) drawer._opener.setAttribute("aria-expanded", "false");
    openDrawerEl = null;
    lockPage(false);
    if (returnFocus && drawer._opener && drawer._opener.focus) drawer._opener.focus({ preventScroll: true });
    drawer.dispatchEvent(new CustomEvent("wl:drawer-close"));
  }

  document.addEventListener("click", (event) => {
    const closer = event.target.closest("[data-drawer-close], [data-drawer-backdrop]");
    if (closer && openDrawerEl) closeDrawer(openDrawerEl);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (openDrawerEl) {
        closeDrawer(openDrawerEl);
      } else if (root.classList.contains("menu-open")) {
        setMenu(false);
      }
      return;
    }
    // Keep Tab inside an open drawer.
    if (event.key === "Tab" && openDrawerEl) {
      const items = focusables(openDrawerEl);
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === openDrawerEl)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // ---------- Live local clocks: <time data-tz="Europe/Athens"> ----------
  const clocks = document.querySelectorAll("[data-tz]");
  if (clocks.length) {
    const formatters = {};
    const tick = () => {
      const now = new Date();
      clocks.forEach((el) => {
        const zone = el.dataset.tz;
        try {
          formatters[zone] = formatters[zone] ||
            new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: zone });
          el.textContent = formatters[zone].format(now);
        } catch (err) {
          // Unknown zone: leave the static fallback text in place.
        }
      });
    };
    tick();
    window.setInterval(tick, 20000);
  }

  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  // ---------- Newsletter (footer, client-side only) ----------
  document.querySelectorAll("form[data-newsletter]").forEach((form) => {
    const input = form.querySelector('input[type="email"]');
    const feedback = form.querySelector(".form-feedback");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value.trim();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      input.setAttribute("aria-invalid", String(!ok));
      feedback.classList.toggle("is-error", !ok);
      feedback.classList.toggle("is-success", ok);
      feedback.textContent = ok
        ? "Subscribed. The first postcard arrives next month."
        : "Enter an email address like name@example.com.";
      if (ok) form.reset();
    });
  });

  // ---------- In-page anchor links scroll below the header ----------
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href*="#"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey) return;
    const url = new URL(link.href, window.location.href);
    if (url.pathname !== window.location.pathname || !url.hash || url.hash === "#") return;
    const target = document.getElementById(idFromHash(url.hash));
    if (!target) return;
    event.preventDefault();
    WL.scrollTo(target, { focus: target.tabIndex >= 0 || target.id === "main" });
    history.pushState(null, "", url.hash);
  });

  // ---------- Motion ----------
  if (!canAnimate) {
    root.classList.add("no-motion");
    return;
  }

  try {
    const plugins = [ScrollTrigger];
    if (SplitText) plugins.push(SplitText);
    gsap.registerPlugin(...plugins);

    // Smooth scrolling (desktop wheel only; touch keeps native scrolling).
    if (window.Lenis) {
      WL.lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 0.95, autoRaf: false });
      WL.lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => WL.lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // Fade-in for [data-reveal] (default) elements, batched so siblings stagger.
    const fadeEls = gsap.utils.toArray('[data-reveal]:not([data-reveal="clip"])');
    if (fadeEls.length) {
      gsap.set(fadeEls, { y: 26 });
      ScrollTrigger.batch(fadeEls, {
        start: "top 90%",
        once: true,
        onEnter: (batch) => gsap.to(batch, {
          opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: 0.08, overwrite: true,
        }),
      });
    }

    // Clip reveal for large images: the frame opens upward while the photo settles.
    gsap.utils.toArray('[data-reveal="clip"]').forEach((frame) => {
      const img = frame.querySelector("img");
      const tl = gsap.timeline({ scrollTrigger: { trigger: frame, start: "top 85%", once: true } });
      tl.fromTo(frame, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.25, ease: "expo.inOut" });
      if (img) tl.from(img, { scale: 1.22, duration: 1.7, ease: "expo.out" }, 0.1);
    });

    // Parallax: data-parallax="0.6" moves an image inside its frame while scrolling.
    gsap.utils.toArray("[data-parallax]").forEach((el) => {
      const amount = parseFloat(el.dataset.parallax) || 0.5;
      const trigger = el.closest(".media, .page-hero, section") || el;
      gsap.fromTo(el, { yPercent: -7 * amount }, {
        yPercent: 7 * amount,
        ease: "none",
        scrollTrigger: { trigger, start: "top bottom", end: "bottom top", scrub: true },
      });
    });

    // Counters: <span data-count="3200">3,200</span>
    gsap.utils.toArray("[data-count]").forEach((el) => {
      const end = parseFloat(el.dataset.count);
      if (Number.isNaN(end)) return;
      const suffix = el.dataset.countSuffix || "";
      const state = { v: 0 };
      gsap.to(state, {
        v: end,
        duration: 1.8,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
        onUpdate: () => { el.textContent = Math.round(state.v).toLocaleString("en-US") + suffix; },
      });
    });

    // Page hero photo settles in on load.
    const heroImg = document.querySelector(".page-hero__media img");
    if (heroImg) gsap.from(heroImg, { scale: 1.14, duration: 2.2, ease: "expo.out" });

    // Headlines rise line by line. data-split="hero" plays on load, others on scroll.
    const splitTargets = gsap.utils.toArray("[data-split]");
    const showSplit = (el) => gsap.set(el, { visibility: "visible" });
    if (splitTargets.length) {
      const fontsReady = Promise.race([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        // Budget counted from navigation start, not from when this file ran,
        // so a slow font never keeps the headline hidden past about 1.2 s.
        new Promise((resolve) => window.setTimeout(resolve, Math.max(0, 1200 - performance.now()))),
      ]);
      fontsReady.then(() => {
        splitTargets.forEach((el) => {
          if (!SplitText) { showSplit(el); return; }
          const isHero = el.dataset.split === "hero";
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "split-line",
            autoSplit: true,
            onSplit(self) {
              showSplit(el);
              return gsap.from(self.lines, {
                yPercent: 108,
                duration: isHero ? 1.35 : 1.1,
                ease: "expo.out",
                stagger: 0.09,
                delay: isHero ? 0.2 : 0,
                scrollTrigger: isHero ? undefined : { trigger: el, start: "top 88%", once: true },
              });
            },
          });
        });
        ScrollTrigger.refresh();
      });
    }

    // Recalculate positions once images and page scripts (pins) are in place.
    window.addEventListener("load", () => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      if (window.location.hash) {
        const target = document.getElementById(idFromHash(window.location.hash));
        if (target) WL.scrollTo(target, { immediate: true });
      }
    });

    root.classList.add("motion-ready");
  } catch (err) {
    // Anything unexpected: show everything rather than leave content hidden.
    root.classList.add("no-motion");
    WL.motion = false;
    console.warn("WanderLux motion disabled:", err);
  }
})();

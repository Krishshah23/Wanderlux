// Destinations page: search, theme filter and price sort for the nine places,
// plus the itinerary, a shortlist kept in localStorage and shown in a drawer.
// Depends on js/main.js (window.WL) for scrolling and the drawer.
(() => {
  const list = document.getElementById("dest-list");
  if (!list) return;

  const WL = window.WL;
  const STORAGE_KEY = "wanderlux_itinerary";

  // The order in the HTML is the "Recommended" order; keep a copy of it.
  const cards = [...list.querySelectorAll(".dest-card")];

  const header = document.querySelector(".site-header");
  const toolbar = document.querySelector(".dest-toolbar");
  const searchInput = document.getElementById("search-destination");
  const chips = [...document.querySelectorAll("[data-theme-filter]")];
  const sortSelect = document.getElementById("sort-price");
  const results = document.getElementById("dest-results");
  const empty = document.getElementById("dest-empty");
  const emptyMessage = document.getElementById("dest-empty-message");
  const emptyHint = document.getElementById("dest-empty-hint");
  const resetButton = document.getElementById("reset-filters");

  const drawer = document.getElementById("itinerary-drawer");
  const toggle = document.getElementById("itinerary-toggle");
  const countEl = document.getElementById("itinerary-count");
  const itemsEl = document.getElementById("itinerary-list");
  const drawerEmpty = document.getElementById("itinerary-empty");
  const clearButton = document.getElementById("clear-itinerary");
  const closeButton = drawer.querySelector("[data-drawer-close]");
  const status = document.getElementById("itinerary-status");

  const price = (card) => Number(card.dataset.price);

  // On short screens (zoomed in, landscape phones) the toolbar scrolls away with
  // the page instead of sticking, so it only covers content while it is sticky.
  const toolbarSticks = () => getComputedStyle(toolbar).position === "sticky";

  // Height of what is pinned to the top of the screen, so scrolled-to content isn't hidden under it.
  const stickyOffset = () => (header ? header.offsetHeight : 0) + (toolbarSticks() ? toolbar.offsetHeight : 0) + 16;

  // Bottom edge, on screen, of whatever is pinned over the top of the page.
  const pinnedBottom = () => {
    if (toolbarSticks()) return toolbar.getBoundingClientRect().bottom;
    return header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
  };

  // ---------- Search, filter and sort ----------

  // Lower case without accents, so "ile" also finds "Île-de-France".
  const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

  // A search matches the place name or its region (which includes the country).
  const searchText = new Map(cards.map((card) => {
    const region = card.querySelector(".dest-card__region");
    return [card, normalize(`${card.dataset.name} ${region ? region.textContent : ""}`)];
  }));

  let theme = "all";

  function applyFilters() {
    const query = normalize(searchInput.value);
    let shown = 0;

    cards.forEach((card) => {
      const match = (theme === "all" || card.dataset.theme === theme) && searchText.get(card).includes(query);
      card.hidden = !match;
      if (match) shown += 1;
    });

    // Sort a copy so `cards` keeps the recommended order for "none".
    // Array sort is stable, so places with the same price keep that order too.
    const order = [...cards];
    if (sortSelect.value === "low") order.sort((a, b) => price(a) - price(b));
    if (sortSelect.value === "high") order.sort((a, b) => price(b) - price(a));
    order.forEach((card) => list.appendChild(card)); // appendChild moves a node that is already in the list

    results.textContent = `Showing ${shown} of ${cards.length} places`;
    empty.hidden = shown > 0;
    if (!shown) {
      // textContent, never innerHTML: the search text is whatever the visitor typed.
      emptyMessage.textContent = `No places match “${searchInput.value.trim()}”.`;
      emptyHint.textContent = theme === "all"
        ? "Try a country or a region, or show all nine again."
        : `You are only looking at ${theme} trips. Show all nine to search every place.`;
    }

    // Cards moved, so scroll-triggered animations need fresh positions.
    if (WL.motion && window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  // After a change made while scrolled down the list, bring its first card back into view.
  function showResultsTop() {
    if (results.getBoundingClientRect().top < pinnedBottom()) {
      WL.scrollTo(results, { offset: -stickyOffset() });
    }
  }

  function update() {
    applyFilters();
    // Wait a frame: when the list gets shorter the browser clamps the scroll
    // position, and Lenis only learns the new position from that scroll event.
    window.requestAnimationFrame(showResultsTop);
  }

  function setTheme(value) {
    theme = value;
    chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.themeFilter === value)));
  }

  searchInput.addEventListener("input", update);
  sortSelect.addEventListener("change", update);
  chips.forEach((chip) => chip.addEventListener("click", () => {
    setTheme(chip.dataset.themeFilter);
    update();
  }));
  // On phones the chips scroll sideways under a fade. Focus alone does not move
  // a chip that is already partly on screen, so bring it fully clear of the fade
  // (the strip's scroll-padding sets how far). Only the strip scrolls.
  chips.forEach((chip) => chip.addEventListener("focus", () => {
    const strip = chip.parentElement;
    const chipBox = chip.getBoundingClientRect();
    const stripBox = strip.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(strip).scrollPaddingRight) || 0;
    const overRight = chipBox.right - (stripBox.right - pad);
    const overLeft = (stripBox.left + (parseFloat(getComputedStyle(strip).scrollPaddingLeft) || 0)) - chipBox.left;
    if (overRight > 0) strip.scrollBy({ left: overRight, behavior: "auto" });
    else if (overLeft > 0) strip.scrollBy({ left: -overLeft, behavior: "auto" });
  }));

  resetButton.addEventListener("click", () => {
    searchInput.value = "";
    sortSelect.value = "none";
    setTheme("all");
    applyFilters();
    // The reset button disappears with the empty state, so give focus a sensible home.
    searchInput.focus();
  });

  // ---------- Itinerary ----------

  // Reads the saved shortlist. Anything unexpected (not JSON, not an array,
  // items without a name) is skipped, so old or broken data never breaks the page.
  function loadItinerary() {
    let data;
    try {
      data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (err) {
      return [];
    }
    if (!Array.isArray(data)) return [];
    return data
      .filter((item) => item && typeof item.name === "string" && item.name.trim())
      .map((item) => ({
        name: item.name.trim(),
        theme: typeof item.theme === "string" ? item.theme : "",
        price: Number(item.price) > 0 ? Number(item.price) : null,
      }));
  }

  function saveItinerary() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(itinerary));
    } catch (err) {
      // Storage full or blocked (private mode): the list still works until the page closes.
    }
  }

  let itinerary = loadItinerary();

  const cardFor = (name) => cards.find((card) => card.dataset.name === name);
  const isSaved = (name) => itinerary.some((item) => item.name === name);

  function announce(message) {
    status.textContent = message;
  }

  // One row in the drawer. Stored names are shown with textContent so they stay plain text.
  function itemRow(item, index) {
    const li = document.createElement("li");
    li.className = "dest-drawer__item";

    const name = document.createElement("p");
    name.className = "dest-drawer__name";
    name.textContent = item.name;
    li.append(name);

    const card = cardFor(item.name);
    const region = card && card.querySelector(".dest-card__region");
    if (region) {
      const where = document.createElement("p");
      where.className = "dest-drawer__meta";
      where.textContent = region.textContent;
      li.append(where);
    }
    if (item.price) {
      const rate = document.createElement("p");
      rate.className = "dest-drawer__meta";
      rate.textContent = `From $${item.price.toLocaleString("en-US")} a day per traveler`;
      li.append(rate);
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn btn--sm btn--ghost remove-item";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${item.name}`);
    remove.addEventListener("click", () => removeAt(index));
    li.append(remove);

    return li;
  }

  // Draws everything that depends on the itinerary: count, drawer list and card buttons.
  function render() {
    countEl.textContent = String(itinerary.length);
    itemsEl.replaceChildren(...itinerary.map(itemRow));
    drawerEmpty.hidden = itinerary.length > 0;
    clearButton.disabled = itinerary.length === 0;

    cards.forEach((card) => {
      const button = card.querySelector(".itinerary-btn");
      const name = card.dataset.name;
      const saved = isSaved(name);
      button.classList.toggle("is-saved", saved);
      button.textContent = saved ? "In your itinerary" : "Add to itinerary";
      // Names start with the visible text (label in name) and add the place,
      // so the nine buttons can be told apart in a list of buttons.
      if (saved) {
        // Once saved, the button opens the drawer rather than toggling, so it
        // is announced as a dialog opener, not as a pressed button.
        button.setAttribute("aria-label", `In your itinerary: ${name}, open itinerary`);
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-controls", drawer.id);
        if (!button.hasAttribute("aria-expanded")) button.setAttribute("aria-expanded", "false");
      } else {
        button.setAttribute("aria-label", `Add to itinerary: ${name}`);
        ["aria-haspopup", "aria-controls", "aria-expanded"].forEach((attr) => button.removeAttribute(attr));
      }
    });
  }

  function commit() {
    saveItinerary();
    render();
  }

  function add(card) {
    itinerary.push({ name: card.dataset.name, theme: card.dataset.theme, price: price(card) });
    commit();
    announce(`${card.dataset.name} added to your itinerary.`);
    // A small bump on the counter shows where the place went.
    if (WL.motion && window.gsap) {
      window.gsap.fromTo(countEl, { scale: 1.45 }, { scale: 1, duration: 0.6, ease: "back.out(3)" });
    }
  }

  function removeAt(index) {
    const [removed] = itinerary.splice(index, 1);
    commit();
    announce(`${removed.name} removed from your itinerary.`);
    // The focused button was just removed: move focus to the next one, or to Close.
    const buttons = itemsEl.querySelectorAll(".remove-item");
    (buttons[Math.min(index, buttons.length - 1)] || closeButton).focus();
  }

  // "Add to itinerary" on a card; once saved, the same button opens the drawer instead.
  list.addEventListener("click", (event) => {
    const button = event.target.closest(".itinerary-btn");
    if (!button) return;
    const card = button.closest(".dest-card");
    if (isSaved(card.dataset.name)) {
      WL.openDrawer(drawer, button);
    } else {
      add(card);
    }
  });

  toggle.addEventListener("click", () => WL.openDrawer(drawer, toggle));

  // main.js marks the opener aria-expanded="false" on close. If that place was
  // removed while the drawer was open, its button adds again and opens nothing.
  drawer.addEventListener("wl:drawer-close", () => {
    cards.forEach((card) => {
      const button = card.querySelector(".itinerary-btn");
      if (!button.classList.contains("is-saved")) button.removeAttribute("aria-expanded");
    });
  });

  clearButton.addEventListener("click", () => {
    itinerary = [];
    commit();
    announce("Your itinerary is empty.");
    closeButton.focus(); // "Clear all" is now disabled and can't keep focus
  });

  // Keep several open tabs in step.
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      itinerary = loadItinerary();
      render();
    }
  });

  // ---------- Arriving at a place (destinations.html#bali) ----------
  function showTarget({ immediate }) {
    const id = WL.idFromHash(window.location.hash); // safe for malformed hashes
    const card = id && document.getElementById(id);
    if (!card || !card.classList.contains("dest-card") || card.hidden) return;
    WL.scrollTo(card, { immediate, offset: -stickyOffset() });
    card.classList.add("is-target");
    window.setTimeout(() => card.classList.remove("is-target"), 2400);
  }

  // On "load" so images and fonts have settled; this runs after main.js's own
  // load handler, which doesn't know about the sticky toolbar.
  window.addEventListener("load", () => showTarget({ immediate: true }));
  window.addEventListener("hashchange", () => showTarget({ immediate: false }));

  applyFilters();
  render();
})();

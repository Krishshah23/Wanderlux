// Destinations page: the nine cards, search/filter/sort, the itinerary drawer and
// how the page copes with old or broken itinerary data in localStorage.
const URL_PATH = "/pages/destinations.html";
const STORAGE_KEY = "wanderlux_itinerary";

// Single source of truth from docs/design-system.md, section 8.
const PLACES = [
  { key: "santorini", name: "Santorini", theme: "island", price: 340, tz: "Europe/Athens" },
  { key: "maldives", name: "Maldives", theme: "island", price: 480, tz: "Indian/Maldives" },
  { key: "swiss", name: "Swiss Alps", theme: "nature", price: 400, tz: "Europe/Zurich" },
  { key: "bali", name: "Bali", theme: "wellness", price: 260, tz: "Asia/Makassar" },
  { key: "africa", name: "Serengeti", theme: "adventure", price: 340, tz: "Africa/Dar_es_Salaam" },
  { key: "paris", name: "Paris", theme: "city", price: 300, tz: "Europe/Paris" },
  { key: "iceland", name: "Iceland", theme: "nature", price: 310, tz: "Atlantic/Reykjavik" },
  { key: "dubai", name: "Dubai", theme: "city", price: 360, tz: "Asia/Dubai" },
  { key: "tokyo", name: "Tokyo", theme: "city", price: 280, tz: "Asia/Tokyo" },
];

// Names of the cards a visitor can currently see, in on-screen order.
const visibleCards = (page) => page.$$eval(".dest-card", (cards) => cards
  .filter((card) => !card.hidden && getComputedStyle(card).display !== "none")
  .map((card) => ({ name: card.dataset.name, price: Number(card.dataset.price) })));

const count = async (page) => (await page.textContent("#itinerary-count")).trim();
const stored = (page) => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);

// Opens the page with a given raw localStorage value already in place.
async function openWithStorage(open, raw) {
  const opened = await open(URL_PATH);
  await opened.page.evaluate(([key, value]) => localStorage.setItem(key, value), [STORAGE_KEY, raw]);
  await opened.page.reload({ waitUntil: "load" });
  return opened;
}

async function search(page, text) {
  await page.fill("#search-destination", text);
  await page.waitForTimeout(50);
}

module.exports = async ({ step, open, assert }) => {
  await step("destinations: nine cards with the exact keys, names, themes and prices", async () => {
    const { page, context } = await open(URL_PATH);
    const cards = await page.$$eval(".dest-card", (els) => els.map((el) => ({
      id: el.id,
      key: el.dataset.key,
      name: el.dataset.name,
      theme: el.dataset.theme,
      price: Number(el.dataset.price),
      tz: (el.querySelector("time[data-tz]") || {}).dataset?.tz,
      alt: (el.querySelector("img") || {}).alt || "",
      highlights: el.querySelectorAll(".dest-card__highlights li").length,
      priceText: (el.querySelector(".dest-card__price") || {}).textContent || "",
      button: (el.querySelector("button.itinerary-btn") || {}).textContent || "",
      label: (el.querySelector("button.itinerary-btn") || { getAttribute: () => null }).getAttribute("aria-label"),
      pressed: (el.querySelector("button.itinerary-btn") || { hasAttribute: () => true }).hasAttribute("aria-pressed"),
    })));
    assert.equal(cards.length, 9, "number of .dest-card");
    PLACES.forEach((place, i) => {
      const card = cards[i];
      assert.equal(card.id, place.key, `card ${i + 1} id`);
      assert.equal(card.key, place.key, `${place.key} data-key`);
      assert.equal(card.name, place.name, `${place.key} data-name`);
      assert.equal(card.theme, place.theme, `${place.key} data-theme`);
      assert.equal(card.price, place.price, `${place.key} data-price`);
      assert.equal(card.tz, place.tz, `${place.key} clock time zone`);
      assert.ok(card.alt.trim().length > 10, `${place.key} photo has descriptive alt text`);
      assert.equal(card.highlights, 3, `${place.key} has three highlights`);
      assert.match(card.priceText.replace(/\s+/g, " "), new RegExp(`From \\$${place.price} a day`), `${place.key} price line`);
      assert.equal(card.button.trim(), "Add to itinerary", `${place.key} button text`);
      assert.equal(card.pressed, false, `${place.key} button is not a toggle (it opens the itinerary once saved)`);
      assert.equal(card.label, `Add to itinerary: ${place.name}`, `${place.key} button names its place`);
    });
    assert.equal((await page.textContent(".dest-results")).trim(), "Showing 9 of 9 places");
    assert.equal(await page.getAttribute(".dest-results", "aria-live"), "polite", "results line is a polite live region");
    await context.close();
  });

  await step("destinations: toolbar controls have the names from the brief", async () => {
    const { page, context } = await open(URL_PATH);
    assert.equal((await page.textContent('label[for="search-destination"]')).trim(), "Search");
    const options = await page.$$eval("#sort-price option", (els) => els.map((el) => [el.value, el.textContent.trim()]));
    assert.deepEqual(options, [["none", "Recommended"], ["low", "Price: low to high"], ["high", "Price: high to low"]]);
    assert.equal(await page.getAttribute("#itinerary-toggle", "aria-controls"), "itinerary-drawer");
    assert.equal(await page.getAttribute("#itinerary-toggle", "aria-expanded"), "false");
    await context.close();
  });

  // base.css resets margins on every ul with a class, which once glued the
  // highlights' top rule to the card line. Check the real gap on screen.
  await step("destinations: the card line and the highlights have room between them", async () => {
    for (const width of [1440, 390]) {
      const { page, context } = await open(URL_PATH, { viewport: { width, height: 900 } });
      const gaps = await page.$$eval(".dest-card", (cards) => cards.map((card) => {
        const line = card.querySelector(".dest-card__line").getBoundingClientRect();
        const list = card.querySelector(".dest-card__highlights").getBoundingClientRect();
        // In the panorama layout the list sits beside the line, not under it.
        return list.top >= line.bottom - 1 ? Math.round(list.top - line.bottom) : null;
      }));
      gaps.forEach((gap, i) => {
        if (gap !== null) assert.ok(gap >= 16, `${width}px card ${i + 1}: gap ${gap}px between line and highlights`);
      });
      await context.close();
    }
  });

  await step("destinations: without JavaScript all nine places show and dead controls are hidden", async () => {
    const { page, context } = await open(URL_PATH, { javaScriptEnabled: false });
    assert.equal(await page.$$eval(".dest-card", (els) => els.filter((el) => el.offsetParent !== null).length), 9);
    assert.ok(!(await page.isVisible(".dest-toolbar")), "toolbar hidden");
    assert.equal(await page.$$eval(".itinerary-btn", (els) => els.filter((el) => el.offsetParent !== null).length), 0, "no itinerary buttons");
    assert.ok(!(await page.evaluate(() => document.querySelector("main").innerText.includes("--:--"))), "no empty clock placeholders");
    await context.close();
  });

  await step('destinations: search "par" shows only Paris', async () => {
    const { page, context } = await open(URL_PATH);
    await search(page, "par");
    assert.deepEqual((await visibleCards(page)).map((c) => c.name), ["Paris"]);
    assert.equal((await page.textContent(".dest-results")).trim(), "Showing 1 of 9 places");
    await context.close();
  });

  await step("destinations: the City chip shows three places and is the only pressed chip", async () => {
    const { page, context } = await open(URL_PATH);
    const labels = await page.$$eval("button.chip[data-theme-filter]", (els) => els.map((el) => el.textContent.trim()));
    assert.deepEqual(labels, ["All", "Island", "Wellness", "Adventure", "Nature", "City"]);
    await page.click('button.chip[data-theme-filter="city"]');
    assert.deepEqual((await visibleCards(page)).map((c) => c.name), ["Paris", "Dubai", "Tokyo"]);
    const pressed = await page.$$eval("button.chip[data-theme-filter]", (els) => els
      .filter((el) => el.getAttribute("aria-pressed") === "true").map((el) => el.dataset.themeFilter));
    assert.deepEqual(pressed, ["city"]);
    await context.close();
  });

  await step("destinations: sorting by price (low, high) and back to the original order", async () => {
    const { page, context } = await open(URL_PATH);
    await page.selectOption("#sort-price", "low");
    let cards = await visibleCards(page);
    assert.equal(cards[0].price, 260, "cheapest first");
    assert.deepEqual(cards.map((c) => c.price), [...cards.map((c) => c.price)].sort((a, b) => a - b));
    // Santorini and Serengeti cost the same: a stable sort keeps their original order.
    const names = cards.map((c) => c.name);
    assert.ok(names.indexOf("Santorini") < names.indexOf("Serengeti"), "ties keep their original order");
    await page.selectOption("#sort-price", "high");
    cards = await visibleCards(page);
    assert.equal(cards[0].price, 480, "most expensive first");
    await page.selectOption("#sort-price", "none");
    assert.deepEqual((await visibleCards(page)).map((c) => c.name), PLACES.map((p) => p.name));
    await context.close();
  });

  await step('destinations: search "zzz" shows the empty state and "Show all nine" resets everything', async () => {
    const { page, context } = await open(URL_PATH);
    await page.click('button.chip[data-theme-filter="island"]');
    await page.selectOption("#sort-price", "high");
    await search(page, "zzz");
    assert.equal((await visibleCards(page)).length, 0);
    assert.ok(await page.isVisible(".dest-empty"), ".dest-empty visible");
    assert.match(await page.textContent(".dest-empty"), /No places match .zzz./);
    await page.click("#reset-filters");
    assert.equal((await visibleCards(page)).length, 9);
    assert.ok(!(await page.isVisible(".dest-empty")), ".dest-empty hidden again");
    assert.equal(await page.inputValue("#search-destination"), "");
    assert.equal(await page.inputValue("#sort-price"), "none");
    assert.equal(await page.getAttribute('button.chip[data-theme-filter="all"]', "aria-pressed"), "true");
    assert.deepEqual((await visibleCards(page)).map((c) => c.name), PLACES.map((p) => p.name));
    await context.close();
  });

  await step("destinations: adding Bali twice saves it once, announces it and survives a reload", async () => {
    const { page, context } = await open(URL_PATH);
    const bali = page.locator("#bali .itinerary-btn");
    await bali.click();
    assert.equal(await count(page), "1");
    assert.equal((await bali.textContent()).trim(), "In your itinerary");
    assert.equal(await bali.getAttribute("aria-label"), "In your itinerary: Bali, open itinerary");
    assert.equal(await bali.getAttribute("aria-haspopup"), "dialog");
    assert.equal(await bali.getAttribute("aria-controls"), "itinerary-drawer");
    const announced = await page.$$eval('[aria-live="polite"], [role="status"]', (els) => els.map((el) => el.textContent.trim()));
    assert.ok(announced.includes("Bali added to your itinerary."), `announcement, got ${JSON.stringify(announced)}`);
    // The second click opens the drawer instead of adding Bali again.
    await bali.click();
    await page.waitForTimeout(150);
    assert.ok(await page.$eval("#itinerary-drawer", (el) => el.classList.contains("is-open")), "drawer opened");
    await page.keyboard.press("Escape");
    assert.equal(await count(page), "1");
    assert.deepEqual(JSON.parse(await stored(page)), [{ name: "Bali", theme: "wellness", price: 260 }]);
    await page.reload({ waitUntil: "load" });
    assert.equal(await count(page), "1", "count after reload");
    assert.equal(await page.getAttribute("#bali .itinerary-btn", "aria-haspopup"), "dialog", "still saved after reload");
    await context.close();
  });

  await step("destinations: Remove takes a place out of the drawer list", async () => {
    const { page, context } = await open(URL_PATH);
    await page.click("#paris .itinerary-btn");
    await page.click("#itinerary-toggle");
    await page.waitForTimeout(150);
    assert.deepEqual(await page.$$eval("#itinerary-list li", (els) => els.length), 1);
    assert.equal(await page.getAttribute("#itinerary-list .remove-item", "aria-label"), "Remove Paris");
    assert.match(await page.textContent("#itinerary-list"), /From \$300 a day/);
    await page.click("#itinerary-list .remove-item");
    assert.equal(await count(page), "0");
    assert.equal(await page.$$eval("#itinerary-list li", (els) => els.length), 0);
    assert.ok(await page.isVisible("#itinerary-empty"), "empty state shown");
    assert.ok(await page.evaluate(() => document.getElementById("itinerary-drawer").contains(document.activeElement)), "focus stays in the drawer");
    assert.equal(await page.getAttribute("#paris .itinerary-btn", "aria-label"), "Add to itinerary: Paris");
    assert.equal(await page.getAttribute("#paris .itinerary-btn", "aria-haspopup"), null);
    await context.close();
  });

  await step('destinations: "Clear all" empties the itinerary', async () => {
    const { page, context } = await open(URL_PATH);
    await page.click("#tokyo .itinerary-btn");
    await page.click("#iceland .itinerary-btn");
    assert.equal(await count(page), "2");
    await page.click("#itinerary-toggle");
    await page.waitForTimeout(150);
    await page.click("#clear-itinerary");
    assert.equal(await count(page), "0");
    assert.deepEqual(JSON.parse(await stored(page)), []);
    assert.ok(await page.isVisible("#itinerary-empty"), "empty state shown");
    const plan = await page.$eval("#itinerary-drawer a", (a) => ({ text: a.textContent.trim(), href: a.getAttribute("href") }));
    assert.deepEqual(plan, { text: "Plan this trip", href: "appointment.html" });
    await context.close();
  });

  await step("destinations: drawer opens from the toggle, traps focus, Escape closes and focus returns", async () => {
    const { page, context } = await open(URL_PATH);
    const toggle = page.locator("#itinerary-toggle");
    assert.match((await toggle.textContent()).replace(/\s+/g, " "), /Your itinerary/);
    await toggle.click();
    await page.waitForTimeout(150);
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    assert.ok(await page.evaluate(() => document.getElementById("itinerary-drawer").contains(document.activeElement)), "focus inside the drawer");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(100);
    assert.ok(!(await page.$eval("#itinerary-drawer", (el) => el.classList.contains("is-open"))), "drawer closed");
    assert.ok(await toggle.evaluate((el) => el === document.activeElement), "focus back on the toggle");
    await context.close();
  });

  await step('destinations: localStorage "not json" still loads, with an empty itinerary', async () => {
    const { page, context, errors } = await openWithStorage(open, "not json");
    await page.waitForTimeout(300);
    assert.equal(await count(page), "0");
    assert.deepEqual(errors, [], "page errors");
    await page.click("#maldives .itinerary-btn");
    assert.deepEqual(JSON.parse(await stored(page)), [{ name: "Maldives", theme: "island", price: 480 }]);
    await context.close();
  });

  await step("destinations: non-array data and items without names are skipped", async () => {
    let opened = await openWithStorage(open, JSON.stringify({ name: "Bali" }));
    assert.equal(await count(opened.page), "0", "an object instead of an array");
    await opened.context.close();
    opened = await openWithStorage(open, JSON.stringify([null, 5, "Paris", { theme: "city" }, { name: "  " }, { name: "Paris", price: 300 }]));
    assert.equal(await count(opened.page), "1", "only the valid item counts");
    assert.deepEqual(opened.errors, []);
    await opened.context.close();
  });

  await step('destinations: an old item ("Bali Serenity", $220) renders and can be removed', async () => {
    const { page, context, errors } = await openWithStorage(open, JSON.stringify([{ name: "Bali Serenity", theme: "wellness", price: 220 }]));
    assert.equal(await count(page), "1");
    await page.click("#itinerary-toggle");
    await page.waitForTimeout(150);
    const text = (await page.textContent("#itinerary-list")).replace(/\s+/g, " ");
    assert.match(text, /Bali Serenity/);
    assert.match(text, /From \$220 a day/);
    await page.click('#itinerary-list .remove-item[aria-label="Remove Bali Serenity"]');
    assert.equal(await count(page), "0");
    assert.deepEqual(JSON.parse(await stored(page)), []);
    assert.deepEqual(errors, []);
    await context.close();
  });

  await step("destinations: a stored name containing HTML renders as plain text", async () => {
    const evil = "<img src=x onerror=window.__x=1>";
    const { page, context } = await openWithStorage(open, JSON.stringify([{ name: evil, theme: "city", price: 1 }]));
    await page.click("#itinerary-toggle");
    await page.waitForTimeout(300);
    assert.ok((await page.textContent("#itinerary-list")).includes(evil), "name shown as text");
    assert.equal(await page.$$eval("#itinerary-list img", (els) => els.length), 0, "no img element created");
    assert.equal(await page.evaluate(() => typeof window.__x), "undefined");
    await context.close();
  });

  await step("destinations: #tokyo in the URL scrolls Tokyo into view below the toolbar", async () => {
    const { page, context } = await open(`${URL_PATH}#tokyo`);
    await page.waitForTimeout(1200);
    const box = await page.evaluate(() => {
      const card = document.getElementById("tokyo").getBoundingClientRect();
      const bar = document.querySelector(".dest-toolbar").getBoundingClientRect();
      return { top: card.top, barBottom: bar.bottom, vh: window.innerHeight, scrollY: window.scrollY };
    });
    assert.ok(box.scrollY > 1000, `page scrolled (scrollY ${box.scrollY})`);
    assert.ok(box.top >= box.barBottom - 1, `card top ${box.top} is below the toolbar (${box.barBottom})`);
    assert.ok(box.top < box.vh / 2, `card top ${box.top} is in the upper half of the viewport`);
    await context.close();
  });

  await step("destinations: the toolbar sticks under the header while browsing", async () => {
    for (const width of [360, 390]) {
      const { page, context } = await open(URL_PATH, { viewport: { width, height: 800 } });
      await page.evaluate(() => document.getElementById("iceland").scrollIntoView());
      await page.waitForTimeout(400);
      const top = await page.$eval(".dest-toolbar", (el) => el.getBoundingClientRect().top);
      assert.ok(top >= 0 && top <= 80, `${width}px: toolbar top ${top}`);
      // Every control except the sideways-scrolling chip row must fit on screen.
      const outside = await page.$$eval("#search-destination, #sort-price, #itinerary-toggle", (els) => els
        .filter((el) => { const r = el.getBoundingClientRect(); return r.left < 0 || r.right > window.innerWidth; })
        .map((el) => el.id));
      assert.deepEqual(outside, [], `${width}px: controls outside the screen`);
      await context.close();
    }
  });

  await step("destinations: each daily rate x 1.08 equals the home calculator for 1 traveler, 1 day, classic, regular", async () => {
    const { page, context } = await open(URL_PATH);
    const prices = await page.$$eval(".dest-card", (els) => els.map((el) => ({ key: el.dataset.key, price: Number(el.dataset.price) })));
    await context.close();

    const home = await open("/index.html");
    const usd = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
    assert.ok(await home.page.$("#calculator-form"), "home page has #calculator-form");
    for (const { key, price } of prices) {
      await home.page.selectOption("#destination", key);
      await home.page.fill("#travelers", "1");
      await home.page.fill("#days", "1");
      await home.page.selectOption("#style", "classic");
      await home.page.selectOption("#season", "regular");
      await home.page.setChecked("#flights", false, { force: true });
      await home.page.setChecked("#insurance", false, { force: true });
      await home.page.$eval("#calculator-form", (form) => form.requestSubmit());
      await home.page.waitForTimeout(100);
      const text = (await home.page.textContent("#calc-result")).replace(/\s+/g, " ");
      const expected = usd(price * 1.08);
      assert.ok(new RegExp(`\\${expected}(?![\\d,])`).test(text), `${key}: expected ${expected} in "${text.slice(0, 120)}"`);
    }
    await home.context.close();
  });
};

// Home page: calculator pricing and validation, hero planner, Atlas index,
// FAQ, testimonials carousel and the hero slideshow control.
const KEYS = ["santorini", "maldives", "swiss", "bali", "africa", "paris", "iceland", "dubai", "tokyo"];

const usd = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

// Fills the calculator and submits it. Values left undefined are not touched.
async function fillCalculator(page, v) {
  if (v.destination !== undefined) await page.selectOption("#destination", v.destination);
  if (v.travelers !== undefined) await page.fill("#travelers", String(v.travelers));
  if (v.days !== undefined) await page.fill("#days", String(v.days));
  if (v.style !== undefined) await page.selectOption("#style", v.style);
  if (v.season !== undefined) await page.selectOption("#season", v.season);
  if (v.flights !== undefined) await page.setChecked("#flights", v.flights);
  if (v.insurance !== undefined) await page.setChecked("#insurance", v.insurance);
  await page.click('#calculator-form button[type="submit"]');
}

const resultText = (page) => page.locator("#calc-result").innerText();

module.exports = async ({ step, open, assert }) => {
  await step("calculator: Maldives, 2 travelers, 5 days, luxury, peak, flights and insurance = $10,276", async () => {
    const { page, context } = await open("/index.html");
    await fillCalculator(page, { destination: "maldives", travelers: 2, days: 5, style: "luxury", season: "peak", flights: true, insurance: true });
    await page.waitForFunction(() => document.querySelector("#calc-result").innerText.includes("$10,276"), null, { timeout: 4000 });
    const text = await resultText(page);
    assert.ok(text.includes("$8,700"), "styled stay $8,700 in breakdown");
    assert.ok(text.includes("$760"), "flights $760");
    assert.ok(text.includes("$120"), "insurance $120");
    assert.ok(text.includes("$696"), "planning fee $696");
    await context.close();
  });

  await step("calculator: empty submit asks for the missing details", async () => {
    const { page, context } = await open("/index.html");
    await page.click('#calculator-form button[type="submit"]');
    const text = await resultText(page);
    assert.ok(text.includes("to see your estimate"), text);
    assert.ok(!text.includes("$"), "no total shown");
    assert.ok(await page.locator("#calc-result.is-error").count(), "result marked as an error");
    await context.close();
  });

  for (const [field, value, re] of [
    ["travelers", 0, /travelers/i], ["travelers", 25, /travelers/i], ["travelers", -2, /travelers/i],
    ["days", 0, /days/i], ["days", 90, /days/i],
  ]) {
    await step(`calculator: ${field} = ${value} is rejected with a clear message`, async () => {
      const { page, context } = await open("/index.html");
      const base = { destination: "bali", travelers: 2, days: 5, style: "classic", season: "regular" };
      await fillCalculator(page, { ...base, [field]: value });
      const text = await resultText(page);
      assert.match(text, re);
      assert.match(text, field === "travelers" ? /1.{1,8}20/ : /1.{1,8}30/);
      assert.ok(!text.includes("$"), `no total for ${field}=${value}: ${text}`);
      assert.equal(await page.locator(`#${field}`).getAttribute("aria-invalid"), "true");
      await context.close();
    });
  }

  await step("calculator: daily rates match the destination table for every place", async () => {
    const { page, context } = await open("/index.html");
    const prices = await page.$$eval(".atlas__row", (rows) => rows.map((r) => [r.dataset.key, Number(r.dataset.price)]));
    assert.deepEqual(prices.map((p) => p[0]), KEYS);
    for (const [key, price] of prices) {
      await fillCalculator(page, { destination: key, travelers: 1, days: 1, style: "classic", season: "regular", flights: false, insurance: false });
      const expected = usd(price * 1.08);
      await page.waitForFunction((t) => document.querySelector("#calc-result").innerText.includes(t), expected, { timeout: 4000 });
    }
    await context.close();
  });

  await step("hero planner copies Bali, 3 travelers, luxury into the calculator and scrolls to it", async () => {
    const { page, context } = await open("/index.html");
    await page.selectOption("#hp-destination", "bali");
    await page.fill("#hp-travelers", "3");
    await page.selectOption("#hp-style", "luxury");
    await page.click('#hero-planner button[type="submit"]');
    await page.waitForTimeout(2500);
    assert.equal(await page.inputValue("#destination"), "bali");
    assert.equal(await page.inputValue("#travelers"), "3");
    assert.equal(await page.inputValue("#style"), "luxury");
    assert.equal(await page.inputValue("#days"), await page.inputValue("#hp-days"));
    const inView = await page.$eval("#trip-calculator", (el) => {
      const r = el.getBoundingClientRect();
      return r.top < window.innerHeight * 0.5 && r.bottom > 0;
    });
    assert.ok(inView, "calculator section scrolled into view");
    assert.ok((await resultText(page)).includes("$"), "estimate calculated");
    await context.close();
  });

  await step("atlas: hovering or focusing a row makes it the only active one and shows its photo", async () => {
    const { page, context } = await open("/index.html", { viewport: { width: 1440, height: 900 } });
    const rows = page.locator(".atlas__row");
    assert.equal(await rows.count(), 9);
    assert.equal(await page.locator(".atlas__row.is-active").count(), 1, "one active row by default");
    for (let i = 0; i < 9; i += 1) {
      await rows.nth(i).focus();
      await page.waitForTimeout(950);
      const state = await page.$$eval(".atlas__row", (els, idx) => ({
        active: els.map((el, j) => (el.classList.contains("is-active") ? j : -1)).filter((j) => j >= 0),
        opacity: parseFloat(getComputedStyle(els[idx].querySelector("img")).opacity),
        others: els.filter((_, j) => j !== idx).map((el) => parseFloat(getComputedStyle(el.querySelector("img")).opacity)),
      }), i);
      assert.deepEqual(state.active, [i]);
      assert.ok(state.opacity > 0.95, `row ${i} image opacity ${state.opacity}`);
      assert.ok(state.others.every((o) => o < 0.05), `other images hidden for row ${i}`);
    }
    await rows.nth(4).hover();
    await page.waitForTimeout(300);
    assert.ok(await rows.nth(4).evaluate((el) => el.classList.contains("is-active")), "hover activates");
    await context.close();
  });

  await step("atlas rows link to their destination and show a live local time", async () => {
    const { page, context } = await open("/index.html");
    const info = await page.$$eval(".atlas__row", (rows) => rows.map((r) => ({
      href: r.getAttribute("href"), key: r.dataset.key, time: (r.querySelector("time[data-tz]") || {}).textContent,
    })));
    assert.equal(info.length, 9, "nine atlas rows");
    for (const row of info) {
      assert.equal(row.href, `pages/destinations.html#${row.key}`);
      assert.match(row.time || "", /^\d{2}:\d{2}$/);
    }
    await context.close();
  });

  await step("FAQ opens with the keyboard", async () => {
    const { page, context } = await open("/index.html");
    const first = page.locator(".faq details.accordion").first();
    assert.equal(await page.locator(".faq details.accordion").count(), 6);
    await first.locator("summary").focus();
    await page.keyboard.press("Enter");
    assert.ok(await first.evaluate((d) => d.open), "details opened");
    await context.close();
  });

  await step("testimonials: next and previous buttons scroll the track", async () => {
    const { page, context } = await open("/index.html");
    const track = page.locator(".voices__track");
    await page.locator(".voices__next").scrollIntoViewIfNeeded();
    assert.equal(await page.locator(".voices__prev").isDisabled(), true, "prev disabled at start");
    const before = await track.evaluate((el) => el.scrollLeft);
    await page.click(".voices__next");
    await page.waitForTimeout(900);
    const after = await track.evaluate((el) => el.scrollLeft);
    assert.ok(after > before, `scrollLeft ${before} -> ${after}`);
    assert.equal(await page.locator(".voices__prev").isDisabled(), false, "prev enabled after moving");
    await context.close();
  });

  await step("calculator: the lines shown always add up to the total shown", async () => {
    const { page, context } = await open("/index.html", { reducedMotion: "reduce" });
    const cases = [
      { destination: "bali", travelers: 3, days: 3, style: "luxury", season: "off", flights: false, insurance: false },
      { destination: "iceland", travelers: 1, days: 9, style: "ultra", season: "peak", flights: true, insurance: true },
      { destination: "tokyo", travelers: 7, days: 13, style: "classic", season: "off", flights: false, insurance: true },
    ];
    const num = (t) => Number(t.replace(/[^0-9]/g, "")) || 0;
    for (const c of cases) {
      await fillCalculator(page, c);
      const shown = await page.evaluate(() => ({
        total: document.querySelector("#calc-result .calc-result__total .sr-only").textContent,
        lines: [...document.querySelectorAll("#calc-result .calc-result__lines dd")].map((dd) => dd.textContent),
      }));
      const sum = shown.lines.reduce((a, t) => a + num(t), 0);
      assert.equal(num(shown.total), sum, `${c.destination}: ${shown.lines.join(" + ")} = ${shown.total}`);
    }
    await context.close();
  });

  await step("calculator: an unchanged estimate is not redrawn (no repeat announcement)", async () => {
    const { page, context } = await open("/index.html", { reducedMotion: "reduce" });
    await fillCalculator(page, { destination: "paris" });
    await page.evaluate(() => {
      window.__redraws = 0;
      new MutationObserver(() => { window.__redraws += 1; })
        .observe(document.getElementById("calc-result"), { childList: true });
    });
    // A select fires both input and change; re-choosing the same value must not redraw.
    await page.selectOption("#destination", "paris");
    await page.dispatchEvent("#style", "change");
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.__redraws), 0);
    await page.selectOption("#destination", "dubai");
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.__redraws), 1, "a real change redraws once");
    await context.close();
  });

  await step("hero planner: focus follows the scroll to the calculator", async () => {
    const { page, context } = await open("/index.html");
    await page.selectOption("#hp-destination", "tokyo");
    await page.focus('#hero-planner button[type="submit"]');
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.activeElement.id), "calc-title", "focus on the calculator heading");
    await context.close();
  });

  await step("hero planner with 'Any of the nine' asks for a place without an error", async () => {
    const { page, context } = await open("/index.html");
    await page.selectOption("#hp-destination", "");
    await page.click('#hero-planner button[type="submit"]');
    await page.waitForTimeout(300);
    const state = await page.evaluate(() => ({
      focus: document.activeElement.id,
      isError: document.getElementById("calc-result").classList.contains("is-error"),
      invalid: [...document.querySelectorAll('#calculator-form [aria-invalid="true"]')].map((el) => el.id),
      text: document.getElementById("calc-result").textContent.trim(),
    }));
    assert.equal(state.focus, "destination", "focus goes to the place still to choose");
    assert.equal(state.isError, false, "not shown as an error");
    assert.deepEqual(state.invalid, [], "no field marked invalid");
    assert.match(state.text, /^Choose a destination/);
    await context.close();
  });

  await step("testimonials: keyboard focus stays on an arrow when one end is reached", async () => {
    const { page, context } = await open("/index.html", { reducedMotion: "reduce" });
    await page.locator(".voices__next").scrollIntoViewIfNeeded();
    await page.focus(".voices__next");
    for (let i = 0; i < 12; i += 1) {
      if (await page.locator(".voices__next").isDisabled()) break;
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
    }
    assert.equal(await page.locator(".voices__next").isDisabled(), true, "reached the end");
    assert.ok(await page.evaluate(() => document.activeElement.classList.contains("voices__prev")), "focus moved to the previous arrow");
    await context.close();
  });

  await step("hero slideshow: hidden slides load one at a time, and not at all when paused", async () => {
    const reduced = await open("/index.html", { reducedMotion: "reduce" });
    await reduced.page.waitForTimeout(1500);
    const pending = await reduced.page.$$eval(".home-hero__slide", (imgs) => imgs.filter((img) => img.dataset.src).length);
    assert.equal(pending, 3, "reduced motion: the three later slides stay unloaded");
    await reduced.context.close();

    const { page, context } = await open("/index.html");
    await page.waitForTimeout(2500);
    const loaded = await page.$$eval(".home-hero__slide", (imgs) => imgs.map((img) => !img.dataset.src));
    assert.deepEqual(loaded, [true, true, false, false], "only the next slide is fetched ahead");
    await context.close();
  });

  await step("hero slideshow can be paused and resumed", async () => {
    const { page, context } = await open("/index.html");
    const toggle = page.locator(".hero-toggle");
    assert.equal(await toggle.getAttribute("aria-label"), "Pause slideshow");
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-label"), "Play slideshow");
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-label"), "Pause slideshow");
    await context.close();
  });

  await step("hero slideshow does not autoplay with reduced motion", async () => {
    const { page, context } = await open("/index.html", { reducedMotion: "reduce" });
    const first = await page.$eval(".home-hero__slide.is-active", (el) => el.currentSrc || el.src);
    await page.waitForTimeout(8000);
    const still = await page.$eval(".home-hero__slide.is-active", (el) => el.currentSrc || el.src);
    assert.equal(still, first);
    await context.close();
  });

  await step("'Estimate this week' prefills Santorini for 7 days", async () => {
    const { page, context } = await open("/index.html");
    await page.locator("[data-estimate-week]").scrollIntoViewIfNeeded();
    await page.click("[data-estimate-week]");
    await page.waitForTimeout(2200);
    assert.equal(await page.inputValue("#destination"), "santorini");
    assert.equal(await page.inputValue("#days"), "7");
    await context.close();
  });
};

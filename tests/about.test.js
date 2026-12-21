// About page: structure, images, planners and the closing call to action.
const URL_PATH = "/pages/about.html";

// The nine places WanderLux sells (docs/design-system.md, section 8).
const PLACES = ["Santorini", "Maldives", "Swiss Alps", "Bali", "Serengeti", "Paris", "Iceland", "Dubai", "Tokyo"];

// Scrolls down in steps so lazy images start loading, then waits for every image to settle.
async function scrollThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 600) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => Promise.all([...document.images].map((img) => (img.complete
    ? null
    : new Promise((resolve) => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
      setTimeout(resolve, 15000);
    })))));
}

module.exports = async ({ step, open, assert }) => {
  await step("about: exactly one h1, and it is the hero headline", async () => {
    const { page, context } = await open(URL_PATH);
    const h1s = await page.$$eval("h1", (els) => els.map((el) => ({
      text: el.textContent.replace(/\s+/g, " ").trim(),
      split: el.dataset.split,
      inHero: !!el.closest(".page-hero"),
    })));
    assert.equal(h1s.length, 1, "number of h1 elements");
    assert.ok(h1s[0].inHero, "h1 sits in the page hero");
    assert.equal(h1s[0].split, "hero", 'h1 uses data-split="hero"');
    assert.match(h1s[0].text, /places we know/i);
    await context.close();
  });

  await step("about: heading levels never skip (h2 is not followed by h4, etc.)", async () => {
    const { page, context } = await open(URL_PATH);
    const levels = await page.$$eval("h1, h2, h3, h4, h5, h6", (els) => els.map((el) => ({
      level: Number(el.tagName[1]),
      text: el.textContent.trim().slice(0, 40),
    })));
    assert.equal(levels[0].level, 1, "first heading is the h1");
    for (let i = 1; i < levels.length; i += 1) {
      assert.ok(levels[i].level <= levels[i - 1].level + 1,
        `h${levels[i].level} "${levels[i].text}" follows h${levels[i - 1].level} "${levels[i - 1].text}"`);
    }
    await context.close();
  });

  await step("about: every image has alt text and loads after scrolling (naturalWidth > 0)", async () => {
    const { page, context } = await open(URL_PATH);
    await scrollThrough(page);
    const imgs = await page.$$eval("img", (els) => els.map((img) => ({
      src: img.currentSrc || img.src,
      hasAlt: img.hasAttribute("alt"),
      alt: (img.getAttribute("alt") || "").trim(),
      naturalWidth: img.naturalWidth,
    })));
    assert.ok(imgs.length >= 6, `expected hero, story photos and planner portraits, found ${imgs.length} images`);
    for (const img of imgs) {
      assert.ok(img.hasAlt, `missing alt attribute: ${img.src}`);
      assert.ok(img.alt.length > 0, `empty alt text: ${img.src}`);
      assert.ok(img.naturalWidth > 0, `image did not load: ${img.src}`);
    }
    await context.close();
  });

  await step("about: images have dimensions, and images below the first viewport load lazily", async () => {
    const { page, context } = await open(URL_PATH);
    const problems = await page.$$eval("img", (els) => {
      const out = [];
      els.forEach((img) => {
        const framed = !!img.closest(".media, .page-hero__media");
        const sized = img.hasAttribute("width") && img.hasAttribute("height");
        if (!framed && !sized) out.push(`no width/height or ratio frame: ${img.src}`);
        const top = img.getBoundingClientRect().top + window.scrollY;
        if (top > window.innerHeight && img.getAttribute("loading") !== "lazy") out.push(`not lazy: ${img.src}`);
      });
      return out;
    });
    assert.deepEqual(problems, []);
    await context.close();
  });

  await step("about: a 'Book a consultation' link to appointment.html exists inside main", async () => {
    const { page, context } = await open(URL_PATH);
    const links = await page.$$eval("main a", (els) => els
      .filter((a) => a.textContent.replace(/\s+/g, " ").trim() === "Book a consultation")
      .map((a) => a.getAttribute("href")));
    assert.ok(links.some((href) => /(^|\/)appointment\.html$/.test(href)), `links found: ${JSON.stringify(links)}`);
    await context.close();
  });

  await step("about: 3-4 planners, each with a portrait, a name and 2-3 of the nine places", async () => {
    const { page, context } = await open(URL_PATH);
    const planners = await page.$$eval(".about-planner", (els) => els.map((el) => ({
      name: (el.querySelector("h3") || {}).textContent || "",
      portrait: !!el.querySelector("img"),
      places: [...el.querySelectorAll(".about-planner__places li")].map((li) => li.textContent.trim()),
      text: el.textContent,
    })));
    assert.ok(planners.length >= 3 && planners.length <= 4, `planners: ${planners.length}`);
    for (const p of planners) {
      assert.ok(p.name.trim(), "planner has a name heading");
      assert.ok(p.portrait, `${p.name} has a portrait`);
      assert.match(p.text, /Knows best:/, `${p.name} has a "Knows best:" label`);
      assert.ok(p.places.length >= 2 && p.places.length <= 3, `${p.name} lists ${p.places.length} places`);
      p.places.forEach((place) => assert.ok(PLACES.includes(place), `${p.name}: "${place}" is not one of the nine`));
    }
    await context.close();
  });

  await step("about: story, beliefs and closing carry what the brief asks for", async () => {
    const { page, context } = await open(URL_PATH);
    const info = await page.evaluate(() => {
      const main = document.querySelector("main");
      const sections = [...main.querySelectorAll(":scope > section")];
      const close = sections[sections.length - 1];
      const clean = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
      return {
        mainText: clean(main),
        footerPitch: clean(document.querySelector(".site-footer__pitch .h2")),
        beliefs: [...main.querySelectorAll(".about-belief")].map((li) => ({
          title: clean(li.querySelector("h3")),
          text: clean(li),
        })),
        quotes: [...main.querySelectorAll(".about-planner")].map((el) => clean(el.querySelector(".about-planner__quote"))),
        closeQuote: clean(close.querySelector("blockquote")),
        closeCite: clean(close.querySelector("blockquote + figcaption")),
        closeCta: [...close.querySelectorAll("a")].some((a) => clean(a) === "Book a consultation"),
        uncaptioned: [...main.querySelectorAll("figure")]
          .filter((fig) => fig.querySelector("img") && !clean(fig.querySelector("figcaption")))
          .map((fig) => fig.className),
      };
    });
    // Story: founder, founding year and the two-year rule.
    assert.match(info.mainText, /Amelia Stone/);
    assert.match(info.mainText, /2014/);
    assert.match(info.mainText, /haven[’']t been to in the last two years/, "the founding rule is stated");
    // Beliefs: 3-4 principles with their own headings, none numbered, and the 8% fee is named.
    assert.ok(info.beliefs.length >= 3 && info.beliefs.length <= 4, `principles: ${info.beliefs.length}`);
    info.beliefs.forEach((b) => {
      assert.ok(b.title, "each principle has a heading");
      assert.ok(!/^\d/.test(b.title) && !/^\d/.test(b.text), `principle is numbered: ${b.title}`);
    });
    assert.ok(info.beliefs.some((b) => /8%/.test(b.text)), "the 8% planning fee is named");
    // Team: one line in each planner's voice.
    info.quotes.forEach((q, i) => assert.ok(q.length > 10, `planner ${i + 1} has a line in their own voice`));
    // Closing: a large quote from Amelia next to the call to action, and not the footer's line again.
    assert.ok(info.closeQuote.length > 40, "closing section has a quote");
    assert.match(info.closeCite, /Amelia Stone/, "closing quote is attributed to Amelia");
    assert.ok(info.closeCta, "closing section has the Book a consultation button");
    assert.ok(info.footerPitch && !info.mainText.includes(info.footerPitch), "main does not repeat the footer pitch line");
    // Captions carry facts: every photo in a figure has one.
    assert.deepEqual(info.uncaptioned, [], "figures without a caption");
    await context.close();
  });

  await step("about: header overlays the photo hero, and the copy follows the house rules", async () => {
    const { page, context } = await open(URL_PATH);
    const info = await page.evaluate(() => ({
      overlay: document.querySelector(".site-header").classList.contains("site-header--overlay"),
      mainText: document.querySelector("main").innerText,
      upper: [...document.querySelectorAll("main *")]
        .filter((el) => getComputedStyle(el).textTransform === "uppercase" && el.textContent.trim())
        .map((el) => el.textContent.trim().slice(0, 30)),
    }));
    assert.ok(info.overlay, "header keeps site-header--overlay");
    assert.ok(!info.mainText.includes("\u2192"), "no arrows in main copy");
    assert.ok(!/\S \u00b7 \S/.test(info.mainText), "no 'A · B · C' meta strings");
    assert.ok(!/travell/i.test(info.mainText), "American English: traveler, not traveller");
    assert.deepEqual(info.upper, [], "no all-caps labels");
    await context.close();
  });
};

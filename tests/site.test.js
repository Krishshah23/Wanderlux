// Site-wide checks that every page must pass: loading, overflow, motion fallbacks, header and footer.
const ALL_PAGES = [
  "/index.html",
  "/pages/destinations.html",
  "/pages/appointment.html",
  "/pages/about.html",
  "/pages/contact.html",
];
// SITE_PAGES=/pages/about.html node tests/run.js site  -> check only some pages.
const ONLY = (process.env.SITE_PAGES || "").split(",").map((s) => s.trim()).filter(Boolean);
const PAGES = ONLY.length ? ALL_PAGES.filter((p) => ONLY.includes(p)) : ALL_PAGES;

// Returns selectors of animated elements (or their children) that are still invisible.
async function hiddenAnimated(page) {
  return page.evaluate(() => {
    const out = [];
    document.querySelectorAll("[data-reveal], [data-split], [data-split] *").forEach((el) => {
      const cs = getComputedStyle(el);
      if (parseFloat(cs.opacity) < 0.99 || cs.visibility === "hidden") {
        out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")} "${(el.textContent || "").trim().slice(0, 30)}"`);
      }
    });
    return out;
  });
}

module.exports = async ({ step, open, assert, browser, base }) => {
  for (const url of PAGES) {
    await step(`${url} loads without errors or missing local files`, async () => {
      const { page, context, errors, failed, response } = await open(url);
      await page.waitForTimeout(600);
      assert.equal(response.status(), 200);
      assert.deepEqual(errors, [], "console/page errors");
      assert.deepEqual(failed, [], "local requests that failed");
      await context.close();
    });

    await step(`${url} has the shared header, skip link and footer credit`, async () => {
      const { page, context } = await open(url);
      const info = await page.evaluate(() => ({
        skip: !!document.querySelector('a.skip-link[href="#main"]'),
        main: !!document.querySelector("main#main"),
        nav: [...document.querySelectorAll(".site-nav a")].map((a) => a.textContent.trim()),
        cta: (document.querySelector(".site-header__cta") || {}).textContent,
        current: [...document.querySelectorAll('.site-nav a[aria-current="page"]')].length,
        credit: !!document.querySelector('.site-footer a[href="https://kreesh.me"]'),
      }));
      assert.ok(info.skip, "skip link");
      assert.ok(info.main, "main#main");
      assert.deepEqual(info.nav, ["Home", "Destinations", "About", "Contact"]);
      assert.equal((info.cta || "").trim(), "Book a consultation");
      assert.ok(info.credit, "footer credit link");
      if (!url.includes("appointment")) assert.equal(info.current, 1, "exactly one aria-current link");
      await context.close();
    });

    await step(`${url} has no sideways scrolling at 360px`, async () => {
      const { page, context } = await open(url, { viewport: { width: 360, height: 780 } });
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += 700) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(60);
      }
      const { sw, iw, offenders } = await page.evaluate(() => {
        const iw = window.innerWidth;
        const offenders = [...document.querySelectorAll("body *")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.right <= iw + 1) return false;
            // elements inside a horizontally scrollable or clipping ancestor are fine
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
              const o = getComputedStyle(p).overflowX;
              if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return false;
            }
            return true;
          })
          .slice(0, 5)
          .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")} right=${Math.round(el.getBoundingClientRect().right)}`);
        return { sw: document.documentElement.scrollWidth, iw, offenders };
      });
      assert.ok(sw <= iw + 1, `scrollWidth ${sw} > ${iw}; offenders: ${offenders.join(", ")}`);
      await context.close();
    });

    await step(`${url} shows all content with reduced motion`, async () => {
      const { page, context } = await open(url, { reducedMotion: "reduce" });
      await page.waitForTimeout(400);
      assert.deepEqual(await hiddenAnimated(page), []);
      await context.close();
    });

    await step(`${url} shows all content with JavaScript off`, async () => {
      const { page, context } = await open(url, { javaScriptEnabled: false });
      assert.deepEqual(await hiddenAnimated(page), []);
      await context.close();
    });

    await step(`${url} shows all content when animation libraries fail to load`, async () => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      await page.route("**/vendor/**", (route) => route.abort());
      await page.goto(base + url, { waitUntil: "load" });
      await page.waitForTimeout(3000); // the head script's fail-safe reveals content after 2.5s at most
      assert.deepEqual(pageErrors, [], "page errors without vendor scripts");
      assert.deepEqual(await hiddenAnimated(page), []);
      await context.close();
    });

    await step(`${url} mobile menu opens, closes with Escape and returns focus`, async () => {
      const { page, context } = await open(url, { viewport: { width: 390, height: 844 } });
      const toggle = page.locator(".menu-toggle");
      await toggle.click();
      assert.equal(await toggle.getAttribute("aria-expanded"), "true");
      await page.waitForTimeout(500);
      assert.ok(await page.locator("#mobile-menu a", { hasText: "Destinations" }).isVisible(), "menu link visible");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.ok(await toggle.evaluate((el) => el === document.activeElement), "focus back on toggle");
      await context.close();
    });
  }
};

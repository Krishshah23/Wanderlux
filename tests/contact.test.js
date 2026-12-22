// Contact page: direct contact details, office hours with a live open/closed
// line computed in New York time, the message form and the map block.
const URL = "/pages/contact.html";

// Reads the error text and invalid state of the .field around a control.
function fieldState(page, id) {
  return page.evaluate((controlId) => {
    const control = document.getElementById(controlId);
    const wrapper = control.closest(".field");
    const error = wrapper.querySelector(".field-error");
    return {
      value: control.value,
      invalid: wrapper.classList.contains("is-invalid"),
      error: error ? error.textContent.trim() : "",
    };
  }, id);
}

function feedbackState(page) {
  return page.evaluate(() => {
    const el = document.getElementById("contact-feedback");
    return {
      text: el.textContent.trim(),
      isError: el.classList.contains("is-error"),
      isSuccess: el.classList.contains("is-success"),
      role: el.getAttribute("role"),
      live: el.getAttribute("aria-live"),
    };
  });
}

module.exports = async ({ step, open, assert, browser, base }) => {
  await step("contact: headline, direct links and page script", async () => {
    const { page, context } = await open(URL);
    const info = await page.evaluate(() => ({
      h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()),
      split: document.querySelector("main h1").dataset.split,
      intro: !!document.querySelector("main .page-intro"),
      overlay: document.querySelector(".site-header").classList.contains("site-header--overlay"),
      mail: [...document.querySelectorAll('main a[href^="mailto:"]')].map((a) => a.getAttribute("href")),
      tel: [...document.querySelectorAll('main a[href^="tel:"]')].map((a) => a.getAttribute("href")),
      maps: [...document.querySelectorAll('main a[href*="google.com/maps"]')]
        .map((a) => ({ text: a.textContent.trim(), href: a.href })),
      address: (document.querySelector("main address") || {}).textContent || "",
      scripts: [...document.querySelectorAll("script[src]")].map((s) => s.getAttribute("src")),
    }));
    assert.deepEqual(info.h1, ["Talk to a planner"]);
    assert.equal(info.split, "hero", "h1 uses data-split=hero");
    assert.ok(info.intro, "plain .page-intro, no photo hero");
    assert.equal(info.overlay, false, "header stays solid");
    assert.ok(info.mail.includes("mailto:hello@wanderlux.com"), `mailto link: ${info.mail}`);
    assert.ok(info.tel.includes("tel:+15552409183"), `tel link: ${info.tel}`);
    // The office street is fictional, so the link opens Times Square and must say so.
    assert.deepEqual(info.maps.map((m) => m.text), ["Times Square on Google Maps"], "one Google Maps link, named for the place it opens");
    assert.match(info.maps[0].href, /^https:\/\/www\.google\.com\/maps\//);
    assert.match(new globalThis.URL(info.maps[0].href).searchParams.get("query") || "", /^Times Square,/, "the link opens Times Square");
    assert.match(info.address.replace(/\s+/g, " "), /42 Skyline Avenue New York, NY 10036/);
    const forms = info.scripts.indexOf("../js/forms.js");
    const contact = info.scripts.indexOf("../js/contact.js");
    assert.ok(forms !== -1 && contact > forms, `contact.js loads after forms.js: ${info.scripts}`);
    await context.close();
  });

  await step("contact: office hours list has exactly 3 rows", async () => {
    const { page, context } = await open(URL);
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll(".contact-hours dt")].map((dt) => [
        dt.textContent.trim(),
        dt.nextElementSibling.textContent.trim(),
      ]));
    assert.deepEqual(rows, [
      ["Mon to Fri", "9:00 to 20:00"],
      ["Saturday", "10:00 to 18:00"],
      ["Sunday", "11:00 to 16:00"],
    ]);
    await context.close();
  });

  await step("contact: live line says Open now or Closed now with the New York time", async () => {
    const { page, context } = await open(URL);
    const line = page.locator("#contact-now");
    await line.waitFor({ state: "visible" });
    const text = (await line.textContent()).replace(/\s+/g, " ").trim();
    assert.match(text, /^(Open now|Closed now)\b/, text);
    const time = page.locator('#contact-now time[data-tz="America/New_York"]');
    assert.match(await time.textContent(), /^\d\d:\d\d$/);
    await context.close();
  });

  // A visitor in Tokyo: the status must follow New York's clock, including
  // daylight saving time, never the visitor's own.
  const cases = [
    // Tue 10:00 in New York (EST) is Wed 00:00 in Tokyo.
    { at: "2026-12-22T15:00:00Z", status: "Open now", time: "10:00", next: /until 20:00/, today: "Mon to Fri" },
    // Sat 21:00 in New York is Sun 11:00 in Tokyo (when Sunday hours would say open).
    { at: "2026-12-20T02:00:00Z", status: "Closed now", time: "21:00", next: /tomorrow at 11:00/, today: "Saturday" },
    // Sun 08:00 in New York, before opening.
    { at: "2026-12-20T13:00:00Z", status: "Closed now", time: "08:00", next: /today at 11:00/, today: "Sunday" },
    // Fri 20:30 in New York during daylight saving time (EDT, UTC-4).
    { at: "2026-07-18T00:30:00Z", status: "Closed now", time: "20:30", next: /tomorrow at 10:00/, today: "Mon to Fri" },
    // Edges: closing time itself counts as closed, opening time as open.
    { at: "2026-12-22T01:00:00Z", status: "Closed now", time: "20:00", next: /tomorrow at 9:00/, today: "Mon to Fri" },
    { at: "2026-12-19T15:00:00Z", status: "Open now", time: "10:00", next: /until 18:00/, today: "Saturday" },
  ];
  for (const c of cases) {
    await step(`contact: ${c.status} at ${c.time} (${c.today}) New York time for a visitor in Tokyo`, async () => {
      const context = await browser.newContext({ timezoneId: "Asia/Tokyo", viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date(c.at));
      await page.goto(base + URL, { waitUntil: "load" });
      const line = page.locator("#contact-now");
      await line.waitFor({ state: "visible" });
      const result = await page.evaluate(() => ({
        status: document.getElementById("contact-status").textContent.trim(),
        time: document.querySelector('#contact-now time[data-tz="America/New_York"]').textContent.trim(),
        text: document.getElementById("contact-now").textContent.replace(/\s+/g, " ").trim(),
        today: [...document.querySelectorAll(".contact-hours .is-today dt")].map((dt) => dt.textContent.trim()),
      }));
      assert.equal(result.status, c.status, result.text);
      assert.equal(result.time, c.time, "clock shows New York time");
      assert.match(result.text, c.next);
      assert.deepEqual(result.today, [c.today], "today's row is highlighted");
      await context.close();
    });
  }

  await step("contact: without JavaScript the live line stays hidden and the hours stay readable", async () => {
    const { page, context } = await open(URL, { javaScriptEnabled: false });
    assert.equal(await page.locator("#contact-now").isVisible(), false, "no guessed status without JS");
    assert.equal(await page.locator(".contact-hours dt:visible").count(), 3);
    await context.close();
  });

  await step("contact: without JavaScript the form's place shows phone and email, set apart, and the map still loads", async () => {
    for (const width of [390, 1440]) {
      const { page, context } = await open(URL, { javaScriptEnabled: false, viewport: { width, height: 900 } });
      const info = await page.evaluate(() => {
        const line = document.querySelector(".contact-write .nojs-only");
        const intro = document.querySelector(".contact-write__intro");
        const frame = document.querySelector(".contact-map__frame iframe");
        return {
          lineShown: !!line && line.getBoundingClientRect().height > 0,
          formShown: document.getElementById("contact-form").getBoundingClientRect().height > 0,
          gap: line ? Math.round(line.getBoundingClientRect().top - intro.getBoundingClientRect().bottom) : -1,
          links: line ? [...line.querySelectorAll("a")].map((a) => [a.getAttribute("href"), a.classList.contains("link")]) : [],
          map: frame && { src: frame.getAttribute("src"), title: frame.getAttribute("title") || "" },
        };
      });
      assert.ok(info.lineShown && !info.formShown, `at ${width}px the line replaces the form`);
      assert.ok(info.gap >= 24, `at ${width}px the line sits ${info.gap}px below the intro`);
      assert.deepEqual(info.links, [["tel:+15552409183", true], ["mailto:hello@wanderlux.com", true]], "underlined phone and email links");
      assert.ok(info.map, "map iframe without JS");
      assert.match(info.map.src, /^https:\/\/maps\.google\.com\/maps\?.*output=embed/);
      assert.ok(info.map.title.length > 10, "iframe title");
      await context.close();
    }
  });

  await step("contact: empty submit flags name, email and message", async () => {
    const { page, context } = await open(URL);
    await page.click('#contact-form button[type="submit"]');
    const name = await fieldState(page, "contact-name");
    const email = await fieldState(page, "contact-email");
    const message = await fieldState(page, "contact-message");
    const topic = await fieldState(page, "contact-topic");
    for (const [label, state] of [["name", name], ["email", email], ["message", message]]) {
      assert.ok(state.invalid, `${label} marked invalid`);
      assert.ok(state.error && state.error !== "This field is required.", `${label} has a specific message: "${state.error}"`);
    }
    assert.match(name.error, /name/i);
    assert.match(email.error, /email/i);
    assert.match(message.error, /message|trip|question/i);
    assert.equal(topic.invalid, false, "topic is optional");
    const fb = await feedbackState(page);
    assert.ok(fb.isError && !fb.isSuccess, "feedback is-error");
    assert.ok(fb.text.length > 0, "feedback text");
    assert.equal(fb.role, "status");
    assert.equal(fb.live, "polite");
    assert.equal(await page.evaluate(() => document.activeElement.id), "contact-name", "focus moves to the first invalid field");
    await context.close();
  });

  await step("contact: a malformed email gets its own message", async () => {
    const { page, context } = await open(URL);
    await page.fill("#contact-name", "Ana Ruiz");
    await page.fill("#contact-email", "ana@example");
    await page.fill("#contact-message", "Ten days in Japan next April.");
    await page.click('#contact-form button[type="submit"]');
    const email = await fieldState(page, "contact-email");
    assert.ok(email.invalid);
    assert.equal(email.error, "Enter an email address like name@example.com.");
    assert.equal((await fieldState(page, "contact-name")).invalid, false);
    assert.ok((await feedbackState(page)).isError);
    await context.close();
  });

  await step("contact: the topic sets the hint above the message", async () => {
    const { page, context } = await open(URL);
    const hint = page.locator("#contact-message-hint");
    const initial = (await hint.textContent()).trim();
    assert.ok(initial.length > 0, "default hint");
    await page.selectOption("#contact-topic", "booked");
    const booked = await page.evaluate(() => document.querySelector('#contact-topic option[value="booked"]').dataset.hint);
    assert.equal((await hint.textContent()).trim(), booked);
    assert.notEqual(booked, initial);
    const describedBy = await page.getAttribute("#contact-message", "aria-describedby");
    assert.match(describedBy, /contact-message-hint/);
    await context.close();
  });

  await step("contact: valid submit shows success and resets the form", async () => {
    const { page, context } = await open(URL);
    const defaultHint = (await page.textContent("#contact-message-hint")).trim();
    await page.fill("#contact-name", "Ana Ruiz");
    await page.fill("#contact-email", "ana@example.com");
    await page.selectOption("#contact-topic", "press");
    await page.fill("#contact-message", "Writing a piece on slow travel in the Alps.");
    await page.click('#contact-form button[type="submit"]');
    const fb = await feedbackState(page);
    assert.ok(fb.isSuccess && !fb.isError, `feedback is-success: ${fb.text}`);
    assert.match(fb.text, /^Message sent\./);
    assert.match(fb.text, /ana@example\.com/, "confirms the reply address");
    for (const id of ["contact-name", "contact-email", "contact-message"]) {
      const state = await fieldState(page, id);
      assert.equal(state.value, "", `${id} cleared`);
      assert.equal(state.invalid, false, `${id} not invalid`);
    }
    assert.equal(await page.inputValue("#contact-topic"), "new-trip", "topic back to the first option");
    await page.waitForTimeout(50);
    assert.equal((await page.textContent("#contact-message-hint")).trim(), defaultHint, "hint matches the reset topic");
    await context.close();
  });

  await step("contact: the default hint is the first topic's hint", async () => {
    const { page, context } = await open(URL);
    const hints = await page.evaluate(() => ({
      shown: document.getElementById("contact-message-hint").textContent.trim(),
      first: document.querySelector("#contact-topic option").dataset.hint,
    }));
    assert.equal(hints.shown, hints.first);
    await context.close();
  });

  // Without the back/forward cache, the browser puts the chosen topic back
  // after page scripts have run; the hint must follow it.
  await step("contact: after going Back the hint matches the restored topic", async () => {
    const { page, context } = await open(URL);
    await page.selectOption("#contact-topic", "booked");
    await page.goto(base + "/pages/about.html", { waitUntil: "load" });
    await page.goBack({ waitUntil: "load" });
    await page.waitForTimeout(100);
    const state = await page.evaluate(() => {
      const topic = document.getElementById("contact-topic");
      return {
        topic: topic.value,
        hint: document.getElementById("contact-message-hint").textContent.trim(),
        expected: topic.options[topic.selectedIndex].dataset.hint,
      };
    });
    assert.equal(state.topic, "booked", "the browser restored the topic");
    assert.equal(state.hint, state.expected);
    await context.close();
  });

  // The embed is far below the fold, and an iframe that starts loading early
  // holds up the page's load event, so it is only built when the visitor nears it.
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await step(`contact: at ${viewport.width}px the map loads only when scrolled near, without moving the layout`, async () => {
      const context = await browser.newContext({ viewport });
      const mapRequests = [];
      // Stand in for Google Maps (blocked in tests) and count what is asked of it.
      await context.route("https://maps.google.com/**", (route) => {
        mapRequests.push(route.request().url());
        return route.fulfill({ contentType: "text/html", body: '<body style="margin:0;background:#fff"></body>' });
      });
      const page = await context.newPage();
      await page.goto(base + URL, { waitUntil: "load" });
      await page.waitForTimeout(800);
      const layout = () => page.evaluate(() => ({
        frame: document.querySelector(".contact-map__frame").getBoundingClientRect().height,
        page: document.documentElement.scrollHeight,
        iframes: document.querySelectorAll("main iframe").length,
      }));
      const before = await layout();
      assert.equal(mapRequests.length, 0, `no map request on first view: ${mapRequests}`);
      assert.equal(before.iframes, 0, "no iframe before the map is near");
      assert.ok(before.frame > 150, `the frame keeps its size while empty (${before.frame}px)`);

      await page.locator(".contact-map__frame").scrollIntoViewIfNeeded();
      await page.waitForSelector("main .contact-map__frame iframe", { state: "attached", timeout: 5000 });
      await page.frameLocator(".contact-map__frame iframe").locator("body").waitFor({ state: "attached" });
      const map = await page.evaluate(() => {
        const frame = document.querySelector("main iframe");
        const block = frame.closest(".contact-map");
        const visit = frame.closest("section");
        return {
          count: document.querySelectorAll("main iframe").length,
          title: frame.getAttribute("title") || "",
          loading: frame.getAttribute("loading"),
          src: frame.getAttribute("src"),
          caption: block ? block.textContent.replace(/\s+/g, " ").trim() : "",
          address: visit && visit.querySelector("address") ? visit.querySelector("address").textContent.replace(/\s+/g, " ").trim() : "",
        };
      });
      assert.equal(map.count, 1, "exactly one map iframe");
      assert.ok(map.title.length > 10, "iframe title");
      assert.equal(map.loading, "lazy");
      assert.equal(map.src, "https://maps.google.com/maps?q=Times%20Square%2C%20New%20York&z=15&output=embed");
      assert.deepEqual(mapRequests, [map.src], "the embed was requested once, after scrolling");
      assert.match(map.caption, /Times Square/);
      assert.match(map.address, /42 Skyline Avenue/, "text address next to the map");
      const after = await layout();
      assert.equal(after.frame, before.frame, "the frame does not change size when the map arrives");
      assert.equal(after.page, before.page, "the page does not change height when the map arrives");
      await context.close();
    });
  }

  await step("contact: the photo beside the form is accessible and loads", async () => {
    const { page, context } = await open(URL);
    const images = await page.evaluate(() => [...document.querySelectorAll("main img")].map((img) => ({
      src: img.getAttribute("src"),
      alt: img.getAttribute("alt"),
      width: img.getAttribute("width"),
      height: img.getAttribute("height"),
      loading: img.getAttribute("loading"),
      srcset: img.getAttribute("srcset"),
      sources: [...(img.closest("picture") || img).querySelectorAll("source")].map((s) => s.getAttribute("srcset")),
    })));
    assert.ok(images.length >= 1, "a large photo");
    // The airport lounge: the map-and-notebook still life is already on Home and About.
    const LOUNGE = /images\.unsplash\.com\/photo-1530521954074-e64f6810b32d\?/;
    for (const img of images) {
      assert.ok(img.alt && img.alt.length > 20, `alt text for ${img.src}`);
      assert.ok(img.width && img.height, `width/height for ${img.src}`);
      assert.equal(img.loading, "lazy", `lazy below the fold: ${img.src}`);
      assert.ok(img.srcset, `srcset for ${img.src}`);
      assert.match(img.src, LOUNGE);
      for (const set of [img.srcset, ...img.sources]) {
        for (const candidate of set.split(",")) assert.match(candidate.trim(), LOUNGE);
      }
    }
    await page.locator("main img").first().scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll("main img")].every((img) => img.complete && img.naturalWidth > 0), null, { timeout: 15000 });
    await context.close();
  });

  await step("contact: phone layout keeps controls at least 44px tall", async () => {
    const { page, context } = await open(URL, { viewport: { width: 390, height: 844 } });
    const sizes = await page.evaluate(() => {
      const h = (el) => Math.round(el.getBoundingClientRect().height);
      // A link's tappable area includes its ::after hit-area extension, if any.
      const tapHeight = (a) => {
        const after = getComputedStyle(a, "::after");
        const extra = after.content !== "none" && after.position === "absolute"
          ? -parseFloat(after.top) - parseFloat(after.bottom) : 0;
        return Math.round(a.getBoundingClientRect().height + extra);
      };
      return {
        controls: [...document.querySelectorAll("#contact-form input, #contact-form select, #contact-form textarea, #contact-form button")].map((el) => [el.id || el.textContent.trim(), h(el)]),
        links: [...document.querySelectorAll(".contact-method a")].map((a) => [a.textContent.trim(), tapHeight(a)]),
      };
    });
    for (const [name, height] of [...sizes.controls, ...sizes.links]) {
      assert.ok(height >= 44, `${name} is ${height}px tall`);
    }
    await context.close();
  });

  await step("contact: a long email in the success message wraps on a 360px phone", async () => {
    const { page, context } = await open(URL, { viewport: { width: 360, height: 780 } });
    await page.fill("#contact-name", "Ana Ruiz");
    await page.fill("#contact-email", "averyveryverylongemailaddress1234567890@someverylongdomainname.example.com");
    await page.fill("#contact-message", "Ten days in Japan next April.");
    await page.click('#contact-form button[type="submit"]');
    // The section clips sideways overflow, so check where the pieces end rather than scrollWidth.
    const ends = await page.evaluate(() =>
      [...document.querySelectorAll("#contact-form input, #contact-form textarea, #contact-feedback")]
        .map((el) => [el.id, Math.round(el.getBoundingClientRect().right)]));
    for (const [id, right] of ends) assert.ok(right <= 360, `#${id} ends at ${right}px in a 360px window`);
    await context.close();
  });

  await step("contact: the photo file is at least as wide as it is shown", async () => {
    for (const width of [1440, 1024, 390]) {
      const { page, context } = await open(URL, { viewport: { width, height: 900 } });
      await page.locator("main img").first().scrollIntoViewIfNeeded();
      await page.waitForFunction(() => { const i = document.querySelector("main img"); return i.complete && i.naturalWidth > 0; }, null, { timeout: 15000 });
      const img = await page.evaluate(() => {
        const el = document.querySelector("main img");
        // offsetWidth/Height ignore the reveal's temporary scale(1.22).
        const box = { width: el.offsetWidth, height: el.offsetHeight };
        const ratio = el.naturalWidth / el.naturalHeight;
        // object-fit: cover scales the picture until it fills both sides of the box.
        const shown = Math.max(box.width, box.height * ratio);
        return { file: Number(new URL(el.currentSrc).searchParams.get("w")), shown: Math.round(shown) };
      });
      assert.ok(img.file >= img.shown * 0.95, `at ${width}px a ${img.file}px-wide file is shown ${img.shown}px wide`);
      await context.close();
    }
  });

  await step("contact: keyboard focus on page links and the button uses the dark ring", async () => {
    const { page, context } = await open(URL);
    const ringOf = async (match) => {
      for (let i = 0; i < 30; i += 1) {
        await page.keyboard.press("Tab");
        const found = await page.evaluate((m) => {
          const el = document.activeElement;
          if (!el.matches(m)) return null;
          const cs = getComputedStyle(el);
          return `${cs.outlineStyle} ${cs.outlineColor}`;
        }, match);
        if (found) return found;
      }
      return "not reached";
    };
    // Marigold on Salt or Mist is about 1.9:1; focus rings need 3:1 (WCAG 1.4.11).
    assert.equal(await ringOf('main a[href^="mailto:"]'), "solid rgb(14, 35, 38)");
    assert.equal(await ringOf('#contact-form button[type="submit"]'), "solid rgb(14, 35, 38)");
    await context.close();
  });

  await step("contact: a loaded map hides the placeholder street grid", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    // Stand in for Google Maps (blocked in tests) with a plain white page.
    await context.route("https://maps.google.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: '<body style="margin:0;background:#fff"></body>' }));
    const page = await context.newPage();
    await page.goto(base + URL, { waitUntil: "load" });
    const frame = page.locator(".contact-map__frame");
    await frame.scrollIntoViewIfNeeded();
    await page.frameLocator(".contact-map__frame iframe").locator("body").waitFor({ state: "attached" });
    await page.waitForTimeout(300);
    const png = (await frame.screenshot()).toString("base64");
    // A white map tinted Mist is one flat colour; grid lines showing through add darker pixels.
    const spread = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const { data } = ctx.getImageData(4, 4, img.width - 8, img.height - 8);
      let min = 255;
      let max = 0;
      for (let i = 0; i < data.length; i += 4) { min = Math.min(min, data[i]); max = Math.max(max, data[i]); }
      return max - min;
    }, png);
    assert.ok(spread <= 3, `map area should be flat, red channel varies by ${spread}`);
    await context.close();
  });
};

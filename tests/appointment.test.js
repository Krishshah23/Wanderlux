// Appointment page: request form validation, itinerary prefill and the date limit.
// Run with: node tests/run.js appointment
const PAGE = "/pages/appointment.html";
const REQUIRED = ["name", "email", "phone", "date", "notes"];
const OPTIONAL = ["interest", "party", "budget"];
const KEY = "wanderlux_itinerary";

// Today in the browser's own time zone as YYYY-MM-DD ("en-CA" formats dates that way).
// Deliberately a different method from the page's code, so the two check each other.
const localToday = (page) => page.evaluate(() => new Date().toLocaleDateString("en-CA"));

// Text of the .field-error that belongs to a control.
const errorText = (page, id) =>
  page.$eval(`#${id}`, (el) => el.closest(".field").querySelector(".field-error").textContent.trim());

// Opens the page with a raw localStorage value for the itinerary (a string, stored as is).
async function openWithItinerary(open, raw, options) {
  const visit = await open(PAGE, options);
  await visit.page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, raw]);
  await visit.page.reload({ waitUntil: "load" });
  return visit;
}

async function fillValid(page) {
  await page.fill("#name", "Ana Ruiz");
  await page.fill("#email", "ana@example.com");
  await page.fill("#phone", "+1 (555) 240-9183");
  await page.fill("#date", await localToday(page));
  await page.selectOption("#interest", { label: "Tokyo" });
  await page.fill("#party", "2");
  await page.selectOption("#budget", { index: 2 });
  await page.fill("#notes", "Two weeks in Japan in April, mostly food and gardens.");
}

module.exports = async ({ step, open, assert }) => {
  await step("appointment: page has the brief's heading, form contract and solid header", async () => {
    const { page, context } = await open(PAGE);
    const info = await page.evaluate(() => {
      const h1 = document.querySelector("main h1");
      const form = document.getElementById("appointment-form");
      const feedback = document.getElementById("appointment-feedback");
      const attr = (id, name) => document.getElementById(id) && document.getElementById(id).getAttribute(name);
      return {
        h1: h1 && h1.textContent.trim(),
        split: h1 && h1.dataset.split,
        h1Count: document.querySelectorAll("h1").length,
        overlay: document.querySelector(".site-header").classList.contains("site-header--overlay"),
        novalidate: form && form.noValidate,
        submit: form && (form.querySelector('button[type="submit"]') || {}).textContent,
        feedbackRole: feedback && feedback.getAttribute("role"),
        feedbackLive: feedback && feedback.getAttribute("aria-live"),
        feedbackClass: feedback && feedback.classList.contains("form-feedback"),
        types: ["name", "email", "phone", "date", "party"].map((id) => attr(id, "type")),
        autocomplete: ["name", "email", "phone"].map((id) => attr(id, "autocomplete")),
        notesTag: document.getElementById("notes") && document.getElementById("notes").tagName,
        partyRange: [attr("party", "min"), attr("party", "max")],
        interest: [...document.querySelectorAll("#interest option")].map((o) => o.textContent.trim()),
        budgetOptions: document.querySelectorAll("#budget option").length,
        labels: [...document.querySelectorAll("#appointment-form .field")].every((f) => {
          const control = f.querySelector("input, select, textarea");
          return control && f.querySelector(`label[for="${control.id}"]`);
        }),
      };
    });
    assert.equal(info.h1, "Book a consultation");
    assert.equal(info.split, "hero");
    assert.equal(info.h1Count, 1);
    assert.equal(info.overlay, false, "header stays solid on this page");
    assert.equal(info.novalidate, true);
    assert.equal((info.submit || "").trim(), "Send request");
    assert.equal(info.feedbackRole, "status");
    assert.equal(info.feedbackLive, "polite");
    assert.ok(info.feedbackClass, "feedback uses .form-feedback");
    assert.deepEqual(info.types, ["text", "email", "tel", "date", "number"]);
    assert.deepEqual(info.autocomplete, ["name", "email", "tel"]);
    assert.equal(info.notesTag, "TEXTAREA");
    assert.deepEqual(info.partyRange, ["1", "20"]);
    assert.deepEqual(info.interest, [
      "Not sure yet", "Santorini", "Maldives", "Swiss Alps", "Bali", "Serengeti",
      "Paris", "Iceland", "Dubai", "Tokyo",
    ]);
    assert.ok(info.budgetOptions >= 4, "budget has a few ranges");
    assert.ok(info.labels, "every .field has a label tied to its control");
    await context.close();
  });

  await step("appointment: empty submit marks every required field and the feedback", async () => {
    const { page, context, errors } = await open(PAGE);
    await page.click('#appointment-form button[type="submit"]');
    for (const id of REQUIRED) {
      const message = await errorText(page, id);
      assert.ok(message.length > 0, `#${id} shows an error`);
      assert.notEqual(message, "This field is required.", `#${id} has its own data-msg-required`);
      assert.equal(await page.getAttribute(`#${id}`, "aria-invalid"), "true", `#${id} aria-invalid`);
    }
    for (const id of OPTIONAL) {
      assert.equal(await errorText(page, id), "", `optional #${id} has no error`);
    }
    const feedback = page.locator("#appointment-feedback");
    assert.ok((await feedback.textContent()).trim().length > 0, "feedback text");
    assert.match(await feedback.getAttribute("class"), /\bis-error\b/);
    assert.equal(await page.evaluate(() => document.activeElement.id), "name", "focus on first invalid field");
    assert.deepEqual(errors, []);
    await context.close();
  });

  await step("appointment: a bad email explains the expected format", async () => {
    const { page, context } = await open(PAGE);
    await page.fill("#email", "ana@");
    await page.click('#appointment-form button[type="submit"]');
    assert.match(await errorText(page, "email"), /name@example\.com/);
    await context.close();
  });

  await step("appointment: travelers outside 1 to 20 is rejected", async () => {
    const { page, context } = await open(PAGE);
    await fillValid(page);
    await page.fill("#party", "25");
    await page.click('#appointment-form button[type="submit"]');
    assert.match(await errorText(page, "party"), /20/);
    assert.match(await page.getAttribute("#appointment-feedback", "class"), /\bis-error\b/);
    await context.close();
  });

  await step("appointment: a valid request shows success and resets the form", async () => {
    const { page, context, errors } = await open(PAGE);
    await fillValid(page);
    await page.click('#appointment-form button[type="submit"]');
    const feedback = page.locator("#appointment-feedback");
    assert.match(await feedback.getAttribute("class"), /\bis-success\b/);
    assert.match(await feedback.textContent(), /Request sent/);
    // The confirmation repeats the email and the chosen day so a typo is easy to spot.
    const day = await page.evaluate(() =>
      new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
    assert.match(await feedback.textContent(), /ana@example\.com/);
    assert.ok((await feedback.textContent()).includes(day), `confirmation names ${day}`);
    const values = await page.evaluate((ids) => ids.map((id) => document.getElementById(id).value),
      [...REQUIRED, ...OPTIONAL]);
    assert.deepEqual(values, ["", "", "", "", "", "", "", ""], "every field is empty again");
    assert.equal(await page.locator("#appointment-form .field.is-invalid").count(), 0);
    // The confirmation must still be there a moment later.
    await page.waitForTimeout(400);
    assert.ok(await feedback.isVisible(), "success message stays visible");
    assert.match(await feedback.textContent(), /Request sent/);
    assert.deepEqual(errors, []);
    await context.close();
  });

  await step("appointment: #date min is today in the visitor's time zone", async () => {
    // Run on both sides of the date line: at any hour, one of these differs from the UTC date,
    // which catches the classic toISOString() bug.
    for (const timezoneId of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "Europe/London"]) {
      const { page, context } = await open(PAGE, { timezoneId });
      const min = await page.getAttribute("#date", "min");
      assert.equal(min, await localToday(page), `min in ${timezoneId}`);
      assert.equal(await page.getAttribute("#date", "required"), "", "date is required");
      await context.close();
    }
  });

  await step("appointment: a past date is rejected", async () => {
    const { page, context } = await open(PAGE);
    await fillValid(page);
    await page.fill("#date", "2020-01-01");
    await page.click('#appointment-form button[type="submit"]');
    assert.ok((await errorText(page, "date")).length > 0, "date error");
    await context.close();
  });

  await step("appointment: a date chosen before midnight is rejected when sent after it", async () => {
    // A tab left open overnight: the min set at load is stale, and the visitor never
    // refocuses the date field. The page must refresh min before validating.
    const { page, context } = await open(PAGE);
    await fillValid(page);
    const yesterday = await page.evaluate(() => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toLocaleDateString("en-CA");
    });
    await page.$eval("#date", (el, value) => { el.min = value; el.value = value; }, yesterday);
    await page.click('#appointment-form button[type="submit"]');
    assert.ok((await errorText(page, "date")).length > 0, "yesterday is rejected");
    assert.match(await page.getAttribute("#appointment-feedback", "class"), /\bis-error\b/);
    await context.close();
  });

  await step("appointment: itinerary [Bali, Paris] prefills notes and shows a note", async () => {
    const raw = JSON.stringify([{ name: "Bali", theme: "wellness", price: 260 }, { name: "Paris", theme: "city", price: 300 }]);
    const { page, context, errors } = await openWithItinerary(open, raw);
    const notes = await page.inputValue("#notes");
    assert.match(notes, /Bali/);
    assert.match(notes, /Paris/);
    assert.match(notes, /^Interested in: Bali, Paris/);
    const note = page.locator("#itinerary-note");
    assert.ok(await note.isVisible(), "itinerary note visible");
    assert.match(await note.textContent(), /Bali/);
    assert.equal(await note.locator('a[href="destinations.html"]').count(), 1, "link back to edit");
    assert.equal(await page.inputValue("#interest"), "", "two places: interest stays 'Not sure yet'");
    assert.deepEqual(errors, []);
    await context.close();
  });

  await step("appointment: a single itinerary place preselects the destination", async () => {
    const { page, context } = await openWithItinerary(open, JSON.stringify([{ name: "Swiss Alps" }]));
    assert.equal(await page.inputValue("#interest"), "swiss");
    assert.equal(await page.inputValue("#notes"), "Interested in: Swiss Alps");
    await context.close();
  });

  await step("appointment: corrupt or old itinerary data never breaks the page", async () => {
    const cases = [
      ["not json", ""],
      ["null", ""],
      ['{"name":"Bali"}', ""],
      ['[null, 3, {"name": 5}, {"theme": "city"}, {"name": "   "}]', ""],
      ['[{"name":"Bali Serenity","theme":"wellness","price":220}]', "Interested in: Bali Serenity"],
    ];
    for (const [raw, expectedNotes] of cases) {
      const { page, context, errors } = await openWithItinerary(open, raw);
      assert.deepEqual(errors, [], `no errors for ${raw}`);
      assert.equal(await page.inputValue("#notes"), expectedNotes, `notes for ${raw}`);
      assert.equal(await page.locator("#itinerary-note").isVisible(), Boolean(expectedNotes), `note for ${raw}`);
      assert.equal(await page.inputValue("#interest"), "", `interest for ${raw}`);
      await context.close();
    }
  });

  await step("appointment: itinerary names are shown as text, never as HTML", async () => {
    const raw = JSON.stringify([{ name: "<img src=x onerror=window.__x=1>" }]);
    const { page, context } = await openWithItinerary(open, raw);
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.__x), undefined);
    assert.match(await page.locator("#itinerary-note").textContent(), /<img src=x/);
    await context.close();
  });

  await step("appointment: without JavaScript the form's place shows phone and email, set apart from the lead", async () => {
    for (const width of [390, 1440]) {
      const { page, context } = await open(PAGE, { javaScriptEnabled: false, viewport: { width, height: 900 } });
      const info = await page.evaluate(() => {
        const line = document.querySelector(".appt-main .nojs-only");
        const lead = document.querySelector(".appt-lead");
        return {
          lineShown: !!line && line.getBoundingClientRect().height > 0,
          formShown: document.getElementById("appointment-form").getBoundingClientRect().height > 0,
          gap: line ? Math.round(line.getBoundingClientRect().top - lead.getBoundingClientRect().bottom) : -1,
          links: line ? [...line.querySelectorAll("a")].map((a) => [a.getAttribute("href"), a.classList.contains("link")]) : [],
        };
      });
      assert.ok(info.lineShown && !info.formShown, `at ${width}px the line replaces the form`);
      assert.ok(info.gap >= 24, `at ${width}px the line sits ${info.gap}px below the lead`);
      assert.deepEqual(info.links, [["tel:+15552409183", true], ["mailto:hello@wanderlux.com", true]], "underlined phone and email links");
      await context.close();
    }
  });

  await step("appointment: desktop is a split screen with a sticky side; phones put the form first", async () => {
    const desktop = await open(PAGE, { viewport: { width: 1440, height: 900 } });
    const wide = await desktop.page.evaluate(() => {
      const form = document.getElementById("appointment-form").getBoundingClientRect();
      const steps = document.querySelector(".appt-steps");
      const side = steps.closest(".appt-side");
      return {
        sideLeft: side.getBoundingClientRect().left,
        formRight: form.right,
        position: getComputedStyle(side).position,
        stepCount: steps.querySelectorAll("li").length,
        sideFits: side.getBoundingClientRect().height <= window.innerHeight + 1,
      };
    });
    assert.ok(wide.sideLeft >= wide.formRight, "photo and steps sit beside the form");
    assert.equal(wide.position, "sticky");
    assert.equal(wide.stepCount, 3);
    assert.ok(wide.sideFits, "sticky side fits in the viewport");
    await desktop.context.close();

    const phone = await open(PAGE, { viewport: { width: 360, height: 780 } });
    const narrow = await phone.page.evaluate(() => ({
      h1: document.querySelector("main h1").getBoundingClientRect().top,
      form: document.getElementById("appointment-form").getBoundingClientRect().bottom,
      steps: document.querySelector(".appt-steps").getBoundingClientRect().top,
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    assert.ok(narrow.h1 < narrow.form && narrow.form < narrow.steps, "heading, form, then steps");
    assert.ok(narrow.sw <= narrow.iw, `no sideways scroll (${narrow.sw} > ${narrow.iw})`);
    await phone.context.close();
  });
};

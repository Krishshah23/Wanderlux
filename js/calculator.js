// Trip cost calculator on the home page.
// Pricing model (unchanged from the original site):
//   stay      = daily rate x travelers x days
//   styled    = stay x style multiplier x season multiplier
//   flights   = travelers x $380 (optional)
//   insurance = travelers x days x $12 (optional)
//   fee       = styled x 8%
//   total     = styled + flights + insurance + fee
// Each part is rounded to the dollar first and the total is the sum of the
// rounded parts, so the lines shown always add up to the total.
// window.WLCalculator lets the hero planner and the sample week fill the form.
(function () {
  "use strict";

  const form = document.getElementById("calculator-form");
  const result = document.getElementById("calc-result");
  if (!form || !result) return;

  const DAILY_RATE = {
    santorini: 340, maldives: 480, swiss: 400, bali: 260, africa: 340,
    paris: 300, iceland: 310, dubai: 360, tokyo: 280,
  };
  const STYLE = { classic: 1, luxury: 1.45, ultra: 1.95 };
  const SEASON = { off: 0.9, regular: 1, peak: 1.25 };
  const FLIGHT_PER_TRAVELER = 380;
  const INSURANCE_PER_DAY = 12;
  const FEE_RATE = 0.08;
  const LIMITS = { travelers: [1, 20], days: [1, 30] };

  const fields = {
    destination: form.elements.destination,
    travelers: form.elements.travelers,
    days: form.elements.days,
    style: form.elements.style,
    season: form.elements.season,
    flights: form.elements.flights,
    insurance: form.elements.insurance,
  };

  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const money = (n) => usd.format(n);

  let submitted = false;   // show errors live only after the first submit
  let shownTotal = 0;      // for the count-up between estimates
  // What the result box shows now. Selects and checkboxes fire both input and
  // change, so skipping a repeat keeps the live region from announcing twice.
  // Starts as the prompt that is already in the markup.
  let shownKey = `prompt:${result.textContent.trim()}`;

  // Reads and checks the form. Returns { values } or { missing, errors }.
  function read() {
    const missing = [];
    const errors = [];
    const v = {
      destination: fields.destination.value,
      style: fields.style.value,
      season: fields.season.value,
      flights: fields.flights.checked,
      insurance: fields.insurance.checked,
    };
    if (!DAILY_RATE[v.destination]) missing.push({ field: fields.destination, label: "a destination" });
    if (!STYLE[v.style]) missing.push({ field: fields.style, label: "a travel style" });
    if (!SEASON[v.season]) missing.push({ field: fields.season, label: "a season" });

    ["travelers", "days"].forEach((name) => {
      const input = fields[name];
      const [min, max] = LIMITS[name];
      const raw = input.value.trim();
      const label = name === "travelers" ? "Travelers" : "Days";
      if (raw === "") {
        missing.push({ field: input, label: name === "travelers" ? "the number of travelers" : "the number of days" });
        return;
      }
      const n = Number(raw);
      if (!Number.isInteger(n) || n < min || n > max) {
        errors.push({ field: input, message: `${label} must be a whole number from ${min} to ${max}.` });
        return;
      }
      v[name] = n;
    });
    return missing.length || errors.length ? { missing, errors } : { values: v };
  }

  function price(v) {
    const stay = DAILY_RATE[v.destination] * v.travelers * v.days;
    const styled = Math.round(stay * STYLE[v.style] * SEASON[v.season]);
    const flights = v.flights ? v.travelers * FLIGHT_PER_TRAVELER : 0;
    const insurance = v.insurance ? v.travelers * v.days * INSURANCE_PER_DAY : 0;
    const fee = Math.round(styled * FEE_RATE);
    return { styled, flights, insurance, fee, total: styled + flights + insurance + fee };
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function joinWords(list) {
    if (list.length < 2) return list.join("");
    return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
  }

  function markInvalid(invalid) {
    Object.values(fields).forEach((f) => f.removeAttribute("aria-invalid"));
    invalid.forEach((f) => f.setAttribute("aria-invalid", "true"));
  }

  function showMessage(text, isError, force) {
    const key = `${isError ? "error" : "prompt"}:${text}`;
    if (key === shownKey && !force) return;
    shownKey = key;
    result.classList.toggle("is-error", isError);
    result.classList.remove("has-total");
    result.replaceChildren(el("p", "calc-result__prompt", text));
    shownTotal = 0;
  }

  function optionText(select) {
    return select.options[select.selectedIndex].text;
  }

  function showTotal(v, force) {
    const key = `total:${JSON.stringify(v)}`;
    if (key === shownKey && !force) return;
    shownKey = key;
    const p = price(v);
    const summary = [
      optionText(fields.destination),
      `${v.travelers} ${v.travelers === 1 ? "traveler" : "travelers"}`,
      `${v.days} ${v.days === 1 ? "day" : "days"}`,
      optionText(fields.style).toLowerCase(),
      optionText(fields.season).toLowerCase(),
    ].join(", ");

    const total = el("p", "calc-result__total");
    const visible = el("span", "calc-result__figure", money(p.total));
    visible.setAttribute("aria-hidden", "true");
    total.append(visible, el("span", "sr-only", money(p.total)));

    const lines = el("dl", "calc-result__lines");
    [
      ["Stay, style and season", money(p.styled)],
      ["Round-trip flights", v.flights ? money(p.flights) : "Not included"],
      ["Travel insurance", v.insurance ? money(p.insurance) : "Not included"],
      ["Planning fee (8%)", money(p.fee)],
    ].forEach(([term, value]) => {
      const row = el("div");
      row.append(el("dt", "", term), el("dd", "numeric", value));
      lines.append(row);
    });

    const book = el("a", "btn calc-result__book", "Book a consultation");
    book.href = "pages/appointment.html";

    result.classList.remove("is-error");
    result.classList.add("has-total");
    result.replaceChildren(
      el("p", "calc-result__label label", "Estimated total"),
      total,
      el("p", "calc-result__summary", summary),
      lines,
      el("p", "calc-result__note", "Rounded to the nearest dollar. Your planner confirms real prices for your dates."),
      book,
    );

    countUp(visible, shownTotal, p.total);
    shownTotal = p.total;
  }

  // Animates the visible figure only; screen readers get the final value.
  function countUp(node, from, to) {
    const canAnimate = window.gsap && document.documentElement.classList.contains("motion-ready") && from !== to;
    if (!canAnimate) return;
    const state = { n: from || to * 0.6 };
    window.gsap.to(state, {
      n: to,
      duration: 0.7,
      ease: "power3.out",
      onUpdate: () => { node.textContent = money(state.n); },
      onComplete: () => { node.textContent = money(to); },
    });
  }

  // force redraws an unchanged result, so an explicit Calculate or Estimate
  // is still announced; input and change events never force.
  function update({ showErrors, focusFirst = false, force = false }) {
    const r = read();
    if (r.values) {
      markInvalid([]);
      showTotal(r.values, force);
      return true;
    }
    if (!showErrors) {
      markInvalid([]);
      if (r.missing.length) showMessage(`Choose ${joinWords(r.missing.map((m) => m.label))} to see your estimate.`, false, force);
      return false;
    }
    const invalid = [...r.errors.map((e) => e.field), ...r.missing.map((m) => m.field)];
    markInvalid(invalid);
    const parts = r.errors.map((e) => e.message);
    if (r.missing.length) parts.push(`Choose ${joinWords(r.missing.map((m) => m.label))} to see your estimate.`);
    showMessage(parts.join(" "), true, force);
    if (focusFirst && invalid[0]) invalid[0].focus({ preventScroll: true });
    return false;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted = true;
    update({ showErrors: true, focusFirst: true, force: true });
  });

  form.addEventListener("input", () => update({ showErrors: submitted }));
  form.addEventListener("change", () => update({ showErrors: submitted }));

  // Back/forward and Firefox reloads restore the fields after this script has
  // run and without firing input, so redraw the result from what came back.
  window.addEventListener("pageshow", () => update({ showErrors: submitted }));

  // Used by the hero planner and the sample week. Only known keys are copied.
  window.WLCalculator = {
    fill(values) {
      ["destination", "style", "season"].forEach((name) => {
        const value = values[name];
        if (value && [...fields[name].options].some((o) => o.value === value)) fields[name].value = value;
      });
      ["travelers", "days"].forEach((name) => {
        if (values[name] !== undefined && values[name] !== "") fields[name].value = String(values[name]);
      });
      if (!fields.season.value) fields.season.value = "regular";
      // "Any of the nine" in the hero leaves the destination empty. That is an
      // open question, not a mistake, so ask for it without flagging an error.
      const r = read();
      const onlyNeedsPlace = !r.values && !r.errors.length
        && r.missing.length === 1 && r.missing[0].field === fields.destination;
      if (onlyNeedsPlace) return update({ showErrors: false, force: true });
      submitted = true;
      return update({ showErrors: true, force: true });
    },
  };
})();

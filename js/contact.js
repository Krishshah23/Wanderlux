// Contact page: the live "Open now / Closed now" line, the message hint that
// follows the chosen topic, and a success message that names the reply address.
// Validation itself lives in js/forms.js, which loads before this file.
(() => {
  // ---------- Office hours status, always in New York time ----------
  const line = document.getElementById("contact-now");
  const rows = Array.from(document.querySelectorAll(".contact-hours [data-days]"));

  if (line && rows.length) {
    const statusEl = document.getElementById("contact-status");
    const nextEl = document.getElementById("contact-next");
    const clockEl = line.querySelector("time");
    const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

    const toMinutes = (text) => {
      const [h, m] = text.split(":").map(Number);
      return h * 60 + m;
    };

    // The hours come from the table people read (data-days, data-open,
    // data-close), so the table and this status can never disagree.
    const schedule = rows.map((row) => ({
      row,
      days: row.dataset.days.split(" ").map(Number),
      open: toMinutes(row.dataset.open),
      close: toMinutes(row.dataset.close),
      opensAt: row.dataset.open,
      closesAt: row.dataset.close,
    }));
    const hoursFor = (day) => schedule.find((entry) => entry.days.includes(day));

    // Ask Intl for the weekday and time in New York. This works whatever the
    // visitor's own time zone is and follows daylight saving time for us.
    const newYorkFormat = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });

    const newYorkNow = () => {
      const parts = {};
      newYorkFormat.formatToParts(new Date()).forEach((part) => { parts[part.type] = part.value; });
      return {
        day: DAY_INDEX[parts.weekday],
        minutes: Number(parts.hour) * 60 + Number(parts.minute),
        clock: `${parts.hour}:${parts.minute}`,
      };
    };

    // "today at 11:00", "tomorrow at 10:00" or "on Monday at 9:00".
    const nextOpening = (now) => {
      for (let ahead = 0; ahead < 7; ahead += 1) {
        const day = (now.day + ahead) % 7;
        const hours = hoursFor(day);
        if (!hours || (ahead === 0 && now.minutes >= hours.open)) continue;
        const when = ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : `on ${DAY_NAMES[day]}`;
        return `${when} at ${hours.opensAt}`;
      }
      return "";
    };

    const render = () => {
      const now = newYorkNow();
      const today = hoursFor(now.day);
      const isOpen = Boolean(today) && now.minutes >= today.open && now.minutes < today.close;

      statusEl.textContent = isOpen ? "Open now" : "Closed now";
      nextEl.textContent = isOpen
        ? `, and planners are in until ${today.closesAt}`
        : `, and we open ${nextOpening(now)}`;
      // main.js also ticks this clock; writing it here keeps time and status in step.
      clockEl.textContent = now.clock;
      line.classList.toggle("is-open", isOpen);

      schedule.forEach((entry) => {
        const isToday = entry === today;
        entry.row.classList.toggle("is-today", isToday);
        if (isToday) entry.row.setAttribute("aria-current", "date");
        else entry.row.removeAttribute("aria-current");
      });

      // The line stays hidden without JavaScript, because only JS knows the time.
      line.hidden = false;
    };

    render();
    window.setInterval(render, 20000);
  }

  // ---------- Message form extras ----------
  const form = document.getElementById("contact-form");
  const topic = document.getElementById("contact-topic");
  const hint = document.getElementById("contact-message-hint");
  const feedback = document.getElementById("contact-feedback");

  if (form && topic && hint) {
    const showHint = () => {
      const option = topic.options[topic.selectedIndex];
      if (option && option.dataset.hint) hint.textContent = option.dataset.hint;
    };
    topic.addEventListener("change", showHint);
    // "reset" fires before the fields change back, so wait one tick.
    form.addEventListener("reset", () => window.setTimeout(showHint, 0));
    // Going Back can restore the chosen topic after this script has run,
    // without a change event, so match the hint to it again.
    window.addEventListener("pageshow", showHint);
  }

  if (form && feedback) {
    // forms.js fires wl:submitted after a valid send, with the values sent.
    // textContent (not innerHTML) keeps whatever was typed as plain text.
    form.addEventListener("wl:submitted", (event) => {
      const email = event.detail && event.detail.email;
      if (email) feedback.textContent = `Message sent. We’ll reply to ${email} within one working day.`;
    });
  }

  // ---------- Map ----------
  // The embed sits far below the fold and an early iframe holds up the load
  // event, so build it from the <noscript> markup only when the map is near.
  const mapFrame = document.querySelector(".contact-map__frame");
  const mapSource = mapFrame && mapFrame.querySelector("noscript");
  if (mapFrame && mapSource) {
    const buildMap = () => {
      if (mapFrame.querySelector("iframe")) return;
      const markup = new DOMParser().parseFromString(mapSource.textContent, "text/html");
      const original = markup.querySelector("iframe");
      if (!original) return;
      const iframe = document.createElement("iframe");
      ["title", "src", "loading", "referrerpolicy"].forEach((name) => {
        const value = original.getAttribute(name);
        if (value !== null) iframe.setAttribute(name, value);
      });
      mapFrame.append(iframe);
    };
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          buildMap();
        }
      }, { rootMargin: "300px 0px" });
      observer.observe(mapFrame);
    } else {
      buildMap();
    }
  }
})();

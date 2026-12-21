// Appointment page: sets the earliest date for the call, carries the visitor's
// saved itinerary into the form and makes the confirmation specific.
// Validation itself is shared and lives in js/forms.js.
(() => {
  const form = document.getElementById("appointment-form");
  if (!form) return;

  const dateInput = document.getElementById("date");
  const notes = document.getElementById("notes");
  const interest = document.getElementById("interest");
  const feedback = document.getElementById("appointment-feedback");
  const note = document.getElementById("itinerary-note");

  // ---------- Earliest date: today, in the visitor's own time zone ----------
  // toISOString() would give the UTC date, which is a day off for part of
  // every day in most of the world, so build YYYY-MM-DD from local parts.
  function localDate(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  const setMinDate = () => { dateInput.min = localDate(new Date()); };
  setMinDate();
  // A tab left open overnight would otherwise still accept yesterday. Refresh
  // on focus (for the date picker) and again just before forms.js validates:
  // the capture phase runs before its ordinary submit listener.
  dateInput.addEventListener("focus", setMinDate);
  form.addEventListener("submit", setMinDate, true);

  // ---------- Itinerary prefill ----------
  // Returns the place names saved on the destinations page. Old, corrupt or
  // hand-edited data must never break the form, so anything odd becomes [].
  function savedPlaces() {
    let items;
    try {
      items = JSON.parse(localStorage.getItem("wanderlux_itinerary"));
    } catch (err) {
      return []; // not JSON, or storage blocked by the browser
    }
    if (!Array.isArray(items)) return [];
    const names = items
      .map((item) => (item && typeof item.name === "string" ? item.name.trim() : ""))
      .filter(Boolean);
    return [...new Set(names)];
  }

  const places = savedPlaces();
  if (places.length) {
    const list = places.join(", ");

    // Don't overwrite anything the visitor (or the browser's form restore) typed.
    if (!notes.value.trim()) notes.value = `Interested in: ${list}`;

    // textContent, never innerHTML: the names come from storage anyone can edit.
    note.querySelector("[data-itinerary-places]").textContent = list;
    note.hidden = false;

    // Preselect the destination only when the itinerary is a single known place;
    // with several places "Not sure yet" is the honest answer.
    if (places.length === 1) {
      const wanted = places[0].toLowerCase();
      const match = Array.from(interest.options)
        .find((option) => option.value && option.textContent.trim().toLowerCase() === wanted);
      if (match) interest.value = match.value;
    }
  }

  // ---------- Confirmation ----------
  // "2026-12-21" -> "Monday, December 21". Parsed from parts so the date
  // isn't shifted by the time zone.
  function readableDate(value) {
    const [year, month, day] = String(value).split("-").map(Number);
    if (!year || !month || !day) return "";
    return new Date(year, month - 1, day)
      .toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  }

  // forms.js has already shown its success message and reset the form;
  // repeat the email and date back so the visitor can spot a typo.
  form.addEventListener("wl:submitted", (event) => {
    const data = event.detail || {};
    const when = readableDate(data.date);
    feedback.textContent =
      `Request sent. A planner will email ${data.email} within one working day ` +
      `to confirm a time${when ? ` on ${when}` : ""}.`;

    // Pressing Enter in a field near the top can leave the message off screen.
    const box = feedback.getBoundingClientRect();
    if ((box.top < 0 || box.bottom > window.innerHeight) && window.WL) {
      window.WL.scrollTo(feedback, { offset: -window.innerHeight / 3 });
    }
  });
})();

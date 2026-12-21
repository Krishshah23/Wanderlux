// Shared validation for the appointment and contact forms.
// Markup contract (see docs/design-system.md):
//   <div class="field">
//     <label for="email">Email</label>
//     <input id="email" name="email" type="email" required
//            aria-describedby="email-error" data-msg-required="Enter your email address.">
//     <p class="field-error" id="email-error"></p>
//   </div>
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

// Returns the error message for one control, or "" when it is valid.
function fieldMessage(field) {
  const value = field.value.trim();
  // Typing "e" or "--" into a number field leaves value "" but sets badInput.
  if (field.validity && field.validity.badInput) return "Enter a whole number.";
  if (field.required && !value) {
    return field.dataset.msgRequired || "This field is required.";
  }
  if (!value) return "";
  if (field.type === "email" && !EMAIL_PATTERN.test(value)) {
    return "Enter an email address like name@example.com.";
  }
  if ((field.type === "tel" || field.name === "phone")
      && (!PHONE_PATTERN.test(value) || value.replace(/\D/g, "").length < 7)) {
    return "Enter a phone number with at least 7 digits. Spaces and + - ( ) are fine.";
  }
  if (field.type === "date" && field.min && value < field.min) {
    return "Choose today or a later date.";
  }
  if (field.type === "number") {
    const n = Number(value);
    const wholeOnly = !field.step || field.step === "1";
    if (Number.isNaN(n) || (wholeOnly && !Number.isInteger(n))) return "Enter a whole number.";
    if (field.min !== "" && n < Number(field.min)) return `Enter ${field.min} or more.`;
    if (field.max !== "" && n > Number(field.max)) return `Enter ${field.max} or fewer.`;
  }
  return "";
}

function validateField(field) {
  const wrapper = field.closest(".field");
  const errorEl = wrapper ? wrapper.querySelector(".field-error") : null;
  const message = fieldMessage(field);
  if (errorEl) errorEl.textContent = message;
  if (wrapper) wrapper.classList.toggle("is-invalid", Boolean(message));
  field.setAttribute("aria-invalid", String(Boolean(message)));
  return message === "";
}

function clearField(field) {
  const wrapper = field.closest(".field");
  if (wrapper) {
    wrapper.classList.remove("is-invalid");
    const errorEl = wrapper.querySelector(".field-error");
    if (errorEl) errorEl.textContent = "";
  }
  field.removeAttribute("aria-invalid");
}

// Wires validation to a form. Fires "wl:submitted" on the form after a valid submit.
function attachValidation(formId, feedbackId, successMessage) {
  const form = document.getElementById(formId);
  const feedback = document.getElementById(feedbackId);
  if (!form || !feedback) return;

  const fields = () => Array.from(form.querySelectorAll("input, select, textarea"))
    .filter((el) => el.type !== "submit" && el.type !== "button" && el.type !== "checkbox" && !el.disabled);

  fields().forEach((field) => {
    field.addEventListener("blur", () => {
      if (field.value.trim() || field.dataset.touched) validateField(field);
      field.dataset.touched = "true";
    });
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") validateField(field);
    });
  });

  // After a successful send the form is empty again. A second click on Send
  // would otherwise replace the confirmation with "Check the highlighted fields".
  form.addEventListener("input", () => { delete form.dataset.sent; });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (form.dataset.sent) return;
    const all = fields();
    const results = all.map((field) => validateField(field));
    const firstInvalid = all[results.indexOf(false)];

    feedback.classList.remove("is-error", "is-success");
    if (firstInvalid) {
      feedback.textContent = "Check the highlighted fields, then send again.";
      feedback.classList.add("is-error");
      firstInvalid.focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    feedback.textContent = successMessage;
    feedback.classList.add("is-success");
    form.reset();
    all.forEach((field) => { clearField(field); delete field.dataset.touched; });
    form.dataset.sent = "true";
    form.dispatchEvent(new CustomEvent("wl:submitted", { detail: data }));
  });
}

attachValidation("appointment-form", "appointment-feedback",
  "Request sent. A planner will email you within one working day to confirm a time.");
attachValidation("contact-form", "contact-feedback",
  "Message sent. We reply to every message within one working day.");

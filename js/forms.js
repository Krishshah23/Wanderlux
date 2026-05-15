// Shared form validation helpers for appointment and contact pages.
function validateField(field) {
  const wrapper = field.closest(".floating-field");
  const errorEl = wrapper ? wrapper.querySelector(".error-message") : null;
  if (!errorEl) return true;

  let message = "";

  if (!field.value.trim()) {
    message = "This field is required.";
  } else if (field.type === "email") {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(field.value.trim())) {
      message = "Please enter a valid email address.";
    }
  } else if (field.name === "phone") {
    const phonePattern = /^[0-9+\-\s()]{7,20}$/;
    if (!phonePattern.test(field.value.trim())) {
      message = "Please enter a valid phone number.";
    }
  }

  errorEl.textContent = message;
  return message === "";
}

function attachValidation(formId, feedbackId, successMessage) {
  const form = document.getElementById(formId);
  const feedback = document.getElementById(feedbackId);
  if (!form || !feedback) return;

  // Only validates required fields declared in HTML.
  const fields = Array.from(form.querySelectorAll("input[required], textarea[required], select[required]"));
  fields.forEach((field) => {
    field.addEventListener("blur", () => validateField(field));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const allValid = fields.every((field) => validateField(field));
    if (!allValid) {
      feedback.textContent = "Please fix the highlighted fields and try again.";
      feedback.style.color = "#ff99bb";
      return;
    }

    feedback.textContent = successMessage;
    feedback.style.color = "#9dffd9";
    form.reset();

    // Clears inline validation errors after successful submit.
    fields.forEach((field) => {
      const wrapper = field.closest(".floating-field");
      if (!wrapper) return;
      const errorEl = wrapper.querySelector(".error-message");
      if (errorEl) errorEl.textContent = "";
    });
  });
}

attachValidation("appointment-form", "appointment-feedback", "Appointment request submitted. Our concierge team will contact you shortly.");
attachValidation("contact-form", "contact-feedback", "Message sent successfully. We will get back to you soon.");


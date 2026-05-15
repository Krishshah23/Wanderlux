// Handles shared interactions used across all pages.
const menuToggleButton = document.querySelector(".menu-toggle");
const navMenu = document.querySelector(".nav-links");

// Mobile navigation toggle with ARIA state updates.
if (menuToggleButton && navMenu) {
  menuToggleButton.addEventListener("click", () => {
    const isExpanded = menuToggleButton.getAttribute("aria-expanded") === "true";
    menuToggleButton.setAttribute("aria-expanded", String(!isExpanded));
    navMenu.classList.toggle("open");
  });
}

const revealTargets = document.querySelectorAll("[data-reveal]");
if (revealTargets.length) {
  // Reveals sections once they enter the viewport.
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.22 });
  revealTargets.forEach((target) => revealObserver.observe(target));
}

const pageLoader = document.getElementById("page-loader");
// Gives the loader a short delay so transitions feel intentional.
window.addEventListener("load", () => {
  if (pageLoader) {
    setTimeout(() => pageLoader.classList.add("hidden"), 500);
  }
});

const rippleButtons = document.querySelectorAll(".btn-ripple");
rippleButtons.forEach((button) => {
  // Creates a material-style ripple anchored to click position.
  button.addEventListener("click", (event) => {
    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
    circle.classList.add("ripple");
    const existingRipple = button.querySelector(".ripple");
    if (existingRipple) existingRipple.remove();
    button.appendChild(circle);
  });
});


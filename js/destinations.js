// Destinations page logic: filtering, sorting, and itinerary persistence.
const destinationSearch = document.getElementById("search-destination");
const destinationThemeFilter = document.getElementById("filter-theme");
const destinationSort = document.getElementById("sort-price");
const destinationGrid = document.getElementById("service-grid");
const itineraryList = document.getElementById("itinerary-list");
const itineraryCount = document.getElementById("itinerary-count");
const clearItineraryBtn = document.getElementById("clear-itinerary");

if (destinationGrid) {
  const cards = Array.from(destinationGrid.querySelectorAll(".service-card"));
  const itineraryKey = "wanderlux_itinerary";
  let itinerary = JSON.parse(localStorage.getItem(itineraryKey) || "[]");

  const renderItinerary = () => {
    if (!itineraryList || !itineraryCount) return;
    itineraryList.innerHTML = "";
    itineraryCount.textContent = String(itinerary.length);

    if (!itinerary.length) {
      const emptyItem = document.createElement("li");
      emptyItem.textContent = "No destinations selected yet.";
      itineraryList.appendChild(emptyItem);
      return;
    }

    itinerary.forEach((item) => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${item.name}</span><button type="button" class="remove-item" data-name="${item.name}" aria-label="Remove ${item.name}">✕</button>`;
      itineraryList.appendChild(li);
    });
  };

  const saveItinerary = () => {
    localStorage.setItem(itineraryKey, JSON.stringify(itinerary));
    renderItinerary();
  };

  // Applies text/theme filters and optional price sorting in-place.
  const filterAndSortCards = () => {
    const searchValue = (destinationSearch?.value || "").trim().toLowerCase();
    const selectedTheme = destinationThemeFilter?.value || "all";
    const sortValue = destinationSort?.value || "none";

    cards.forEach((card) => {
      const cardName = (card.dataset.name || "").toLowerCase();
      const cardTheme = card.dataset.theme || "";
      const matchesSearch = !searchValue || cardName.includes(searchValue);
      const matchesTheme = selectedTheme === "all" || cardTheme === selectedTheme;
      card.classList.toggle("hidden", !(matchesSearch && matchesTheme));
    });

    const visibleCards = cards.filter((card) => !card.classList.contains("hidden"));
    visibleCards.sort((a, b) => {
      const priceA = Number(a.dataset.price || 0);
      const priceB = Number(b.dataset.price || 0);
      if (sortValue === "low") return priceA - priceB;
      if (sortValue === "high") return priceB - priceA;
      return 0;
    });
    visibleCards.forEach((card) => destinationGrid.appendChild(card));
  };

  destinationSearch?.addEventListener("input", filterAndSortCards);
  destinationThemeFilter?.addEventListener("change", filterAndSortCards);
  destinationSort?.addEventListener("change", filterAndSortCards);

  // Handles add/remove actions via event delegation.
  destinationGrid.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const addBtn = target.closest(".itinerary-btn");
    if (!addBtn) return;
    const card = addBtn.closest(".service-card");
    if (!card) return;

    const name = card.dataset.name || "";
    const theme = card.dataset.theme || "";
    const price = Number(card.dataset.price || 0);
    if (!name) return;
    if (itinerary.some((item) => item.name === name)) return;
    itinerary.push({ name, theme, price });
    saveItinerary();
  });

  itineraryList?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const removeBtn = target.closest(".remove-item");
    if (!removeBtn) return;
    const name = removeBtn.getAttribute("data-name") || "";
    itinerary = itinerary.filter((item) => item.name !== name);
    saveItinerary();
  });

  clearItineraryBtn?.addEventListener("click", () => {
    itinerary = [];
    saveItinerary();
  });

  // Initial render from persisted localStorage data.
  filterAndSortCards();
  renderItinerary();
}

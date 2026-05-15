// Base destination rates used before style/season adjustments.
const calculatorForm = document.getElementById("calculator-form");
const resultBox = document.getElementById("calc-result");

const basePriceMap = {
  santorini: 340,
  maldives: 480,
  swiss: 400,
  bali: 260,
  africa: 340,
  paris: 300,
  iceland: 310,
  dubai: 360,
  tokyo: 280
};

const styleMultiplier = {
  classic: 1,
  luxury: 1.45,
  ultra: 1.95
};

const seasonMultiplier = {
  off: 0.9,
  regular: 1,
  peak: 1.25
};

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
}

if (calculatorForm && resultBox) {
  calculatorForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const destination = document.getElementById("destination").value;
    const travelers = Number(document.getElementById("travelers").value);
    const days = Number(document.getElementById("days").value);
    const style = document.getElementById("style").value;
    const season = document.getElementById("season").value;
    const flights = document.getElementById("flights").checked;
    const insurance = document.getElementById("insurance").checked;

    if (!destination || !travelers || !days || !style || !season) {
      resultBox.textContent = "Please complete all fields for an accurate estimate.";
      resultBox.classList.add("show");
      return;
    }

    // Price model: base stay cost + style + season + optional add-ons + service fee.
    const perDayPrice = basePriceMap[destination];
    const multiplier = styleMultiplier[style];
    const seasonalRate = seasonMultiplier[season];
    const stayCost = perDayPrice * travelers * days;
    const styledCost = stayCost * multiplier * seasonalRate;
    const flightsCost = flights ? travelers * 380 : 0;
    const insuranceCost = insurance ? travelers * days * 12 : 0;
    const serviceFee = styledCost * 0.08;
    const total = styledCost + flightsCost + insuranceCost + serviceFee;

    resultBox.innerHTML = `
      <div class="result-content">
        <h3>Estimated Premium Budget</h3>
        <p class="estimate-total">${formatCurrency(total)}</p>
        <ul class="breakdown">
          <li>Stay + style + season: ${formatCurrency(styledCost)}</li>
          <li>Flights: ${formatCurrency(flightsCost)}</li>
          <li>Insurance: ${formatCurrency(insuranceCost)}</li>
          <li>Concierge service fee: ${formatCurrency(serviceFee)}</li>
        </ul>
      </div>`;
    resultBox.classList.add("show");
  });
}


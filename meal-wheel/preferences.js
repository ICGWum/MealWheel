const API_URL = null;
const LOCAL_MEALS_FILE = "mealList.json";

const STORAGE_MEALS_KEY = "mealWheel:selectedMeals";
const STORAGE_LABEL_KEY = "mealWheel:selectionLabel";

const styleOptions = document.getElementById("styleOptions");
const typeOptions = document.getElementById("typeOptions");
const maxTimeInput = document.getElementById("maxTimeInput");
const startFilteredButton = document.getElementById("startFilteredButton");
const startAllButton = document.getElementById("startAllButton");
const statusText = document.getElementById("statusText");

let allMeals = [];

function normalizeMeal(meal) {
  return {
    name: String(meal?.name || "").trim(),
    styles: Array.isArray(meal?.styles) ? meal.styles.map((s) => String(s).trim()).filter(Boolean) : [],
    types: Array.isArray(meal?.types) ? meal.types.map((t) => String(t).trim()).filter(Boolean) : [],
    timeMinutes: Number(meal?.timeMinutes) > 0 ? Number(meal.timeMinutes) : 0
  };
}

function normalizeMealsFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.meals)) return payload.meals;
  if (payload && Array.isArray(payload.mealList)) return payload.mealList;
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
}

function getUniqueValues(key) {
  const set = new Set();
  allMeals.forEach((meal) => meal[key].forEach((value) => set.add(value)));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function createOption(name, value) {
  const label = document.createElement("label");
  label.className = "option-item";

  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = name;
  input.value = value;

  const text = document.createElement("span");
  text.textContent = value;

  label.appendChild(input);
  label.appendChild(text);
  return label;
}

function renderFilterOptions() {
  styleOptions.innerHTML = "";
  typeOptions.innerHTML = "";

  getUniqueValues("styles").forEach((value) => {
    styleOptions.appendChild(createOption("style", value));
  });

  getUniqueValues("types").forEach((value) => {
    typeOptions.appendChild(createOption("type", value));
  });
}

function getCheckedValues(container) {
  return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((el) => el.value);
}

function getFilteredMeals() {
  const selectedStyles = getCheckedValues(styleOptions);
  const selectedTypes = getCheckedValues(typeOptions);
  const maxTime = Number(maxTimeInput.value);

  return allMeals.filter((meal) => {
    const styleMatch =
      selectedStyles.length === 0 || meal.styles.some((style) => selectedStyles.includes(style));
    const typeMatch =
      selectedTypes.length === 0 || meal.types.some((type) => selectedTypes.includes(type));
    const timeMatch = Number.isFinite(maxTime) && maxTime > 0 ? meal.timeMinutes <= maxTime : true;
    return styleMatch && typeMatch && timeMatch;
  });
}

function openWheel(meals, label) {
  sessionStorage.setItem(STORAGE_MEALS_KEY, JSON.stringify(meals));
  sessionStorage.setItem(STORAGE_LABEL_KEY, label);
  window.location.href = "wheel.html";
}

async function loadInitialMeals() {
  const source = API_URL === null ? LOCAL_MEALS_FILE : API_URL;
  const response = await fetch(source);

  if (!response.ok) {
    throw new Error(`Failed to load meals: HTTP ${response.status}`);
  }

  const payload = await response.json();
  allMeals = normalizeMealsFromPayload(payload)
    .map(normalizeMeal)
    .filter((meal) => meal.name.length > 0);
}

startFilteredButton.addEventListener("click", () => {
  const filtered = getFilteredMeals();
  if (!filtered.length) {
    statusText.textContent = "No meals match these preferences.";
    return;
  }
  openWheel(filtered, "Filtered meals");
});

startAllButton.addEventListener("click", () => {
  if (!allMeals.length) {
    statusText.textContent = "No meals available.";
    return;
  }
  openWheel(allMeals, "All meals");
});

(async function init() {
  try {
    await loadInitialMeals();
    renderFilterOptions();
    statusText.textContent = `${allMeals.length} meals loaded.`;
  } catch (error) {
    statusText.textContent = "Could not load meals.";
    console.error(error);
  }
})();
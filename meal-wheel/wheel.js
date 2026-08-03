const STORAGE_MEALS_KEY = "mealWheel:selectedMeals";
const STORAGE_LABEL_KEY = "mealWheel:selectionLabel";

const canvas = document.getElementById("mealWheel");
const ctx = canvas.getContext("2d");
const poolInfo = document.getElementById("poolInfo");
const backButton = document.getElementById("backButton");
const spinButton = document.getElementById("spinButton");
const removeAndRollButton = document.getElementById("removeAndRollButton");
const resultText = document.getElementById("result");

const colors = ["#38bdf8", "#34d399", "#f59e0b", "#f97316", "#a78bfa", "#f472b6"];

let activeMeals = [];
let rotation = 0;
let spinning = false;
let lastChosenIndex = -1;

function drawWheel(meals, angleOffset = 0) {
  const size = canvas.width;
  const center = size / 2;
  const radius = center - 12;

  ctx.clearRect(0, 0, size, size);

  if (!meals.length) {
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#e5e7eb";
    ctx.fill();

    ctx.fillStyle = "#6b7280";
    ctx.font = "600 22px Segoe UI";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("No meals in this wheel", center, center);
    return;
  }

  const slice = (Math.PI * 2) / meals.length;

  meals.forEach((meal, i) => {
    const start = angleOffset + i * slice;
    const end = start + slice;

    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(start + slice / 2);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 16px Segoe UI";
    ctx.fillText(meal.name, radius - 18, 0);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(center, center, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.stroke();
}

function pickMealIndex(meals, finalRotation) {
  const slice = (Math.PI * 2) / meals.length;
  const normalized = ((finalRotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const pointerAngle = (Math.PI * 1.5 - normalized + Math.PI * 2) % (Math.PI * 2);
  return Math.floor(pointerAngle / slice) % meals.length;
}

function updatePoolInfo() {
  const label = sessionStorage.getItem(STORAGE_LABEL_KEY) || "Selection";
  poolInfo.textContent = `${label} • ${activeMeals.length} meal(s)`;
}

function spinWheel() {
  if (activeMeals.length < 1) {
    resultText.textContent = "No meals to spin.";
    return;
  }

  spinning = true;
  spinButton.disabled = true;
  removeAndRollButton.disabled = true;
  resultText.textContent = "Spinning...";

  const startRotation = rotation;
  const spinAmount = Math.PI * 2 * (5 + Math.random() * 4);
  const duration = 3500;
  const startTime = performance.now();

  function animate(now) {
    const t = Math.min((now - startTime) / duration, 1);
    const easeOut = 1 - Math.pow(1 - t, 3);

    rotation = startRotation + spinAmount * easeOut;
    drawWheel(activeMeals, rotation);

    if (t < 1) {
      requestAnimationFrame(animate);
      return;
    }

    spinning = false;
    spinButton.disabled = false;

    lastChosenIndex = pickMealIndex(activeMeals, rotation);
    const chosen = activeMeals[lastChosenIndex];

    removeAndRollButton.disabled = false;
    resultText.textContent = `Tonight: ${chosen.name} (${chosen.timeMinutes} min)`;
  }

  requestAnimationFrame(animate);
}

function loadSelection() {
  const raw = sessionStorage.getItem(STORAGE_MEALS_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

backButton.addEventListener("click", () => {
  window.location.href = "index.html";
});

spinButton.addEventListener("click", () => {
  if (!spinning) spinWheel();
});

removeAndRollButton.addEventListener("click", () => {
  if (spinning || lastChosenIndex < 0) return;

  const removed = activeMeals.splice(lastChosenIndex, 1)[0];
  lastChosenIndex = -1;

  if (!removed) return;

  updatePoolInfo();
  drawWheel(activeMeals, rotation);

  if (!activeMeals.length) {
    spinButton.disabled = true;
    removeAndRollButton.disabled = true;
    resultText.textContent = "Removed last meal. Go back to pick again.";
    return;
  }

  resultText.textContent = `Removed: ${removed.name}. Rolling again...`;
  spinWheel();
});

(function init() {
  activeMeals = loadSelection();

  if (!activeMeals.length) {
    resultText.textContent = "No selection found. Go back and choose meals.";
    spinButton.disabled = true;
    removeAndRollButton.disabled = true;
  } else {
    resultText.textContent = "Ready when you are.";
    spinButton.disabled = false;
    removeAndRollButton.disabled = true;
  }

  updatePoolInfo();
  drawWheel(activeMeals, rotation);
})();
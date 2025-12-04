// Pas de réglages
const isoSteps = [100, 200, 400, 800, 1600, 3200, 6400];
const shutterSteps = ["1/30", "1/60", "1/125", "1/250", "1/500", "1/1000"];
const apertureSteps = [2.8, 4, 5.6, 8, 11, 16];

// État courant
let isoIndex = 0;
let shutterIndex = 2;
let apertureIndex = 2;

// Références DOM
const isoEl = document.getElementById("isoValue");
const shEl  = document.getElementById("shutterValue");
const apEl  = document.getElementById("apertureValue");
const statusEl = document.getElementById("status");
const interpEl = document.getElementById("interpretation");
const themeBtn = document.getElementById("toggleTheme");

const canvas = document.getElementById("histogram");
const ctx = canvas.getContext("2d");

// Utilitaires
function shutterToSeconds(sh) {
  const [num, den] = sh.split("/").map(Number);
  return num / den;
}

// Modèle d’exposition simplifié
function computeExposure() {
  const iso = isoSteps[isoIndex];
  const t = shutterToSeconds(shutterSteps[shutterIndex]);
  const N = apertureSteps[apertureIndex];

  // EV ~ log2(N^2 / t) ; ISO agit sur la luminosité (décalage à droite)
  const EV = Math.log2((N * N) / t);
  const isoShift = Math.log2(iso / 100) * 15;   // chaque doublement ISO ~ +15
  let center = 128 - (EV - 10) * 10 + isoShift; // centre 0..255
  center = Math.max(12, Math.min(244, center));

  const gain = 1.2; // hauteur fixe pour lisibilité

  return { center, gain, iso, t, N };
}

// Canvas HiDPI + responsive
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width  = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.width * 0.400 * dpr); // ratio ~ 800x300
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Interprétation pédagogique
function setInterpretation(center) {
  let text = "Analyse : Correct";
  let cls = "interp-ok";
  if (center < 95) {
    text = "Analyse : Sous-exposé (trop sombre)";
    cls = "interp-low";
  } else if (center > 160) {
    text = "Analyse : Surexposé (trop clair)";
    cls = "interp-high";
  }
  interpEl.textContent = text;
  interpEl.className = `interpretation ${cls}`;
}

// Dessin de l’histogramme
function drawHistogram() {
  const { center, gain, iso, t, N } = computeExposure();

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const W = canvas.width / (window.devicePixelRatio || 1);
  const H = canvas.height / (window.devicePixelRatio || 1);

  const bins = 256;
  const sigma = 28;
  const barW = W / bins;

  // Barres
  ctx.fillStyle = "rgba(95, 95, 95, 0.85)";
  for (let i = 0; i < bins; i++) {
    const v = Math.exp(-Math.pow((i - center) / sigma, 2)) * 140 * gain;
    const h = Math.min(H - 2, v);
    const x = i * barW;
    const y = H - h;
    ctx.fillRect(x, y, barW, h);
  }

  // Ligne de contour
  ctx.beginPath();
  for (let i = 0; i < bins; i++) {
    const v = Math.exp(-Math.pow((i - center) / sigma, 2)) * 140 * gain;
    const h = Math.min(H - 2, v);
    const x = i * barW + barW / 2;
    const y = H - h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = "rgba(106, 108, 109, 1)";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  statusEl.textContent = `ISO ${iso} | ${shutterSteps[shutterIndex]} | f/${N} — centre: ${Math.round(center)}`;
  setInterpretation(center);
}

// Mise à jour globale
function updateDisplay() {
  isoEl.textContent = isoSteps[isoIndex];
  shEl.textContent  = shutterSteps[shutterIndex];
  apEl.textContent  = apertureSteps[apertureIndex];
  resizeCanvas();
  drawHistogram();
}

// Écouteurs réglages
document.getElementById("isoMinus").addEventListener("click", () => {
  if (isoIndex > 0) isoIndex--;
  updateDisplay();
});
document.getElementById("isoPlus").addEventListener("click", () => {
  if (isoIndex < isoSteps.length - 1) isoIndex++;
  updateDisplay();
});

document.getElementById("shutterMinus").addEventListener("click", () => {
  if (shutterIndex > 0) shutterIndex--;
  updateDisplay();
});
document.getElementById("shutterPlus").addEventListener("click", () => {
  if (shutterIndex < shutterSteps.length - 1) shutterIndex++;
  updateDisplay();
});

document.getElementById("apertureMinus").addEventListener("click", () => {
  if (apertureIndex > 0) apertureIndex--;
  updateDisplay();
});
document.getElementById("aperturePlus").addEventListener("click", () => {
  if (apertureIndex < apertureSteps.length - 1) apertureIndex++;
  updateDisplay();
});

// Mode sombre
themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  themeBtn.textContent = document.body.classList.contains("dark")
    ? "☀️ Mode clair"
    : "🌙 Mode sombre";
});

// Redessine au resize
window.addEventListener("resize", updateDisplay);

// Init
updateDisplay();
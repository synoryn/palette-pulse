// script.js — core palette logic (commit 2)
// PalettePulse — core generator, render, copy, lock

// Utility helpers
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* convert HSL to HEX */
function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const color = l - a * Math.max(Math.min(k(n) - 3, 9 - k(n), 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

/* generate palette: start hue, produce 5 colors with variations */
function generatePalette(seed) {
  let baseHue;
  if (!seed || seed === 'random') {
    baseHue = rand(0, 359);
  } else {
    // try parse hex seed to derive hue
    const s = seed.replace('#','');
    if (/^[0-9A-Fa-f]{6}$/.test(s)) {
      const r = parseInt(s.slice(0,2),16)/255;
      const g = parseInt(s.slice(2,4),16)/255;
      const b = parseInt(s.slice(4,6),16)/255;
      // convert to hue
      const max = Math.max(r,g,b), min = Math.min(r,g,b);
      let h = 0;
      if (max === min) h = 0;
      else if (max === r) h = (60 * (g - b) / (max - min) + 360) % 360;
      else if (max === g) h = (60 * (b - r) / (max - min) + 120) % 360;
      else h = (60 * (r - g) / (max - min) + 240) % 360;
      baseHue = Math.round(h);
    } else {
      baseHue = rand(0, 359);
    }
  }

  // produce five colors with small hue offsets and varied saturation/lightness
  const palette = [];
  for (let i = 0; i < 5; i++) {
    const hueOffset = [-24, -8, 0, 8, 24][i] || rand(-20,20);
    const h = (baseHue + hueOffset + 360) % 360;
    const s = clamp(60 + rand(-12, 12), 40, 90);
    const l = clamp(48 + (i - 2) * 6 + rand(-6,6), 26, 78);
    palette.push(hslToHex(h, s, l));
  }
  return palette;
}

/* DOM helpers and state */
const state = {
  palette: ["#111","#222","#333","#444","#555"],
  locks: [false,false,false,false,false],
};

function renderPalette() {
  const container = document.getElementById('palette');
  container.innerHTML = '';
  state.palette.forEach((hex, i) => {
    const sw = document.createElement('div');
    sw.className = 'swatch';
    sw.dataset.index = i;
    sw.style.background = hex;
    sw.innerHTML = `
      <div></div>
      <div class="meta">
        <div class="muted">${hex}</div>
        <div>
          <button class="small lock" data-index="${i}">${state.locks[i] ? '🔒' : '🔓'}</button>
        </div>
      </div>
    `;
    // copy on click (but not when clicking lock)
    sw.addEventListener('click', (ev) => {
      if (ev.target.closest('.lock')) return;
      navigator.clipboard?.writeText(hex).then(()=> showToast(`Copied ${hex}`)).catch(()=> showToast(`Copy failed`));
    });
    container.appendChild(sw);
  });
}

function showToast(text, ms=1400) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.style.display = 'block';
  clearTimeout(t._h);
  t._h = setTimeout(()=> t.style.display = 'none', ms);
}

/* wire controls */
document.addEventListener('DOMContentLoaded', () => {
  const generateBtn = document.getElementById('generateBtn');
  const saveBtn = document.getElementById('saveBtn');
  const seedInput = document.getElementById('seedInput');
  const savedList = document.getElementById('savedList');

  function randomizePalette(seedVal) {
    const newPal = generatePalette(seedVal);
    // preserve locked colors
    state.palette = state.palette.map((c, i) => (state.locks[i] ? c : newPal[i]));
    renderPalette();
  }

  generateBtn.addEventListener('click', () => {
    const seed = seedInput.value.trim() || 'random';
    randomizePalette(seed);
  });

  // lock toggle via event delegation on palette
  document.getElementById('palette').addEventListener('click', (ev) => {
    const lockBtn = ev.target.closest('.lock');
    if (!lockBtn) return;
    const idx = Number(lockBtn.dataset.index);
    state.locks[idx] = !state.locks[idx];
    renderPalette();
  });

  // initial render
  renderPalette();
});

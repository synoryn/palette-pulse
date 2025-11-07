// script.js — PalettePulse (commit 3)
// Adds persistence (localStorage) plus UI interactions
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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

function generatePalette(seed) {
  let baseHue;
  if (!seed || seed === 'random') {
    baseHue = rand(0, 359);
  } else {
    const s = seed.replace('#','').trim();
    if (/^[0-9A-Fa-f]{6}$/.test(s)) {
      const r = parseInt(s.slice(0,2),16)/255;
      const g = parseInt(s.slice(2,4),16)/255;
      const b = parseInt(s.slice(4,6),16)/255;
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

  const palette = [];
  for (let i = 0; i < 5; i++) {
    const hueOffset = [-26, -8, 0, 8, 26][i] ?? rand(-20,20);
    const h = (baseHue + hueOffset + 360) % 360;
    const s = clamp(60 + rand(-12,12), 40, 90);
    const l = clamp(48 + (i - 2) * 6 + rand(-6,6), 22, 84);
    palette.push(hslToHex(h, s, l));
  }
  return palette;
}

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
          <button class="small lock" data-index="${i}" title="Lock color">${state.locks[i] ? '🔒' : '🔓'}</button>
        </div>
      </div>
    `;
    sw.addEventListener('click', (ev) => {
      if (ev.target.closest('.lock')) return;
      navigator.clipboard?.writeText(hex)
        .then(()=> showToast(`Copied ${hex}`))
        .catch(()=> showToast(`Copy failed`));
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

/* persistence helpers */
const STORAGE_KEY = 'palette-pulse.saved';

function loadSaved() {
  const raw = localStorage.getItem(STORAGE_KEY);
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSaved(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function renderSavedList() {
  const list = loadSaved();
  const container = document.getElementById('savedList');
  container.innerHTML = '';
  if (!list.length) {
    container.innerHTML = `<div class="muted" style="padding:12px">No saved palettes yet. Save one!</div>`;
    return;
  }
  list.slice().reverse().forEach(item => {
    const row = document.createElement('div');
    row.className = 'saved-item';
    row.innerHTML = `
      <div class="mini-palette" title="${item.name || 'Palette'}">
        ${item.colors.map(c => `<div class="mini-swatch" style="background:${c}"></div>`).join('')}
      </div>
      <div style="min-width:120px;">
        <div style="font-weight:600">${item.name || 'Untitled'}</div>
        <div class="muted" style="font-size:12px">${new Date(item.ts).toLocaleString()}</div>
      </div>
      <div class="actions">
        <button class="small load" data-id="${item.id}">Load</button>
        <button class="small" data-id="${item.id}">Delete</button>
      </div>
    `;
    // wire buttons
    row.querySelector('.load').addEventListener('click', () => {
      state.palette = item.colors.slice();
      state.locks = [false,false,false,false,false];
      renderPalette();
      showToast('Palette loaded');
    });
    row.querySelector('.actions').lastElementChild.addEventListener('click', () => {
      // delete
      const newList = loadSaved().filter(x => x.id !== item.id);
      saveSaved(newList);
      renderSavedList();
      showToast('Deleted');
    });
    container.appendChild(row);
  });
}

/* wire controls */
document.addEventListener('DOMContentLoaded', () => {
  const generateBtn = document.getElementById('generateBtn');
  const saveBtn = document.getElementById('saveBtn');
  const seedInput = document.getElementById('seedInput');

  function randomizePalette(seedVal) {
    const newPal = generatePalette(seedVal);
    state.palette = state.palette.map((c,i)=> state.locks[i] ? c : newPal[i]);
    renderPalette();
  }

  generateBtn.addEventListener('click', () => {
    const seed = seedInput.value.trim() || 'random';
    randomizePalette(seed);
  });

  // lock toggle via palette delegation
  document.getElementById('palette').addEventListener('click', (ev) => {
    const lockBtn = ev.target.closest('.lock');
    if (!lockBtn) return;
    const idx = Number(lockBtn.dataset.index);
    state.locks[idx] = !state.locks[idx];
    renderPalette();
  });

  // Save functionality
  saveBtn.addEventListener('click', async () => {
    const name = prompt('Name this palette (optional):') || 'Untitled';
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2,8);
    const entry = { id, name, colors: state.palette.slice(), ts: Date.now() };
    const list = loadSaved();
    list.push(entry);
    saveSaved(list);
    renderSavedList();
    showToast('Saved');
  });

  // clicking a mini swatch copies that color (delegation)
  document.getElementById('savedList').addEventListener('click', (ev) => {
    const ms = ev.target.closest('.mini-swatch');
    if (!ms) return;
    const bg = getComputedStyle(ms).backgroundColor;
    // try convert rgb to hex
    const m = bg.match(/\d+/g);
    if (m && m.length >= 3) {
      const hex = '#' + m.slice(0,3).map(n => parseInt(n).toString(16).padStart(2,'0')).join('').toUpperCase();
      navigator.clipboard?.writeText(hex).then(()=> showToast(`Copied ${hex}`));
    }
  });

  // initial palette
  state.palette = generatePalette('random');
  renderPalette();
  renderSavedList();
});

const KEY = 'rohanos.settings.v1';

export const WALLPAPERS = [
  { id: 'bloom', name: 'Bloom', hint: 'Deep blue glass bloom' },
  { id: 'waves', name: 'Waves', hint: 'Soft blue silk ripples' },
  { id: 'aurora', name: 'Aurora', hint: 'Teal and violet glow' },
  { id: 'abstract', name: 'Ribbon', hint: 'Folded glass ribbons' },
  { id: 'solid', name: 'Midnight', hint: 'Clean navy gradient' },
  { id: 'ember', name: 'Ember glow', hint: 'Warm orange and sunset light' },
  { id: 'material', name: 'Material colour', hint: 'Layered Google-inspired colour' },
  { id: 'northern', name: 'Northern lights', hint: 'Deep blue and aurora glow' },
  { id: 'sunrise', name: 'Sunrise', hint: 'Warm rose and golden light' }
];

export const ACCENTS = [
  { id: 'blue', name: 'Electric blue', hex: '#4cc2ff' },
  { id: 'sky', name: 'Sky', hex: '#7ad7ff' },
  { id: 'teal', name: 'Teal', hex: '#43e0c8' },
  { id: 'violet', name: 'Violet', hex: '#a98bff' },
  { id: 'pink', name: 'Pink', hex: '#ff8ac2' },
  { id: 'green', name: 'Mint', hex: '#68e08c' },
  { id: 'amber', name: 'Amber', hex: '#ffc45c' },
  { id: 'rose', name: 'Rose', hex: '#ff7b7b' }
];

export const DEFAULTS = {
  setupComplete: false,
  userName: 'Rohan',
  deviceName: 'ROHAN-PC',
  pin: '',
  avatarColor: '#ff9b54',
  region: 'GB',
  keyboard: 'United Kingdom',
  theme: 'dark',
  accent: '#ff9b54',
  wallpaper: 'ember',
  transparency: true,
  animations: true,
  taskbar: 'center',
  taskbarStyle: 'windows',
  taskbarPosition: 'bottom',
  taskbarSize: 'comfortable',
  clock24: true,
  showSeconds: false,
  showDesktopIcons: true,
  brightness: 100,
  volume: 70,
  nightLight: false,
  textScale: 100,
  reduceMotion: false,
  highContrast: false,
  cursorLarge: false,
  sounds: true,
  dnd: false,
  wifi: true,
  bluetooth: false,
  airplane: false,
  batterySaver: false,
  privacy: { location: false, diagnostics: true, ads: false, findMyDevice: true },
  defaultApps: { text: 'notepad', image: 'photos' },
  startupApps: [],
  updateChecked: null
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function merge(base, patch) {
  const out = { ...base };
  Object.entries(patch || {}).forEach(([key, value]) => {
    if (value && typeof value === 'object' && !Array.isArray(value) && base[key] && typeof base[key] === 'object') {
      out[key] = { ...base[key], ...value };
    } else {
      out[key] = value;
    }
  });
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULTS);
    return merge(clone(DEFAULTS), JSON.parse(raw));
  } catch {
    return clone(DEFAULTS);
  }
}

let state = load();
const listeners = new Set();

export function getSettings() {
  return state;
}

export function updateSettings(patch, options = {}) {
  state = merge(state, patch);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage may be full or blocked — the session keeps working */
  }
  applySettings();
  if (!options.silent) listeners.forEach(fn => fn(state));
  return state;
}

export function subscribeSettings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function hexToRgb(hex) {
  const clean = String(hex || '#4cc2ff').replace('#', '');
  const value = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(value, 16);
  return `${(num >> 16) & 255},${(num >> 8) & 255},${num & 255}`;
}

export function applySettings() {
  const root = document.documentElement;
  // Old or corrupted local settings can contain a wallpaper ID that has no
  // matching CSS artwork. Always fall back to a real built-in wallpaper.
  const wallpaperId = WALLPAPERS.some(item => item.id === state.wallpaper)
    ? state.wallpaper
    : DEFAULTS.wallpaper;
  if (state.wallpaper !== wallpaperId) {
    state.wallpaper = wallpaperId;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* keep this session usable */ }
  }
  root.dataset.wallpaper = wallpaperId;
  root.dataset.taskbar = state.taskbar;
  root.dataset.taskbarStyle = ['windows','classic','dock','floating'].includes(state.taskbarStyle) ? state.taskbarStyle : 'windows';
  root.dataset.taskbarPosition = state.taskbarPosition === 'top' ? 'top' : 'bottom';
  root.dataset.taskbarSize = ['compact','comfortable','large'].includes(state.taskbarSize) ? state.taskbarSize : 'comfortable';
  root.classList.toggle('theme-light', state.theme === 'light');
  root.classList.toggle('no-transparency', !state.transparency);
  root.classList.toggle('reduce-motion', state.reduceMotion || !state.animations);
  root.classList.toggle('high-contrast', state.highContrast);
  root.classList.toggle('cursor-large', state.cursorLarge);
  root.classList.toggle('night-light-on', !!state.nightLight);
  root.classList.remove('no-desktop-icons');
  root.style.setProperty('--accent', state.accent);
  root.style.setProperty('--accent-rgb', hexToRgb(state.accent));
  root.style.setProperty('--brightness', String(state.brightness / 100));
  root.style.setProperty('--ui-zoom', String(state.textScale / 100));
  root.style.setProperty('--avatar', state.avatarColor);
  const businessPolicy = (() => { try { return JSON.parse(localStorage.getItem('rohanos.business.policy') || 'null'); } catch { return null; } })();
  const policyWallpaper = (() => {
    const value = businessPolicy?.wallpaper_url;
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value, location.href);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  })();
  document.querySelectorAll('.wallpaper-art').forEach(layer => {
    // Keep the selected built-in CSS artwork as the fallback. A broken
    // company wallpaper URL must not leave the desktop with a blank background.
    layer.style.backgroundImage = '';
    layer.style.backgroundColor = '#102b49';
    if (!policyWallpaper) return;
    const image = new Image();
    image.onload = () => {
      layer.style.backgroundImage = `linear-gradient(120deg,#07162acc,#07162a55),url("${policyWallpaper.replace(/[\"\\\\]/g, '')}")`;
    };
    image.onerror = () => { layer.style.backgroundImage = ''; };
    image.src = policyWallpaper;
  });
  document.querySelectorAll('.launcher-brand').forEach(brand => {
    const mark = brand.querySelector('.rohan-mark');
    let logo = brand.querySelector('.company-brand-logo');
    if (businessPolicy?.logo_url) {
      if (!logo) { logo = document.createElement('img'); logo.className = 'company-brand-logo'; logo.alt = 'Company logo'; brand.insertBefore(logo, brand.firstChild); }
      logo.src = businessPolicy.logo_url;
      if (mark) mark.hidden = true;
    } else {
      if (logo) logo.remove();
      if (mark) mark.hidden = false;
    }
    const name = brand.querySelector('div b');
    if (name) name.textContent = businessPolicy?.brand_name || 'RohanOS';
  });
}

export function storageUsage() {
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      bytes += (key.length + (localStorage.getItem(key) || '').length) * 2;
    }
  } catch {
    bytes = 0;
  }
  return bytes;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function resetAll() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem('rohanos.fs.v1');
    localStorage.removeItem('rohanos.notes.v1');
    localStorage.removeItem('rohanos.notifications.v1');
    localStorage.removeItem('rohanos.recent.v1');
    localStorage.removeItem('rohanos.welcomed');
  } catch {
    /* ignore */
  }
  state = clone(DEFAULTS);
}

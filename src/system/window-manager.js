import { appById } from './apps.js';
import { appIcon } from './icons.js';
import { VFS } from './fs.js';
import { getSettings, subscribeSettings, updateSettings } from './store.js';
import { toast, notify } from './ui.js';

let zIndex = 100;
const windows = new Map();
const listeners = new Set();
let layer = null;
let snapEl = null;
let snapSide = null;

export function initWindowManager() {
  layer = document.querySelector('#windowLayer');
  snapEl = document.querySelector('#snapPreview');
  window.addEventListener('resize', () => {
    windows.forEach(win => {
      if (win.el.classList.contains('window-maximized')) return;
      const maxLeft = Math.max(0, layer.clientWidth - win.el.offsetWidth);
      win.el.style.left = Math.min(parseFloat(win.el.style.left) || 0, maxLeft) + 'px';
      win.el.style.top = Math.min(parseFloat(win.el.style.top) || 0, Math.max(0, layer.clientHeight - 80)) + 'px';
    });
  });
}

function emit() {
  const list = [...windows.values()].map(win => ({
    id: win.app.id,
    name: win.app.name,
    icon: win.app.icon || win.app.id,
    minimized: win.el.classList.contains('window-minimized'),
    active: win.el.classList.contains('active')
  }));
  listeners.forEach(fn => fn(list));
}

export function subscribeWindows(fn) {
  listeners.add(fn);
  fn([...windows.values()].map(win => ({
    id: win.app.id,
    name: win.app.name,
    icon: win.app.icon || win.app.id,
    minimized: win.el.classList.contains('window-minimized'),
    active: win.el.classList.contains('active')
  })));
  return () => listeners.delete(fn);
}

function setActive(win) {
  windows.forEach(other => other.el.classList.toggle('active', other === win));
}

function focusWindow(win) {
  win.el.style.zIndex = ++zIndex;
  setActive(win);
  emit();
}

function topWindow(exclude) {
  return [...windows.values()]
    .filter(win => win !== exclude && !win.el.classList.contains('window-minimized'))
    .sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex))[0];
}

function closeWindow(win) {
  win.cleanups.forEach(fn => {
    try { fn(); } catch { /* ignore */ }
  });
  win.el.remove();
  windows.delete(win.app.id);
  const next = topWindow(win);
  if (next) setActive(next);
  emit();
}

function minimizeWindow(win) {
  win.el.classList.add('window-minimized');
  const next = topWindow(win);
  if (next) setActive(next);
  emit();
}

function restoreWindow(win) {
  win.el.classList.remove('window-minimized');
  focusWindow(win);
}

function toggleMaximize(win, force) {
  const maximize = force === undefined ? !win.el.classList.contains('window-maximized') : force;
  if (maximize) {
    win._prevRect = { left: win.el.style.left, top: win.el.style.top, width: win.el.style.width, height: win.el.style.height };
    win.el.classList.add('window-maximized');
  } else {
    win.el.classList.remove('window-maximized');
    if (win._prevRect) {
      win.el.style.left = win._prevRect.left;
      win.el.style.top = win._prevRect.top;
      win.el.style.width = win._prevRect.width;
      win.el.style.height = win._prevRect.height;
    }
  }
  win.el.classList.toggle('is-maximized', maximize);
  win.el.dispatchEvent(new CustomEvent('window:resize'));
}

export function toggleWindow(id) {
  const win = windows.get(id);
  if (!win) return;
  if (win.el.classList.contains('window-minimized')) restoreWindow(win);
  else if (win.el.classList.contains('active')) minimizeWindow(win);
  else restoreWindow(win);
}

export function isOpen(id) {
  return windows.has(id);
}

export function focusWindowById(id) {
  const win = windows.get(id);
  if (win) restoreWindow(win);
}

export function listWindows() {
  return [...windows.values()].map(win => ({
    id: win.app.id,
    name: win.app.name,
    icon: win.app.icon || win.app.id,
    minimized: win.el.classList.contains('window-minimized'),
    active: win.el.classList.contains('active')
  }));
}

export function openFile(id) {
  const item = VFS.get(id);
  if (!item) {
    toast('That file could not be found');
    return;
  }
  VFS.touch(id);
  if (item.type === 'folder') {
    openApp('files', { folderId: id });
    return;
  }
  if (item.kind === 'package') {
    openApp('app-store', { packageFileId: id });
    return;
  }
  const s = getSettings();
  const appId = item.kind === 'image' ? s.defaultApps.image : s.defaultApps.text;
  openApp(appId, { fileId: id });
}

export function openApp(id, options = {}) {
  const app = appById(id);
  if (!app) {
    toast(`The app "${id}" is not installed`);
    return null;
  }
  const existing = windows.get(id);
  if (existing) {
    restoreWindow(existing);
    existing.api.options = options;
    if (app.onReopen) app.onReopen(existing.api, options);
    return existing.api;
  }

  const el = document.createElement('section');
  el.className = 'os-window';
  el.dataset.window = id;
  const width = Math.min(app.width || 900, Math.max(320, layer.clientWidth - 24));
  const height = Math.min(app.height || 600, Math.max(240, layer.clientHeight - 24));
  const count = windows.size;
  el.style.width = width + 'px';
  el.style.height = height + 'px';
  el.style.left = Math.max(8, Math.round((layer.clientWidth - width) / 2 + (count % 5) * 26 - 52)) + 'px';
  el.style.top = Math.max(8, Math.round((layer.clientHeight - height) / 2 + (count % 5) * 20 - 40)) + 'px';
  el.style.zIndex = ++zIndex;
  if (window.innerWidth < 720) {
    el.style.width = 'calc(100% - 8px)';
    el.style.height = 'calc(100% - 8px)';
    el.style.left = '4px';
    el.style.top = '4px';
  }

  el.innerHTML = `
    <header class="window-titlebar">
      <div class="window-title"><span class="title-icon">${appIcon(app.icon || app.id)}</span><span class="window-title-text">${app.name}</span></div>
      <div class="window-controls">
        <button class="win-btn" data-act="minimize" aria-label="Minimize"><svg viewBox="0 0 12 12"><path d="M2.2 6h7.6"/></svg></button>
        <button class="win-btn" data-act="maximize" aria-label="Maximize"><svg viewBox="0 0 12 12"><rect x="2.4" y="2.4" width="7.2" height="7.2" rx="1"/></svg></button>
        <button class="win-btn close" data-act="close" aria-label="Close"><svg viewBox="0 0 12 12"><path d="m2.6 2.6 6.8 6.8M9.4 2.6l-6.8 6.8"/></svg></button>
      </div>
    </header>
    <div class="window-body"></div>
    <div class="resize-handle e" data-resize="e"></div>
    <div class="resize-handle s" data-resize="s"></div>
    <div class="resize-handle se" data-resize="se"></div>`;

  const body = el.querySelector('.window-body');
  const titleText = el.querySelector('.window-title-text');
  const cleanups = [];

  const win = { app, el, api: null, cleanups, _prevRect: null };

  const api = {
    id: app.id,
    app,
    options,
    openApp,
    openFile,
    close: () => closeWindow(win),
    setTitle: text => {
      titleText.textContent = text;
    },
    toast,
    notify,
    settings: getSettings,
    updateSettings,
    onSettingsChange: fn => {
      const off = subscribeSettings(fn);
      cleanups.push(off);
    },
    onClose: fn => cleanups.push(fn)
  };
  win.api = api;

  el.querySelector('[data-act="minimize"]').onclick = () => minimizeWindow(win);
  el.querySelector('[data-act="maximize"]').onclick = () => toggleMaximize(win);
  el.querySelector('[data-act="close"]').onclick = () => closeWindow(win);
  el.addEventListener('pointerdown', () => focusWindow(win), true);
  el.addEventListener('window:resize', () => {
    if (app.onResize) app.onResize(api);
  });

  const bar = el.querySelector('.window-titlebar');
  let drag = null;

  bar.addEventListener('pointerdown', event => {
    if (event.target.closest('button') || event.button !== 0) return;
    focusWindow(win);
    if (el.classList.contains('window-maximized')) {
      const ratio = event.clientX / Math.max(1, layer.clientWidth);
      const prev = win._prevRect || { width: app.width || 900, height: app.height || 600 };
      toggleMaximize(win, false);
      const w = Math.min(parseInt(prev.width, 10) || app.width || 900, layer.clientWidth - 16);
      el.style.width = w + 'px';
      el.style.height = Math.min(parseInt(prev.height, 10) || app.height || 600, layer.clientHeight - 16) + 'px';
      el.style.left = Math.max(0, Math.min(layer.clientWidth - w, event.clientX - w * ratio)) + 'px';
      el.style.top = Math.max(0, event.clientY - 18) + 'px';
    }
    const rect = el.getBoundingClientRect();
    drag = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    bar.setPointerCapture(event.pointerId);
    el.classList.add('dragging');
  });

  bar.addEventListener('pointermove', event => {
    if (!drag) return;
    const x = Math.max(-el.offsetWidth + 140, Math.min(layer.clientWidth - 140, event.clientX - drag.dx));
    const y = Math.max(0, Math.min(layer.clientHeight - 46, event.clientY - drag.dy));
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    const edge = 16;
    let side = null;
    if (event.clientY <= edge) side = 'top';
    else if (event.clientX <= edge) side = 'left';
    else if (event.clientX >= window.innerWidth - edge) side = 'right';
    showSnap(side);
  });

  const endDrag = () => {
    if (!drag) return;
    drag = null;
    el.classList.remove('dragging');
    if (snapSide === 'left' || snapSide === 'right') {
      el.style.top = '0px';
      el.style.height = '100%';
      el.style.width = '50%';
      el.style.left = snapSide === 'left' ? '0px' : '50%';
      el.dataset.snapped = snapSide;
    } else if (snapSide === 'top') {
      el.dataset.snapped = 'top';
      toggleMaximize(win, true);
    }
    showSnap(null);
  };
  bar.addEventListener('pointerup', endDrag);
  bar.addEventListener('pointercancel', endDrag);
  bar.addEventListener('dblclick', event => {
    if (event.target.closest('button')) return;
    toggleMaximize(win);
  });

  el.querySelectorAll('[data-resize]').forEach(handle => {
    handle.addEventListener('pointerdown', event => {
      event.preventDefault();
      focusWindow(win);
      const dir = handle.dataset.resize;
      const start = { x: event.clientX, y: event.clientY, w: el.offsetWidth, h: el.offsetHeight };
      const move = e => {
        if (dir.includes('e')) el.style.width = Math.max(340, start.w + (e.clientX - start.x)) + 'px';
        if (dir.includes('s')) el.style.height = Math.max(240, start.h + (e.clientY - start.y)) + 'px';
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
      };
      handle.setPointerCapture(event.pointerId);
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
  });

  windows.set(id, win);
  layer.append(el);
  focusWindow(win);
  try {
    app.render(body, api);
  } catch (error) {
    console.error(`Could not start ${app.name}:`, error);
    body.innerHTML = `<div class="app-error"><b>${app.name} could not start</b><p>${error.message}</p></div>`;
  }
  emit();
  return api;
}

function showSnap(side) {
  snapSide = side;
  if (!snapEl) return;
  if (!side) {
    snapEl.hidden = true;
    return;
  }
  snapEl.hidden = false;
  snapEl.dataset.side = side;
  snapEl.style.left = side === 'right' ? '50%' : '0';
  snapEl.style.top = '0';
  snapEl.style.width = side === 'top' ? '100%' : '50%';
  snapEl.style.height = '100%';
}

import { glyph } from './icons.js';
import { VFS } from './fs.js';
import { getSettings, subscribeSettings } from './store.js';

const NOTIF_KEY = 'rohanos.notifications.v1';

function loadNotifications() {
  try {
    const list = JSON.parse(localStorage.getItem(NOTIF_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveNotifications(list) {
  try {
    localStorage.setItem(NOTIF_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    /* ignore */
  }
  document.dispatchEvent(new CustomEvent('rohanos:notifications'));
}

export function getNotifications() {
  return loadNotifications();
}

export function unreadCount() {
  return loadNotifications().filter(item => !item.read).length;
}

export function markAllRead() {
  const list = loadNotifications().map(item => ({ ...item, read: true }));
  saveNotifications(list);
}

export function clearNotifications() {
  saveNotifications([]);
}

function toastCard(title, body, icon) {
  const stack = document.querySelector('#toastStack');
  if (!stack) return;
  const card = document.createElement('div');
  card.className = 'toast-card';
  card.innerHTML = `<span class="toast-icon">${glyph(icon)}</span><div class="toast-copy">${title ? `<b>${title}</b>` : ''}${body ? `<span>${body}</span>` : ''}</div><button class="toast-close" aria-label="Dismiss">${glyph('close')}</button>`;
  stack.append(card);
  const remove = () => {
    card.classList.add('leaving');
    setTimeout(() => card.remove(), 220);
  };
  card.querySelector('.toast-close').onclick = remove;
  setTimeout(remove, 4200);
}

export function toast(message) {
  toastCard('', message, 'info');
}

export function notify(title, body, icon = 'info') {
  const list = loadNotifications();
  list.unshift({ id: 'n' + Date.now().toString(36), title, body, icon, time: Date.now(), read: false });
  saveNotifications(list);
  toastCard(title, body, icon);
}

export function initClock() {
  const tick = () => {
    const s = getSettings();
    const now = new Date();
    const time = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit', minute: '2-digit', hour12: !s.clock24,
      ...(s.showSeconds ? { second: '2-digit' } : {})
    }).format(now);
    const date = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(now);
    const longDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' }).format(now);
    const set = (id, value) => {
      const el = document.querySelector(id);
      if (el && el.textContent !== value) el.textContent = value;
    };
    set('#clockTime', time);
    set('#clockDate', date);
    set('#lockTime', time);
    set('#lockDate', longDate);
    set('#widgetDate', shortDate);
  };
  tick();
  clearInterval(window.__rohanClock);
  window.__rohanClock = setInterval(tick, 1000);
  subscribeSettings(() => tick());
}

let closeMenuHandler = null;

export function closeContextMenu() {
  const menu = document.querySelector('#contextMenu');
  if (menu) menu.hidden = true;
  if (closeMenuHandler) {
    document.removeEventListener('pointerdown', closeMenuHandler, true);
    window.removeEventListener('blur', closeContextMenu);
    window.removeEventListener('resize', closeContextMenu);
    closeMenuHandler = null;
  }
}

export function showContextMenu(x, y, items) {
  const menu = document.querySelector('#contextMenu');
  if (!menu) return;
  closeContextMenu();
  menu.innerHTML = items.map((item, index) => {
    if (item.separator) return '<div class="menu-separator"></div>';
    return `<button class="menu-item${item.danger ? ' danger' : ''}" data-menu-index="${index}"${item.disabled ? ' disabled' : ''}>${item.icon ? glyph(item.icon) : ''}<span>${item.label}</span>${item.hint ? `<small>${item.hint}</small>` : ''}</button>`;
  }).join('');
  menu.hidden = false;
  menu.style.left = '0px';
  menu.style.top = '0px';
  const rect = menu.getBoundingClientRect();
  menu.style.left = Math.min(x, window.innerWidth - rect.width - 8) + 'px';
  menu.style.top = Math.min(y, window.innerHeight - rect.height - 8) + 'px';
  menu.querySelectorAll('[data-menu-index]').forEach(button => {
    button.onclick = () => {
      const item = items[Number(button.dataset.menuIndex)];
      closeContextMenu();
      if (item && item.action) item.action();
    };
  });
  closeMenuHandler = event => {
    if (!menu.contains(event.target)) closeContextMenu();
  };
  setTimeout(() => document.addEventListener('pointerdown', closeMenuHandler, true), 0);
  window.addEventListener('blur', closeContextMenu);
  window.addEventListener('resize', closeContextMenu);
}

function modal({ title, body, actions = [], wide = false }) {
  const layer = document.querySelector('#modalLayer');
  if (!layer) return Promise.resolve(null);
  return new Promise(resolve => {
    layer.innerHTML = `<div class="modal-backdrop"></div><div class="modal-card${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><div class="modal-head"><strong>${title}</strong><button class="icon-btn modal-close" aria-label="Close">${glyph('close')}</button></div><div class="modal-body">${body}</div><div class="modal-actions">${actions.map(action => `<button class="btn${action.primary ? ' primary' : ''}${action.danger ? ' danger' : ''}" data-value="${action.value}">${action.label}</button>`).join('')}</div></div>`;
    layer.hidden = false;
    const card = layer.querySelector('.modal-card');
    const finish = value => {
      layer.hidden = true;
      layer.innerHTML = '';
      document.removeEventListener('keydown', onKey);
      resolve(value);
    };
    const onKey = event => {
      if (event.key === 'Escape') finish(null);
      if (event.key === 'Enter' && !event.target.matches('textarea')) {
        const primary = card.querySelector('.btn.primary');
        if (primary) finish(primary.dataset.value);
      }
    };
    document.addEventListener('keydown', onKey);
    layer.querySelector('.modal-close').onclick = () => finish(null);
    layer.querySelector('.modal-backdrop').onclick = () => finish(null);
    card.querySelectorAll('[data-value]').forEach(button => {
      button.onclick = () => finish(button.dataset.value);
    });
    const input = card.querySelector('input,select,textarea');
    if (input) setTimeout(() => input.focus(), 40);
  });
}

export function promptDialog({ title = 'Rename', label = 'Name', value = '', confirmText = 'OK' }) {
  const layer = document.querySelector('#modalLayer');
  if (!layer) return Promise.resolve(null);
  return new Promise(resolve => {
    layer.innerHTML = `<div class="modal-backdrop"></div><div class="modal-card" role="dialog" aria-modal="true"><div class="modal-head"><strong>${title}</strong><button class="icon-btn modal-close" aria-label="Close">${glyph('close')}</button></div><div class="modal-body"><label class="field"><span>${label}</span><input id="modalInput" value="${String(value).replace(/"/g, '&quot;')}" autocomplete="off"></label></div><div class="modal-actions"><button class="btn" data-cancel>Cancel</button><button class="btn primary" data-ok>${confirmText}</button></div></div>`;
    layer.hidden = false;
    const input = layer.querySelector('#modalInput');
    const finish = result => {
      layer.hidden = true;
      layer.innerHTML = '';
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onKey = event => {
      if (event.key === 'Escape') finish(null);
    };
    document.addEventListener('keydown', onKey);
    layer.querySelector('.modal-close').onclick = () => finish(null);
    layer.querySelector('.modal-backdrop').onclick = () => finish(null);
    layer.querySelector('[data-cancel]').onclick = () => finish(null);
    layer.querySelector('[data-ok]').onclick = () => finish(input.value);
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        finish(input.value);
      }
    });
    setTimeout(() => {
      input.focus();
      input.select();
    }, 40);
  });
}

export function confirmDialog({ title = 'Are you sure?', message = '', confirmText = 'Yes', danger = false }) {
  return modal({
    title,
    body: `<p class="modal-text">${message}</p>`,
    actions: [{ label: 'Cancel', value: null }, { label: confirmText, value: 'ok', primary: !danger, danger }]
  }).then(result => result === 'ok');
}

export function chooseFile({ title = 'Open', kind = 'text' }) {
  return new Promise(resolve => {
    const layer = document.querySelector('#modalLayer');
    if (!layer) return resolve(null);
    const items = [];
    const walk = parentId => {
      VFS.children(parentId).forEach(item => {
        if (item.type === 'folder') walk(item.id);
        else if (!kind || item.kind === kind) items.push(item);
      });
    };
    walk('root');
    const list = items.slice(0, 60).map(item => `<button class="picker-row" data-id="${item.id}">${item.kind === 'image' ? glyph('imagefile') : glyph('textfile')}<span><b>${item.name}</b><small>${VFS.pathString(item.parentId)}</small></span></button>`).join('');
    layer.innerHTML = `<div class="modal-backdrop"></div><div class="modal-card wide" role="dialog" aria-modal="true"><div class="modal-head"><strong>${title}</strong><button class="icon-btn modal-close" aria-label="Close">${glyph('close')}</button></div><div class="modal-body picker-body">${list || '<p class="modal-text">No matching files yet. Create one in File Explorer first.</p>'}</div></div>`;
    layer.hidden = false;
    const finish = item => {
      layer.hidden = true;
      layer.innerHTML = '';
      document.removeEventListener('keydown', onKey);
      resolve(item);
    };
    const onKey = event => {
      if (event.key === 'Escape') finish(null);
    };
    document.addEventListener('keydown', onKey);
    layer.querySelector('.modal-close').onclick = () => finish(null);
    layer.querySelector('.modal-backdrop').onclick = () => finish(null);
    layer.querySelectorAll('.picker-row').forEach(button => {
      button.onclick = () => finish(items.find(item => item.id === button.dataset.id) || null);
    });
  });
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

import { APP_REGISTRY } from './apps.js';
import { openApp, openFile, subscribeWindows, toggleWindow, listWindows, focusWindowById } from './window-manager.js';
import { appIcon, glyph, fileArt, setStaticIcons } from './icons.js';
import { VFS, subscribeFs } from './fs.js';
import { getSettings, updateSettings, subscribeSettings, formatBytes, storageUsage } from './store.js';
import {
  toast, notify, initClock, showContextMenu, getNotifications, markAllRead,
  clearNotifications, unreadCount, escapeHtml, promptDialog
} from './ui.js';
import { lockSession, signOutSession, restartSession, shutdownSession } from './setup.js';

const SETTINGS_PAGES = [
  ['system', 'System'],
  ['personalisation', 'Personalisation'],
  ['apps', 'Apps'],
  ['accounts', 'Accounts'],
  ['time', 'Time & language'],
  ['accessibility', 'Accessibility'],
  ['privacy', 'Privacy & security'],
  ['about', 'About']
];

let calendarDate = new Date();
let allAppsOpen = false;

function q(selector) {
  return document.querySelector(selector);
}

function closePanels(except) {
  const panels = [
    ['#startMenu', 'start'],
    ['#quickPanel', 'quick'],
    ['#notificationCenter', 'notifications'],
    ['#searchOverlay', 'search'],
    ['#widgetPanel', 'widgets'],
    ['#taskView', 'taskview'],
    ['#powerMenu', 'power']
  ];
  panels.forEach(([selector, name]) => {
    if (name === except) return;
    const panel = q(selector);
    if (panel) panel.hidden = true;
  });
  if (except !== 'start') allAppsOpen = false;
}

function togglePanel(selector, name) {
  const panel = q(selector);
  if (!panel) return;
  const willOpen = panel.hidden;
  closePanels(willOpen ? name : null);
  panel.hidden = !willOpen;
  return willOpen;
}

function initials(name) {
  return (name || 'R').charAt(0).toUpperCase();
}

function fileGlyph(item) {
  return fileArt(item);
}

function recommendedFiles() {
  const recent = VFS.recent().filter(item => item.type === 'file').slice(0, 6);
  if (recent.length) return recent;
  return ['welcome', 'getting-started', 'todo', 'img-bloom'].map(id => VFS.get(id)).filter(Boolean);
}

function renderStart() {
  const s = getSettings();
  const avatar = q('#startAvatar');
  const name = q('#startUserName');
  const device = q('#startUserDevice');
  if (avatar) {
    avatar.textContent = initials(s.userName);
    avatar.style.background = s.avatarColor;
  }
  if (name) name.textContent = s.userName;
  if (device) device.textContent = s.deviceName;

  const grid = q('#pinnedGrid');
  if (grid) {
    grid.innerHTML = APP_REGISTRY.map(app => `<button class="app-tile" data-app="${app.id}"><span class="app-tile-icon">${appIcon(app.id)}</span><span>${app.name}</span></button>`).join('');
    grid.querySelectorAll('[data-app]').forEach(button => {
      button.onclick = () => {
        closePanels();
        openApp(button.dataset.app);
      };
    });
  }

  const all = q('#allAppsList');
  if (all) {
    const sorted = [...APP_REGISTRY].sort((a, b) => a.name.localeCompare(b.name));
    all.innerHTML = `<div class="all-apps-head">All apps</div>` + sorted.map(app => `<button class="all-app-row" data-app="${app.id}">${appIcon(app.id)}<span>${app.name}</span>${glyph('chevronRight')}</button>`).join('');
    all.querySelectorAll('[data-app]').forEach(button => {
      button.onclick = () => {
        closePanels();
        openApp(button.dataset.app);
      };
    });
  }

  const recommended = q('#recommendedList');
  if (recommended) {
    const files = recommendedFiles();
    recommended.innerHTML = files.length ? files.slice(0, 6).map(item => `<button class="recommended-item" data-file="${item.id}">${fileGlyph(item)}<span><b>${escapeHtml(item.name)}</b><small>${VFS.pathString(item.parentId)}</small></span></button>`).join('') : '<p class="start-empty">Files you open will appear here.</p>';
    recommended.querySelectorAll('[data-file]').forEach(button => {
      button.onclick = () => {
        closePanels();
        openFile(button.dataset.file);
      };
    });
  }
}

function startResults(query) {
  const results = q('#startResults');
  const defaults = q('#startDefault');
  const pinned = q('#pinnedGrid');
  const all = q('#allAppsList');
  if (!results) return;
  const text = query.trim();
  if (!text) {
    results.hidden = true;
    if (defaults) defaults.hidden = false;
    if (pinned) pinned.hidden = allAppsOpen;
    if (all) all.hidden = !allAppsOpen;
    return;
  }
  if (defaults) defaults.hidden = true;
  if (pinned) pinned.hidden = true;
  if (all) all.hidden = true;
  results.hidden = false;
  const lower = text.toLowerCase();
  const apps = APP_REGISTRY.filter(app => app.name.toLowerCase().includes(lower));
  const files = VFS.search(text).slice(0, 6);
  const pages = SETTINGS_PAGES.filter(([, label]) => label.toLowerCase().includes(lower));
  let html = '';
  if (apps.length) {
    html += `<div class="result-group">Apps</div>` + apps.map(app => `<button class="result-row" data-result-app="${app.id}">${appIcon(app.id)}<span><b>${app.name}</b><small>App</small></span></button>`).join('');
  }
  if (files.length) {
    html += `<div class="result-group">Files</div>` + files.map(item => `<button class="result-row" data-result-file="${item.id}">${fileGlyph(item)}<span><b>${escapeHtml(item.name)}</b><small>${VFS.pathString(item.parentId)}</small></span></button>`).join('');
  }
  if (pages.length) {
    html += `<div class="result-group">Settings</div>` + pages.map(([id, label]) => `<button class="result-row" data-result-settings="${id}">${appIcon('settings')}<span><b>${label}</b><small>Settings page</small></span></button>`).join('');
  }
  results.innerHTML = html || `<p class="start-empty">No results for “${escapeHtml(text)}”</p>`;
  results.querySelectorAll('[data-result-app]').forEach(button => {
    button.onclick = () => { closePanels(); openApp(button.dataset.resultApp); };
  });
  results.querySelectorAll('[data-result-file]').forEach(button => {
    button.onclick = () => { closePanels(); openFile(button.dataset.resultFile); };
  });
  results.querySelectorAll('[data-result-settings]').forEach(button => {
    button.onclick = () => { closePanels(); openApp('settings', { section: button.dataset.resultSettings }); };
  });
}

const PINNED_TASKBAR = ['files', 'browser', 'notepad', 'settings'];

function renderTaskbarWindows(list) {
  const running = q('#runningApps');
  if (!running) return;
  const openIds = new Set(list.map(win => win.id));
  const pinned = PINNED_TASKBAR.map(id => {
    const app = APP_REGISTRY.find(entry => entry.id === id);
    const win = list.find(entry => entry.id === id);
    const classes = win
      ? ` running-btn${win.active ? ' active' : ''}${win.minimized ? ' minimized' : ''}`
      : ' pinned-btn';
    return `<button class="taskbar-btn${classes}" data-win="${id}" title="${app ? app.name : id}" aria-label="${app ? app.name : id}">${appIcon(id)}</button>`;
  }).join('');
  const extras = list.filter(win => !PINNED_TASKBAR.includes(win.id));
  running.innerHTML = pinned + extras.map(win => `<button class="taskbar-btn running-btn${win.active ? ' active' : ''}${win.minimized ? ' minimized' : ''}" data-win="${win.id}" title="${win.name}" aria-label="${win.name}">${appIcon(win.icon)}</button>`).join('');
  running.querySelectorAll('[data-win]').forEach(button => {
    button.onclick = () => {
      if (openIds.has(button.dataset.win)) toggleWindow(button.dataset.win);
      else openApp(button.dataset.win);
    };
  });
  if (!q('#taskView').hidden) renderTaskView();
}

function renderQuick() {
  const s = getSettings();
  const map = {
    wifi: [s.wifi, s.wifi ? 'Home network' : 'Off'],
    bluetooth: [s.bluetooth, s.bluetooth ? 'Connected' : 'Not connected'],
    airplane: [s.airplane, s.airplane ? 'On' : 'Off'],
    batterySaver: [s.batterySaver, s.batterySaver ? 'On · 86%' : '86%'],
    nightLight: [s.nightLight, s.nightLight ? 'On' : 'Off'],
    accessibility: [false, 'Settings']
  };
  document.querySelectorAll('[data-quick]').forEach(tile => {
    const entry = map[tile.dataset.quick];
    if (!entry) return;
    tile.classList.toggle('active', !!entry[0]);
    const small = tile.querySelector('small');
    if (small) small.textContent = entry[1];
  });
  const brightness = q('#brightnessSlider');
  if (brightness) brightness.value = s.brightness;
  const volume = q('#volumeSlider');
  if (volume) volume.value = s.volume;
  const themeLabel = q('#quickThemeLabel');
  if (themeLabel) themeLabel.textContent = s.theme === 'light' ? 'Light' : 'Dark';
  const storage = q('#widgetStorage');
  if (storage) storage.textContent = formatBytes(storageUsage());
}

function relativeTime(ts) {
  const minutes = Math.round((Date.now() - ts) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function renderNotifications() {
  const s = getSettings();
  const list = getNotifications();
  const dot = q('#notifDot');
  if (dot) dot.hidden = unreadCount() === 0;
  const target = q('#notifList');
  if (!target) return;
  target.innerHTML = list.length ? list.map(item => `<div class="notif-item${item.read ? '' : ' unread'}"><span class="notif-icon">${glyph(item.icon || 'bell')}</span><div><b>${escapeHtml(item.title)}</b><p>${escapeHtml(item.body)}</p><small>${relativeTime(item.time)}</small></div></div>`).join('') : `<div class="notif-empty">${glyph('bell')}<b>No new notifications</b><span>You're all caught up.</span></div>`;
  const dnd = q('#dndToggle');
  if (dnd) dnd.classList.toggle('active', !!s.dnd);
}

function renderCalendar() {
  const label = q('#calMonth');
  const grid = q('#calGrid');
  if (!label || !grid) return;
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  label.textContent = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(calendarDate);
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const heads = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  let html = heads.map(day => `<span class="cal-dow">${day}</span>`).join('');
  for (let i = 0; i < startOffset; i++) html += '<span></span>';
  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
    html += `<span class="cal-day${isToday ? ' today' : ''}">${day}</span>`;
  }
  grid.innerHTML = html;
}

function openNotifications() {
  const open = togglePanel('#notificationCenter', 'notifications');
  if (!open) return;
  renderCalendar();
  renderNotifications();
  markAllRead();
  setTimeout(renderNotifications, 120);
}

function renderTaskView() {
  const grid = q('#taskViewGrid');
  if (!grid) return;
  const list = listWindows();
  grid.innerHTML = list.length ? list.map(win => `<button class="task-card" data-task="${win.id}"><span class="task-card-icon">${appIcon(win.icon)}</span><span class="task-card-preview"><b>${win.name}</b><small>${win.minimized ? 'Minimized' : win.active ? 'Active window' : 'Running'}</small></span></button>`).join('') : `<div class="empty-state">${glyph('taskview')}<b>No open windows</b><span>Open an app from the taskbar or Start.</span></div>`;
  grid.querySelectorAll('[data-task]').forEach(button => {
    button.onclick = () => {
      closePanels();
      focusWindowById(button.dataset.task);
    };
  });
}

function openSearch() {
  const open = togglePanel('#searchOverlay', 'search');
  if (!open) return;
  const input = q('#globalSearch');
  if (input) {
    input.value = '';
    renderGlobalResults('');
    setTimeout(() => input.focus(), 40);
  }
}

function renderGlobalResults(query) {
  const target = q('#searchResults');
  if (!target) return;
  const text = query.trim();
  if (!text) {
    target.innerHTML = `<div class="result-group">Top apps</div>` + APP_REGISTRY.slice(0, 4).map(app => `<button class="result-row" data-global-app="${app.id}">${appIcon(app.id)}<span><b>${app.name}</b><small>App</small></span></button>`).join('');
  } else {
    const lower = text.toLowerCase();
    const apps = APP_REGISTRY.filter(app => app.name.toLowerCase().includes(lower));
    const files = VFS.search(text).slice(0, 8);
    const pages = SETTINGS_PAGES.filter(([, label]) => label.toLowerCase().includes(lower));
    let html = '';
    if (apps.length) html += `<div class="result-group">Apps</div>` + apps.map(app => `<button class="result-row" data-global-app="${app.id}">${appIcon(app.id)}<span><b>${app.name}</b><small>App</small></span></button>`).join('');
    if (files.length) html += `<div class="result-group">Files</div>` + files.map(item => `<button class="result-row" data-global-file="${item.id}">${fileGlyph(item)}<span><b>${escapeHtml(item.name)}</b><small>${VFS.pathString(item.parentId)}</small></span></button>`).join('');
    if (pages.length) html += `<div class="result-group">Settings</div>` + pages.map(([id, label]) => `<button class="result-row" data-global-settings="${id}">${appIcon('settings')}<span><b>${label}</b><small>Settings page</small></span></button>`).join('');
    target.innerHTML = html || `<p class="start-empty">No results for “${escapeHtml(text)}”</p>`;
  }
  target.querySelectorAll('[data-global-app]').forEach(button => {
    button.onclick = () => { closePanels(); openApp(button.dataset.globalApp); };
  });
  target.querySelectorAll('[data-global-file]').forEach(button => {
    button.onclick = () => { closePanels(); openFile(button.dataset.globalFile); };
  });
  target.querySelectorAll('[data-global-settings]').forEach(button => {
    button.onclick = () => { closePanels(); openApp('settings', { section: button.dataset.globalSettings }); };
  });
}

function renderDesktopIcons() {
  const container = q('#desktopIcons');
  if (!container) return;
  const fixed = [
    { id: 'root', name: 'This PC', art: appIcon('thispc') },
    { id: 'recycle', name: 'Recycle Bin', art: appIcon('recycle') },
    { id: 'app-store', name: 'App Store', art: appIcon('app-store'), app: true },
    { id: 'developer-studio', name: 'Developer Studio', art: appIcon('developer-studio'), app: true }
  ];
  // Render the built-in shortcuts even if a saved custom-app or filesystem
  // record is damaged. A bad local record must never leave the desktop blank.
  let installed = [];
  let items = [];
  try {
    installed = APP_REGISTRY.filter(app => app.id.startsWith('custom-')).map(app => ({ id: app.id, name: app.name, art: appIcon('developer'), app: true }));
  } catch (error) {
    console.warn('Could not load custom desktop apps:', error);
  }
  try {
    items = VFS.children('desktop').map(item => ({ id: item.id, name: item.name, art: fileGlyph(item), file: item }));
  } catch (error) {
    console.warn('Could not load desktop files; showing built-in shortcuts:', error);
  }
  container.hidden = false;
  container.style.display = 'flex';
  container.style.visibility = 'visible';
  container.style.opacity = '1';
  container.style.pointerEvents = 'auto';
  container.innerHTML = [...fixed, ...installed, ...items].map(entry => `<button class="desktop-icon" data-desktop-id="${entry.id}" data-app-icon="${entry.app ? '1' : '0'}" title="${escapeHtml(entry.name)}">${entry.art}<span class="desktop-icon-label">${escapeHtml(entry.name)}</span></button>`).join('');
  container.querySelectorAll('[data-desktop-id]').forEach(button => {
    const id = button.dataset.desktopId;
    const isApp = button.dataset.appIcon === '1';
    button.onclick = event => {
      event.stopPropagation();
      container.querySelectorAll('.desktop-icon').forEach(other => other.classList.toggle('selected', other === button));
    };
    button.ondblclick = () => {
      if (isApp) openApp(id);
      else if (id === 'root') openApp('files', { folderId: 'root' });
      else if (id === 'recycle') openApp('files', { folderId: 'recycle' });
      else openFile(id);
    };
    button.oncontextmenu = event => {
      event.preventDefault();
      event.stopPropagation();
      const item = VFS.get(id);
      const options = [{ label: 'Open', icon: 'open', action: () => (isApp ? openApp(id) : id === 'root' ? openApp('files', { folderId: 'root' }) : id === 'recycle' ? openApp('files', { folderId: 'recycle' }) : openFile(id)) }];
      if (item && !item.system) {
        options.push({ separator: true });
        options.push({ label: 'Rename', icon: 'rename', action: async () => { const name = await promptDialog({ title: 'Rename', label: 'Name', value: item.name }); if (name !== null) VFS.rename(id, name); } });
        options.push({ label: 'Delete', icon: 'trash', danger: true, action: () => { VFS.trash(id); toast(`Moved ${item.name} to the Recycle Bin`); } });
      }
      showContextMenu(event.clientX, event.clientY, options);
    };
  });
}
function desktopMenu(event) {
  if (event.target.closest('.desktop-icon, .os-window, .taskbar, .start-menu, .quick-panel, .notification-center, .search-overlay, .widget-panel, .task-view, .context-menu, .modal-layer')) return;
  event.preventDefault();
  const s = getSettings();
  showContextMenu(event.clientX, event.clientY, [
    { label: s.showDesktopIcons ? 'Hide desktop icons' : 'Show desktop icons', icon: 'grid', action: () => updateSettings({ showDesktopIcons: !s.showDesktopIcons }) },
    { label: 'Refresh', icon: 'refresh', action: renderDesktopIcons },
    { separator: true },
    { label: 'New folder', icon: 'folderPlus', action: () => { VFS.create('desktop', { name: 'New folder', type: 'folder' }); toast('Folder created on the desktop'); } },
    { label: 'New text document', icon: 'textfile', action: () => { const item = VFS.create('desktop', { name: 'New text document.txt', type: 'file', kind: 'text', content: '' }); openFile(item.id); } },
    { separator: true },
    { label: 'Display settings', icon: 'display', action: () => openApp('settings', { section: 'system' }) },
    { label: 'Personalise', icon: 'palette', action: () => openApp('settings', { section: 'personalisation' }) }
  ]);
}

function bindPowerMenu() {
  const menu = q('#powerMenu');
  if (!menu) return;
  menu.querySelectorAll('[data-power]').forEach(button => {
    button.onclick = () => {
      menu.hidden = true;
      const action = button.dataset.power;
      if (action === 'lock') lockSession();
      if (action === 'signout') signOutSession();
      if (action === 'restart') restartSession();
      if (action === 'shutdown') shutdownSession();
    };
  });
}

function openPowerMenu() {
  const menu = q('#powerMenu');
  const anchor = q('#powerButton');
  if (!menu || !anchor) return;
  const willOpen = menu.hidden;
  closePanels();
  if (!willOpen) {
    menu.hidden = true;
    return;
  }
  menu.hidden = false;
  const rect = anchor.getBoundingClientRect();
  menu.style.left = Math.max(12, Math.min(window.innerWidth - 230, rect.left)) + 'px';
  menu.style.top = Math.max(12, rect.top - menu.offsetHeight - 10) + 'px';
}

function bindQuick() {
  document.querySelectorAll('[data-quick]').forEach(tile => {
    tile.onclick = () => {
      const key = tile.dataset.quick;
      if (key === 'accessibility') {
        closePanels();
        openApp('settings', { section: 'accessibility' });
        return;
      }
      const s = getSettings();
      if (key === 'airplane') {
        const next = !s.airplane;
        updateSettings({ airplane: next, wifi: next ? false : s.wifi, bluetooth: next ? false : s.bluetooth });
        toast(next ? 'Airplane mode on' : 'Airplane mode off');
      } else {
        updateSettings({ [key]: !s[key] });
        toast(`${tile.querySelector('b').textContent}: ${!s[key] ? 'on' : 'off'}`);
      }
      renderQuick();
    };
  });
  const brightness = q('#brightnessSlider');
  if (brightness) {
    brightness.oninput = () => updateSettings({ brightness: Number(brightness.value) });
  }
  const volume = q('#volumeSlider');
  if (volume) {
    volume.oninput = () => updateSettings({ volume: Number(volume.value) });
  }
  const theme = q('#quickTheme');
  if (theme) {
    theme.onclick = () => {
      const s = getSettings();
      updateSettings({ theme: s.theme === 'light' ? 'dark' : 'light' });
      renderQuick();
      toast(s.theme === 'light' ? 'Midnight glass enabled' : 'Cloud light enabled');
    };
  }
  const settingsBtn = q('#quickSettingsBtn');
  if (settingsBtn) {
    settingsBtn.onclick = () => {
      closePanels();
      openApp('settings');
    };
  }
}

export function initShell() {
  setStaticIcons(document);
  initClock();
  bindPowerMenu();
  bindQuick();
  renderStart();
  renderQuick();
  renderNotifications();
  renderCalendar();
  renderDesktopIcons();

  q('#startButton').onclick = event => {
    event.stopPropagation();
    const open = togglePanel('#startMenu', 'start');
    if (open) {
      renderStart();
      const input = q('#startSearch');
      if (input) {
        input.value = '';
        startResults('');
        setTimeout(() => input.focus(), 40);
      }
    }
  };
  q('#searchButton').onclick = event => {
    event.stopPropagation();
    openSearch();
  };
  q('#trayButton').onclick = event => {
    event.stopPropagation();
    const open = togglePanel('#quickPanel', 'quick');
    if (open) renderQuick();
  };
  q('#clockButton').onclick = event => {
    event.stopPropagation();
    openNotifications();
  };
  q('#notifButton').onclick = event => {
    event.stopPropagation();
    openNotifications();
  };
  q('#taskViewButton').onclick = event => {
    event.stopPropagation();
    const open = togglePanel('#taskView', 'taskview');
    if (open) renderTaskView();
  };
  q('#taskViewClose').onclick = () => closePanels();
  q('#widgetsButton').onclick = event => {
    event.stopPropagation();
    const open = togglePanel('#widgetPanel', 'widgets');
    if (open) renderQuick();
  };
  q('#widgetsClose').onclick = () => closePanels();
  q('#powerButton').onclick = event => {
    event.stopPropagation();
    openPowerMenu();
  };

  const startSearch = q('#startSearch');
  if (startSearch) {
    startSearch.oninput = () => startResults(startSearch.value);
    startSearch.onkeydown = event => {
      if (event.key === 'Enter') {
        const first = q('#startResults [data-result-app], #startResults [data-result-file], #startResults [data-result-settings]');
        if (first) first.click();
      }
    };
  }
  q('#allAppsBtn').onclick = () => {
    allAppsOpen = !allAppsOpen;
    q('#pinnedGrid').hidden = allAppsOpen;
    q('#allAppsList').hidden = !allAppsOpen;
    q('#startDefault').hidden = allAppsOpen;
    q('#allAppsBtn').innerHTML = allAppsOpen ? 'Back' : 'All apps ' + glyph('chevronRight');
  };
  q('#moreFilesBtn').onclick = () => {
    closePanels();
    openApp('files');
  };

  const globalSearch = q('#globalSearch');
  if (globalSearch) {
    globalSearch.oninput = () => renderGlobalResults(globalSearch.value);
    globalSearch.onkeydown = event => {
      if (event.key === 'Enter') {
        const first = q('#searchResults [data-global-app], #searchResults [data-global-file], #searchResults [data-global-settings]');
        if (first) first.click();
      }
    };
  }
  q('#searchClose').onclick = () => closePanels();

  q('#calPrev').onclick = () => {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1);
    renderCalendar();
  };
  q('#calNext').onclick = () => {
    calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1);
    renderCalendar();
  };
  q('#dndToggle').onclick = () => {
    const s = getSettings();
    updateSettings({ dnd: !s.dnd });
    renderNotifications();
    toast(s.dnd ? 'Do not disturb off' : 'Do not disturb on');
  };
  q('#clearNotifs').onclick = () => {
    clearNotifications();
    renderNotifications();
  };

  document.addEventListener('pointerdown', event => {
    const inside = event.target.closest('#startMenu, #startButton, #quickPanel, #trayButton, #notificationCenter, #clockButton, #notifButton, #widgetPanel, #widgetsButton, #powerMenu, #powerButton, #searchOverlay, #searchButton, #taskView, #taskViewButton, #contextMenu');
    if (!inside) closePanels();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePanels();
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  });
  document.addEventListener('rohanos:notifications', () => renderNotifications());
  document.addEventListener('click', event => {
    const desktop = q('#desktop');
    if (!desktop) return;
    if (event.target === desktop || event.target.classList.contains('wallpaper-layer') || event.target.classList.contains('wallpaper-art')) {
      document.querySelectorAll('.desktop-icon.selected').forEach(icon => icon.classList.remove('selected'));
    }
  });
  q('#desktop').addEventListener('contextmenu', desktopMenu);
  q('#desktop').addEventListener('pointerdown', event => {
    if (event.target === q('#desktop') || event.target.classList.contains('wallpaper-layer')) {
      document.querySelectorAll('.desktop-icon.selected').forEach(icon => icon.classList.remove('selected'));
    }
  });

  document.addEventListener('rohanos:apps', () => { renderDesktopIcons(); renderStart(); });
  subscribeWindows(list => renderTaskbarWindows(list));
  subscribeFs(() => {
    renderDesktopIcons();
    if (!q('#startMenu').hidden) renderStart();
  });
  subscribeSettings(() => {
    renderStart();
    renderQuick();
    renderNotifications();
  });
}

export function startDesktop() {
  let s = getSettings();
  // Recover desktops whose saved preference accidentally hid every desktop icon.
  // Keep the normal preference toggle available after the desktop has loaded.
  if (s.showDesktopIcons === false) {
    updateSettings({ showDesktopIcons: true });
    s = getSettings();
  }
  renderDesktopIcons();
  renderStart();
  renderQuick();
  renderNotifications();
  let welcomed = false;
  try {
    welcomed = localStorage.getItem('rohanos.welcomed') === '1';
  } catch {
    welcomed = false;
  }
  if (!welcomed) {
    setTimeout(() => {
      notify('Welcome to RohanOS', `Signed in as ${s.userName}. Right-click the desktop or open Settings to personalise it.`, 'check');
      try { localStorage.setItem('rohanos.welcomed', '1'); } catch { /* ignore */ }
    }, 900);
  }
  (s.startupApps || []).forEach((appId, index) => {
    setTimeout(() => openApp(appId), 900 + index * 350);
  });
  window.__rohanDesktopReady = true;
}

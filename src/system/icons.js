const GLYPHS = {
  folder: '<path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4.1l2 2h7.5A2.2 2.2 0 0 1 21 9.2v8.3a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.5z"/><path d="M3 10.2h18"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.7 9.4h16.6M3.7 14.6h16.6"/><path d="M12 3.5c2.2 2.4 3.3 5.3 3.3 8.5S14.2 18.1 12 20.5C9.8 18.1 8.7 15.2 8.7 12S9.8 5.9 12 3.5z"/>',
  notes: '<path d="M6 3.8h8.5L19 8.3v12H6z"/><path d="M14.3 3.8v4.6H19M9 12h7M9 15.5h7M9 8.7h3"/>',
  calculator: '<rect x="4.5" y="2.8" width="15" height="18.4" rx="2.4"/><path d="M7.8 6.6h8.4M8.3 11h.01M12 11h.01M15.7 11h.01M8.3 14.5h.01M12 14.5h.01M15.7 14.5h.01M8.3 18h.01M12 18h.01M15.7 18h.01"/>',
  gear: '<circle cx="12" cy="12" r="3.1"/><path d="m19 13.4 1.2.9-1.6 2.8-1.4-.5a7.7 7.7 0 0 1-1.5.9l-.3 1.5h-3.2l-.3-1.5a7.7 7.7 0 0 1-1.5-.9l-1.4.5-1.6-2.8 1.2-.9a7.2 7.2 0 0 1 0-3l-1.2-.9L8.9 6.7l1.4.5a7.7 7.7 0 0 1 1.5-.9l.3-1.5h3.2l.3 1.5a7.7 7.7 0 0 1 1.5.9l1.4-.5 1.6 2.8-1.2.9a7.2 7.2 0 0 1 0 3z"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2.4"/><path d="m7 9 3.5 3L7 15M12.5 15.5H17"/>',
  paint: '<path d="M12 3.5c-4.7 0-8.5 3.5-8.5 7.8 0 3 2.4 5.2 5.2 5.2h1.6c1 0 1.7.8 1.7 1.8 0 .5-.2.9-.5 1.3-.4.5-.6 1-.6 1.6 0 .7.6 1.3 1.4 1.3 4.9 0 8.2-4.2 8.2-9.2 0-5.2-3.9-9.8-8.5-9.8z"/><circle cx="8" cy="10" r=".9"/><circle cx="12" cy="8" r=".9"/><circle cx="16" cy="10.5" r=".9"/><circle cx="8.5" cy="14" r=".9"/>',
  photos: '<rect x="3" y="4.5" width="18" height="15" rx="2.4"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4.5 17 5-5 3.5 3.5 3-3 4.5 4.5"/>',
  notepad: '<path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4.5H19M9 11h7M9 14.5h7M9 18h4"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M9 20h6M12 16.5V20"/>',
  recycle: '<path d="M5 7.5h14M9 7.5V5.2h6v2.3M7 7.5l.9 12.2h8.2L17 7.5M10 11v5M14 11v5"/>',
  textfile: '<path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4.5H19M9 11h7M9 14.5h7M9 18h4"/>',
  imagefile: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.4"/><path d="m5 17.5 4.5-4.5 3 3 2.5-2.5 4 4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.2 4.2"/>',
  taskview: '<rect x="3" y="4" width="8" height="6" rx="1"/><rect x="13" y="4" width="8" height="6" rx="1"/><rect x="3" y="12" width="8" height="8" rx="1"/><rect x="13" y="12" width="8" height="8" rx="1"/>',
  wifi: '<path d="M3.5 9.5a12 12 0 0 1 17 0M6.8 12.8a7.4 7.4 0 0 1 10.4 0M10 16a3 3 0 0 1 4 0"/><circle cx="12" cy="19" r="1"/>',
  volume: '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  battery: '<rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M21.5 10.5v3"/><rect x="4.5" y="9" width="11" height="6" rx="1" fill="currentColor" stroke="none"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/>',
  power: '<path d="M12 3.5v7"/><path d="M7.2 6.2a7.5 7.5 0 1 0 9.6 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.5 8.5 0 1 0 20 14.2z"/>',
  bluetooth: '<path d="m7 7.5 10 9-5 4V3.5l5 4-10 9"/>',
  airplane: '<path d="M10.5 3.5c.3-.9 1.6-.9 1.9 0l1.2 6 6.2 3.6c.5.3.8.8.8 1.4v1.2l-7-2v4.4l2.4 1.8v1.6l-4.5-1.3-4.5 1.3v-1.6l2.4-1.8v-4.4l-7 2v-1.2c0-.6.3-1.1.8-1.4l6.2-3.6z"/>',
  accessibility: '<circle cx="12" cy="4.6" r="1.9"/><path d="M5 8.5c4.6 1.4 9.4 1.4 14 0M12 8.5v5M12 13.5l-3 7M12 13.5l3 7"/>',
  weather: '<path d="M7.5 18.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.4 1.2 3.4 3.4 0 0 1-.5 6.8z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chevronRight: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  chevronDown: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>',
  restore: '<path d="M4 11a8 8 0 1 1 2.3 5.7M4 4.5V11h6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  list: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  home: '<path d="m3.5 11 8.5-7 8.5 7M6 9.5V20h12V9.5"/>',
  star: '<path d="m12 3.8 2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
  music: '<path d="M9 18V6.5l10-2v11.2"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15.7" r="2.5"/>',
  play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 5h4v14H7zM15 5h4v14h-4z" fill="currentColor" stroke="none"/>',
  shuffle: '<path d="m16 3 5 4-5 4M3 7h2.5c4.5 0 5.5 10 10 10H21M16 13l5 4-5 4M3 17h2.5c1.4 0 2.4-1.1 3.3-2.6M14.2 9.6c.5-.9 1.1-1.6 2.3-1.6H21"/>',
  video: '<rect x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="m10 9.5 5 2.5-5 2.5z"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6"/>',
  palette: '<path d="M12 3.5c-4.7 0-8.5 3.5-8.5 7.8 0 3 2.4 5.2 5.2 5.2h1.6c1 0 1.7.8 1.7 1.8 0 .5-.2.9-.5 1.3-.4.5-.6 1-.6 1.6 0 .7.6 1.3 1.4 1.3 4.9 0 8.2-4.2 8.2-9.2 0-5.2-3.9-9.8-8.5-9.8z"/><circle cx="8" cy="10" r=".9"/><circle cx="12" cy="8" r=".9"/><circle cx="16" cy="10.5" r=".9"/>',
  apps: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4"/>',
  shield: '<path d="M12 3.5 19 6v5.5c0 4.2-2.8 7.6-7 9-4.2-1.4-7-4.8-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  update: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8h.01"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  restart: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>',
  keyboard: '<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M6 13.5h.01M9 13.5h.01M12 13.5h.01M15 13.5h.01M18 13.5h.01M8 17h8"/>',
  save: '<path d="M5 4.5h11l3 3v12H5z"/><path d="M8 4.5v5h7v-5M8 19.5v-6h8v6"/>',
  eraser: '<path d="m4.5 15.5 8-8 5 5-6.5 6.5H7zM10 19.5h9"/>',
  brush: '<path d="M15.5 4.5 19 8l-8 8-4.5 1 1-4.5z"/><path d="M6 20c2 0 3-1 3-2.5"/>',
  open: '<path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4.1l2 2h7.5A2.2 2.2 0 0 1 21 9.2v8.3a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.5z"/><path d="M3 10.2h18M9 14.5h6"/>',
  trash: '<path d="M5 7.5h14M9 7.5V5.2h6v2.3M7 7.5l.9 12.2h8.2L17 7.5M10 11v5M14 11v5"/>',
  rename: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>',
  folderPlus: '<path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4.1l2 2h7.5A2.2 2.2 0 0 1 21 9.2v8.3a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.5z"/><path d="M3 10.2h18M12 12.5v5M9.5 15h5"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.6"/><path d="M15.5 8.5v-2a1.6 1.6 0 0 0-1.6-1.6H6.1A1.6 1.6 0 0 0 4.5 6.5v7.8a1.6 1.6 0 0 0 1.6 1.6h2.4"/>',
  display: '<rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M9 20h6M12 16.5V20"/>',
  volumeMute: '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="m16 10 4 4M20 10l-4 4"/>',
  wifiOff: '<path d="M3.5 9.5a12 12 0 0 1 5-2.6M13.5 6.7a12 12 0 0 1 7 2.8M6.8 12.8a7.4 7.4 0 0 1 3.4-1.7M14.5 11.5a7.4 7.4 0 0 1 2.7 1.3M10 16a3 3 0 0 1 4 0"/><circle cx="12" cy="19" r="1"/><path d="m4 4 16 16"/>',
  file: '<path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4.5H19"/>',
  edit: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/>',
  pin: '<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3zM12 14v6"/>',
  heart: '<path d="M12 20s-7-4.3-7-9.2A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.8C19 15.7 12 20 12 20z"/>',
  cloud: '<path d="M7.5 18.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.4 1.2 3.4 3.4 0 0 1-.5 6.8z"/>'
};

export function glyph(name, cls = '') {
  return `<svg class="glyph${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${GLYPHS[name] || GLYPHS.file}</svg>`;
}

const APP_GLYPHS = {
  files: 'folder', browser: 'globe', notes: 'notes', calculator: 'calculator', 'media-player': 'music',
  settings: 'gear', terminal: 'terminal', paint: 'paint', photos: 'photos',
  notepad: 'notepad', thispc: 'monitor', recycle: 'recycle', 'app-store': 'store', 'developer-studio': 'developer', 'admin-studio': 'shield', developer: 'developer'
};

export function appIcon(appId, extra = '') {
  if (String(appId).startsWith('custom-')) {
    try {
      const projectId = String(appId).slice(7);
      const projects = JSON.parse(localStorage.getItem('rohanos.dev.projects.v1') || '[]');
      const project = projects.find(item => item.id === projectId);
      const iconUrl = project?.metadata?.iconUrl || '';
      if (/^(https:\/\/|data:image\/)/i.test(iconUrl)) {
        const safeUrl = iconUrl.replace(/[&"<>]/g, ch => ({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;'}[ch]));
        return `<span class="app-icon tile-${appId}${extra ? ' ' + extra : ''}"><img src="${safeUrl}" alt=""></span>`;
      }
    } catch { /* use the standard app glyph */ }
  }
  return `<span class="app-icon tile-${appId}${extra ? ' ' + extra : ''}">${glyph(APP_GLYPHS[appId] || 'file')}</span>`;
}

export function folderArt() {
  return `<span class="file-art"><svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 9a4 4 0 0 1 4-4h11l4 4h19a4 4 0 0 1 4 4v4H3z" fill="#e8a93b"/><path d="M3 13h42v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#ffc857"/><path d="M3 13h42v4H3z" fill="#ffd982"/><path d="M8 21h20" stroke="#e2a63a" stroke-width="1.4" stroke-linecap="round" opacity=".6"/></svg></span>`;
}

export function fileArt(item) {
  if (item.type === 'folder') return folderArt();
  if (item.kind === 'image') {
    return `<span class="file-art"><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M6 2h19l9 9v35H6z" fill="#eaf5ff"/><path d="M25 2l9 9h-9z" fill="#b9d9f2"/><rect x="10" y="17" width="20" height="14" rx="2" fill="#6fc0ff"/><circle cx="15" cy="22" r="1.8" fill="#fff"/><path d="m11 30 5-5 3.5 3.5 3-3 4.5 4.5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M11 38h18" stroke="#9dc4e0" stroke-width="2" stroke-linecap="round"/></svg></span>`;
  }
  if (item.kind === 'audio') {
    return `<span class="file-art"><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M6 2h19l9 9v35H6z" fill="#eaf5ff"/><path d="M25 2l9 9h-9z" fill="#b9d9f2"/><path d="M20 20v14" stroke="#3d8fd4" stroke-width="2"/><circle cx="17" cy="34" r="3.4" fill="#3d8fd4"/><path d="M20 20l7-2v5l-7 2z" fill="#3d8fd4"/></svg></span>`;
  }
  return `<span class="file-art"><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M6 2h19l9 9v35H6z" fill="#eaf5ff"/><path d="M25 2l9 9h-9z" fill="#b9d9f2"/><path d="M12 18h16M12 24h16M12 30h16M12 36h10" stroke="#5aa4dc" stroke-width="2" stroke-linecap="round"/></svg></span>`;
}

export function setStaticIcons(scope = document) {
  scope.querySelectorAll('[data-icon]').forEach(el => {
    if (el.dataset.iconReady) return;
    el.insertAdjacentHTML('afterbegin', glyph(el.dataset.icon));
    el.dataset.iconReady = '1';
  });
}

const KEY = 'rohanos.fs.v1';
const RECENT_KEY = 'rohanos.recent.v1';

const now = Date.now();
const minutes = n => now - n * 60000;

function svgImage(title, top, bottom, accent) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
      </linearGradient>
      <radialGradient id="glow" cx="70%" cy="30%" r="65%">
        <stop offset="0" stop-color="${accent}" stop-opacity=".85"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="800" fill="url(#g)"/>
    <circle cx="840" cy="260" r="420" fill="url(#glow)"/>
    <circle cx="820" cy="270" r="150" fill="none" stroke="#dff4ff" stroke-opacity=".5" stroke-width="2"/>
    <circle cx="820" cy="270" r="230" fill="none" stroke="#dff4ff" stroke-opacity=".25" stroke-width="2"/>
    <circle cx="820" cy="270" r="320" fill="none" stroke="#dff4ff" stroke-opacity=".12" stroke-width="2"/>
    <path d="M0 640 Q 300 520 600 640 T 1200 600 V800 H0Z" fill="#02121f" fill-opacity=".35"/>
    <path d="M0 700 Q 320 590 640 700 T 1200 670 V800 H0Z" fill="#02121f" fill-opacity=".45"/>
    <text x="90" y="700" fill="#eaf8ff" font-family="Segoe UI, Arial, sans-serif" font-size="54" font-weight="600" opacity=".92">${title}</text>
    <text x="92" y="744" fill="#bfe6ff" font-family="Segoe UI, Arial, sans-serif" font-size="22" opacity=".8">RohanOS · Picture library</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function seed() {
  const items = {
    root: { id: 'root', name: 'This PC', type: 'folder', parentId: null, system: true, createdAt: minutes(4000) },
    desktop: { id: 'desktop', name: 'Desktop', type: 'folder', parentId: 'root', system: true, createdAt: minutes(4000) },
    documents: { id: 'documents', name: 'Documents', type: 'folder', parentId: 'root', system: true, createdAt: minutes(4000) },
    downloads: { id: 'downloads', name: 'Downloads', type: 'folder', parentId: 'root', system: true, createdAt: minutes(4000) },
    pictures: { id: 'pictures', name: 'Pictures', type: 'folder', parentId: 'root', system: true, createdAt: minutes(4000) },
    music: { id: 'music', name: 'Music', type: 'folder', parentId: 'root', system: true, createdAt: minutes(4000) },
    videos: { id: 'videos', name: 'Videos', type: 'folder', parentId: 'root', system: true, createdAt: minutes(4000) },
    recycle: { id: 'recycle', name: 'Recycle Bin', type: 'folder', parentId: 'root', system: true, createdAt: minutes(4000) },
    projects: { id: 'projects', name: 'Projects', type: 'folder', parentId: 'desktop', createdAt: minutes(900) },
    work: { id: 'work', name: 'Work', type: 'folder', parentId: 'documents', createdAt: minutes(1500) },
    welcome: {
      id: 'welcome', name: 'Welcome to RohanOS.txt', type: 'file', kind: 'text', parentId: 'desktop', createdAt: minutes(60), updatedAt: minutes(30),
      content: `Welcome to RohanOS\n==================\n\nThis is your new Windows-style desktop, built with blue glass.\n\nThings to try:\n- Double-click a file on the desktop to open it in Notepad.\n- Open File Explorer and create a folder with the New button.\n- Right-click the desktop for display and personalisation options.\n- Open Settings to change the wallpaper, accent colour, taskbar alignment and more.\n- Try Terminal and type "help" for real commands.\n- Open Paint, draw something and save it to Pictures, then open it in Photos.\n\nYour files live in this browser, so everything you create is still here next time.\n\n— The RohanOS team`
    },
    ideas: {
      id: 'ideas', name: 'RohanOS ideas.txt', type: 'file', kind: 'text', parentId: 'projects', createdAt: minutes(400), updatedAt: minutes(90),
      content: `Project ideas\n\n1. A desktop that feels like Windows 11 but blue.\n2. File Explorer with real folders and files.\n3. A setup experience with region, account and PIN.\n4. Settings for wallpaper, accent, taskbar, clock and accessibility.\n5. A terminal that can list, create and read files.\n\nPick one and start small.`
    },
    gettingStarted: {
      id: 'getting-started', name: 'Getting started.txt', type: 'file', kind: 'text', parentId: 'documents', createdAt: minutes(2200), updatedAt: minutes(800),
      content: `Getting started\n\nUse File Explorer to browse Desktop, Documents, Downloads, Pictures, Music and Videos.\n\nFiles:\n- Double-click a folder to open it.\n- Double-click a text file to edit it in Notepad.\n- Right-click a file for Rename and Delete.\n- Deleted files go to the Recycle Bin and can be restored.\n\nEverything is stored in your browser's local storage.`
    },
    todo: {
      id: 'todo', name: 'To-do.md', type: 'file', kind: 'text', parentId: 'documents', createdAt: minutes(300), updatedAt: minutes(20),
      content: `# Today\n\n- [x] Finish the blue glass wallpaper\n- [x] Add a setup wizard\n- [ ] Change the accent colour in Settings\n- [ ] Draw something in Paint\n- [ ] Save a note to Documents\n- [ ] Try the Terminal "neofetch" command`
    },
    recipes: {
      id: 'recipes', name: 'Recipes.txt', type: 'file', kind: 'text', parentId: 'documents', createdAt: minutes(5000), updatedAt: minutes(3000),
      content: `Weeknight recipes\n\nBlueberry pancakes\n- 200g flour, 2 eggs, 300ml milk, a handful of blueberries.\n- Whisk, rest for 10 minutes, cook in a hot buttered pan.\n\nTomato pasta\n- Garlic, olive oil, tomatoes, basil, spaghetti.\n- Simmer for 20 minutes, finish with parmesan.`
    },
    meeting: {
      id: 'meeting', name: 'Meeting notes.txt', type: 'file', kind: 'text', parentId: 'work', createdAt: minutes(180), updatedAt: minutes(120),
      content: `Design review — 16 December\n\nAttendees: Rohan, Alex, Priya\n\nDecisions\n- Keep the blue glass look, add a light theme.\n- Taskbar alignment should be a setting.\n- Ship the setup wizard before the new wallpaper pack.\n\nActions\n- Rohan: finish Settings pages.\n- Alex: test file open/save.\n- Priya: write release notes.`
    },
    budget: {
      id: 'budget', name: 'Budget.csv', type: 'file', kind: 'text', parentId: 'work', createdAt: minutes(2000), updatedAt: minutes(1000),
      content: `Month,Income,Spend\nJanuary,2400,1850\nFebruary,2400,1720\nMarch,2600,1980\nApril,2600,1810`
    },
    browserTips: {
      id: 'browser-tips', name: 'Browser tips.txt', type: 'file', kind: 'text', parentId: 'downloads', createdAt: minutes(1100), updatedAt: minutes(1100),
      content: `Browser tips\n\nSome websites refuse to load inside another page. If a site stays blank, open it in a new browser tab instead.\n\nThe address bar accepts full addresses or just a domain name.`
    },
    wallpaperPack: {
      id: 'wallpaper-pack', name: 'Wallpaper pack.txt', type: 'file', kind: 'text', parentId: 'downloads', createdAt: minutes(700), updatedAt: minutes(700),
      content: `RohanOS blue wallpaper pack\n\n1. Bloom — the default glass bloom.\n2. Waves — soft silk ripples.\n3. Aurora — teal and violet glow.\n4. Ribbon — folded glass ribbons.\n5. Midnight — clean navy gradient.\n\nFind them in Settings > Personalisation.`
    },
    playlist: {
      id: 'playlist', name: 'Focus playlist.txt', type: 'file', kind: 'text', parentId: 'music', createdAt: minutes(1200), updatedAt: minutes(1200),
      content: `Focus playlist\n\n1. Blue Hour — ambient\n2. Glass Rain — lo-fi\n3. Night Drive — synthwave\n4. Deep Focus — piano\n5. Morning Light — acoustic`
    },
    imgBloom: {
      id: 'img-bloom', name: 'Blue bloom.svg', type: 'file', kind: 'image', parentId: 'pictures', createdAt: minutes(240), updatedAt: minutes(240),
      content: svgImage('Blue bloom', '#04264a', '#0b6fbe', '#7fe3ff')
    },
    imgMountain: {
      id: 'img-mountain', name: 'Mountain dusk.svg', type: 'file', kind: 'image', parentId: 'pictures', createdAt: minutes(260), updatedAt: minutes(260),
      content: svgImage('Mountain dusk', '#101b3d', '#4a5f9e', '#b9a8ff')
    },
    imgWaves: {
      id: 'img-waves', name: 'Glass waves.svg', type: 'file', kind: 'image', parentId: 'pictures', createdAt: minutes(280), updatedAt: minutes(280),
      content: svgImage('Glass waves', '#022a3a', '#0c8a9e', '#7cf5e0')
    },
    imgSunset: {
      id: 'img-sunset', name: 'Coastal light.svg', type: 'file', kind: 'image', parentId: 'pictures', createdAt: minutes(300), updatedAt: minutes(300),
      content: svgImage('Coastal light', '#2b1b3f', '#c05b7a', '#ffd08a')
    }
  };
  return { version: 1, items };
}

function normalize(parsed) {
  const items = {};
  Object.values((parsed && parsed.items) || {}).forEach(item => {
    if (item && item.id) items[item.id] = item;
  });
  return { version: (parsed && parsed.version) || 1, items };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return normalize(seed());
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.items || !parsed.items.root) return normalize(seed());
    return normalize(parsed);
  } catch {
    return normalize(seed());
  }
}

let state = load();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore quota errors */
  }
  listeners.forEach(fn => fn(state));
}

export function subscribeFs(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function siblings(parentId) {
  return Object.values(state.items).filter(item => item.parentId === parentId);
}

function uniqueName(parentId, name, ignoreId = null) {
  const base = name.trim() || 'New item';
  const existing = siblings(parentId).filter(item => item.id !== ignoreId).map(item => item.name.toLowerCase());
  if (!existing.includes(base.toLowerCase())) return base;
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot) : '';
  let n = 2;
  while (existing.includes(`${stem} (${n})${ext}`.toLowerCase())) n++;
  return `${stem} (${n})${ext}`;
}

export const VFS = {
  rootId: 'root',
  get(id) {
    return state.items[id] || null;
  },
  children(parentId) {
    return siblings(parentId).sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
  },
  path(id) {
    const chain = [];
    let item = state.items[id];
    while (item) {
      chain.unshift(item);
      item = item.parentId ? state.items[item.parentId] : null;
    }
    return chain;
  },
  pathString(id) {
    return VFS.path(id).map(item => item.name).join(' / ');
  },
  create(parentId, { name, type = 'file', kind = 'text', content = '' }) {
    const id = 'f' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
    const item = {
      id,
      name: uniqueName(parentId, name || (type === 'folder' ? 'New folder' : 'New document.txt')),
      type,
      kind: type === 'folder' ? undefined : kind,
      parentId,
      content: type === 'folder' ? undefined : content,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    state.items[id] = item;
    persist();
    return item;
  },
  write(id, content) {
    const item = state.items[id];
    if (!item || item.type !== 'file') return null;
    item.content = content;
    item.updatedAt = Date.now();
    persist();
    return item;
  },
  rename(id, name) {
    const item = state.items[id];
    if (!item || !name.trim()) return item;
    item.name = uniqueName(item.parentId, name, id);
    item.updatedAt = Date.now();
    persist();
    return item;
  },
  trash(id) {
    const item = state.items[id];
    if (!item || id === 'root' || item.system) return false;
    item.originalParentId = item.parentId;
    item.parentId = 'recycle';
    persist();
    return true;
  },
  restore(id) {
    const item = state.items[id];
    if (!item || item.parentId !== 'recycle') return false;
    const target = item.originalParentId && state.items[item.originalParentId] ? item.originalParentId : 'desktop';
    item.parentId = target;
    delete item.originalParentId;
    persist();
    return true;
  },
  remove(id) {
    const item = state.items[id];
    if (!item) return;
    if (item.type === 'folder') {
      Object.values(state.items).filter(child => child.parentId === id).forEach(child => VFS.remove(child.id));
    }
    delete state.items[id];
    persist();
  },
  emptyTrash() {
    Object.values(state.items).filter(item => item.parentId === 'recycle').forEach(item => VFS.remove(item.id));
  },
  search(term) {
    const q = term.trim().toLowerCase();
    if (!q) return [];
    return Object.values(state.items)
      .filter(item => item.id !== 'root' && item.parentId !== 'recycle' && item.name.toLowerCase().includes(q))
      .slice(0, 30);
  },
  recent() {
    let ids = [];
    try {
      ids = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      ids = [];
    }
    return ids.map(id => state.items[id]).filter(Boolean);
  },
  touch(id) {
    let ids = [];
    try {
      ids = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      ids = [];
    }
    ids = [id, ...ids.filter(x => x !== id)].slice(0, 10);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(ids));
    } catch {
      /* ignore */
    }
  },
  clearRecent() {
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      /* ignore */
    }
    listeners.forEach(fn => fn(state));
  }
};


/** Return a serialisable copy of the user's files for Nexora desktop sync. */
export function getFilesystemSnapshot() {
  return JSON.parse(JSON.stringify(state));
}

/** Replace the local filesystem with a validated snapshot from the same Nexora account. */
export function restoreFilesystemSnapshot(snapshot) {
  if (!snapshot || !snapshot.items || !snapshot.items.root || !snapshot.items.desktop) {
    throw new Error('The cloud desktop snapshot is not valid.');
  }
  state = normalize(snapshot);
  persist();
}

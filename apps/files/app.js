import { VFS, subscribeFs } from '../../src/system/fs.js';
import { fileArt, glyph } from '../../src/system/icons.js';
import { promptDialog, confirmDialog, showContextMenu, toast, escapeHtml } from '../../src/system/ui.js';

const TYPE_LABEL = { folder: 'File folder', image: 'Image', audio: 'Audio', text: 'Text document' };

function formatDate(ts) {
  if (!ts) return '';
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(ts));
}

export const filesApp = {
  id: 'files',
  name: 'File Explorer',
  icon: 'files',
  width: 1010,
  height: 640,
  render(root, api) {
    const state = {
      folderId: api.options.folderId || 'root',
      history: [],
      index: -1,
      view: 'grid',
      query: '',
      selected: null
    };

    root.innerHTML = `
      <div class="explorer">
        <div class="explorer-toolbar">
          <div class="nav-buttons">
            <button class="tool-btn" data-nav="back" aria-label="Back">${glyph('arrowLeft')}</button>
            <button class="tool-btn" data-nav="forward" aria-label="Forward">${glyph('arrowRight')}</button>
            <button class="tool-btn" data-nav="up" aria-label="Up one level">${glyph('arrowUp')}</button>
          </div>
          <div class="breadcrumbs" id="crumbs"></div>
          <label class="explorer-search">${glyph('search')}<input id="fileSearch" type="search" placeholder="Search" autocomplete="off" aria-label="Search this folder"></label>
          <div class="toolbar-actions">
            <button class="btn small primary" id="newBtn">${glyph('plus')}<span>New</span></button>
            <button class="tool-btn" id="viewBtn" aria-label="Change view">${glyph('list')}</button>
          </div>
        </div>
        <div class="explorer-main">
          <aside class="explorer-sidebar">
            <div class="side-group">
              <span class="side-label">Quick access</span>
              <button class="side-item" data-path="root">${glyph('home')}<span>Home</span></button>
              <button class="side-item" data-path="desktop">${glyph('monitor')}<span>Desktop</span></button>
              <button class="side-item" data-path="documents">${glyph('folder')}<span>Documents</span></button>
              <button class="side-item" data-path="downloads">${glyph('download')}<span>Downloads</span></button>
              <button class="side-item" data-path="pictures">${glyph('photos')}<span>Pictures</span></button>
              <button class="side-item" data-path="music">${glyph('music')}<span>Music</span></button>
              <button class="side-item" data-path="videos">${glyph('video')}<span>Videos</span></button>
            </div>
            <div class="side-group">
              <span class="side-label">This PC</span>
              <button class="side-item" data-path="root">${glyph('monitor')}<span>This PC</span></button>
              <button class="side-item" data-path="recycle">${glyph('recycle')}<span>Recycle Bin</span></button>
            </div>
            <div class="side-note">Files are saved in this browser</div>
          </aside>
          <section class="explorer-content">
            <div id="fileView" class="file-view file-grid"></div>
          </section>
        </div>
        <div class="statusbar">
          <span id="statusCount">0 items</span>
          <span id="statusSel" class="status-sel"></span>
          <span class="status-right">${glyph('cloud')} Local storage</span>
        </div>
      </div>`;

    const crumbs = root.querySelector('#crumbs');
    const view = root.querySelector('#fileView');
    const search = root.querySelector('#fileSearch');
    const newBtn = root.querySelector('#newBtn');
    const viewBtn = root.querySelector('#viewBtn');
    const statusCount = root.querySelector('#statusCount');
    const statusSel = root.querySelector('#statusSel');

    const currentItems = () => VFS.children(state.folderId).filter(item => !state.query || item.name.toLowerCase().includes(state.query.toLowerCase()));

    function navigate(id, push = true) {
      if (!VFS.get(id)) return;
      if (push) {
        state.history = state.history.slice(0, state.index + 1);
        state.history.push(id);
        state.index = state.history.length - 1;
      }
      state.folderId = id;
      state.selected = null;
      state.query = '';
      search.value = '';
      search.placeholder = `Search ${VFS.get(id)?.name || ''}`.trim();
      renderAll();
    }

    function select(id) {
      state.selected = id;
      view.querySelectorAll('[data-id]').forEach(el => el.classList.toggle('selected', el.dataset.id === id));
      const item = id ? VFS.get(id) : null;
      statusSel.textContent = item ? item.name : '';
    }

    function openItem(id) {
      const item = VFS.get(id);
      if (!item) return;
      if (item.type === 'folder') navigate(id);
      else api.openFile(id);
    }

    function renameItem(id) {
      const item = VFS.get(id);
      if (!item) return;
      promptDialog({ title: 'Rename', label: 'Name', value: item.name, confirmText: 'Rename' }).then(name => {
        if (name === null) return;
        VFS.rename(id, name);
        toast(`Renamed to ${VFS.get(id)?.name || name}`);
      });
    }

    function deleteItem(id) {
      const item = VFS.get(id);
      if (!item) return;
      if (item.parentId === 'recycle') {
        confirmDialog({ title: 'Delete permanently?', message: `${escapeHtml(item.name)} will be removed for good.`, confirmText: 'Delete', danger: true }).then(ok => {
          if (ok) {
            VFS.remove(id);
            toast('Deleted permanently');
          }
        });
        return;
      }
      if (VFS.trash(id)) toast(`Moved ${item.name} to the Recycle Bin`);
    }

    async function createItem(type) {
      if (state.folderId === 'recycle') {
        toast('Restore or empty the Recycle Bin first');
        return;
      }
      const isFolder = type === 'folder';
      const name = await promptDialog({
        title: isFolder ? 'New folder' : 'New text document',
        label: 'Name',
        value: isFolder ? 'New folder' : 'New text document.txt',
        confirmText: 'Create'
      });
      if (name === null) return;
      const item = VFS.create(state.folderId, { name, type, kind: isFolder ? undefined : 'text', content: '' });
      state.selected = item.id;
      renderAll();
      if (item.type === 'file') api.openFile(item.id);
    }

    function itemMenu(event, id) {
      event.preventDefault();
      const item = VFS.get(id);
      if (!item) return;
      select(id);
      const inRecycle = item.parentId === 'recycle';
      const items = [];
      if (inRecycle) {
        items.push({ label: 'Restore', icon: 'restore', action: () => { VFS.restore(id); toast('Restored to its original folder'); } });
        items.push({ separator: true });
        items.push({ label: 'Delete permanently', icon: 'trash', danger: true, action: () => deleteItem(id) });
      } else {
        items.push({ label: 'Open', icon: 'open', action: () => openItem(id) });
        if (item.type === 'file') {
          items.push({ label: `Open with ${item.kind === 'image' ? 'Photos' : 'Notepad'}`, icon: 'apps', action: () => api.openApp(item.kind === 'image' ? 'photos' : 'notepad', { fileId: id }) });
        }
        items.push({ separator: true });
        items.push({ label: 'Rename', icon: 'rename', hint: 'F2', action: () => renameItem(id) });
        items.push({ label: 'Delete', icon: 'trash', hint: 'Del', danger: true, action: () => deleteItem(id) });
        items.push({ separator: true });
        items.push({ label: 'Copy path', icon: 'copy', action: () => { navigator.clipboard?.writeText(VFS.pathString(id)).catch(() => {}); toast('Path copied'); } });
      }
      showContextMenu(event.clientX, event.clientY, items);
    }

    function emptyMenu(event) {
      if (event.target.closest('[data-id]')) return;
      event.preventDefault();
      showContextMenu(event.clientX, event.clientY, [
        { label: 'New folder', icon: 'folderPlus', action: () => createItem('folder') },
        { label: 'New text document', icon: 'textfile', action: () => createItem('file') },
        { separator: true },
        { label: 'Refresh', icon: 'refresh', action: renderAll },
        { label: 'Open in Terminal', icon: 'terminal', action: () => api.openApp('terminal', { folderId: state.folderId }) },
        { separator: true },
        { label: 'Personalise', icon: 'palette', action: () => api.openApp('settings', { section: 'personalisation' }) }
      ]);
    }

    function renderCrumbs() {
      const chain = VFS.path(state.folderId);
      crumbs.innerHTML = chain.map((item, index) => {
        const label = item.id === 'root' ? 'This PC' : item.name;
        const icon = item.id === 'root' ? glyph('monitor') : '';
        return `${index ? '<span class="crumb-sep">›</span>' : ''}<button class="crumb" data-crumb="${item.id}">${icon}${escapeHtml(label)}</button>`;
      }).join('');
      crumbs.querySelectorAll('[data-crumb]').forEach(button => {
        button.onclick = () => navigate(button.dataset.crumb);
      });
    }

    function renderSidebar() {
      root.querySelectorAll('[data-path]').forEach(button => {
        button.classList.toggle('active', button.dataset.path === state.folderId);
      });
    }

    function renderList() {
      const items = currentItems();
      const inRecycle = state.folderId === 'recycle';
      view.className = 'file-view ' + (state.view === 'grid' ? 'file-grid' : 'file-list');
      if (!items.length) {
        view.innerHTML = `<div class="empty-state">${glyph(state.query ? 'search' : inRecycle ? 'recycle' : 'folder')}<b>${state.query ? 'No matches found' : inRecycle ? 'Recycle Bin is empty' : 'This folder is empty'}</b><span>${state.query ? 'Try a different search.' : inRecycle ? 'Deleted files will appear here.' : 'Use New to create a folder or document.'}</span></div>`;
      } else if (state.view === 'grid') {
        view.innerHTML = items.map(item => `
          <button class="file-item${state.selected === item.id ? ' selected' : ''}" data-id="${item.id}" title="${escapeHtml(item.name)}">
            ${fileArt(item)}
            <span class="file-name">${escapeHtml(item.name)}</span>
          </button>`).join('');
      } else {
        view.innerHTML = `<div class="file-list-head"><span></span><span>Name</span><span>Type</span><span>Date modified</span></div>` + items.map(item => `
          <button class="file-row${state.selected === item.id ? ' selected' : ''}" data-id="${item.id}">
            ${fileArt(item)}
            <span class="file-row-name">${escapeHtml(item.name)}</span>
            <span class="file-row-meta">${TYPE_LABEL[item.type === 'folder' ? 'folder' : item.kind] || 'File'}</span>
            <span class="file-row-meta">${formatDate(item.updatedAt || item.createdAt)}</span>
          </button>`).join('');
      }
      statusCount.textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;
      const selected = state.selected ? VFS.get(state.selected) : null;
      statusSel.textContent = selected ? selected.name : '';
      view.querySelectorAll('[data-id]').forEach(el => {
        el.onclick = () => select(el.dataset.id);
        el.ondblclick = () => openItem(el.dataset.id);
        el.oncontextmenu = event => itemMenu(event, el.dataset.id);
      });
      newBtn.disabled = inRecycle;
      newBtn.style.opacity = inRecycle ? '.45' : '';
    }

    function renderAll() {
      renderCrumbs();
      renderSidebar();
      renderList();
      root.querySelector('[data-nav="back"]').disabled = state.index <= 0;
      root.querySelector('[data-nav="forward"]').disabled = state.index >= state.history.length - 1;
      root.querySelector('[data-nav="up"]').disabled = !VFS.get(state.folderId)?.parentId;
    }

    root.querySelector('[data-nav="back"]').onclick = () => {
      if (state.index > 0) {
        state.index--;
        navigate(state.history[state.index], false);
      }
    };
    root.querySelector('[data-nav="forward"]').onclick = () => {
      if (state.index < state.history.length - 1) {
        state.index++;
        navigate(state.history[state.index], false);
      }
    };
    root.querySelector('[data-nav="up"]').onclick = () => {
      const parent = VFS.get(state.folderId)?.parentId;
      if (parent) navigate(parent);
    };
    root.querySelectorAll('[data-path]').forEach(button => {
      button.onclick = () => navigate(button.dataset.path);
    });
    newBtn.onclick = () => {
      const rect = newBtn.getBoundingClientRect();
      showContextMenu(rect.left, rect.bottom + 6, [
        { label: 'Folder', icon: 'folderPlus', action: () => createItem('folder') },
        { label: 'Text document', icon: 'textfile', action: () => createItem('file') }
      ]);
    };
    viewBtn.onclick = () => {
      state.view = state.view === 'grid' ? 'list' : 'grid';
      viewBtn.innerHTML = state.view === 'grid' ? glyph('list') : glyph('grid');
      renderList();
    };
    search.addEventListener('input', () => {
      state.query = search.value;
      renderList();
    });
    view.oncontextmenu = emptyMenu;
    root.addEventListener('contextmenu', event => {
      if (!event.target.closest('[data-id]') && !event.target.closest('.file-view')) event.preventDefault();
    });
    root.tabIndex = 0;
    root.addEventListener('keydown', event => {
      if (event.target.matches('input,textarea')) return;
      if (event.key === 'F2' && state.selected) renameItem(state.selected);
      if (event.key === 'Delete' && state.selected) deleteItem(state.selected);
      if (event.key === 'Enter' && state.selected) openItem(state.selected);
      if (event.key === 'Backspace') {
        const parent = VFS.get(state.folderId)?.parentId;
        if (parent) navigate(parent);
      }
    });

    const off = subscribeFs(() => {
      renderCrumbs();
      renderSidebar();
      renderList();
    });
    api.onClose(off);
    api.navigate = id => navigate(id, true);
    api.onReopen = options => {
      if (options && options.folderId) navigate(options.folderId, true);
    };

    state.history = [state.folderId];
    state.index = 0;
    renderAll();
  }
};

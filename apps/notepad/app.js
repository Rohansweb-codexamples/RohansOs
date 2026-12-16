import { VFS } from '../../src/system/fs.js';
import { glyph } from '../../src/system/icons.js';
import { promptDialog, confirmDialog, chooseFile, toast } from '../../src/system/ui.js';

export const notepadApp = {
  id: 'notepad',
  name: 'Notepad',
  icon: 'notepad',
  width: 840,
  height: 600,
  render(root, api) {
    let fileId = api.options.fileId || null;
    let dirty = false;
    let wrap = true;

    root.innerHTML = `
      <div class="notepad">
        <div class="app-menubar">
          <button class="menu-btn" data-cmd="new">${glyph('plus')}New</button>
          <button class="menu-btn" data-cmd="open">${glyph('open')}Open</button>
          <button class="menu-btn" data-cmd="save">${glyph('save')}Save</button>
          <button class="menu-btn" data-cmd="saveas">Save as</button>
          <span class="menubar-spacer"></span>
          <label class="menu-check"><input type="checkbox" id="wrapToggle" checked><span>Word wrap</span></label>
        </div>
        <textarea class="notepad-text" spellcheck="false" aria-label="Document text"></textarea>
        <div class="statusbar notepad-status">
          <span id="npFile">Untitled</span>
          <span id="npStats">0 words · 0 characters</span>
          <span class="status-right" id="npCursor">Ln 1, Col 1</span>
          <span class="status-right">UTF-8</span>
          <span class="status-right">Windows (CRLF)</span>
        </div>
      </div>`;

    const ta = root.querySelector('.notepad-text');
    const fileLabel = root.querySelector('#npFile');
    const stats = root.querySelector('#npStats');
    const cursor = root.querySelector('#npCursor');
    const wrapToggle = root.querySelector('#wrapToggle');

    function updateTitle() {
      const item = fileId ? VFS.get(fileId) : null;
      const name = item ? item.name : 'Untitled';
      fileLabel.textContent = name;
      api.setTitle(`${name}${dirty ? ' •' : ''} — Notepad`);
    }

    function updateStats() {
      const text = ta.value;
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      stats.textContent = `${words} word${words === 1 ? '' : 's'} · ${text.length} character${text.length === 1 ? '' : 's'}`;
      updateCursor();
    }

    function updateCursor() {
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.split('\n').length;
      const col = before.length - before.lastIndexOf('\n');
      cursor.textContent = `Ln ${line}, Col ${col}`;
    }

    function load(id) {
      const item = VFS.get(id);
      if (!item || item.type !== 'file') return;
      fileId = id;
      ta.value = item.content || '';
      dirty = false;
      VFS.touch(id);
      updateTitle();
      updateStats();
      ta.focus();
      ta.setSelectionRange(0, 0);
    }

    function reset() {
      fileId = null;
      ta.value = '';
      dirty = false;
      updateTitle();
      updateStats();
      ta.focus();
    }

    async function newFile() {
      if (dirty) {
        const ok = await confirmDialog({ title: 'Discard changes?', message: 'Your unsaved changes will be lost.', confirmText: 'Discard', danger: true });
        if (!ok) return;
      }
      reset();
    }

    async function save(asNew = false) {
      let item = fileId ? VFS.get(fileId) : null;
      if (!item || asNew) {
        const name = await promptDialog({
          title: asNew ? 'Save as' : 'Save document',
          label: 'File name',
          value: item ? item.name : 'Untitled.txt',
          confirmText: 'Save'
        });
        if (!name) return;
        item = VFS.create(item ? item.parentId : 'documents', { name, type: 'file', kind: 'text', content: ta.value });
        fileId = item.id;
      } else {
        VFS.write(fileId, ta.value);
      }
      dirty = false;
      updateTitle();
      updateStats();
      toast(`Saved ${item.name}`);
    }

    async function openFile() {
      if (dirty) {
        const ok = await confirmDialog({ title: 'Discard changes?', message: 'Opening another file will discard your unsaved changes.', confirmText: 'Discard', danger: true });
        if (!ok) return;
      }
      const item = await chooseFile({ title: 'Open a text document', kind: 'text' });
      if (item) load(item.id);
    }

    root.querySelector('[data-cmd="new"]').onclick = newFile;
    root.querySelector('[data-cmd="open"]').onclick = openFile;
    root.querySelector('[data-cmd="save"]').onclick = () => save(false);
    root.querySelector('[data-cmd="saveas"]').onclick = () => save(true);

    wrapToggle.onchange = () => {
      wrap = wrapToggle.checked;
      ta.classList.toggle('nowrap', !wrap);
    };

    ta.addEventListener('input', () => {
      if (!dirty) {
        dirty = true;
        updateTitle();
      }
      updateStats();
    });
    ta.addEventListener('keyup', updateCursor);
    ta.addEventListener('click', updateCursor);

    root.addEventListener('keydown', event => {
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        save(false);
      } else if (mod && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        openFile();
      } else if (mod && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        newFile();
      } else if (event.key === 'F5') {
        event.preventDefault();
        const stamp = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
        const start = ta.selectionStart;
        ta.setRangeText(stamp, start, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input'));
      }
    });

    api.onReopen = options => {
      if (options && options.fileId) load(options.fileId);
    };

    updateTitle();
    if (fileId) load(fileId);
    else setTimeout(() => ta.focus(), 60);
  }
};

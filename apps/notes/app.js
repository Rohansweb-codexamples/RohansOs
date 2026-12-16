import { glyph } from '../../src/system/icons.js';

const KEY = 'rohanos.notes.v1';
const COLORS = ['#ffd66b', '#8fd3ff', '#a9e8b8', '#ffb3c7', '#c9b6ff', '#ffc08a'];

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(list) && list.length) return list;
  } catch {
    /* fall through to the seed note */
  }
  return [{
    id: 'seed-note',
    text: 'Welcome to Sticky Notes!\n\nType here to keep a thought. Notes save automatically in this browser.\n\nUse + New note to add another.',
    color: COLORS[0],
    createdAt: Date.now()
  }];
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export const notesApp = {
  id: 'notes',
  name: 'Sticky Notes',
  icon: 'notes',
  width: 780,
  height: 560,
  render(root, api) {
    let notes = load();

    root.innerHTML = `
      <div class="notes-app">
        <div class="notes-toolbar">
          <span class="notes-title">${glyph('notes')}<b>Sticky Notes</b></span>
          <span class="notes-count" id="notesCount"></span>
          <span class="menubar-spacer"></span>
          <button class="btn small primary" id="addNote">${glyph('plus')}New note</button>
        </div>
        <div class="notes-grid" id="notesGrid"></div>
      </div>`;

    const grid = root.querySelector('#notesGrid');
    const count = root.querySelector('#notesCount');

    function persist() {
      save(notes);
      count.textContent = `${notes.length} note${notes.length === 1 ? '' : 's'}`;
    }

    function render() {
      grid.innerHTML = notes.map(note => `
        <article class="note-card" style="--note:${note.color}">
          <textarea data-note="${note.id}" placeholder="Write a note…" spellcheck="false">${note.text.replace(/</g, '&lt;')}</textarea>
          <footer><small>${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(note.createdAt)}</small><button class="icon-btn note-delete" data-delete="${note.id}" aria-label="Delete note">${glyph('trash')}</button></footer>
        </article>`).join('') || `<div class="empty-state">${glyph('notes')}<b>No notes yet</b><span>Create your first sticky note.</span></div>`;
      grid.querySelectorAll('[data-note]').forEach(textarea => {
        textarea.oninput = () => {
          const note = notes.find(item => item.id === textarea.dataset.note);
          if (note) {
            note.text = textarea.value;
            save(notes);
          }
        };
      });
      grid.querySelectorAll('[data-delete]').forEach(button => {
        button.onclick = () => {
          notes = notes.filter(item => item.id !== button.dataset.delete);
          persist();
          render();
        };
      });
      persist();
    }

    root.querySelector('#addNote').onclick = () => {
      const note = { id: 'n' + Date.now().toString(36), text: '', color: COLORS[notes.length % COLORS.length], createdAt: Date.now() };
      notes.unshift(note);
      render();
      const input = grid.querySelector(`[data-note="${note.id}"]`);
      if (input) input.focus();
    };

    api.onReopen = () => render();
    render();
  }
};

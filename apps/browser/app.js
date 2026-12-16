import { glyph } from '../../src/system/icons.js';

const SHORTCUTS = [
  { label: "Rohan's Web", url: 'https://www.rohansweb.co.uk', glyph: 'globe', tone: 'blue' },
  { label: 'Wikipedia', url: 'https://en.wikipedia.org', glyph: 'globe', tone: 'slate' },
  { label: 'GitHub', url: 'https://github.com', glyph: 'terminal', tone: 'dark' },
  { label: 'Base44', url: 'https://base44.com', glyph: 'apps', tone: 'violet' },
  { label: 'YouTube', url: 'https://www.youtube.com', glyph: 'video', tone: 'rose' },
  { label: 'BBC News', url: 'https://www.bbc.co.uk/news', glyph: 'notes', tone: 'amber' }
];

export const browserApp = {
  id: 'browser',
  name: 'Rohan Browser',
  icon: 'browser',
  width: 980,
  height: 660,
  render(root) {
    let history = [];
    let index = -1;

    root.innerHTML = `
      <div class="browser">
        <div class="browser-toolbar">
          <button class="tool-btn" id="browserBack" aria-label="Back">${glyph('arrowLeft')}</button>
          <button class="tool-btn" id="browserForward" aria-label="Forward">${glyph('arrowRight')}</button>
          <button class="tool-btn" id="browserReload" aria-label="Reload">${glyph('refresh')}</button>
          <button class="tool-btn" id="browserHomeBtn" aria-label="Home">${glyph('home')}</button>
          <form class="browser-address" id="browserForm">
            <span class="address-lock">${glyph('lock')}</span>
            <input id="browserUrl" placeholder="Search or enter web address" autocomplete="off" spellcheck="false" aria-label="Address bar">
            <button class="address-go" type="submit" aria-label="Go">${glyph('arrowRight')}</button>
          </form>
        </div>
        <div class="browser-view">
          <div class="browser-home" id="browserHome">
            <div class="browser-hero">
              <span class="browser-logo">${glyph('globe')}</span>
              <h1>Where to?</h1>
              <p>Search the web or pick up where you left off.</p>
              <form class="browser-search" id="browserSearchForm">
                <span>${glyph('search')}</span>
                <input id="browserSearch" placeholder="Search the web" autocomplete="off" aria-label="Search the web">
              </form>
            </div>
            <div class="browser-shortcuts">
              ${SHORTCUTS.map(shortcut => `<button class="browser-shortcut tone-${shortcut.tone}" data-url="${shortcut.url}"><span>${glyph(shortcut.glyph)}</span><b>${shortcut.label}</b></button>`).join('')}
            </div>
            <p class="browser-note">Some websites refuse to load inside another page. If a site stays blank, open it in a new browser tab instead.</p>
          </div>
          <iframe id="browserFrame" title="Web page" sandbox="allow-forms allow-scripts allow-same-origin allow-popups" hidden></iframe>
        </div>
        <div class="statusbar"><span id="browserStatus">Ready</span><span class="status-right">Rohan Browser · Safe browsing on</span></div>
      </div>`;

    const frame = root.querySelector('#browserFrame');
    const home = root.querySelector('#browserHome');
    const url = root.querySelector('#browserUrl');
    const status = root.querySelector('#browserStatus');
    const back = root.querySelector('#browserBack');
    const forward = root.querySelector('#browserForward');

    function normalize(value) {
      const text = value.trim();
      if (!text) return null;
      if (/^https?:\/\//i.test(text)) return text;
      if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(text)) return 'https://' + text;
      return 'https://duckduckgo.com/?q=' + encodeURIComponent(text);
    }

    function updateNav() {
      back.disabled = index <= 0;
      forward.disabled = index >= history.length - 1;
    }

    function showHome() {
      frame.hidden = true;
      home.hidden = false;
      url.value = '';
      status.textContent = 'New tab';
      updateNav();
    }

    function go(value, push = true) {
      const target = normalize(value);
      if (!target) return;
      home.hidden = true;
      frame.hidden = false;
      frame.src = target;
      url.value = target;
      status.textContent = 'Loading ' + target.replace(/^https?:\/\//, '') + '…';
      if (push) {
        history = history.slice(0, index + 1);
        history.push(target);
        index = history.length - 1;
      }
      updateNav();
    }

    frame.addEventListener('load', () => {
      if (!frame.hidden) status.textContent = 'Loaded ' + url.value.replace(/^https?:\/\//, '');
    });

    root.querySelector('#browserForm').onsubmit = event => {
      event.preventDefault();
      go(url.value);
    };
    root.querySelector('#browserSearchForm').onsubmit = event => {
      event.preventDefault();
      const query = root.querySelector('#browserSearch').value;
      if (query.trim()) go(query);
    };
    home.addEventListener('click', event => {
      const shortcut = event.target.closest('[data-url]');
      if (shortcut) go(shortcut.dataset.url);
    });
    root.querySelector('#browserReload').onclick = () => {
      if (!frame.hidden && url.value) {
        frame.src = url.value;
        status.textContent = 'Reloading…';
      }
    };
    root.querySelector('#browserHomeBtn').onclick = showHome;
    back.onclick = () => {
      if (index > 0) {
        index--;
        const target = history[index];
        home.hidden = true;
        frame.hidden = false;
        frame.src = target;
        url.value = target;
        status.textContent = 'Loaded ' + target.replace(/^https?:\/\//, '');
        updateNav();
      }
    };
    forward.onclick = () => {
      if (index < history.length - 1) {
        index++;
        const target = history[index];
        home.hidden = true;
        frame.hidden = false;
        frame.src = target;
        url.value = target;
        status.textContent = 'Loaded ' + target.replace(/^https?:\/\//, '');
        updateNav();
      }
    };
    updateNav();
  }
};

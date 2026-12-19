import { glyph } from '../../src/system/icons.js';
import { findLocalDomain, projectDocument } from '../../src/system/custom-apps.js';
import { cloudConfigured, cloudResolveDomain } from '../../src/system/cloud.js';

const SHORTCUTS = [
  { label: 'RohanOS Developer', url: 'rohanos.nex', glyph: 'developer', tone: 'blue' },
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
      if (/^rohanos:\/\//i.test(text)) return text;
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

    async function go(value, push = true) {
      const target = normalize(value);
      if (!target) return;
      if (target.startsWith('rohanos://app/')) {
        window.RohanOS?.openApp(target.slice('rohanos://app/'.length).split(/[?#]/)[0]);
        status.textContent = 'Opening RohanOS app';
        return;
      }
      home.hidden = true;
      frame.hidden = false;
      url.value = target;
      if (target === 'https://rohanos.nex' || target === 'rohanos.nex') {
        frame.srcdoc = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font:16px Inter,Arial;color:#eaf4ff;background:radial-gradient(circle at 80% 10%,#2b69a5,#071b35 55%,#061326);min-height:100vh}.wrap{max-width:900px;margin:auto;padding:70px 28px}.tag{color:#83caff;font-size:12px;letter-spacing:.18em;font-weight:800}h1{font-size:clamp(42px,8vw,76px);letter-spacing:-.06em;margin:18px 0}p{color:#b6cce3;line-height:1.7;max-width:620px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:36px}.card{padding:24px;border:1px solid #ffffff28;border-radius:22px;background:#ffffff12;backdrop-filter:blur(20px)}a{display:inline-block;margin-top:14px;color:#fff;background:#3178e8;text-decoration:none;padding:11px 16px;border-radius:11px;font-weight:700}</style></head><body><main class="wrap"><span class="tag">THE ROHANOS PLATFORM</span><h1>Make it yours.</h1><p>Welcome to RohanOS.nex — the home of apps, websites and tools built for your desktop. Create something new, publish it to your own RohanOS address, and install it as an app.</p><section class="cards"><article class="card"><h2>Developer Studio</h2><p>Build websites and desktop apps with HTML, CSS and JavaScript. Preview and publish your work.</p><a href="rohanos://app/developer-studio">Open Developer Studio</a></article><article class="card"><h2>App Store</h2><p>Discover apps for your RohanOS desktop and install the ones you like.</p><a href="rohanos://app/app-store">Explore the App Store</a></article></section></main><script>document.addEventListener("click",e=>{const a=e.target.closest("a[href^=\"rohanos://\"]");if(a){e.preventDefault();parent.postMessage(a.getAttribute("href"),"*")}})</script></body></html>';
        status.textContent = 'RohanOS.nex · Developer portal';
      } else {
        let project = null;
        try {
          const hostname = new URL(target).hostname;
          project = findLocalDomain(hostname);
          if (!project && hostname.endsWith('.rohanos.nex') && cloudConfigured()) project = await cloudResolveDomain(hostname);
        } catch { /* external URL */ }
        if (project) { frame.srcdoc = projectDocument(project); status.textContent = project.name + ' · RohanOS.nex'; }
        else { frame.src = target; status.textContent = 'Loading ' + target.replace(/^https?:\/\//, '') + '…'; }
      }
      if (push) { history = history.slice(0, index + 1); history.push(target); index = history.length - 1; }
      updateNav();
    }
    window.addEventListener('message', event => {
      if (event.source !== frame.contentWindow || typeof event.data !== 'string' || !event.data.startsWith('rohanos://app/')) return;
      go(event.data, false);
    });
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

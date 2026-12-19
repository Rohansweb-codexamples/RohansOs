import { glyph } from '../../src/system/icons.js';
import { findLocalDomain, projectDocument } from '../../src/system/custom-apps.js';
import { cloudConfigured, cloudResolveDomain, cloudGetPage } from '../../src/system/cloud.js';

const SHORTCUTS = [
  { label: 'Nexora Developer', url: 'rohanos.nex', glyph: 'developer', tone: 'blue' },
  { label: "Rohan's Web", url: 'https://www.rohansweb.co.uk', glyph: 'globe', tone: 'blue' },
  { label: 'Wikipedia', url: 'https://en.wikipedia.org', glyph: 'globe', tone: 'slate' },
  { label: 'GitHub', url: 'https://github.com', glyph: 'terminal', tone: 'dark' },
  { label: 'Base44', url: 'https://base44.com', glyph: 'apps', tone: 'violet' },
  { label: 'YouTube', url: 'https://www.youtube.com', glyph: 'video', tone: 'rose' },
  { label: 'BBC News', url: 'https://www.bbc.co.uk/news', glyph: 'notes', tone: 'amber' }
];

export const browserApp = {
  id: 'browser',
  name: 'Nexora Browser',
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
          <iframe id="browserFrame" title="Web page" sandbox="allow-forms allow-scripts allow-popups" hidden></iframe>
        </div>
        <div class="statusbar"><span id="browserStatus">Ready</span><span class="status-right">Nexora Browser · Safe browsing on</span></div>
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
        frame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nexora — Make it yours</title><style>
*{box-sizing:border-box}body{margin:0;font:15px Inter,ui-sans-serif,system-ui,Arial;color:#eff7ff;background:#07162b;min-height:100vh}.site{max-width:1100px;margin:auto;padding:28px 30px 70px}.nav{display:flex;align-items:center;justify-content:space-between;padding:10px 0 44px}.brand{display:flex;align-items:center;gap:12px;font-weight:800;letter-spacing:-.04em;font-size:20px}.mark{width:38px;height:38px;border-radius:13px;background:linear-gradient(145deg,#7dd3fc,#3579ef 55%,#7557e8);display:grid;place-items:center;box-shadow:0 10px 30px #3288f755}.nav a{color:#dceaff;text-decoration:none;font-size:13px;margin-left:22px}.hero{position:relative;overflow:hidden;padding:58px 48px;border:1px solid #a8d4ff2c;border-radius:30px;background:radial-gradient(circle at 88% 0%,#4b8de955,transparent 40%),linear-gradient(135deg,#16385e,#0d2442 55%,#192b55);box-shadow:0 30px 90px #0005}.eyebrow{font-size:11px;font-weight:800;letter-spacing:.2em;color:#8bd8ff}.hero h1{font-size:clamp(44px,8vw,82px);line-height:.98;letter-spacing:-.075em;max-width:700px;margin:20px 0}.hero p{color:#bdd1e8;line-height:1.8;max-width:610px;font-size:17px}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:30px}.button{border:1px solid #ffffff2b;border-radius:13px;padding:13px 18px;background:#ffffff10;color:#fff;text-decoration:none;font-weight:750;font-size:13px;cursor:pointer}.button.primary{background:linear-gradient(135deg,#4b9bff,#655de8);border:0;box-shadow:0 10px 28px #3578ed55}.hero-art{position:absolute;right:7%;top:23%;width:180px;height:180px;border-radius:45px;transform:rotate(12deg);border:1px solid #ffffff30;background:linear-gradient(145deg,#ffffff2c,#ffffff08);box-shadow:0 25px 70px #0005;display:grid;place-items:center;font-size:86px;color:#c8e9ff}.section{margin-top:58px}.section-head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:20px}.section h2{font-size:27px;letter-spacing:-.05em;margin:0}.section-head p{color:#91a9c4;margin:7px 0 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:15px}.card{padding:24px;border:1px solid #ffffff20;border-radius:22px;background:linear-gradient(145deg,#ffffff12,#ffffff06);min-height:190px}.card-icon{width:44px;height:44px;border-radius:14px;background:#4b91ec2c;color:#9edcff;display:grid;place-items:center;font-size:22px;margin-bottom:22px}.card h3{margin:0 0 8px;font-size:18px}.card p{color:#9fb5ce;line-height:1.65;font-size:13px;margin:0}.card a{display:inline-block;margin-top:18px;color:#9bd7ff;text-decoration:none;font-weight:750;font-size:13px}.bottom{margin-top:56px;border-top:1px solid #ffffff20;padding-top:22px;color:#829ab5;font-size:12px;display:flex;justify-content:space-between;gap:20px}.bottom b{color:#dcecff}@media(max-width:650px){.site{padding:18px}.nav{padding-bottom:24px}.nav a{margin-left:12px}.hero{padding:38px 25px}.hero-art{opacity:.18;right:-20px;top:18%;width:140px;height:140px}.hero h1{font-size:48px}.bottom{flex-direction:column}}
</style></head><body><main class="site"><nav class="nav"><div class="brand"><span class="mark">N</span>NEXORA</div><div><a href="#studio">Developer Studio</a><a href="#store">App Store</a></div></nav><section class="hero"><div class="hero-art">N</div><span class="eyebrow">A NEW SPACE TO CREATE</span><h1>Your ideas.<br>Your apps.<br>Your Nexora.</h1><p>Build desktop apps and websites with Nexora Developer Studio. Give your projects their own identity, preview them as you work, and share installable app packages with the community.</p><div class="actions"><a class="button primary" href="rohanos://app/developer-studio">Open Developer Studio</a><a class="button" href="rohanos://app/app-store">Explore the App Store</a></div></section><section class="section" id="studio"><div class="section-head"><div><h2>Everything starts with an idea.</h2><p>Tools to make, refine and publish your work.</p></div></div><div class="grid"><article class="card"><div class="card-icon">⌘</div><h3>Developer Studio</h3><p>Write HTML, CSS and JavaScript. Design your app identity, set its icon, favicon, creator and version, and preview desktop or mobile layouts.</p><a href="rohanos://app/developer-studio">Start building →</a></article><article class="card"><div class="card-icon">↗</div><h3>Installable packages</h3><p>Download your finished app as a .nexapp package. Share the file so other RohanOS users can open it in the App Store setup wizard.</p><a href="rohanos://app/app-store">Install an app →</a></article><article class="card"><div class="card-icon">⌂</div><h3>Your own Nex address</h3><p>Publish a project to an address such as studio.rohanos.nex and preview it inside Nexora Browser.</p><a href="rohanos://app/developer-studio">Publish a project →</a></article></div></section><section class="section" id="store"><div class="section-head"><div><h2>Made for your desktop.</h2><p>Discover apps and add the ones you love to RohanOS.</p></div></div><div class="grid"><article class="card"><div class="card-icon">▦</div><h3>Nexora App Store</h3><p>Browse published apps or install a .nexapp file you've downloaded from a developer.</p><a href="rohanos://app/app-store">Open App Store →</a></article><article class="card"><div class="card-icon">☁</div><h3>Your cloud workspace</h3><p>Sign in with your Nexora account to keep your projects and source files in sync with Supabase.</p><a href="rohanos://app/developer-studio">Connect your account →</a></article></div></section><footer class="bottom"><span><b>NEXORA</b> · A RohanOS creation platform</span><span>Built for makers, creators and developers.</span></footer></main><script>document.addEventListener("click",e=>{const a=e.target.closest("a[href^='rohanos://']");if(a){e.preventDefault();parent.postMessage(a.getAttribute("href"),"*")}})</script></body></html>`;

        if (cloudConfigured()) cloudGetPage('home').then(page => {
          if (!page?.published || !page.content) return;
          let html = frame.srcdoc;
          const safe = value => String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
          html = html.replace('Your ideas.<br>Your apps.<br>Your Nexora.', safe(page.content.heading || page.title));
          if (page.content.button) html = html.replace('Explore the App Store', safe(page.content.button));
          html = html.replace('Build desktop apps and websites with Nexora Developer Studio. Give your projects their own identity, preview them as you work, and share installable app packages with the community.', safe(page.content.body || ''));
          if (page.title) html = html.replace('<title>Nexora — Make it yours</title>', '<title>' + safe(page.title) + '</title>');
          frame.srcdoc = html;
        }).catch(() => {});
        status.textContent = 'Nexora · Create and discover';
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
        go(url.value, false);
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
        go(target, false);
        url.value = target;
      }
    };
    forward.onclick = () => {
      if (index < history.length - 1) {
        index++;
        const target = history[index];
        home.hidden = true;
        frame.hidden = false;
        go(target, false);
        url.value = target;
      }
    };
    updateNav();
  }
};

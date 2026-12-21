import { glyph } from '../../src/system/icons.js';
import { findLocalDomain, projectDocument, getProjects } from '../../src/system/custom-apps.js';
import { cloudConfigured, cloudResolveDomain, cloudGetPage } from '../../src/system/cloud.js';
import { VFS } from '../../src/system/fs.js';

const SHORTCUTS = [
  { label: 'Nexora Workspace', url: 'https://home.rohansweb.co.uk/RohansOs/nexora.html', glyph: 'apps', tone: 'violet' },\n  { label: 'Nexora Search', url: 'search.nex', glyph: 'search', tone: 'blue' },
  { label: 'NexDomain', url: 'NexDomain.co.nex', glyph: 'globe', tone: 'amber' },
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
          <button class="tool-btn" id="browserSavePage" aria-label="Save page to RohanOS Downloads" title="Save page to RohanOS Downloads">${glyph('download')}</button><button class="tool-btn" id="browserOpenTab" aria-label="Open in browser tab" title="Open site in a full browser tab">${glyph('external-link')}</button>
          <button class="tool-btn" id="browserSettingsBtn" aria-label="Browser settings" title="Browser settings">${glyph('settings')}</button>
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
          <section class="browser-settings" id="browserSettings" hidden><header><div><small>NEXORA BROWSER</small><h2>Browser settings</h2></div><button class="tool-btn" id="browserSettingsClose" aria-label="Close settings">${glyph('close')}</button></header><nav class="browser-settings-tabs"><button data-browser-tab="general" class="active">General</button><button data-browser-tab="privacy">Cookies & privacy</button><button data-browser-tab="extensions">Extensions</button></nav><div id="browserSettingsBody" class="browser-settings-body"></div></section>
        </div>
        <div class="statusbar"><span id="browserStatus">Ready</span><span class="status-right">Nexora Browser · Safe browsing on</span></div>
      </div>`;

    const frame = root.querySelector('#browserFrame');
    const home = root.querySelector('#browserHome');
    const url = root.querySelector('#browserUrl');
    const status = root.querySelector('#browserStatus');
    const back = root.querySelector('#browserBack');
    const forward = root.querySelector('#browserForward');
    const savePageButton = root.querySelector('#browserSavePage');
    if (savePageButton) savePageButton.onclick = () => {
      try {
        const doc = frame.contentDocument;
        if (!doc || !doc.documentElement) throw new Error('This website does not allow its page to be saved inside Nexora Browser.');
        const title = (doc.title || url.value.split('/').pop() || 'webpage').replace(/[^a-z0-9 _.-]/gi, '').trim() || 'webpage';
        const filename = title.replace(/\s+/g, '-').slice(0, 48) + '.html';
        VFS.create('downloads', { name: filename, type: 'file', kind: 'html', content: '<!doctype html>\\n' + doc.documentElement.outerHTML });
        status.textContent = 'Saved to RohanOS Downloads';
      } catch (error) {
        status.textContent = error.message || 'Could not save this page';
      }
    };

    const settingsPanel = root.querySelector('#browserSettings');
    const settingsBody = root.querySelector('#browserSettingsBody');
    const BROWSER_KEY = 'rohanos.browser.settings.v1';
    const browserDefaults = { theme: 'ocean', searchEngine: 'nexora', shortcuts: true, extensions: { quickLinks: true, themePacks: true, privacyCentre: true } };
    let browserPrefs = (() => { try { return { ...browserDefaults, ...JSON.parse(localStorage.getItem(BROWSER_KEY) || '{}'), extensions: { ...browserDefaults.extensions, ...(JSON.parse(localStorage.getItem(BROWSER_KEY) || '{}').extensions || {}) } }; } catch { return structuredClone(browserDefaults); } })();
    if (browserPrefs.searchEngine === 'duckduckgo' || browserPrefs.searchEngine === 'rohansweb') browserPrefs.searchEngine = 'nexora';\n    const saveBrowserPrefs = () => { localStorage.setItem(BROWSER_KEY, JSON.stringify(browserPrefs)); applyBrowserPrefs(); };
    function applyBrowserPrefs() {
      root.querySelector('.browser').dataset.browserTheme = browserPrefs.theme;
      root.querySelector('.browser-shortcuts').hidden = !browserPrefs.shortcuts || !browserPrefs.extensions.quickLinks;
      const privacyTab = root.querySelector('[data-browser-tab="privacy"]'); if (privacyTab) privacyTab.hidden = !browserPrefs.extensions.privacyCentre;
    }
    function renderBrowserSettings(tab = 'general') {
      if (tab === 'privacy' && !browserPrefs.extensions.privacyCentre) tab = 'general';
      root.querySelectorAll('[data-browser-tab]').forEach(button => button.classList.toggle('active', button.dataset.browserTab === tab));
      if (tab === 'general') {
        settingsBody.innerHTML = '<div class="browser-setting-card"><h3>Appearance</h3><p>Choose the look of your Nexora Browser start page.</p><label>Browser theme<select id="browserTheme"><option value="ocean">Ocean blue</option><option value="midnight">Midnight</option>'+(browserPrefs.extensions.themePacks?'<option value="light">Cloud light</option><option value="sunset">Sunset</option><option value="forest">Forest</option>':'')+'</select></label><label>Search engine<select id="browserSearchEngine"><option value="nexora">Nexora Search (search.nex)</option><option value="rohansweb">Rohan’s Web Search</option><option value="duckduckgo">DuckDuckGo</option><option value="google">Google</option><option value="bing">Bing</option></select></label><label class="browser-setting-check"><input id="browserShortcuts" type="checkbox"> Show quick links on new tabs</label></div><div class="browser-setting-card"><h3>Browsing</h3><p>External sites can be opened in a normal browser tab for full website compatibility, sign-in and cookie support.</p><button class="btn" id="browserOpenCurrent">Open current site in a browser tab</button></div>';
        settingsBody.querySelector('#browserTheme').value = browserPrefs.theme;
        settingsBody.querySelector('#browserSearchEngine').value = browserPrefs.searchEngine;
        settingsBody.querySelector('#browserShortcuts').checked = browserPrefs.shortcuts;
        settingsBody.querySelector('#browserTheme').onchange = event => { browserPrefs.theme = event.target.value; saveBrowserPrefs(); };
        settingsBody.querySelector('#browserSearchEngine').onchange = event => { browserPrefs.searchEngine = event.target.value; saveBrowserPrefs(); };
        settingsBody.querySelector('#browserShortcuts').onchange = event => { browserPrefs.shortcuts = event.target.checked; saveBrowserPrefs(); };
        settingsBody.querySelector('#browserOpenCurrent').onclick = openCurrentInTab;
      } else if (tab === 'privacy') {
        const cookies = document.cookie.split(';').map(item => item.trim()).filter(Boolean);
        settingsBody.innerHTML = '<div class="browser-setting-card"><h3>Cookie controls</h3><p>Cookies for external websites are managed by Chrome. Nexora Browser keeps external pages sandboxed for security, so it cannot read or delete another website\'s cookies from inside this window.</p><div class="browser-cookie-summary"><b>'+cookies.length+'</b><span>Readable cookies for the RohanOS website only</span></div><button class="btn" id="browserClearCookies">Clear readable RohanOS cookies</button><a class="browser-help-link" href="https://support.google.com/chrome/answer/95647?hl=en-GB" target="_blank" rel="noopener">How to manage cookies in Chrome</a></div><div class="browser-setting-card"><h3>Privacy extension</h3><p>Manage the Nexora privacy-centre extension from the Extensions tab. For full site-specific cookie controls, open a site in a regular Chrome tab.</p><button class="btn" id="browserOpenCookieHelp">Open Chrome cookie help</button></div>';
        settingsBody.querySelector('#browserClearCookies').onclick = () => {
          document.cookie.split(';').forEach(item => { const name = item.split('=')[0].trim(); if (name) document.cookie = name+'=; Max-Age=0; path=/; SameSite=Lax'; });
          renderBrowserSettings('privacy');
        };
        settingsBody.querySelector('#browserOpenCookieHelp').onclick = () => window.open('https://support.google.com/chrome/answer/95647?hl=en-GB','_blank','noopener');
      } else {
        const extensions = [
          { key: 'quickLinks', name: 'Quick Links', description: 'Show your pinned websites on the new-tab page.' },
          { key: 'themePacks', name: 'Theme Packs', description: 'Unlock the full set of Nexora Browser colour themes.' },
          { key: 'privacyCentre', name: 'Privacy Centre', description: 'Show cookie information and privacy shortcuts.' }
        ];
        settingsBody.innerHTML = '<div class="browser-extension-list">'+extensions.map(item => '<article><div class="browser-extension-icon">'+glyph('puzzle')+'</div><div><b>'+item.name+'</b><p>'+item.description+'</p><small>Nexora extension · Built-in</small></div><label class="browser-extension-toggle"><input type="checkbox" data-extension="'+item.key+'" '+(browserPrefs.extensions[item.key]?'checked':'')+'> Enabled</label></article>').join('')+'</div><p class="browser-extension-note">These are trusted Nexora Browser extensions for the start page and browser settings. Chrome Web Store extensions and arbitrary third-party scripts are not supported by this embedded browser.</p>';
        settingsBody.querySelectorAll('[data-extension]').forEach(input => input.onchange = () => { browserPrefs.extensions[input.dataset.extension] = input.checked; saveBrowserPrefs(); if (input.dataset.extension === 'themePacks' && !input.checked && ['light','sunset','forest'].includes(browserPrefs.theme)) { browserPrefs.theme = 'ocean'; saveBrowserPrefs(); }
          if (input.dataset.extension === 'quickLinks' || input.dataset.extension === 'themePacks' || input.dataset.extension === 'privacyCentre') renderBrowserSettings('extensions'); });
      }
    }
    function openCurrentInTab() {
      const target = url.value.trim();
      if (!target || !/^https?:\/\//i.test(target)) { status.textContent = 'Open a website first'; return; }
      window.open(target, '_blank', 'noopener');
    }
    root.querySelector('#browserSettingsBtn').onclick = () => { settingsPanel.hidden = false; renderBrowserSettings('general'); };
    root.querySelector('#browserSettingsClose').onclick = () => { settingsPanel.hidden = true; };
    root.querySelectorAll('[data-browser-tab]').forEach(button => button.onclick = () => renderBrowserSettings(button.dataset.browserTab));
    root.querySelector('#browserOpenTab').onclick = openCurrentInTab;
    applyBrowserPrefs();

    function normalize(value) {
      const text = value.trim();
      if (!text) return null;
      if (/^rohanos:\/\//i.test(text)) return text;
      if (/^https?:\/\//i.test(text)) return text;
      if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(text)) return 'https://' + text;
      const engines = { nexora: 'https://search.rohansweb.co.uk/?q=', rohansweb: 'https://search.rohansweb.co.uk/?q=', duckduckgo: 'https://duckduckgo.com/?q=', google: 'https://www.google.com/search?q=', bing: 'https://www.bing.com/search?q=' }; return (engines[browserPrefs.searchEngine] || engines.rohansweb) + encodeURIComponent(text);
    }
    function updateNav() {
      back.disabled = index <= 0;
      forward.disabled = index >= history.length - 1;
    }

    function showHome() {
      frame.hidden = true;
      settingsPanel.hidden = true;
      home.hidden = false;
      url.value = '';
      status.textContent = 'New tab';
      updateNav();
    }

    async function go(value, push = true) {
      const target = normalize(value);
      if (!target) return;
      let aliasHost = '';
      try { aliasHost = new URL(target, location.href).hostname.toLowerCase(); } catch {}
      if (aliasHost === 'search.nex') {
        const parsed = new URL(target, location.href);
        const searchUrl = new URL('https://search.rohansweb.co.uk/');
        const q = parsed.searchParams.get('q');
        if (q) searchUrl.searchParams.set('q', q);
        return go(searchUrl.toString(), push);
      }
      if (aliasHost === 'nexdomain.co.nex') {
        home.hidden = true; frame.hidden = false; settingsPanel.hidden = true;
        url.value = 'https://NexDomain.co.nex/';
        frame.setAttribute('sandbox','allow-scripts allow-forms allow-popups');
        const projects = getProjects();
        const published = projects.filter(project => project.published);
        const rows = published.map(project => '<article class="domain-row"><div><b>'+String(project.name||'Untitled project').replace(/[&<>"]/g,'')+'</b><small>'+String(project.slug||'').replace(/[&<>"]/g,'')+'.nex · '+(project.kind==='site'?'Website':'App')+'</small></div><button data-open-project="'+String(project.id||'').replace(/[^a-zA-Z0-9_-]/g,'')+'">Open in Developer Studio</button></article>').join('');
        frame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>NexDomain</title><style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 90% 0%,#ffe1bd,transparent 32%),linear-gradient(135deg,#fff8ef,#f2f5fb);font:15px Inter,Arial;color:#1d2b40}.wrap{max-width:1000px;margin:auto;padding:42px 28px}.brand{display:flex;align-items:center;gap:12px;font-weight:900;letter-spacing:-.04em}.mark{width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#ff9b50,#e45b22);display:grid;place-items:center;color:#fff;font-size:22px}.hero{margin:28px 0;padding:36px;border-radius:26px;background:linear-gradient(120deg,#172b47,#254c69 65%,#e86e32);color:#fff;box-shadow:0 22px 60px #253e5b28}.eyebrow{font-size:11px;letter-spacing:.18em;font-weight:800;color:#ffd2a8}.hero h1{font-size:clamp(36px,6vw,64px);letter-spacing:-.06em;margin:14px 0}.hero p{color:#e3edf4;line-height:1.7;max-width:650px}.btn,button{border:0;border-radius:11px;background:#ef792f;color:white;padding:12px 16px;font-weight:800;cursor:pointer}.panel{background:#fff;border:1px solid #e6eaf0;border-radius:20px;padding:24px;margin-top:20px;box-shadow:0 12px 34px #253e5b0b}.panel h2{margin:0 0 6px}.muted{color:#748197;line-height:1.6}.domain-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:15px 0;border-bottom:1px solid #edf0f4}.domain-row:last-child{border:0}.domain-row small{display:block;color:#77849a;margin-top:5px}.empty{padding:25px;border:1px dashed #d4dce7;border-radius:14px;color:#718096}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}@media(max-width:600px){.wrap{padding:20px 14px}.hero{padding:25px}.domain-row{align-items:flex-start;flex-direction:column}}
</style></head><body><main class="wrap"><div class="brand"><span class="mark">N</span>NEXDOMAIN</div><section class="hero"><span class="eyebrow">YOUR DOMAINS · YOUR PROJECTS</span><h1>Every project deserves an address.</h1><p>Manage your Nexora project addresses and connect your websites from one place. Create and publish projects in Developer Studio, then open them in Nexora Browser.</p><div class="actions"><button onclick="parent.postMessage('rohanos://app/developer-studio','*')">Open Developer Studio</button></div></section><section class="panel"><h2>Your published addresses</h2><p class="muted">Published websites and apps saved on this device.</p>${rows || '<div class="empty">No published projects yet. Open Developer Studio, create a website or app, and choose Publish to give it a .nex address.</div>'}</section><section class="panel"><h2>How domains work</h2><p class="muted"><b>.nex addresses</b> are internal Nexora Browser addresses. They are not public DNS domains. To connect a public domain you own, use the hosting provider's custom-domain settings and DNS records.</p></section></main><script>document.addEventListener('click',e=>{const b=e.target.closest('[data-open-project]');if(b)parent.postMessage('rohanos://app/developer-studio?project='+encodeURIComponent(b.dataset.openProject),'*')})</script></body></html>`;
        status.textContent = 'NexDomain · Domain manager';
        if (push) { history = history.slice(0, index + 1); history.push('https://nexdomain.co.nex/'); index = history.length - 1; }
        updateNav();
        return;
      }
      if (target.startsWith('rohanos://app/')) {
        window.RohanOS?.openApp(target.slice('rohanos://app/'.length).split(/[?#]/)[0]);
        status.textContent = 'Opening RohanOS app';
        return;
      }
      home.hidden = true;
      frame.hidden = false;
      url.value = target;

      // RohanOS's own Nexora account page needs its real origin so ES modules,
      // Supabase Auth storage and cookies work inside the built-in browser.
      // Keep ordinary external websites in the stricter opaque-origin sandbox.
      let trustedRohanAccountPage = false;
      try {
        const parsedTarget = new URL(target, location.href);
        trustedRohanAccountPage =
          parsedTarget.origin === location.origin &&
          ['/RohansOs/account.html','/RohansOs/nexora.html'].includes(parsedTarget.pathname);
      } catch { /* invalid or non-web URL */ }
      frame.setAttribute(
        'sandbox',
        trustedRohanAccountPage
          ? 'allow-forms allow-scripts allow-popups allow-same-origin'
          : 'allow-forms allow-scripts allow-popups'
      );
      if (target === 'https://rohanos.nex' || target === 'rohanos.nex') {
        frame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nexora — Make it yours</title><style>
*{box-sizing:border-box}body{margin:0;font:15px Inter,ui-sans-serif,system-ui,Arial;color:#eff7ff;background:#07162b;min-height:100vh}.site{max-width:1100px;margin:auto;padding:28px 30px 70px}.nav{display:flex;align-items:center;justify-content:space-between;padding:10px 0 44px}.brand{display:flex;align-items:center;gap:12px;font-weight:800;letter-spacing:-.04em;font-size:20px}.mark{width:38px;height:38px;border-radius:13px;background:linear-gradient(145deg,#7dd3fc,#3579ef 55%,#7557e8);display:grid;place-items:center;box-shadow:0 10px 30px #3288f755}.nav a{color:#dceaff;text-decoration:none;font-size:13px;margin-left:22px}.hero{position:relative;overflow:hidden;padding:58px 48px;border:1px solid #a8d4ff2c;border-radius:30px;background:radial-gradient(circle at 88% 0%,#4b8de955,transparent 40%),linear-gradient(135deg,#16385e,#0d2442 55%,#192b55);box-shadow:0 30px 90px #0005}.eyebrow{font-size:11px;font-weight:800;letter-spacing:.2em;color:#8bd8ff}.hero h1{font-size:clamp(44px,8vw,82px);line-height:.98;letter-spacing:-.075em;max-width:700px;margin:20px 0}.hero p{color:#bdd1e8;line-height:1.8;max-width:610px;font-size:17px}.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:30px}.button{border:1px solid #ffffff2b;border-radius:13px;padding:13px 18px;background:#ffffff10;color:#fff;text-decoration:none;font-weight:750;font-size:13px;cursor:pointer}.button.primary{background:linear-gradient(135deg,#4b9bff,#655de8);border:0;box-shadow:0 10px 28px #3578ed55}.hero-art{position:absolute;right:7%;top:23%;width:180px;height:180px;border-radius:45px;transform:rotate(12deg);border:1px solid #ffffff30;background:linear-gradient(145deg,#ffffff2c,#ffffff08);box-shadow:0 25px 70px #0005;display:grid;place-items:center;font-size:86px;color:#c8e9ff}.section{margin-top:58px}.section-head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:20px}.section h2{font-size:27px;letter-spacing:-.05em;margin:0}.section-head p{color:#91a9c4;margin:7px 0 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:15px}.card{padding:24px;border:1px solid #ffffff20;border-radius:22px;background:linear-gradient(145deg,#ffffff12,#ffffff06);min-height:190px}.card-icon{width:44px;height:44px;border-radius:14px;background:#4b91ec2c;color:#9edcff;display:grid;place-items:center;font-size:22px;margin-bottom:22px}.card h3{margin:0 0 8px;font-size:18px}.card p{color:#9fb5ce;line-height:1.65;font-size:13px;margin:0}.card a{display:inline-block;margin-top:18px;color:#9bd7ff;text-decoration:none;font-weight:750;font-size:13px}.bottom{margin-top:56px;border-top:1px solid #ffffff20;padding-top:22px;color:#829ab5;font-size:12px;display:flex;justify-content:space-between;gap:20px}.bottom b{color:#dcecff}@media(max-width:650px){.site{padding:18px}.nav{padding-bottom:24px}.nav a{margin-left:12px}.hero{padding:38px 25px}.hero-art{opacity:.18;right:-20px;top:18%;width:140px;height:140px}.hero h1{font-size:48px}.bottom{flex-direction:column}}
</style></head><body><main class="site"><nav class="nav"><div class="brand"><span class="mark">N</span>NEXORA</div><div><a href="#studio">Developer Studio</a><a href="#store">App Store</a></div></nav><section class="hero"><div class="hero-art">N</div><span class="eyebrow">A NEW SPACE TO CREATE</span><h1>Your ideas.<br>Your apps.<br>Your Nexora.</h1><p>Build desktop apps and websites with Nexora Developer Studio. Give your projects their own identity, preview them as you work, and share installable app packages with the community.</p><div class="actions"><a class="button primary" href="rohanos://app/developer-studio">Open Developer Studio</a><a class="button" href="rohanos://app/app-store">Explore the App Store</a></div></section><section class="section" id="studio"><div class="section-head"><div><h2>Everything starts with an idea.</h2><p>Tools to make, refine and publish your work.</p></div></div><div class="grid"><article class="card"><div class="card-icon">⌘</div><h3>Developer Studio</h3><p>Write HTML, CSS and JavaScript. Design your app identity, set its icon, favicon, creator and version, and preview desktop or mobile layouts.</p><a href="rohanos://app/developer-studio">Start building →</a></article><article class="card"><div class="card-icon">↗</div><h3>Installable packages</h3><p>Save your finished .nexapp package into RohanOS Downloads and share it through the Nexora App Store.</p><a href="rohanos://app/app-store">Install an app →</a></article><article class="card"><div class="card-icon">⌂</div><h3>Your own Nex address</h3><p>Publish a project to an address such as studio.next and preview it inside Nexora Browser.</p><a href="rohanos://app/developer-studio">Publish a project →</a></article></div></section><section class="section" id="store"><div class="section-head"><div><h2>Made for your desktop.</h2><p>Discover apps and add the ones you love to RohanOS.</p></div></div><div class="grid"><article class="card"><div class="card-icon">▦</div><h3>Nexora App Store</h3><p>Browse published apps or install a .nexapp file you've downloaded from a developer.</p><a href="rohanos://app/app-store">Open App Store →</a></article><article class="card"><div class="card-icon">☁</div><h3>Your cloud workspace</h3><p>Connect your Nexora account from RohanOS Settings to sync projects and source files.</p><a href="rohanos://app/developer-studio">Connect your account →</a></article></div></section><footer class="bottom"><span><b>NEXORA</b> · A RohanOS creation platform</span><span>Built for makers, creators and developers.</span></footer></main><script>document.addEventListener("click",e=>{const a=e.target.closest("a[href^='rohanos://']");if(a){e.preventDefault();parent.postMessage(a.getAttribute("href"),"*")}})</script></body></html>`;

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
          if (!project && (hostname.endsWith('.nex') || hostname.endsWith('.next')) && cloudConfigured()) project = await cloudResolveDomain(hostname);
        } catch { /* external URL */ }
        if (project) { frame.srcdoc = projectDocument(project); status.textContent = project.name + ' · RohanOS .next'; }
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

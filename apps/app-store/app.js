import { glyph } from '../../src/system/icons.js';
import { cloudConfigured, cloudListProjects, cloudAdminListSystemApps } from '../../src/system/cloud.js';
import { getProjects, installProject, getInstalledIds, uninstallProject } from '../../src/system/custom-apps.js';
import { VFS } from '../../src/system/fs.js';
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const appStoreApp = {
  id: 'app-store', name: 'App Store', icon: 'store', width: 1000, height: 680,
  render(root, api) {
    let online = [], filter = 'all';
    root.innerHTML = `
      <div class="market-app">
        <header class="market-hero"><div><span class="market-eyebrow">NEXORA MARKETPLACE</span><h1>Good apps. Great ideas.</h1><p>Discover desktop apps made by the Nexora community.</p><div class="market-hero-actions"><button class="btn primary" id="marketInstallInternal">${glyph('folder')}Install from RohanOS Downloads</button><button class="btn" id="marketInstallFile">${glyph('upload')}Import from this device</button><button class="btn" id="marketRefresh">${glyph('refresh')}Refresh store</button><input id="marketPackageFile" type="file" accept=".nexapp,application/vnd.nexora.app+json,application/json" hidden></div></div><div class="market-hero-mark">${glyph('store')}</div></header>
        <div class="market-toolbar"><div class="market-tabs"><button class="market-tab active" data-filter="all">Discover</button><button class="market-tab" data-filter="installed">Installed</button><button class="market-tab" data-filter="apps">My apps</button></div></div>
        <div class="market-grid" id="marketGrid"></div><div class="market-foot" id="marketFoot">Choose a downloaded .nexapp file to install an app.</div>
      </div><div class="dev-modal-layer" id="marketInstaller" hidden></div>`;
    const grid = root.querySelector('#marketGrid'), installer = root.querySelector('#marketInstaller'), fileInput = root.querySelector('#marketPackageFile');
    const installed = () => new Set(getInstalledIds());
    function render() {
      const local = getProjects().filter(p => p.kind === 'app');
      let list = [...local];
      online.forEach(p => { if (!list.some(item => item.id === p.id || item.cloudId === p.id)) list.push({ ...p, id: p.id, cloudId: p.id }); });
      if (filter === 'installed') list = list.filter(p => installed().has(p.id));
      if (filter === 'apps') list = local;
      grid.innerHTML = list.length ? list.map(p => {
        const isInstalled = installed().has(p.id);
        const icon = p.metadata?.iconUrl ? '<img src="'+esc(p.metadata.iconUrl)+'" alt="">' : glyph('developer');
        return '<article class="market-card"><div class="market-card-icon">'+icon+'</div><div class="market-card-copy"><b>'+esc(p.name)+'</b><small>'+esc(p.metadata?.description || 'A Nexora desktop app')+'</small><span>By '+esc(p.metadata?.creator || 'Independent developer')+' · '+esc(p.metadata?.version || '1.0.0')+'</span></div><button class="btn small '+(isInstalled ? '' : 'primary')+'" data-install="'+esc(p.id)+'">'+(isInstalled ? 'Uninstall' : 'Download')+'</button></article>';
      }).join('') : '<div class="market-empty"><b>Nothing here yet</b><span>Download a .nexapp package or create an app in Developer Studio.</span></div>';
      root.querySelectorAll('[data-install]').forEach(button => button.onclick = () => {
        const item = list.find(p => p.id === button.dataset.install); if (!item) return;
        if (installed().has(item.id)) {
          uninstallProject(item.id); api.toast('App uninstalled'); render(); return;
        }
        const pack = {
          format: 'nexora-app', packageVersion: 1, name: item.name,
          slug: item.slug, kind: 'app', metadata: item.metadata || {},
          files: item.files || {}, publisher: item.metadata?.creator || 'Independent developer',
          createdWith: 'Nexora Developer Studio'
        };
        const filename = String(item.name || 'nexora-app').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') + '.nexapp';
        VFS.create('downloads', { name: filename, type: 'file', kind: 'package', content: JSON.stringify(pack, null, 2) });
        api.toast(item.name + ' saved to RohanOS Downloads. Review its permissions to install.');
        showInstaller(pack);
      });
      root.querySelector('#marketFoot').textContent = cloudConfigured() ? 'Connected to the Nexora app catalogue. Downloaded packages can also be installed offline.' : 'Install a .nexapp package from your device, or connect to the Nexora cloud catalogue.';
    }
    function showInstaller(pack) {
      installer.hidden = false;
      const meta = pack.metadata || {};
      const permissions = [meta.permissions?.files ? 'RohanOS files' : '', meta.permissions?.account ? 'Nexora account profile' : ''].filter(Boolean).join(', ') || 'No special access';
      const icon = meta.iconUrl ? '<img src="'+esc(meta.iconUrl)+'" alt="">' : glyph('developer');
      installer.innerHTML = '<div class="dev-modal-backdrop"></div><div class="dev-modal dev-package-wizard"><div class="package-step">NEXORA SETUP · STEP 1 OF 2</div><div class="package-app-icon">'+icon+'</div><h2>Install '+esc(pack.name || 'this app')+'?</h2><p>'+esc(meta.description || 'This app was packaged with Nexora Developer Studio.')+'</p><div class="package-details"><span>Publisher</span><b>'+esc(meta.creator || pack.publisher || 'Independent developer')+'</b><span>Version</span><b>'+esc(meta.version || '1.0.0')+'</b><span>Package</span><b>.nexapp</b><span>Permissions</span><b>'+esc(permissions)+'</b></div><div class="dev-modal-actions"><button class="btn" id="packageCancel">Cancel</button><button class="btn primary" id="packageNext">Continue setup</button></div></div>';
      const close = () => { installer.hidden = true; };
      installer.querySelector('.dev-modal-backdrop').onclick = close;
      installer.querySelector('#packageCancel').onclick = close;
      installer.querySelector('#packageNext').onclick = () => {
        installer.querySelector('.package-step').textContent = 'NEXORA SETUP · STEP 2 OF 2';
        installer.querySelector('h2').textContent = 'Ready to install';
        installer.querySelector('p').textContent = 'Nexora will add this app to your desktop and Start menu. You can remove it later from the App Store.';
        installer.querySelector('#packageNext').textContent = 'Install app';
        installer.querySelector('#packageNext').onclick = () => {
          const project = {
            id: 'package-' + crypto.randomUUID(), name: pack.name || 'Nexora app',
            slug: String(pack.slug || pack.name || 'nexora-app').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,42) || 'nexora-app',
            kind: 'app', files: pack.files || {}, metadata: pack.metadata || {},
            published: false, installedFromPackage: true, updatedAt: Date.now()
          };
          installProject(project); close(); api.toast(project.name + ' installed successfully'); render();
        };
      };
    }
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0]; fileInput.value = ''; if (!file) return;
      try {
        const pack = JSON.parse(await file.text());
        if (pack.format !== 'nexora-app' || pack.packageVersion !== 1 || !pack.files || typeof pack.files.html !== 'string') throw new Error('This is not a valid Nexora app package.');
        showInstaller(pack);
      } catch (error) { api.toast(error.message || 'Could not open this app package.'); }
    };
    root.querySelector('#marketInstallFile').onclick = () => fileInput.click();
    root.querySelector('#marketInstallInternal').onclick = () => {
      const packages = VFS.children('downloads').filter(item => item.type === 'file' && item.kind === 'package');
      installer.hidden = false;
      installer.innerHTML = '<div class="dev-modal-backdrop"></div><div class="dev-modal dev-package-wizard"><div class="package-step">ROHANOS DOWNLOADS</div><h2>Choose an app package</h2><p>Packages saved inside your RohanOS PC appear here.</p><div class="internal-package-list">'+(packages.map(item => '<button class="picker-row" data-package-file="'+esc(item.id)+'">'+glyph('file')+'<span><b>'+esc(item.name)+'</b><small>Saved in Downloads</small></span></button>').join('') || '<p>No .nexapp packages in Downloads yet.</p>')+'</div><div class="dev-modal-actions"><button class="btn" id="internalPackageClose">Close</button></div></div>';
      const close = () => { installer.hidden = true; };
      installer.querySelector('.dev-modal-backdrop').onclick = close;
      installer.querySelector('#internalPackageClose').onclick = close;
      installer.querySelectorAll('[data-package-file]').forEach(button => button.onclick = () => {
        try {
          const file = VFS.get(button.dataset.packageFile);
          const pack = JSON.parse(file?.content || '{}');
          if (pack.format !== 'nexora-app' || pack.packageVersion !== 1 || !pack.files || typeof pack.files.html !== 'string') throw new Error('This is not a valid Nexora app package.');
          showInstaller(pack);
        } catch (error) { api.toast(error.message || 'Could not open this app package.'); }
      });
    };
    root.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => {
      filter = button.dataset.filter;
      root.querySelectorAll('[data-filter]').forEach(tab => tab.classList.toggle('active', tab === button));
      render();
    });
    async function refresh() {
      if (!cloudConfigured()) { render(); return; }
      try { const [published, defaults] = await Promise.all([cloudListProjects({ store: true }), cloudAdminListSystemApps()]); online = [...published, ...defaults.filter(item => item.enabled !== false).map(item => ({ id: 'system-' + item.id, name: item.name, slug: item.id, kind: 'app', files: item.package || {}, metadata: { description: item.description, creator: 'Nexora', iconUrl: item.icon_url, permissions: item.package?.permissions || {} }, published: true, systemDefault: true }))]; render(); }
      catch (error) { root.querySelector('#marketFoot').textContent = error.message; render(); }
    }
    root.querySelector('#marketRefresh').onclick = refresh;
    document.addEventListener('rohanos:apps', render);
    api.onClose(() => document.removeEventListener('rohanos:apps', render));
    const launchPackageId = api.options?.packageFileId;
    if (launchPackageId) {
      const saved = VFS.get(launchPackageId);
      if (saved?.kind === 'package') {
        try {
          const pack = JSON.parse(saved.content || '{}');
          if (pack.format !== 'nexora-app' || pack.packageVersion !== 1 || !pack.files || typeof pack.files.html !== 'string') throw new Error('This is not a valid Nexora app package.');
          showInstaller(pack);
        } catch (error) { api.toast(error.message || 'Could not open this app package.'); }
      }
    }
    render(); refresh();
  }
};

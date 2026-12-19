import { glyph } from '../../src/system/icons.js';
import { cloudConfigured, cloudListProjects } from '../../src/system/cloud.js';
import { getProjects, installProject, getInstalledIds, uninstallProject } from '../../src/system/custom-apps.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const appStoreApp = {
  id: 'app-store', name: 'App Store', icon: 'store', width: 1000, height: 680,
  render(root, api) {
    let online = [];
    let filter = 'all';
    root.innerHTML = `
      <div class="market-app">
        <header class="market-hero"><div><span class="market-eyebrow">ROHANOS MARKETPLACE</span><h1>Find your next favourite app.</h1><p>Discover apps made for your RohanOS desktop.</p></div><div class="market-hero-mark">${glyph('store')}</div></header>
        <div class="market-toolbar"><div class="market-tabs"><button class="market-tab active" data-filter="all">Discover</button><button class="market-tab" data-filter="installed">Installed</button><button class="market-tab" data-filter="apps">My apps</button></div><button class="btn small" id="marketRefresh">${glyph('refresh')}Refresh</button></div>
        <div class="market-grid" id="marketGrid"></div>
        <div class="market-foot" id="marketFoot">Your installed apps stay on this device. Sign in to sync them.</div>
      </div>`;
    const grid = root.querySelector('#marketGrid');
    const installed = () => new Set(getInstalledIds());
    function render() {
      const local = getProjects().filter(p => p.kind === 'app');
      let list = [...local];
      online.forEach(p => { if (!list.some(item => item.id === p.id || item.cloudId === p.id)) list.push({ ...p, id: p.id, cloudId: p.id, files: p.files }); });
      if (filter === 'installed') list = list.filter(p => installed().has(p.id));
      if (filter === 'apps') list = local;
      grid.innerHTML = list.length ? list.map(p => {
        const isInstalled = installed().has(p.id);
        return `<article class="market-card"><div class="market-card-icon">${glyph('developer')}</div><div class="market-card-copy"><b>${esc(p.name)}</b><small>${esc(p.description || 'A RohanOS app')}</small><span>${p.published ? 'Published app' : 'Your project'}</span></div><button class="btn small ${isInstalled ? '' : 'primary'}" data-install="${esc(p.id)}" data-cloud="${p.cloudId ? '1':'0'}">${isInstalled ? 'Uninstall' : 'Install'}</button></article>`;
      }).join('') : '<div class="market-empty"><b>Nothing here yet</b><span>Browse published apps or create your own in Developer Studio.</span></div>';
      root.querySelectorAll('[data-install]').forEach(button => button.onclick = () => {
        const item = list.find(p => p.id === button.dataset.install);
        if (!item) return;
        if (installed().has(item.id)) { uninstallProject(item.id); api.toast('App uninstalled'); }
        else { installProject(item); api.toast(item.name + ' added to your desktop'); }
        render();
      });
      root.querySelector('#marketFoot').textContent = cloudConfigured() ? 'Connected to the RohanOS app catalogue.' : 'Connect Supabase in Developer Studio to browse the shared app catalogue.';
    }
    async function refresh() {
      if (!cloudConfigured()) { render(); return; }
      try { online = await cloudListProjects({ store: true }); render(); }
      catch (error) { root.querySelector('#marketFoot').textContent = error.message; render(); }
    }
    root.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => {
      filter = button.dataset.filter;
      root.querySelectorAll('[data-filter]').forEach(tab => tab.classList.toggle('active', tab === button));
      render();
    });
    root.querySelector('#marketRefresh').onclick = refresh;
    document.addEventListener('rohanos:apps', render);
    api.onClose(() => document.removeEventListener('rohanos:apps', render));
    render(); refresh();
  }
};

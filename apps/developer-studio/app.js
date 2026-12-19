import { glyph } from '../../src/system/icons.js';
import { cloudConfigured, getCloudClient, cloudSignIn, cloudSignOut, cloudSaveProject, cloudListProjects, cloudClaimDomain, getCloudConfig, saveCloudConfig, cloudUser } from '../../src/system/cloud.js';
import { getProjects, saveProject, projectDocument } from '../../src/system/custom-apps.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const slugify = value => String(value || 'my-project').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,42) || 'my-project';
const starter = { html: '<main class="welcome"><span class="eyebrow">MADE WITH ROHANOS</span><h1>Hello, world.</h1><p>Your next great idea starts here.</p><button id="hello">Try me</button></main>', css: 'body{min-height:100vh;display:grid;place-items:center;background:linear-gradient(135deg,#e9f4ff,#d9d8ff);font-family:Inter,Arial,sans-serif;color:#152b48}.welcome{max-width:620px;padding:48px;border:1px solid #fff;border-radius:28px;background:#ffffffb8;box-shadow:0 24px 70px #34508025}.eyebrow{font-size:11px;letter-spacing:.16em;color:#4d75b9;font-weight:800}h1{font-size:48px;letter-spacing:-.05em;margin:12px 0}p{color:#63738c}button{border:0;border-radius:12px;background:#326fe8;color:white;padding:12px 20px;font-weight:700;cursor:pointer}', js: "document.querySelector('#hello')?.addEventListener('click',event=>{event.currentTarget.textContent='It works!';})" };
export const developerStudioApp = {
  id: 'developer-studio', name: 'Developer Studio', icon: 'developer', width: 1180, height: 760,
  render(root, api) {
    let projects = getProjects();
    let active = null;
    let file = 'html';
    let previewMode = 'desktop';
    root.innerHTML = `
      <div class="devstudio">
        <aside class="dev-sidebar"><div class="dev-brand">${glyph('developer')}<div><b>Developer Studio</b><small>Build for RohanOS</small></div></div><button class="dev-new" id="devNew">${glyph('plus')}New project</button><div class="dev-side-label">YOUR PROJECTS</div><div id="devProjectList" class="dev-project-list"></div><div class="dev-sidebar-bottom"><button class="dev-side-action" id="devSettings">${glyph('gear')}Cloud & domains</button><a href="https://www.rohansweb.co.uk" target="_blank" rel="noopener">Rohan's Web</a></div></aside>
        <section class="dev-main"><header class="dev-top"><div><span class="dev-breadcrumb">WORKSPACE /</span><b id="devProjectName">Welcome</b></div><div class="dev-actions"><span id="devSaveState" class="dev-save-state">Local workspace</span><button class="btn small" id="devDetails" disabled>App details</button><button class="btn small" id="devInstall" disabled>${glyph('download')}Download package</button><button class="btn small primary" id="devSave">${glyph('save')}Save</button><button class="btn small" id="devPublish">Publish</button></div></header>
        <div class="dev-workspace" id="devWorkspace"><div class="dev-welcome"><div class="dev-welcome-icon">${glyph('code')}</div><h2>Make something brilliant.</h2><p>Create a website or a desktop app, then preview it as you build.</p><button class="btn primary" id="devStart">Create a project</button></div></div>
        <div class="dev-status"><span>HTML · CSS · JavaScript</span><span id="devDomainStatus">Your projects are private until published.</span></div></section>
      </div>
      <div class="dev-modal-layer" id="devModal" hidden></div>`;
    const list = root.querySelector('#devProjectList');
    const workspace = root.querySelector('#devWorkspace');
    const modal = root.querySelector('#devModal');
    function refreshList() {
      projects = getProjects();
      list.innerHTML = projects.map(p => `<button class="dev-project-item ${active?.id === p.id ? 'active':''}" data-project="${esc(p.id)}"><span class="dev-project-dot ${p.kind}"></span><span><b>${esc(p.name)}</b><small>${p.kind === 'site' ? 'Website' : 'Desktop app'}</small></span></button>`).join('') || '<div class="dev-no-projects">Your projects will appear here.</div>';
      list.querySelectorAll('[data-project]').forEach(button => button.onclick = () => openProject(button.dataset.project));
    }
    function projectMarkup() {
      return `<div class="dev-editor"><div class="dev-editor-head"><div class="dev-file-tabs"><button data-file="html" class="${file==='html'?'active':''}">index.html</button><button data-file="css" class="${file==='css'?'active':''}">styles.css</button><button data-file="js" class="${file==='js'?'active':''}">app.js</button></div><div class="dev-editor-tools"><button class="tool-btn" id="devRun">${glyph('refresh')}Run</button></div></div><textarea id="devCode" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><div class="dev-editor-foot"><span id="devLineCount">1 line</span><span>Saved in this browser</span></div></div><div class="dev-preview"><div class="dev-preview-head"><b>Live preview</b><div><button class="tool-btn ${previewMode==='desktop'?'active':''}" data-preview="desktop">Desktop</button><button class="tool-btn ${previewMode==='mobile'?'active':''}" data-preview="mobile">Mobile</button></div></div><div class="dev-preview-stage"><iframe id="devPreview" title="Project preview" sandbox="allow-scripts"></iframe></div></div>`;
    }
    function renderWorkspace() {
      if (!active) { workspace.innerHTML = '<div class="dev-welcome"><div class="dev-welcome-icon">'+glyph('code')+'</div><h2>Make something brilliant.</h2><p>Create a website or a desktop app, then preview it as you build.</p><button class="btn primary" id="devStart">Create a project</button></div>'; root.querySelector('#devStart').onclick = newProject; return; }
      workspace.innerHTML = projectMarkup();
      root.querySelector('#devProjectName').textContent = active.name;
      root.querySelector('#devInstall').disabled = active.kind !== 'app';
      root.querySelector('#devDetails').disabled = false;
      root.querySelector('#devDomainStatus').textContent = active.published ? active.slug + '.rohanos.nex' : 'Your project is private until published.';
      const editor = root.querySelector('#devCode');
      editor.value = active.files[file] || '';
      editor.oninput = () => {
        active.files[file] = editor.value;
        root.querySelector('#devLineCount').textContent = (editor.value.split('\n').length) + ' lines';
        root.querySelector('#devSaveState').textContent = 'Unsaved changes';
      };
      root.querySelectorAll('[data-file]').forEach(button => button.onclick = () => {
        active.files[file] = editor.value;
        file = button.dataset.file;
        renderWorkspace();
      });
      root.querySelectorAll('[data-preview]').forEach(button => button.onclick = () => {
        active.files[file] = editor.value;
        previewMode = button.dataset.preview;
        updatePreview();
        root.querySelectorAll('[data-preview]').forEach(b => b.classList.toggle('active', b === button));
      });
      root.querySelector('#devRun').onclick = () => { active.files[file] = editor.value; updatePreview(); };
      editor.addEventListener('keydown', event => {
        if (event.key === 'Tab') { event.preventDefault(); const start=editor.selectionStart; editor.setRangeText('  ',start,editor.selectionEnd,'end'); editor.dispatchEvent(new Event('input')); }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='s') { event.preventDefault(); saveCurrent(); }
      });
      updatePreview();
    }
    function updatePreview() {
      if (!active) return;
      const frame = root.querySelector('#devPreview');
      if (!frame) return;
      frame.srcdoc = projectDocument(active);
      frame.parentElement.classList.toggle('mobile', previewMode === 'mobile');
    }
    function openProject(id) {
      active = projects.find(p => p.id === id) || getProjects().find(p => p.id === id);
      if (!active) return;
      active = JSON.parse(JSON.stringify(active));
      file = 'html'; renderWorkspace(); refreshList();
    }
    function newProject() {
      modal.hidden = false;
      modal.innerHTML = `<div class="dev-modal-backdrop"></div><div class="dev-modal"><h2>Start a new project</h2><p>Choose what you want to create.</p><label>Project name<input id="devName" value="My first project" maxlength="48"></label><label>Project type<select id="devKind"><option value="site">Website</option><option value="app">RohanOS desktop app</option></select></label><div class="dev-modal-actions"><button class="btn" id="devCancel">Cancel</button><button class="btn primary" id="devCreate">Create project</button></div></div>`;
      const close = () => { modal.hidden = true; };
      modal.querySelector('.dev-modal-backdrop').onclick = close;
      modal.querySelector('#devCancel').onclick = close;
      modal.querySelector('#devCreate').onclick = () => {
        const name = modal.querySelector('#devName').value.trim() || 'My project';
        const kind = modal.querySelector('#devKind').value;
        active = { id: 'p-' + crypto.randomUUID(), name, kind, slug: slugify(name), published: false, files: { ...starter }, metadata: { creator: '', description: '', version: '1.0.0', iconUrl: '', faviconUrl: '' }, updatedAt: Date.now() };
        saveProject(active); close(); renderWorkspace(); refreshList();
      };
    }
    function saveCurrent() {
      if (!active) return;
      const editor = root.querySelector('#devCode');
      if (editor) active.files[file] = editor.value;
      active.slug = slugify(active.slug || active.name);
      active.updatedAt = Date.now();
      saveProject(active);
      root.querySelector('#devSaveState').textContent = 'Saved locally';
      refreshList();
      api.toast('Project saved');
    }
    async function syncCloud() {
      if (!active) return;
      saveCurrent();
      if (!cloudConfigured()) {
        root.querySelector('#devSaveState').textContent = 'Saved locally';
        api.toast('Saved on this device. Connect Supabase to sync across devices.');
        return;
      }
      try {
        const record = await cloudSaveProject(active);
        active.cloudId = record.id;
        saveProject(active);
        root.querySelector('#devSaveState').textContent = 'Synced to Supabase';
        api.toast('Project synced to your account');
      } catch (error) { api.toast(error.message); }
    }
    async function publish() {
      if (!active) return;
      const suggested = slugify(active.slug || active.name);
      modal.hidden = false;
      modal.innerHTML = `<div class="dev-modal-backdrop"></div><div class="dev-modal"><h2>Publish your project</h2><p>Choose its RohanOS address. Anyone with the address can view a published website or app listing.</p><label>RohanOS domain<input id="devDomainInput" value="${esc(suggested)}" maxlength="42"></label><div class="dev-cloud-note"><b id="devDomainPreview">${esc(suggested)}.rohanos.nex</b><br>RohanOS internal domain · not a public DNS domain</div><div class="dev-modal-actions"><button class="btn" id="devPublishCancel">Cancel</button><button class="btn primary" id="devPublishConfirm">Publish</button></div></div>`;
      const close = () => { modal.hidden = true; };
      modal.querySelector('.dev-modal-backdrop').onclick = close;
      modal.querySelector('#devPublishCancel').onclick = close;
      const domainInput = modal.querySelector('#devDomainInput');
      domainInput.oninput = () => { modal.querySelector('#devDomainPreview').textContent = slugify(domainInput.value) + '.rohanos.nex'; };
      modal.querySelector('#devPublishConfirm').onclick = async () => {
        const slug = slugify(domainInput.value);
        if (slug === 'rohanos') { api.toast('That domain is reserved for the RohanOS portal.'); return; }
        close();
        saveCurrent();
        active.slug = slug;
        active.published = true;
        saveProject(active);
        try {
          if (cloudConfigured()) {
            const record = await cloudSaveProject(active);
            active.cloudId = record.id;
            await cloudClaimDomain(record.id, slug + '.rohanos.nex');
            saveProject(active);
            api.toast('Published to ' + slug + '.rohanos.nex');
          } else { api.toast('Published on this device at ' + slug + '.rohanos.nex. Connect Supabase to share it.'); }
          renderWorkspace();
        } catch (error) { active.published = false; saveProject(active); api.toast(error.message); }
      };
    }
    async function pullCloudProjects() {
      if (!cloudConfigured()) return;
      try {
        const rows = await cloudListProjects();
        const local = getProjects();
        rows.forEach(row => {
          const existing = local.find(project => project.cloudId === row.id);
          const remote = { id: existing?.id || row.id, cloudId: row.id, name: row.name, slug: row.slug, kind: row.kind, files: row.files || {}, metadata: row.metadata || {}, published: !!row.published, updatedAt: Date.parse(row.updated_at || '') || Date.now() };
          if (!existing || (existing.updatedAt || 0) < remote.updatedAt) saveProject(remote);
        });
        projects = getProjects();
        refreshList();
        if (active) { const latest = projects.find(project => project.id === active.id); if (latest) active = JSON.parse(JSON.stringify(latest)); renderWorkspace(); }
      } catch (error) { if (!/sign in/i.test(error.message || '')) api.toast('Cloud sync: ' + error.message); }
    }
    async function cloudSettings() {
      const config = getCloudConfig();
      modal.hidden = false;
      modal.innerHTML = `<div class="dev-modal-backdrop"></div><div class="dev-modal dev-cloud-modal"><h2>Cloud, account & domains</h2><p>Connect a Supabase project to sync your apps and websites between devices.</p><label>Supabase project URL<input id="supabaseUrl" placeholder="https://your-project.supabase.co" value="${esc(config.url || '')}"></label><label>Supabase anon / publishable key<input id="supabaseKey" placeholder="sb_publishable_… or anon key" value="${esc(config.key || '')}"></label><div class="dev-cloud-actions"><button class="btn" id="devSaveConfig">Save connection</button><button class="btn" id="devAccount">Sign in / create account</button><button class="btn" id="devLogout">Sign out</button></div><div class="dev-cloud-note">Run the SQL in <b>supabase/schema.sql</b> in your Supabase SQL Editor. Never put a service-role key here.</div><div class="dev-auth-row"><input id="devEmail" type="email" placeholder="Email"><input id="devPassword" type="password" placeholder="Password"><button class="btn primary" id="devSignIn">Sign in</button><button class="btn" id="devSignUp">Create account</button></div><div class="dev-modal-actions"><button class="btn" id="devClose">Close</button></div></div>`;
      modal.querySelector('.dev-modal-backdrop').onclick = () => { modal.hidden = true; };
      modal.querySelector('#devClose').onclick = () => { modal.hidden = true; };
      modal.querySelector('#devSaveConfig').onclick = () => { saveCloudConfig(modal.querySelector('#supabaseUrl').value, modal.querySelector('#supabaseKey').value); api.toast('Supabase connection saved'); };
      modal.querySelector('#devSignIn').onclick = async () => { try { await cloudSignIn(modal.querySelector('#devEmail').value, modal.querySelector('#devPassword').value); api.toast('Signed in'); pullCloudProjects(); } catch(e) { api.toast(e.message); } };
      modal.querySelector('#devSignUp').onclick = async () => { try { await cloudSignIn(modal.querySelector('#devEmail').value, modal.querySelector('#devPassword').value, true); api.toast('Account created. Check your email if confirmation is enabled.'); pullCloudProjects(); } catch(e) { api.toast(e.message); } };
      modal.querySelector('#devAccount').onclick = async () => { try { const user = await cloudUser(); api.toast(user ? 'Signed in as '+user.email : 'Enter your email and password below.'); } catch(e) { api.toast(e.message); } };
      modal.querySelector('#devLogout').onclick = async () => { try { await cloudSignOut(); api.toast('Signed out'); } catch(e) { api.toast(e.message); } };
    }
    function editDetails() {
      if (!active) return;
      const meta = active.metadata || {};
      modal.hidden = false;
      modal.innerHTML = '<div class="dev-modal-backdrop"></div><div class="dev-modal dev-details-modal"><h2>App identity & appearance</h2><p>Set the details people see in Nexora Browser, the App Store and the installer.</p><label>Display name<input id="metaName" value="' + esc(active.name) + '" maxlength="48"></label><label>Made by<input id="metaCreator" value="' + esc(meta.creator || '') + '" placeholder="Your name or studio"></label><label>Description<input id="metaDescription" value="' + esc(meta.description || '') + '" maxlength="150" placeholder="What does your app do?"></label><div class="dev-meta-grid"><label>Version<input id="metaVersion" value="' + esc(meta.version || '1.0.0') + '" placeholder="1.0.0"></label><label>App icon image URL<input id="metaIcon" value="' + esc(meta.iconUrl || '') + '" placeholder="https://…/icon.png"></label><label>Or upload app icon<input id="metaIconFile" type="file" accept="image/*"></label></div><label>Website favicon URL<input id="metaFavicon" value="' + esc(meta.faviconUrl || '') + '" placeholder="https://…/favicon.ico"></label><label>Or upload favicon<input id="metaFaviconFile" type="file" accept="image/*"></label><div class="dev-cloud-note">Use square PNG, SVG or ICO artwork for the app icon. The favicon is used by the website preview and published page.</div><div class="dev-meta-permissions"><b>App permissions</b><label><input id="metaFilesAccess" type="checkbox" '+(meta.permissions?.files ? 'checked' : '')+'> Access the user's RohanOS files</label><label><input id="metaAccountAccess" type="checkbox" '+(meta.permissions?.account ? 'checked' : '')+'> Access the signed-in Nexora account profile</label><small>Users should only install apps whose permissions they trust.</small></div><div class="dev-modal-actions"><button class="btn" id="metaCancel">Cancel</button><button class="btn primary" id="metaSave">Save details</button></div></div>';
      const close = () => { modal.hidden = true; };
      const loadImageFile = (inputId, targetId) => {
        modal.querySelector('#' + inputId).onchange = event => {
          const image = event.target.files?.[0];
          if (!image) return;
          if (!image.type.startsWith('image/') || image.size > 450000) {
            api.toast('Choose an image smaller than 450 KB.');
            event.target.value = '';
            return;
          }
          const reader = new FileReader();
          reader.onload = () => { modal.querySelector('#' + targetId).value = String(reader.result || ''); };
          reader.onerror = () => api.toast('Could not read that image.');
          reader.readAsDataURL(image);
        };
      };
      loadImageFile('metaIconFile', 'metaIcon');
      loadImageFile('metaFaviconFile', 'metaFavicon');
      modal.querySelector('.dev-modal-backdrop').onclick = close;
      modal.querySelector('#metaCancel').onclick = close;
      modal.querySelector('#metaSave').onclick = () => {
        active.name = modal.querySelector('#metaName').value.trim() || active.name;
        active.metadata = {
          creator: modal.querySelector('#metaCreator').value.trim(),
          description: modal.querySelector('#metaDescription').value.trim(),
          version: modal.querySelector('#metaVersion').value.trim() || '1.0.0',
          iconUrl: modal.querySelector('#metaIcon').value.trim(),
          faviconUrl: modal.querySelector('#metaFavicon').value.trim(),
          permissions: {
            files: modal.querySelector('#metaFilesAccess').checked,
            account: modal.querySelector('#metaAccountAccess').checked
          }
        };
        saveProject(active); close(); renderWorkspace(); refreshList();
        root.querySelector('#devSaveState').textContent = 'Details saved locally';
      };
    }
    function downloadPackage() {
      if (!active || active.kind !== 'app') return;
      const editor = root.querySelector('#devCode');
      if (editor) active.files[file] = editor.value;
      const pack = {
        format: 'nexora-app', packageVersion: 1, name: active.name,
        slug: active.slug, kind: 'app', metadata: active.metadata || {},
        files: active.files || {}, publisher: (active.metadata || {}).creator || 'Independent developer',
        createdWith: 'Nexora Developer Studio'
      };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/vnd.nexora.app+json' });
      const link = document.createElement('a'), href = URL.createObjectURL(blob);
      link.href = href; link.download = slugify(active.name) + '.nexapp';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1500);
      saveCurrent(); api.toast('Nexora app package downloaded');
    }
    root.querySelector('#devNew').onclick = newProject;
    root.querySelector('#devStart').onclick = newProject;
    root.querySelector('#devSettings').onclick = cloudSettings;
    root.querySelector('#devSave').onclick = syncCloud;
    root.querySelector('#devDetails').onclick = editDetails;
    root.querySelector('#devPublish').onclick = publish;
    root.querySelector('#devInstall').onclick = downloadPackage;
    refreshList();
    pullCloudProjects();
    api.onClose(() => {});
  }
};

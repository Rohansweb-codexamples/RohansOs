import { glyph } from '../../src/system/icons.js';
import { cloudGetProfile, cloudAdminListProfiles, cloudAdminListSystemApps, cloudAdminSaveSystemApp, cloudAdminSavePage, cloudGetPage } from '../../src/system/cloud.js';
import { projectDocument } from '../../src/system/custom-apps.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const starterHtml = '<main><h1>Welcome to Nexora</h1><p>Your app starts here.</p></main>';
export const adminStudioApp = {
  id: 'admin-studio', name: 'Admin Studio', icon: 'shield', width: 1120, height: 740,
  render(root, api) {
    root.innerHTML = `
      <div class="admin-studio">
        <aside class="admin-sidebar"><div class="admin-brand">${glyph('shield')}<div><b>Nexora Admin</b><small>System control centre</small></div></div>
          <button class="admin-tab active" data-tab="overview">${glyph('dashboard')}Overview</button>
          <button class="admin-tab" data-tab="apps">${glyph('apps')}Default apps</button>
          <button class="admin-tab" data-tab="pages">${glyph('globe')}Web pages</button>
          <button class="admin-tab" data-tab="users">${glyph('users')}Accounts</button>
          <div class="admin-side-foot">Administrator workspace</div>
        </aside>
        <section class="admin-main"><header class="admin-header"><div><span>NEXORA / ADMIN</span><h1 id="adminTitle">Overview</h1></div><button class="btn small" id="adminRefresh">${glyph('refresh')}Refresh</button></header><div id="adminContent" class="admin-content"><div class="admin-loading">Checking administrator access…</div></div></section>
      </div>`;
    const content = root.querySelector('#adminContent');
    let tab = 'overview', profile = null;
    const setError = error => { content.innerHTML = '<div class="admin-error"><b>Could not load this section</b><p>'+esc(error.message || error)+'</p><small>Check that the latest Supabase schema has been run and this Nexora account has the admin role.</small></div>'; };
    async function access() {
      profile = await cloudGetProfile();
      if (!profile || profile.role !== 'admin') {
        content.innerHTML = '<div class="admin-denied"><div class="admin-denied-icon">'+glyph('lock')+'</div><h2>Administrator access required</h2><p>Sign in with your Nexora administrator account. New accounts are regular users until an administrator promotes them in Supabase.</p></div>';
        root.querySelectorAll('[data-tab]').forEach(b => b.disabled = true);
        return false;
      }
      root.querySelectorAll('[data-tab]').forEach(b => b.disabled = false);
      return true;
    }
    function overview() {
      content.innerHTML = '<div class="admin-welcome"><span>WELCOME BACK</span><h2>Manage the Nexora experience.</h2><p>Create the apps that come with RohanOS, customise public pages and manage Nexora accounts.</p></div><div class="admin-stat-grid"><article><b>Default apps</b><strong id="adminAppCount">—</strong><small>System catalogue</small></article><article><b>Nexora accounts</b><strong id="adminUserCount">—</strong><small>Registered profiles</small></article><article><b>Custom pages</b><strong id="adminPageCount">—</strong><small>Website content</small></article></div><p class="admin-note">Changes saved here are stored in Supabase and shared across RohanOS installations.</p>';
      Promise.all([cloudAdminListSystemApps(),cloudAdminListProfiles()]).then(([apps,users])=>{const a=root.querySelector('#adminAppCount'),u=root.querySelector('#adminUserCount');if(a)a.textContent=apps.length;if(u)u.textContent=users.length;}).catch(()=>{});
    }
    async function apps() {
      const rows = await cloudAdminListSystemApps();
      content.innerHTML = '<div class="admin-section-head"><div><h2>Default system apps</h2><p>Publish apps that should be available to every RohanOS user.</p></div><button class="btn primary" id="adminNewApp">'+glyph('plus')+'Create app</button></div><div class="admin-list">'+(rows.map(x=>'<article><div class="admin-list-icon">'+(x.icon_url?'<img src="'+esc(x.icon_url)+'" alt="">':glyph('apps'))+'</div><div><b>'+esc(x.name)+'</b><small>'+esc(x.description)+' · '+(x.enabled?'Enabled':'Disabled')+'</small></div><button class="btn small" data-edit-app="'+esc(x.id)+'">Edit</button></article>').join('')||'<p class="admin-note">No default apps have been published yet.</p>')+'</div>';
      root.querySelector('#adminNewApp').onclick = () => editApp();
      root.querySelectorAll('[data-edit-app]').forEach(b=>b.onclick=()=>editApp(rows.find(x=>x.id===b.dataset.editApp)));
    }
    function editApp(item={}) {
      const p=item.package||{};
      content.innerHTML = '<div class="admin-editor"><button class="link-btn" id="adminBack">← Back to apps</button><h2>'+(item.id?'Edit default app':'Create a default app')+'</h2><div class="admin-form-grid"><label>App ID<input id="sysId" value="'+esc(item.id||'')+'" placeholder="my-default-app" '+(item.id?'readonly':'')+'></label><label>App name<input id="sysName" value="'+esc(item.name||'')+'" placeholder="My app"></label><label>Icon URL<input id="sysIcon" value="'+esc(item.icon_url||'')+'" placeholder="https://…"></label><label>Description<input id="sysDescription" value="'+esc(item.description||'')+'" placeholder="What this app does"></label></div><label>HTML<textarea id="sysHtml" rows="7">'+esc(p.html||starterHtml)+'</textarea></label><label>CSS<textarea id="sysCss" rows="5">'+esc(p.css||'')+'</textarea></label><label>JavaScript<textarea id="sysJs" rows="5">'+esc(p.js||'')+'</textarea></label><label class="admin-check"><input type="checkbox" id="sysEnabled" '+(item.enabled===false?'':'checked')+'> Make available to users</label><div class="admin-permissions"><b>App permissions</b><label><input type="checkbox" id="sysFilesAccess" '+(p.permissions?.files?'checked':'')+'> Access the user's RohanOS files</label><label><input type="checkbox" id="sysAccountAccess" '+(p.permissions?.account?'checked':'')+'> Access the signed-in Nexora account profile</label><small>Apps can only use the capabilities enabled here.</small></div><button class="btn primary" id="sysSave">'+glyph('save')+'Save system app</button><span id="sysStatus" class="admin-status"></span></div>';
      root.querySelector('#adminBack').onclick=apps;
      root.querySelector('#sysSave').onclick=async()=>{
        const id=root.querySelector('#sysId').value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'-');
        const name=root.querySelector('#sysName').value.trim();
        if(!id||!name){root.querySelector('#sysStatus').textContent='Enter an app ID and name.';return;}
        const button=root.querySelector('#sysSave');button.disabled=true;
        try{await cloudAdminSaveSystemApp({id,name,description:root.querySelector('#sysDescription').value,icon_url:root.querySelector('#sysIcon').value,enabled:root.querySelector('#sysEnabled').checked,package:{html:root.querySelector('#sysHtml').value,css:root.querySelector('#sysCss').value,js:root.querySelector('#sysJs').value,permissions:{files:root.querySelector('#sysFilesAccess').checked,account:root.querySelector('#sysAccountAccess').checked}}});api.toast('Default app saved');await apps();}
        catch(e){root.querySelector('#sysStatus').textContent=e.message;button.disabled=false;}
      };
    }
    async function pages() {
      const page=await cloudGetPage('home');
      const data=page?.content||{};
      content.innerHTML='<div class="admin-editor"><h2>Customise Nexora web pages</h2><p>Start with the Nexora home page. Published content can be shown by the Nexora portal.</p><label>Page title<input id="pageTitle" value="'+esc(page?.title||'Welcome to Nexora')+'"></label><label>Heading<input id="pageHeading" value="'+esc(data.heading||'Everything starts here.')+'"></label><label>Message<textarea id="pageBody" rows="5">'+esc(data.body||'Your apps, files and ideas — together.')+'</textarea></label><label>Button label<input id="pageButton" value="'+esc(data.button||'Explore apps')+'"></label><label class="admin-check"><input type="checkbox" id="pagePublished" '+(page?.published?'checked':'')+'> Publish this page</label><button class="btn primary" id="pageSave">'+glyph('save')+'Save page</button><span id="pageStatus" class="admin-status"></span></div>';
      root.querySelector('#pageSave').onclick=async()=>{try{await cloudAdminSavePage({page_key:'home',title:root.querySelector('#pageTitle').value,content:{heading:root.querySelector('#pageHeading').value,body:root.querySelector('#pageBody').value,button:root.querySelector('#pageButton').value},published:root.querySelector('#pagePublished').checked});api.toast('Nexora page saved');}catch(e){root.querySelector('#pageStatus').textContent=e.message;}};
    }
    async function users() {
      const rows=await cloudAdminListProfiles();
      content.innerHTML='<div class="admin-section-head"><div><h2>Nexora accounts</h2><p>Review registered accounts and their access level.</p></div></div><div class="admin-list">'+(rows.map(x=>'<article><div class="admin-list-icon">'+glyph('user')+'</div><div><b>'+esc(x.display_name||'Nexora user')+'</b><small>'+esc(x.user_id)+' · '+esc(x.role)+'</small></div><span class="admin-role">'+esc(x.role)+'</span></article>').join('')||'<p>No accounts yet.</p>')+'</div><p class="admin-note">Promote the first administrator in Supabase using the SQL instruction in the RohanOS README. Admin roles cannot be granted from this public interface.</p>';
    }
    async function render() {
      root.querySelector('#adminTitle').textContent=({overview:'Overview',apps:'Default apps',pages:'Web pages',users:'Accounts'})[tab];
      root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
      try{if(!await access())return;if(tab==='overview')overview();if(tab==='apps')await apps();if(tab==='pages')await pages();if(tab==='users')await users();}catch(e){setError(e);}
    }
    root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
    root.querySelector('#adminRefresh').onclick=render;
    render();
  }
};

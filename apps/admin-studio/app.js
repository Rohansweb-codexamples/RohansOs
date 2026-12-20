import { glyph } from '../../src/system/icons.js';
import { cloudGetProfile, cloudAdminListProfiles, cloudAdminListSystemApps, cloudAdminSaveSystemApp, cloudAdminSavePage, cloudGetPage, cloudListBusinessMemberships, cloudAdminListBusinesses, cloudAdminCreateBusiness, cloudAdminAddBusinessMember, cloudListManagedDevices, cloudManagerUpdateDevice, cloudBusinessGetSettings, cloudBusinessSaveSettings, cloudBusinessUploadBranding, cloudManagerEnrollDevice } from '../../src/system/cloud.js';
import { projectDocument } from '../../src/system/custom-apps.js';
import { APP_REGISTRY } from '../../src/system/apps.js';
import { getSettings, updateSettings } from '../../src/system/store.js';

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
          <button class="admin-tab" data-tab="businesses">${glyph('building')}Businesses</button>
          <button class="admin-tab" data-tab="devices">${glyph('monitor')}Devices</button>
          <button class="admin-tab" data-tab="organisation">${glyph('building')}Company setup</button>
          <div class="admin-side-foot">Administrator workspace</div>
        </aside>
        <section class="admin-main"><header class="admin-header"><div><span>NEXORA / ADMIN</span><h1 id="adminTitle">Overview</h1></div><button class="btn small" id="adminRefresh">${glyph('refresh')}Refresh</button></header><div id="adminContent" class="admin-content"><div class="admin-loading">Checking administrator access…</div></div></section>
      </div>`;
    const content = root.querySelector('#adminContent');
    let tab = 'overview', profile = null, memberships = [], isAdmin = false;
    const setError = error => { content.innerHTML = '<div class="admin-error"><b>Could not load this section</b><p>'+esc(error.message || error)+'</p><small>Check that the latest Supabase schema has been run and this Nexora account has the admin role.</small></div>'; };
    async function access() {
      profile = await cloudGetProfile();
      if (!profile) throw new Error('Sign in with your Nexora account first.');
      isAdmin = profile.role === 'admin';
      if (isAdmin) {
        try { memberships = await cloudListBusinessMemberships(); }
        catch { memberships = []; }
      } else {
        memberships = await cloudListBusinessMemberships();
      }
      const isManager = memberships.some(item => item.role === 'manager');
      if (!isAdmin && !isManager) {
        content.innerHTML = '<div class="admin-denied"><div class="admin-denied-icon">'+glyph('lock')+'</div><h2>Business manager access required</h2><p>This workspace is for Nexora administrators and approved business managers.</p></div>';
        root.querySelectorAll('[data-tab]').forEach(b => b.disabled = true);
        return false;
      }
      root.querySelectorAll('[data-tab]').forEach(b => {
        b.disabled = (b.dataset.tab === 'businesses' && !isAdmin) || (b.dataset.tab === 'apps' || b.dataset.tab === 'pages' || b.dataset.tab === 'users') && !isAdmin;
      });
      return true;
    }
    function overview() {
      if (!isAdmin) {
        content.innerHTML = '<div class="admin-welcome"><span>BUSINESS WORKSPACE</span><h2>Manage your organisation\'s devices.</h2><p>Your device view is restricted to the business accounts assigned to you. Other organisations remain private.</p></div><div class="admin-stat-grid"><article><b>Managed devices</b><strong id="managerDeviceCount">—</strong><small>Your business only</small></article><article><b>Business role</b><strong>Manager</strong><small>Organisation access</small></article><article><b>Access scope</b><strong>Private</strong><small>Supabase enforced</small></article></div><p class="admin-note">Open Devices to rename a device or mark it as retired.</p>';
        cloudListManagedDevices().then(rows=>{const count=root.querySelector('#managerDeviceCount');if(count)count.textContent=rows.filter(item=>memberships.some(m=>m.role==='manager'&&m.business_id===item.business_id)).length;}).catch(()=>{});
        return;
      }
      content.innerHTML = '<div class="admin-welcome"><span>WELCOME BACK</span><h2>Manage the Nexora experience.</h2><p>Create the apps that come with RohanOS, customise public pages and manage Nexora accounts and businesses.</p></div><div class="admin-stat-grid"><article><b>Default apps</b><strong id="adminAppCount">—</strong><small>System catalogue</small></article><article><b>Nexora accounts</b><strong id="adminUserCount">—</strong><small>Registered profiles</small></article><article><b>Custom pages</b><strong id="adminPageCount">—</strong><small>Website content</small></article></div><p class="admin-note">Changes saved here are stored in Supabase and shared across RohanOS installations.</p>';
      Promise.all([cloudAdminListSystemApps(),cloudAdminListProfiles()]).then(([apps,users])=>{const a=root.querySelector('#adminAppCount'),u=root.querySelector('#adminUserCount');if(a)a.textContent=apps.length;if(u)u.textContent=users.length;}).catch(()=>{});
    }
    async function apps() {
      const rows = await cloudAdminListSystemApps();
      const settings = getSettings();
      const choices = APP_REGISTRY.filter(app => app.id !== 'files' && !app.id.startsWith('custom-'));
      const makeOptions = selected => '<option value="">Choose an app…</option>' + choices.map(app => '<option value="'+esc(app.id)+'" '+(selected===app.id?'selected':'')+'>'+esc(app.name)+'</option>').join('');
      content.innerHTML = '<div class="admin-defaults-card"><div><span class="admin-eyebrow">ROHANOS EXPERIENCE</span><h2>Choose default apps</h2><p>Set which built-in app opens common file types on this device. The Files app is kept unchanged.</p></div><div class="admin-defaults-grid"><label>Text documents<select id="adminDefaultText">'+makeOptions(settings.defaultApps?.text||'notepad')+'</select></label><label>Images<select id="adminDefaultImage">'+makeOptions(settings.defaultApps?.image||'photos')+'</select></label></div><button class="btn primary" id="adminSaveDefaults">'+glyph('save')+'Save default apps</button><span id="adminDefaultsStatus" class="admin-status"></span></div><div class="admin-section-head"><div><h2>System app catalogue</h2><p>Publish and manage apps available to RohanOS users.</p></div><button class="btn primary" id="adminNewApp">'+glyph('plus')+'Create app</button></div><div class="admin-list">'+(rows.map(x=>'<article><div class="admin-list-icon">'+(x.icon_url?'<img src="'+esc(x.icon_url)+'" alt="">':glyph('apps'))+'</div><div><b>'+esc(x.name)+'</b><small>'+esc(x.description)+' · '+(x.enabled?'Enabled':'Disabled')+'</small></div><button class="btn small" data-edit-app="'+esc(x.id)+'">Edit</button></article>').join('')||'<p class="admin-note">No default apps have been published yet.</p>')+'</div>';
      root.querySelector('#adminSaveDefaults').onclick = () => {
        const text = root.querySelector('#adminDefaultText').value;
        const image = root.querySelector('#adminDefaultImage').value;
        if (!text || !image) { root.querySelector('#adminDefaultsStatus').textContent = 'Choose an app for both file types.'; return; }
        updateSettings({ defaultApps: { text, image } });
        root.querySelector('#adminDefaultsStatus').textContent = 'Default apps saved on this device.';
        api.toast('Default apps updated');
      };
      root.querySelector('#adminNewApp').onclick = () => editApp();
      root.querySelectorAll('[data-edit-app]').forEach(b=>b.onclick=()=>editApp(rows.find(x=>x.id===b.dataset.editApp)));
    }
    function editApp(item={}) {
      const p=item.package||{};
      content.innerHTML = '<div class="admin-editor"><button class="link-btn" id="adminBack">← Back to apps</button><h2>'+(item.id?'Edit default app':'Create a default app')+'</h2><div class="admin-form-grid"><label>App ID<input id="sysId" value="'+esc(item.id||'')+'" placeholder="my-default-app" '+(item.id?'readonly':'')+'></label><label>App name<input id="sysName" value="'+esc(item.name||'')+'" placeholder="My app"></label><label>Icon URL<input id="sysIcon" value="'+esc(item.icon_url||'')+'" placeholder="https://…"></label><label>Description<input id="sysDescription" value="'+esc(item.description||'')+'" placeholder="What this app does"></label><label>Default app type<select id="sysDefaultFor"><option value="" '+(!p.default_for?'selected':'')+'>Not a default</option><option value="text" '+(p.default_for==='text'?'selected':'')+'>Text documents</option><option value="image" '+(p.default_for==='image'?'selected':'')+'>Images</option></select></label></div><label>HTML<textarea id="sysHtml" rows="7">'+esc(p.html||starterHtml)+'</textarea></label><label>CSS<textarea id="sysCss" rows="5">'+esc(p.css||'')+'</textarea></label><label>JavaScript<textarea id="sysJs" rows="5">'+esc(p.js||'')+'</textarea></label><label class="admin-check"><input type="checkbox" id="sysEnabled" '+(item.enabled===false?'':'checked')+'> Make available to users</label><div class="admin-permissions"><b>App permissions</b><label><input type="checkbox" id="sysFilesAccess" '+(p.permissions?.files?'checked':'')+'> Access RohanOS files</label><label><input type="checkbox" id="sysAccountAccess" '+(p.permissions?.account?'checked':'')+'> Access the signed-in Nexora account profile</label><small>Apps can only use the capabilities enabled here.</small></div><button class="btn primary" id="sysSave">'+glyph('save')+'Save system app</button><span id="sysStatus" class="admin-status"></span></div>';
      root.querySelector('#adminBack').onclick=apps;
      root.querySelector('#sysSave').onclick=async()=>{
        const id=root.querySelector('#sysId').value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'-');
        const name=root.querySelector('#sysName').value.trim();
        if(!id||!name){root.querySelector('#sysStatus').textContent='Enter an app ID and name.';return;}
        const button=root.querySelector('#sysSave');button.disabled=true;
        try{await cloudAdminSaveSystemApp({id,name,description:root.querySelector('#sysDescription').value,icon_url:root.querySelector('#sysIcon').value,enabled:root.querySelector('#sysEnabled').checked,package:{html:root.querySelector('#sysHtml').value,css:root.querySelector('#sysCss').value,js:root.querySelector('#sysJs').value,permissions:{files:root.querySelector('#sysFilesAccess').checked,account:root.querySelector('#sysAccountAccess').checked},default_for:root.querySelector('#sysDefaultFor').value}});api.toast('Default app saved');await apps();}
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
    async function businesses() {
      if (!isAdmin) throw new Error('Only Nexora administrators can create businesses or assign managers.');
      const [rows, users] = await Promise.all([cloudAdminListBusinesses(), cloudAdminListProfiles()]);
      const options = users.map(user => '<option value="'+esc(user.user_id)+'">'+esc(user.display_name || user.user_id)+' · '+esc(user.user_id.slice(0,8))+'</option>').join('');
      content.innerHTML = '<div class="admin-section-head"><div><h2>Nexora Business accounts</h2><p>Create organisations and assign managers or members.</p></div></div><div class="admin-editor"><h3>Create a business</h3><div class="admin-form-grid"><label>Business name<input id="businessName" placeholder="Example Ltd"></label><label>Business ID<input id="businessSlug" placeholder="example-ltd"></label><label>First manager<select id="businessManager"><option value="">Choose a Nexora user</option>'+options+'</select></label></div><button class="btn primary" id="businessCreate">Create business</button><span id="businessStatus" class="admin-status"></span></div><div class="admin-editor"><h3>Add a business user</h3><div class="admin-form-grid"><label>Business<select id="businessMemberOrg"><option value="">Choose a business</option>'+rows.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select></label><label>Nexora account<select id="businessMemberUser"><option value="">Choose a user</option>'+options+'</select></label><label>Access level<select id="businessMemberRole"><option value="member">Member</option><option value="manager">Business manager</option></select></label></div><button class="btn" id="businessMemberAdd">Add user to business</button><span id="businessMemberStatus" class="admin-status"></span></div><div class="admin-list">'+(rows.map(item=>'<article><div class="admin-list-icon">'+glyph('building')+'</div><div><b>'+esc(item.name)+'</b><small>'+esc(item.slug)+' · '+(item.nexora_business_members||[]).length+' members</small></div><span class="admin-role">Business</span></article>').join('')||'<p class="admin-note">No business accounts yet.</p>')+'</div>';
      root.querySelector('#businessMemberAdd').onclick = async () => {
        const businessId=root.querySelector('#businessMemberOrg').value;
        const userId=root.querySelector('#businessMemberUser').value;
        const role=root.querySelector('#businessMemberRole').value;
        const out=root.querySelector('#businessMemberStatus');
        if(!businessId||!userId){out.textContent='Choose a business and a Nexora account.';return;}
        try{await cloudAdminAddBusinessMember(businessId,userId,role);api.toast('Business access assigned');await businesses();}
        catch(error){out.textContent=error.message;}
      };
      root.querySelector('#businessCreate').onclick = async () => {
        const name=root.querySelector('#businessName').value.trim();
        const slug=root.querySelector('#businessSlug').value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'-');
        const manager=root.querySelector('#businessManager').value;
        const out=root.querySelector('#businessStatus');
        if(!name||!slug||!manager){out.textContent='Enter a name, business ID and first manager.';return;}
        try{await cloudAdminCreateBusiness(name,slug,manager);api.toast('Business account created');await businesses();}
        catch(error){out.textContent=error.message;}
      };
    }
    async function organisation() {
      const businesses = isAdmin ? await cloudAdminListBusinesses() : memberships.filter(m => m.role === 'manager').map(m => ({id:m.business_id,name:m.nexora_businesses?.name || 'Your business'}));
      const catalogue = await cloudAdminListSystemApps();
      if (!businesses.length) throw new Error('No managed business is linked to this account.');
      const opts = businesses.map(b => '<option value="' + esc(b.id) + '">' + esc(b.name) + '</option>').join('');
      content.innerHTML = '<div class="admin-editor"><h2>Company setup</h2><p>Set the apps, wallpaper and identity used by enrolled devices.</p><label>Business<select id="orgBusiness">' + opts + '</select></label><label>Company name<input id="orgBrandName" placeholder="Your company"></label><div class="admin-form-grid"><label>Company logo<input id="orgLogo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label><label>Company wallpaper URL<input id="orgWallpaper" type="url" placeholder="https://…"></label><label>Upload wallpaper image<input id="orgWallpaperFile" type="file" accept="image/png,image/jpeg,image/webp"></label></div><div id="orgLogoPreview" class="admin-note">Company logo is stored securely in Nexora Storage.</div><h3>Apps available to enrolled devices</h3><div id="orgAppChoices" class="admin-app-choices"></div><button class="btn primary" id="orgSave">Save company settings</button><span id="orgStatus" class="admin-status"></span></div>';
      const select = root.querySelector('#orgBusiness');
      async function loadSettings() {
        const data = await cloudBusinessGetSettings(select.value);
        root.querySelector('#orgBrandName').value = data?.brand_name || '';
        root.querySelector('#orgWallpaper').value = data?.wallpaper_url || '';
        const preview = root.querySelector('#orgLogoPreview');
        preview.innerHTML = data?.logo_url ? '<img class="org-logo-preview" src="' + esc(data.logo_url) + '" alt="Company logo">' : 'Company logo is stored securely in Nexora Storage.';
        preview.dataset.url = '';
        const allowed = data?.allowed_apps || [];
        root.querySelector('#orgAppChoices').innerHTML = catalogue.filter(a => a.enabled !== false).map(a => '<label class="admin-check"><input type="checkbox" value="' + esc(a.id) + '" ' + (allowed.includes(a.id) ? 'checked' : '') + '> ' + esc(a.name) + '</label>').join('');
      }
      select.onchange = () => loadSettings().catch(setError);
      await loadSettings();
      root.querySelector('#orgLogo').onchange = async event => {
        const file = event.target.files?.[0]; if (!file) return;
        const preview = root.querySelector('#orgLogoPreview'); preview.textContent = 'Uploading…';
        try { const url = await cloudBusinessUploadBranding(select.value, file); preview.innerHTML = '<img class="org-logo-preview" src="' + esc(url) + '" alt="Company logo">'; preview.dataset.url = url; }
        catch (error) { preview.textContent = error.message; }
      };
      root.querySelector('#orgWallpaperFile').onchange = async event => {
        const file = event.target.files?.[0]; if (!file) return;
        const status = root.querySelector('#orgStatus'); status.textContent = 'Uploading wallpaper…';
        try { const url = await cloudBusinessUploadBranding(select.value, file); root.querySelector('#orgWallpaper').value = url; status.textContent = 'Wallpaper uploaded. Save company settings to publish it.'; }
        catch (error) { status.textContent = error.message; }
      };
      root.querySelector('#orgSave').onclick = async () => {
        const button = root.querySelector('#orgSave'); button.disabled = true;
        try {
          const preview = root.querySelector('#orgLogoPreview');
          const current = await cloudBusinessGetSettings(select.value);
          await cloudBusinessSaveSettings(select.value, {
            brand_name: root.querySelector('#orgBrandName').value,
            logo_url: preview.dataset.url || current?.logo_url || '',
            wallpaper_url: root.querySelector('#orgWallpaper').value.trim(),
            allowed_apps: [...root.querySelectorAll('#orgAppChoices input:checked')].map(input => input.value)
          });
          root.querySelector('#orgStatus').textContent = 'Saved. Enrolled devices receive this policy at their next sign-in.';
          api.toast('Company settings saved');
        } catch (error) { root.querySelector('#orgStatus').textContent = error.message; }
        button.disabled = false;
      };
    }

    async function devices() {
      const rows=await cloudListManagedDevices();
      const allowed = isAdmin ? rows : rows.filter(item => memberships.some(m => m.role==='manager' && m.business_id===item.business_id));
      content.innerHTML = '<div class="admin-section-head"><div><h2>Managed devices</h2><p>'+(isAdmin?'All registered Nexora devices.':'Only devices registered to your managed business are shown.')+'</p></div><span class="admin-role">'+allowed.length+' devices</span></div><div class="admin-device-list">'+(allowed.map(item=>'<article class="admin-device-row" data-device="'+esc(item.id)+'"><div class="admin-list-icon">'+glyph('monitor')+'</div><div class="admin-device-info"><b>'+esc(item.device_name)+'</b><small>Account '+esc(item.user_id.slice(0,8))+' · Last seen '+esc(item.last_seen?new Date(item.last_seen).toLocaleString():'Unknown')+'</small></div><span class="admin-role">'+(item.enrolled?'Enrolled':'Not enrolled')+'</span><button class="btn small device-enrol">'+(item.enrolled?'Remove enrolment':'Enrol device')+'</button><select class="device-state"><option value="active" '+(item.status==='active'?'selected':'')+'>Active</option><option value="retired" '+(item.status==='retired'?'selected':'')+'>Retired</option></select><button class="btn small device-save">Save</button></article>').join('')||'<p class="admin-note">No devices have registered to this business yet. Members need to sign in to RohanOS on their devices.</p>')+'</div><p class="admin-note">Managers can rename or retire devices belonging to their own business. They cannot access another organisation or its devices.</p>';
      root.querySelectorAll('.admin-device-row').forEach(row=>{
        const item=allowed.find(x=>x.id===row.dataset.device);
        row.querySelector('.device-enrol').onclick=async()=>{const button=row.querySelector('.device-enrol');button.disabled=true;try{await cloudManagerEnrollDevice(item.id,!item.enrolled);api.toast(item.enrolled?'Device unenrolled':'Device enrolled');await devices();}catch(error){api.toast(error.message);button.disabled=false;}};
        row.querySelector('.device-save').onclick=async()=>{
          const button=row.querySelector('.device-save');button.disabled=true;
          try{await cloudManagerUpdateDevice(item.id,row.querySelector('.admin-device-info b').textContent,row.querySelector('.device-state').value);api.toast('Device updated');await devices();}
          catch(error){api.toast(error.message);button.disabled=false;}
        };
        row.querySelector('.admin-device-info b').contentEditable='true';
        row.querySelector('.admin-device-info b').title='Select to rename this device';
      });
    }
    async function render() {
      root.querySelector('#adminTitle').textContent=({overview:'Overview',apps:'Default apps',pages:'Web pages',users:'Accounts',businesses:'Businesses',devices:'Devices',organisation:'Company setup'})[tab];
      root.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
      try{if(!await access())return;if(tab==='overview')overview();if(tab==='apps')await apps();if(tab==='pages')await pages();if(tab==='users')await users();if(tab==='businesses')await businesses();if(tab==='devices')await devices();if(tab==='organisation')await organisation();}catch(e){setError(e);}
    }
    root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
    root.querySelector('#adminRefresh').onclick=render;
    render();
  }
};

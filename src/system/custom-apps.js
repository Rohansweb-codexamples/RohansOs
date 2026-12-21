import { glyph } from './icons.js';
import { VFS } from './fs.js';
import { cloudUser, cloudGetProfile } from './cloud.js';
const PROJECTS_KEY = 'rohanos.dev.projects.v1';
const INSTALLED_KEY = 'rohanos.dev.installed.v1';
export function getProjects() {
  try { const value = JSON.parse(localStorage.getItem(PROJECTS_KEY) || '[]'); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
export function saveProject(project) {
  const list = getProjects(), index = list.findIndex(item => item.id === project.id);
  if (index >= 0) list[index] = project; else list.unshift(project);
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
  document.dispatchEvent(new CustomEvent('rohanos:projects'));
  document.dispatchEvent(new CustomEvent('rohanos:apps'));
  return project;
}
export function getInstalledIds() {
  try { return JSON.parse(localStorage.getItem(INSTALLED_KEY) || '[]'); } catch { return []; }
}
export function installProject(project) {
  saveProject(project);
  const ids = new Set(getInstalledIds()); ids.add(project.id);
  localStorage.setItem(INSTALLED_KEY, JSON.stringify([...ids]));
  document.dispatchEvent(new CustomEvent('rohanos:apps'));
}
export function uninstallProject(id) {
  localStorage.setItem(INSTALLED_KEY, JSON.stringify(getInstalledIds().filter(item => item !== id)));
  document.dispatchEvent(new CustomEvent('rohanos:apps'));
}
export function getInstalledApps() {
  const ids = new Set(getInstalledIds());
  return getProjects().filter(project => ids.has(project.id) && project.kind === 'app').map(project => ({
    id: 'custom-' + project.id, projectId: project.id, name: project.name,
    icon: 'custom-' + project.id, width: 980, height: 680,
    render(root, api) {
      root.innerHTML = '<div class="custom-app-host"><iframe title="'+String(project.name).replace(/[&<>"]/g,'')+'" sandbox="allow-scripts" style="width:100%;height:100%;border:0;background:white"></iframe></div>';
      const frame = root.querySelector('iframe');
      frame.srcdoc = projectDocument(project);
      const permissions = project.metadata?.permissions || {};
      const handler = async event => {
        if (event.source !== frame.contentWindow || event.data?.type !== 'nexora-api') return;
        const { requestId, method, args = {} } = event.data;
        const reply = (result, error) => frame.contentWindow.postMessage({ type: 'nexora-api-response', requestId, result, error }, '*');
        try {
          let result;
          if (method.startsWith('files.') && permissions.files) {
            if (method === 'files.list') result = VFS.children(args.parentId || 'root').map(item => ({ id:item.id,name:item.name,type:item.type,kind:item.kind,parentId:item.parentId,updatedAt:item.updatedAt }));
            else if (method === 'files.read') { const item=VFS.get(args.id); if(!item || item.type!=='file') throw new Error('File not found'); result={id:item.id,name:item.name,kind:item.kind,content:item.content}; }
            else if (method === 'files.write') { const item=VFS.write(args.id,String(args.content ?? '')); if(!item) throw new Error('File could not be saved'); result={id:item.id,name:item.name,updatedAt:item.updatedAt}; }
            else if (method === 'files.create') { const item=VFS.create(args.parentId || 'documents',{name:String(args.name || 'New file'),type:args.type==='folder'?'folder':'file',kind:args.kind || 'text',content:String(args.content || '')}); result={id:item.id,name:item.name,type:item.type,parentId:item.parentId}; }
            else throw new Error('Unknown file method');
          } else if (method === 'account.getProfile' && permissions.account) {
            const user = await cloudUser();
            if (!user) throw new Error('Sign in with your Nexora account first.');
            const profile = await cloudGetProfile();
            result = { email:user.email || '', displayName:profile?.display_name || '', role:profile?.role || 'user' };
          } else throw new Error('This app has not been granted permission for ' + method);
          reply(result, null);
        } catch (error) { reply(null, error.message || 'Nexora API request failed'); }
      };
      window.addEventListener('message', handler);
      api?.onClose?.(() => window.removeEventListener('message', handler));
    }
  }));
}
export function findLocalDomain(host) {
  const domain = String(host || '').toLowerCase().replace(/^https?:\/\//,'').split('/')[0].split(':')[0];
  const suffix = domain.endsWith('.rohanos.nex') ? '.rohanos.nex' : domain.endsWith('.next') ? '.next' : domain.endsWith('.nex') ? '.nex' : null;
  if (!suffix) return null;
  const slug = domain.slice(0, -suffix.length);
  return getProjects().find(project => project.slug === slug && project.published) || null;
}
export function projectDocument(project) {
  const files = project?.files || {}, meta = project?.metadata || {};
  let html = String(files.html || '<main><h1>Welcome</h1></main>').replace(/<script[\s\S]*?<\/script>/gi, '');
  const title = String(project?.name || 'Nexora app').replace(/[&<>"]/g, '');
  const favicon = meta.faviconUrl ? '<link rel="icon" href="'+String(meta.faviconUrl).replace(/["<>]/g,'')+'">' : '';
  const css = '<style>body{font-family:Inter,Arial,sans-serif;margin:0;padding:24px;color:#172b43}'+String(files.css || '').replace(/<\/style/gi,'')+'</style>';
  const sdk = meta.permissions ? '<script>(()=>{const pending=new Map();let seq=0;const call=(method,args={})=>new Promise((resolve,reject)=>{const requestId=String(++seq);pending.set(requestId,{resolve,reject});parent.postMessage({type:"nexora-api",requestId,method,args},"*")});addEventListener("message",event=>{const data=event.data;if(data?.type!=="nexora-api-response"||!pending.has(data.requestId))return;const task=pending.get(data.requestId);pending.delete(data.requestId);data.error?task.reject(new Error(data.error)):task.resolve(data.result)});const api={};if('+String(!!meta.permissions.files)+')api.files={list:(parentId="root")=>call("files.list",{parentId}),read:id=>call("files.read",{id}),write:(id,content)=>call("files.write",{id,content}),create:(options={})=>call("files.create",options)};if('+String(!!meta.permissions.account)+')api.account={getProfile:()=>call("account.getProfile")};window.Nexora=api})()<\/script>' : '';
  const js = '<script>'+String(files.js || '').replace(/<\/script/gi,'')+'<\/script>';
  const headBits = '<title>'+title+'</title>'+favicon+sdk;
  if (/<html[\s>]/i.test(html)) {
    if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, headBits + css + '</head>');
    else html = html.replace(/<html([^>]*)>/i, '<html$1><head>'+headBits+css+'</head>');
    if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, js + '</body>'); else html += js;
    return html;
  }
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">'+headBits+css+'</head><body>'+html+js+'</body></html>';
}


/** Export and restore the user's installed app library for Nexora device sync. */
export function getCustomAppsSnapshot() {
  return { projects: getProjects(), installedIds: getInstalledIds() };
}
export function restoreCustomAppsSnapshot(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.projects) || !Array.isArray(snapshot.installedIds)) return;
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(snapshot.projects));
  localStorage.setItem(INSTALLED_KEY, JSON.stringify(snapshot.installedIds));
  document.dispatchEvent(new CustomEvent('rohanos:projects'));
  document.dispatchEvent(new CustomEvent('rohanos:apps'));
}

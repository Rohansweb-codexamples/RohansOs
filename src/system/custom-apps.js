import { glyph } from './icons.js';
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
    render(root) {
      root.innerHTML = '<div class="custom-app-host"><iframe title="'+String(project.name).replace(/[&<>"]/g,'')+'" sandbox="allow-scripts" style="width:100%;height:100%;border:0;background:white"></iframe></div>';
      root.querySelector('iframe').srcdoc = projectDocument(project);
    }
  }));
}
export function findLocalDomain(host) {
  const domain = String(host || '').toLowerCase().replace(/^https?:\/\//,'').split('/')[0].split(':')[0];
  if (!domain.endsWith('.rohanos.nex')) return null;
  const slug = domain.slice(0, -'.rohanos.nex'.length);
  return getProjects().find(project => project.slug === slug && project.published) || null;
}
export function projectDocument(project) {
  const files = project?.files || {}, meta = project?.metadata || {};
  let html = String(files.html || '<main><h1>Welcome</h1></main>').replace(/<script[\s\S]*?<\/script>/gi, '');
  const title = String(project?.name || 'Nexora app').replace(/[&<>"]/g, '');
  const favicon = meta.faviconUrl ? '<link rel="icon" href="'+String(meta.faviconUrl).replace(/["<>]/g,'')+'">' : '';
  const css = '<style>body{font-family:Inter,Arial,sans-serif;margin:0;padding:24px;color:#172b43}'+String(files.css || '').replace(/<\/style/gi,'')+'</style>';
  const js = '<script>'+String(files.js || '').replace(/<\/script/gi,'')+'<\/script>';
  const headBits = '<title>'+title+'</title>'+favicon;
  if (/<html[\s>]/i.test(html)) {
    if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, headBits + css + '</head>');
    else html = html.replace(/<html([^>]*)>/i, '<html$1><head>'+headBits+css+'</head>');
    if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, js + '</body>'); else html += js;
    return html;
  }
  return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">'+headBits+css+'</head><body>'+html+js+'</body></html>';
}

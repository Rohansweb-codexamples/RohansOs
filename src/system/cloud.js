const CONFIG_KEY = 'rohanos.supabase.config.v1';
const DEFAULT_CONFIG = { url: 'https://bcrmovglhiliskpxhdmc.supabase.co', key: 'sb_publishable_P1zMCfN2VF1QaKwGMQe67g_8roUgA0Y' };
let clientPromise = null;
export function getCloudConfig() {
  try { const saved = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null'); return saved && saved.url && saved.key ? saved : DEFAULT_CONFIG; }
  catch { return DEFAULT_CONFIG; }
}
export function saveCloudConfig(url, key) {
  const config = { url: String(url || '').trim().replace(/\/$/, ''), key: String(key || '').trim() };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); clientPromise = null; return config;
}
export function cloudConfigured() {
  const config = getCloudConfig();
  return /^https:\/\/[\w-]+\.supabase\.co$/.test(config.url) && config.key.length > 20;
}
export async function getCloudClient() {
  if (!cloudConfigured()) throw new Error('Check the Supabase Project URL and publishable key in Developer Studio → Cloud & domains.');
  if (!clientPromise) clientPromise = (async () => {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const config = getCloudConfig();
    return createClient(config.url, config.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  })();
  return clientPromise;
}
export async function cloudUser() {
  const client = await getCloudClient(); const { data, error } = await client.auth.getSession();
  if (error) throw error; return data.session?.user || null;
}
export async function cloudSignIn(email, password, create = false) {
  const client = await getCloudClient();
  const result = create ? await client.auth.signUp({ email, password }) : await client.auth.signInWithPassword({ email, password });
  if (result.error) throw result.error; return result.data.user;
}
export async function cloudSignOut() {
  const client = await getCloudClient(); const { error } = await client.auth.signOut(); if (error) throw error;
}
export async function cloudSaveProject(project) {
  const client = await getCloudClient(); const user = await cloudUser();
  if (!user) throw new Error('Sign in to sync projects across devices.');
  const id = project.cloudId || crypto.randomUUID(), storagePath = user.id + '/' + id + '/project.json';
  const payload = { name: project.name, slug: project.slug, kind: project.kind, files: project.files, metadata: project.metadata || {}, published: !!project.published };
  const bundle = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const { error: uploadError } = await client.storage.from('rohanos-projects').upload(storagePath, bundle, { contentType: 'application/json', upsert: true });
  if (uploadError) throw uploadError;
  const record = { id, owner_id: user.id, name: project.name, slug: project.slug, kind: project.kind, files: project.files, metadata: project.metadata || {}, storage_path: storagePath, published: !!project.published, updated_at: new Date().toISOString() };
  const { data, error } = await client.from('rohanos_projects').upsert(record).select().single();
  if (error) throw error; return data;
}
export async function cloudListProjects({ store = false } = {}) {
  const client = await getCloudClient();
  let query = client.from('rohanos_projects').select('*').order('updated_at', { ascending: false });
  if (store) query = query.eq('published', true).eq('kind', 'app');
  else { const user = await cloudUser(); if (!user) throw new Error('Sign in to see your cloud projects.'); query = query.eq('owner_id', user.id); }
  const { data, error } = await query; if (error) throw error; return data || [];
}
export async function cloudClaimDomain(projectId, domain) {
  const client = await getCloudClient(); const user = await cloudUser();
  if (!user) throw new Error('Sign in to register a domain.');
  const { data, error } = await client.from('rohanos_domains').upsert({ domain, owner_id: user.id, project_id: projectId }).select().single();
  if (error) throw error; return data;
}
export async function cloudResolveDomain(domain) {
  const client = await getCloudClient();
  const { data, error } = await client.from('rohanos_domains').select('domain, rohanos_projects(*)').eq('domain', domain).maybeSingle();
  if (error) throw error; return data?.rohanos_projects || null;
}

export async function cloudSignUp(email, password, displayName = '') {
  const client = await getCloudClient();
  const { data, error } = await client.auth.signUp({
    email: String(email).trim().toLowerCase(),
    password,
    options: { data: { display_name: String(displayName || '').trim() } }
  });
  if (error) throw error;
  return data;
}
export async function cloudGetProfile() {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) return null;
  const { data, error } = await client.from('nexora_profiles').select('*').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return data;
}
export async function cloudSaveBackup(backupData, deviceName = 'RohanOS device') {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) throw new Error('Sign in with your Nexora account to back up this device.');
  const { data, error } = await client.from('nexora_backups').insert({
    owner_id: user.id,
    device_name: String(deviceName || 'RohanOS device'),
    backup_data: backupData || {}
  }).select().single();
  if (error) throw error;
  return data;
}
export async function cloudListBackups() {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) throw new Error('Sign in to view your Nexora backups.');
  const { data, error } = await client.from('nexora_backups').select('id,device_name,created_at').eq('owner_id', user.id).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
export async function cloudRestoreBackup(backupId) {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) throw new Error('Sign in to restore your Nexora backup.');
  const { data, error } = await client.from('nexora_backups').select('backup_data').eq('id', backupId).eq('owner_id', user.id).single();
  if (error) throw error;
  return data.backup_data;
}
export async function cloudAdminListProfiles() {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_profiles').select('user_id,display_name,role,created_at').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
export async function cloudAdminSaveSystemApp(app) {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_system_apps').upsert({
    id: app.id, name: app.name, description: app.description || '',
    icon_url: app.icon_url || null, package: app.package || {}, enabled: app.enabled !== false,
    updated_at: new Date().toISOString()
  }).select().single();
  if (error) throw error;
  return data;
}
export async function cloudAdminListSystemApps() {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_system_apps').select('*').order('name');
  if (error) throw error;
  return data || [];
}
export async function cloudAdminSavePage(page) {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_pages').upsert({
    page_key: page.page_key, title: page.title, content: page.content || {},
    published: !!page.published, updated_at: new Date().toISOString()
  }).select().single();
  if (error) throw error;
  return data;
}
export async function cloudGetPage(pageKey) {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_pages').select('*').eq('page_key', pageKey).maybeSingle();
  if (error) throw error;
  return data;
}

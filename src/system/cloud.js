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

function nexoraRedirectUrl(page) {
  return new URL('/RohansOs/' + page, 'https://home.rohansweb.co.uk').toString();
}

export async function cloudSignUp(email, password, displayName = '') {
  const client = await getCloudClient();
  const { data, error } = await client.auth.signUp({
    email: String(email).trim().toLowerCase(),
    password,
    options: { data: { display_name: String(displayName || '').trim() }, emailRedirectTo: nexoraRedirectUrl('email-verified.html') }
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


export async function cloudRegisterDevice(deviceKey, deviceName = 'RohanOS device', metadata = {}) {
  const client = await getCloudClient();
  const { data, error } = await client.rpc('nexora_register_device', {
    p_device_key: deviceKey,
    p_device_name: deviceName,
    p_metadata: metadata
  });
  if (error) throw error;
  return data;
}
export async function cloudListBusinessMemberships() {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) throw new Error('Sign in to view your business workspaces.');
  const { data, error } = await client.from('nexora_business_members')
    .select('business_id,user_id,role,created_at,nexora_businesses(name,slug)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}
export async function cloudAdminListBusinesses() {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_businesses')
    .select('id,name,slug,created_at,nexora_business_members(user_id,role)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
export async function cloudAdminCreateBusiness(name, slug, managerUserId) {
  const client = await getCloudClient();
  const { data, error } = await client.rpc('nexora_admin_create_business', {
    p_name: String(name).trim(), p_slug: String(slug).trim().toLowerCase(), p_manager_user_id: managerUserId
  });
  if (error) throw error;
  return data;
}
export async function cloudAdminAddBusinessMember(businessId, userId, role = 'member') {
  const client = await getCloudClient();
  const { data, error } = await client.rpc('nexora_admin_add_business_member', {
    p_business_id: businessId, p_user_id: userId, p_role: role === 'manager' ? 'manager' : 'member'
  });
  if (error) throw error;
  return data;
}
export async function cloudListManagedDevices() {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) throw new Error('Sign in to view managed devices.');
  const profile = await cloudGetProfile();
  let query = client.from('nexora_devices')
    .select('id,user_id,business_id,device_name,last_seen,status,metadata,enrolled')
    .order('last_seen', { ascending: false });
  if (profile?.role !== 'admin') {
    const memberships = await cloudListBusinessMemberships();
    const ids = memberships.filter(item => item.role === 'manager').map(item => item.business_id);
    if (!ids.length) return [];
    query = query.in('business_id', ids);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}
export async function cloudManagerUpdateDevice(deviceId, deviceName, status) {
  const client = await getCloudClient();
  const { error } = await client.rpc('nexora_manager_update_device', {
    p_device_id: deviceId,
    p_device_name: deviceName,
    p_status: status
  });
  if (error) throw error;
}


export async function cloudBusinessSaveSettings(businessId, settings) {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_business_settings').upsert({
    business_id: businessId,
    brand_name: String(settings.brand_name || '').slice(0,100),
    logo_url: settings.logo_url || null,
    wallpaper_url: settings.wallpaper_url || null,
    allowed_apps: Array.isArray(settings.allowed_apps) ? settings.allowed_apps : [],
    updated_at: new Date().toISOString()
  }).select().single();
  if (error) throw error;
  return data;
}
export async function cloudBusinessGetSettings(businessId) {
  const client = await getCloudClient();
  const { data, error } = await client.from('nexora_business_settings').select('*').eq('business_id', businessId).maybeSingle();
  if (error) throw error;
  return data;
}
export async function cloudBusinessUploadBranding(businessId, file) {
  const client = await getCloudClient();
  if (!file || !/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) throw new Error('Choose a PNG, JPG, WebP or SVG image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Company images must be 5 MB or smaller.');
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g,'') || 'png';
  const path = businessId + '/brand-' + Date.now() + '.' + ext;
  const { error } = await client.storage.from('nexora-business-branding').upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;
  return client.storage.from('nexora-business-branding').getPublicUrl(path).data.publicUrl;
}
export async function cloudManagerEnrollDevice(deviceId, enrolled) {
  const client = await getCloudClient();
  const { error } = await client.rpc('nexora_manager_enroll_device', { p_device_id: deviceId, p_enrolled: !!enrolled });
  if (error) throw error;
}
export async function cloudGetCurrentDevicePolicy(deviceKey) {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) return null;
  const { data: device, error: deviceError } = await client.from('nexora_devices')
    .select('business_id,enrolled,status').eq('user_id', user.id).eq('device_key', deviceKey).maybeSingle();
  if (deviceError) throw deviceError;
  if (!device?.business_id || !device.enrolled || device.status !== 'active') return null;
  const settings = await cloudBusinessGetSettings(device.business_id);
  return settings ? { ...settings, business_id: device.business_id } : null;
}


export async function cloudUpdateAccount({ displayName, email, password } = {}) {
  const client = await getCloudClient();
  const attributes = {};
  if (displayName !== undefined) attributes.data = { display_name: String(displayName).trim().slice(0,80) };
  if (email) attributes.email = String(email).trim().toLowerCase();
  if (password) attributes.password = password;
  if (!Object.keys(attributes).length) throw new Error('Enter something to update.');
  const { data, error } = await client.auth.updateUser(attributes);
  if (error) throw error;
  return data.user;
}
export async function cloudResendVerification(email) {
  const client = await getCloudClient();
  const { error } = await client.auth.resend({ type: 'signup', email: String(email).trim().toLowerCase(), options: { emailRedirectTo: nexoraRedirectUrl('email-verified.html') } });
  if (error) throw error;
}
export async function cloudSendPasswordReset(email) {
  const client = await getCloudClient();
  const { error } = await client.auth.resetPasswordForEmail(String(email).trim().toLowerCase(), { redirectTo: nexoraRedirectUrl('account.html?reset=1') });
  if (error) throw error;
}


/**
 * Enrol the currently signed-in employee's device into a business.
 * The manager authenticates with a short-lived, non-persistent Supabase client,
 * so the employee's normal Nexora session is never replaced.
 */
export async function cloudEnrollBusinessDevice({ companyCode, managerEmail, managerPassword, deviceKey, deviceName, metadata = {} }) {
  const employeeClient = await getCloudClient();
  const { data: employeeSession, error: employeeSessionError } = await employeeClient.auth.getSession();
  if (employeeSessionError) throw employeeSessionError;
  const employee = employeeSession?.session?.user;
  if (!employee) throw new Error('Sign in to your own Nexora account first.');

  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  const config = getCloudConfig();
  const managerClient = createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'nexora-business-enrolment-verification'
    }
  });

  try {
    const { data: authData, error: authError } = await managerClient.auth.signInWithPassword({
      email: String(managerEmail || '').trim().toLowerCase(),
      password: String(managerPassword || '')
    });
    if (authError) throw new Error('The company administrator email or password was not accepted.');
    const managerId = authData.user?.id;
    if (!managerId) throw new Error('Nexora could not verify the company administrator.');

    const { data: business, error: businessError } = await managerClient
      .from('nexora_businesses')
      .select('id,name,slug')
      .eq('slug', String(companyCode || '').trim().toLowerCase())
      .maybeSingle();
    if (businessError) throw businessError;
    if (!business) throw new Error('No company was found for that company code.');

    const { data: membership, error: membershipError } = await managerClient
      .from('nexora_business_members')
      .select('role')
      .eq('business_id', business.id)
      .eq('user_id', managerId)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (membership?.role !== 'manager') throw new Error('That Nexora account is not a manager of this company.');

    const { data: deviceId, error: enrolError } = await managerClient.rpc('nexora_manager_enrol_setup_device', {
      p_business_id: business.id,
      p_employee_user_id: employee.id,
      p_device_key: String(deviceKey),
      p_device_name: String(deviceName || 'RohanOS device'),
      p_metadata: metadata || {}
    });
    if (enrolError) throw enrolError;
    return { device_id: deviceId, business_id: business.id, business_name: business.name };
  } finally {
    await managerClient.auth.signOut().catch(() => {});
  }
}


/**
 * Read the newest desktop snapshot for the signed-in Nexora account.
 * Snapshots share the existing owner-scoped nexora_backups table.
 */
export async function cloudGetDesktopSnapshot() {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) throw new Error('Sign in to Nexora to sync your desktop.');
  const { data, error } = await client.from('nexora_backups')
    .select('id,backup_data,created_at')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  const match = (data || []).find(row => row.backup_data?.kind === 'rohanos-desktop-sync-v1');
  return match || null;
}

export async function cloudSaveDesktopSnapshot(snapshot, deviceName = 'RohanOS device') {
  const client = await getCloudClient();
  const user = await cloudUser();
  if (!user) throw new Error('Sign in to Nexora to sync your desktop.');
  const { data, error } = await client.from('nexora_backups').insert({
    owner_id: user.id,
    device_name: String(deviceName || 'RohanOS device'),
    backup_data: { ...snapshot, kind: 'rohanos-desktop-sync-v1' }
  }).select('id,created_at').single();
  if (error) throw error;
  return data;
}


/* Nexora browser workspace: personal and business files and work items. */
export async function cloudListWorkItems(businessId = null) {
  const client = await getCloudClient(); const user = await cloudUser();
  if (!user) throw new Error('Sign in to open Nexora.');
  let q = client.from('nexora_work_items').select('*').order('updated_at', { ascending: false });
  q = businessId ? q.eq('business_id', businessId) : q.eq('owner_id', user.id).is('business_id', null);
  const { data, error } = await q; if (error) throw error; return data || [];
}
export async function cloudSaveWorkItem({ id, businessId = null, kind, title, content }) {
  const client = await getCloudClient(); const user = await cloudUser();
  if (!user) throw new Error('Sign in to save your work.');
  const row = { owner_id: user.id, business_id: businessId || null, kind, title: String(title || 'Untitled').slice(0,160), content: content || {}, updated_at: new Date().toISOString() };
  if (id) {
    const { data, error } = await client.from('nexora_work_items').update(row).eq('id', id).select().single();
    if (error) throw error; return data;
  }
  const { data, error } = await client.from('nexora_work_items').insert(row).select().single();
  if (error) throw error; return data;
}
export async function cloudDeleteWorkItem(id) {
  const client = await getCloudClient();
  const { error } = await client.from('nexora_work_items').delete().eq('id', id);
  if (error) throw error;
}
export async function cloudUploadWorkspaceFile(file, businessId = null) {
  const client = await getCloudClient(); const user = await cloudUser();
  if (!user) throw new Error('Sign in to upload files.');
  if (!file) throw new Error('Choose a file first.');
  if (file.size > 50 * 1024 * 1024) throw new Error('Files must be 50 MB or smaller.');
  const safeName = file.name.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0,120) || 'upload';
  const root = businessId || user.id;
  const path = root + '/files/' + crypto.randomUUID() + '-' + safeName;
  const { error } = await client.storage.from('nexora-workspace-files').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
  if (error) throw error;
  return { name: file.name, path, size: file.size, type: file.type, created_at: new Date().toISOString() };
}
export async function cloudListWorkspaceFiles(businessId = null) {
  const client = await getCloudClient(); const user = await cloudUser();
  if (!user) throw new Error('Sign in to view files.');
  const prefix = (businessId || user.id) + '/files/';
  const { data, error } = await client.storage.from('nexora-workspace-files').list(prefix, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
  if (error) throw error;
  return (data || []).filter(x => x.name && x.id).map(x => ({ ...x, path: prefix + x.name }));
}
export async function cloudWorkspaceFileUrl(path, expiresIn = 300) {
  const client = await getCloudClient();
  const { data, error } = await client.storage.from('nexora-workspace-files').createSignedUrl(path, Math.max(60, Math.min(Number(expiresIn) || 300, 3600)));
  if (error) throw error; return data.signedUrl;
}
export async function cloudDeleteWorkspaceFile(path) {
  const client = await getCloudClient();
  const { error } = await client.storage.from('nexora-workspace-files').remove([path]);
  if (error) throw error;
}


/* Nexora account security and music library helpers. */
export async function cloudSetAccountPin(pin) {
  const client = await getCloudClient();
  const { data, error } = await client.rpc('nexora_set_account_pin', { p_pin: String(pin || '') });
  if (error) throw error;
  return data;
}
export async function cloudVerifyAccountPin(pin) {
  const client = await getCloudClient();
  const { data, error } = await client.rpc('nexora_verify_account_pin', { p_pin: String(pin || '') });
  if (error) throw error;
  return !!data;
}
export async function cloudRemoveAccountPin() {
  const client = await getCloudClient();
  const { error } = await client.rpc('nexora_remove_account_pin');
  if (error) throw error;
}
export async function cloudListMfaFactors() {
  const client = await getCloudClient();
  const { data, error } = await client.auth.mfa.listFactors();
  if (error) throw error;
  return data;
}
export async function cloudEnrollTotp() {
  const client = await getCloudClient();
  const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'RohanOS authenticator' });
  if (error) throw error;
  return data;
}
export async function cloudVerifyTotpEnrollment(factorId, code) {
  const client = await getCloudClient();
  const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({ factorId });
  if (challengeError) throw challengeError;
  const { data, error } = await client.auth.mfa.verify({ factorId, challengeId: challenge.id, code: String(code || '').replace(/\s/g, '') });
  if (error) throw error;
  return data;
}
export async function cloudRemoveMfaFactor(factorId) {
  const client = await getCloudClient();
  const { error } = await client.auth.mfa.unenroll({ factorId });
  if (error) throw error;
}

export async function cloudHasAccountPin() {
  const client = await getCloudClient();
  const { data, error } = await client.rpc('nexora_has_account_pin');
  if (error) throw error;
  return !!data;
}

export async function cloudGetMfaAssurance() {
  const client = await getCloudClient();
  const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return data;
}
export async function cloudChallengeMfa(factorId) {
  const client = await getCloudClient();
  const { data, error } = await client.auth.mfa.challenge({ factorId });
  if (error) throw error;
  return data;
}
export async function cloudVerifyMfaChallenge(factorId, challengeId, code) {
  const client = await getCloudClient();
  const { data, error } = await client.auth.mfa.verify({ factorId, challengeId, code: String(code || '').replace(/\s/g, '') });
  if (error) throw error;
  return data;
}

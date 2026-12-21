import { applySettings, getSettings, updateSettings, subscribeSettings } from './system/store.js';
import { VFS, subscribeFs, getFilesystemSnapshot, restoreFilesystemSnapshot } from './system/fs.js';
import { initWindowManager, openApp, openFile } from './system/window-manager.js';
import { initShell, startDesktop } from './system/shell.js';
import { startSession, lockSession, signOutSession, restartSession, shutdownSession, isSetupComplete } from './system/setup.js';
import { toast } from './system/ui.js';
import { cloudConfigured, cloudAdminListSystemApps, cloudUser, cloudRegisterDevice, cloudGetCurrentDevicePolicy, cloudGetDesktopSnapshot, cloudSaveDesktopSnapshot, cloudGetMfaAssurance } from './system/cloud.js';
import { installProject, uninstallProject, getCustomAppsSnapshot, restoreCustomAppsSnapshot } from './system/custom-apps.js';

applySettings();
initWindowManager();
initShell();


let desktopSyncReady = false;
let applyingCloudDesktop = false;
let desktopSyncTimer = null;
let desktopSyncUserId = null;

function localDesktopSnapshot() {
  const settings = { ...getSettings() };
  // Keep device security credentials and hardware labels on this device only.
  delete settings.pin;
  delete settings.deviceName;
  return {
    settings,
    filesystem: getFilesystemSnapshot(),
    customApps: getCustomAppsSnapshot(),
    saved_at: new Date().toISOString()
  };
}

function scheduleDesktopSync() {
  if (!desktopSyncReady || applyingCloudDesktop || !desktopSyncUserId) return;
  clearTimeout(desktopSyncTimer);
  desktopSyncTimer = setTimeout(async () => {
    try {
      const user = await cloudUser();
      if (!user || user.id !== desktopSyncUserId) return;
      await cloudSaveDesktopSnapshot(localDesktopSnapshot(), getSettings().deviceName || 'RohanOS device');
      document.documentElement.dataset.cloudSync = 'synced';
    } catch (error) {
      document.documentElement.dataset.cloudSync = 'offline';
      console.info('Nexora desktop sync could not save yet:', error.message);
    }
  }, 1200);
}

async function initialiseDesktopSync(user) {
  if (!user?.id || desktopSyncUserId === user.id && desktopSyncReady) return;
  desktopSyncReady = false;
  desktopSyncUserId = user.id;
  try {
    const latest = await cloudGetDesktopSnapshot();
    applyingCloudDesktop = true;
    if (latest?.backup_data?.settings && latest?.backup_data?.filesystem) {
      updateSettings({
        ...latest.backup_data.settings,
        pin: getSettings().pin,
        deviceName: getSettings().deviceName
      });
      restoreFilesystemSnapshot(latest.backup_data.filesystem);
      if (latest.backup_data.customApps) restoreCustomAppsSnapshot(latest.backup_data.customApps);
      document.documentElement.dataset.cloudSync = 'synced';
      toast('Your Nexora desktop has been synced');
    } else {
      // First device on this account: seed the cloud with its existing desktop.
      await cloudSaveDesktopSnapshot(localDesktopSnapshot(), getSettings().deviceName || 'RohanOS device');
      document.documentElement.dataset.cloudSync = 'synced';
    }
    desktopSyncReady = true;
  } catch (error) {
    // Keep local files/settings available even if cloud permissions or network fail.
    desktopSyncReady = true;
    document.documentElement.dataset.cloudSync = 'offline';
    console.info('Nexora desktop sync is unavailable:', error.message);
  } finally {
    applyingCloudDesktop = false;
  }
}

subscribeSettings(() => scheduleDesktopSync());
subscribeFs(() => scheduleDesktopSync());
document.addEventListener('rohanos:apps', scheduleDesktopSync);

async function launchDesktop() {
  // Nexora identity is required: keep the desktop behind account sign-in so
  // files, music and supported app data always have an account owner.
  if (!cloudConfigured()) {
    window.location.assign(new URL('../account.html?return=rohanos', import.meta.url));
    return;
  }
  const user = await cloudUser();
  if (!user) {
    desktopSyncReady = false;
    desktopSyncUserId = null;
    window.location.assign(new URL('../account.html?return=rohanos', import.meta.url));
    return;
  }
  try {\n    const assurance = await cloudGetMfaAssurance();\n    if (assurance.nextLevel === 'aal2' && assurance.currentLevel !== 'aal2') {\n      window.location.assign(new URL('../account.html?return=rohanos&mfa=required', import.meta.url));\n      return;\n    }\n  } catch (error) { console.info('Nexora MFA assurance check unavailable:', error.message); }\n  startDesktop();\n\n  Promise.resolve().then(async () => {
    await initialiseDesktopSync(user);

    let deviceKey = localStorage.getItem('rohanos.device.key');
    if (!deviceKey) {
      deviceKey = crypto.randomUUID();
      localStorage.setItem('rohanos.device.key', deviceKey);
    }
    await cloudRegisterDevice(
      deviceKey,
      getSettings().deviceName || 'RohanOS device',
      { platform: navigator.platform || 'web', userAgent: navigator.userAgent }
    );

    const policy = await cloudGetCurrentDevicePolicy(deviceKey);
    try { if (policy) localStorage.setItem('rohanos.business.policy', JSON.stringify(policy)); else localStorage.removeItem('rohanos.business.policy'); } catch {}
    applySettings();
    const defaults = await cloudAdminListSystemApps();
    const allowedAppIds = policy?.allowed_apps || null;
    defaults.filter(item => item.enabled !== false && (!allowedAppIds || allowedAppIds.includes(item.id))).forEach(item => {
      installProject({
        id: 'system-' + item.id,
        name: item.name,
        slug: item.id,
        kind: 'app',
        files: item.package || {},
        metadata: {
          creator: 'Nexora',
          description: item.description,
          iconUrl: item.icon_url || '',
          permissions: item.package?.permissions || {},
          defaultFor: item.package?.default_for || ''
        },
        published: true,
        systemDefault: true,
        updatedAt: Date.now()
      });
    });
    const assignments = {};
    defaults.filter(item => item.enabled !== false).forEach(item => {
      const category = item.package?.default_for;
      if (category === 'text' || category === 'image') assignments[category] = 'custom-system-' + item.id;
    });
    let previousAssignments = {};
    try { previousAssignments = JSON.parse(localStorage.getItem('rohanos.system.default-apps') || '{}'); } catch { previousAssignments = {}; }
    const nextDefaults = { ...getSettings().defaultApps };
    ['text', 'image'].forEach(category => {
      if (assignments[category]) nextDefaults[category] = assignments[category];
      else if (previousAssignments[category] && nextDefaults[category] === previousAssignments[category]) nextDefaults[category] = category === 'text' ? 'notepad' : 'photos';
    });
    localStorage.setItem('rohanos.system.default-apps', JSON.stringify(assignments));
    updateSettings({ defaultApps: nextDefaults });
  }).catch(error => {
    console.info('Nexora background sync is not available yet:', error.message);
  });
}

startSession(launchDesktop);

window.RohanOS = {
  openApp,
  openFile,
  toast,
  settings: getSettings,
  updateSettings,
  isSetupComplete,
  lock: lockSession,
  signOut: signOutSession,
  restart: restartSession,
  shutdown: shutdownSession
};

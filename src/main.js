import { applySettings, getSettings, updateSettings } from './system/store.js';
import { initWindowManager, openApp, openFile } from './system/window-manager.js';
import { initShell, startDesktop } from './system/shell.js';
import { startSession, lockSession, signOutSession, restartSession, shutdownSession, isSetupComplete } from './system/setup.js';
import { toast } from './system/ui.js';
import { cloudConfigured, cloudAdminListSystemApps, cloudUser, cloudRegisterDevice } from './system/cloud.js';
import { installProject } from './system/custom-apps.js';

applySettings();
initWindowManager();
initShell();

function launchDesktop() {
  // Start the local desktop immediately. Cloud sign-in/device sync must never
  // block the shell from rendering or make the whole OS appear frozen.
  startDesktop();

  if (!cloudConfigured()) return;
  Promise.resolve().then(async () => {
    const user = await cloudUser();
    if (!user) return;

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

    const defaults = await cloudAdminListSystemApps();
    defaults.filter(item => item.enabled !== false).forEach(item => {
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
      const category = item.package?.default_for;
      if (category === 'text' || category === 'image') {
        updateSettings({ defaultApps: { ...getSettings().defaultApps, [category]: 'custom-system-' + item.id } });
      }
    });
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

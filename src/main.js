import { applySettings, getSettings, updateSettings } from './system/store.js';
import { initWindowManager, openApp, openFile } from './system/window-manager.js';
import { initShell, startDesktop } from './system/shell.js';
import { startSession, lockSession, signOutSession, restartSession, shutdownSession, isSetupComplete } from './system/setup.js';
import { toast } from './system/ui.js';
import { cloudConfigured, cloudAdminListSystemApps } from './system/cloud.js';
import { installProject } from './system/custom-apps.js';

applySettings();
initWindowManager();
initShell();

async function launchDesktop() {
  if (cloudConfigured()) {
    try {
      const defaults = await cloudAdminListSystemApps();
      defaults.forEach(item => installProject({
        id: 'system-' + item.id,
        name: item.name,
        slug: item.id,
        kind: 'app',
        files: item.package || {},
        metadata: { creator: 'Nexora', description: item.description, iconUrl: item.icon_url || '', permissions: item.package?.permissions || {} },
        published: true,
        systemDefault: true,
        updatedAt: Date.now()
      }));
    } catch (error) {
      console.info('Nexora default apps are not available yet:', error.message);
    }
  }
  startDesktop();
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

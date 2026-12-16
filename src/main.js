import { applySettings, getSettings, updateSettings } from './system/store.js';
import { initWindowManager, openApp, openFile } from './system/window-manager.js';
import { initShell, startDesktop } from './system/shell.js';
import { startSession, lockSession, signOutSession, restartSession, shutdownSession, isSetupComplete } from './system/setup.js';
import { toast } from './system/ui.js';

applySettings();
initWindowManager();
initShell();

startSession(() => startDesktop());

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

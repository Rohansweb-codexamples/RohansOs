import { filesApp } from '../../apps/files/app.js';
import { browserApp } from '../../apps/browser/app.js';
import { notepadApp } from '../../apps/notepad/app.js';
import { photosApp } from '../../apps/photos/app.js';
import { paintApp } from '../../apps/paint/app.js';
import { calculatorApp } from '../../apps/calculator/app.js';
import { terminalApp } from '../../apps/terminal/app.js';
import { notesApp } from '../../apps/notes/app.js';
import { settingsApp } from '../../apps/settings/app.js';
import { appStoreApp } from '../../apps/app-store/app.js';
import { developerStudioApp } from '../../apps/developer-studio/app.js';
import { adminStudioApp } from '../../apps/admin-studio/app.js';
import { nexoraApp } from '../../apps/nexora/app.js';
import { mediaPlayerApp } from '../../apps/media-player/app.js';
import { getInstalledApps } from './custom-apps.js';

export const APP_REGISTRY = [
  filesApp, browserApp, notepadApp, photosApp, paintApp, calculatorApp,
  terminalApp, notesApp, settingsApp, appStoreApp, developerStudioApp, adminStudioApp, nexoraApp, mediaPlayerApp,
  ...getInstalledApps()
];

document.addEventListener('rohanos:apps', () => {
  const builtIn = APP_REGISTRY.filter(app => !app.id.startsWith('custom-'));
  APP_REGISTRY.splice(0, APP_REGISTRY.length, ...builtIn, ...getInstalledApps());
});

export function appById(id) {
  return APP_REGISTRY.find(app => app.id === id) || null;
}

import { filesApp } from '../../apps/files/app.js';
import { browserApp } from '../../apps/browser/app.js';
import { notepadApp } from '../../apps/notepad/app.js';
import { photosApp } from '../../apps/photos/app.js';
import { paintApp } from '../../apps/paint/app.js';
import { calculatorApp } from '../../apps/calculator/app.js';
import { terminalApp } from '../../apps/terminal/app.js';
import { notesApp } from '../../apps/notes/app.js';
import { settingsApp } from '../../apps/settings/app.js';

export const APP_REGISTRY = [
  filesApp,
  browserApp,
  notepadApp,
  photosApp,
  paintApp,
  calculatorApp,
  terminalApp,
  notesApp,
  settingsApp
];

export function appById(id) {
  return APP_REGISTRY.find(app => app.id === id) || null;
}

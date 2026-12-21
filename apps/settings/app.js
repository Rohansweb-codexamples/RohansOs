import { getSettings, updateSettings, subscribeSettings, WALLPAPERS, ACCENTS, formatBytes, storageUsage, resetAll } from '../../src/system/store.js';
import { glyph } from '../../src/system/icons.js';
import { toast, confirmDialog, escapeHtml, clearNotifications } from '../../src/system/ui.js';
import { VFS } from '../../src/system/fs.js';
import { APP_REGISTRY } from '../../src/system/apps.js';
import { replaySetup } from '../../src/system/setup.js';
import { cloudConfigured, cloudSignIn, cloudSignUp, cloudSignOut, cloudUser, cloudGetProfile, cloudSaveBackup, cloudListBackups, cloudRestoreBackup, cloudRegisterDevice, cloudListBusinessMemberships } from '../../src/system/cloud.js';

const SECTIONS = [
  { id: 'system', label: 'System', icon: 'monitor' },
  { id: 'personalisation', label: 'Personalisation', icon: 'palette' },
  { id: 'apps', label: 'Apps', icon: 'apps' },
  { id: 'accounts', label: 'Accounts', icon: 'user' },
  { id: 'time', label: 'Time & language', icon: 'clock' },
  { id: 'accessibility', label: 'Accessibility', icon: 'accessibility' },
  { id: 'privacy', label: 'Privacy & security', icon: 'shield' },
  { id: 'about', label: 'About', icon: 'info' }
];

const INSTALLED_APPS = [
  ['files', 'File Explorer', '24.6 MB'],
  ['browser', 'Rohan Browser', '18.2 MB'],
  ['notepad', 'Notepad', '3.1 MB'],
  ['photos', 'Photos', '41.8 MB'],
  ['calculator', 'Calculator', '2.4 MB'],
  ['paint', 'Paint', '12.9 MB'],
  ['terminal', 'Terminal', '7.6 MB'],
  ['notes', 'Sticky Notes', '5.2 MB'],
  ['settings', 'Settings', '1.8 MB'],
  ['app-store', 'App Store', 'Built in'],
  ['developer-studio', 'Developer Studio', 'Built in'],
  ['admin-studio', 'Nexora Admin Studio', 'Built in']
];

function getPath(object, path) {
  return path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), object);
}

function patchFor(path, value) {
  const parts = path.split('.');
  if (parts.length === 1) return { [path]: value };
  return { [parts[0]]: { ...getSettings()[parts[0]], [parts[1]]: value } };
}

function row(title, desc, control) {
  return `<div class="setting-row"><div class="setting-copy"><b>${title}</b>${desc ? `<small>${desc}</small>` : ''}</div><div class="setting-control">${control}</div></div>`;
}

function toggle(key, title, desc) {
  const checked = getPath(getSettings(), key);
  return row(title, desc, `<span class="switch"><input type="checkbox" data-toggle="${key}" ${checked ? 'checked' : ''}><i></i></span>`);
}

function selectRow(key, title, desc, options) {
  const value = getPath(getSettings(), key);
  return row(title, desc, `<select class="select" data-select="${key}">${options.map(([val, label]) => `<option value="${val}"${String(val) === String(value) ? ' selected' : ''}>${label}</option>`).join('')}</select>`);
}

function pageHead(title, lead) {
  return `<div class="settings-page-head"><h1>${title}</h1><p>${lead}</p></div>`;
}

function card(title, icon, body) {
  return `<div class="settings-card"><div class="card-title">${glyph(icon)}<span>${title}</span></div>${body}</div>`;
}

export const settingsApp = {
  id: 'settings',
  name: 'Settings',
  icon: 'settings',
  width: 1060,
  height: 690,
  render(root, api) {
    let section = SECTIONS.some(item => item.id === api.options.section) ? api.options.section : 'system';
    let internal = false;

    root.innerHTML = `
      <div class="settings">
        <aside class="settings-nav">
          <div class="settings-profile">
            <span class="avatar" id="settingsAvatar">R</span>
            <span class="settings-profile-copy"><b id="settingsProfileName">Rohan</b><small id="settingsProfileDevice">ROHAN-PC</small></span>
          </div>
          <div class="settings-nav-list" id="settingsNav"></div>
          <div class="settings-nav-foot">RohanOS 1.0 · Build 22631</div>
        </aside>
        <section class="settings-content" id="settingsContent"></section>
      </div>`;

    const nav = root.querySelector('#settingsNav');
    const content = root.querySelector('#settingsContent');

    function renderChrome() {
      const s = getSettings();
      root.querySelector('#settingsAvatar').textContent = (s.userName || 'R').charAt(0).toUpperCase();
      root.querySelector('#settingsAvatar').style.background = s.avatarColor;
      root.querySelector('#settingsProfileName').textContent = s.userName;
      root.querySelector('#settingsProfileDevice').textContent = s.deviceName;
      nav.innerHTML = SECTIONS.map(item => `<button class="settings-nav-item${item.id === section ? ' active' : ''}" data-section="${item.id}">${glyph(item.icon)}<span>${item.label}</span></button>`).join('');
      nav.querySelectorAll('[data-section]').forEach(button => {
        button.onclick = () => {
          section = button.dataset.section;
          renderChrome();
          renderSection();
        };
      });
    }

    function update(patch) {
      internal = true;
      updateSettings(patch);
      internal = false;
      renderChrome();
    }

    function sectionSystem() {
      const s = getSettings();
      const used = storageUsage();
      const percent = Math.min(100, Math.round((used / (5 * 1024 * 1024)) * 100));
      return `
        ${pageHead('System', 'Display, sound, storage and device details for this PC.')}
        ${card('Device', 'monitor', `
          ${row('Device name', 'This name appears across RohanOS.', `<div class="inline-field"><input class="text-input" id="deviceNameInput" value="${escapeHtml(s.deviceName)}" maxlength="24"><button class="btn small" id="deviceNameSave">Rename</button></div>`)}
          ${toggle('showDesktopIcons', 'Show desktop icons', 'Display shortcuts for files and This PC on the desktop.')}
        `)}
        ${card('Display', 'display', `
          ${row('Brightness', 'Adjust the brightness of the whole desktop.', `<div class="range-wrap"><input type="range" id="brightnessRange" min="30" max="100" value="${s.brightness}"><span class="range-value" id="brightnessValue">${s.brightness}%</span></div>`)}
          ${toggle('nightLight', 'Night light', 'Warm the colours to help your eyes at night.')}
          ${selectRow('textScale', 'Text size', 'Scale the text and controls inside app windows.', [['85', 'Smaller'], ['100', 'Recommended'], ['110', 'Larger'], ['125', 'Largest']])}
        `)}
        ${card('Sound', 'volume', `
          ${row('Volume', 'Master volume for system sounds.', `<div class="range-wrap"><input type="range" id="volumeRange" min="0" max="100" value="${s.volume}"><span class="range-value" id="volumeValue">${s.volume}%</span></div>`)}
          ${toggle('sounds', 'System sounds', 'Play a soft sound for notifications.')}
        `)}
        ${card('Storage', 'cloud', `
          <div class="storage-row"><div class="storage-bar"><i style="width:${Math.max(percent, 2)}%"></i></div><span>${formatBytes(used)} of 5 MB used</span></div>
          ${row('Temporary files', 'Notifications and recent file history.', '<button class="btn small" id="clearTemp">Clear</button>')}
          <p class="card-note">Documents, pictures and settings are stored in this browser's local storage.</p>
        `)}
        ${card('Power', 'power', `
          <div class="button-row"><button class="btn" data-power="lock">${glyph('lock')}Lock</button><button class="btn" data-power="restart">${glyph('restart')}Restart</button><button class="btn danger" data-power="shutdown">${glyph('power')}Shut down</button></div>
        `)}`;
    }

    function sectionPersonalisation() {
      const s = getSettings();
      return `
        ${pageHead('Personalisation', 'Make the desktop, taskbar and apps look the way you want.')}
        ${card('Theme', 'palette', `
          <div class="theme-grid">
            <button class="theme-card dark${s.theme === 'dark' ? ' selected' : ''}" data-theme="dark"><span class="theme-preview dark-preview"><i></i><i></i></span><b>Midnight glass</b><small>Recommended</small></button>
            <button class="theme-card light${s.theme === 'light' ? ' selected' : ''}" data-theme="light"><span class="theme-preview light-preview"><i></i><i></i></span><b>Cloud light</b><small>Bright and airy</small></button>
          </div>
        `)}
        ${card('Accent colour', 'brush', `
          <div class="accent-grid">${ACCENTS.map(accent => `<button class="accent-swatch${s.accent.toLowerCase() === accent.hex.toLowerCase() ? ' selected' : ''}" style="--swatch:${accent.hex}" data-accent="${accent.hex}" title="${accent.name}" aria-label="${accent.name}"></button>`).join('')}</div>
          <p class="card-note">Accent colour is used for selections, switches, the taskbar and highlights.</p>
        `)}
        ${card('Wallpaper', 'photos', `
          <div class="wallpaper-grid">${WALLPAPERS.map(wp => `<button class="wp-card${s.wallpaper === wp.id ? ' selected' : ''}" data-wallpaper="${wp.id}"><span class="wp-swatch" data-wp="${wp.id}"></span><b>${wp.name}</b><small>${wp.hint}</small></button>`).join('')}</div>
        `)}
        ${card('Effects', 'apps', `
          ${toggle('transparency', 'Transparency effects', 'Frosted glass behind windows, the taskbar and menus.')}
          ${toggle('animations', 'Animation effects', 'Slide and fade transitions across the shell.')}
          ${toggle('showDesktopIcons', 'Show desktop icons', 'Hide every shortcut without deleting files.')}
        `)}
        ${card('Taskbar', 'taskview', `
          <div class="taskbar-style-grid">
            ${[['windows','Windows 11','Centred, familiar and balanced'],['classic','Classic','Left-aligned and traditional'],['dock','Linux dock','Compact app dock'],['floating','Floating','Detached glass taskbar']].map(([id,name,desc]) => `<button class="taskbar-style-option${(s.taskbarStyle || 'windows') === id ? ' selected' : ''}" data-taskbar-style="${id}" data-style="${id}"><span class="taskbar-style-preview"></span><b>${name}</b><small>${desc}</small></button>`).join('')}
          </div>
          ${row('Taskbar alignment', 'Choose where the taskbar icons sit.', `<div class="segmented"><button class="seg-btn${s.taskbar === 'center' ? ' active' : ''}" data-align="center">Centre</button><button class="seg-btn${s.taskbar === 'left' ? ' active' : ''}" data-align="left">Left</button></div>`)}
          ${row('Position', 'Choose the edge of your screen.', `<div class="segmented"><button class="seg-btn${(s.taskbarPosition || 'bottom') === 'bottom' ? ' active' : ''}" data-taskbar-position="bottom">Bottom</button><button class="seg-btn${s.taskbarPosition === 'top' ? ' active' : ''}" data-taskbar-position="top">Top</button></div>`)}
          ${row('Taskbar size', 'Set the height of the taskbar.', `<div class="segmented"><button class="seg-btn${(s.taskbarSize || 'comfortable') === 'compact' ? ' active' : ''}" data-taskbar-size="compact">Compact</button><button class="seg-btn${(s.taskbarSize || 'comfortable') === 'large' ? ' active' : ''}" data-taskbar-size="large">Large</button><button class="seg-btn${(s.taskbarSize || 'comfortable') === 'comfortable' ? ' active' : ''}" data-taskbar-size="comfortable">Normal</button></div>`)}
          ${toggle('clock24', '24-hour clock', 'Show the taskbar clock using 24-hour time.')}
          ${toggle('showSeconds', 'Show seconds', 'Include seconds in the taskbar clock.')}
        `)}`;
    }

    function sectionApps() {
      const s = getSettings();
      return `
        ${pageHead('Apps', 'Default apps, startup apps and everything installed on this PC.')}
        ${card('Default apps', 'apps', `
          ${row('Text documents', 'App used when you open .txt and .md files.', `<select class="select" data-default-app="text">${APP_REGISTRY.filter(app => !['settings','app-store','developer-studio','admin-studio'].includes(app.id)).map(app => '<option value="'+escapeHtml(app.id)+'"'+(s.defaultApps.text === app.id ? ' selected' : '')+'>'+escapeHtml(app.name)+'</option>').join('')}</select>`)}
          ${row('Images', 'App used when you open pictures.', `<select class="select" data-default-app="image">${APP_REGISTRY.filter(app => ['photos','paint'].includes(app.id) || app.id.startsWith('custom-')).map(app => '<option value="'+escapeHtml(app.id)+'"'+(s.defaultApps.image === app.id ? ' selected' : '')+'>'+escapeHtml(app.name)+'</option>').join('')}</select>`)}
        `)}
        ${card('Startup apps', 'restart', `
          ${INSTALLED_APPS.map(([id, name]) => row(name, id === 'settings' ? 'Opens when you sign in' : 'Start this app when you sign in', `<span class="switch"><input type="checkbox" data-startup="${id}" ${s.startupApps.includes(id) ? 'checked' : ''}><i></i></span>`)).join('')}
          <p class="card-note">Startup apps open a moment after you sign in.</p>
        `)}
        ${card('Installed apps', 'apps', `
          <div class="app-list">${INSTALLED_APPS.map(([id, name, size]) => `<div class="app-list-row"><span class="app-list-icon tile-${id}">${glyph(id === 'files' ? 'folder' : id === 'settings' ? 'gear' : id === 'browser' ? 'globe' : id === 'notes' ? 'notes' : id === 'terminal' ? 'terminal' : id === 'paint' ? 'paint' : id === 'photos' ? 'photos' : id === 'calculator' ? 'calculator' : id === 'app-store' ? 'store' : id === 'developer-studio' ? 'developer' : id === 'admin-studio' ? 'shield' : 'notepad')}</span><span class="app-list-copy"><b>${name}</b><small>Version 1.0 · ${size}</small></span><button class="btn small" data-open-app="${id}">Open</button></div>`).join('')}</div>
        `)}`;
    }

    function sectionAccounts() {
      const s = getSettings();
      return `
        ${pageHead('Accounts', 'Your profile, sign-in options and account security.')}
        ${card('Your info', 'user', `
          <div class="profile-row"><span class="avatar xl" id="accountAvatar" style="background:${s.avatarColor}">${(s.userName || 'R').charAt(0).toUpperCase()}</span><div><b class="profile-name">${escapeHtml(s.userName)}</b><small id="nexoraRole">Local account · Device profile</small></div></div>
          ${row('Display name', 'Shown on the lock screen, Start and Settings.', `<div class="inline-field"><input class="text-input" id="displayNameInput" value="${escapeHtml(s.userName)}" maxlength="24"><button class="btn small" id="displayNameSave">Save</button></div>`)}
          ${row('Avatar colour', 'Choose the colour of your account picture.', `<div class="accent-grid small">${ACCENTS.map(accent => `<button class="accent-swatch${s.avatarColor.toLowerCase() === accent.hex.toLowerCase() ? ' selected' : ''}" style="--swatch:${accent.hex}" data-avatar="${accent.hex}" aria-label="${accent.name}"></button>`).join('')}</div>`)}
        `)}
        ${card('Nexora account', 'cloud', `
          <div class="nexora-account-status" id="nexoraAccountStatus">Checking Nexora account…</div>
          <div class="nexora-account-summary"><div><b>One account. Your Nexora apps.</b><small>Connect your RohanOS PC to your Nexora identity, backups and published apps.</small></div><div class="button-row"><a class="btn" href="account.html" target="_blank" rel="noopener">Manage Nexora account</a><button class="btn primary" id="nexoraOpenAuth">Connect Nexora</button></div></div>
          <div class="nexora-auth-window" id="nexoraAuthWindow" hidden>
            <button class="nexora-auth-backdrop" id="nexoraAuthBackdrop" aria-label="Close sign in"></button>
            <section class="nexora-auth-dialog" role="dialog" aria-modal="true" aria-labelledby="nexoraAuthTitle">
              <header><div><span>NEXORA ACCOUNT</span><h2 id="nexoraAuthTitle">Sign in to Nexora</h2></div><button class="tool-btn" id="nexoraAuthClose" aria-label="Close">×</button></header>
              <p>Use your Nexora account to connect this RohanOS PC.</p>
              <label class="nexora-auth-field">Email address<input class="text-input" id="nexoraEmail" type="email" autocomplete="email" placeholder="you@example.com"></label>
              <label class="nexora-auth-field">Password<input class="text-input" id="nexoraPassword" type="password" autocomplete="current-password" placeholder="Your Nexora password"></label>
              <div class="button-row"><button class="btn primary" id="nexoraLogin">Sign in</button><button class="btn" id="nexoraCreate">Create account</button><button class="btn" id="nexoraLogout" hidden>Sign out</button></div>
              <div class="nexora-auth-foot">Your password is handled securely by Nexora authentication.</div>
            </section>
          </div>
          <div class="button-row"><button class="btn" id="nexoraBackup">Back up this device</button><button class="btn" id="nexoraRestore">Restore backup</button></div>
          <div id="nexoraBackupStatus" class="card-note"></div>
        `)}
        ${card('Sign-in options', 'lock', `
          ${row('PIN', 'Four digits, used on the lock screen.', `<div class="inline-field"><input class="text-input pin-input" id="pinInput" type="password" inputmode="numeric" maxlength="4" value="${escapeHtml(s.pin)}"><button class="btn small" id="pinSave">Update</button></div>`)}
          <p class="card-note">This is a demo desktop: the PIN is stored in this browser only.</p>
        `)}
        ${card('Account actions', 'power', `
          <div class="button-row"><button class="btn" data-power="lock">${glyph('lock')}Lock</button><button class="btn" data-power="signout">${glyph('user')}Sign out</button></div>
        `)}`;
    }

    function sectionTime() {
      const s = getSettings();
      const now = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date());
      return `
        ${pageHead('Time & language', 'Clock, region, keyboard and language preferences.')}
        ${card('Date & time', 'clock', `
          <div class="time-display"><b>${now}</b><small>${s.clock24 ? '24-hour clock' : '12-hour clock'}</small></div>
          ${toggle('clock24', 'Use 24-hour clock', 'Show 14:30 instead of 2:30 PM.')}
          ${toggle('showSeconds', 'Show seconds in the taskbar', 'Adds seconds to the clock.')}
          ${row('Time zone', 'Detected from this computer.', `<span class="muted-value">${Intl.DateTimeFormat().resolvedOptions().timeZone}</span>`)}
          ${row('Sync now', 'Keep the clock accurate.', '<button class="btn small" id="syncTime">Sync</button>')}
        `)}
        ${card('Region', 'globe', `
          ${selectRow('region', 'Country or region', 'Affects dates, numbers and content.', [['GB', 'United Kingdom'], ['US', 'United States'], ['IE', 'Ireland'], ['CA', 'Canada'], ['AU', 'Australia'], ['IN', 'India'], ['DE', 'Germany'], ['FR', 'France']])}
          ${selectRow('keyboard', 'Keyboard layout', 'Used for typing in apps.', [['United Kingdom', 'United Kingdom'], ['United States', 'United States'], ['German', 'German'], ['French', 'French']])}
        `)}`;
    }

    function sectionAccessibility() {
      const s = getSettings();
      return `
        ${pageHead('Accessibility', 'Make RohanOS easier to see and use.')}
        ${card('Vision', 'accessibility', `
          ${row('Text size', 'Scale text and controls inside apps.', `<div class="range-wrap"><input type="range" id="textScaleRange" min="85" max="125" step="5" value="${s.textScale}"><span class="range-value" id="textScaleValue">${s.textScale}%</span></div>`)}
          ${toggle('highContrast', 'High contrast', 'Stronger borders and solid surfaces for clarity.')}
          ${toggle('cursorLarge', 'Large cursor', 'Use a bigger pointer across the desktop.')}
        `)}
        ${card('Motion', 'apps', `
          ${toggle('reduceMotion', 'Reduce motion', 'Turn off window and panel animations.')}
          ${toggle('animations', 'Animation effects', 'Slide and fade transitions across the shell.')}
        `)}
        ${card('Keyboard', 'keyboard', `
          <p class="card-note">Shortcuts: <kbd>Ctrl</kbd> + <kbd>K</kbd> search · <kbd>Ctrl</kbd> + <kbd>S</kbd> save in Notepad · <kbd>Esc</kbd> close menus · <kbd>RohanOS launcher shortcut isn't available in a browser.</p>
        `)}`;
    }

    function sectionPrivacy() {
      return `
        ${pageHead('Privacy & security', 'Control what RohanOS remembers and shares.')}
        ${card('Permissions', 'shield', `
          ${toggle('privacy.location', 'Location', 'Allow apps to use an approximate location.')}
          ${toggle('privacy.diagnostics', 'Diagnostic data', 'Send optional usage data to improve RohanOS.')}
          ${toggle('privacy.ads', 'Tailored experiences', 'Use your activity for personalised tips.')}
          ${toggle('privacy.findMyDevice', 'Find my device', 'Remember this device for recovery.')}
        `)}
        ${card('Activity history', 'clock', `
          ${row('Recent files', 'Clear the list shown in Start and File Explorer.', '<button class="btn small" id="clearRecent">Clear</button>')}
          ${row('Notifications', 'Remove every notification from the notification centre.', '<button class="btn small" id="clearNotifsSettings">Clear</button>')}
          <p class="card-note">Your files and settings are not affected by clearing activity history.</p>
        `)}
        ${card('Security', 'lock', `
          <p class="card-note">RohanOS stores your desktop locally and uses your Nexora account when you choose to connect cloud features.</p>
        `)}`;
    }

    function sectionAbout() {
      const s = getSettings();
      const used = storageUsage();
      const specs = [
        ['Device name', s.deviceName],
        ['Edition', 'RohanOS'],
        ['Version', '1.0'],
        ['Build', 'RohanOS Web Edition'],
        ['Processor', `${navigator.hardwareConcurrency || 8} logical processors`],
        ['Installed RAM', `${navigator.deviceMemory || 8} GB`],
        ['Display', `${window.screen.width} × ${window.screen.height}`],
        ['Browser', navigator.userAgent.includes('Edg') ? 'Microsoft Edge' : navigator.userAgent.includes('Chrome') ? 'Google Chrome' : navigator.userAgent.includes('Firefox') ? 'Mozilla Firefox' : 'Web browser'],
        ['Storage used', formatBytes(used)]
      ];
      return `
        ${pageHead('About RohanOS', 'Your own desktop environment, built around Nexora.')}
        ${card('Device specifications', 'monitor', `
          <div class="spec-list">${specs.map(([label, value]) => `<div class="spec-row"><span>${label}</span><b>${value}</b></div>`).join('')}</div>
        `)}
        ${card('RohanOS', 'info', `
          <div class="about-hero"><span class="rohan-mark big"><i></i><i></i><i></i><i></i></span><div><b>RohanOS</b><small>Blue glass edition · Built for the web</small></div></div>
          <div class="button-row"><button class="btn" id="copySpecs">${glyph('copy')}Copy device info</button></div>
        `)}
        ${card('Setup experience', 'palette', `
          <p class="card-note">Run the first-time setup again to review your country, keyboard, account, privacy and appearance choices. Your existing files and apps will be kept.</p>
          <div class="button-row"><button class="btn" id="replaySetup">${glyph('palette')}Run setup again</button></div>
        `)}
        ${card('Reset this PC', 'restart', `
          <p class="card-note">Removes your files, apps and settings from this browser and starts setup again.</p>
          <div class="button-row"><button class="btn danger" id="resetPc">${glyph('restart')}Reset this PC</button></div>
        `)}`;
    }

    const renderers = {
      system: sectionSystem,
      personalisation: sectionPersonalisation,
      apps: sectionApps,
      accounts: sectionAccounts,
      time: sectionTime,
      accessibility: sectionAccessibility,
      privacy: sectionPrivacy,
      about: sectionAbout
    };

    function renderSection() {
      content.innerHTML = renderers[section]();
      bindSection();
      content.scrollTop = 0;
    }

    function bindToggles() {
      content.querySelectorAll('[data-toggle]').forEach(input => {
        input.onchange = () => {
          const path = input.dataset.toggle;
          update(patchFor(path, input.checked));
          const label = input.closest('.setting-row')?.querySelector('b')?.textContent || 'Setting';
          toast(`${label}: ${input.checked ? 'on' : 'off'}`);
          if (path === 'nightLight' || path === 'showDesktopIcons' || path === 'clock24' || path === 'showSeconds') renderSection();
        };
      });
    }

    function bindSelects() {
      content.querySelectorAll('[data-select]').forEach(select => {
        select.onchange = () => {
          const path = select.dataset.select;
          const numeric = ['textScale'].includes(path);
          update(patchFor(path, numeric ? Number(select.value) : select.value));
          toast('Setting updated');
          if (path === 'textScale') renderSection();
        };
      });
    }

    function bindSection() {
      bindToggles();
      bindSelects();

      if (section === 'system') {
        const nameInput = content.querySelector('#deviceNameInput');
        content.querySelector('#deviceNameSave').onclick = () => {
          const name = nameInput.value.trim().toUpperCase() || 'ROHAN-PC';
          update({ deviceName: name });
          toast('Device renamed to ' + name);
        };
        const brightness = content.querySelector('#brightnessRange');
        brightness.oninput = () => {
          content.querySelector('#brightnessValue').textContent = brightness.value + '%';
          update({ brightness: Number(brightness.value) });
        };
        const volume = content.querySelector('#volumeRange');
        volume.oninput = () => {
          content.querySelector('#volumeValue').textContent = volume.value + '%';
          update({ volume: Number(volume.value) });
        };
        content.querySelector('#clearTemp').onclick = () => {
          clearNotifications();
          VFS.clearRecent();
          toast('Temporary files cleared');
          renderSection();
        };
      }

      if (section === 'personalisation') {
        content.querySelectorAll('[data-theme]').forEach(button => {
          button.onclick = () => {
            update({ theme: button.dataset.theme });
            toast(button.dataset.theme === 'light' ? 'Cloud light enabled' : 'Midnight glass enabled');
            renderSection();
          };
        });
        content.querySelectorAll('[data-accent]').forEach(button => {
          button.onclick = () => {
            update({ accent: button.dataset.accent });
            renderSection();
          };
        });
        content.querySelectorAll('[data-wallpaper]').forEach(button => {
          button.onclick = () => {
            update({ wallpaper: button.dataset.wallpaper });
            renderSection();
          };
        });
        content.querySelectorAll('[data-align]').forEach(button => {
          button.onclick = () => {
            update({ taskbar: button.dataset.align });
            renderSection();
          };
        });        content.querySelectorAll('[data-taskbar-style]').forEach(button => {
          button.onclick = () => { update({ taskbarStyle: button.dataset.taskbarStyle }); renderSection(); };
        });
        content.querySelectorAll('[data-taskbar-position]').forEach(button => {
          button.onclick = () => { update({ taskbarPosition: button.dataset.taskbarPosition }); renderSection(); };
        });
        content.querySelectorAll('[data-taskbar-size]').forEach(button => {
          button.onclick = () => { update({ taskbarSize: button.dataset.taskbarSize }); renderSection(); };
        });
      }

      if (section === 'apps') {
        content.querySelectorAll('[data-default-app]').forEach(select => {
          select.onchange = () => {
            update({ defaultApps: { ...getSettings().defaultApps, [select.dataset.defaultApp]: select.value } });
            toast('Default app updated');
          };
        });
        content.querySelectorAll('[data-startup]').forEach(input => {
          input.onchange = () => {
            const id = input.dataset.startup;
            const list = new Set(getSettings().startupApps);
            if (input.checked) list.add(id);
            else list.delete(id);
            update({ startupApps: [...list] });
          };
        });
        content.querySelectorAll('[data-open-app]').forEach(button => {
          button.onclick = () => api.openApp(button.dataset.openApp);
        });
      }

      if (section === 'accounts') {
        const status = content.querySelector('#nexoraAccountStatus');
        const login = content.querySelector('#nexoraLogin');
        const create = content.querySelector('#nexoraCreate');
        const logout = content.querySelector('#nexoraLogout');
        const email = content.querySelector('#nexoraEmail');
        const password = content.querySelector('#nexoraPassword');
        const backupStatus = content.querySelector('#nexoraBackupStatus');
        const authWindow = content.querySelector('#nexoraAuthWindow');
        const openAuth = content.querySelector('#nexoraOpenAuth');
        const closeAuth = () => { if (authWindow) authWindow.hidden = true; };
        openAuth.onclick = () => { if (authWindow) authWindow.hidden = false; };
        content.querySelector('#nexoraAuthClose').onclick = closeAuth;
        content.querySelector('#nexoraAuthBackdrop').onclick = closeAuth;
        const setStatus = message => { if (status) status.textContent = message; };
        const registerDevice = async () => {
          let deviceKey = localStorage.getItem('rohanos.device.key');
          if (!deviceKey) { deviceKey = crypto.randomUUID(); localStorage.setItem('rohanos.device.key', deviceKey); }
          await cloudRegisterDevice(deviceKey, getSettings().deviceName || 'RohanOS device', { platform: navigator.platform || 'web', userAgent: navigator.userAgent });
        };
        if (!cloudConfigured()) { setStatus('Nexora sign-in is not available right now.'); if (openAuth) openAuth.disabled = true; }
        else cloudUser().then(async user => {
          if (!user) { setStatus('Not signed in · Sign in or create a Nexora account.'); return; }
          const profile = await cloudGetProfile();
          try { await registerDevice(); } catch (error) { console.warn('Nexora device registration:', error.message); }
          const memberships = await cloudListBusinessMemberships().catch(() => []);
          setStatus('Signed in as ' + user.email);
          if (email) email.value = user.email || '';
          if (password) password.hidden = true;
          if (login) login.hidden = true;
          if (create) create.hidden = true;
          if (logout) logout.hidden = false;
          if (openAuth) openAuth.textContent = 'Manage Nexora account';
          const role = content.querySelector('#nexoraRole');
          if (role) role.textContent = 'Nexora account · ' + (profile?.role === 'admin' ? 'Administrator' : memberships.some(item => item.role === 'manager') ? 'Business manager' : memberships.length ? 'Business member' : 'Standard user');
        }).catch(error => setStatus(error.message));
        login.onclick = async () => {
          try { login.disabled = true; await cloudSignIn(email.value, password.value); await registerDevice(); toast('Signed in to Nexora'); closeAuth(); renderSection(); }
          catch (e) { setStatus(e.message); login.disabled = false; }
        };
        create.onclick = async () => {
          try { create.disabled = true; await cloudSignUp(email.value, password.value, getSettings().userName); setStatus('Account created. Check your email if confirmation is enabled, then sign in.'); create.disabled = false; }
          catch (e) { setStatus(e.message); create.disabled = false; }
        };
        logout.onclick = async () => { try { await cloudSignOut(); toast('Signed out of Nexora'); renderSection(); } catch (e) { setStatus(e.message); } };
        content.querySelector('#nexoraBackup').onclick = async () => {
          try {
            const snapshot = {};
            for (let i=0;i<localStorage.length;i++) { const key=localStorage.key(i); if (key && key.startsWith('rohanos.')) snapshot[key]=localStorage.getItem(key); }
            const result = await cloudSaveBackup({ localStorage: snapshot, version: 1 }, getSettings().deviceName);
            backupStatus.textContent = 'Backup saved · ' + new Date(result.created_at).toLocaleString();
          } catch (e) { backupStatus.textContent = e.message; }
        };
        content.querySelector('#nexoraRestore').onclick = async () => {
          try {
            const backups = await cloudListBackups();
            if (!backups.length) { backupStatus.textContent = 'No backups found for this account.'; return; }
            const chosen = backups[0];
            if (!confirm('Restore the latest backup from ' + chosen.device_name + '? This replaces this browser saved RohanOS data.')) return;
            const snapshot = await cloudRestoreBackup(chosen.id);
            Object.entries(snapshot.localStorage || {}).forEach(([key,value]) => { if (key.startsWith('rohanos.')) localStorage.setItem(key,value); });
            backupStatus.textContent = 'Backup restored. Reloading RohanOS…';
            setTimeout(() => location.reload(), 500);
          } catch (e) { backupStatus.textContent = e.message; }
        };
        const nameInput = content.querySelector('#displayNameInput');
        content.querySelector('#displayNameSave').onclick = () => {
          const name = nameInput.value.trim() || 'Rohan';
          update({ userName: name });
          toast('Display name updated');
          renderSection();
        };
        content.querySelectorAll('[data-avatar]').forEach(button => {
          button.onclick = () => {
            update({ avatarColor: button.dataset.avatar });
            renderSection();
          };
        });
        const pinInput = content.querySelector('#pinInput');
        content.querySelector('#pinSave').onclick = () => {
          const pin = pinInput.value.trim();
          if (!/^\d{4}$/.test(pin)) {
            toast('PIN must be exactly four digits');
            return;
          }
          update({ pin });
          toast('PIN updated');
        };
      }

      if (section === 'time') {
        content.querySelector('#syncTime').onclick = () => toast('Clock synced with this device');
      }

      if (section === 'accessibility') {
        const scale = content.querySelector('#textScaleRange');
        scale.oninput = () => {
          content.querySelector('#textScaleValue').textContent = scale.value + '%';
          update({ textScale: Number(scale.value) });
        };
      }

      if (section === 'privacy') {
        content.querySelector('#clearRecent').onclick = () => {
          VFS.clearRecent();
          toast('Recent files cleared');
        };
        content.querySelector('#clearNotifsSettings').onclick = () => {
          clearNotifications();
          toast('Notifications cleared');
        };
      }

      if (section === 'update') {
        const button = content.querySelector('#checkUpdates');
        const progress = content.querySelector('#updateProgress');
        button.onclick = () => {
          button.disabled = true;
          progress.hidden = false;
          progress.querySelector('i').style.width = '0%';
          let value = 0;
          const timer = setInterval(() => {
            value += 8 + Math.random() * 12;
            progress.querySelector('i').style.width = Math.min(100, value) + '%';
            if (value >= 100) {
              clearInterval(timer);
              update({ updateChecked: Date.now() });
              toast('RohanOS is up to date');
              button.disabled = false;
              renderSection();
            }
          }, 220);
        };
        content.querySelector('#pauseUpdates').onchange = () => toast('Updates paused');
        content.querySelector('#insiderBtn').onclick = () => toast('You are on the list for Insider builds');
      }

      if (section === 'about') {
        content.querySelector('#replaySetup').onclick = async () => {
          const ok = await confirmDialog({ title: 'Run setup again?', message: 'RohanOS will reopen the setup experience. Your existing files, apps and settings will be kept; you can review the setup choices again.', confirmText: 'Run setup' });
          if (ok) replaySetup();
        };
        content.querySelector('#copySpecs').onclick = () => {
          const s = getSettings();
          const text = `RohanOS\nDevice: ${s.deviceName}\nVersion 1.0 (Build 22631.4890)\nProcessor: ${navigator.hardwareConcurrency || 8} logical processors\nRAM: ${navigator.deviceMemory || 8} GB`;
          navigator.clipboard?.writeText(text).then(() => toast('Device info copied')).catch(() => toast('Could not copy device info'));
        };
        content.querySelector('#resetPc').onclick = async () => {
          const ok = await confirmDialog({ title: 'Reset this PC?', message: 'All files, apps and settings stored in this browser will be erased and setup will start again.', confirmText: 'Reset', danger: true });
          if (!ok) return;
          resetAll();
          try { sessionStorage.removeItem('rohanos.unlocked'); } catch { /* ignore */ }
          location.reload();
        };
      }

      content.querySelectorAll('[data-power]').forEach(button => {
        button.onclick = () => {
          const action = button.dataset.power;
          if (action === 'lock') window.RohanOS?.lock();
          if (action === 'signout') window.RohanOS?.signOut();
          if (action === 'restart') window.RohanOS?.restart();
          if (action === 'shutdown') window.RohanOS?.shutdown();
        };
      });
    }

    renderChrome();
    renderSection();

    const off = subscribeSettings(() => {
      if (internal) return;
      if (content.contains(document.activeElement)) return;
      renderChrome();
      renderSection();
    });
    api.onClose(off);
    api.onReopen = options => {
      if (options && SECTIONS.some(item => item.id === options.section)) {
        section = options.section;
        renderChrome();
        renderSection();
      }
    };
  }
};

import { getSettings, updateSettings, ACCENTS, WALLPAPERS } from './store.js';
import { glyph } from './icons.js';
import { toast } from './ui.js';
import { cloudConfigured, cloudSignIn, cloudSignUp, cloudUser, cloudEnrollBusinessDevice, cloudHasAccountPin, cloudVerifyAccountPin, cloudListMfaFactors, cloudEnrollTotp, cloudVerifyTotpEnrollment, cloudChallengeMfa, cloudVerifyMfaChallenge, cloudSignOut } from './cloud.js';


const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const STEPS = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'use', label: 'Personal or business' },
  { id: 'region', label: 'Country' },
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'network', label: 'Connection' },
  { id: 'account', label: 'Profile' },
  { id: 'security', label: 'PIN' },
  { id: 'nexora', label: 'Nexora sign-in' },
  { id: 'mfa', label: 'Authenticator' },
  { id: 'businessDevice', label: 'Company device' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'taskbar', label: 'Taskbar' },
  { id: 'wallpaper', label: 'Wallpaper' },
  { id: 'ready', label: 'Ready' }
];

const REGIONS = [['GB', 'United Kingdom'], ['US', 'United States'], ['IE', 'Ireland'], ['CA', 'Canada'], ['AU', 'Australia'], ['IN', 'India'], ['DE', 'Germany'], ['FR', 'France']];
const KEYBOARDS = ['United Kingdom', 'United States', 'German', 'French'];

let draft = null;
let step = 0;
let desktopStarter = () => {};
let lockCallback = null;
let signinOpen = false;
let nexoraSigninMode = false;

function el(selector) {
  return document.querySelector(selector);
}

function getOrCreateSetupDeviceKey() {
  const key = 'rohanos.device.key.v1';
  let value = localStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    localStorage.setItem(key, value);
  }
  return value;
}

export function isSetupComplete() {
  return !!getSettings().setupComplete;
}

function capture(validate = true) {
  const region = el('#setupRegion');
  if (region) draft.region = region.value;
  const keyboard = el('#setupKeyboard');
  if (keyboard) draft.keyboard = keyboard.value;
  const name = el('#setupName');
  if (name) draft.userName = name.value.trim() || 'Rohan';
  const device = el('#setupDevice');
  if (device) draft.deviceName = (device.value.trim() || 'ROHAN-PC').toUpperCase();
  const pin = el('#setupPin');
  if (pin) {
    const value = pin.value.trim();
    if (validate && !/^\d{4,8}$/.test(value)) {
      const error = el('#setupPinError');
      if (error) error.textContent = 'Enter 4 to 8 digits.';
      pin.focus();
      return false;
    }
    if (/^\d{4,8}$/.test(value)) draft.pin = value;
  }
  return true;
}

function stepWelcome() {
  return `
    <div class="setup-art">${'<span class="rohan-mark big"><i></i><i></i><i></i><i></i></span>'}</div>
    <span class="setup-kicker">ROHANOS FIRST-RUN SETUP</span>
    <h1>Welcome to RohanOS</h1>
    <p class="setup-lead">Your own desktop environment, with Nexora apps, personal files and a look you can make your own. Let's get RohanOS ready.</p>
    <ul class="setup-points">
      <li><span>${glyph('folder')}</span>Files, folders, Notepad and a working Recycle Bin</li>
      <li><span>${glyph('apps')}</span>Apps, Terminal, Paint, Photos and a browser</li>
      <li><span>${glyph('palette')}</span>Wallpaper, accent colour, taskbar and accessibility settings</li>
    </ul>`;
}

function stepUse() {
  return `
    <span class="setup-kicker">STEP ${step + 1} · YOUR ROHANOS SPACE</span>
    <h1>How will you use RohanOS?</h1>
    <p class="setup-lead">Choose the home screen and workspace that best fits you. You can change this later in Settings.</p>
    <div class="setup-use-grid">
      <button type="button" class="setup-use-card${draft.accountType === 'personal' ? ' selected' : ''}" data-setup-use="personal">
        <span class="setup-use-art personal">${glyph('home')}</span>
        <b>Personal</b><small>Your own apps, files, photos and everyday projects.</small><span class="setup-use-check">${glyph('check')}</span>
      </button>
      <button type="button" class="setup-use-card${draft.accountType === 'business' ? ' selected' : ''}" data-setup-use="business">
        <span class="setup-use-art business">${glyph('building')}</span>
        <b>Business</b><small>A work-focused home with Nexora Business tools and organisation access.</small><span class="setup-use-check">${glyph('check')}</span>
      </button>
    </div>
    <div class="setup-hint">Business features require a Nexora Business account or an invitation from your administrator.</div>`;
}

function stepRegion() {
  return `
    <span class="setup-kicker">STEP ${step + 1} · REGION</span>
    <h1>Set your region</h1>
    <p class="setup-lead">Choose the country or region RohanOS should use for dates, numbers and regional formats.</p>
    <div class="setup-fields">
      <label>Country or region<select id="setupRegion">${REGIONS.map(([code, label]) => `<option value="${code}"${draft.region === code ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
    </div>
    <div class="setup-hint">You can change this later in Settings.</div>`;
}

function stepKeyboard() {
  return `
    <span class="setup-kicker">TYPING PREFERENCES</span>
    <h1>Choose your keyboard</h1>
    <p class="setup-lead">Select the keyboard layout that matches the keys on your physical keyboard.</p>
    <div class="setup-fields"><label>Keyboard layout<select id="setupKeyboard">${KEYBOARDS.map(name => `<option${draft.keyboard === name ? ' selected' : ''}>${name}</option>`).join('')}</select></label></div>
    <div class="setup-network" style="margin-top:20px"><span class="setup-network-dot online"></span><div><b>${draft.keyboard} keyboard</b><small>You can change this later in Settings → Time & language.</small></div></div>`;
}
function stepNetwork() {
  const online = navigator.onLine;
  return `
    <span class="setup-kicker">STEP ${step + 1} · NETWORK</span>
    <h1>${online ? "You're connected" : 'You appear to be offline'}</h1>
    <p class="setup-lead">RohanOS uses the internet connection already active on this computer. A browser cannot scan Wi-Fi networks or read passwords.</p>
    <div class="setup-network">
      <span class="setup-network-dot ${online ? 'online' : 'offline'}"></span>
      <div><b>${online ? 'Internet connection detected' : 'No connection detected'}</b><small>${online ? 'Your existing connection is available. Setup can continue.' : 'You can finish setup now and connect through your computer’s network settings.'}</small></div>
    </div>
    <div class="setup-hint">The Browser app opens public websites in a window.</div>`;
}

function stepAccount() {
  return `
    <span class="setup-kicker">STEP ${step + 1} · ACCOUNT</span>
    <h1>Who's using this PC?</h1>
    <p class="setup-lead">Give this device a name and create the account you'll use to sign in.</p>
    <div class="setup-account-preview">
      <span class="avatar xl" id="setupAvatar" style="background:${draft.avatarColor}">${(draft.userName || 'R').charAt(0).toUpperCase()}</span>
      <div class="setup-avatar-colours">${ACCENTS.map(accent => `<button class="accent-swatch${draft.avatarColor.toLowerCase() === accent.hex.toLowerCase() ? ' selected' : ''}" style="--swatch:${accent.hex}" data-setup-avatar="${accent.hex}" aria-label="${accent.name}"></button>`).join('')}</div>
    </div>
    <div class="setup-fields">
      <label>Your name<input id="setupName" value="${draft.userName}" maxlength="24" autocomplete="off"></label>
      <label>Device name<input id="setupDevice" value="${draft.deviceName}" maxlength="24" autocomplete="off"></label>
    </div>
    <div class="setup-hint">Your name appears on the lock screen and your device name helps identify this PC.</div>`;
}

function stepSecurity() {
  return `
    <span class="setup-kicker">LOCAL DEVICE SECURITY</span>
    <h1>Create your sign-in PIN</h1>
    <p class="setup-lead">This PIN unlocks this RohanOS device. It is separate from your Nexora password.</p>
    <div class="setup-fields">
      <label>Four to eight-digit device PIN<input id="setupPin" type="password" inputmode="numeric" maxlength="8" value="${draft.pin || ''}" autocomplete="off"></label>
      <div class="setup-pin-note"><b>Only used on this device</b><small>Your device PIN is stored on this RohanOS installation. You can change it later in Settings.</small></div>
    </div>
    <div class="setup-field-error" id="setupPinError"></div>`;
}

function stepNexora() {
  return `
    <span class="setup-kicker">STEP ${step + 1} · NEXORA ACCOUNT</span>
    <h1>Connect your Nexora account</h1>
    <p class="setup-lead">Sign in once to connect this RohanOS PC to your Nexora apps, App Store, backups and account.</p>
    <div class="setup-nexora-box">
      <div class="setup-nexora-mark">N</div>
      <div><b>One Nexora account across your devices</b><small>${draft.accountType === 'business' ? 'Sign in is required to sync your files and settings across devices.' : 'Sign in to sync your personal files, settings and apps across devices.'}</small></div>
    </div>
    ${cloudConfigured() ? `
      <div class="setup-fields">
        <label>Nexora email<input id="setupNexoraEmail" type="email" autocomplete="email" placeholder="you@example.com"></label>
        <label>Nexora password<input id="setupNexoraPassword" type="password" autocomplete="current-password" placeholder="Your Nexora password"></label>
      </div>
      <div class="setup-nexora-actions"><button class="btn primary" type="button" id="setupNexoraSignIn">Sign in</button><button class="btn" type="button" id="setupNexoraCreate">Create Nexora account</button></div>
    ` : `<div class="setup-hint">Nexora cloud isn't connected. Connect the Nexora service before finishing setup.</div>`}
    <div class="setup-nexora-status" id="setupNexoraStatus">${draft.nexoraConnected ? 'Already connected to Nexora.' : draft.accountType === 'business' ? 'Sign in is required to continue.' : 'Not connected · Sign in is required to continue.'}</div>
    <div class="setup-hint">Your device PIN is for this device. Your Nexora password protects your account. Business device enrolment remains optional.</div>`;
}

function stepMfa() {
  const setup = draft.mfaSetup || {};
  const business = draft.accountType === 'business';
  return `
    <span class="setup-kicker">NEXORA ACCOUNT SECURITY</span>
    <h1>Protect your Nexora account</h1>
    <p class="setup-lead">${business
      ? 'Authenticator verification is strongly recommended for business accounts, especially administrators and managers.'
      : 'Add another layer of protection with an authenticator app. You can also do this later in Nexora Account settings.'}</p>
    <div class="setup-mfa-card">
      <div class="setup-mfa-icon">${glyph('shield')}</div>
      <div><b>Two-step verification</b><small>Use an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password. You will enter a fresh six-digit code when signing in.</small></div>
    </div>
    <div id="setupMfaStatus" class="setup-nexora-status">${setup.verified ? 'Authenticator verified for this Nexora account.' : setup.existing ? 'Your existing authenticator is ready. Verify it to continue.' : setup.factorId ? 'Scan the QR code and verify the code to finish.' : 'MFA is optional during setup. You can skip this step.'}</div>
    ${setup.existing ? `
      <div class="setup-mfa-enrol"><p>Your authenticator is already connected. Enter its current code to verify your sign-in.</p><label>Six-digit verification code<input id="setupMfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></label><button class="btn primary" id="setupMfaVerify" type="button" ${setup.verified ? 'disabled' : ''}>${setup.verified ? 'Verified' : 'Verify and continue'}</button></div>` : setup.qrCode ? `
      <div class="setup-mfa-enrol">
        <p>Scan this QR code in your authenticator app.</p>
        <img class="setup-mfa-qr" src="${setup.qrCode}" alt="Authenticator setup QR code">
        <label>Or enter this setup key manually<input class="setup-mfa-secret" readonly value="${setup.secret || ''}" onclick="this.select()"></label>
        <label>Six-digit verification code<input id="setupMfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></label>
        <button class="btn primary" id="setupMfaVerify" type="button" ${setup.verified ? 'disabled' : ''}>${setup.verified ? 'Verified' : 'Verify authenticator'}</button>
      </div>` : `
        <button class="btn primary" id="setupMfaStart" type="button" ${setup.verified ? 'disabled' : ''}>${setup.verified ? 'Authenticator enabled' : 'Set up authenticator'}</button>
      `}
    <div class="setup-hint">You can skip this step and enable MFA later in Nexora Account settings. Keep access to your authenticator app so you can sign in.</div>`;
}

function stepBusinessDevice() {
  return `
    <span class="setup-kicker">NEXORA BUSINESS · OPTIONAL</span>
    <h1>Connect this device to your company</h1>
    <p class="setup-lead">Your Nexora account is signed in. If your company has given you a company code, you can ask a manager to verify and enrol this PC. You can also skip this and do it later.</p>
    <div class="setup-business-enrol">
      <h2>Company device enrolment</h2>
      <p>Enter the company code and a Nexora manager's credentials. The manager must be authorised to manage this business. Your own Nexora sign-in will stay active.</p>
      <div class="setup-fields">
        <label>Company code<input id="setupBusinessCode" autocomplete="organization" placeholder="e.g. acme-ltd"></label>
        <label>Manager email<input id="setupManagerEmail" type="email" autocomplete="username" placeholder="admin@company.com"></label>
        <label>Manager password<input id="setupManagerPassword" type="password" autocomplete="current-password" placeholder="Manager's Nexora password"></label>
      </div>
      <button class="btn primary" type="button" id="setupBusinessEnroll">Verify manager & enrol device</button>
      <div class="setup-nexora-status" id="setupBusinessStatus">${draft.businessEnrolled ? 'This device is already enrolled with ' + (draft.businessName || 'your company') + '.' : 'Optional — you can continue without enrolling this device.'}</div>
    </div>
    <div class="setup-hint">You can enrol this PC later from Nexora Business Hub if you skip now.</div>`;
}

function stepPrivacy() {
  const privacy = draft.privacy;
  const items = [
    ['location', 'Location', 'Allow apps to use an approximate location.'],
    ['diagnostics', 'Diagnostic data', 'Send optional usage data to improve RohanOS.'],
    ['ads', 'Tailored experiences', 'Use your activity for personalised tips.'],
    ['findMyDevice', 'Find my device', 'Remember this device for recovery.']
  ];
  return `
    <span class="setup-kicker">STEP ${step + 1} · PRIVACY</span>
    <h1>Choose privacy settings</h1>
    <p class="setup-lead">You can change every one of these later in Settings › Privacy & security.</p>
    <div class="setup-toggles">
      ${items.map(([key, title, desc]) => `<label class="setup-toggle"><span><b>${title}</b><small>${desc}</small></span><span class="switch"><input type="checkbox" data-setup-privacy="${key}" ${privacy[key] ? 'checked' : ''}><i></i></span></label>`).join('')}
    </div>`;
}

function stepAppearance() {
  return `
    <span class="setup-kicker">STEP ${step + 1} · APPEARANCE</span>
    <h1>Choose your colour style</h1>
    <p class="setup-lead">Choose the overall look for your RohanOS desktop. You can change it any time in Settings.</p>
    <div class="setup-theme-grid">
      <button class="theme-card dark${draft.theme === 'dark' ? ' selected' : ''}" data-setup-theme="dark"><span class="theme-preview dark-preview"><i></i><i></i></span><b>Midnight glass</b><small>Dark and colourful</small></button>
      <button class="theme-card light${draft.theme === 'light' ? ' selected' : ''}" data-setup-theme="light"><span class="theme-preview light-preview"><i></i><i></i></span><b>Cloud light</b><small>Bright and airy</small></button>
    </div>
    <div class="setup-accent-row"><span>Accent colour</span><div class="accent-grid">${ACCENTS.map(accent => `<button class="accent-swatch${draft.accent.toLowerCase() === accent.hex.toLowerCase() ? ' selected' : ''}" style="--swatch:${accent.hex}" data-setup-accent="${accent.hex}" aria-label="${accent.name}"></button>`).join('')}</div></div>
`;
}

function stepTaskbar() {
  return `
    <span class="setup-kicker">PERSONALISE YOUR DESKTOP</span>
    <h1>Choose your taskbar</h1>
    <p class="setup-lead">Choose a Windows-style taskbar, a classic layout or a Linux-inspired dock. You can change it later in Settings.</p>
    <div class="taskbar-style-grid setup-taskbar-grid">${[['windows','Windows 11','Centred and familiar'],['classic','Classic','Left aligned'],['dock','Linux dock','Compact app dock'],['floating','Floating','Detached glass']].map(([id,name,desc]) => `<button class="taskbar-style-option${(draft.taskbarStyle || 'windows') === id ? ' selected' : ''}" data-setup-taskbar-style="${id}" data-style="${id}"><span class="taskbar-style-preview"></span><b>${name}</b><small>${desc}</small></button>`).join('')}</div>
    <div class="setup-taskbar-position"><span>Taskbar position</span><button type="button" class="seg-btn${(draft.taskbarPosition || 'bottom') === 'bottom' ? ' active' : ''}" data-setup-taskbar-position="bottom">Bottom</button><button type="button" class="seg-btn${draft.taskbarPosition === 'top' ? ' active' : ''}" data-setup-taskbar-position="top">Top</button></div>`;
}
function stepWallpaper() {
  return `
    <span class="setup-kicker">PERSONALISE YOUR DESKTOP</span>
    <h1>Choose your wallpaper</h1>
    <p class="setup-lead">Pick a background to finish your RohanOS look. You can change it whenever you like.</p>
    <div class="setup-wallpaper-grid">${WALLPAPERS.map(wp => `<button class="wp-card${draft.wallpaper === wp.id ? ' selected' : ''}" data-setup-wallpaper="${wp.id}"><span class="wp-swatch" data-wp="${wp.id}"></span><b>${wp.name}</b></button>`).join('')}</div>`;
}

function stepReady() {
  const region = REGIONS.find(([code]) => code === draft.region);
  return `
    <div class="setup-art small">${glyph('check')}</div>
    <span class="setup-kicker">STEP ${step + 1} · READY</span>
    <h1>You're all set, ${draft.userName}</h1>
    <p class="setup-lead">RohanOS is ready to finish setting up your desktop. This only takes a moment.</p>
    <div class="setup-summary">
      <div><span>Workspace</span><b>${draft.accountType === 'business' ? (draft.businessName || 'Business') : 'Personal'}</b></div>
      ${draft.accountType === 'business' && draft.businessEnrolled ? '<div><span>Company enrolment</span><b>Verified by company manager</b></div>' : ''}
      <div><span>Account</span><b>${draft.userName}</b></div>
      <div><span>Device</span><b>${draft.deviceName}</b></div>
      <div><span>Region</span><b>${region ? region[1] : draft.region}</b></div>
      <div><span>Keyboard</span><b>${draft.keyboard}</b></div>
      <div><span>Appearance</span><b>${draft.theme === 'light' ? 'Cloud light' : 'Midnight glass'}</b></div>
      <div><span>Taskbar</span><b>${({windows:'Windows 11',classic:'Classic',dock:'Linux dock',floating:'Floating'})[draft.taskbarStyle || 'windows']} · ${(draft.taskbarPosition || 'bottom') === 'top' ? 'Top' : 'Bottom'}</b></div>
      <div><span>Sign-in</span><b>RohanOS PIN</b></div>
      <div><span>Nexora</span><b>${draft.nexoraConnected ? 'Connected' : 'Can connect later'}</b></div>
    </div>`;
}

const STEP_VIEWS = { welcome: stepWelcome, use: stepUse, region: stepRegion, keyboard: stepKeyboard, network: stepNetwork, account: stepAccount, security: stepSecurity, nexora: stepNexora, mfa: stepMfa, businessDevice: stepBusinessDevice, privacy: stepPrivacy, appearance: stepAppearance, taskbar: stepTaskbar, wallpaper: stepWallpaper, ready: stepReady };

function activeSteps() { return STEPS.filter(item => item.id !== 'businessDevice' || draft.accountType === 'business'); }

function renderSetup() {
  const screen = el('#setupScreen');
  if (!screen) return;
  screen.hidden = false;
  el('#setupStepLabel').textContent = '';
  const steps = activeSteps();
  const current = steps[step];
  el('#setupContent').innerHTML = STEP_VIEWS[current.id]();
  el('#setupBack').disabled = step === 0;
  el('#setupNext').textContent = step === steps.length - 1 ? 'Finish setup' : step === 0 ? 'Get started' : current.id === 'businessDevice' ? 'Skip for now' : 'Continue';
  const setupIcons = { welcome:'apps', use:'home', region:'globe', keyboard:'keyboard', network:'wifi', account:'user', security:'shield', nexora:'cloud', mfa:'shield', businessDevice:'building', privacy:'lock', appearance:'palette', taskbar:'taskview', wallpaper:'image', ready:'check' };
  if (!el('#setupContent .setup-art')) {
    const art = document.createElement('div');
    art.className = 'setup-art setup-step-art';
    art.innerHTML = glyph(setupIcons[current.id] || 'apps');
    el('#setupContent').prepend(art);
  }

  screen.querySelectorAll('[data-setup-use]').forEach(button => {
    button.onclick = () => {
      draft.accountType = button.dataset.setupUse;
      screen.querySelectorAll('[data-setup-use]').forEach(other => other.classList.toggle('selected', other === button));
    };
  });
  screen.querySelectorAll('[data-setup-avatar]').forEach(button => {
    button.onclick = () => {
      draft.avatarColor = button.dataset.setupAvatar;
      const avatar = el('#setupAvatar');
      if (avatar) avatar.style.background = draft.avatarColor;
      screen.querySelectorAll('[data-setup-avatar]').forEach(other => other.classList.toggle('selected', other === button));
    };
  });
  screen.querySelectorAll('[data-setup-privacy]').forEach(input => {
    input.onchange = () => {
      draft.privacy = { ...draft.privacy, [input.dataset.setupPrivacy]: input.checked };
    };
  });
  screen.querySelectorAll('[data-setup-theme]').forEach(button => {
    button.onclick = () => {
      draft.theme = button.dataset.setupTheme;
      updateSettings({ theme: draft.theme });
      screen.querySelectorAll('[data-setup-theme]').forEach(other => other.classList.toggle('selected', other === button));
    };
  });
  screen.querySelectorAll('[data-setup-accent]').forEach(button => {
    button.onclick = () => {
      draft.accent = button.dataset.setupAccent;
      updateSettings({ accent: draft.accent });
      screen.querySelectorAll('[data-setup-accent]').forEach(other => other.classList.toggle('selected', other === button));
    };
  });
  screen.querySelectorAll('[data-setup-wallpaper]').forEach(button => {
    button.onclick = () => {
      draft.wallpaper = button.dataset.setupWallpaper;
      updateSettings({ wallpaper: draft.wallpaper });
      screen.querySelectorAll('[data-setup-wallpaper]').forEach(other => other.classList.toggle('selected', other === button));
    };
  });
  screen.querySelectorAll('[data-setup-taskbar-style]').forEach(button => {
    button.onclick = () => {
      draft.taskbarStyle = button.dataset.setupTaskbarStyle;
      updateSettings({ taskbarStyle: draft.taskbarStyle });
      screen.querySelectorAll('[data-setup-taskbar-style]').forEach(other => other.classList.toggle('selected', other === button));
    };
  });
  screen.querySelectorAll('[data-setup-taskbar-position]').forEach(button => {
    button.onclick = () => {
      draft.taskbarPosition = button.dataset.setupTaskbarPosition;
      updateSettings({ taskbarPosition: draft.taskbarPosition });
      screen.querySelectorAll('[data-setup-taskbar-position]').forEach(other => other.classList.toggle('active', other === button));
    };
  });
  const nameInput = el('#setupName');
  if (nameInput) {
    nameInput.oninput = () => {
      const avatar = el('#setupAvatar');
      if (avatar) avatar.textContent = (nameInput.value.trim() || 'R').charAt(0).toUpperCase();
    };
  }
  const nexoraStatus = el('#setupNexoraStatus');
  const nexoraEmail = el('#setupNexoraEmail');
  const nexoraPassword = el('#setupNexoraPassword');
  const nexoraSignIn = el('#setupNexoraSignIn');
  const nexoraCreate = el('#setupNexoraCreate');
  if (nexoraSignIn) nexoraSignIn.onclick = async () => {
    if (!nexoraEmail.value.trim() || !nexoraPassword.value) { if (nexoraStatus) nexoraStatus.textContent = 'Enter your Nexora email and password.'; return; }
    nexoraSignIn.disabled = true; nexoraSignIn.textContent = 'Signing in…';
    try {
      const user = await cloudSignIn(nexoraEmail.value, nexoraPassword.value);
      draft.nexoraConnected = true;
      if (nexoraStatus) nexoraStatus.textContent = 'Connected as ' + (user?.email || nexoraEmail.value.trim());
      nexoraSignIn.textContent = 'Signed in';
    } catch (error) {
      if (nexoraStatus) nexoraStatus.textContent = error.message || 'Could not sign in to Nexora.';
      nexoraSignIn.disabled = false; nexoraSignIn.textContent = 'Sign in';
    }
  };
  const mfaStart = el('#setupMfaStart');
  const mfaVerify = el('#setupMfaVerify');
  const mfaStatus = el('#setupMfaStatus');
  if (mfaStart) mfaStart.onclick = async () => {
    mfaStart.disabled = true;
    mfaStart.textContent = 'Preparing authenticator…';
    try {
      const user = await cloudUser();
      if (!user) throw new Error('Sign in to Nexora before setting up an authenticator.');
      const factors = await cloudListMfaFactors();
      const existing = (factors?.totp || []).find(factor => factor.status === 'verified');
      if (existing) {
        const challenge = await cloudChallengeMfa(existing.id);
        draft.mfaSetup = { verified: false, existing: true, factorId: existing.id, challengeId: challenge.id };
        renderSetup();
        return;
      }
      const result = await cloudEnrollTotp();
      draft.mfaSetup = {
        factorId: result.id,
        qrCode: result.totp?.qr_code || '',
        secret: result.totp?.secret || '',
        verified: false
      };
      renderSetup();
    } catch (error) {
      if (mfaStatus) mfaStatus.textContent = error.message || 'Could not start authenticator setup.';
      mfaStart.disabled = false;
      mfaStart.textContent = 'Set up authenticator';
    }
  };
  if (mfaVerify) mfaVerify.onclick = async () => {
    const codeInput = el('#setupMfaCode');
    const code = (codeInput?.value || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) {
      if (mfaStatus) mfaStatus.textContent = 'Enter the six-digit code from your authenticator app.';
      codeInput?.focus();
      return;
    }
    mfaVerify.disabled = true;
    mfaVerify.textContent = 'Verifying…';
    try {
      if (draft.mfaSetup.existing) {
        await cloudVerifyMfaChallenge(draft.mfaSetup.factorId, draft.mfaSetup.challengeId, code);
      } else {
        await cloudVerifyTotpEnrollment(draft.mfaSetup.factorId, code);
      }
      draft.mfaSetup.verified = true;
      draft.mfaSetup.secret = '';
      draft.mfaSetup.qrCode = '';
      renderSetup();
    } catch (error) {
      if (mfaStatus) mfaStatus.textContent = error.message || 'That code could not be verified. Check the time on your device and try again.';
      mfaVerify.disabled = false;
      mfaVerify.textContent = 'Verify authenticator';
    }
  };
  const mfaCode = el('#setupMfaCode');
  if (mfaCode) mfaCode.oninput = () => { mfaCode.value = mfaCode.value.replace(/\D/g, '').slice(0, 6); };

  const businessEnroll = el('#setupBusinessEnroll');
  if (businessEnroll) businessEnroll.onclick = async () => {
    const businessStatus = el('#setupBusinessStatus');
    const companyCode = el('#setupBusinessCode')?.value.trim();
    const managerEmail = el('#setupManagerEmail')?.value.trim();
    const managerPassword = el('#setupManagerPassword')?.value || '';
    if (!draft.nexoraConnected || !await cloudUser().catch(() => null)) {
      if (businessStatus) businessStatus.textContent = 'Sign in to the employee Nexora account above before enrolling this PC.';
      return;
    }
    if (!companyCode || !managerEmail || !managerPassword) {
      if (businessStatus) businessStatus.textContent = 'Enter the company code, administrator email and password.';
      return;
    }
    businessEnroll.disabled = true;
    businessEnroll.textContent = 'Verifying…';
    if (businessStatus) businessStatus.textContent = 'Checking the company administrator with Nexora…';
    try {
      const deviceKey = getOrCreateSetupDeviceKey();
      const result = await cloudEnrollBusinessDevice({
        companyCode, managerEmail, managerPassword,
        deviceKey, deviceName: draft.deviceName || 'RohanOS device',
        metadata: { platform: navigator.platform || 'web', setup: true }
      });
      draft.businessEnrolled = true;
      draft.businessId = result.business_id;
      draft.businessName = result.business_name;
      if (businessStatus) businessStatus.textContent = 'Enrolled with ' + result.business_name + '. This device is now managed by your company.';
      const passwordInput = el('#setupManagerPassword');
      if (passwordInput) passwordInput.value = '';
      businessEnroll.textContent = 'Device enrolled';
    } catch (error) {
      if (businessStatus) businessStatus.textContent = error.message || 'Could not verify the administrator or enrol this device.';
      businessEnroll.disabled = false;
      businessEnroll.textContent = 'Verify administrator & enrol device';
    }
  };
  if (nexoraCreate) nexoraCreate.onclick = async () => {
    if (!nexoraEmail.value.trim() || !nexoraPassword.value) { if (nexoraStatus) nexoraStatus.textContent = 'Enter an email and password to create your account.'; return; }
    nexoraCreate.disabled = true; nexoraCreate.textContent = 'Creating…';
    try {
      const result = await cloudSignUp(nexoraEmail.value, nexoraPassword.value, draft.userName);
      if (result.session) {
        draft.nexoraConnected = true;
        if (nexoraStatus) nexoraStatus.textContent = 'Your Nexora account is connected.';
      } else if (nexoraStatus) nexoraStatus.textContent = 'Account created. Check your email to confirm it, then sign in.';
    } catch (error) {
      if (nexoraStatus) nexoraStatus.textContent = error.message || 'Could not create your Nexora account.';
    } finally { nexoraCreate.disabled = false; nexoraCreate.textContent = 'Create Nexora account'; }
  };
  if (nexoraStatus && cloudConfigured()) cloudUser().then(user => {
    if (user) {
      draft.nexoraConnected = true;
      nexoraStatus.textContent = 'Already connected as ' + (user.email || 'your Nexora account');
      if (nexoraSignIn) { nexoraSignIn.disabled = true; nexoraSignIn.textContent = 'Signed in'; }
    }
  }).catch(() => {});
  const pinInput = el('#setupPin');
  if (pinInput) {
    pinInput.oninput = () => {
      pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 8);
      const error = el('#setupPinError');
      if (error) error.textContent = '';
    };
  }
}

async function finishSetup() {
  // Never persist the authenticator QR code or shared secret in local device settings.
  const { mfaSetup, ...settingsDraft } = draft;
  updateSettings({ ...settingsDraft, setupComplete: true });
  const screen = el('#setupScreen');
  if (!/^\d{4,8}$/.test(String(settingsDraft.pin || ''))) {
    step = activeSteps().findIndex(item => item.id === 'security');
    renderSetup();
    const error = el('#setupPinError');
    if (error) error.textContent = 'Choose a new 4 to 8 digit PIN before finishing setup.';
    return;
  }
  if (screen) screen.hidden = true;
  const boot = el('#bootScreen');
  const status = el('.boot-status');
  if (boot) {
    boot.hidden = false;
    if (status) status.textContent = 'Setting things up…';
    await delay(900);
    if (status) status.textContent = 'Almost there…';
    await delay(800);
    boot.hidden = true;
  }
  showLock(unlockAndStart);
}

export function startSetup(onDesktop) {
  desktopStarter = onDesktop;
  draft = { ...getSettings(), accountType: getSettings().accountType || 'personal', privacy: { ...getSettings().privacy }, nexoraConnected: false, pin: '', mfaSetup: { verified: false } };
  step = 0;
  const screen = el('#setupScreen');
  if (!screen) return;
  const next = el('#setupNext');
  const back = el('#setupBack');
  next.onclick = () => {
    if (!capture(true)) return;
    const currentSteps = activeSteps();
    const currentId = currentSteps[step]?.id;
    if (currentId === 'mfa' && draft.mfaSetup?.factorId && !draft.mfaSetup.verified) {
      const status = el('#setupMfaStatus');
      if (status) status.textContent = 'Verify your existing authenticator before continuing.';
      return;
    }
    if (currentId === 'nexora' && !draft.nexoraConnected) {
      const status = el('#setupNexoraStatus');
      if (status) status.textContent = 'Sign in to your Nexora account to continue. This connects your RohanOS files and settings to your account.';
      return;
    }
    if (step < currentSteps.length - 1) {
      step++;
      renderSetup();
    } else {
      finishSetup();
    }
  };
  back.onclick = () => {
    capture(false);
    if (step > 0) {
      step--;
      renderSetup();
    }
  };
  renderSetup();
}

export function showBoot({ duration = 1000, status = 'Starting RohanOS…' } = {}) {
  const boot = el('#bootScreen');
  const statusEl = el('.boot-status');
  if (!boot) return Promise.resolve();
  if (statusEl) statusEl.textContent = status;
  boot.hidden = false;
  return delay(duration).then(() => {
    boot.hidden = true;
  });
}

function unlockAndStart() {
  try {
    sessionStorage.setItem('rohanos.unlocked', '1');
  } catch {
    /* ignore */
  }
  hideLock();
  desktopStarter();
}

function hideLock() {
  const lock = el('#lockScreen');
  if (!lock) return;
  lock.hidden = true;
  lock.classList.remove('signin-open');
  const panel = el('#signIn');
  if (panel) panel.hidden = true;
  const accountForm = el('#nexoraLockForm');
  if (accountForm) accountForm.hidden = true;
  const pinForm = el('#signinForm');
  if (pinForm) pinForm.hidden = false;
  nexoraSigninMode = false;
  signinOpen = false;
  lockCallback = null;
}

function openSignin() {
  const lock = el('#lockScreen');
  if (!lock || signinOpen) return;
  signinOpen = true;
  nexoraSigninMode = false;
  lock.classList.add('signin-open');
  const panel = el('#signIn');
  if (panel) panel.hidden = false;
  const input = el('#pinInput');
  const accountForm = el('#nexoraLockForm');
  const pinForm = el('#signinForm');
  if (accountForm) accountForm.hidden = true;
  if (pinForm) pinForm.hidden = false;
  const options = el('#signinOptions');
  if (options) options.hidden = true;
  if (input) {
    input.value = '';
    input.placeholder = 'PIN';
    setTimeout(() => input.focus(), 220);
  }
  const msg = el('#signinMsg');
  if (msg) msg.textContent = '';
}

async function attemptSignin() {
  const s = getSettings();
  const input = el('#pinInput');
  const msg = el('#signinMsg');
  const entered = input?.value || '';
  if (!/^\d{4,8}$/.test(entered)) {
    if (msg) msg.textContent = 'Enter your 4 to 8 digit PIN.';
    return;
  }
  try {
    const user = await cloudUser();
    if (user && await cloudHasAccountPin()) {
      if (await cloudVerifyAccountPin(entered)) { unlockAndStart(); return; }
      if (msg) msg.textContent = 'That Nexora account PIN is incorrect, or it is temporarily locked.';
    } else if (!s.pin || entered === s.pin) {
      unlockAndStart();
      return;
    } else if (msg) msg.textContent = "That PIN isn't correct. Try again.";
  } catch (error) {
    if (msg) msg.textContent = 'Could not verify your Nexora PIN. Check your connection and try again.';
  }
  const form = el('#signinForm');
  if (form) {
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  }
  if (input) {
    input.value = '';
    input.focus();
  }
}

function lockPowerMenu(anchor) {
  const lock = el('#lockScreen');
  if (!lock) return;
  const existing = lock.querySelector('.lock-power-menu');
  if (existing) {
    existing.remove();
    return;
  }
  const menu = document.createElement('div');
  menu.className = 'lock-power-menu';
  menu.innerHTML = `<button data-lock-power="restart">${glyph('restart')}Restart</button><button data-lock-power="shutdown">${glyph('power')}Shut down</button>`;
  const rect = anchor.getBoundingClientRect();
  menu.style.right = Math.max(12, window.innerWidth - rect.right) + 'px';
  menu.style.top = '0px';
  lock.append(menu);
  const menuHeight = menu.offsetHeight;
  menu.style.top = rect.top < window.innerHeight / 2
    ? Math.min(window.innerHeight - menuHeight - 10, rect.bottom + 8) + 'px'
    : Math.max(10, rect.top - menuHeight - 8) + 'px';
  menu.querySelector('[data-lock-power="restart"]').onclick = () => {
    menu.remove();
    hideLock();
    restartSession();
  };
  menu.querySelector('[data-lock-power="shutdown"]').onclick = () => {
    menu.remove();
    hideLock();
    showPowerOff();
  };
  setTimeout(() => {
    const close = event => {
      if (!menu.contains(event.target)) {
        menu.remove();
        document.removeEventListener('pointerdown', close);
      }
    };
    document.addEventListener('pointerdown', close);
  }, 0);
}

export function showLock(onUnlocked) {
  const lock = el('#lockScreen');
  if (!lock) return;
  lockCallback = onUnlocked || unlockAndStart;
  const s = getSettings();
  const avatar = el('#signinAvatar');
  const name = el('#signinName');
  if (avatar) {
    avatar.textContent = (s.userName || 'R').charAt(0).toUpperCase();
    avatar.style.background = s.avatarColor;
  }
  if (name) name.textContent = s.userName;
  lock.hidden = false;
  lock.classList.remove('signin-open');
  const signInPanel = el('#signIn');
  if (signInPanel) signInPanel.hidden = true;
  signinOpen = false;

  const power = el('#lockPower');
  const power2 = el('#lockPower2');
  if (power) power.onclick = event => { event.stopPropagation(); lockPowerMenu(power); };
  if (power2) power2.onclick = event => { event.stopPropagation(); lockPowerMenu(power2); };
  const access = el('#lockAccess');
  if (access) access.onclick = () => toast('Accessibility settings open after you sign in');
  const signinGo = el('#signinGo');
  if (signinGo) signinGo.onclick = () => attemptSignin();
  const pin = el('#pinInput');
  if (pin) {
    pin.onkeydown = event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        attemptSignin();
      }
    };
    pin.oninput = () => {
      pin.value = pin.value.replace(/\D/g, '').slice(0, 8);
    };
  }
  const options = el('#signinOptions');
  if (options) options.hidden = true;
  const accountForm = el('#nexoraLockForm');
  if (accountForm) accountForm.hidden = true;
  const pinForm = el('#signinForm');
  if (pinForm) pinForm.hidden = false;
  const hint = el('#signinHint');
  if (hint) hint.onclick = () => toast('Your PIN is the four digits you chose during setup');
  lock.onpointerdown = event => {
    if (event.target.closest('button, input, .lock-power-menu')) return;
    openSignin();
  };
  if (!lock.dataset.bound) {
    lock.dataset.bound = '1';
    document.addEventListener('keydown', event => {
      if (lock.hidden) return;
      if (!signinOpen) {
        if (event.key.length === 1 || event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openSignin();
        }
      } else if (event.key === 'Escape') {
        lock.classList.remove('signin-open');
        signinOpen = false;
      }
    });
  }
}

export function showPowerOff() {
  const off = el('#powerOffScreen');
  if (!off) return;
  off.hidden = false;
  const button = el('#powerOnButton');
  if (button) {
    button.onclick = async () => {
      off.hidden = true;
      await showBoot({ duration: 1400, status: 'Restarting…' });
      showLock(unlockAndStart);
    };
  }
}

export function startSession(onDesktop) {
  desktopStarter = onDesktop;
  return showBoot({ duration: 900 }).then(async () => {
    let unlocked = false;
    try {
      unlocked = sessionStorage.getItem('rohanos.unlocked') === '1';
    } catch {
      unlocked = false;
    }
    if (!getSettings().setupComplete) {
      // A computer reset starts with a clean Nexora sign-in; never carry the previous email/session into setup.
      try { await cloudSignOut(); } catch { /* no active session on a fresh install */ }
      startSetup(onDesktop);
      return;
    }
    if (unlocked) {
      onDesktop();
      return;
    }
    showLock(unlockAndStart);
  });
}

export function lockSession() {
  showLock(unlockAndStart);
}

export function signOutSession() {
  try {
    sessionStorage.removeItem('rohanos.unlocked');
  } catch {
    /* ignore */
  }
  showLock(unlockAndStart);
}

export async function restartSession() {
  try {
    sessionStorage.removeItem('rohanos.unlocked');
  } catch {
    /* ignore */
  }
  await showBoot({ duration: 1400, status: 'Restarting…' });
  showLock(unlockAndStart);
}

export function shutdownSession() {
  showPowerOff();
}

export async function replaySetup() {
  try { await cloudSignOut(); } catch { /* continue with the local reset */ }
  try { localStorage.removeItem('rohanos.nexora.email'); } catch { /* ignore */ }
  try { sessionStorage.removeItem('rohanos.unlocked'); } catch { /* ignore */ }
  startSetup(desktopStarter);
}

export { lockCallback };

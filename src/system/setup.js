import { getSettings, updateSettings, ACCENTS, WALLPAPERS } from './store.js';
import { glyph } from './icons.js';
import { toast } from './ui.js';
import { cloudConfigured, cloudSignIn, cloudSignUp, cloudUser, cloudGetProfile } from './cloud.js';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const STEPS = [
  { id: 'network', label: 'Internet' },
  { id: 'use', label: 'Use' },
  { id: 'account', label: 'Account' },
  { id: 'region', label: 'Region' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'appearance', label: 'Appearance' },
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
let accountMode = 'signup';
let accountMessage = '';
let accountBusy = false;

function el(selector) {
  return document.querySelector(selector);
}

export function isSetupComplete() {
  return !!getSettings().setupComplete;
}

function capture(validate = true) {
  const region = el('#setupRegion');
  if (region) draft.region = region.value;
  const keyboard = el('#setupKeyboard');
  if (keyboard) draft.keyboard = keyboard.value;
  const email = el('#setupEmail');
  if (email) draft.accountEmail = email.value.trim().toLowerCase();
  const password = el('#setupPassword');
  if (password) draft.accountPassword = password.value;
  const name = el('#setupName');
  if (name) draft.userName = name.value.trim() || 'Rohan';
  const device = el('#setupDevice');
  if (device) draft.deviceName = (device.value.trim() || 'ROHAN-PC').toUpperCase();
  const pin = el('#setupPin');
  if (pin) {
    const value = pin.value.trim();
    if (validate && !/^\d{4}$/.test(value)) {
      const error = el('#setupPinError');
      if (error) error.textContent = 'Enter exactly four digits.';
      pin.focus();
      return false;
    }
    if (/^\d{4}$/.test(value)) draft.pin = value;
  }
  return true;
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

function stepRegion() {
  return `
    <span class="setup-kicker">STEP ${step + 1} · REGION</span>
    <h1>Is this the right region?</h1>
    <p class="setup-lead">Choose your country and keyboard layout so dates, language and typing work as expected.</p>
    <div class="setup-fields">
      <label>Country or region
        <select id="setupRegion">
          ${REGIONS.map(([code, name]) => `<option value="${code}" ${draft.region === code ? 'selected' : ''}>${name}</option>`).join('')}
        </select>
      </label>
      <label>Keyboard layout
        <select id="setupKeyboard">
          ${KEYBOARDS.map(name => `<option value="${name}" ${draft.keyboard === name ? 'selected' : ''}>${name}</option>`).join('')}
        </select>
      </label>
    </div>
    <div class="setup-hint">You can change these settings later.</div>`;
}

function stepUse() {
  const choices = [
    ['personal', 'Personal', 'For everyday use at home.'],
    ['school', 'School', 'For lessons, students and school devices.'],
    ['business', 'Business', 'For teams, staff and managed devices.']
  ];
  return `
    <span class="setup-kicker">STEP ${step + 1} · HOW WILL YOU USE ROHANOS?</span>
    <h1>Who is this device for?</h1>
    <p class="setup-lead">Choose the setup that best describes how you will use RohanOS. You can change this later.</p>
    <div class="setup-use-grid">${choices.map(([id,title,desc]) => `<button type="button" class="setup-use-card${draft.accountType === id ? ' selected' : ''}" data-setup-use="${id}"><span class="setup-use-icon">${id === 'personal' ? glyph('user') : id === 'school' ? glyph('book') : glyph('briefcase')}</span><b>${title}</b><small>${desc}</small><i>${draft.accountType === id ? 'Selected' : 'Choose'}</i></button>`).join('')}</div>`;
}

function stepAccount() {
  return `
    <span class="setup-kicker">STEP ${step + 1} · NEXORA ACCOUNT</span>
    <h1>${accountMode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
    <p class="setup-lead">Use your Nexora account to sign in to RohanOS and sync your settings and devices.</p>
    <div class="setup-auth-switch"><button type="button" data-account-mode="signup" class="${accountMode === 'signup' ? 'active' : ''}">Create an account</button><button type="button" data-account-mode="signin" class="${accountMode === 'signin' ? 'active' : ''}">I already have one</button></div>
    <div class="setup-auth-fields">
      ${accountMode === 'signup' ? '<label>Your name<input id="setupName" value="' + (draft.userName || '') + '" maxlength="40" autocomplete="name" placeholder="Your name"></label>' : ''}
      <label>Email address<input id="setupEmail" type="email" value="${draft.accountEmail || ''}" autocomplete="email" placeholder="you@example.com" required></label>
      <label>Password<input id="setupPassword" type="password" autocomplete="${accountMode === 'signup' ? 'new-password' : 'current-password'}" placeholder="${accountMode === 'signup' ? 'At least 8 characters' : 'Your password'}" required></label>
    </div>
    <p class="setup-auth-message" role="status">${accountMessage || (cloudConfigured() ? 'Your password is securely handled by Supabase Auth.' : 'Account sign-in is not configured yet. Check the Nexora cloud settings.')}</p>
    <div class="setup-device-field"><label>Device name<input id="setupDevice" value="${draft.deviceName}" maxlength="24" autocomplete="off"></label></div>`;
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
    <h1>Make it yours</h1>
    <p class="setup-lead">Pick the blue glass look you asked for. Everything here can be changed in Settings later.</p>
    <div class="setup-theme-grid">
      <button class="theme-card dark${draft.theme === 'dark' ? ' selected' : ''}" data-setup-theme="dark"><span class="theme-preview dark-preview"><i></i><i></i></span><b>Dark blue glass</b><small>Recommended</small></button>
      <button class="theme-card light${draft.theme === 'light' ? ' selected' : ''}" data-setup-theme="light"><span class="theme-preview light-preview"><i></i><i></i></span><b>Light blue glass</b><small>Bright and airy</small></button>
    </div>
    <div class="setup-accent-row"><span>Accent colour</span><div class="accent-grid">${ACCENTS.map(accent => `<button class="accent-swatch${draft.accent.toLowerCase() === accent.hex.toLowerCase() ? ' selected' : ''}" style="--swatch:${accent.hex}" data-setup-accent="${accent.hex}" aria-label="${accent.name}"></button>`).join('')}</div></div>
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
      <div><span>Account</span><b>${draft.accountEmail || draft.userName}</b></div>
      <div><span>Device use</span><b>${({personal:'Personal',school:'School',business:'Business'})[draft.accountType] || 'Personal'}</b></div>
      <div><span>Device</span><b>${draft.deviceName}</b></div>
      <div><span>Region</span><b>${region ? region[1] : draft.region}</b></div>
      <div><span>Keyboard</span><b>${draft.keyboard}</b></div>
      <div><span>Appearance</span><b>${draft.theme === 'light' ? 'Light blue glass' : 'Dark blue glass'}</b></div>
      <div><span>Sign-in</span><b>Nexora email and password</b></div>
    </div>`;
}

const STEP_VIEWS = [stepNetwork, stepUse, stepAccount, stepRegion, stepPrivacy, stepAppearance, stepReady];

function renderSetup() {
  const screen = el('#setupScreen');
  if (!screen) return;
  screen.hidden = false;
  el('#setupStepLabel').textContent = `STEP ${step + 1} OF ${STEPS.length}`;
  el('#setupContent').innerHTML = STEP_VIEWS[step]();
  el('#setupBack').disabled = step === 0;
  el('#setupNext').textContent = step === STEPS.length - 1 ? 'Finish setup' : step === 0 ? 'Get started' : 'Continue';
  el('#setupSteps').innerHTML = STEPS.map((item, index) => `<li class="setup-step${index === step ? ' active' : index < step ? ' done' : ''}"><span class="setup-step-num">${index < step ? '✓' : index + 1}</span><span>${item.label}</span></li>`).join('');

  screen.querySelectorAll('[data-setup-use]').forEach(button => {
    button.onclick = () => { draft.accountType = button.dataset.setupUse; screen.querySelectorAll('[data-setup-use]').forEach(other => other.classList.toggle('selected', other === button)); };
  });
  screen.querySelectorAll('[data-account-mode]').forEach(button => {
    button.onclick = () => { capture(false); accountMode = button.dataset.accountMode; accountMessage = ''; renderSetup(); };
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
  const nameInput = el('#setupName');
  if (nameInput) {
    nameInput.oninput = () => {
      const avatar = el('#setupAvatar');
      if (avatar) avatar.textContent = (nameInput.value.trim() || 'R').charAt(0).toUpperCase();
    };
  }
  const pinInput = el('#setupPin');
  if (pinInput) {
    pinInput.oninput = () => {
      pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 4);
      const error = el('#setupPinError');
      if (error) error.textContent = '';
    };
  }
}

async function authenticateSetupAccount() {
  const email = String(draft.accountEmail || '').trim().toLowerCase();
  const password = String(draft.accountPassword || '');
  const message = el('.setup-auth-message');
  if (!cloudConfigured()) {
    accountMessage = 'Nexora cloud is not configured. Open Developer Studio → Cloud & domains to connect it.';
    if (message) message.textContent = accountMessage;
    return false;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    accountMessage = 'Enter a valid email address.';
    if (message) message.textContent = accountMessage;
    el('#setupEmail')?.focus();
    return false;
  }
  if (password.length < (accountMode === 'signup' ? 8 : 1)) {
    accountMessage = accountMode === 'signup' ? 'Choose a password with at least 8 characters.' : 'Enter your password.';
    if (message) message.textContent = accountMessage;
    el('#setupPassword')?.focus();
    return false;
  }
  const button = el('#setupNext');
  if (button) { button.disabled = true; button.textContent = accountMode === 'signup' ? 'Creating account…' : 'Signing in…'; }
  accountBusy = true;
  try {
    if (accountMode === 'signup') {
      const result = await cloudSignUp(email, password, draft.userName || '');
      if (!result.session) {
        accountMessage = 'Check your email and confirm your account, then return here and choose “I already have one” to sign in.';
        if (message) message.textContent = accountMessage;
        return false;
      }
    } else {
      await cloudSignIn(email, password);
    }
    const profile = await cloudGetProfile().catch(() => null);
    if (profile?.display_name) draft.userName = profile.display_name;
    draft.accountEmail = email;
    return true;
  } catch (error) {
    accountMessage = error.message || 'We could not complete account setup. Please try again.';
    if (message) message.textContent = accountMessage;
    return false;
  } finally {
    accountBusy = false;
    if (button) { button.disabled = false; button.textContent = step === STEPS.length - 1 ? 'Finish setup' : 'Continue'; }
  }
}

async function finishSetup() {
  updateSettings({ ...draft, accountPassword: '', accountEmail: draft.accountEmail || '', accountType: draft.accountType || 'personal', setupComplete: true });
  const screen = el('#setupScreen');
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
  draft = { ...getSettings(), accountType: getSettings().accountType || 'personal', privacy: { ...getSettings().privacy } };
  step = 0;
  const screen = el('#setupScreen');
  if (!screen) return;
  const next = el('#setupNext');
  const back = el('#setupBack');
  next.onclick = async () => {
    if (!capture(true)) return;
    if (step === 2 && !(await authenticateSetupAccount())) return;
    if (step < STEPS.length - 1) {
      step++;
      accountMessage = '';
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
  lock.classList.add('signin-open');
  const panel = el('#signIn');
  if (panel) panel.hidden = false;
  const s = getSettings();
  const input = el('#pinInput');
  const accountForm = el('#nexoraLockForm');
  const pinForm = el('#signinForm');
  nexoraSigninMode = cloudConfigured();
  if (accountForm) accountForm.hidden = !nexoraSigninMode;
  if (pinForm) pinForm.hidden = nexoraSigninMode;
  const options = el('#signinOptions');
  if (options) options.textContent = nexoraSigninMode ? 'Use device PIN instead' : 'Use Nexora account';
  if (input) {
    input.value = '';
    input.placeholder = s.pin ? 'PIN' : 'Press Enter to sign in';
    if (!nexoraSigninMode) setTimeout(() => input.focus(), 220);
  }
  const continueButton = el('#nexoraLockContinue');
  if (continueButton) {
    continueButton.hidden = true;
    cloudUser().then(async user => {
      if (!user || !nexoraSigninMode || !continueButton.isConnected) return;
      continueButton.textContent = 'Continue as ' + (user.email || 'Nexora user');
      continueButton.hidden = false;
      continueButton.onclick = async () => {
        const profile = await cloudGetProfile();
        if (profile?.display_name) updateSettings({ userName: profile.display_name });
        unlockAndStart();
      };
    }).catch(() => {});
  }
  const msg = el('#signinMsg');
  if (msg) msg.textContent = '';
}

async function attemptNexoraSignin() {
  const email = el('#nexoraLockEmail')?.value.trim();
  const password = el('#nexoraLockPassword')?.value;
  const msg = el('#signinMsg');
  if (!cloudConfigured()) { if (msg) msg.textContent = 'Nexora cloud is not configured on this device.'; return; }
  if (!email || !password) { if (msg) msg.textContent = 'Enter your Nexora email and password.'; return; }
  const button = el('#nexoraLockGo');
  if (button) { button.disabled = true; button.textContent = 'Signing in…'; }
  try {
    await cloudSignIn(email, password);
    const profile = await cloudGetProfile();
    if (profile?.display_name) updateSettings({ userName: profile.display_name });
    unlockAndStart();
  } catch (error) {
    if (msg) msg.textContent = error.message || 'Could not sign in to Nexora.';
  } finally {
    if (button) { button.disabled = false; button.textContent = 'Sign in to Nexora'; }
  }
}

function attemptSignin() {
  if (nexoraSigninMode) { attemptNexoraSignin(); return; }
  const s = getSettings();
  const input = el('#pinInput');
  const msg = el('#signinMsg');
  if (!s.pin || (input && input.value === s.pin)) {
    unlockAndStart();
    return;
  }
  if (msg) msg.textContent = "That PIN isn't correct. Try again.";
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
      pin.value = pin.value.replace(/\D/g, '').slice(0, 4);
    };
  }
  const options = el('#signinOptions');
  if (options) {
    options.textContent = cloudConfigured() ? 'Use Nexora account' : 'Nexora account unavailable';
    options.onclick = () => {
      if (!cloudConfigured()) { toast('Nexora cloud is not configured'); return; }
      nexoraSigninMode = !nexoraSigninMode;
      const accountForm = el('#nexoraLockForm');
      const pinForm = el('#signinForm');
      if (accountForm) accountForm.hidden = !nexoraSigninMode;
      if (pinForm) pinForm.hidden = nexoraSigninMode;
      options.textContent = nexoraSigninMode ? 'Use device PIN instead' : 'Use Nexora account';
      if (nexoraSigninMode) el('#nexoraLockEmail')?.focus();
      else el('#pinInput')?.focus();
      const msg = el('#signinMsg'); if (msg) msg.textContent = '';
    };
  }
  const nexoraGo = el('#nexoraLockGo');
  if (nexoraGo) nexoraGo.onclick = attemptNexoraSignin;
  const nexoraPassword = el('#nexoraLockPassword');
  if (nexoraPassword) nexoraPassword.onkeydown = event => { if (event.key === 'Enter') attemptNexoraSignin(); };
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
  return showBoot({ duration: 900 }).then(() => {
    let unlocked = false;
    try {
      unlocked = sessionStorage.getItem('rohanos.unlocked') === '1';
    } catch {
      unlocked = false;
    }
    if (!getSettings().setupComplete) {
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

export function replaySetup() {
  startSetup(desktopStarter);
}

export { lockCallback };

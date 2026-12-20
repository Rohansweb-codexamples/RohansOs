# RohanOS

A browser-based Windows-style desktop with blue glassmorphism, a first-run setup wizard, a lock screen and a real virtual file system.

## Run it

RohanOS is a static site: plain HTML, CSS and native ES modules. There is no build step.
Open `index.html` directly, or serve the repository root (the Base44 sandbox serves it on port 3000).

## First run

1. The setup wizard asks for region, keyboard, network status, your name, a device name, a 4-digit PIN, privacy choices and the appearance (theme, accent colour, wallpaper).
2. Setup finishes with a short boot sequence and the lock screen.
3. Click or press any key, sign in with your Nexora account, or choose the device PIN to continue offline (the setup default is `1234`).

Your PIN can be changed later in **Settings › Accounts**. All settings, files and notes are stored in this browser's `localStorage`.

## Apps

- **File Explorer** — browse Desktop, Documents, Downloads, Pictures, Music, Videos and the Recycle Bin; create folders and text documents, rename, delete/restore, switch grid/list views, open text files in Notepad and images in Photos.
- **Notepad** — open and save text files in the virtual file system, word wrap, word/line count, `Ctrl+S`.
- **Photos** — image viewer with thumbnails, previous/next and zoom.
- **Paint** — draw on a canvas and save PNGs to Pictures.
- **Calculator** — standard calculator with keyboard support.
- **Terminal** — real commands against the same files: `ls`, `cd`, `cat`, `mkdir`, `echo`, `rm`, `open`, `neofetch`.
- **Sticky Notes** — colour-coded notes saved locally.
- **Nexora Browser** — address bar, shortcuts and an embedded web view (some sites block embedding).
- **Settings** — System, Personalisation, Apps, Accounts, Time & language, Accessibility, Privacy & security, Windows Update and About.
- **Nexora Admin Studio** — administrator-only tools for default apps, portal pages and account administration.

## Shell features

- Start menu with search, pinned apps and recommended files.
- Taskbar with pinned and running apps, quick settings, notification centre with calendar, and a search overlay (`Ctrl+K`).
- Draggable, resizable windows with minimize, maximize, close and edge snapping.
- Desktop icons with a right-click menu for new folders, display settings and personalisation.
- Lock screen, sign-out, restart and shut down flows from the Start power menu.
- Wallpapers, accent colours, light/dark blue glass, transparency, taskbar alignment, clock format, text size, high contrast and reduce motion.

## Project structure

- `index.html` — desktop shell markup
- `styles/main.css` — wallpaper, taskbar, Start, quick settings, notifications, dialogs
- `styles/windows.css` — window chrome and snap preview
- `styles/apps.css` — File Explorer, Notepad, Photos, Calculator, Settings, Terminal, Paint, Notes, Browser
- `styles/setup.css` — boot, lock screen, setup wizard and power states
- `src/main.js` — entry point and session boot
- `src/system/` — settings store, virtual file system, window manager, shell, setup/lock, UI helpers, icon set and app registry
- `apps/<app>/app.js` — each app in its own folder


## Nexora, App Store and Developer Studio

RohanOS now includes:
- **App Store** — discover apps, install/uninstall them, or open a downloaded `.nexapp` package through a two-step setup wizard.
- **Developer Studio** — create desktop apps and websites with HTML, CSS and JavaScript, live previews, uploadable app icons and favicons, creator/publisher details, versioning, local saving and publishing. Export desktop apps as `.nexapp` packages.
- **Desktop integration** — installed custom apps appear in Start and as desktop shortcuts.
- **Nexora portal** — open `rohanos.nex` in Nexora Browser for the redesigned creator portal. Published projects receive an internal address such as `my-site.rohanos.nex`. These are RohanOS in-browser addresses, not public DNS domains.
- **Supabase cloud storage** — projects and domain mappings can sync between devices after you connect your own Supabase project and sign in.

### Connect Supabase

Supabase is the cloud backend for Nexora Developer Studio. The app uses **Authentication** for accounts, **Database** for project records and domains, and **Storage** for each project's source bundle.

1. Create a Supabase project.
2. Open the Supabase SQL Editor and run `supabase/schema.sql`.
3. In RohanOS, open **Developer Studio → Cloud & domains** to create your Nexora account or sign in.
4. The Supabase Project URL and public publishable key for this project are preconfigured in `src/system/cloud.js`. Run the current SQL file after these updates so the app metadata column and private Storage bucket are created.
5. Create an account or sign in. Never use the Supabase service-role key in the browser.

Until Supabase is connected, projects are saved locally in the browser. Real public domains (for example, custom .com or .co.uk domains) need a separate public hosting and DNS setup; the initial `.rohanos.nex` address system works inside Nexora Browser.


## Nexora Accounts and Admin Studio

RohanOS supports Nexora account sign-in on the lock screen (with the local device PIN as an offline alternative). In **Settings → Accounts**, users can create/sign in to a Nexora account, back up the browser's RohanOS settings and virtual files to Supabase, and restore the latest backup on another device. Backups are private to the signed-in account.

**Nexora Admin Studio** is the administrator workspace for publishing default app packages, customising the Nexora portal home page and viewing registered Nexora accounts. Admin permissions are controlled by the Supabase profile role; a normal user cannot promote themselves.

### Enable Nexora accounts and make the first administrator

1. Run the complete, latest `supabase/schema.sql` in the Supabase SQL Editor.
2. In RohanOS, open **Settings → Accounts** and create your Nexora account. If email confirmation is enabled in Supabase Authentication, confirm the email before signing in.
3. In the Supabase SQL Editor, replace the email below with the email address you registered, then run:

```sql
update public.nexora_profiles
set role = 'admin', updated_at = now()
where user_id = (
  select id from auth.users where lower(email) = lower('YOUR_EMAIL@example.com')
);
```

4. Sign out and sign back in to RohanOS. Open **Nexora Admin Studio** from Start.
5. Create a default app or edit the Nexora portal home page. Published default apps are synced and installed on signed-in RohanOS devices, and also appear in the Nexora App Store.

The SQL schema uses Supabase Row Level Security. Keep the service-role key private; RohanOS only uses the public publishable key. Account passwords are handled by Supabase Auth and are not stored in RohanOS local storage.


### App permissions and Nexora app API

In Developer Studio → **App details**, or Nexora Admin Studio → **Default apps**, choose whether an app may access the current user's RohanOS files or Nexora account profile. The App Store installer displays these permissions before installation. Apps receive only the capabilities enabled in their package.

When a permission is enabled, app code can use:

```js
// List files in Documents
const files = await Nexora.files.list('documents');

// Read a text file by its RohanOS file ID
const file = await Nexora.files.read(files[0].id);

// Create a file in Documents
const created = await Nexora.files.create({
  parentId: 'documents',
  name: 'Hello from Nexora.txt',
  content: 'Saved from my app'
});

// Read the signed-in Nexora profile
const profile = await Nexora.account.getProfile();
```

File access is limited to the RohanOS virtual file system. The account API returns the signed-in user's email, display name and role; it does not expose passwords or Supabase secret keys.


## Nexora Business

Nexora administrators can create business organisations in **Nexora Admin Studio → Businesses**, then assign existing Nexora accounts as business managers or members. A Nexora account can currently belong to one business organisation.

Business managers can open **Admin Studio → Devices** to see only devices registered by accounts in their own organisation. They can enrol or unenrol devices, rename them and mark them as retired. Open **Admin Studio → Company setup** to choose the system apps available to enrolled devices, upload a company wallpaper and logo. Company branding and app assignments are stored in Supabase; enrolled devices receive the policy when their Nexora session starts. Device visibility and manager actions are protected by Supabase Row Level Security and security-definer RPC checks; the browser UI is not the security boundary.

To enable this feature, run the latest complete `supabase/schema.sql` in the Supabase SQL Editor. This creates the business settings table, device enrolment flag and company-branding Storage bucket. Existing devices start as not enrolled; a business manager must enrol each device in Admin Studio. Create the business from Admin Studio and assign the manager from the existing Nexora accounts list. Add employees as business members from the same page. When those members sign in on RohanOS, their devices are registered to the business.

## Nexora Browser

The browser now has an in-app settings centre with Ocean, Midnight, Light, Sunset and Forest themes, search engine selection, quick-link controls, cookie information and a built-in extension manager. The built-in extensions currently manage Nexora's start page and browser preferences; Chrome Web Store extensions and arbitrary third-party extension scripts are not supported by the embedded browser.

For safety, external sites remain sandboxed inside RohanOS. This means Nexora cannot inspect or delete cookies belonging to other websites. The cookie panel can clear readable first-party RohanOS cookies only. Use **Open in browser tab** to open a website in Chrome with its normal cookie storage, sign-in and site settings. Chrome controls third-party and HttpOnly cookies.

### Nexora email verification and account centre

New Nexora registrations send their confirmation email to `/email-verified.html`. After confirmation, the page links to `/account.html`, where users can sign in and manage their display name, email address, password and active session. Password reset emails return to the account centre.

In the Supabase dashboard, open **Authentication → URL Configuration** and add your deployed RohanOS origin as the Site URL (for example, `https://home.rohansweb.co.uk/RohansOs`). Add these Redirect URLs to the allow list:

- `https://home.rohansweb.co.uk/RohansOs/email-verified.html`
- `https://home.rohansweb.co.uk/RohansOs/account.html`

If you use a different deployment domain, add the matching URLs for that domain too. Keep email confirmation enabled in Supabase Authentication if you want registrations to require verified email addresses. The confirmation email template should use Supabase's standard confirmation URL so the token is validated by Supabase before redirecting back to RohanOS.

Open the account centre at `/account.html`, or from **RohanOS Settings → Accounts → Manage Nexora account**.

# RohanOS

A browser-based Windows-style desktop with blue glassmorphism, a first-run setup wizard, a lock screen and a real virtual file system.

## Run it

RohanOS is a static site: plain HTML, CSS and native ES modules. There is no build step.
Open `index.html` directly, or serve the repository root (the Base44 sandbox serves it on port 3000).

## First run

1. The setup wizard asks for region, keyboard, network status, your name, a device name, a 4-digit PIN, privacy choices and the appearance (theme, accent colour, wallpaper).
2. Setup finishes with a short boot sequence and the lock screen.
3. Click or press any key, enter your PIN (the default from setup is `1234`) and the desktop opens.

Your PIN can be changed later in **Settings › Accounts**. All settings, files and notes are stored in this browser's `localStorage`.

## Apps

- **File Explorer** — browse Desktop, Documents, Downloads, Pictures, Music, Videos and the Recycle Bin; create folders and text documents, rename, delete/restore, switch grid/list views, open text files in Notepad and images in Photos.
- **Notepad** — open and save text files in the virtual file system, word wrap, word/line count, `Ctrl+S`.
- **Photos** — image viewer with thumbnails, previous/next and zoom.
- **Paint** — draw on a canvas and save PNGs to Pictures.
- **Calculator** — standard calculator with keyboard support.
- **Terminal** — real commands against the same files: `ls`, `cd`, `cat`, `mkdir`, `echo`, `rm`, `open`, `neofetch`.
- **Sticky Notes** — colour-coded notes saved locally.
- **Rohan Browser** — address bar, shortcuts and an embedded web view (some sites block embedding).
- **Settings** — System, Personalisation, Apps, Accounts, Time & language, Accessibility, Privacy & security, Windows Update and About.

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

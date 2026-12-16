# RohanOS

A browser-based desktop environment for Rohans Web, hosted from this repository with GitHub Pages.

## Run it
Open `index.html` locally or enable GitHub Pages from the repository's `main` branch and root folder.

## Project structure
- `index.html` — desktop shell and app mounting points
- `styles/` — desktop, wallpaper, dock, window and responsive styling
- `src/main.js` — application entry point
- `src/system/` — app registry, window manager, clock and shared UI behaviour
- `apps/<app-name>/app.js` — each app lives in its own folder and exports its own renderer

## Included apps
Files, Browser, Notes, Calculator, Settings and About.

Notes are saved in browser local storage. The browser app may not display sites that disallow iframe embedding.

RohanOS is a static site: no server or build process is required.

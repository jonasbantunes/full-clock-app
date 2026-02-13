# Fullscreen Clock PWA

A minimal fullscreen digital clock web app (`HH:MM:SS`) with a pitch-black background and high-contrast text. The app is installable as a Progressive Web App (PWA) and works offline after the first load.

## Features

- Fullscreen centered clock display
- User-selectable 24-hour or 12-hour (AM/PM) format with seconds
- Minimal black-and-light-gray visual design
- One-tap/click fullscreen toggle
- Localized UI strings for English (`en`), Brazilian Portuguese (`pt-BR`), and Spanish Latin America (`es-419`)
- First-run time-format default guessed from locale/hour-cycle hints, with persisted user override
- Installable PWA (`standalone` display mode)
- Offline support via service worker app-shell caching

## Run locally

Because service workers require HTTP(S), serve the project with a local static server.

Using Node:

```bash
npx serve .
```

Or with Python:

```bash
python3 -m http.server 8080
```

Then open the printed local URL in your browser.

## Install as an app

In Chromium-based browsers, open the app URL and use the install option in the address bar or browser menu.

## Offline behavior

1. Open the app once while online.
2. Wait for the service worker to finish installing.
3. Go offline and reload (or open the installed app).
4. The clock shell still loads and continues ticking locally.

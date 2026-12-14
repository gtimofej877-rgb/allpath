# ALLPATH

Accessible city navigation for web, Android and iOS.

## Current structure

- `index.html` — existing web application and GitHub Pages entry point.
- `manifest.webmanifest` and `service-worker.js` — installable web app shell.
- `scripts/build.mjs` — copies the web app into Capacitor's `www/` directory.
- `capacitor.config.json` — shared Capacitor app identity and web build configuration.

## Requirements

- Node.js 22 or newer.
- Android builds: Android Studio and Android SDK.
- iOS builds: macOS and Xcode 26 or newer (Capacitor 8 requirement).

## Install dependencies

```bash
npm install
```

## Create the native projects (one-time setup)

```bash
npm run cap:add
```

This builds the web assets, then runs `cap add android` and `cap add ios`.

## Update native projects after web changes

```bash
npm run cap:sync
```

Open native projects:

```bash
npm run cap:android
npm run cap:ios
```

The iOS project can only be built and run with Xcode on macOS. Android can be built with Android Studio on Windows, macOS or Linux.

## Important product limitations

This repository is at the first Capacitor preparation stage, not a store-ready app. Before release, ALLPATH still needs native permission flows and background-location decisions, reliable routing and accessibility data validation, backend accounts/sync, privacy policy and terms, offline map licensing/storage strategy, device testing, accessibility testing and store compliance review.

The current web map, routing and address search rely on online third-party services. The service worker caches only the app shell; it does not make map tiles, geocoding or routing available offline.

Never commit API secrets, signing keys, keystores, provisioning profiles or personal user data.

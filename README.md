# ALLPATH

Accessible city navigation for web, Android and iOS.

## Current repository state

- `index.html` — existing ALLPATH web application and GitHub Pages entry point.
- `manifest.webmanifest` and `service-worker.js` — installable web app shell.
- `scripts/build.mjs` — copies the web app into Capacitor's `www/` directory.
- `capacitor.config.json` — shared Capacitor app identity and web build configuration.
- `.github/workflows/web-build.yml` — validates the web asset build.
- `.github/workflows/mobile-build.yml` — creates temporary native projects and checks Android/iOS builds in CI.

## Requirements

- Node.js 22 or newer.
- Android builds: Android Studio, Android SDK and Java 21.
- iOS builds: macOS with Xcode 26 or newer (required by Capacitor 8).

## Install dependencies

```bash
npm install
```

## Create the native project

### Android (Windows, macOS or Linux)

Run once:

```bash
npm run cap:add:android
```

Then open Android Studio:

```bash
npm run cap:android
```

### iOS (macOS only)

On a Mac, run once:

```bash
npm run cap:add:ios
```

Then open the Xcode project:

```bash
npm run cap:ios
```

The `npm run cap:add` shortcut creates the Android project only, so it works on a Windows development computer. iOS project creation and builds must be performed on macOS with Xcode.

## Update native projects after web changes

If only Android has been added:

```bash
npm run cap:sync:android
```

If only iOS has been added (on macOS):

```bash
npm run cap:sync:ios
```

If both platforms exist:

```bash
npm run cap:sync
```

## Automated iOS build check

The current GitHub Actions workflow is intentionally focused on the iOS Simulator build while Android setup is paused for troubleshooting. It creates a temporary iOS project, builds the Simulator app and uploads `allpath-ios-simulator.zip` as an artifact. The generated project and build output are not committed to the repository.

This is a Simulator build, not yet an installable App Store or physical-iPhone release. Installing on a real iPhone or distributing through TestFlight requires Apple signing credentials, an Apple Developer team and device/distribution provisioning.

## Shared obstacle database setup

See [docs/obstacle-database-setup.md](docs/obstacle-database-setup.md) and [supabase/schema.sql](supabase/schema.sql) to configure the optional Supabase shared obstacle-report backend. Until the project URL and public anon/publishable key are configured, reports remain local to the current browser/device.

## Important product limitations

This repository is at the Capacitor preparation and prototype-validation stage, not a store-ready app. The current web map, routing and address search rely on online third-party services. The service worker caches only the app shell; it does not make map tiles, geocoding or routing available offline.

Before public release, ALLPATH still needs:
- native permission flows and background-location decisions;
- device testing for GPS, voice guidance, haptics and keyboard behavior;
- reliable routing and field validation of accessibility/obstacle data;
- a backend for accounts, saved places and synchronized preferences, if those features are retained;
- privacy policy, terms, offline map licensing/storage strategy and store compliance review;
- signed Android App Bundle and iOS archive, with developer signing credentials.

Never commit API secrets, signing keys, keystores, provisioning profiles or personal user data.

# Native permissions and privacy notes

This document is a planning record. Do not request permissions until the related user-facing feature is active and the purpose is explained.

## Location

ALLPATH uses location to show the user's position and provide turn-by-turn pedestrian navigation.

- Android: request foreground location when the user chooses "My location" or starts navigation. Ask for background location only if a separately designed and justified background-navigation feature is implemented.
- iOS: provide a clear `NSLocationWhenInUseUsageDescription` in the generated iOS app's `Info.plist`. Do not add `NSLocationAlwaysAndWhenInUseUsageDescription` unless background tracking is genuinely required and approved.
- Explain that location can be processed by external routing/geocoding services when the user requests a route.
- Handle denied permission, approximate location, disabled location services, timeout and lost GPS gracefully.

## Other native capabilities

- Haptics: optional feedback for important navigation events; provide a way to disable it.
- Status bar: keep text/icons legible against the active app theme.
- Splash screen: show only during app startup; avoid long artificial delays.
- Keyboard: ensure address suggestion lists remain visible and inputs are not covered.

## Data minimization

- Do not collect continuous location history by default.
- Do not upload precise location or obstacle reports without clear user action and notice.
- Keep credentials, signing files and user data out of source control.
- Publish privacy policy, retention/deletion rules and support contact before public distribution.

## Current implementation status

Capacitor plugins are declared as dependencies, but native projects still need to be generated and plugin behavior tested on real devices. The current web page still uses browser geolocation and browser speech synthesis; declaring a native plugin does not automatically migrate existing JavaScript code to that plugin.

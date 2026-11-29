# Ventilator Android wrapper

This is a Trusted Web Activity (TWA) wrapper for the Ventilator PWA at
`https://drgerami-md.ir/respiratory/ventilator/`. It was generated with
Bubblewrap CLI 1.28.0. The Android package ID `ir.drgerami.ventilator` is
**provisional**. Confirm it before publishing: changing it later creates a
different Android app and requires a new Digital Asset Links statement.

## Build a debug APK

Install JDK 17 and Android SDK Platform 36 and Build Tools 36.1.0. Set
`JAVA_HOME` and `ANDROID_HOME`, then run:

```sh
cd android
./gradlew assembleDebug
```

The output is `android/app/build/outputs/apk/debug/app-debug.apk` relative to
the repository root. Debug builds use a local Android debug signing key. The
APK is for installation tests only, not store distribution. No signing key or
build output belongs in Git.

## Prepare a release

1. Confirm the final package ID, app name, icons, and production URL in
   `twa-manifest.json` and `app/build.gradle`.
2. Build and sign a release with a private, durable release key. Keep the key
   and its passwords outside the repository. Do not use the debug key for a
   commercial release.
3. Publish `https://drgerami-md.ir/.well-known/assetlinks.json` with the
   exact package ID and SHA-256 certificate fingerprint of the **release**
   signing key (and the app-store signing certificate if the store re-signs
   the app). The `delegate_permission/common.handle_all_urls` relation is
   required for full-screen TWA verification. Without it, Chrome displays
   the site in a Custom Tab with browser chrome.
4. Test the signed APK on a real Android device, including login, offline
   launch, offline lease expiry, renewal, and subscription changes. TWA loads
   the live website and relies on its service worker for offline behavior;
   this Android wrapper does not embed the website or enforce licenses.

The `signingKey.path` field in `twa-manifest.json` is a placeholder for a
local, ignored key if Bubblewrap is used for a release build. The Gradle
`assembleDebug` command does not use it.

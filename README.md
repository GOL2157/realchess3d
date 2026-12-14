# Real Chess 3D for Android

`Real_Chess_3D.html` wrapped with Capacitor 6.2.4. Single player and puzzles work offline; online
multiplayer uses Supabase and needs internet. The earlier Nearby Connections version is on `main`.

## Get the APK
Every push runs **Actions > Build APK**. Download the `RealChess3D-apk` artifact.

- `RealChess3D-debug.apk`: always built. Each CI build is signed with a different debug key, so uninstall before updating.
- `RealChess3D.apk`: signed release, built once the two keystore secrets exist (below).

## Signing key (once)
Run `./scripts/make-keystore.sh` on your own device (Termux: `pkg install openjdk-17`). Add the secrets it
names under Settings > Secrets and variables > Actions, then run the workflow again.
The key lives in `keystore/` (ignored by git). Keep a backup.

## Build on a Linux x86_64 PC
    ./scripts/setup.sh && KEYSTORE_PASSWORD=... ./scripts/build.sh && ./scripts/verify.sh

## Changing things
- **Game:** replace `Real_Chess_3D.html` and push. `scripts/vendor.mjs` stops with a message if a library URL or version changed.
- **Package id:** `appId` in `capacitor.config.json`; `namespace` and `applicationId` in `android/app/build.gradle`;
  `android/app/src/main/res/values/strings.xml`; the folder and `package` line of `MainActivity.java`.
- **Version:** `versionCode` and `versionName` in `android/app/build.gradle`.
- **Icon and splash:** edit `scripts/icons.py`, then `python3 scripts/icons.py` (needs Pillow).

## Install
    adb install -r RealChess3D.apk
Or open the APK on the phone. An app with the same package id signed by another key must be uninstalled first.

## Libraries
three 0.180.0, @supabase/supabase-js 2.45.4, chess.js 0.10.3, cannon 0.6.2, stockfish.js 10.0.2 (GPL-3.0),
flag-icons 7.2.3 (also replaces the flagcdn images). Taken from the npm registry at those versions.

## Known issue
If Supabase cannot be reached, the game's `olStop()` calls itself until "Maximum call stack size exceeded"
is logged. This is in the game's HTML, not the wrapper. Fix: clear `olCh` before calling `removeChannel`.

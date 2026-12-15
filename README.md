# Real Chess 3D for Android

`Real_Chess_3D.html` wrapped with Capacitor 6.2.4. Everything works offline. Multiplayer uses Google
Nearby Connections: two phones close to each other connect over Bluetooth / Wi-Fi, with no internet,
server or key. No voice chat. The Supabase online version is on the `capacitor-offline` branch.

## Playing with a friend
1. Both phones: turn on Bluetooth and Wi-Fi (on older Android, Location too) and allow the permissions.
2. Host: Multiplayer > Create > Create room.
3. Friend: Multiplayer > Join, then tap the room.
4. Host: tap **Accept**. Only accept people you know.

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
three 0.180.0, play-services-nearby 19.3.0, chess.js 0.10.3, cannon 0.6.2, stockfish.js 10.0.2 (GPL-3.0),
flag-icons 7.2.3 (also replaces the flagcdn images). Taken from the npm registry at those versions.

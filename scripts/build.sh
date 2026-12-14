#!/usr/bin/env bash
# Builds dist/RealChess3D-debug.apk and, when KEYSTORE_PASSWORD is set, a signed dist/RealChess3D.apk.
set -euo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
export JAVA_HOME="${JAVA_HOME_17_X64:-$(ls -d /usr/lib/jvm/*17* | head -1)}"
BT="$ANDROID_HOME/build-tools/34.0.0"
node scripts/vendor.mjs
npx cap sync android
mkdir -p dist
(cd android && chmod +x gradlew && ./gradlew --no-daemon -q assembleDebug assembleRelease)
cp android/app/build/outputs/apk/debug/app-debug.apk dist/RealChess3D-debug.apk
if [ -z "${KEYSTORE_PASSWORD:-}" ]; then
  echo "KEYSTORE_PASSWORD is not set: built the debug APK only."; ls -lh dist; exit 0
fi
KS=keystore/realchess3d.jks
if [ ! -f "$KS" ] && [ -n "${CI:-}" ]; then
  echo "No keystore in CI: set the KEYSTORE_BASE64 secret. Built the debug APK only."; exit 0
fi
if [ ! -f "$KS" ]; then
  mkdir -p keystore
  keytool -genkeypair -keystore "$KS" -storetype PKCS12 -alias realchess3d -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Real Chess 3D" -storepass:env KEYSTORE_PASSWORD
  echo "New keystore created at $KS. Back it up."
fi
"$BT/zipalign" -f -p 4 android/app/build/outputs/apk/release/app-release-unsigned.apk dist/aligned.apk
"$BT/apksigner" sign --ks "$KS" --ks-key-alias realchess3d --ks-pass env:KEYSTORE_PASSWORD \
  --out dist/RealChess3D.apk dist/aligned.apk
rm -f dist/aligned.apk dist/*.idsig
ls -lh dist

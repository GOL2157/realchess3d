#!/usr/bin/env bash
# Prints the APK facts and fails if the permissions or signature are wrong.
set -euo pipefail
cd "$(dirname "$0")/.."
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
BT="$ANDROID_HOME/build-tools/34.0.0"
for apk in dist/*.apk; do
  echo "== $apk ($(du -h "$apk" | cut -f1))"
  "$BT/aapt" dump badging "$apk" | grep -E "^(package|sdkVersion|targetSdkVersion|uses-permission)"
  "$BT/apksigner" verify --verbose "$apk" | head -5
  perms=$("$BT/aapt" dump permissions "$apk" | grep "uses-permission" || true)
  # Nearby multiplayer needs Bluetooth, Wi-Fi and (on older Android) location. Camera, microphone and storage must stay out.
  if echo "$perms" | grep -qE "CAMERA|RECORD_AUDIO|STORAGE|MEDIA_"; then echo "Unexpected permissions: $perms"; exit 1; fi
done
if command -v adb >/dev/null || [ -x "$ANDROID_HOME/platform-tools/adb" ]; then
  "$ANDROID_HOME/platform-tools/adb" devices | grep -qw device && echo "A device is attached." || echo "No device attached: not tested on a phone."
fi

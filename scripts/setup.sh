#!/usr/bin/env bash
# Installs JDK 17 and the Android command-line tools if missing, then the npm packages. Debian/Ubuntu x86_64.
set -euo pipefail
cd "$(dirname "$0")/.."
SUDO=""; [ "$(id -u)" -eq 0 ] || SUDO="sudo"
node -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)' || { echo "Node 18+ is required"; exit 1; }
if ! ls -d /usr/lib/jvm/*17* >/dev/null 2>&1 && [ -z "${JAVA_HOME_17_X64:-}" ]; then
  $SUDO apt-get update -qq && $SUDO apt-get install -y -qq openjdk-17-jdk-headless unzip curl
fi
SDK="${ANDROID_HOME:-$HOME/android-sdk}"
SM="$SDK/cmdline-tools/latest/bin/sdkmanager"
if [ ! -x "$SM" ]; then
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/tools.zip" https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
  mkdir -p "$SDK/cmdline-tools" && unzip -q "$tmp/tools.zip" -d "$tmp"
  mv "$tmp/cmdline-tools" "$SDK/cmdline-tools/latest"; rm -rf "$tmp"
fi
yes | "$SM" --sdk_root="$SDK" --licenses >/dev/null || true
"$SM" --sdk_root="$SDK" "platform-tools" "platforms;android-34" "build-tools;34.0.0" >/dev/null
npm ci --no-audit --no-fund
echo "Setup done. Android SDK: $SDK"

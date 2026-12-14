#!/usr/bin/env bash
# Run once on your own device (Termux: pkg install openjdk-17). Creates the signing key for release builds.
set -euo pipefail
cd "$(dirname "$0")/.."
KS=keystore/realchess3d.jks
[ -f "$KS" ] && { echo "$KS already exists; not overwriting."; exit 1; }
read -rsp "New keystore password (6+ characters): " KEYSTORE_PASSWORD; echo
export KEYSTORE_PASSWORD
mkdir -p keystore
keytool -genkeypair -keystore "$KS" -storetype PKCS12 -alias realchess3d -keyalg RSA -keysize 2048 \
  -validity 10000 -dname "CN=Real Chess 3D" -storepass:env KEYSTORE_PASSWORD
base64 "$KS" | tr -d '\n' > keystore/KEYSTORE_BASE64.txt
echo "Add two GitHub Actions secrets: KEYSTORE_PASSWORD, and KEYSTORE_BASE64 (contents of keystore/KEYSTORE_BASE64.txt)."
echo "Back up the keystore folder. Without it you cannot update an installed app."

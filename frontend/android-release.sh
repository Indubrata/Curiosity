#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
key=${CURIOSITY_KEYSTORE:-"$PWD/../.android-signing/curiosity-release.p12"}
password=${CURIOSITY_KEYSTORE_PASSWORD_FILE:-"$PWD/../.android-signing/keystore-password.txt"}
if [[ -z "$sdk" || ! -f "$key" || ! -f "$password" ]]; then
    echo "Set ANDROID_HOME and provide the release keystore and password file." >&2
    exit 1
fi
apksigner="$sdk/build-tools/37.0.0/apksigner"
if [[ ! -x "$apksigner" ]]; then
    echo "Android build-tools 37.0.0 are required: $apksigner" >&2
    exit 1
fi

npm run build
npx cap sync android
(cd android && ./gradlew --no-daemon assembleRelease)
unsigned=android/app/build/outputs/apk/release/app-release-unsigned.apk
signed=android/app/build/outputs/apk/release/curiosity-release.apk
"$apksigner" sign --ks "$key" --ks-key-alias curiosity --ks-pass "file:$password" --out "$signed" "$unsigned"
"$apksigner" verify --verbose --print-certs "$signed"
sha256sum "$signed"
echo "Signed APK: $PWD/$signed"

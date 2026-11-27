#!/usr/bin/env bash
# Build web bundle, then a debug-signed APK with the box Android toolchain.
set -euo pipefail
cd "$(dirname "$0")/.."
export JAVA_HOME=/home/box/tools/jdk-17.0.21.1+2
export ANDROID_HOME=/home/box/android-sdk
export PATH="$JAVA_HOME/bin:/home/box/tools/gradle-8.14.3/bin:$PATH"
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
npm run build
(cd android && gradle --no-daemon -q assembleDebug)
mkdir -p release-apk
cp android/app/build/outputs/apk/debug/app-debug.apk release-apk/DiceboundTales-debug.apk
BT="$ANDROID_HOME/build-tools/35.0.0"
"$BT/aapt" dump badging release-apk/DiceboundTales-debug.apk | head -5
"$BT/apksigner" verify --verbose release-apk/DiceboundTales-debug.apk | head -6
ls -la release-apk/DiceboundTales-debug.apk

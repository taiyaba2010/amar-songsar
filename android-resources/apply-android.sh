#!/usr/bin/env bash
# Copies the native SAF plugin, launcher label and dependency into the generated android/ project.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PKG_DIR="$ROOT/android/app/src/main/java/com/yourname/amarsongsar"
[ -d "$ROOT/android" ] || { echo "Run 'npx cap add android' first."; exit 1; }
mkdir -p "$PKG_DIR"
cp "$ROOT/android-resources/SafBackupPlugin.java" "$PKG_DIR/"
cp "$ROOT/android-resources/MainActivity.java" "$PKG_DIR/"
cp "$ROOT/android-resources/AppUpdaterPlugin.java" "$PKG_DIR/"
MANIFEST="$ROOT/android/app/src/main/AndroidManifest.xml"
grep -q REQUEST_INSTALL_PACKAGES "$MANIFEST" || sed -i.bak "s#<uses-permission android:name=\"android.permission.INTERNET\" />#<uses-permission android:name=\"android.permission.INTERNET\" />\n    <uses-permission android:name=\"android.permission.REQUEST_INSTALL_PACKAGES\" />#" "$MANIFEST" && rm -f "$MANIFEST.bak"
python3 "$ROOT/android-resources/make-icons.py"
cp "$ROOT/android-resources/strings.xml" "$ROOT/android/app/src/main/res/values/strings.xml"
GRADLE="$ROOT/android/app/build.gradle"
if ! grep -q "androidx.documentfile:documentfile" "$GRADLE"; then
  sed -i.bak '/^dependencies {/a\    implementation "androidx.documentfile:documentfile:1.0.1"' "$GRADLE" && rm -f "$GRADLE.bak"
fi
echo "Android project patched."

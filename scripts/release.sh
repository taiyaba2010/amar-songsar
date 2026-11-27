#!/usr/bin/env bash
# Release আমার সংসার: build → sign → upload APK to Cloudflare R2 → publish manifest → verify.
#
# Secrets are NEVER in this repo. Provide them from outside:
#   AMAR_KEYSTORE_PROPS   path to keystore .properties (storeFile, storePassword, keyAlias, keyPassword)
#   CF_ACCOUNT_ID         Cloudflare account id
#   CF_API_TOKEN          Cloudflare API token with R2 edit (optional if your shell injects auth for api.cloudflare.com)
# Optional:
#   R2_BUCKET (default khanvibes-updates), R2_PREFIX (default amarsongsar),
#   R2_PUBLIC_BASE (default the bucket's public r2.dev URL), SKIP_BUILD=1 (reuse existing APK),
#   NOTES / NOTES_EN (release notes shown in the update dialog), KEEP_OLD=1 (don't delete older APKs),
#   ALLOW_SAME=1 (re-publish the live versionCode — only safe if no phone has installed it yet;
#   phones that already have this versionCode will NOT be offered the replacement).
#
# Usage: scripts/release.sh            (version is read from android/app/build.gradle)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
GRADLE_FILE="$ROOT/android/app/build.gradle"
R2_BUCKET="${R2_BUCKET:-khanvibes-updates}"
R2_PREFIX="${R2_PREFIX:-amarsongsar}"
R2_PUBLIC_BASE="${R2_PUBLIC_BASE:-https://pub-1b3ab2dd31cd4a128e2ab2008c51d329.r2.dev}"
: "${CF_ACCOUNT_ID:?set CF_ACCOUNT_ID}"
: "${AMAR_KEYSTORE_PROPS:?set AMAR_KEYSTORE_PROPS (path to keystore properties, outside the repo)}"
[ -f "$AMAR_KEYSTORE_PROPS" ] || { echo "keystore properties not found: $AMAR_KEYSTORE_PROPS"; exit 1; }

VERSION_CODE=$(sed -n 's/^ *versionCode \([0-9]*\).*/\1/p' "$GRADLE_FILE" | head -1)
VERSION_NAME=$(sed -n 's/^ *versionName "\(.*\)".*/\1/p' "$GRADLE_FILE" | head -1)
[ -n "$VERSION_CODE" ] && [ -n "$VERSION_NAME" ] || { echo "could not read version from $GRADLE_FILE"; exit 1; }
echo "Releasing $VERSION_NAME ($VERSION_CODE)"

AUTH=()
[ -n "${CF_API_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $CF_API_TOKEN")
API="https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/r2/buckets/$R2_BUCKET/objects"

# 0) refuse to publish a version that is not newer than what is live
LIVE_CODE=$(curl -fsS "$R2_PUBLIC_BASE/$R2_PREFIX/latest.json?t=$(date +%s)" 2>/dev/null | python3 -c 'import sys,json;print(json.load(sys.stdin).get("versionCode",0))' 2>/dev/null || echo 0)
if [ "$VERSION_CODE" -lt "$LIVE_CODE" ] || { [ "$VERSION_CODE" -eq "$LIVE_CODE" ] && [ "${ALLOW_SAME:-0}" != "1" ]; }; then
  echo "versionCode $VERSION_CODE is not newer than live $LIVE_CODE — bump android/app/build.gradle first"; exit 1
fi

# 1) build + sign
APK_OUT="$ROOT/android/app/build/outputs/apk/release/app-release.apk"
if [ "${SKIP_BUILD:-0}" != "1" ]; then
  (cd "$ROOT" && npm run build && npx cap sync android)
  (cd "$ROOT/android" && ./gradlew --no-daemon assembleRelease)
fi
[ -f "$APK_OUT" ] || { echo "APK not found: $APK_OUT"; exit 1; }

# 2) verify signature (apksigner from ANDROID_HOME build-tools, if available)
APKSIGNER="$(ls -d "${ANDROID_HOME:-/nonexistent}"/build-tools/*/lib/apksigner.jar 2>/dev/null | tail -1 || true)"
if [ -n "$APKSIGNER" ]; then
  java -jar "$APKSIGNER" verify --print-certs "$APK_OUT" | grep -E "Signer #1 certificate (DN|SHA-256)"
fi

APK_NAME="AmarSongsar-$VERSION_NAME.apk"
SHA256=$(sha256sum "$APK_OUT" | cut -d' ' -f1)
SIZE=$(stat -c %s "$APK_OUT")
APK_KEY="$R2_PREFIX/$APK_NAME"
APK_URL="$R2_PUBLIC_BASE/$APK_KEY"

# 3) upload APK
curl -fsS -X PUT "${AUTH[@]}" -H "Content-Type: application/vnd.android.package-archive" \
  --data-binary @"$APK_OUT" "$API/$APK_KEY" > /dev/null
GOT=$(curl -fsS "$APK_URL" | sha256sum | cut -d' ' -f1)
[ "$GOT" = "$SHA256" ] || { echo "sha256 mismatch after upload: $GOT != $SHA256"; exit 1; }
echo "APK uploaded + verified: $APK_URL"

# 4) publish manifest (only after the APK is verified)
MANIFEST=$(VERSION_CODE="$VERSION_CODE" VERSION_NAME="$VERSION_NAME" APK_URL="$APK_URL" SHA256="$SHA256" SIZE="$SIZE" python3 - <<'PY'
import json, os, datetime
print(json.dumps({
  "versionCode": int(os.environ["VERSION_CODE"]),
  "versionName": os.environ["VERSION_NAME"],
  "apkUrl": os.environ["APK_URL"],
  "sha256": os.environ["SHA256"],
  "size": int(os.environ["SIZE"]),
  "notes": os.environ.get("NOTES", ""),
  "notesEn": os.environ.get("NOTES_EN", ""),
  "publishedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
}, ensure_ascii=False, indent=2))
PY
)
printf '%s' "$MANIFEST" | curl -fsS -X PUT "${AUTH[@]}" -H "Content-Type: application/json; charset=utf-8" \
  -H "Cache-Control: no-cache, max-age=0" --data-binary @- "$API/$R2_PREFIX/latest.json" > /dev/null
LIVE=$(curl -fsS "$R2_PUBLIC_BASE/$R2_PREFIX/latest.json?t=$(date +%s)")
echo "$LIVE" | python3 -c "import sys,json;m=json.load(sys.stdin);assert m['versionCode']==$VERSION_CODE and m['sha256']=='$SHA256', m;print('manifest live:', m['versionName'], m['versionCode'])"

# 5) keep only the newest APK under the prefix
if [ "${KEEP_OLD:-0}" != "1" ]; then
  curl -fsS "${AUTH[@]}" "$API?prefix=$R2_PREFIX/&per_page=100" | python3 -c "
import sys, json
for o in json.load(sys.stdin)['result']:
    k = o['key']
    if k.endswith('.apk') and k != '$APK_KEY': print(k)
" | while read -r OLD; do
    curl -fsS -X DELETE "${AUTH[@]}" "$API/$OLD" > /dev/null && echo "deleted old $OLD"
  done
fi

echo "Done. APK: $APK_URL  sha256: $SHA256"

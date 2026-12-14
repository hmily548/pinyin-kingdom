#!/bin/bash
# Builds the web shell: an Android app that is only an icon opening the family's web copy (no Gradle, nothing to download).
#   ./build.sh [versionCode] [versionName]          → build/pinyin-kingdom-web-<versionName>.apk
# The address is read from HAPPY_PINYIN_URL_FILE (one line, https://host/<token>/) and goes into the APK only.
# There is no default path. Do not commit that file or the APK.
# Needs: JDK 17, Android build-tools 34 and platform 34, node, a debug keystore. Icons are in ./res.
set -euo pipefail
cd "$(dirname "$0")"
if [ "${1:-}" = reading ]; then echo "The Oxford Reading Tree shell is not part of this repository." >&2; exit 1; fi
APP=pinyin
CODE="${1:-1}"; NAME="${2:-1.0}"
SDK="${ANDROID_SDK_ROOT:-/opt/homebrew/share/android-commandlinetools}"
BT="$SDK/build-tools/34.0.0"; JAR="$SDK/platforms/android-34/android.jar"
export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home}"; export PATH="$JAVA_HOME/bin:$PATH"
KS="${HAPPY_KEYSTORE:-$HOME/.android/debug.keystore}"
URLFILE="${HAPPY_PINYIN_URL_FILE:-}"
if [ -z "$URLFILE" ]; then echo "Set HAPPY_PINYIN_URL_FILE to a file with one line: https://host/<token>/" >&2; exit 1; fi
B=build/$APP; rm -rf "${B:?}"; mkdir -p "$B/assets" "$B/classes" "$B/dex"
cp assets/offline.html "$B/assets/"; [ "$APP" = reading ] && cp assets/offline-reading.html "$B/assets/offline.html"   # 牛津树 has no offline copy
node ../tools/pinyin-shell-url.mjs "$URLFILE" > "$B/assets/home-url.txt"
if [ "$APP" = reading ]; then
  MANIFEST=AndroidManifest-reading.xml; OUTNAME=reading-web; RES="$B/res"; printf 'reading.html\n' > "$B/assets/start.txt"
  for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do   # the 牛津树 icon, from the page's own
    mkdir -p "$RES/mipmap-${d%%:*}"; sips -s format png -z "${d##*:}" "${d##*:}" ../public/reading-icon-512.png --out "$RES/mipmap-${d%%:*}/ic_launcher.png" >/dev/null
  done
else
  MANIFEST=AndroidManifest.xml; OUTNAME=pinyin-kingdom-web; RES=res
fi
javac -source 8 -target 8 -Xlint:-options -cp "$JAR" -d "$B/classes" src/com/happy/pinyin/web/*.java
"$BT/d8" --lib "$JAR" --min-api 24 --output "$B/dex" $(find "$B/classes" -name '*.class')
"$BT/aapt2" compile --dir "$RES" -o "$B/res.zip"
"$BT/aapt2" link -o "$B/unsigned.apk" -I "$JAR" --manifest "$MANIFEST" -A "$B/assets" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$CODE" --version-name "$NAME" "$B/res.zip"
(cd "$B/dex" && zip -q -j ../unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$B/unsigned.apk" "$B/aligned.apk"
OUT="build/$OUTNAME-$NAME.apk"
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --out "$OUT" "$B/aligned.apk"
"$BT/apksigner" verify "$OUT" && "$BT/aapt2" dump badging "$OUT" | grep -E "^package|sdkVersion|uses-permission|application-label:" && ls -la "$OUT"

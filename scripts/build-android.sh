#!/usr/bin/env bash
# Requires Android SDK platform 35, build-tools 35.0.0, Java and either javac or ECJ_JAR.
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/prepare-data.cjs
: "${ANDROID_JAR:?Set ANDROID_JAR to Android 35 android.jar}"
: "${BUILD_TOOLS:?Set BUILD_TOOLS to Android SDK build-tools/35.0.0}"
: "${KEYSTORE:?Set KEYSTORE to your Android signing keystore}"
: "${KEY_ALIAS:?Set KEY_ALIAS}"
: "${KEYSTORE_PASSWORD:?Supply signing password in environment}"
: "${KEY_PASSWORD:=$KEYSTORE_PASSWORD}"
export KEYSTORE_PASSWORD KEY_PASSWORD
OUT="${OUTPUT_DIR:-build/android}"; mkdir -p "$OUT"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/classes" "$TMP/dex" "$TMP/assets"
cp -R dist/. "$TMP/assets/"
node -e 'process.stdout.write(JSON.stringify(require("./dist/newyear.js").messages))' > "$TMP/assets/newyear-copy.json"
mapfile -t JAVA_SOURCES < <(find android/src/main/java -name '*.java' -print | sort)
if command -v javac >/dev/null; then
 javac -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$TMP/classes" "${JAVA_SOURCES[@]}"
else
 : "${ECJ_JAR:?Set ECJ_JAR when javac is unavailable}"
 java -jar "$ECJ_JAR" -source 1.8 -target 1.8 -bootclasspath "$ANDROID_JAR" -d "$TMP/classes" "${JAVA_SOURCES[@]}"
fi
"$BUILD_TOOLS/d8" --min-api 23 --lib "$ANDROID_JAR" --output "$TMP/dex" $(find "$TMP/classes" -name '*.class')
"$BUILD_TOOLS/aapt2" compile --dir android/src/main/res -o "$TMP/resources.zip"
"$BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest android/src/main/AndroidManifest.xml --min-sdk-version 23 --target-sdk-version 35 --version-code "${VERSION_CODE:-1}" --version-name "${VERSION_NAME:-1.0.0}" -A "$TMP/assets" -o "$TMP/raw.apk" "$TMP/resources.zip"
(cd "$TMP/dex" && zip -q -u "$TMP/raw.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f 4 "$TMP/raw.apk" "$TMP/aligned.apk"
"$BUILD_TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" --ks-pass env:KEYSTORE_PASSWORD --key-pass env:KEY_PASSWORD --out "$OUT/Fridge-of-Disappointment.apk" "$TMP/aligned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose "$OUT/Fridge-of-Disappointment.apk"
"$BUILD_TOOLS/aapt2" dump badging "$OUT/Fridge-of-Disappointment.apk" | head -15

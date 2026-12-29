#!/bin/sh
# The APK from dist/web, with Android's own tools: no Gradle. sh android/build.sh  (after: node build.mjs)
set -eu
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-$HOME/Android/Sdk}"; BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -1)"; JAR="$SDK/platforms/android-35/android.jar"
B=android/build; KEYS="$HOME/.config/pocket-fpga"; NAME=$(node -p "require('./package.json').version")
rm -rf "$B"; mkdir -p "$B/classes" "$B/assets" "$B/gen" dist
cp -al dist/web "$B/assets/web"; mkdir "$B/assets/licences"; cp LICENSE NOTICE.md "$B/assets/licences/"
for f in barlow:@fontsource/barlow/LICENSE inconsolata:@fontsource-variable/inconsolata/LICENSE; do cp "node_modules/${f#*:}" "$B/assets/licences/${f%%:*}.txt"; done; cp ../Silinx/packages/silinx-fpga/LICENSE "$B/assets/licences/silinx-fpga.txt"
"$BT/aapt2" compile --dir android/res -o "$B/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest android/AndroidManifest.xml -A "$B/assets" --java "$B/gen" --version-code $(($(date +%s) / 60)) --version-name "$NAME" -o "$B/app.apk" "$B/res.zip"
javac -Xlint:-options -Xlint:deprecation -Werror -nowarn --release 17 -classpath "$JAR" -d "$B/classes" $(find android/src "$B/gen" -name '*.java')
"$BT/d8" --release --min-api 29 --lib "$JAR" --output "$B" $(find "$B/classes" -name '*.class')
(cd "$B" && zip -q -j app.apk classes.dex)
"$BT/zipalign" -f -p 4 "$B/app.apk" "$B/aligned.apk"
# The key is made once and kept out of the repository: with another key the phone refuses the update.
if [ ! -f "$KEYS/release.keystore" ]; then
  mkdir -p "$KEYS"; chmod 700 "$KEYS"; (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > "$KEYS/password")
  keytool -genkeypair -keystore "$KEYS/release.keystore" -storepass:file "$KEYS/password" -alias bench -keyalg RSA -keysize 3072 -validity 20000 -dname "CN=Pocket FPGA bench"
fi
"$BT/apksigner" sign --ks "$KEYS/release.keystore" --ks-pass "file:$KEYS/password" --out dist/pocket-fpga-bench.apk "$B/aligned.apk"
"$BT/apksigner" verify --min-sdk-version 29 dist/pocket-fpga-bench.apk && ls -l dist/pocket-fpga-bench.apk

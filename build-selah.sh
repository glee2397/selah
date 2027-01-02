#!/bin/bash
set -euo pipefail
python3 selah-android.py
node -e 'new Function(require("fs").readFileSync("assets/index.html","utf8").split("<script>")[1].split("</script>")[0])'
sdk="${ANDROID_HOME}/platforms/android-35/android.jar"
export PATH="${ANDROID_HOME}/build-tools/35.0.0:$PATH"
mkdir -p classes dex
javac --release 8 -classpath "$sdk" -d classes SelahActivity.java
d8 --min-api 28 --lib "$sdk" --output dex classes/io/github/glee2397/selah/*.class
aapt2 compile --dir res -o res.zip
aapt2 link -I "$sdk" --manifest AndroidManifest.xml -A assets -o base.apk res.zip
zip -q -j base.apk dex/classes.dex
zipalign -f 4 base.apk aligned.apk
export SIGN_PASS=$(openssl rand -hex 18)
keytool -genkeypair -alias selah -keystore "$RUNNER_TEMP/selah.p12" -storepass:env SIGN_PASS -keypass:env SIGN_PASS -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Selah Android Test"
apksigner sign --ks "$RUNNER_TEMP/selah.p12" --ks-pass env:SIGN_PASS --out Selah.apk aligned.apk
apksigner verify --verbose --print-certs Selah.apk
sha256sum Selah.apk > SHA256SUMS.txt

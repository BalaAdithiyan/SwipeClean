#!/bin/bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
tools=$(dirname "$(find "$ANDROID_HOME/build-tools" -name apksigner | sort -V | tail -1)")
cat > "$RUNNER_TEMP/AndroidManifest.xml" <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="org.example.swipefixture">
<uses-sdk android:minSdkVersion="26" android:targetSdkVersion="35"/>
<application android:label="SwipeFixture" android:hasCode="false">
<activity android:name="android.app.Activity" android:exported="true">
<intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
</activity></application></manifest>
XML
"$tools/aapt2" link -I "$ANDROID_HOME/platforms/android-35/android.jar" --manifest "$RUNNER_TEMP/AndroidManifest.xml" -o "$RUNNER_TEMP/fixture.apk"
keytool -genkeypair -alias fixture -keystore "$RUNNER_TEMP/fixture.p12" -storepass android -dname "CN=Test" -keyalg RSA -validity 1
"$tools/apksigner" sign --ks "$RUNNER_TEMP/fixture.p12" --ks-pass pass:android "$RUNNER_TEMP/fixture.apk"
adb install "$RUNNER_TEMP/fixture.apk"
adb install android/app/build/outputs/apk/debug/app-debug.apk
echo "SwipeClean disposable test file" > "$RUNNER_TEMP/SwipeCheck.txt"
adb push "$RUNNER_TEMP/SwipeCheck.txt" /sdcard/Download/
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/SwipeCheck.txt
adb shell am start -n io.github.balaadithiyan.swipeclean/.MainActivity
sleep 6
pid=$(adb shell pidof io.github.balaadithiyan.swipeclean | tr -d '\r')
adb forward tcp:9222 localabstract:webview_devtools_remote_$pid
node tests/emulator.mjs

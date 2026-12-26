#!/usr/bin/env bash
set -euo pipefail
package=com.hassansyrn.afaqlife
mkdir -p device
adb wait-for-device
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell input keyevent 82
adb logcat -c
for i in 1 2 3; do
  adb shell am start -S -W -n "$package/com.afaq.life.MainActivity" | tee "device/start-$i.txt"
  grep -q 'Status: ok' "device/start-$i.txt"
  sleep 5
  adb shell pidof "$package"
  adb exec-out screencap -p >"device/launch-$i.png"
done
adb shell dumpsys meminfo "$package" >device/memory.txt
adb shell dumpsys gfxinfo "$package" >device/frames.txt
adb logcat -d -b crash >device/crash.txt
if grep -q "Process: $package" device/crash.txt; then exit 1; fi

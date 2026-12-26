#!/usr/bin/env bash
set -euo pipefail
package=com.hassansyrn.afaqlife
mkdir -p device
javac -d device tests/HomeFrame.java
adb wait-for-device
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell input keyevent 82
adb logcat -c
for i in 1 2 3; do
  adb logcat -c
  adb shell am start -S -W -n "$package/com.afaq.life.MainActivity" | tee "device/start-$i.txt"
  grep -q 'Status: ok' "device/start-$i.txt"
  for attempt in {1..35}; do
    adb logcat -d -s AfaqQA:I >"device/ready-$i.txt"
    if grep -q HomeReady "device/ready-$i.txt"; then break; fi
    sleep 1
  done
  if [ "$i" = 1 ]; then
    sleep 4
    adb exec-out screencap -p >device/welcome.png
    adb shell input tap 55 60
    sleep 2
  fi
  for frame in {1..12}; do
    adb exec-out screencap -p >"device/launch-$i.png"
    if java -cp device HomeFrame "device/launch-$i.png"; then break; fi
    sleep 1
  done
  java -cp device HomeFrame "device/launch-$i.png"
  adb shell pidof "$package"
  grep -q HomeReady "device/ready-$i.txt"
done
adb shell dumpsys meminfo "$package" >device/memory.txt
adb shell dumpsys gfxinfo "$package" >device/frames.txt
adb logcat -d -b crash >device/crash.txt
if grep -q "Process: $package" device/crash.txt; then exit 1; fi

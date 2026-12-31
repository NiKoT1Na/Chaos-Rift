#!/usr/bin/env bash
# Smoke test the local debug package on a clean, ephemeral Android 15 AVD.
set -eu
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
export ANDROID_USER_HOME="$HOME/.android"
export ANDROID_EMULATOR_HOME="$ANDROID_USER_HOME"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
image='system-images;android-35;google_apis;x86_64'
sdkmanager --install "emulator" "$image" >/dev/null
echo no | avdmanager create avd --name prisma-ci --device pixel_5 --package "$image" --path "$ANDROID_AVD_HOME/prisma-ci.avd" --force
test -f "$ANDROID_AVD_HOME/prisma-ci.avd/config.ini"
printf 'avd.ini.encoding=UTF-8\npath=%s/prisma-ci.avd\ntarget=android-35\n' "$ANDROID_AVD_HOME" > "$ANDROID_AVD_HOME/prisma-ci.ini"
emulator -list-avds
if [ ! -w /dev/kvm ] && [ -c /dev/kvm ]; then
  sudo setfacl -m "u:$(id -u):rw" /dev/kvm
fi
mkdir -p android-test
emulator -avd prisma-ci -no-window -gpu swiftshader -no-snapshot -no-boot-anim -noaudio -no-metrics -camera-back none -camera-front none > /tmp/prisma-emulator.log 2>&1 &
emulator_pid=$!
trap 'adb emu kill >/dev/null 2>&1 || true' EXIT
for n in $(seq 1 140); do
  if ! kill -0 "$emulator_pid" 2>/dev/null; then tail -n 30 /tmp/prisma-emulator.log; exit 1; fi
  [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
  sleep 2
done
adb shell getprop ro.build.version.release
adb shell input keyevent 82
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 0
adb install -r PrismaRush.apk
adb shell am start -W -n com.prismarush.sky/.MainActivity
sleep 7
capture() { adb exec-out screencap -p > "android-test/$1.png"; }
read -r width height < <(adb shell wm size | awk '/Physical size/ {split($3,a,"x"); print a[1],a[2]+0}')
x=$((width/2))
capture menu
adb shell input tap "$x" "$((height*80/100))"
sleep 2
capture race
adb shell input swipe "$x" "$((height*70/100))" "$((width/5))" "$((height*70/100))" 135
adb shell input tap "$x" "$((height/2))"
capture jump
adb shell input tap "$((width*89/100))" "$((height*5/100))"
sleep 1
capture paused
adb shell pidof com.prismarush.sky
adb shell dumpsys activity top | grep -m1 'ACTIVITY com.prismarush.sky'
if adb logcat -b crash -d | grep -q 'Process: com.prismarush.sky'; then exit 1; fi
test "$(stat -c %s android-test/menu.png)" -gt 80000
test "$(stat -c %s android-test/race.png)" -gt 80000

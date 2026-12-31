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
# Use a moderate-resolution phone for CI without a host GPU.
echo 'hw.lcd.width=720
hw.lcd.height=1480
hw.lcd.density=320
hw.ramSize=3072
hw.gpu.enabled=yes' >> "$ANDROID_AVD_HOME/prisma-ci.avd/config.ini"
if [ ! -w /dev/kvm ] && [ -c /dev/kvm ]; then
  sudo setfacl -m "u:$(id -u):rw" /dev/kvm
fi
mkdir -p android-test
emulator -avd prisma-ci -no-window -gpu swiftshader_indirect -feature -Vulkan -memory 3072 -cores 2 -no-snapshot -no-boot-anim -noaudio -no-metrics -camera-back none -camera-front none > /tmp/prisma-emulator.log 2>&1 &
emulator_pid=$!
cleanup() {
  tail -n 18 /tmp/prisma-emulator.log
  timeout 5 adb emu kill >/dev/null 2>&1 || true
}
trap cleanup EXIT
device() {
  for attempt in 1 2 3 4; do
    if timeout 12 adb wait-for-device && timeout 24 adb "$@"; then return 0; fi
    echo "Waiting for the emulator (attempt $attempt)" >&2
    kill -0 "$emulator_pid" 2>/dev/null || return 1
    adb reconnect offline >&2 || true
    sleep 3
  done
  return 1
}
for n in $(seq 1 140); do
  if ! kill -0 "$emulator_pid" 2>/dev/null; then tail -n 30 /tmp/prisma-emulator.log; exit 1; fi
  [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
  sleep 2
done
sleep 9
device shell getprop ro.build.version.release
device shell input keyevent 82
device shell settings put system accelerometer_rotation 0
device shell settings put system user_rotation 0
device install -r PrismaRush.apk
device shell am start -W -n com.prismarush.sky/.MainActivity
sleep 7
capture() {
  echo "Capturing $1"
  device shell screencap -p "/data/local/tmp/$1.png"
  device pull "/data/local/tmp/$1.png" "android-test/$1.png"
}
read -r width height < <(device shell wm size | awk '/Physical size/ {split($3,a,"x"); print a[1],a[2]+0}')
x=$((width/2))
capture menu
device shell input tap "$x" "$((height*80/100))"
sleep 2
capture race
device shell input swipe "$x" "$((height*70/100))" "$((width/5))" "$((height*70/100))" 135
device shell input tap "$x" "$((height/2))"
capture jump
device shell input tap "$((width*89/100))" "$((height*5/100))"
sleep 1
capture paused
device shell pidof com.prismarush.sky
device shell dumpsys activity activities | grep -E 'com.prismarush.sky/.MainActivity' | head -3
if adb logcat -b crash -d | grep -q 'Process: com.prismarush.sky'; then exit 1; fi
test "$(stat -c %s android-test/menu.png)" -gt 80000
test "$(stat -c %s android-test/race.png)" -gt 80000

#!/bin/bash
# 서버 고정 주소를 앱에 넣고 APK를 만든다. 결과: android-app/편한길로.apk
set -e
cd "$(dirname "$0")"
URL="${1:-https://macbookair.tail9fa2f6.ts.net}"   # 고정 주소 (Tailscale Funnel). 다른 주소는 인자로 넘긴다
sed -i '' -E "s#const DEFAULT_SERVER = \".*\";#const DEFAULT_SERVER = \"$URL\";#" www/index.html
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
npx cap sync android >/dev/null
(cd android && ./gradlew assembleDebug -q)
cp android/app/build/outputs/apk/debug/app-debug.apk 편한길로.apk
echo "완료: android-app/편한길로.apk (서버 $URL)"

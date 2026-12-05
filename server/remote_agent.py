"""발표 리모컨 받는 쪽: 휴대폰에서 바뀐 슬라이드 번호를 읽어 Figma에 → / ← 키를 보낸다.

실행: server/.venv/bin/python server/remote_agent.py
처음 실행하면 macOS가 '손쉬운 사용' 권한을 묻는다. 이 프로그램을 실행한 터미널(또는 Claude 앱)을 허용해야 키가 Figma로 간다.
Figma는 발표 모드(▶)로 켜 두고, 앞에 띄워 둔다.
"""
import json
import subprocess
import time
import urllib.request

import remote

URL = f"http://127.0.0.1:8000/api/remote/{remote.token()}"
KEY = {1: 124, -1: 123}   # → 오른쪽 화살표, ← 왼쪽 화살표


def press(direction: int, times: int):
    script = f'tell application "Figma" to activate\ntell application "System Events" to repeat {times} times\nkey code {KEY[direction]}\ndelay 0.08\nend repeat'
    subprocess.run(["osascript", "-e", script], check=False)


def main():
    last = None
    print("리모컨 대기 중. 휴대폰 주소:")
    print(f"  https://macbookair.tail9fa2f6.ts.net/remote.html#{remote.token()}")
    while True:
        try:
            with urllib.request.urlopen(URL, timeout=2) as r:
                state = json.load(r)
        except OSError:
            time.sleep(1)
            continue
        if last is None:
            last = state
        elif state["version"] != last["version"]:
            diff = state["slide"] - last["slide"]
            if diff:
                press(1 if diff > 0 else -1, abs(diff))
                print(f"슬라이드 {last['slide']} → {state['slide']}")
            last = state
        time.sleep(0.2)


if __name__ == "__main__":
    main()

"""발표 리모컨: 휴대폰 대본에서 누른 슬라이드 번호를 노트북이 읽어 Figma를 넘긴다.

토큰을 아는 사람만 넘길 수 있다. 토큰은 ~/.pyeonhangillo_remote_token 에 있다 (없으면 처음 쓸 때 만든다).
"""
import secrets
import threading
from pathlib import Path

TOKEN_FILE = Path.home() / ".pyeonhangillo_remote_token"
_lock = threading.Lock()
_state = {"slide": 1, "version": 0}


def token() -> str:
    if not TOKEN_FILE.exists():
        TOKEN_FILE.write_text(secrets.token_urlsafe(9))
        TOKEN_FILE.chmod(0o600)
    return TOKEN_FILE.read_text().strip()


def check(given: str) -> bool:
    return secrets.compare_digest(given, token())


def get():
    with _lock:
        return dict(_state)


def go(slide: int):
    with _lock:
        _state["slide"] = max(1, min(int(slide), 99))
        _state["version"] += 1
        return dict(_state)

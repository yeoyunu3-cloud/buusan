"""발표 리모컨 API: 토큰이 맞을 때만 슬라이드 번호를 바꾸고 읽을 수 있다."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import remote  # noqa: E402


def test_token_and_go(tmp_path, monkeypatch):
    monkeypatch.setattr(remote, "TOKEN_FILE", tmp_path / "t")
    t = remote.token()
    assert remote.check(t) and not remote.check("wrong")
    v = remote.get()["version"]
    assert remote.go(5) == {"slide": 5, "version": v + 1}
    assert remote.go(0)["slide"] == 1

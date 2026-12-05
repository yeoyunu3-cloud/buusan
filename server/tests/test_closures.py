"""통행 불가 구간 API: 승인된 공사·통제 제보만, 메모 없이 보여 준다."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import reports  # noqa: E402


def write(tmp_path, monkeypatch, items):
    path = tmp_path / "reports.json"
    path.write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")
    monkeypatch.setattr(reports, "REPORTS", path)


def item(id_, status, type_, memo="비밀 메모"):
    return {"id": id_, "lat": 35.1, "lon": 129.0, "kind": "construction", "memo": memo, "status": status,
            "created_at": "2026-11-30T10:00:00", "triage": {"type": type_, "temporary": True,
            "needs_check": False, "place_mismatch": False, "summary": "요약"}}


def test_only_approved_closures(tmp_path, monkeypatch):
    write(tmp_path, monkeypatch, [
        item("a", "approved", "construction"),
        item("b", "pending", "construction"),     # 승인 전: 안 보임
        item("c", "approved", "stairs"),          # 계단은 통행 불가 표시가 아님
        item("d", "approved", "blocked"),
        item("e", "rejected", "blocked"),
    ])
    got = reports.closures()
    assert [c["id"] for c in got] == ["a", "d"]
    assert got[0]["label"] == "공사" and got[1]["label"] == "지나갈 수 없음"


def test_closures_hide_memo(tmp_path, monkeypatch):
    write(tmp_path, monkeypatch, [item("a", "approved", "blocked", memo="010-1234-5678 연락")])
    c = reports.closures()[0]
    assert "memo" not in c and "010" not in json.dumps(c, ensure_ascii=False)
    assert set(c) == {"id", "lat", "lon", "type", "label", "since"}


def test_no_file(tmp_path, monkeypatch):
    monkeypatch.setattr(reports, "REPORTS", tmp_path / "none.json")
    assert reports.closures() == []

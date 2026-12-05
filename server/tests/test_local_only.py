"""제보 관리 API는 노트북에서 직접 연 요청만 받고, 터널(cloudflared·Tailscale Funnel)로 들어온 요청은 막는다."""
import sys
from pathlib import Path

import pytest
from fastapi import HTTPException

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from main import local_only  # noqa: E402


class Req:
    def __init__(self, host, headers=None):
        self.client = type("C", (), {"host": host})()
        self.headers = headers or {}


def test_local_request_allowed():
    local_only(Req("127.0.0.1"))


@pytest.mark.parametrize("header", ["cf-connecting-ip", "x-forwarded-for", "forwarded", "tailscale-funnel-request"])
def test_tunnel_request_blocked(header):
    with pytest.raises(HTTPException):
        local_only(Req("127.0.0.1", {header: "1"}))


def test_outside_host_blocked():
    with pytest.raises(HTTPException):
        local_only(Req("100.64.0.5"))

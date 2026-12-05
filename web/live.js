// 큰 지도 위의 내 위치 표시·따라가기 + 통행 불가(공사·사고) 표시.
// geo.js, app.js 다음에 읽는다 (Geo, map, state, guide, toast 등을 같이 쓴다).
(() => {
  const liveLayer = L.layerGroup().addTo(map);
  const closureLayer = L.layerGroup().addTo(map);
  const btn = $("#locate-btn");
  let follow = true, firstFix = true, wake = null, closures = [], toldOutside = false, toldBlocked = false;

  function setFollow(on) {
    follow = on;
    btn.classList.toggle("is-follow", on && Geo.active);
  }

  // ---------- 내 위치 점 ----------
  const dotIcon = L.divIcon({ className: "live-dot", html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] });
  let dot = null, ring = null;

  function draw(me, acc) {
    if (!dot) {
      ring = L.circle(me, { radius: acc, className: "live-ring", interactive: false }).addTo(liveLayer);
      dot = L.marker(me, { icon: dotIcon, interactive: false, keyboard: false, zIndexOffset: 500 }).addTo(liveLayer);
    } else {
      glide(me, acc);
    }
  }

  // 새 위치로 순간이동하지 않고 0.8초 동안 미끄러지듯 움직인다
  let glideId = 0;
  function glide(to, acc) {
    const from = dot.getLatLng(), t0 = performance.now(), id = ++glideId;
    ring.setRadius(acc);
    const step = (t) => {
      if (id !== glideId || !dot) return;
      const k = Math.min((t - t0) / 800, 1), e = 1 - Math.pow(1 - k, 3);
      const p = [from.lat + (to[0] - from.lat) * e, from.lng + (to[1] - from.lng) * e];
      dot.setLatLng(p);
      ring.setLatLng(p);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function onPosition({ me, accuracy }) {
    draw(me, accuracy);
    btn.classList.add("is-on");
    btn.classList.remove("is-finding");
    if (!inBusan(me)) {
      // 서비스 지역(부산) 밖이면 지도를 그쪽으로 끌고 가지 않는다
      if (firstFix && !toldOutside) {
        toldOutside = true;
        toast("부산 밖에 계셔서 지도는 부산을 보여 드려요. 길 찾기는 부산 안에서만 돼요");
      }
      setFollow(false);
    } else if (follow && onMap()) {
      if (firstFix) map.setView(me, Math.max(map.getZoom(), 17));
      else map.panTo(me, { animate: true });
    }
    firstFix = false;
  }

  const IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const IN_APP = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(navigator.userAgent);
  function onError(err) {
    if (err.code === 1) {
      // 화면이 알아서 켜 보다가 막힌 경우에는 처음 한 번만 알린다 (버튼을 직접 눌렀을 때는 매번 알린다)
      if (err.passive && toldBlocked) return;
      toldBlocked = true;
      toast(IOS ? "위치가 막혀 있어요. 설정 → 개인정보 보호 → 위치 서비스 → Safari 웹 사이트를 '앱을 사용하는 동안'으로 바꾼 뒤 ◎를 눌러 주세요"
                : "위치가 막혀 있어요. 주소창 왼쪽 자물쇠 → 권한 → 위치를 허용한 뒤 ◎를 눌러 주세요");
    } else if (err.code === 3) {
      toast("위치를 아직 못 찾았어요. 실내라면 창가나 밖에서 다시 시도해 주세요", { label: "다시", run: () => { Geo.stop(); start(); } });
    } else {
      toast("이 기기에서 위치를 가져오지 못했어요. 휴대폰 위치 서비스가 켜져 있는지 확인해 주세요");
    }
  }

  async function keepAwake() {
    try { wake = await navigator.wakeLock?.request("screen"); } catch { wake = null; }
  }
  document.addEventListener("visibilitychange", () => {
    if (Geo.active && document.visibilityState === "visible") keepAwake();   // 다시 보면 화면 꺼짐 방지를 다시 건다
  });

  function start(quiet = false) {
    firstFix = true;
    follow = true;
    const why = Geo.start(quiet);
    if (why === "unsupported") return toast("이 기기에서는 위치를 쓸 수 없어요");
    if (why === "insecure") return toast("https 주소에서만 내 위치를 쓸 수 있어요");
    if (IN_APP) toast("카카오톡 등 앱 안 브라우저에서는 위치가 안 될 수 있어요. 오른쪽 위 메뉴 → 'Safari/Chrome으로 열기'를 눌러 주세요");
  }

  Geo.on((type, detail) => {
    if (type === "position") onPosition(detail);
    else if (type === "error") onError(detail);
    else if (type === "start") {
      btn.classList.add("is-on", "is-finding");     // 위치를 찾는 동안 버튼이 숨 쉬듯 깜빡인다
      btn.classList.toggle("is-follow", follow);
      keepAwake();
    } else if (type === "stop") {
      dot = ring = null;
      liveLayer.clearLayers();
      btn.classList.remove("is-on", "is-follow", "is-finding");
      wake?.release?.();
      wake = null;
    }
  });

  // ◎ 버튼: 꺼져 있으면 켜고, 켜져 있으면 내 위치로 돌아와 다시 따라간다
  btn.addEventListener("click", () => {
    if (!Geo.active) return start();
    const me = Geo.me;
    if (!me) return toast("내 위치를 찾고 있어요");
    if (!inBusan(me)) return toast("부산 밖에서는 내 위치로 이동하지 않아요");
    setFollow(true);
    replay(btn, "is-ping");                 // 내 위치로 돌아왔음을 버튼에서 퍼지는 고리로 알린다
    map.setView(me, Math.max(map.getZoom(), 17), { animate: true });
  });
  map.on("dragstart", () => setFollow(false));

  // app.js가 쓰는 창구: 길을 한눈에 보여 줄 때는 따라가기를 끄고, 안내를 시작하면 켠다
  window.Live = {
    follow(zoom = 17) {
      setFollow(true);
      if (inBusan(Geo.me)) map.setView(Geo.me, Math.max(map.getZoom(), zoom), { animate: true });
    },
    unfollow() { setFollow(false); },
  };

  // ---------- 통행 불가 (공사·사고) ----------
  const closureIcon = (type) => L.divIcon({
    className: `closure closure-${type}`,
    html: `<span>${type === "construction" ? "공사" : "통제"}</span>`,
    iconSize: [46, 26], iconAnchor: [23, 13],
  });
  function fmtSince(s) {
    if (!s) return "";
    const d = new Date(s);
    return isNaN(d) ? "" : ` · ${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}부터`;
  }
  async function loadClosures() {
    try {
      const res = await fetch("/api/closures", { cache: "no-store" });
      if (!res.ok) return;
      closures = await res.json();
    } catch { return; }
    closureLayer.clearLayers();
    for (const c of closures) {
      L.circle([c.lat, c.lon], { radius: 25, className: "closure-zone", interactive: false }).addTo(closureLayer);
      L.marker([c.lat, c.lon], { icon: closureIcon(c.type) })
        .bindPopup(`<b>지금 지나갈 수 없어요</b><br>${esc(c.label)}${fmtSince(c.since)}<br><small>편한길로가 이 곳을 피해서 안내해요</small>`)
        .addTo(closureLayer);
    }
  }
  // 길을 찾으면 근처 통행 불가를 한 번 알려 준다
  let toldFor = 0;
  function noteClosuresNearRoute() {
    if (app.dataset.screen !== "route" || !closures.length || !state.routes.length || toldFor === state.request) return;
    toldFor = state.request;
    const near = closures.filter((c) => state.routes.some((r) => routeDistance([c.lat, c.lon], r.coords) < 300));
    if (near.length) toast(`근처 통행 불가 ${near.length}곳을 피해서 안내해요`);
  }
  new MutationObserver(noteClosuresNearRoute).observe($("#route-cards"), { childList: true });

  // 앱을 열면 바로 내 위치를 따라간다 (권한을 이미 허용했으면 묻지 않고, 아니면 한 번 묻는다).
  // 처음 와서 이동 유형을 고르는 중이면, 고르고 나서 묻는다
  if (app.dataset.screen !== "start") start(true);
  else {
    const waitForPick = new MutationObserver(() => {
      if (app.dataset.screen === "start") return;
      waitForPick.disconnect();
      start(true);
    });
    waitForPick.observe(app, { attributes: true, attributeFilter: ["data-screen"] });
  }

  loadClosures();
  setInterval(loadClosures, 30000);       // 30초마다 새로 승인된 공사·통제를 반영
})();

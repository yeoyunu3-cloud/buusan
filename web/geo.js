// 내 위치(GPS). 지도·검색·제보·안내가 모두 같은 위치를 쓰도록 한곳에서 관리한다.
// 사용: Geo.start() 로 켜고, Geo.on((type, detail) => …) 로 "position" / "error" / "start" / "stop" 을 받는다.
// 사람이 버튼을 눌러 켠 게 아니라 화면이 알아서 켠 경우에는 Geo.start(true) — 실패해도 조용히 넘어갈 수 있게 표시해 둔다.
const Geo = (() => {
  const TRAIL_MIN_M = 6;                  // 이만큼 움직였을 때만 지나온 길에 점을 더한다
  const TRAIL_KEEP_MS = 20 * 60 * 1000;   // 지나온 길은 최근 20분만 둔다
  const TRAIL_MAX = 400;

  const listeners = new Set();
  const trail = [];                       // 방금 지나온 길 [{ p: [위도, 경도], t: 시각 }]
  let watchId = null;
  let me = null;                          // [위도, 경도]
  let accuracy = null;                    // 오차 반경 m
  let fixedAt = 0;
  let passive = false;                    // 마지막으로 켠 것이 사람이 아니라 화면인지

  const emit = (type, detail) => listeners.forEach((fn) => {
    try { fn(type, detail); } catch (err) { console.error(err); }
  });

  function meters(a, b) {
    const rad = Math.PI / 180;
    const x = (b[1] - a[1]) * rad * Math.cos(((a[0] + b[0]) / 2) * rad);
    return Math.hypot(x, (b[0] - a[0]) * rad) * 6371000;
  }

  function onPosition(pos) {
    me = [pos.coords.latitude, pos.coords.longitude];
    accuracy = Math.min(pos.coords.accuracy || 30, 150);
    fixedAt = Date.now();
    const last = trail.at(-1);
    if (!last || meters(last.p, me) >= TRAIL_MIN_M) trail.push({ p: me, t: fixedAt });
    while (trail.length > TRAIL_MAX || (trail.length && fixedAt - trail[0].t > TRAIL_KEEP_MS)) trail.shift();
    emit("position", { me, accuracy });
  }

  function onError(err) {
    if (err.code === 1) stop();           // 권한이 막혀 있으면 더 기다려도 오지 않는다
    emit("error", { code: err.code, passive });
  }

  // 켤 수 없으면 이유를 돌려준다: "unsupported" | "insecure"
  function start(quiet = false) {
    if (watchId !== null) return null;
    passive = quiet;
    if (!navigator.geolocation) return "unsupported";
    if (!window.isSecureContext) return "insecure";
    watchId = navigator.geolocation.watchPosition(onPosition, onError,
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    emit("start");
    return null;
  }

  function stop() {
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    me = null;
    accuracy = null;
    emit("stop");
  }

  // 위치를 한 번 기다린다. 이미 알면 바로, 못 찾으면 null
  function once(timeout = 10000) {
    if (me) return Promise.resolve(me);
    return new Promise((resolve) => {
      const done = (value) => { clearTimeout(timer); listeners.delete(listen); resolve(value); };
      const listen = (type) => {
        if (type === "position") done(me);
        else if (type === "error" || type === "stop") done(null);
      };
      const timer = setTimeout(() => done(null), timeout);
      listeners.add(listen);
      if (start()) done(null);
    });
  }

  return {
    start, stop, once, meters, trail,
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    get me() { return me; },
    get accuracy() { return accuracy; },
    get active() { return watchId !== null; },
    get age() { return me ? Date.now() - fixedAt : Infinity; },
  };
})();

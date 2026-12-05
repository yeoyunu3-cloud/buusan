// 편한길로 화면 동작. 화면 모양은 style.css, 화면 구성은 index.html에 있다.
// 화면 이동: go("home") 처럼 부르면 .app[data-screen]이 바뀐다.
// 흐름: 지도(누르면 장소 카드) → 검색(고르면 바로 길 찾기) → 길 비교(카드를 옆으로 넘겨 비교) → 안내

const CENTER = [35.117, 129.0375];   // TODO: 조사 생활권 정해지면 server/routing.py와 같이 바꾸기
const BUSAN = { west: 128.75, south: 34.87, east: 129.32, north: 35.40 };   // server/area.py의 BUSAN_BOUNDS
const MY_PLACE = "내 위치";
const CLASS_LABEL = { stairs: "계단", curb: "턱", narrow: "좁은 보도", blocked: "지나갈 수 없음", ramp: "경사로", elevator: "엘리베이터" };
const SOURCE_LABEL = { osm: "OpenStreetMap", ai: "AI 추정", survey: "현장 확인", report: "이용자 제보" };
const GRADE_LIMIT = 30;     // 서버가 이 값에서 잘라낸다 (DEM 오차)
const OFF_ROUTE_M = 40;     // 길에서 이만큼 떨어지면 벗어난 것으로 본다
const STAIRS_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 18.5H9V13h5.5V7.5H20"/></svg>';

// 예시 경로. 영주2동 예시는 계단을 비교할 수 있는 주민센터 인근 지점을 쓴다.
const DEFAULT_TRIP = { from: "초량6동 주민센터", start: [35.120039, 129.0345155], to: "새부산병원", end: [35.118028, 129.039297], icon: "hill" };
const TRIPS = [
  { from: "부산역", start: [35.1157262, 129.0399028], to: "영주2동 주민센터 근처", end: [35.1111883, 129.0324267], icon: "stroller", hint: "계단 회피 비교" },
  DEFAULT_TRIP,
  { from: "부산역", start: [35.1157262, 129.0399028], to: "초량6동 주민센터", end: [35.120039, 129.0345155], icon: "stroller" },
  { from: "부산역", start: [35.1157262, 129.0399028], to: "이바구캠프", end: [35.1191555, 129.028386], icon: "suitcase" },
];

// 이동 유형. 길을 고르는 기준(벌점)은 server/profiles.py에 있고, 여기에는 화면에 쓰는 말과 보여 줄 항목만 둔다.
//   who: "○○ 지나가기 어려워요" 앞에 붙는 말 / basis: 이 유형으로 길을 어떻게 고르는지 한 줄
//   facts: 길 카드에 보여 줄 항목 세 가지 / reports: 제보 화면의 장애물 종류 순서 (앞의 둘을 강조한다)
const PROFILE_META = {
  stroller: {
    name: "유아차", short: "유아차", who: "유아차로", icon: "stroller", goal: "계단 없이 완만하게",
    basis: "계단은 지나지 않고, 턱과 가파른 길은 되도록 피해요",
    facts: ["stairs", "curbs", "steep"], reports: ["curb", "stairs", "narrow", "elevator", "steep", "etc"],
    memo: "예) 유아차 바퀴가 걸리는 높은 턱이 있어요",
  },
  tourist: {
    name: "여행용 캐리어", short: "캐리어", who: "캐리어를 끌고", icon: "suitcase", goal: "계단·급경사 줄이기",
    basis: "계단과 가파른 길을 되도록 피해요",
    facts: ["stairs", "up", "down"], reports: ["stairs", "steep", "curb", "elevator", "narrow", "etc"],
    memo: "예) 캐리어를 들고 올라야 하는 계단이 있어요",
  },
  elderly: {
    name: "고령자", short: "고령자", who: "어르신이", icon: "elderly", goal: "계단·급경사 줄이기",
    basis: "계단과 가파른 오르막·내리막을 되도록 피하고, 걷는 속도를 여유 있게 잡아요",
    facts: ["stairs", "up", "down"], reports: ["stairs", "steep", "elevator", "curb", "narrow", "etc"],
    memo: "예) 쉴 곳 없이 가파른 오르막이 길게 이어져요",
  },
  pregnant: {
    name: "임산부", short: "임산부", who: "임산부가", icon: "pregnant", goal: "계단·급경사 줄이기",
    basis: "계단과 가파른 길을 되도록 피하고, 걷는 속도를 여유 있게 잡아요",
    facts: ["stairs", "up", "down"], reports: ["stairs", "steep", "elevator", "narrow", "curb", "etc"],
    memo: "예) 난간이 없는 가파른 계단이 있어요",
  },
  wheelchair: {
    name: "장애인", short: "장애인", who: "휠체어로", icon: "wheelchair", goal: "계단·턱 없이",
    basis: "휠체어 기준으로 계단과 턱은 지나지 않고, 가파른 길은 강하게 피해요",
    facts: ["stairs", "curbs", "steep"], reports: ["curb", "stairs", "elevator", "narrow", "steep", "etc"],
    memo: "예) 휠체어가 넘지 못하는 턱이 있어요",
  },
};
const REPORT_LABEL = { stairs: "계단", curb: "턱", narrow: "좁은 보도", steep: "급경사", elevator: "엘리베이터 고장", etc: "기타" };

const state = {
  profile: "stroller",
  profiles: [],
  start: null, end: null,             // [위도, 경도]
  startName: "", endName: "",
  startLive: false,                   // 출발지가 "내 위치"면 길을 찾을 때마다 지금 위치를 다시 읽는다
  routes: [],
  selected: 0,
  places: [],
  reportAt: null,
  request: 0,                          // 늦게 온 옛 응답을 버리기 위한 번호
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const esc = (text) => String(text).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* 저장 못 해도 동작은 한다 */ } },
  json(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
};
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
// 진동을 지원하는 휴대폰에서는 길을 고르거나 시트가 걸리는 순간에 아주 짧게 떨린다 (지원하지 않으면 아무 일도 없다)
function buzz(pattern = 8) {
  if (REDUCED) return;
  try { navigator.vibrate?.(pattern); } catch { /* 막혀 있어도 동작은 한다 */ }
}
// 클래스로 거는 짧은 애니메이션을 처음부터 다시 튼다
function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
// ---------- 숫자가 0에서 올라오고, 그래프가 그려지는 효과 ----------
// 숫자: data-count가 붙은 글자 속 숫자만 0에서 원래 값까지 올린다 ("84,983개", "1.49 km", "1시간 5분").
// 어떤 경우에도 끝나면 원래 글자로 돌아오고, 도중에 다른 코드가 글자를 바꾸면 그 글자를 따른다.
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const counts = new WeakMap();
function countUp(el, { duration = 700, delay = 0 } = {}) {
  const before = counts.get(el);
  const final = before && el.textContent === before.last ? before.final : el.textContent;
  if (before) before.stop();
  const parts = final.match(NUMBER);
  if (REDUCED || !parts) return;
  const targets = parts.map((p) => ({ value: Number(p.replace(/,/g, "")), decimals: (p.split(".")[1] ?? "").length, comma: p.includes(",") }));
  if (!targets.some((t) => t.value > 0)) return;
  const run = { final, last: final, frame: 0, guard: 0 };
  const put = (text) => {
    run.last = text;
    // 글자 노드만 바꾼다 (요소를 갈아 끼우지 않아 다른 감시 코드를 깨우지 않는다)
    if (el.childNodes.length === 1 && el.firstChild.nodeType === 3) el.firstChild.nodeValue = text;
    else el.textContent = text;
  };
  const write = (k) => {
    let i = 0;
    put(final.replace(NUMBER, () => {
      const t = targets[i++];
      const v = t.value * k;
      return t.comma ? v.toLocaleString("ko-KR", { minimumFractionDigits: t.decimals, maximumFractionDigits: t.decimals }) : v.toFixed(t.decimals);
    }));
  };
  run.stop = () => {
    cancelAnimationFrame(run.frame);
    clearTimeout(run.guard);
    if (counts.get(el) !== run) return;
    counts.delete(el);
    if (el.textContent === run.last) put(final);
    el.classList.remove("is-counting");
  };
  counts.set(el, run);
  el.classList.add("is-counting");
  write(0);
  const t0 = performance.now() + delay;
  const step = (now) => {
    const t = Math.min(Math.max(now - t0, 0) / duration, 1);
    if (t >= 1 || !el.isConnected) return run.stop();
    write(1 - Math.pow(1 - t, 4));      // 빠르게 올라가다 끝에서 부드럽게 멈춘다
    run.frame = requestAnimationFrame(step);
  };
  run.frame = requestAnimationFrame(step);
  run.guard = setTimeout(run.stop, delay + duration + 400);   // 화면이 멈춰 있어도 원래 숫자로 끝난다
}
function countIn(block) {
  const delay = Number(block.dataset.countDelay ?? 0);
  const duration = Number(block.dataset.countMs ?? 700);
  block.querySelectorAll("[data-count]").forEach((el, k) => countUp(el, { duration, delay: delay + Math.min(k, 8) * 25 }));
}

// 숫자·그래프 묶음이 화면에 들어오는 순간 is-in을 붙인다 (숫자가 올라오고, style.css의 그래프 애니메이션이 돈다).
// 시트를 끌어 올리든 버튼으로 펼치든 아래로 스크롤하든, 실제로 보이기 시작할 때 한 번만 움직인다.
function reveal(block) {
  if (block.classList.contains("is-in")) return;
  block.classList.add("is-in");
  countIn(block);
}
// 스크롤로 잠깐 가려진 것은 그대로 두고, 화면을 떠나거나 시트를 접었을 때만 다음에 다시 움직이게 되돌린다
function keepRevealed(block) {
  if (block.matches(".route-card")) return true;
  if (block.closest("#home")) return app.dataset.screen === "home";
  return app.dataset.screen === "route" && sheetState === "full";
}
const revealer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const block = entry.target;
    const need = block.matches(".route-card") ? 0.6 : 0.02;     // 길 카드는 가운데로 넘어왔을 때
    if (entry.isIntersecting && entry.intersectionRatio >= need) reveal(block);
    else if (!entry.isIntersecting && !keepRevealed(block)) block.classList.remove("is-in");
  }
}, { threshold: [0.02, 0.6] });

const profileMeta = (key = state.profile) => PROFILE_META[key] ?? PROFILE_META.stroller;
// 이 유형이 조심해야 하는 장애물: { stairs: "block" | "avoid", … } (서버가 벌점에서 뽑아 준다)
const profileCare = () => state.profiles.find((p) => p.key === state.profile)?.care ?? {};
const inBusan = (p) => !!p && p[0] >= BUSAN.south && p[0] <= BUSAN.north && p[1] >= BUSAN.west && p[1] <= BUSAN.east;

// ---------- 3D 아이콘 (Figma 시안과 같은 그림) ----------
const ICON_DEFS = `<defs>
  <linearGradient id="b" x1="30" y1="10" x2="70" y2="80" gradientUnits="userSpaceOnUse"><stop stop-color="#7AB6FF"/><stop offset="1" stop-color="#1B64DA"/></linearGradient>
  <linearGradient id="w" x1="40" y1="30" x2="56" y2="76" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF"/><stop offset="1" stop-color="#CFE0FF"/></linearGradient>
  <linearGradient id="h" x1="48" y1="40" x2="48" y2="82" gradientUnits="userSpaceOnUse"><stop stop-color="#D5E6FF"/><stop offset="1" stop-color="#4C93FF"/></linearGradient></defs>`;
const shadow = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="5" fill="#1B64DA" fill-opacity="0.16"/>`;
const ICONS = {
  hill: shadow(48, 85, 38) + `<path d="M6 80C16 56 30 44 46 44C62 44 78 56 90 80Z" fill="url(#h)"/><path d="M14 72C22 58 32 51 44 50" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round"/><path d="M30 80C36 72 44 70 52 66C58 63 60 58 58 54" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/><path d="M58 10C47 10 40 18 40 27C40 39 58 52 58 52C58 52 76 39 76 27C76 18 69 10 58 10Z" fill="url(#b)"/><circle cx="58" cy="27" r="7" fill="#FFFFFF"/><path d="M47 18C49 15 52 13.5 55 13" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="32" r="5" fill="#FFC342"/>`,
  stroller: shadow(48, 87, 32) + `<path d="M22 50C22 32 34 20 50 20V50Z" fill="url(#b)"/><path d="M18 50H74C74 62 64 70 50 70H38C27 70 18 62 18 50Z" fill="url(#w)"/><path d="M30 36C33 29 38 25 44 24" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/><path d="M24 57H68" stroke="#3182F6" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/><path d="M74 50L80 30H86" stroke="#1B64DA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="78" r="8" fill="#22324D"/><circle cx="32" cy="78" r="3" fill="#B9CEFF"/><circle cx="64" cy="78" r="8" fill="#22324D"/><circle cx="64" cy="78" r="3" fill="#B9CEFF"/>`,
  suitcase: shadow(48, 89, 26) + `<path d="M38 22V14C38 11 40 10 42 10H54C56 10 58 11 58 14V22" stroke="#22324D" stroke-width="5" stroke-linecap="round"/><rect x="24" y="20" width="48" height="60" rx="12" fill="url(#b)"/><path d="M38 30V70M58 30V70" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="4" stroke-linecap="round"/><path d="M30 31C30 27 32 26 34 26" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="3" stroke-linecap="round"/><rect x="61" y="40" width="10" height="14" rx="3" fill="#FFC342"/><circle cx="34" cy="84" r="4.5" fill="#22324D"/><circle cx="62" cy="84" r="4.5" fill="#22324D"/>`,
  report: shadow(46, 85, 30) + `<path d="M24 40L62 22V70L24 54Z" fill="url(#b)"/><rect x="14" y="38" width="14" height="18" rx="5" fill="url(#w)"/><ellipse cx="62" cy="46" rx="8" ry="24" fill="url(#w)"/><path d="M30 56L34 74" stroke="#22324D" stroke-width="6" stroke-linecap="round"/><path d="M30 42L52 32" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="3" stroke-linecap="round"/><path d="M76 34C80 38 82 42 82 46C82 50 80 54 76 58" stroke="#FFC342" stroke-width="4" stroke-linecap="round"/><path d="M84 28C90 34 92 40 92 46C92 52 90 58 84 64" stroke="#FFC342" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/>`,
};
// 고령자(지팡이), 임산부, 장애인(휠체어): 위 그림들과 같은 색·그림자 규칙으로 그렸다
Object.assign(ICONS, {
  elderly: shadow(46, 87, 28) + `<g transform="translate(-8 -9) scale(1.17)"><path d="M40 60L35 82M48 60L53 82" stroke="#22324D" stroke-width="6" stroke-linecap="round"/><path d="M31 44C31 36 36 32 43 32C50 32 55 37 55 44L53 60C53 63 51 65 48 65H38C35 65 33 63 33 60Z" fill="url(#b)"/><path d="M37 39C38 37 40 36 42 36" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/><circle cx="43" cy="19" r="10" fill="url(#w)"/><path d="M34 16C36 11 40 9 44 9C48 9 52 12 53 16" stroke="#B9CEFF" stroke-width="4" stroke-linecap="round"/><path d="M52 45L66 52" stroke="#7AB6FF" stroke-width="6" stroke-linecap="round"/><path d="M66 82V50C66 45 74 45 74 50" stroke="#FFC342" stroke-width="5" stroke-linecap="round" fill="none"/></g>`,
  pregnant: shadow(46, 87, 26) + `<g transform="translate(-8 -9) scale(1.17)"><path d="M40 66V83M51 66V83" stroke="#22324D" stroke-width="6" stroke-linecap="round"/><path d="M33 43C33 36 37 32 43 32C48 32 51 35 53 39C61 42 65 49 63 56C61 62 56 66 50 67H37C34 67 33 65 33 62Z" fill="url(#b)"/><path d="M37 40C38 37 40 36 42 36" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/><circle cx="43" cy="19" r="10" fill="url(#w)"/><path d="M33 20C33 12 38 8 44 8C50 8 54 12 54 18C50 18 46 16 44 13C42 17 38 20 33 20Z" fill="#22324D"/><path d="M54 50.5C54 48.5 57 48 57.5 50.5C58 48 61 48.5 61 50.5C61 53 57.5 55.5 57.5 55.5C57.5 55.5 54 53 54 50.5Z" fill="#FFC342"/></g>`,
  wheelchair: shadow(46, 88, 32) + `<path d="M30 20L24 14" stroke="#22324D" stroke-width="5" stroke-linecap="round"/><rect x="27" y="18" width="10" height="34" rx="5" fill="url(#b)"/><rect x="27" y="44" width="38" height="11" rx="5.5" fill="url(#w)"/><path d="M62 50L72 70H82" stroke="#1B64DA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="42" cy="66" r="19" stroke="#22324D" stroke-width="6" fill="none"/><circle cx="42" cy="66" r="13" stroke="#B9CEFF" stroke-width="2" fill="none"/><circle cx="42" cy="66" r="4.5" fill="url(#b)"/><circle cx="78" cy="80" r="5.5" fill="#22324D"/><circle cx="78" cy="80" r="2" fill="#B9CEFF"/>`,
});
const LOGO = `<svg viewBox="0 0 72 72" aria-hidden="true">
  <!-- 편한길로: ㅍ의 아래 획이 완만한 길처럼 이어지고, 노란 점은 도착지 -->
  <rect width="72" height="72" rx="17" fill="#3361C9"/>
  <path d="M20.6 20.1H51.4M28.7 20.1V42M43.3 20.1V42M14.6 54.3Q38 53.5 57.4 43.8" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="57.4" cy="29.1" r="3.9" fill="#F6C657"/>
</svg>`;

// 같은 그림이 여러 번 나와도 그라데이션이 섞이지 않게 id를 아이콘마다 다르게 붙인다
let iconCount = 0;
function iconSVG(name) {
  if (name === "logo") return LOGO.replace(/id="l([gr])"/g, `id="l$1${++iconCount}"`).replace(/url\(#l([gr])\)/g, `url(#l$1${iconCount})`);
  const n = ++iconCount;
  return `<svg viewBox="0 0 96 96" aria-hidden="true">${ICON_DEFS}${ICONS[name]}</svg>`
    .replace(/id="([bwh])"/g, `id="$1${n}"`).replace(/url\(#([bwh])\)/g, `url(#$1${n})`);
}
function paintIcons(root = document) {
  root.querySelectorAll("[data-icon]:empty").forEach((el) => { el.innerHTML = iconSVG(el.dataset.icon); });
}

// 목록·버튼에 쓰는 작은 선 아이콘
const line = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const UI = {
  pin: line(`<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>`),
  clock: line(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>`),
  me: line(`<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="7.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>`),
  map: line(`<path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14"/>`),
  close: line(`<path d="m7 7 10 10M17 7 7 17"/>`),
  route: line(`<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H14a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h5.5"/>`),
  report: line(`<path d="M4 10v4h3l7 4V6L7 10zM17 9a4 4 0 0 1 0 6"/>`),
  ahead: line(`<path d="M12 20V5m0 0-6 6m6-6 6 6"/>`),
  up: line(`<path d="M4 18 10 9l4 4 6-8M15 5h5v5"/>`),
  down: line(`<path d="M4 6l6 9 4-4 6 8M15 19h5v-5"/>`),
  flag: line(`<path d="M6 21V4h11l-2 4 2 4H6"/>`),
  warn: line(`<path d="M12 4 2.5 20h19zM12 10v4.5M12 17.3v.2"/>`),
};

// ---------- 알림 ----------
const toastEl = $("#toast");
let toastTimer = null;
function toast(text, action) {
  toastEl.innerHTML = `<span>${esc(text)}</span>`;
  if (action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action.label;
    button.addEventListener("click", () => { hideToast(); action.run(); });
    toastEl.appendChild(button);
  }
  placeToast();
  toastEl.hidden = false;
  void toastEl.offsetWidth;                 // 숨김 → 보임 사이에 애니메이션이 돌게 한다
  toastEl.classList.add("is-in");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, action ? 12000 : 4000);
}
// 위쪽 검색창·안내판을 가리지 않게 그 바로 아래에 띄운다
function placeToast() {
  const screen = app.dataset.screen;
  const anchor = screen === "map" ? $("#map-top") : screen === "search" ? $(".search-head")
    : screen === "route" ? $(guide.on ? "#guide-top" : "#route-head") : null;
  toastEl.style.top = anchor ? `${anchor.offsetTop + anchor.offsetHeight + 8}px` : "";
}
function hideToast() {
  clearTimeout(toastTimer);
  toastEl.classList.remove("is-in");
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 240);
}

// ---------- 화면 이동 ----------
const app = $(".app");
const navStack = [];
const sectionOf = (screen) => document.getElementById(screen === "map" ? "mapview" : screen);
const onMap = (screen = app.dataset.screen) => screen === "map" || screen === "route";
let lingerTimer = null;

function go(screen, { reset = false, push = false } = {}) {
  const now = app.dataset.screen;
  if (now === screen) return;
  if (reset) {
    navStack.length = 0;
    mapPickFor = null;
  } else {
    // 이미 지나온 화면으로 가면 그 화면까지 되돌아간 것으로 본다 (길 비교 ↔ 검색을 오가도 뒤로 가기가 쌓이지 않게)
    const seen = push ? -1 : navStack.lastIndexOf(screen);
    if (seen >= 0) navStack.length = seen;
    else if (now !== "start") navStack.push(now);
  }
  show(screen, reset ? "tab" : "forward");
}

// hardware: 휴대폰의 뒤로 버튼·브라우저 뒤로 가기. 열려 있는 것부터 닫는다
function back(hardware = false) {
  const now = app.dataset.screen;
  if (guide.on && now === "route") return stopGuide();
  if (hardware && now === "route" && sheetState === "full") return setSheet("peek", true);
  if (hardware && now === "map" && cardOpen) return closePlaceCard();
  const next = navStack.pop() ?? "map";
  if (now === "map") mapPickFor = null;
  const refreshRoute = now === "start" && next === "route" && state.profile !== routeProfile;
  show(next, "back");
  if (refreshRoute) searchRoutes();
}

function show(screen, dir = "forward") {
  const prev = app.dataset.screen;
  if (prev !== screen) {
    document.activeElement?.blur?.();
    if (prev === "map") closePlaceCard(true);
    if (!REDUCED) {
      // 나가는 화면을 잠깐 남겨 두고 사라지게 한다. 지도 화면에서 나갈 때는 지도도 같이 남긴다
      const leaving = sectionOf(prev);
      leaving?.classList.add("is-leaving");
      setTimeout(() => leaving?.classList.remove("is-leaving"), 280);
      clearTimeout(lingerTimer);
      app.classList.toggle("map-linger", onMap(prev) && !onMap(screen));
      lingerTimer = setTimeout(() => app.classList.remove("map-linger"), 300);
    }
  }
  sectionOf(screen)?.classList.remove("is-leaving");
  app.dataset.dir = dir;
  app.dataset.screen = screen;
  $$(".tabbar button").forEach((b) => {
    if (b.dataset.go === screen) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  const scroller = { home: "#home", search: "#search-body", report: "#report-form" }[screen];
  if (scroller) $(scroller).scrollTop = 0;
  if (onMap(screen)) map.invalidateSize();
  if (screen === "map") enterMap();
  if (screen === "route") {
    measureSheet();
    if (state.routes.length && prev !== "route") {      // 제보·검색·지도에서 돌아왔을 때 길과 핀을 다시 그린다
      drawPins();
      drawRouteLines({ animate: false });
      if (prev === "map" && !guide.on) fitRoutes();
    }
  }
  if (screen === "search") renderSearch();
  if (screen === "report") openReport();
  updateFabs();
  placeToast();
  syncHistory();
}

document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-go], [data-back], [data-edit]");
  if (!target) return;
  if (target.hasAttribute("data-back")) return back();
  if (target.dataset.edit) return openSearch(target.dataset.edit);
  const screen = target.dataset.go;
  if (screen === "search") return openSearch(null, { fresh: true });
  go(screen, { reset: !!target.closest(".tabbar") });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !e.isComposing && app.dataset.screen !== "map") back(true);
});

// 휴대폰의 뒤로 버튼이 앱을 닫지 않고 한 화면씩 돌아가게 한다.
// 돌아갈 곳이 있는 동안에만 방문 기록에 "문지기" 한 칸을 넣어 두고, 뒤로 가기로 그 칸이 빠지면 back()을 부른다.
let ignorePop = false;
function hasBack() {
  return app.dataset.screen !== "map" || navStack.length > 0 || cardOpen;
}
function syncHistory() {
  const guarded = history.state?.lenisGuard === true;
  if (hasBack() && !guarded) history.pushState({ lenisGuard: true }, "");
  else if (!hasBack() && guarded && !ignorePop) { ignorePop = true; history.back(); }
}
window.addEventListener("popstate", (e) => {
  if (ignorePop) ignorePop = false;
  else if (!e.state?.lenisGuard) back(true);   // 문지기 칸에서 빠져나왔을 때만 뒤로 가기로 본다 (앞으로 가기는 아님)
  syncHistory();
});

// ---------- 이동 유형 고르기 ----------
function selectProfile(key) {
  if (!PROFILE_META[key]) key = "stroller";
  state.profile = key;
  store.set("lenis-profile", key);
  const meta = profileMeta();
  $$(".pick-card").forEach((button) => button.setAttribute("aria-checked", button.dataset.profile === key));
  for (const chip of [$("#map-profile"), $("#home-profile")]) {
    chip.querySelector("strong").textContent = meta.short;
    chip.setAttribute("aria-label", `이동 유형 바꾸기 (현재 ${meta.name})`);
  }
  markProfileTabs();
  applyProfile();
}

// 고른 유형을 홈·길 자세히·제보·지도 장애물에 반영한다
function applyProfile() {
  const meta = profileMeta();
  $("#home-guide").textContent = `${meta.name} 기준 · ${meta.basis}`;
  $("#home-goal").textContent = meta.goal;
  $("#home-return-icon").innerHTML = iconSVG(meta.icon);
  $("#profile-note").textContent = `${meta.name} 기준: ${meta.basis}.`;
  renderReportChips();
  styleObstacles();
}

$(".start-pick").addEventListener("click", (e) => {
  const card = e.target.closest(".pick-card");
  if (!card || card.dataset.profile === state.profile) return;
  buzz();
  selectProfile(card.dataset.profile);
});

// 길 비교 화면 위쪽의 이동 유형 탭. 누르면 그 유형으로 바로 다시 찾는다
function renderProfileTabs() {
  const list = state.profiles.length ? state.profiles
    : [...$$(".pick-card")].map((b) => ({ key: b.dataset.profile, label: b.querySelector("strong").textContent }));
  const tabs = $("#profile-tabs");
  tabs.style.setProperty("--n", list.length);
  // 다섯 가지가 한 줄에 들어가도록 짧은 이름을 쓴다 (여행용 캐리어 → 캐리어)
  tabs.innerHTML = `<i class="seg-thumb" aria-hidden="true"></i>` + list.map((p) =>
    `<button type="button" role="tab" data-profile="${esc(p.key)}" aria-label="${esc(PROFILE_META[p.key]?.name ?? p.label)}">${esc(PROFILE_META[p.key]?.short ?? p.label)}</button>`).join("");
  markProfileTabs();
}
function markProfileTabs() {
  $$("#profile-tabs [role=tab]").forEach((tab, i) => {
    const on = tab.dataset.profile === state.profile;
    tab.setAttribute("aria-selected", on);
    if (on) $("#profile-tabs").style.setProperty("--i", i);
  });
}
$("#profile-tabs").addEventListener("click", (e) => {
  const tab = e.target.closest("[role=tab]");
  if (!tab || tab.dataset.profile === state.profile) return;
  buzz();
  selectProfile(tab.dataset.profile);
  if (state.start && state.end) searchRoutes();
});

async function loadProfiles() {
  state.profiles = await api("/api/profiles");
  const saved = store.get("lenis-profile");
  const known = state.profiles.some((p) => p.key === saved);
  // 서버가 열어 둔 유형만 고를 수 있게 한다
  $$(".pick-card").forEach((card) => { card.hidden = !state.profiles.some((p) => p.key === card.dataset.profile); });
  renderProfileTabs();
  selectProfile(known ? saved : state.profiles[0]?.key ?? state.profile);
}

// ---------- 큰 지도 ----------
// 무드보드처럼 글자가 적고 밝은 지도: OpenFreeMap(키 없이 쓰는 OSM 벡터 지도)의 Positron을 바탕으로
// 공원은 초록, 물은 파랑, 길은 흰색으로 칠한다. 어두운 모드는 같은 지도를 어두운 색으로 칠한다.
const DARK = matchMedia("(prefers-color-scheme: dark)").matches;
const MAP_COLORS = DARK
  ? { background: "#1E2026", park: "#23352A", wood: "#22302A", water: "#1D2C42", building: "#2A2D35", road: "#3A3E48", minor: "#30333C", text: "#C9CDD4", halo: "#1E2026" }
  : { background: "#EEF1F4", park: "#CFEBB9", wood: "#DCEFCD", water: "#AFD3F7", building: "#E2E6EB", road: "#FFFFFF", minor: "#FFFFFF", text: "#6B7684", halo: "#FFFFFF" };
let mapStyle = null;
async function loadMapStyle() {
  const style = await (await fetch("https://tiles.openfreemap.org/styles/positron")).json();
  const c = MAP_COLORS;
  const paint = { background: { "background-color": c.background }, park: { "fill-color": c.park, "fill-opacity": 1 },
    landcover_wood: { "fill-color": c.wood, "fill-opacity": 1 }, water: { "fill-color": c.water },
    waterway: { "line-color": c.water }, building: { "fill-color": c.building },
    landuse_residential: { "fill-color": c.background } };
  for (const layer of style.layers) {
    Object.assign(layer.paint ??= {}, paint[layer.id] ?? {});
    if (layer.type === "line" && layer.id.startsWith("highway")) {
      if (layer.id.includes("casing")) layer.paint["line-color"] = c.background;
      else layer.paint["line-color"] = layer.id.includes("minor") || layer.id.includes("path") ? c.minor : c.road;
    }
    if (layer.type === "symbol") {
      // 한국 이름을 먼저 쓴다 (기본은 로마자)
      layer.layout["text-field"] = ["coalesce", ["get", "name:ko"], ["get", "name"]];
      Object.assign(layer.paint, { "text-color": c.text, "text-halo-color": c.halo });
    }
  }
  return style;
}
async function addBaseMap(target) {
  let vector;
  try {
    mapStyle ??= loadMapStyle();
    vector = L.maplibreGL({ style: await mapStyle, attribution: "© OpenStreetMap · OpenFreeMap" });
    vector.addTo(target);
  } catch (err) {
    // WebGL 초기화에 실패해도 Leaflet이 먼저 등록한 지도 이벤트를 정리한다.
    if (vector && target.hasLayer(vector)) {
      target.off(vector.getEvents(), vector);
      vector.onRemove = () => {
        vector.getMaplibreMap()?.remove();
        vector.getContainer()?.remove();
      };
      target.removeLayer(vector);
    }
    console.error(err);   // 벡터 지도를 못 읽으면 기본 OSM 지도로 보여 준다
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 19 }).addTo(target);
  }
}
const map = L.map("map", { zoomControl: false, attributionControl: true, zoomSnap: 0.25 }).setView(CENTER, 15);
addBaseMap(map);
// 장애물 점은 수천 개라 캔버스 한 장에 그린다 (지도를 밀 때 버벅이지 않게). 길 선보다 아래 층에 둔다
map.createPane("obstacles").style.zIndex = 350;
const obstacleRenderer = L.canvas({ pane: "obstacles", padding: 0.3 });
const routeLayer = L.layerGroup().addTo(map);
const stairLayer = L.layerGroup();
const guideLayer = L.layerGroup().addTo(map);
const labelLayer = L.layerGroup().addTo(map);
const pinLayer = L.layerGroup().addTo(map);
const entranceLayer = L.layerGroup().addTo(map);
map.on("zoomend", () => { map.getPane("obstacles").style.opacity = map.getZoom() >= 14.5 ? 1 : 0; });

// 지도를 어떤 범위에 맞춘다. Leaflet은 확대 애니메이션이 도는 동안 들어온 이동 요청을 버리므로,
// 그럴 때는 기억해 뒀다가 애니메이션이 끝나면 맞춘다 (길을 찾자마자 결과가 와도 지도가 제자리를 찾게)
let pendingFit = null;
function fitMap(bounds, options) {
  pendingFit = () => { pendingFit = null; map.fitBounds(bounds, options); };
  if (!map._animatingZoom) pendingFit();
}
map.on("moveend", () => { if (!map._animatingZoom) pendingFit?.(); });
// 화면 크기가 바뀌면(회전, 창 크기, 키보드) 지도와 시트를 다시 잰다
function onResize() {
  map.invalidateSize();
  if (app.dataset.screen === "report") reportMap?.invalidateSize();
  if (app.dataset.screen === "route") { measureSheet(); if (sheetState === "peek" && !guide.on) fitRoutes(); }
  updateFabs();
}

// 출발: 파란 테두리 동그라미 / 도착: 끝이 뾰족한 핀 / 지도에서 고른 곳: 파란 핀 / 그 밖: 작은 점
const PIN = `<svg viewBox="0 0 32 40" aria-hidden="true"><path d="M16 39C16 39 30 25.5 30 15A14 14 0 0 0 2 15C2 25.5 16 39 16 39Z" fill="currentColor" stroke="#fff" stroke-width="2.5"/><circle cx="16" cy="15" r="5.5" fill="#fff"/></svg>`;
function pinIcon(kind) {
  if (kind === "end" || kind === "pick") return L.divIcon({ className: `pin pin-${kind}`, html: PIN, iconSize: [32, 40], iconAnchor: [16, 39] });
  return L.divIcon({ className: `pin pin-${kind}`, html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] });
}

function drawPins() {
  pinLayer.clearLayers();
  if (state.start) L.marker(state.start, { icon: pinIcon("start"), interactive: false, keyboard: false }).addTo(pinLayer);
  if (state.end) L.marker(state.end, { icon: pinIcon("end"), interactive: false, keyboard: false }).addTo(pinLayer);
}

// ---------- 장소 ----------
function fmt([lat, lon]) { return `${lat.toFixed(5)}, ${lon.toFixed(5)}`; }
function parse(text) {
  const [lat, lon] = text.split(",").map(Number);
  return Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : null;
}
function meters(a, b) {
  const rad = Math.PI / 180;
  const x = (b[1] - a[1]) * rad * Math.cos(((a[0] + b[0]) / 2) * rad);
  return Math.hypot(x, (b[0] - a[0]) * rad) * 6371000;
}

// 고른 지점과 가장 가까운 장소 이름. 바로 그 자리면 이름 그대로, 조금 떨어져 있으면 "○○ 근처", 멀면 "고른 위치"
function placeLabel(p) {
  let best = null;
  for (const place of state.places) {
    const d = meters(p, [place.lat, place.lon]);
    if (d < 250 && (!best || d < best.d)) best = { d, name: place.name };
  }
  if (!best) return "고른 위치";
  return best.d < 30 ? best.name : `${best.name} 근처`;
}

// 장소 이름이나 "위도, 경도"를 좌표로 바꾼다. 못 찾으면 비슷한 장소 목록을 돌려준다
function lookupPlace(text) {
  const coords = parse(text.trim());
  if (coords) return { coords, name: placeLabel(coords), suggestions: [] };
  const { match, suggestions } = PlaceSearch.search(text, state.places);
  return { coords: match ? [match.lat, match.lon] : null, name: match?.name, suggestions };
}

// 지금 위치를 출발지로 쓸 수 있으면 돌려준다 (부산 안에 있을 때만)
function myStart() {
  return inBusan(Geo.me) ? { coords: Geo.me, name: MY_PLACE, live: true } : null;
}

// 최근에 고른 장소와 찾아본 길 (이 휴대폰에만 저장)
const recents = {
  places: store.json("lenis-recent-places", []),
  trips: store.json("lenis-recent-trips", []),
  addPlace(name, coords) {
    this.places = [{ name, lat: coords[0], lon: coords[1] }, ...this.places.filter((p) => p.name !== name)].slice(0, 6);
    store.set("lenis-recent-places", JSON.stringify(this.places));
  },
  forgetPlace(index) {
    this.places.splice(index, 1);
    store.set("lenis-recent-places", JSON.stringify(this.places));
  },
  addTrip(trip) {
    const same = (t) => t.startName === trip.startName && t.endName === trip.endName;
    this.trips = [trip, ...this.trips.filter((t) => !same(t))].slice(0, 4);
    store.set("lenis-recent-trips", JSON.stringify(this.trips));
  },
};

// ---------- 지도 화면: 지도를 누르면 장소 카드가 뜬다 ----------
const placeCard = $("#place-card");
const draft = { start: null };        // 지도에서 "출발"로 먼저 고른 곳 { coords, name }
let mapPickFor = null;                // 검색 화면의 "지도에서 선택"으로 왔으면 "start" | "end"
let cardPlace = null;                 // 카드가 가리키는 곳 { coords, name }
let cardOpen = false;
let cardTimer = null;
let hintSeen = false;

function enterMap() {
  routeLayer.clearLayers();
  guideLayer.clearLayers();
  labelLayer.clearLayers();
  entranceLayer.clearLayers();
  $("#map-pick-bar").hidden = !mapPickFor;
  $("#map-search").parentElement.hidden = !!mapPickFor;
  if (mapPickFor) $("#map-pick-title").textContent = `지도에서 ${mapPickFor === "start" ? "출발지" : "도착지"} 선택`;
  drawMapPins();
  setMapHint();
}

function setMapHint() {
  let text = "";
  if (cardOpen) text = "";
  else if (mapPickFor) text = `지도를 눌러 ${mapPickFor === "start" ? "출발지" : "도착지"}를 골라 주세요`;
  else if (draft.start) text = "도착할 곳을 지도에서 누르거나 검색해 주세요";
  else if (!hintSeen) text = "지도를 누르면 그곳까지 편한 길을 찾아요";
  $("#map-hint").textContent = text;
  $("#map-search-text").textContent = draft.start ? "도착지 검색" : "어디로 갈까요?";
}

function drawMapPins() {
  pinLayer.clearLayers();
  if (draft.start) L.marker(draft.start.coords, { icon: pinIcon("start"), interactive: false, keyboard: false }).addTo(pinLayer);
  if (cardPlace) L.marker(cardPlace.coords, { icon: pinIcon("pick"), interactive: false, keyboard: false }).addTo(pinLayer);
}

function openPlaceCard(p) {
  hintSeen = true;
  cardPlace = { coords: p, name: placeLabel(p) };
  $("#place-name").textContent = cardPlace.name;
  $("#place-sub").textContent = Geo.me ? `내 위치에서 ${formatDistance(Math.round(meters(Geo.me, p)))}` : fmt(p);
  $("#place-actions").innerHTML = mapPickFor
    ? `<button type="button" class="btn-primary" data-act="set">${mapPickFor === "start" ? "출발지로 설정" : "도착지로 설정"}</button>`
    : `<button type="button" class="btn-outline" data-act="start">출발</button>
       <button type="button" class="btn-primary" data-act="end">도착</button>
       <button type="button" class="btn-soft" data-act="report">${UI.report}<span>제보</span></button>`;
  clearTimeout(cardTimer);
  placeCard.classList.remove("is-closing", "is-dragging", "is-settling");
  placeCard.style.transform = "";
  placeCard.hidden = false;
  if (cardOpen && !REDUCED) {            // 이미 열려 있으면 한 번 톡 튀어 새 장소임을 알린다
    placeCard.classList.remove("is-pop");
    void placeCard.offsetWidth;
    placeCard.classList.add("is-pop");
  }
  cardOpen = true;
  drawMapPins();
  setMapHint();
  updateFabs();
  // 고른 곳이 위 검색창이나 아래 카드에 가리지 않게 지도를 조금 민다
  const top = $("#map-top");
  map.panInside(p, {
    paddingTopLeft: [40, top.offsetTop + top.offsetHeight + 56],
    paddingBottomRight: [40, placeCard.offsetHeight + $("#tabbar").offsetHeight + 40],
  });
  syncHistory();
}

function closePlaceCard(instant = false) {
  if (!cardOpen) return;
  cardOpen = false;
  cardPlace = null;
  clearTimeout(cardTimer);
  const hide = () => {
    placeCard.hidden = true;
    placeCard.classList.remove("is-closing", "is-pop", "is-dragging", "is-settling");
    placeCard.style.transform = "";
  };
  if (instant || REDUCED) hide();
  else { placeCard.classList.add("is-closing"); cardTimer = setTimeout(hide, 180); }
  drawMapPins();
  setMapHint();
  updateFabs();
  syncHistory();
}
$("#place-close").addEventListener("click", () => closePlaceCard());

// 장소 카드를 아래로 쓸어내리면 닫힌다. 조금만 내렸다 놓으면 제자리로 튕겨 돌아온다
let cardDrag = null;
let cardDragged = false;
placeCard.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0) || !cardOpen) return;
  cardDrag = { id: e.pointerId, y: e.clientY, at: e.clientY, time: e.timeStamp, speed: 0, moving: false };
});
window.addEventListener("pointermove", (e) => {
  if (cardDrag?.id !== e.pointerId) return;
  const dy = e.clientY - cardDrag.y;
  if (!cardDrag.moving) {
    if (Math.abs(dy) < 8) return;
    cardDrag.moving = true;
    cardDragged = true;
    placeCard.classList.remove("is-settling");
    placeCard.classList.add("is-dragging");
  }
  placeCard.style.transform = `translateY(${dy > 0 ? dy : dy / 5}px)`;   // 위로는 조금만 따라온다
  const dt = e.timeStamp - cardDrag.time;
  if (dt > 0) cardDrag.speed = (e.clientY - cardDrag.at) / dt;
  cardDrag.at = e.clientY;
  cardDrag.time = e.timeStamp;
});
function endCardDrag(e) {
  if (cardDrag?.id !== e.pointerId) return;
  const drag = cardDrag;
  cardDrag = null;
  if (!drag.moving) return;
  setTimeout(() => { cardDragged = false; }, 80);     // 손을 뗄 때 따라오는 클릭만 버린다
  placeCard.classList.remove("is-dragging");
  const dy = e.clientY - drag.y;
  if (e.type === "pointerup" && cardOpen && (dy > 70 || drag.speed > 0.5)) return closePlaceCard();
  placeCard.classList.add("is-settling");
  placeCard.style.transform = "";
}
window.addEventListener("pointerup", endCardDrag);
window.addEventListener("pointercancel", endCardDrag);
placeCard.addEventListener("click", (e) => {
  if (!cardDragged) return;
  cardDragged = false;
  e.stopPropagation();
  e.preventDefault();
}, true);

function tapMap(e) {
  if (app.dataset.screen !== "map") return;
  if (e.type === "contextmenu") buzz(10);           // 길게 누른 것이 먹혔음을 알린다
  openPlaceCard([e.latlng.lat, e.latlng.lng]);
}
map.on("click", tapMap);
map.on("contextmenu", tapMap);          // 길게 눌러도 같은 카드

$("#place-actions").addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]")?.dataset.act;
  const place = cardPlace;
  if (!act || !place) return;
  if (act === "set") {                  // 검색 화면에서 온 경우: 그 칸에 넣고 돌아간다
    const input = mapPickFor === "start" ? startInput : endInput;
    setPlaceInput(input, place.name, place.coords);
    back();
    return afterChoose(input);
  }
  if (act === "report") {
    reportTarget = place.coords;
    return go("report");
  }
  if (act === "start") {
    draft.start = place;
    closePlaceCard();
    return toast("출발지를 정했어요. 도착할 곳을 골라 주세요");
  }
  // 도착: 출발지를 따로 고르지 않았으면 내 위치에서 출발한다
  const start = draft.start ?? myStart();
  if (!start) {
    setPlaceInput(startInput, "", null);
    setPlaceInput(endInput, place.name, place.coords);
    go("search");
    setStatus("출발지를 입력해 주세요.", true);
    return focusInput(startInput);
  }
  if (meters(start.coords, place.coords) < 15) return toast("출발지와 도착지가 너무 가까워요");
  setTrip(start.coords, start.name, place.coords, place.name, !!start.live);
  searchRoutes();
});

// ---------- 검색 화면 ----------
const startInput = $("#start-input");
const endInput = $("#end-input");
const selectedPlaces = new WeakMap();   // 목록에서 고른 장소 { name, coords, live }
let activeInput = endInput;
let resultItems = [];

function syncField(input) {
  const row = input.closest(".od-row");
  row.querySelector(".clear-btn").hidden = !input.value;
  row.classList.toggle("is-me", selectedPlaces.get(input)?.live === true && input.value === MY_PLACE);
}

function setPlaceInput(input, name, coords, live = false) {
  input.value = name;
  if (coords) selectedPlaces.set(input, { name, coords, live });
  else selectedPlaces.delete(input);
  syncField(input);
}

function readPlaceInput(input) {
  const selected = selectedPlaces.get(input);
  if (selected?.name === input.value) {
    return selected.live && inBusan(Geo.me) ? { ...selected, coords: Geo.me } : selected;
  }
  return lookupPlace(input.value);
}

function setStatus(text, quiet = false) {
  const status = $("#search-status");
  status.textContent = text;
  status.classList.toggle("is-quiet", quiet);
}
const clearStatus = () => setStatus("");

function focusInput(input, select = true) {
  activeInput = input;
  input.focus({ preventScroll: true });
  if (select && input.value) input.select();
  renderSearch();
}

// field: "start" | "end" 를 주면 그 칸을, 없으면 비어 있는 칸을 연다.
// fresh: 지도·홈에서 새로 찾을 때. 도착지를 비우고 출발지는 내 위치로 채운다
function openSearch(field = null, { fresh = false } = {}) {
  if (fresh) {
    setPlaceInput(endInput, "", null);
    const start = draft.start ?? myStart();
    if (start) setPlaceInput(startInput, start.name, start.coords, !!start.live);
  }
  clearStatus();
  go("search");
  const input = field === "start" ? startInput : field === "end" ? endInput
    : startInput.value.trim() ? endInput : startInput;
  focusInput(input);
}

function markMatch(name, text) {
  const at = name.toLowerCase().indexOf(text.toLowerCase());
  if (at < 0) return esc(name);
  return `${esc(name.slice(0, at))}<mark>${esc(name.slice(at, at + text.length))}</mark>${esc(name.slice(at + text.length))}`;
}

function completionHTML(text) {
  if (!state.places.length) return `<p class="result-empty"><span>장소 목록을 불러오고 있어요</span></p>`;
  let places = PlaceSearch.complete(text, state.places, 8);
  let heading = "";
  if (!places.length) {                 // 이름이 딱 맞는 곳이 없으면 오타를 감안해 비슷한 곳을 찾는다
    const found = PlaceSearch.search(text, state.places, 6);
    places = found.match ? [found.match] : found.suggestions;
    if (places.length) heading = `<h2 class="result-heading">혹시 이곳인가요?</h2>`;
  }
  if (!places.length) {
    return `<div class="result-empty"><strong>“${esc(text)}” 검색 결과가 없어요</strong>
      <span>다른 이름으로 찾거나 지도에서 직접 골라 주세요</span>
      <button type="button" class="btn-soft" data-kind="map">${UI.map}<span>지도에서 선택</span></button></div>`;
  }
  resultItems = places;
  const me = Geo.me;
  return `${heading}<ul class="result-list">${places.map((p, i) => `
    <li><button type="button" class="result-row" data-kind="place" data-i="${i}" style="--i:${i}">
      <span class="result-icon">${UI.pin}</span>
      <span class="result-text"><strong>${markMatch(p.name, text)}</strong>${me ? `<span>내 위치에서 ${formatDistance(Math.round(meters(me, [p.lat, p.lon])))}</span>` : ""}</span>
    </button></li>`).join("")}</ul>`;
}

function defaultPanelHTML() {
  const group = (title, rows) => rows ? `<section class="result-group"><h2 class="result-heading">${title}</h2><ul class="result-list">${rows}</ul></section>` : "";
  const places = recents.places.map((p, i) => `
    <li class="result-li"><button type="button" class="result-row" data-kind="recent" data-i="${i}">
      <span class="result-icon">${UI.clock}</span><span class="result-text"><strong>${esc(p.name)}</strong></span>
    </button><button type="button" class="result-del" data-kind="forget" data-i="${i}" aria-label="${esc(p.name)} 기록 지우기">${UI.close}</button></li>`).join("");
  const trips = recents.trips.map((t, i) => `
    <li><button type="button" class="result-row" data-kind="trip" data-i="${i}">
      <span class="result-icon">${UI.route}</span>
      <span class="result-text"><strong>${esc(t.endName)}</strong><span>${esc(t.startName)}에서 출발</span></span>
    </button></li>`).join("");
  return `<div class="quick-row">
      <button type="button" class="quick-btn" data-kind="me">${UI.me}<span>내 위치</span></button>
      <button type="button" class="quick-btn" data-kind="map">${UI.map}<span>지도에서 선택</span></button>
    </div>
    ${group("최근 검색", places)}${group("최근 찾은 길", trips)}
    <section class="result-group"><h2 class="result-heading">예시 경로</h2><ul class="trip-list">${tripHTML}</ul></section>`;
}

let searchPanel = "";
function renderSearch() {
  if (app.dataset.screen !== "search") { searchPanel = ""; return; }
  const text = activeInput.value.trim();
  const chosen = selectedPlaces.get(activeInput)?.name === activeInput.value;
  const typing = !!text && !chosen && !parse(text);
  resultItems = [];
  $("#search-results").innerHTML = typing ? completionHTML(text) : defaultPanelHTML();
  // 글자를 칠 때마다가 아니라, 기본 목록 ↔ 검색 결과로 바뀌는 순간에만 살짝 나타나게 한다
  const panel = typing ? "typing" : "default";
  if (searchPanel && searchPanel !== panel && !REDUCED) replay($("#search-results"), "is-switch");
  searchPanel = panel;
  $$("#route-form .od-row").forEach((row) => row.classList.toggle("is-active", row.contains(activeInput)));
}

// 한 칸을 고른 뒤: 다른 칸이 비어 있으면 그 칸으로, 둘 다 찼으면 바로 길을 찾는다
function afterChoose(input) {
  const other = input === startInput ? endInput : startInput;
  clearStatus();
  if (!other.value.trim()) return focusInput(other);
  submitSearch();
}

function choosePlace(input, name, coords, { live = false, remember = true } = {}) {
  setPlaceInput(input, name, coords, live);
  if (remember) recents.addPlace(name, coords);
  afterChoose(input);
}

async function chooseMyPlace() {
  const input = activeInput;
  let me = Geo.me;
  if (!me) {
    setStatus("내 위치를 찾고 있어요…", true);
    me = await Geo.once();
  }
  if (!me) return setStatus("내 위치를 찾지 못했어요. 위치 권한을 확인하거나 장소 이름으로 찾아 주세요.");
  if (!inBusan(me)) return setStatus("지금은 부산 밖에 계셔서 내 위치로는 길을 찾을 수 없어요.");
  choosePlace(input, MY_PLACE, me, { live: true, remember: false });
}

function needPlace(input, found) {
  const label = input === startInput ? "출발지" : "도착지";
  const text = input.value.trim();
  if (!text) setStatus(`${label}를 입력해 주세요.`, true);
  else if (found.suggestions?.length) setStatus(`“${text}”와 비슷한 곳이 여러 곳이에요. 아래에서 골라 주세요.`, true);
  else setStatus(`“${text}”을(를) 찾지 못했어요. 다른 이름으로 찾거나 지도에서 골라 주세요.`);
  focusInput(input, false);
}

function submitSearch() {
  const start = readPlaceInput(startInput);
  if (!start.coords) return needPlace(startInput, start);
  const end = readPlaceInput(endInput);
  if (!end.coords) return needPlace(endInput, end);
  if (meters(start.coords, end.coords) < 15) return setStatus("출발지와 도착지가 같아요. 다른 곳을 골라 주세요.");
  clearStatus();
  setTrip(start.coords, start.name, end.coords, end.name, !!start.live);
  searchRoutes();
}

for (const input of [startInput, endInput]) {
  input.addEventListener("focus", () => { activeInput = input; renderSearch(); });
  input.addEventListener("input", () => {
    selectedPlaces.delete(input);
    syncField(input);
    clearStatus();
    renderSearch();
  });
  input.addEventListener("compositionend", renderSearch);
}
$("#route-form").addEventListener("submit", (e) => { e.preventDefault(); submitSearch(); });
$("#route-form").addEventListener("keydown", (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === "Enter" && e.target === startInput && !endInput.value.trim()) {
    e.preventDefault();
    focusInput(endInput);
  }
});
$("#route-form").addEventListener("click", (e) => {
  const clear = e.target.closest("[data-clear]");
  if (!clear) return;
  const input = clear.dataset.clear === "start" ? startInput : endInput;
  setPlaceInput(input, "", null);
  clearStatus();
  focusInput(input);
});
$("#swap-btn").addEventListener("click", () => {
  const from = selectedPlaces.get(startInput);
  const to = selectedPlaces.get(endInput);
  const [a, b] = [startInput.value, endInput.value];
  setPlaceInput(startInput, b, to?.name === b ? to.coords : null, to?.name === b && to.live);
  setPlaceInput(endInput, a, from?.name === a ? from.coords : null, false);
  spin($("#swap-btn"));
  clearStatus();
  renderSearch();
});
function spin(button) {
  button.classList.remove("is-spun");
  void button.offsetWidth;
  button.classList.add("is-spun");
}

// 목록을 누를 때 입력 칸의 초점(키보드)이 풀리지 않게 한다
$("#search-results").addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
$("#search-results").addEventListener("click", (e) => {
  const button = e.target.closest("[data-kind]");
  if (!button) return;
  const i = Number(button.dataset.i);
  const kind = button.dataset.kind;
  if (kind === "place") choosePlace(activeInput, resultItems[i].name, [resultItems[i].lat, resultItems[i].lon]);
  else if (kind === "recent") choosePlace(activeInput, recents.places[i].name, [recents.places[i].lat, recents.places[i].lon]);
  else if (kind === "forget") {
    // 지우는 줄이 옆으로 빠진 뒤 목록을 다시 그린다
    const row = button.closest("li");
    if (row.classList.contains("is-removing")) return;
    row.classList.add("is-removing");
    setTimeout(() => { recents.forgetPlace(i); renderSearch(); }, REDUCED ? 0 : 170);
  }
  else if (kind === "trip") runTrip(recents.trips[i]);
  else if (kind === "me") chooseMyPlace();
  else if (kind === "map") {
    mapPickFor = activeInput === startInput ? "start" : "end";
    go("map", { push: true });
  }
});

function runTrip(trip) {
  // 내 위치에서 출발했던 길은 지금 위치에서 다시 찾는다
  const start = trip.startLive && myStart() ? Geo.me : trip.start;
  setTrip(start, trip.startName, trip.end, trip.endName, !!trip.startLive);
  searchRoutes();
}

async function loadPlaces() {
  state.places = await api("places.json");
  renderSearch();
}

// ---------- API ----------
async function api(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(`${res.status} ${text}`);
    try { err.detail = res.status === 400 ? JSON.parse(text).detail : null; } catch { /* 서버 안내문이 없으면 기본 문구 */ }
    throw err;
  }
  return res.json();
}
const postJSON = (path, body) =>
  api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

async function loadStats() {
  const s = await api("/api/stats");
  $("#stat-stairs").textContent = `${s.stairs.toLocaleString("ko-KR")}곳`;
  $("#stat-roads").textContent = `${s.sloped_roads.toLocaleString("ko-KR")}개`;
  if ($(".numbers").classList.contains("is-in")) countIn($(".numbers"));    // 홈을 보고 있는 중에 숫자가 도착했을 때
}

// ---------- 예시 경로 ----------
const tripHTML = TRIPS.map((t, i) => `
  <li><button type="button" class="trip-btn" data-index="${i}">
    <span class="trip-tile"><i data-icon="${t.icon}"></i></span>
    <span class="trip-text"><strong>${esc(t.to)}</strong><span>${esc(t.from)} 출발${t.hint ? ` · ${esc(t.hint)}` : ""}</span></span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
  </button></li>`).join("");
$("#trip-list").innerHTML = tripHTML;

document.addEventListener("click", (e) => {
  const btn = e.target.closest(".trip-btn");
  if (!btn) return;
  const t = TRIPS[Number(btn.dataset.index)];
  setTrip(t.start, t.from, t.end, t.to);
  searchRoutes();
});

function setTrip(start, startName, end, endName, startLive = false) {
  Object.assign(state, { start, startName, end, endName, startLive });
  setPlaceInput(startInput, startName, start, startLive);
  setPlaceInput(endInput, endName, end);
  draft.start = null;
  store.set("lenis-trip", JSON.stringify({ start, startName, end, endName }));
}

// 출발지와 도착지를 바꾼다
function swapPlaces() {
  setTrip(state.end, state.endName, state.start, state.startName);
}
$("#route-swap").addEventListener("click", () => {
  if (!state.start || !state.end) return;
  spin($("#route-swap"));
  swapPlaces();
  searchRoutes();
});

// 홈의 "돌아오는 길": 마지막으로 본 길을 거꾸로 찾는다
$("#return-card").addEventListener("click", () => {
  const last = store.json("lenis-trip", null);
  if (!state.start && last?.start) Object.assign(state, last);
  if (!state.start) setTrip(DEFAULT_TRIP.start, DEFAULT_TRIP.from, DEFAULT_TRIP.end, DEFAULT_TRIP.to);
  swapPlaces();
  searchRoutes();
});

// ---------- 장애물 표시 ----------
// 확인된 장애물은 고른 이동 유형에 따라 다르게 보인다:
//   지나갈 수 없는 것(유아차의 계단 등)은 빨갛고 크게, 되도록 피하는 것은 주황, 도움이 되는 시설(경사로·엘리베이터)은 초록
const obstacleMarks = [];
function obstacleCare(o) {
  if (o.source === "ai") return "guess";                    // AI 추정은 틀릴 수 있어 강조하지 않는다
  if (o.class === "ramp" || o.class === "elevator") return "help";
  return profileCare()[o.class] ?? "plain";
}
function obstacleStyle(o) {
  const look = {
    guess: { radius: 3.5, color: css("--accent"), weight: 1.5, dashArray: "3 3", fillOpacity: 0.4 },
    block: { radius: 5, color: css("--steep-up"), weight: 2.5, dashArray: null, fillOpacity: 1 },
    avoid: { radius: 4.2, color: css("--steep-down"), weight: 2, dashArray: null, fillOpacity: 1 },
    help: { radius: 4.2, color: css("--good"), weight: 2, dashArray: null, fillOpacity: 1 },
    plain: { radius: 3.5, color: css("--muted"), weight: 1.5, dashArray: null, fillOpacity: 0.9 },
  }[obstacleCare(o)];
  return { ...look, fillColor: css("--surface") };
}
function obstaclePopup(o) {
  const meta = profileMeta();
  const note = {
    guess: `확신도 ${Math.round(o.conf * 100)}%, 현장 확인 필요`,
    block: `${meta.who} 지나가기 어려워 이곳을 지나지 않게 안내해요`,
    avoid: `${meta.name}에게 부담이 되는 곳이라 되도록 피해서 안내해요`,
    help: "이용할 수 있는 시설이에요",
    plain: "확인된 정보",
  }[obstacleCare(o)];
  return `<strong>${esc(CLASS_LABEL[o.class] ?? o.class)}</strong><br>${esc(SOURCE_LABEL[o.source] ?? o.source)}<br>${esc(note)}`;
}
function styleObstacles() {
  for (const { marker, o } of obstacleMarks) {
    const style = obstacleStyle(o);
    marker.setStyle(style);
    marker.setRadius(style.radius);
  }
}
async function loadObstacles() {
  const obstacles = await api("/api/obstacles");
  for (const o of obstacles) {
    const marker = L.circleMarker([o.lat, o.lon], {
      renderer: obstacleRenderer,
      pane: "obstacles",
      bubblingMouseEvents: false,       // 점을 눌렀을 때 장소 카드까지 같이 뜨지 않게
      ...obstacleStyle(o),
    }).bindPopup(() => obstaclePopup(o)).addTo(map);
    obstacleMarks.push({ marker, o });
  }
}

// ---------- 숫자·글자 표기 ----------
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const clock = new Intl.DateTimeFormat("ko-KR", { hour: "numeric", minute: "2-digit" });

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return "정보 없음";
  return meters < 1000 ? `${number.format(meters)} m` : `${number.format(meters / 1000)} km`;
}

function formatTime(minutes) {
  if (!Number.isFinite(minutes)) return "시간 정보 없음";
  if (minutes < 1) return "1분 미만";
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  if (!hours) return `${remainder}분`;
  return remainder ? `${hours}시간 ${remainder}분` : `${hours}시간`;
}

const arrival = (minutes) => `${clock.format(new Date(Date.now() + minutes * 60000))} 도착`;
const gradeText = (value) => !Number.isFinite(value) ? "정보 없음" : value >= GRADE_LIMIT ? `${GRADE_LIMIT}% 이상` : `${value}%`;
const amount = (meters) => meters === null ? "정보 없음" : meters ? formatDistance(meters) : "없음";
// 추천하는 길: 서버가 이동 유형에 맞춘 "맞춤 경로"를 따로 줬으면 그 길,
// 안 줬으면 가장 짧은 길이 곧 가장 편한 길이라는 뜻이므로 맨 앞(최단)이다
function recommendedIndex(routes) {
  const custom = routes.findIndex((r) => r.name.endsWith("맞춤 경로"));
  return custom >= 0 ? custom : 0;
}
const recommended = (routes) => routes[recommendedIndex(routes)];
const unavoidable = (route) => route.warnings.some((w) => w.includes("우회 불가") || w.includes("지나가기 어려운"));

// 카드 순서: 추천 → 나머지 (서버가 준 순서대로: 최단, 오르막 최소)
function routeOrder() {
  const pick = recommendedIndex(state.routes);
  return [pick, ...state.routes.map((_, i) => i).filter((i) => i !== pick)];
}

function badgeOf(i) {
  const route = state.routes[i];
  if (i === recommendedIndex(state.routes)) return unavoidable(route) ? { text: "주의", cls: "badge-warn" } : { text: "추천", cls: "badge-brand" };
  if (route.name === "최단 경로") return { text: "최단", cls: "badge-plain" };
  if (route.name === "오르막 최소 경로") return { text: "오르막 최소", cls: "badge-plain" };
  return { text: "다른 길", cls: "badge-plain" };
}

function shortName(route) {
  if (route === recommended(state.routes)) {
    if (unavoidable(route)) return "피할 수 없는 구간이 있는 길";
    return route.name === "최단 경로" ? "가장 짧고 편한 길" : `${profileMeta().short} 맞춤 길`;
  }
  if (route.name === "최단 경로") return "거리가 짧은 길";
  if (route.name === "오르막 최소 경로") return "오르막이 적은 길";
  return "다른 길";
}

function steepText(route) {
  const { steep_up_m: up, steep_down_m: down } = route;
  if (up === null || down === null) return "경사 정보 없음";
  if (!up && !down) return "지도에 표시된 가파른 구간 없음";
  return down > up ? `가파른 내리막 ${formatDistance(down)}` : `가파른 오르막 ${formatDistance(up)}`;
}

// 길 카드와 비교표에 보여 주는 항목. 이동 유형마다 중요한 세 가지를 고른다 (PROFILE_META의 facts)
const FACTS = {
  stairs: { label: "계단", text: (r) => (r.stairs ? `${r.stairs}곳` : "없음"), value: (r) => r.stairs },
  curbs: { label: "턱", text: (r) => (r.curbs ? `${r.curbs}곳` : "없음"), value: (r) => r.curbs },
  steep: { label: "가파른 구간", text: (r) => amount(r.steep_m), value: (r) => r.steep_m },
  up: { label: "가파른 오르막", text: (r) => amount(r.steep_up_m), value: (r) => r.steep_up_m },
  down: { label: "가파른 내리막", text: (r) => amount(r.steep_down_m), value: (r) => r.steep_down_m },
};
const caresCurbs = () => profileMeta().facts.includes("curbs");

// 카드 맨 아래 한 줄: 다른 길과 견줘 무엇이 다른지
function diffText(i) {
  const route = state.routes[i];
  if (route.stairs) {
    const estimated = route.stair_points?.filter((point) => point.estimated).length ?? 0;
    const note = estimated ? ` (AI 추정 ${estimated}곳 포함)` : "";
    return `계단 ${route.stairs}곳${note}이 있어 ${profileMeta().who} 지나가기 어려울 수 있어요`;
  }
  if (state.routes.length < 2) {
    return unavoidable(route) ? "계단이나 급경사를 피해 갈 다른 길이 없어요" : "돌아가지 않아도 되는 길이에요";
  }
  const shortest = state.routes[0];
  const known = (a, b, key) => a[key] !== null && b[key] !== null;
  if (i === 0 && recommendedIndex(state.routes) === 0) return "가장 짧으면서 편한 길이에요";
  if (i === 0) {
    const pick = recommended(state.routes);
    // 이 유형으로는 지나가기 어려운 길이면 그 점부터 알린다
    if (unavoidable(shortest) && !unavoidable(pick)) return `가장 짧지만 ${profileMeta().who} 지나가기 어려운 구간이 있어요`;
    const cons = [];
    if (caresCurbs() && shortest.curbs > pick.curbs) cons.push(`턱이 ${shortest.curbs - pick.curbs}곳 더 있어요`);
    else if (known(shortest, pick, "steep_up_m") && shortest.steep_up_m > pick.steep_up_m) cons.push(`가파른 오르막이 ${formatDistance(shortest.steep_up_m - pick.steep_up_m)} 더 길어요`);
    else if (known(shortest, pick, "steep_down_m") && shortest.steep_down_m > pick.steep_down_m) cons.push(`가파른 내리막이 ${formatDistance(shortest.steep_down_m - pick.steep_down_m)} 더 길어요`);
    return cons.length ? `가장 짧지만 ${cons[0]}` : "가장 짧은 길이에요";
  }
  const more = Math.round(route.minutes - shortest.minutes);
  const lead = more >= 1 ? `최단보다 ${more}분 더 걸리지만 ` : "";
  if (shortest.stairs > route.stairs) return `${lead}계단 ${shortest.stairs - route.stairs}곳을 피해요`;
  if (caresCurbs() && shortest.curbs > route.curbs) return `${lead}턱 ${shortest.curbs - route.curbs}곳을 피해요`;
  if (known(shortest, route, "steep_up_m") && shortest.steep_up_m > route.steep_up_m) return `${lead}가파른 오르막이 ${formatDistance(shortest.steep_up_m - route.steep_up_m)} 짧아요`;
  if (known(shortest, route, "steep_down_m") && shortest.steep_down_m > route.steep_down_m) return `${lead}가파른 내리막이 ${formatDistance(shortest.steep_down_m - route.steep_down_m)} 짧아요`;
  if (known(shortest, route, "uphill_m") && shortest.uphill_m > route.uphill_m) return `${lead}오르막이 ${formatDistance(shortest.uphill_m - route.uphill_m)} 짧아요`;
  return more >= 1 ? `최단보다 ${more}분 더 걸려요` : "최단과 시간이 비슷해요";
}

// ---------- 길 찾기 ----------
const sheet = $("#sheet");
const cardsEl = $("#route-cards");
let routeProfile = null;
let returnRoute = null;
let loadingTimer = null;
let firstDraw = false;

function setRoutePhase(phase, message = "") {
  $("#route-loading").hidden = phase !== "loading";
  $("#route-error").hidden = phase !== "error";
  $("#route-result").hidden = phase !== "result";
  sheet.dataset.phase = phase;
  clearTimeout(loadingTimer);
  if (phase === "loading") {
    $("#route-loading-text").textContent = "편한 길을 찾고 있어요";
    loadingTimer = setTimeout(() => {
      $("#route-loading-text").textContent = "처음에는 부산 지도를 준비하느라 몇 분 걸릴 수 있어요";
    }, 6000);
  }
  if (phase === "error") $("#route-status").textContent = message;
  if (phase !== "result") setSheet("peek");
  measureSheet();
}

async function searchRoutes({ resumeGuide = false } = {}) {
  const id = ++state.request;
  routeProfile = state.profile;
  returnRoute = null;
  if (guide.on) stopGuide(true);
  state.routes = [];
  if (app.dataset.screen !== "route") go("route");
  $("#route-start").textContent = state.startName;
  $("#route-end").textContent = state.endName;
  $("#route-start").closest(".od-row").classList.toggle("is-me", state.startLive);
  markProfileTabs();
  routeLayer.clearLayers();
  labelLayer.clearLayers();
  entranceLayer.clearLayers();
  $("#round-trip").hidden = true;
  $("#entrances").hidden = true;
  setRoutePhase("loading");
  drawPins();
  window.Live?.unfollow();
  fitMap(L.latLngBounds([state.start, state.end]), { ...fitPadding(), maxZoom: 17 });
  try {
    const data = await postJSON("/api/route", { start: state.start, end: state.end, profile: routeProfile });
    if (id !== state.request) return;
    state.routes = data.routes;
    state.selected = recommendedIndex(data.routes);
    renderRoutes();
    recents.addTrip({ start: state.start, startName: state.startName, end: state.end, endName: state.endName, startLive: state.startLive });
    loadEntrances(state.end, id).catch(console.error);
    loadRoundTrip(id).catch(console.error);
    if (resumeGuide) startGuide();
  } catch (err) {
    console.error(err);
    if (id !== state.request) return;
    setRoutePhase("error", typeof err.detail === "string" ? err.detail
      : "길을 찾지 못했어요. 인터넷 연결을 확인하거나 출발지와 도착지를 다시 골라 주세요.");
  }
}
$("#route-retry").addEventListener("click", () => searchRoutes());

function renderRoutes() {
  const order = routeOrder();
  cardsEl.classList.toggle("is-single", order.length === 1);
  $$(".route-card").forEach((card) => revealer.unobserve(card));
  cardsEl.innerHTML = order.map(cardHTML).join("");
  cardsEl.scrollLeft = 0;
  // 맨 앞 카드는 바로, 나머지는 옆으로 넘겨 가운데에 왔을 때 숫자가 올라오고 높낮이가 그려진다
  $$(".route-card").forEach((card) => revealer.observe(card));
  reveal(cardsEl.firstElementChild);
  $("#route-dots").innerHTML = order.length > 1 ? order.map((i) => `<i data-index="${i}"></i>`).join("") : "";
  setRoutePhase("result");
  firstDraw = true;                     // 처음에는 길이 천천히 그려지고, 그 뒤 바꿔 고를 때는 빠르게
  renderSelected();
  firstDraw = false;
  measureSheet();
  fitRoutes();
}

// 고른 길의 높낮이를 한 줄로 줄인 그림. 길끼리 견줄 수 있게 모든 카드가 같은 눈금을 쓴다
function chartScale(lists, w, h, top, bottom) {
  const all = lists.flat();
  const maxD = Math.max(1, ...all.map((p) => p[0]));
  const low = Math.min(...all.map((p) => p[1]));
  const high = Math.max(low + 5, ...all.map((p) => p[1]));
  return {
    maxD,
    x: (d) => ((d / maxD) * w).toFixed(1),
    y: (z) => (top + (1 - (z - low) / (high - low)) * (h - top - bottom)).toFixed(1),
  };
}
const steepMarks = (pts, s, width) => pts.slice(1).map((p, k) => p[2]
  ? `<line x1="${s.x(pts[k][0])}" y1="${s.y(pts[k][1])}" x2="${s.x(p[0])}" y2="${s.y(p[1])}" stroke="var(${p[1] > pts[k][1] ? "--steep-up" : "--steep-down"})" stroke-width="${width}" stroke-linecap="round"/>`
  : "").join("");

function sparkline(route) {
  const pts = route.elevation;
  if (!pts.length) return `<span class="spark spark-none">경사 정보 없음</span>`;
  const [w, h] = [240, 34];
  const s = chartScale(state.routes.map((r) => r.elevation), w, h, 4, 3);
  const path = pts.map((p) => `${s.x(p[0])},${s.y(p[1])}`).join(" ");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <polygon points="0,${h} ${path} ${s.x(pts.at(-1)[0])},${h}" fill="var(--brand)" opacity="0.12"/>
    <polyline points="${path}" fill="none" stroke="var(--brand)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    ${steepMarks(pts, s, 3)}
  </svg>`;
}

function cardHTML(i, k) {
  const route = state.routes[i];
  const badge = badgeOf(i);
  const fact = (key) => {
    const value = FACTS[key].value(route);
    const tone = value === null || value === undefined ? "" : value > 0 ? "is-bad" : "is-good";
    return `<span class="fact ${tone}"><span>${FACTS[key].label}</span><strong data-count>${FACTS[key].text(route)}</strong></span>`;
  };
  return `<button type="button" class="route-card" role="option" data-index="${i}" aria-selected="${i === state.selected}" style="--i:${k}">
    <span class="route-card-top"><span class="badge ${badge.cls}">${badge.text}</span><span class="route-name">${shortName(route)}</span></span>
    <span class="route-time"><strong data-count>${formatTime(route.minutes)}</strong><span><span data-count>${formatDistance(route.length_m)}</span> · ${arrival(route.minutes)}</span></span>
    <span class="route-facts">
      ${profileMeta(routeProfile).facts.map(fact).join("")}
    </span>
    ${sparkline(route)}
    <span class="route-diff${route.stairs ? " has-stairs" : ""}">${route.stairs ? STAIRS_ICON : ""}<span>${diffText(i)}</span></span>
  </button>`;
}

function renderSelected({ animate = true } = {}) {
  const route = state.routes[state.selected];
  $$(".route-card").forEach((card) => card.setAttribute("aria-selected", Number(card.dataset.index) === state.selected));
  $$("#route-dots i").forEach((dot) => dot.classList.toggle("is-on", Number(dot.dataset.index) === state.selected));
  renderCompare();
  $("#elevation").hidden = !route.elevation.length;
  $("#slope-note").hidden = !route.elevation.length;
  $("#elevation-chart").innerHTML = elevationChart(route);
  const notes = [...route.warnings];
  if (route.max_grade === null && !notes.some((w) => w.includes("경사"))) notes.push("이 길의 경사 정보가 없어요.");
  if (route.sources.length) notes.push(`장애물 정보: ${route.sources.map((source) => SOURCE_LABEL[source] ?? source).join(", ")}`);
  $("#warnings").innerHTML = notes.map((warning) => `<li>${esc(warning)}</li>`).join("");
  $("#warnings").hidden = !notes.length;
  renderRoundTrip();
  drawRouteLines({ animate });
}

function selectRoute(i) {
  if (i === state.selected || !state.routes[i]) return;
  state.selected = i;
  buzz();
  renderSelected();
  scrollToCard(i);
}

// 카드를 옆으로 넘기면 가운데에 온 길이 선택된다
let cardLock = 0;
let cardsTimer = null;
function scrollToCard(i) {
  const card = cardsEl.querySelector(`[data-index="${i}"]`);
  if (!card) return;
  cardLock = Date.now() + 600;          // 우리가 넘기는 동안에는 가운데 카드 판정을 쉰다
  cardsEl.scrollTo({ left: card.offsetLeft - (cardsEl.clientWidth - card.offsetWidth) / 2, behavior: REDUCED ? "auto" : "smooth" });
}
cardsEl.addEventListener("scroll", () => {
  clearTimeout(cardsTimer);
  cardsTimer = setTimeout(() => {
    if (Date.now() < cardLock) return;
    const middle = cardsEl.scrollLeft + cardsEl.clientWidth / 2;
    let best = null;
    for (const card of cardsEl.children) {
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
      if (!best || d < best.d) best = { d, i: Number(card.dataset.index) };
    }
    if (best && best.i !== state.selected) { state.selected = best.i; buzz(); renderSelected(); }
  }, 110);
}, { passive: true });
cardsEl.addEventListener("click", (e) => {
  const card = e.target.closest(".route-card");
  if (!card) return;
  const i = Number(card.dataset.index);
  if (i === state.selected) setSheet(sheetState === "full" ? "peek" : "full", true);   // 고른 카드를 한 번 더 누르면 자세히
  else selectRoute(i);
});

// 한눈에 비교: 길마다 한 줄씩이 아니라 항목마다 한 줄씩 놓아 옆으로 견주게 한다
function renderCompare() {
  const many = state.routes.length > 1;
  const route = state.routes[state.selected];
  $("#compare").hidden = !many;
  $("#stat-row").hidden = many;
  if (!many) {
    $("#stat-row").innerHTML = [
      ["가파른 오르막", amount(route.steep_up_m), route.steep_up_m ? "is-up" : ""],
      ["가파른 내리막", amount(route.steep_down_m), route.steep_down_m ? "is-down" : ""],
      ["지도에 표시된 계단", `${route.stairs}곳`, route.stairs ? "is-up" : ""],
      ["가장 가파른 경사", gradeText(route.max_grade), ""],
    ].map(([label, value, cls]) => `<div class="stat"><span>${label}</span><strong class="${cls}" data-count>${value}</strong></div>`).join("");
    return;
  }
  const order = routeOrder();
  const on = (i) => (i === state.selected ? "is-on" : "");
  const metrics = [
    ["예상 시간", (r) => r.minutes, (r) => formatTime(r.minutes)],
    ["거리", (r) => r.length_m, (r) => formatDistance(r.length_m)],
    ["계단", (r) => r.stairs, (r) => (r.stairs ? `${r.stairs}곳` : "없음")],
    // 턱·좁은 보도는 그 유형에 중요하거나 실제로 있는 길이 있을 때만 줄을 넣는다
    ...(caresCurbs() || state.routes.some((r) => r.curbs) ? [["턱", (r) => r.curbs ?? 0, (r) => (r.curbs ? `${r.curbs}곳` : "없음")]] : []),
    ...(state.routes.some((r) => r.narrows) ? [["좁은 보도", (r) => r.narrows ?? 0, (r) => (r.narrows ? `${r.narrows}곳` : "없음")]] : []),
    ["가파른 오르막", (r) => r.steep_up_m, (r) => amount(r.steep_up_m)],
    ["가파른 내리막", (r) => r.steep_down_m, (r) => amount(r.steep_down_m)],
    ["가장 가파른 경사", (r) => r.max_grade, (r) => gradeText(r.max_grade)],
  ];
  const head = order.map((i) => `<th scope="col" class="${on(i)}"><button type="button" data-index="${i}">${badgeOf(i).text}</button></th>`).join("");
  const rows = metrics.map(([label, value, text]) => {
    const values = order.map((i) => value(state.routes[i]));
    const known = values.filter((v) => v !== null && Number.isFinite(v));
    const best = known.length > 1 && Math.min(...known) !== Math.max(...known) ? Math.min(...known) : null;
    return `<tr><th scope="row">${label}</th>${order.map((i, k) =>
      `<td class="${on(i)}${values[k] === best ? " is-best" : ""}" data-count>${text(state.routes[i])}</td>`).join("")}</tr>`;
  }).join("");
  $("#compare").innerHTML = `<h2 class="route-heading">한눈에 비교</h2>
    <table class="compare"><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table>
    <p class="compare-key"><i></i>길 가운데 가장 좋은 값</p>`;
}
$("#compare").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-index]");
  if (button) selectRoute(Number(button.dataset.index));
});

// 지도 위 길 선. 고른 길은 파란색으로 그려지고, 나머지는 회색으로 뒤에 둔다
function drawRouteLines({ animate = true } = {}) {
  routeLayer.clearLayers();
  labelLayer.clearLayers();
  if (!state.routes.length) return;
  const order = state.routes.map((_, i) => i).filter((i) => i !== state.selected).concat(state.selected);
  // 경사 표시와 경로가 서로 다른 방식으로 굽은 점을 생략하지 않게 한다.
  const round = { lineCap: "round", lineJoin: "round", smoothFactor: 0 };
  const drawn = [];
  for (const i of order) {
    const r = state.routes[i];
    const on = i === state.selected;
    // 흰 테두리를 깔아 지도 위에서 선이 또렷하게 보이게 한다
    const casing = L.polyline(r.coords, { ...round, color: "#FFFFFF", weight: on ? 12 : 9, opacity: on ? 1 : 0.9, interactive: false }).addTo(routeLayer);
    const stroke = L.polyline(r.coords, { ...round, color: on ? css("--brand") : css("--route-short"), weight: on ? 7 : 5 })
      .on("click", () => selectRoute(i)).addTo(routeLayer);
    if (on) drawn.push(casing, stroke);
  }
  const chosen = state.routes[state.selected];
  const steep = chosen.steep_lines.map((s) =>
    L.polyline(s.line, { ...round, color: css(s.up ? "--steep-up" : "--steep-down"), weight: 7, interactive: false, className: "steep-line" }).addTo(routeLayer));
  stairLayer.addTo(routeLayer);
  drawRouteStairs();
  // 고른 장소와 길 사이(건물 안·광장 등)는 점선으로 잇는다
  const dash = { color: css("--muted"), weight: 3, dashArray: "2 7", lineCap: "round", interactive: false };
  if (chosen.coords.length) {
    L.polyline([state.start, chosen.coords[0]], dash).addTo(routeLayer);
    L.polyline([chosen.coords.at(-1), state.end], dash).addTo(routeLayer);
  }
  if (animate && !REDUCED) {
    // 고른 길이 출발지에서 도착지로 그려진다. pathLength=1로 맞춰 두면 지도를 확대해도 길이가 어긋나지 않는다
    for (const layer of drawn) {
      const path = layer.getElement();
      if (!path) continue;
      path.setAttribute("pathLength", "1");
      path.classList.add("route-draw");
      path.classList.toggle("is-quick", !firstDraw);
      path.addEventListener("animationend", () => { path.classList.remove("route-draw", "is-quick"); path.removeAttribute("pathLength"); }, { once: true });
    }
    steep.forEach((layer) => layer.getElement()?.classList.add("steep-in", ...(firstDraw ? [] : ["is-quick"])));
  }
  drawRouteLabels(animate);
}

function drawRouteStairs() {
  if (!routeLayer.hasLayer(stairLayer)) return;
  stairLayer.clearLayers();
  const groups = [];
  // 확대 수준에서 아이콘이 겹치는 계단은 한 아이콘으로 묶는다.
  for (const point of state.routes[state.selected]?.stair_points ?? []) {
    const pixel = map.project(point.at, map.getZoom());
    const group = groups.find((g) => Math.abs(g.pixel.x - pixel.x) < 44 && Math.abs(g.pixel.y - pixel.y) < 28);
    if (group) group.points.push(point);
    else groups.push({ pixel, points: [point] });
  }
  for (const { points } of groups) {
    const count = points.length;
    const estimated = points.filter((point) => point.estimated).length;
    const grouped = count > 1;
    const title = grouped ? `가까운 계단 구간 ${count}곳` : estimated ? "계단 추정 구간" : "계단 구간";
    const width = grouped ? 44 : 28;
    const icon = L.divIcon({
      className: `route-stair${estimated === count ? " is-estimated" : ""}`,
      html: STAIRS_ICON + (grouped ? `<span aria-hidden="true">${count}</span>` : ""),
      iconSize: [width, 28],
      iconAnchor: [width / 2, 24],
      popupAnchor: [0, -26],
    });
    L.marker(points[0].at, { icon, title, zIndexOffset: 1500 })
      .on("add", (e) => e.target.getElement()?.setAttribute("aria-label", title))
      .bindPopup(() => {
        const panel = document.createElement("div");
        const note = estimated ? `AI가 추정한 구간 ${estimated}곳이 포함돼요. 실제 위치가 다를 수 있어요.`
          : "아이콘은 계단이 기록된 길 구간의 대표 위치예요.";
        panel.innerHTML = `<strong>${title}</strong><br>${note}`;
        if (grouped && map.getZoom() < map.getMaxZoom()) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "text-btn";
          button.textContent = "지도 확대";
          button.onclick = () => {
            map.closePopup();
            map.setView(points[0].at, Math.min(map.getZoom() + 2, map.getMaxZoom()));
          };
          panel.append(document.createElement("br"), button);
        }
        return panel;
      })
      .addTo(stairLayer);
  }
}

// 길마다 붙는 이름표 (추천 · 12분). 누르면 그 길이 선택된다
function drawRouteLabels(animate = true) {
  labelLayer.clearLayers();
  if (state.routes.length < 2 || guide.on || app.dataset.screen !== "route") return;
  const order = [state.selected, ...state.routes.map((_, i) => i).filter((i) => i !== state.selected)];
  const placed = [];
  for (const i of order) {
    const on = i === state.selected;
    const at = labelPoint(i);
    // 이름표끼리 가까우면 뒤에 놓는 쪽을 선 아래로 내려 겹치지 않게 한다
    const px = map.latLngToContainerPoint(at);
    const crowded = placed.some((q) => Math.abs(q.x - px.x) < 120 && Math.abs(q.y - px.y) < 40);
    placed.push(px);
    // 처음에는 길이 그려진 뒤에 톡 나타나고, 바꿔 고를 때는 고른 이름표만 바로 반응한다
    const motion = !animate || REDUCED ? " is-still" : firstDraw ? "" : " is-quick";
    const cls = `route-label${on ? " is-on" : ""}${crowded ? " is-below" : ""}${motion}`;
    const route = state.routes[i];
    const stairs = route.stairs ? `<span class="route-label-stairs">${STAIRS_ICON}계단 ${route.stairs}곳</span>` : "";
    const html = `<span class="${cls}">${badgeOf(i).text} · ${formatTime(route.minutes)}${stairs}</span>`;
    L.marker(at, { icon: L.divIcon({ className: "route-label-wrap", html, iconSize: [0, 0] }), zIndexOffset: on ? 1000 : 0, keyboard: false })
      .on("click", () => selectRoute(i)).addTo(labelLayer);
  }
}
map.on("zoomend", () => {
  drawRouteStairs();
  drawRouteLabels(false);
});

// 길 이름표를 놓을 자리: 그 길에서 다른 길과 가장 멀리 떨어진 곳 (이름표끼리 겹치지 않게)
const sample = (list, n) => { const step = Math.max(1, Math.floor(list.length / n)); return list.filter((_, k) => k % step === 0); };
function labelPoint(i) {
  const coords = state.routes[i].coords;
  const middle = coords.slice(Math.floor(coords.length * 0.15), Math.ceil(coords.length * 0.85));
  const sampled = sample(middle.length ? middle : coords, 30);
  const stairPixels = stairLayer.getLayers().map((marker) => map.latLngToContainerPoint(marker.getLatLng()));
  const clear = sampled.filter((point) => {
    const px = map.latLngToContainerPoint(point);
    return !stairPixels.some((stair) => Math.abs(stair.x - px.x) < 72 && stair.y > px.y - 52 && stair.y < px.y + 20);
  });
  const candidates = clear.length ? clear : sampled;
  const others = state.routes.filter((_, k) => k !== i).flatMap((r) => sample(r.coords, 40));
  let best = candidates[Math.floor(candidates.length / 2)];
  let far = -1;
  for (const c of candidates) {
    let d = Infinity;
    for (const o of others) d = Math.min(d, meters(c, o));
    if (d > far) { far = d; best = c; }
  }
  return best;
}

// 고른 길의 높낮이. 가파른 오르막은 빨강, 내리막은 주황, 다른 길은 회색 점선
function elevationChart(r) {
  const pts = r.elevation;
  if (!pts.length) return "";
  const others = state.routes.filter((o) => o !== r && o.elevation.length).map((o) => o.elevation);
  const [w, h, top, bottom] = [320, 110, 8, 20];
  const s = chartScale([pts, ...others], w, h, top, bottom);
  const points = (list) => list.map((p) => `${s.x(p[0])},${s.y(p[1])}`).join(" ");
  const peak = Math.round(Math.max(...pts.map((p) => p[1])));
  return `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="가장 높은 곳은 출발점보다 ${peak}미터 높아요">
      <line x1="0" y1="${h - bottom}" x2="${w}" y2="${h - bottom}" stroke="var(--line)"/>
      ${others.map((list) => `<polyline class="chart-other" points="${points(list)}" fill="none" stroke="var(--route-short)" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round"/>`).join("")}
      <polygon class="chart-area" points="${s.x(pts[0][0])},${h - bottom} ${points(pts)} ${s.x(pts.at(-1)[0])},${h - bottom}" fill="var(--brand)" opacity="0.12"/>
      <polyline class="chart-line" pathLength="1" points="${points(pts)}" fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round"/>
      <g class="chart-steep">${steepMarks(pts, s, 4)}</g>
      <text class="chart-axis" x="0" y="${h - 4}">출발</text>
      <text class="chart-axis" x="${w}" y="${h - 4}" text-anchor="end">${formatDistance(s.maxD)}</text>
    </svg>${others.length ? `<p class="chart-key"><i></i>다른 길</p>` : ""}`;
}

// 선택한 경로의 예상 소요 시간과 돌아오는 길을 함께 보여 준다.
async function loadRoundTrip(id) {
  const data = await postJSON("/api/route", { start: state.end, end: state.start, profile: routeProfile });
  if (id !== state.request || !data.routes.length) return;
  returnRoute = recommended(data.routes);
  renderRoundTrip();
}

function renderRoundTrip() {
  const panel = $("#round-trip");
  panel.hidden = !returnRoute;
  if (!returnRoute) return;
  const leg = (label, route) =>
    `<div class="leg"><span>${label}</span><strong data-count>${formatTime(route.minutes)}</strong><span data-count>${formatDistance(route.length_m)}</span><em>${steepText(route)}</em></div>`;
  panel.innerHTML = `<h2 class="route-heading">갈 때와 돌아올 때</h2>
    <div class="legs">${leg("갈 때", state.routes[state.selected])}${leg("돌아올 때", returnRoute)}</div>
    <button type="button" class="text-btn" id="round-go">돌아오는 길 보기</button>`;
}
$("#round-trip").addEventListener("click", (e) => {
  if (!e.target.closest("#round-go")) return;
  swapPlaces();
  searchRoutes();
});

// 위 상자와 아래 시트에 가리지 않게 경로를 보여 준다
function fitPadding() {
  const head = $("#route-head");
  const top = head.offsetTop + head.offsetHeight + 20;
  const bottom = Math.min(peekHeight + 20, Math.max(0, app.clientHeight - top - 80));
  return { paddingTopLeft: [40, top], paddingBottomRight: [72, bottom] };   // 오른쪽은 둥근 버튼 자리를 비운다
}
function fitRoutes() {
  if (!state.routes.length) return;
  window.Live?.unfollow();
  fitMap(L.latLngBounds(state.routes.flatMap((r) => r.coords).concat([state.start, state.end])), { ...fitPadding(), maxZoom: 18 });
}

// ---------- 출입구 ----------
async function loadEntrances([lat, lon], id) {
  const items = await api(`/api/entrances?lat=${lat}&lon=${lon}`);
  if (id !== state.request) return;
  entranceLayer.clearLayers();
  $("#entrances").hidden = !items.length;
  $("#entrances").innerHTML = `<strong>도착지 출입구</strong><ul>${items.map((e) =>
    `<li>${esc(e.name)}<span>${formatDistance(e.distance_m)} · ${esc(e.checked_at)} 확인</span></li>`).join("")}</ul>`;
  items.forEach((e) => L.marker([e.lat, e.lon], { icon: pinIcon("entrance") }).bindTooltip(e.name).addTo(entranceLayer));
}

// ---------- 아래 시트: 요약(peek) ↔ 자세히(full). 손으로 끌면 따라온다 ----------
const sheetScroll = $("#sheet-scroll");
let sheetState = "peek";
let peekHeight = 0;

// 위 상자 바로 아래까지가 시트가 다 펼쳐진 높이. 요약 상태에서는 카드와 버튼까지만 보이게 아래로 내려 둔다
function measureSheet() {
  if (app.dataset.screen !== "route") return;
  const head = $("#route-head");
  sheet.style.top = `${head.offsetTop + head.offsetHeight + 10}px`;
  const main = $("#sheet-main");
  peekHeight = Math.min(main.offsetTop + main.offsetHeight, sheet.offsetHeight);
  sheet.style.setProperty("--peek-y", `${sheet.offsetHeight - peekHeight}px`);
  updateFabs();
}

// feel: 사람이 직접 펼치거나 접었을 때 (그때만 손끝에 걸리는 느낌을 준다)
function setSheet(next, feel = false) {
  if (next === "full" && sheet.dataset.phase !== "result") next = "peek";
  if (feel && next !== sheetState) buzz();
  sheetState = next;
  sheet.dataset.state = next;
  const full = next === "full";
  $("#sheet-grab").setAttribute("aria-expanded", full);
  $("#sheet-grab").setAttribute("aria-label", full ? "요약만 보기" : "길 자세히 보기");
  $("#detail-btn").setAttribute("aria-expanded", full);
  $("#detail-btn").textContent = full ? "접기" : "자세히";
  $("#route-detail").inert = !full;
  if (!full) sheetScroll.scrollTop = 0;
  app.dataset.sheet = next;
}
$("#detail-btn").addEventListener("click", () => setSheet(sheetState === "full" ? "peek" : "full", true));

let sheetDrag = null;
let dragged = false;
sheet.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0) || sheet.dataset.phase !== "result") return;
  // 펼친 상태에서는 손잡이만 끈다 (안쪽은 위아래로 스크롤해야 하니까)
  if (sheetState === "full" && !e.target.closest("#sheet-grab")) return;
  dragged = false;
  sheetDrag = { id: e.pointerId, y: e.clientY, base: sheetState === "full" ? 0 : sheet.offsetHeight - peekHeight, at: e.clientY, time: e.timeStamp, speed: 0, moving: false };
});
window.addEventListener("pointermove", (e) => {
  if (sheetDrag?.id !== e.pointerId) return;
  const dy = e.clientY - sheetDrag.y;
  if (!sheetDrag.moving) {
    if (Math.abs(dy) < 8) return;
    sheetDrag.moving = true;
    dragged = true;
    sheet.classList.add("is-dragging");
  }
  const max = sheet.offsetHeight - peekHeight;
  const raw = sheetDrag.base + dy;
  // 끝을 넘겨 끌면 조금만 따라오게 한다 (고무줄)
  const y = raw < 0 ? raw / 4 : raw > max ? max + (raw - max) / 4 : raw;
  sheet.style.transform = `translateY(${y}px)`;
  const dt = e.timeStamp - sheetDrag.time;
  if (dt > 0) sheetDrag.speed = (e.clientY - sheetDrag.at) / dt;
  sheetDrag.at = e.clientY;
  sheetDrag.time = e.timeStamp;
});
function endSheetDrag(e) {
  if (sheetDrag?.id !== e.pointerId) return;
  const drag = sheetDrag;
  sheetDrag = null;
  if (!drag.moving) return;
  // 손가락으로 끌면 뒤따르는 클릭이 없어서, 표시를 지우지 않으면 다음에 누른 것이 먹히지 않는다
  setTimeout(() => { dragged = false; }, 80);
  sheet.classList.remove("is-dragging");
  sheet.style.transform = "";
  const max = sheet.offsetHeight - peekHeight;
  const y = drag.base + (e.clientY - drag.y);
  // 빠르게 튕기면 그 방향으로, 천천히 놓으면 가까운 쪽으로
  const next = Math.abs(drag.speed) > 0.35 ? (drag.speed < 0 ? "full" : "peek") : y < max / 2 ? "full" : "peek";
  setSheet(e.type === "pointercancel" ? sheetState : next, true);
}
window.addEventListener("pointerup", endSheetDrag);
window.addEventListener("pointercancel", endSheetDrag);
// 끌고 난 뒤 손을 뗄 때 생기는 클릭은 버린다 (카드가 눌리지 않게)
sheet.addEventListener("click", (e) => {
  if (!dragged) return;
  dragged = false;
  e.stopPropagation();
  e.preventDefault();
}, true);
$("#sheet-grab").addEventListener("click", () => setSheet(sheetState === "full" ? "peek" : "full", true));

// 펼친 시트: 내용이 맨 위에 있을 때 아래로 당기면 접힌다 (손잡이를 찾지 않아도 되게).
// 스크롤과 겹치지 않도록, 맨 위에서 아래쪽으로 시작한 손짓만 가져온다
let pull = null;
sheetScroll.addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  pull = sheetState === "full" && e.touches.length === 1 && sheetScroll.scrollTop <= 0
    ? { x: t.clientX, y: t.clientY, at: t.clientY, time: e.timeStamp, speed: 0, on: false } : null;
}, { passive: true });
sheetScroll.addEventListener("touchmove", (e) => {
  if (!pull) return;
  const t = e.touches[0];
  const dx = t.clientX - pull.x, dy = t.clientY - pull.y;
  if (!pull.on) {
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
    if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || sheetScroll.scrollTop > 0 || !e.cancelable) { pull = null; return; }
    pull.on = true;
    sheet.classList.add("is-dragging");
  }
  if (e.cancelable) e.preventDefault();
  const max = sheet.offsetHeight - peekHeight;
  sheet.style.transform = `translateY(${Math.max(0, dy > max ? max + (dy - max) / 4 : dy)}px)`;
  const dt = e.timeStamp - pull.time;
  if (dt > 0) pull.speed = (t.clientY - pull.at) / dt;
  pull.at = t.clientY;
  pull.time = e.timeStamp;
}, { passive: false });
function endPull(e) {
  const drag = pull;
  pull = null;
  if (!drag?.on) return;
  sheet.classList.remove("is-dragging");
  sheet.style.transform = "";
  const fold = e.type === "touchend" && (drag.at - drag.y > 90 || drag.speed > 0.45);
  setSheet(fold ? "peek" : "full", true);
}
sheetScroll.addEventListener("touchend", endPull);
sheetScroll.addEventListener("touchcancel", endPull);

// ---------- 안내: 내 위치를 따라가며 남은 거리와 앞의 가파른 구간을 알려 준다 ----------
const guide = { on: false, cum: [], total: 0, zones: [], offAt: 0, endTimer: null, title: "", tone: "" };

// 길 위에서 p와 가장 가까운 점. dist: 길까지 거리, along: 출발점부터 그 점까지 거리
function projectOnRoute(p, coords, cum) {
  const k = Math.cos((p[0] * Math.PI) / 180);
  let best = { dist: Infinity, along: 0, index: 1, point: coords[0] };
  for (let i = 1; i < coords.length; i++) {
    const [ay, ax, by, bx] = [coords[i - 1][0], coords[i - 1][1] * k, coords[i][0], coords[i][1] * k];
    const dx = bx - ax, dy = by - ay;
    const t = dx || dy ? Math.max(0, Math.min(1, ((p[1] * k - ax) * dx + (p[0] - ay) * dy) / (dx * dx + dy * dy))) : 0;
    const q = [ay + t * dy, (ax + t * dx) / k];
    const d = meters(p, q);
    if (d < best.dist) best = { dist: d, along: cum ? cum[i - 1] + t * (cum[i] - cum[i - 1]) : 0, index: i, point: q };
  }
  return best;
}
const routeDistance = (p, coords) => (coords.length > 1 ? projectOnRoute(p, coords, null).dist : Infinity);

// 서버가 준 높낮이 [거리, 높이, 가파름]에서 가파른 구간을 [시작 m, 끝 m, 오르막 여부]로 묶는다
function steepZones(route, total) {
  const pts = route.elevation;
  if (pts.length < 2) return [];
  const scale = total / (pts.at(-1)[0] || total);
  const zones = [];
  for (let k = 1; k < pts.length; k++) {
    if (!pts[k][2]) continue;
    const up = pts[k][1] > pts[k - 1][1];
    const last = zones.at(-1);
    if (last && last.up === up && Math.abs(last.to - pts[k - 1][0] * scale) < 1) last.to = pts[k][0] * scale;
    else zones.push({ from: pts[k - 1][0] * scale, to: pts[k][0] * scale, up });
  }
  return zones;
}

const near10 = (m) => (m < 100 ? Math.max(10, Math.round(m / 10) * 10) : Math.round(m / 50) * 50);

async function startGuide() {
  const route = state.routes[state.selected];
  if (!route || route.coords.length < 2 || guide.on) return;
  if (!Geo.me) {
    // 내 위치를 아직 모르면 찾을 때까지 잠깐 기다렸다가 시작한다
    toast("내 위치를 찾고 있어요");
    const me = await Geo.once();
    if (!me) {
      // 권한이 막힌 경우는 위치 쪽에서 이미 이유를 알려 줬다
      if (Geo.active) toast("내 위치를 아직 못 찾았어요. 잠시 뒤 다시 눌러 주세요");
      return;
    }
    hideToast();
    if (route !== state.routes[state.selected] || app.dataset.screen !== "route") return;   // 기다리는 사이에 화면이 바뀌었다
  }
  guide.cum = [0];
  for (let i = 1; i < route.coords.length; i++) guide.cum.push(guide.cum[i - 1] + meters(route.coords[i - 1], route.coords[i]));
  guide.total = guide.cum.at(-1) || 1;
  guide.zones = steepZones(route, guide.total);
  guide.offAt = Date.now() - 50000;       // 안내를 막 시작했을 때는 벗어났다고 바로 묻지 않는다
  guide.on = true;
  guide.title = guide.tone = "";
  buzz(12);
  setSheet("peek");
  app.dataset.guide = "on";
  $("#guide-top").hidden = false;
  $("#guide-bar").hidden = false;
  $("#guide-progress").style.transform = "scaleX(0)";     // 진행 막대가 0에서 지금 위치까지 자라난다
  void $("#guide-progress").offsetWidth;
  drawRouteLines({ animate: false });     // 다른 길 이름표를 치운다
  updateGuide();
  updateFabs();
  window.Live?.follow(18);
}

function stopGuide(silent = false) {
  if (!guide.on) return;
  guide.on = false;
  clearTimeout(guide.endTimer);
  guide.endTimer = null;
  delete app.dataset.guide;
  $("#guide-top").hidden = true;
  $("#guide-bar").hidden = true;
  guideLayer.clearLayers();
  hideToast();
  updateFabs();
  if (silent) return;
  drawRouteLines({ animate: false });
  fitRoutes();
}
$("#guide-start").addEventListener("click", startGuide);
$("#guide-stop").addEventListener("click", () => stopGuide());

function updateGuide() {
  const route = state.routes[state.selected];
  const me = Geo.me;
  if (!guide.on || !route || !me) return;
  const at = projectOnRoute(me, route.coords, guide.cum);
  const rest = Math.max(guide.total - at.along, 0);
  const minutes = route.minutes * (rest / guide.total);
  const arrived = meters(me, state.end) < 30 || (rest < 25 && at.dist <= OFF_ROUTE_M);
  const approaching = !arrived && at.along < 1 && at.dist > 15;      // 길이 시작되는 곳으로 가는 중 (점선 구간)
  const off = !arrived && !approaching && at.dist > OFF_ROUTE_M;

  // 지나온 부분은 회색으로 덮는다
  guideLayer.clearLayers();
  if (!off && at.along > 5) {
    L.polyline([...route.coords.slice(0, at.index), at.point], { color: css("--route-short"), weight: 7, lineCap: "round", lineJoin: "round", interactive: false }).addTo(guideLayer);
  }

  let icon = UI.ahead, title = "이 길을 따라가세요", sub = "남은 길에 가파른 구간이 없어요", tone = "";
  const zone = guide.zones.find((z) => z.to > at.along + 5);
  if (zone) {
    const kind = zone.up ? "가파른 오르막" : "가파른 내리막";
    const ahead = zone.from - at.along;
    if (ahead <= 5) {                     // 지금 가파른 구간 안
      [icon, tone, title] = [zone.up ? UI.up : UI.down, zone.up ? "is-up" : "is-down", `${kind} 구간이에요`];
      sub = `앞으로 ${formatDistance(near10(zone.to - at.along))} 더 이어져요`;
    } else if (ahead <= 150) {            // 곧 나온다
      [icon, tone, title] = [zone.up ? UI.up : UI.down, zone.up ? "is-up" : "is-down", `${formatDistance(near10(ahead))} 앞 ${kind}`];
      sub = `${formatDistance(near10(zone.to - zone.from))} 동안 이어져요`;
    } else {
      sub = `${formatDistance(near10(ahead))} 앞에 ${kind}이 있어요`;
    }
  }
  if (arrived) {
    [icon, tone, title, sub] = [UI.flag, "is-done", "도착지에 다 왔어요", state.endName];
    guide.endTimer ??= setTimeout(() => { stopGuide(); toast("도착했어요. 안내를 마쳤어요"); }, 6000);
  } else if (approaching) {
    [icon, tone, title] = [UI.ahead, "", "출발 지점으로 이동하세요"];
    sub = `안내하는 길이 시작되는 곳까지 ${formatDistance(near10(at.dist))}`;
  } else if (off) {
    [icon, tone, title] = [UI.warn, "is-warn", "길에서 벗어났어요"];
    sub = `안내하는 길까지 ${formatDistance(near10(at.dist))}`;
    if (Date.now() - guide.offAt > 60000) {
      guide.offAt = Date.now();
      toast("지금 있는 곳에서 길을 다시 찾을까요?", { label: "다시 찾기", run: rerouteFromHere });
    }
  }
  $("#guide-icon").innerHTML = icon;
  $("#guide-top").className = `guide-top ${tone}`;
  $("#guide-title").textContent = title;
  $("#guide-sub").textContent = sub;
  // 안내 내용이 바뀐 순간에만 글자와 아이콘이 톡 바뀐다. 가파른 구간·이탈·도착처럼 상황이 달라지면 진동도 준다
  if (title !== guide.title) {
    if (guide.title && !REDUCED) { replay($(".guide-text"), "is-swap"); replay($("#guide-icon"), "is-swap"); }
    if (guide.title && tone && tone !== guide.tone) buzz(tone === "is-done" ? [12, 80, 12] : tone === "is-warn" ? [20, 60, 20] : 14);
    guide.title = title;
    guide.tone = tone;
  }
  $("#guide-time").textContent = arrived ? "도착" : `${formatTime(minutes)} 남음`;
  $("#guide-rest").textContent = `${formatDistance(near10(rest))} · ${arrival(minutes)}`;
  $("#guide-progress").style.transform = `scaleX(${Math.min(1, at.along / guide.total).toFixed(3)})`;
}

function rerouteFromHere() {
  if (!inBusan(Geo.me)) return;
  setTrip(Geo.me, MY_PLACE, state.end, state.endName, true);
  searchRoutes({ resumeGuide: true });
}

// ---------- 지도 위 둥근 버튼 위치 ----------
function updateFabs() {
  const screen = app.dataset.screen;
  let bottom = 16;
  if (screen === "map") bottom += $("#tabbar").offsetHeight + (cardOpen ? placeCard.offsetHeight + 12 : 0);
  else if (screen === "route") bottom += guide.on ? $("#guide-bar").offsetHeight : peekHeight;
  app.style.setProperty("--fab-bottom", `${bottom}px`);
}
$("#fab-report").addEventListener("click", () => go("report"));

// ---------- 제보 ----------
// 제보는 대개 방금 지나온 길에서 겪은 일이라, 지도를 내 위치에 맞춰 열고 지나온 길도 같이 보여 준다.
// 가운데에 박힌 핀 아래로 지도를 움직여 위치를 맞춘다.
let reportMap = null;
let reportLayer = null;               // 내 위치·지나온 길·보던 길
let reportTarget = null;              // 장소 카드의 "제보"로 왔을 때 그 자리
let reportReady = false;              // 위치가 정해졌는지 (내 위치, 지도에서 고른 곳, 직접 움직인 지도)
let reportWaitFix = false;            // 내 위치를 아직 모르면 찾는 대로 그쪽으로 옮긴다
let reportDoneTimer = null;
let reportDragged = false;            // 사람이 지도를 끌어 옮겼는지 (핀이 내려앉을 때 진동을 줄지)

function openReport() {
  const target = reportTarget;
  reportTarget = null;
  $("#report-status").textContent = "";
  $("#report-done").hidden = true;
  if (!reportMap) {
    reportMap = L.map("report-map", { zoomControl: false, attributionControl: false, zoomSnap: 0.25 }).setView(CENTER, 17);
    addBaseMap(reportMap);
    reportLayer = L.layerGroup().addTo(reportMap);
    reportMap.on("dragstart", () => { reportReady = true; reportWaitFix = false; reportDragged = true; });
    reportMap.on("movestart", () => $("#center-pin").classList.add("is-moving"));
    reportMap.on("moveend", () => {
      $("#center-pin").classList.remove("is-moving");
      if (reportDragged) buzz(6);       // 핀이 내려앉는 순간
      reportDragged = false;
      readReportPlace();
    });
  }
  const me = Geo.me;
  const center = target ?? me ?? [map.getCenter().lat, map.getCenter().lng];
  reportReady = !!(target || me);
  reportWaitFix = !reportReady;
  if (reportWaitFix) Geo.start(true);
  // 화면이 보인 뒤에 크기를 다시 재야 지도가 제대로 그려진다
  requestAnimationFrame(() => {
    reportMap.invalidateSize();
    reportMap.setView(center, reportReady ? 18 : 16.5, { animate: false });
    drawReportContext();
    readReportPlace();
  });
}

// 가운데 핀이 가리키는 곳을 읽어 위쪽 칩에 적는다
function readReportPlace() {
  if (!reportMap) return;
  const c = reportMap.getCenter();
  const p = [c.lat, c.lng];
  state.reportAt = p;
  const chip = $("#report-place");
  const before = chip.textContent;
  if (!reportReady) {
    chip.textContent = Geo.active ? "내 위치를 찾고 있어요" : "지도를 움직여 위치를 맞춰 주세요";
  } else {
    const label = placeLabel(p);
    const here = Geo.me && meters(Geo.me, p) < 15;
    chip.textContent = here ? (label === "고른 위치" ? "지금 내 위치" : `내 위치 · ${label}`) : label === "고른 위치" ? fmt(p) : label;
  }
  if (chip.textContent !== before && !REDUCED) replay(chip, "is-tick");   // 가리키는 곳이 바뀌었음을 알린다
}

function drawReportContext() {
  reportLayer.clearLayers();
  // 길을 보다가 제보하러 왔으면 그 길도 옅게 깔아 준다
  const route = navStack.at(-1) === "route" ? state.routes[state.selected] : null;
  if (route) L.polyline(route.coords, { color: css("--brand"), weight: 5, opacity: 0.35, lineCap: "round", lineJoin: "round", interactive: false }).addTo(reportLayer);
  $("#trail-key").hidden = Geo.trail.length < 2;
  if (Geo.trail.length > 1) {
    L.polyline(Geo.trail.map((t) => t.p), { color: css("--brand-deep"), weight: 4, dashArray: "1 8", lineCap: "round", interactive: false }).addTo(reportLayer);
  }
  if (Geo.me) {
    L.circle(Geo.me, { radius: Geo.accuracy ?? 30, className: "live-ring", interactive: false }).addTo(reportLayer);
    L.marker(Geo.me, { icon: L.divIcon({ className: "live-dot", html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false, keyboard: false }).addTo(reportLayer);
  }
}

$("#report-locate").addEventListener("click", async () => {
  let me = Geo.me;
  if (!me) {
    toast("내 위치를 찾고 있어요");
    me = await Geo.once();
  }
  if (!me) return toast("내 위치를 찾지 못했어요. 지도를 움직여 위치를 맞춰 주세요");
  reportReady = true;
  reportWaitFix = false;
  replay($("#report-locate"), "is-ping");
  reportMap.flyTo(me, 18, { duration: 0.6 });
});

// 장애물 종류는 고른 이동 유형에 중요한 것부터 놓고, 앞의 둘을 눈에 띄게 한다
function renderReportChips() {
  const meta = profileMeta();
  const picked = new FormData($("#report-form")).get("obstacle");
  $("#report-obstacles").innerHTML = `<legend class="sr-only">장애물 종류</legend>` + meta.reports.map((key, k) => `
    <label class="${k < 2 ? "is-key" : ""}" style="--k:${k}"><input type="radio" name="obstacle" value="${key}"${key === picked ? " checked" : ""}><span>${REPORT_LABEL[key]}</span></label>`).join("");
  $("#report-form textarea").placeholder = meta.memo;
}

$("#report-kinds").addEventListener("change", () => {
  const kind = new FormData($("#report-form")).get("kind");
  $("#report-obstacles").hidden = kind !== "obstacle";
  $("#report-status").textContent = "";
});

$("#report-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const f = new FormData(form);
  const status = $("#report-status");
  if (!reportReady) { status.textContent = "지도를 움직여 핀을 불편했던 자리에 맞춰 주세요."; return; }
  if (!f.get("kind")) { status.textContent = "어떤 일이 있었는지 골라 주세요."; nudge($("#report-kinds")); return; }
  const at = state.reportAt;
  if (!inBusan(at)) { status.textContent = "부산 안의 위치만 제보할 수 있어요."; return; }
  const btn = form.querySelector("[type=submit]");
  btn.disabled = true;
  try {
    await postJSON("/api/reports", {
      lat: at[0], lon: at[1],
      profile: state.profile,
      kind: f.get("kind"),
      obstacle: f.get("kind") === "obstacle" ? f.get("obstacle") || null : null,
      memo: f.get("memo"),
    });
    form.reset();
    $("#report-obstacles").hidden = true;
    status.textContent = "";
    buzz([10, 60, 14]);
    $("#report-done").hidden = false;
    clearTimeout(reportDoneTimer);
    reportDoneTimer = setTimeout(() => {
      $("#report-done").hidden = true;
      if (app.dataset.screen === "report") back();
    }, 1700);
  } catch (err) {
    console.error(err);
    status.textContent = "제보를 보내지 못했어요. 인터넷 연결을 확인하고 다시 보내 주세요.";
  } finally {
    btn.disabled = false;
  }
});
function nudge(el) {
  el.classList.remove("is-nudge");
  void el.offsetWidth;
  el.classList.add("is-nudge");
}

// ---------- 내 위치가 바뀔 때 ----------
Geo.on((type) => {
  if (type !== "position") return;
  updateGuide();
  if (app.dataset.screen === "report" && reportMap) {
    drawReportContext();
    if (reportWaitFix) {                // 처음 찾은 내 위치로 제보 지도를 옮긴다
      reportWaitFix = false;
      reportReady = true;
      reportMap.flyTo(Geo.me, 18, { duration: 0.6 });
    }
  }
});

// ---------- 처음 ----------
paintIcons();
new MutationObserver(() => paintIcons()).observe(app, { childList: true, subtree: true });
renderProfileTabs();
const savedProfile = store.get("lenis-profile");
const hasSavedProfile = [...$$(".pick-card")].some((button) => button.dataset.profile === savedProfile);
selectProfile(hasSavedProfile ? savedProfile : state.profile);
setSheet("peek");
// 처음 온 사람은 이동 유형부터 고른다. 고른 적이 있으면 바로 지도
show(hasSavedProfile ? "map" : "start", "tab");
// 홈의 숫자 카드와 길 자세히 보기의 각 묶음이 화면에 들어오는지 지켜본다
revealer.observe($(".numbers"));
for (const block of $("#route-detail").children) revealer.observe(block);
let resizeFrame = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(onResize);
}).observe(app);
loadProfiles().catch((err) => { console.error(err); toast("서버에 연결하지 못했어요. 잠시 뒤 다시 열어 주세요"); });
loadStats().catch(console.error);
loadObstacles().catch(console.error);
loadPlaces().catch(console.error);

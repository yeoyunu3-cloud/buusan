import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadKr } from "@remotion/google-fonts/IBMPlexSansKR";
import React from "react";
import { AbsoluteFill } from "remotion";

const KR = loadKr("normal", { weights: ["500", "700"], subsets: ["korean", "latin"] }).fontFamily; // deck font
const MONO = loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily;

// Illustrations for the deck's pain-point slides (04 · 01/02/03). Colors sampled from the slides:
// background #090909, accents 01 #FD8283, 02 #FCDE82, 03 #82C9FB. Each art is 800x640 on a
// transparent background; PainPointSlide places it next to a mock of the slide text for previews.
export const PP_COLORS = ["#FF8F8F", "#FFE48F", "#8FD0FF"] as const; // exact deck accents (Figma)
const BG = "#0A0A0A";
const LINE = "#232323";
const DIM = "#6b6b6b";
const W = 800;
const H = 640;

// 01: the same loop run Mon/Tue/Wed — three near-identical routes stacked on one street grid
const SameRoute: React.FC = () => {
  const c = PP_COLORS[0];
  const route = "M150 420 L150 250 Q150 200 200 200 L380 200 Q420 200 430 240 L470 400 Q480 440 440 450 L200 470 Q150 475 150 420 Z";
  const days = [
    { d: "MON", t: "28:12", o: 0.35, dx: -6, dy: 5 },
    { d: "TUE", t: "28:10", o: 0.6, dx: 5, dy: -4 },
    { d: "WED", t: "28:14", o: 1, dx: 0, dy: 0 },
  ];
  return (
    <svg width={W} height={H}>
      {/* street grid */}
      {[90, 170, 250, 330, 410, 490, 570].map((y) => (
        <line key={`h${y}`} x1={40} y1={y} x2={560} y2={y} stroke={LINE} strokeWidth={2} />
      ))}
      {[80, 160, 240, 320, 400, 480].map((x) => (
        <line key={`v${x}`} x1={x} y1={40} x2={x} y2={600} stroke={LINE} strokeWidth={2} />
      ))}
      <line x1={40} y1={560} x2={560} y2={120} stroke={LINE} strokeWidth={2} />
      {days.map((d) => (
        <path
          key={d.d}
          d={route}
          transform={`translate(${d.dx} ${d.dy})`}
          fill="none"
          stroke={c}
          strokeWidth={d.o === 1 ? 7 : 5}
          strokeOpacity={d.o}
          strokeLinejoin="round"
        />
      ))}
      <circle cx={150} cy={420} r={13} fill={BG} stroke={c} strokeWidth={5} />
      <circle cx={150} cy={420} r={5} fill={c} />
      {/* run log: same numbers every day */}
      {days.map((d, i) => (
        <g key={d.d} transform={`translate(600 ${190 + i * 110})`}>
          <text fontFamily={MONO} fontSize={22} fill={i === 2 ? c : DIM}>
            {d.d}
          </text>
          <text y={42} fontFamily={MONO} fontWeight={500} fontSize={34} fill={i === 2 ? "#fff" : "#9a9a9a"}>
            {d.t}
          </text>
          <text y={72} fontFamily={MONO} fontSize={18} fill={DIM}>
            5.0 km · 같은 코스
          </text>
        </g>
      ))}
    </svg>
  );
};

// 02: an evening after work — the free slot left for running is a sliver
const NoTime: React.FC = () => {
  const c = PP_COLORS[1];
  const x0 = 60;
  const x1 = 740;
  const hour = (h: number) => x0 + ((h - 18) / 6) * (x1 - x0); // 18:00 -> 24:00
  const blocks = [
    { a: 18, b: 19.25, label: "퇴근 · 이동" },
    { a: 19.25, b: 20.25, label: "저녁" },
    { a: 20.25, b: 21.75, label: "집안일 · 씻기" },
    { a: 22.08, b: 24, label: "내일 준비 · 잠" },
  ];
  const free = { a: 21.75, b: 22.08 };
  return (
    <svg width={W} height={H}>
      {/* clock */}
      <text x={60} y={170} fontFamily={MONO} fontWeight={500} fontSize={120} fill="#fff" letterSpacing={-4}>
        21:45
      </text>
      <text x={64} y={220} fontFamily={KR} fontWeight={500} fontSize={26} fill={DIM}>
        집 정리 끝나고 나니
      </text>
      {/* evening timeline */}
      {blocks.map((b) => (
        <g key={b.label}>
          <rect x={hour(b.a) + 3} y={330} width={hour(b.b) - hour(b.a) - 6} height={86} rx={10} fill="#1c1c1c" />
          <text x={hour(b.a) + 14} y={380} fontFamily={KR} fontWeight={500} fontSize={20} fill="#8a8a8a">
            {b.label}
          </text>
        </g>
      ))}
      <rect x={hour(free.a) + 2} y={316} width={hour(free.b) - hour(free.a) - 4} height={114} rx={8} fill={c} />
      {/* callout for the free slot */}
      <line x1={(hour(free.a) + hour(free.b)) / 2} y1={430} x2={(hour(free.a) + hour(free.b)) / 2} y2={490} stroke={c} strokeWidth={3} />
      <text x={(hour(free.a) + hour(free.b)) / 2} y={530} textAnchor="middle" fontFamily={KR} fontWeight={700} fontSize={32} fill={c}>
        남은 시간 20분
      </text>
      {[18, 20, 22, 24].map((h) => (
        <text key={h} x={hour(h)} y={300} textAnchor={h === 24 ? "end" : h === 18 ? "start" : "middle"} fontFamily={MONO} fontSize={20} fill={DIM}>
          {h === 24 ? "24:00" : `${h}:00`}
        </text>
      ))}
    </svg>
  );
};

// 03: national leaderboard — pros at the top, me far below
const Ranking: React.FC = () => {
  const c = PP_COLORS[2];
  const top = [
    { r: "1", n: "김**", p: "3'12\"" },
    { r: "2", n: "박**", p: "3'18\"" },
    { r: "3", n: "최**", p: "3'21\"" },
    { r: "4", n: "정**", p: "3'26\"" },
  ];
  const rowH = 82;
  return (
    <svg width={W} height={H}>
      <text x={60} y={60} fontFamily={MONO} fontSize={20} fill={DIM} letterSpacing={3}>
        전국 랭킹 · 5KM
      </text>
      {top.map((t, i) => (
        <g key={t.r} transform={`translate(60 ${90 + i * rowH})`}>
          <rect width={680} height={rowH - 12} rx={12} fill="#141414" />
          <text x={28} y={46} fontFamily={MONO} fontWeight={500} fontSize={28} fill={i === 0 ? "#fff" : "#9a9a9a"}>
            {t.r}
          </text>
          <circle cx={100} cy={35} r={18} fill="#2a2a2a" />
          <text x={136} y={45} fontFamily={KR} fontWeight={500} fontSize={24} fill="#cfcfcf">
            {t.n}
          </text>
          <text x={652} y={46} textAnchor="end" fontFamily={MONO} fontWeight={500} fontSize={28} fill="#fff">
            {t.p}
          </text>
        </g>
      ))}
      {/* the long gap */}
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={400} cy={436 + k * 20} r={4} fill={DIM} />
      ))}
      <g transform={`translate(60 ${520})`}>
        <rect width={680} height={rowH - 4} rx={12} fill="none" stroke={c} strokeWidth={3} />
        <text x={28} y={50} fontFamily={MONO} fontWeight={500} fontSize={28} fill={c}>
          2,847
        </text>
        <circle cx={150} cy={39} r={18} fill={c} fillOpacity={0.25} stroke={c} strokeWidth={2} />
        <text x={150} y={46} textAnchor="middle" fontFamily={KR} fontWeight={700} fontSize={18} fill={c}>
          이
        </text>
        <text x={184} y={49} fontFamily={KR} fontWeight={700} fontSize={24} fill="#fff">
          이봉길 (나)
        </text>
        <text x={652} y={50} textAnchor="end" fontFamily={MONO} fontWeight={500} fontSize={28} fill="#fff">
          6'48"
        </text>
      </g>
    </svg>
  );
};

const ARTS = [SameRoute, NoTime, Ranking];

export const PainPointArt: React.FC<{ index: number }> = ({ index }) => {
  const Art = ARTS[index];
  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <Art />
    </AbsoluteFill>
  );
};

// Preview: mock of the slide (same layout as the Figma page) with the art on the right.
const TITLES = ["매일 똑같은 러닝이라 금방 질려요", "퇴근 후엔 길게 뛸 시간이 없어요", "랭킹은 고수들 얘기죠"];
export const PainPointSlide: React.FC<{ index: number }> = ({ index }) => {
  const c = PP_COLORS[index];
  const Art = ARTS[index];
  const chip = { fontFamily: MONO, fontSize: 22, color: "#ddd", background: "#1b1b1b", borderRadius: 30, padding: "8px 20px" } as const;
  return (
    <AbsoluteFill style={{ backgroundColor: BG, color: "#fff" }}>
      <div style={{ position: "absolute", left: 95, top: 80, display: "flex", gap: 12 }}>
        <span style={chip}>rise</span>
        <span style={chip}>01 근거 분석</span>
      </div>
      <div style={{ position: "absolute", right: 95, top: 88, fontFamily: MONO, fontSize: 22, color: "#777" }}>04 / 07</div>
      <div style={{ position: "absolute", left: 95, top: 190, fontFamily: MONO, fontSize: 24, color: "#888" }}>pain point → RISE</div>
      <div style={{ position: "absolute", left: 95, top: 228, fontFamily: KR, fontWeight: 700, fontSize: 48 }}>봉길 씨가 멈추는 순간 3가지</div>
      <div style={{ position: "absolute", left: 95, top: 430, width: 8, height: 290, background: c, borderRadius: 4 }} />
      <div style={{ position: "absolute", left: 130, top: 430, fontFamily: MONO, fontSize: 40, color: c }}>
        {String(index + 1).padStart(2, "0")}
      </div>
      <div style={{ position: "absolute", left: 130, top: 530, width: 900, fontFamily: KR, fontWeight: 700, fontSize: index === 2 ? 64 : 58, lineHeight: 1.25 }}>
        {TITLES[index]}
      </div>
      <div style={{ position: "absolute", left: 1060, top: 300, transform: "scale(1.02)", transformOrigin: "0 0" }}>
        <Art />
      </div>
      <div style={{ position: "absolute", left: 95, top: 960, display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, background: "#1b1b1b", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: KR, fontSize: 26, color: "#bbb" }}>이</div>
        <div style={{ fontFamily: KR, fontWeight: 700, fontSize: 28 }}>이봉길 · 28</div>
      </div>
      <div style={{ position: "absolute", right: 95, top: 975, display: "flex", gap: 28, fontFamily: MONO, fontSize: 28 }}>
        {PP_COLORS.map((col, i) => (
          <span key={i} style={{ color: col, opacity: i === index ? 1 : 0.3 }}>
            {String(i + 1).padStart(2, "0")}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- RISE answers (solution art, 720x460, transparent) ----------------
const SW = 720;
const SH = 460;

// 01 answer: same song, faster run -> new record
const SameSongRecord: React.FC = () => {
  const c = PP_COLORS[0];
  return (
    <svg width={SW} height={SH}>
      <rect x={0} y={20} width={SW} height={120} rx={20} fill="#151515" />
      <rect x={28} y={44} width={72} height={72} rx={12} fill="#262626" />
      <path d="M58 98 V64 L84 58 V90" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" />
      <circle cx={52} cy={98} r={8} fill="#fff" />
      <circle cx={78} cy={90} r={8} fill="#fff" />
      <text x={124} y={74} fontFamily={KR} fontWeight={700} fontSize={28} fill="#fff">늘 듣는 그 노래</text>
      <text x={124} y={108} fontFamily={MONO} fontSize={20} fill={DIM}>3:24 · 같은 곡으로 기록</text>
      <text x={0} y={250} fontFamily={MONO} fontWeight={500} fontSize={72} fill="#5a5a5a" textDecoration="line-through">04:12</text>
      <path d="M262 226 H330 M314 208 L332 226 L314 244" stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x={360} y={250} fontFamily={MONO} fontWeight={500} fontSize={96} fill="#fff">03:58</text>
      <rect x={0} y={320} width={250} height={60} rx={30} fill={c} />
      <text x={125} y={359} textAnchor="middle" fontFamily={KR} fontWeight={700} fontSize={26} fill="#090909">기록 갱신 −14초</text>
    </svg>
  );
};

// 02 answer: one song is a complete run
const OneSongRun: React.FC = () => {
  const c = PP_COLORS[1];
  return (
    <svg width={SW} height={SH}>
      <text x={0} y={70} fontFamily={MONO} fontSize={22} fill={DIM} letterSpacing={3}>NOW RUNNING</text>
      <text x={0} y={130} fontFamily={KR} fontWeight={700} fontSize={44} fill="#fff">노래 한 곡 = 러닝 한 번</text>
      <line x1={0} y1={220} x2={SW} y2={220} stroke="#2a2a2a" strokeWidth={8} strokeLinecap="round" />
      <line x1={0} y1={220} x2={SW} y2={220} stroke={c} strokeWidth={8} strokeLinecap="round" />
      <circle cx={SW - 8} cy={220} r={16} fill={c} />
      <text x={0} y={270} fontFamily={MONO} fontSize={24} fill={DIM}>0:00</text>
      <text x={SW} y={270} textAnchor="end" fontFamily={MONO} fontSize={24} fill={DIM}>3:24</text>
      <rect x={0} y={330} width={SW} height={100} rx={20} fill="#151515" />
      <circle cx={56} cy={380} r={24} fill={c} />
      <path d="M44 380 L53 389 L69 371" stroke="#090909" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x={100} y={391} fontFamily={KR} fontWeight={700} fontSize={30} fill="#fff">기록 저장 완료</text>
      <text x={SW - 32} y={391} textAnchor="end" fontFamily={MONO} fontWeight={500} fontSize={30} fill="#fff">0.6 km</text>
    </svg>
  );
};

// 03 answer: start in my neighborhood, get pinged when someone takes #1
const LocalRank: React.FC = () => {
  const c = PP_COLORS[2];
  return (
    <svg width={SW} height={SH}>
      {/* push notification */}
      <rect x={0} y={10} width={SW} height={120} rx={26} fill="#1d1d1d" />
      <rect x={26} y={36} width={68} height={68} rx={16} fill="#fff" />
      <text x={60} y={80} textAnchor="middle" fontFamily={MONO} fontWeight={500} fontSize={22} fill="#090909">R</text>
      <text x={116} y={62} fontFamily={KR} fontWeight={700} fontSize={26} fill="#fff">1위를 뺏겼어요</text>
      <text x={116} y={100} fontFamily={KR} fontWeight={500} fontSize={22} fill="#9a9a9a">다시 뛰어서 되찾아볼까요?</text>
      <text x={SW - 28} y={62} textAnchor="end" fontFamily={MONO} fontSize={18} fill={DIM}>now</text>
      {/* dong leaderboard */}
      <text x={0} y={190} fontFamily={MONO} fontSize={20} fill={DIM} letterSpacing={3}>우리 동네 랭킹 · 같은 노래</text>
      {[
        { r: "1", n: "박**", p: "5'51\"", me: false },
        { r: "2", n: "이봉길 (나)", p: "5'54\"", me: true },
        { r: "3", n: "최**", p: "6'02\"", me: false },
      ].map((t, i) => (
        <g key={t.r} transform={`translate(0 ${215 + i * 80})`}>
          <rect width={SW} height={68} rx={12} fill={t.me ? "none" : "#141414"} stroke={t.me ? c : "none"} strokeWidth={3} />
          <text x={28} y={44} fontFamily={MONO} fontWeight={500} fontSize={26} fill={t.me ? c : "#9a9a9a"}>{t.r}</text>
          <text x={80} y={44} fontFamily={KR} fontWeight={t.me ? 700 : 500} fontSize={24} fill="#fff">{t.n}</text>
          <text x={SW - 28} y={44} textAnchor="end" fontFamily={MONO} fontWeight={500} fontSize={26} fill="#fff">{t.p}</text>
        </g>
      ))}
    </svg>
  );
};

const ANSWERS = [SameSongRecord, OneSongRun, LocalRank];
export const PainAnswerArt: React.FC<{ index: number }> = ({ index }) => {
  const Art = ANSWERS[index];
  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      <Art />
    </AbsoluteFill>
  );
};

// ---------------- restructured slides ----------------
const SOLUTIONS = ["같은 노래로 기록을 재요", "노래 한 곡이면 기록 끝", "우리 동네부터 시작해요"];
const SHORT = ["매일 똑같아서 질려요", "길게 뛸 시간이 없어요", "랭킹은 고수들 얘기죠"];

const Chrome: React.FC<{ title: string }> = ({ title }) => {
  const chip = { fontFamily: MONO, fontSize: 22, color: "#ddd", background: "#1b1b1b", borderRadius: 30, padding: "8px 20px" } as const;
  return (
    <>
      <div style={{ position: "absolute", left: 95, top: 70, display: "flex", gap: 12 }}>
        <span style={chip}>rise</span>
        <span style={chip}>01 근거 분석</span>
      </div>
      <div style={{ position: "absolute", right: 95, top: 78, fontFamily: MONO, fontSize: 22, color: "#777" }}>04 / 07</div>
      <div style={{ position: "absolute", left: 95, top: 150, fontFamily: MONO, fontSize: 24, color: "#888" }}>pain point → RISE</div>
      <div style={{ position: "absolute", left: 95, top: 186, fontFamily: KR, fontWeight: 700, fontSize: 52, color: "#fff" }}>{title}</div>
    </>
  );
};

// A: one slide, three cards (art on top, number + one line under it)
export const PainLayoutCards: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: BG }}>
    <Chrome title="봉길 씨가 멈추는 순간 3가지" />
    {ARTS.map((Art, i) => (
      <div key={i} style={{ position: "absolute", left: 95 + i * 585, top: 300, width: 555, height: 680, background: "#111", borderRadius: 24, overflow: "hidden" }}>
        <div style={{ height: 6, background: PP_COLORS[i] }} />
        <div style={{ position: "absolute", left: 14, top: 36, transform: "scale(0.66)", transformOrigin: "0 0" }}>
          <Art />
        </div>
        <div style={{ position: "absolute", left: 40, top: 500, fontFamily: MONO, fontSize: 30, color: PP_COLORS[i] }}>{String(i + 1).padStart(2, "0")}</div>
        <div style={{ position: "absolute", left: 40, top: 548, width: 480, fontFamily: KR, fontWeight: 700, fontSize: 42, color: "#fff", lineHeight: 1.3 }}>{SHORT[i]}</div>
      </div>
    ))}
  </AbsoluteFill>
);

// B: picture first (kept as an option, not used)
export const PainLayoutHero: React.FC<{ index: number }> = ({ index }) => {
  const Art = ARTS[index];
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <div style={{ position: "absolute", left: 960 - 800 * 0.62, top: 70, transform: "scale(1.24)", transformOrigin: "0 0" }}>
        <Art />
      </div>
      <div style={{ position: "absolute", left: 95, bottom: 140, fontFamily: MONO, fontSize: 32, color: PP_COLORS[index] }}>{String(index + 1).padStart(2, "0")} / 03</div>
      <div style={{ position: "absolute", left: 95, bottom: 60, fontFamily: KR, fontWeight: 700, fontSize: 64, color: "#fff" }}>{SHORT[index]}</div>
    </AbsoluteFill>
  );
};

// C: problem -> answer, one slide per pain point
export const PainLayoutVs: React.FC<{ index: number }> = ({ index }) => {
  const Art = ARTS[index];
  const Answer = ANSWERS[index];
  const c = PP_COLORS[index];
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Chrome title="봉길 씨가 멈추는 순간, RISE의 답" />
      <div style={{ position: "absolute", left: 95, top: 300, width: 830, height: 680, background: "#111", borderRadius: 24 }}>
        <div style={{ position: "absolute", left: 44, top: 40, fontFamily: MONO, fontSize: 24, color: "#888" }}>{String(index + 1).padStart(2, "0")} · PAIN</div>
        <div style={{ position: "absolute", left: 44, top: 82, fontFamily: KR, fontWeight: 700, fontSize: 46, color: "#fff" }}>{SHORT[index]}</div>
        <div style={{ position: "absolute", left: 60, top: 182, transform: "scale(0.74)", transformOrigin: "0 0" }}>
          <Art />
        </div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d="M944 640 L988 640 M972 622 L990 640 L972 658" stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", left: 1010, top: 300, width: 815, height: 680, borderRadius: 24, border: `2px solid ${c}` }}>
        <div style={{ position: "absolute", left: 44, top: 40, fontFamily: MONO, fontSize: 24, color: c }}>RISE</div>
        <div style={{ position: "absolute", left: 44, top: 82, fontFamily: KR, fontWeight: 700, fontSize: 46, color: "#fff" }}>{SOLUTIONS[index]}</div>
        <div style={{ position: "absolute", left: 48, top: 200 }}>
          <Answer />
        </div>
      </div>
    </AbsoluteFill>
  );
};

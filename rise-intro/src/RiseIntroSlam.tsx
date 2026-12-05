import { loadFont as loadKanit } from "@remotion/google-fonts/Kanit";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import {
  PATH_E,
  PATH_FLAG,
  PATH_I,
  PATH_R,
  PATH_S,
  PATH_SWOOSH,
} from "./logoPaths";

loadFont("normal", { weights: ["500"], subsets: ["latin"] });
loadKanit("italic", { weights: ["800"], subsets: ["latin"] });

// Run / In / Sound / Energy shoot in sideways one per beat (170 BPM) and stop
// dead (Run from the left, the rest from the right so none crosses another); then all four snap together into RISE on a beat, flipping to white.
// Speed lines follow every horizontal move. The dot then lands on the "i" and
// the logo cuts back to black. Computed per frame.

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";

const FONT_SIZE = 130;
const K = FONT_SIZE / 160; // Kanit 800 italic widths measured at 160px
const TIGHT_GAP = 16;
const WORD_GAP = 46;
const TEXT_Y = 540;
const ROWS = [
  { initial: "R", tail: "un", initialW: 103.2 * K, tailW: 197.1 * K, from: -1 },
  { initial: "I", tail: "n", initialW: 47.4 * K, tailW: 98.6 * K, from: 1 },
  { initial: "S", tail: "ound", initialW: 89.3 * K, tailW: 392 * K, from: 1 },
  { initial: "E", tail: "nergy", initialW: 89.1 * K, tailW: 447.7 * K, from: 1 },
];

const layout = (open: number) => {
  const widths = ROWS.map((r) => r.initialW + r.tailW * open);
  const gap = TIGHT_GAP + (WORD_GAP - TIGHT_GAP) * open;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (ROWS.length - 1);
  const lefts = ROWS.map(
    (_, i) => 960 - total / 2 + widths.slice(0, i).reduce((a, b) => a + b, 0) + gap * i,
  );
  return { widths, total, lefts, end: lefts[0] + total };
};

const LOGO_W = 900;
const LOGO_SCALE = LOGO_W / 1300;
const LOGO_X = (1920 - LOGO_W) / 2;
const LOGO_Y = 300;
const HEAD = { x: 645.067, y: 151.406, r: 39.8 };
const HEAD_X = LOGO_X + HEAD.x * LOGO_SCALE;
const HEAD_Y = LOGO_Y + HEAD.y * LOGO_SCALE;
const HEAD_R = HEAD.r * LOGO_SCALE;
const DOT_R = 14;
const DOT_START_X = layout(0).end + 30;
const DOT_START_Y = TEXT_Y + 34;

// Beat grid
const BPM = 170;
const BEAT = (30 * 60) / BPM;
const beat = (n: number) => Math.round(n * BEAT);
const SLIDE = 7; // frames a word takes to shoot in
const LAND = (i: number) => beat(i + 1); // word i stops dead on beat i+1
const GATHER = beat(5);
const GATHERED = beat(6);
const DOT_POP = beat(7);
const HOP = beat(8);
const LANDED = beat(10);
const TAGLINE = beat(11);
const FLIPS = [GATHERED, LANDED];

const STREAKS = new Array(26).fill(true).map((_, i) => ({
  y: TEXT_Y + (random(`y-${i}`) - 0.5) * 220,
  len: 160 + random(`l-${i}`) * 460,
  speed: 90 + random(`v-${i}`) * 110,
  phase: random(`p-${i}`) * 2600,
  width: 2 + random(`w-${i}`) * 2.5,
  alpha: 0.5 + random(`a-${i}`) * 0.5,
}));
const TRAIL = 6;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);
// Fast in, dead stop: almost all the travel happens early, no overshoot.
const SHOOT = Easing.bezier(0.1, 0.85, 0.15, 1);
const SUCK = Easing.bezier(0.8, 0, 0.9, 0.5);

export const RiseIntroSlam: React.FC = () => {
  const frame = useCurrentFrame();

  const inverted = FLIPS.filter((f) => frame >= f).length % 2 === 1;
  const bg = inverted ? PAPER : INK;
  const fg = inverted ? INK : PAPER;

  const closing = interpolate(frame, [GATHER, GATHERED], [0, 1], { ...clamp, easing: SUCK });
  const open = 1 - closing;
  const L = layout(open);

  const slideAt = (f: number, i: number) =>
    interpolate(f, [LAND(i) - SLIDE, LAND(i)], [1, 0], { ...clamp, easing: SHOOT });

  // Which way the streaks run and how hard: the word currently shooting in,
  // or everything rushing to the middle during the gather.
  let streakDir = 0;
  let streakPower = 0;
  ROWS.forEach((row, i) => {
    const v = Math.abs(slideAt(frame, i) - slideAt(frame - 1, i));
    if (v > streakPower / 6) {
      streakPower = Math.min(1, v * 6);
      streakDir = -row.from;
    }
  });
  const gatherPower =
    frame >= GATHER && frame < GATHERED ? Math.min(1, (closing - interpolate(frame - 1, [GATHER, GATHERED], [0, 1], { ...clamp, easing: SUCK })) * 9) : 0;

  const hopAt = (f: number) => interpolate(f, [HOP, LANDED], [0, 1], { ...clamp, easing: MOVE });
  const dotAt = (f: number): [number, number] => {
    const h = hopAt(f);
    return [
      DOT_START_X + (HEAD_X - DOT_START_X) * h,
      DOT_START_Y + (HEAD_Y - DOT_START_Y) * h - 220 * 4 * h * (1 - h),
    ];
  };
  const [dotX, dotY] = dotAt(frame);
  const dotR =
    interpolate(frame, [DOT_POP, DOT_POP + 5], [0, DOT_R], { ...clamp, easing: OUT }) +
    (HEAD_R - DOT_R) * hopAt(frame);

  const textOut = interpolate(frame, [HOP, HOP + 10], [0, 1], clamp);
  const logoWipe = interpolate(frame, [HOP + 2, LANDED], [0, 1300], { ...clamp, easing: MOVE });
  const flag = interpolate(frame, [LANDED, LANDED + 8], [0, 1], {
    ...clamp,
    easing: Easing.spring({ damping: 14 }),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {/* Speed lines */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {streakPower > 0.03
          ? STREAKS.map((st, i) => {
              const travel = frame * st.speed * streakDir;
              const x = ((((st.phase + travel) % 2600) + 2600) % 2600) - 300;
              const len = st.len * (0.4 + 0.6 * streakPower);
              return (
                <line
                  key={`s${i}`}
                  x1={x}
                  y1={st.y}
                  x2={x - streakDir * len}
                  y2={st.y}
                  stroke={fg}
                  strokeWidth={st.width}
                  strokeLinecap="round"
                  opacity={streakPower * st.alpha}
                />
              );
            })
          : null}
        {gatherPower > 0.03
          ? STREAKS.map((st, i) => {
              // Converging: left half runs right, right half runs left.
              const side = i % 2 === 0 ? -1 : 1;
              const reach = interpolate(closing, [0, 1], [1100, 160]);
              const x = 960 + side * (reach + st.phase * 0.15);
              const len = st.len * gatherPower;
              return (
                <line
                  key={`g${i}`}
                  x1={x}
                  y1={st.y}
                  x2={x + side * len}
                  y2={st.y}
                  stroke={fg}
                  strokeWidth={st.width}
                  strokeLinecap="round"
                  opacity={gatherPower * st.alpha}
                />
              );
            })
          : null}
        {frame > HOP && frame <= LANDED
          ? new Array(TRAIL).fill(true).map((_, i) => {
              const [x1, y1] = dotAt(frame - i);
              const [x2, y2] = dotAt(frame - i - 1);
              return (
                <line
                  key={`t${i}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={fg}
                  strokeWidth={DOT_R * 1.6 * (1 - i / TRAIL)}
                  strokeLinecap="round"
                  opacity={1 - i / TRAIL}
                />
              );
            })
          : null}
      </svg>

      {/* Words */}
      {ROWS.map((row, i) => {
        if (frame < LAND(i) - SLIDE) {
          return null;
        }
        const off = slideAt(frame, i) * 1400 * row.from;
        return (
          <div
            key={row.initial}
            style={{
              position: "absolute",
              left: L.lefts[i],
              top: TEXT_Y - FONT_SIZE / 2,
              height: FONT_SIZE,
              display: "flex",
              alignItems: "center",
              fontFamily: "Kanit",
              fontStyle: "italic",
              fontWeight: 800,
              fontSize: FONT_SIZE,
              lineHeight: `${FONT_SIZE}px`,
              whiteSpace: "nowrap",
              translate: `${off}px 0px`,
              opacity: 1 - textOut,
            }}
          >
            <span style={{ color: fg }}>{row.initial}</span>
            <span
              style={{
                display: "inline-flex",
                width: row.tailW * open,
                clipPath: `inset(-60px ${closing > 0 ? 0 : -24}px -90px 0px)`,
              }}
            >
              <span style={{ flexShrink: 0, color: fg, opacity: 1 - closing * closing }}>
                {row.tail}
              </span>
            </span>
          </div>
        );
      })}

      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="slam-logo-wipe">
            <rect x={-30} y={-40} width={logoWipe + 30} height={640} />
          </clipPath>
        </defs>
        {frame >= HOP ? (
          <g transform={`translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`}>
            <g clipPath="url(#slam-logo-wipe)">
              <path d={PATH_SWOOSH} fill={fg} />
              <path d={PATH_R} fill={fg} />
              <path d={PATH_I} fill={fg} />
              <path d={PATH_S} fill={fg} />
              <path d={PATH_E} fill={fg} />
              <path
                d={PATH_FLAG}
                fill={fg}
                style={{ transformBox: "fill-box", transformOrigin: "0% 100%", scale: `${flag}` }}
              />
            </g>
          </g>
        ) : null}
        {frame >= DOT_POP ? <circle cx={dotX} cy={dotY} r={dotR} fill={fg} /> : null}
      </svg>

      <div
        style={{
          position: "absolute",
          top: LOGO_Y + 552 * LOGO_SCALE + 64,
          width: "100%",
          textAlign: "center",
          fontFamily: "Montserrat",
          fontWeight: 500,
          fontSize: 32,
          letterSpacing: "0.32em",
          color: "#8A8A8A",
          opacity: interpolate(frame, [TAGLINE, TAGLINE + 10], [0, 1], clamp),
        }}
      >
        RUN IN SOUND ENERGY
      </div>
    </AbsoluteFill>
  );
};

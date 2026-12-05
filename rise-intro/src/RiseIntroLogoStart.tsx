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

// The phrase is built from the logo itself: the real R / I / S / E pieces with
// "un", "n", "ound", "nergy" set beside them, rising left to right like the
// logo. Each word shoots in sideways on a beat (170 BPM); on the gather the
// tails fold away and the pieces slide together into the finished logo, the
// swoosh runs out, and a full stop after the E hops up to become the note.
// Everything lives in logo units (1300 x 552). Computed per frame.

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";

const LOGO_SCALE = 900 / 1300;
const SCREEN_CX = 960;
const SCREEN_CY = 300 + (552 * LOGO_SCALE) / 2; // final logo centre on screen
const LOGO_CX = 650;
const LOGO_CY = 276;

// Tails in Kanit 800 italic, sized in logo units. Widths measured at 160px.
const TAIL_SIZE = 290;
const TK = TAIL_SIZE / 160;
const TAIL_GAP = 22;
const WORD_GAP = 70;

const PIECES = [
  { key: "R", paths: [PATH_R], left: 0, right: 558, base: 406, tail: "un", tailW: 197.1 * TK, from: -1 },
  { key: "I", paths: [PATH_I], left: 527, right: 685, base: 393, tail: "n", tailW: 98.6 * TK, from: 1 },
  { key: "S", paths: [PATH_S], left: 661, right: 988, base: 370, tail: "ound", tailW: 392 * TK, from: 1 },
  { key: "E", paths: [PATH_E], left: 979, right: 1300, base: 299, tail: "nergy", tailW: 447.7 * TK, from: 1 },
];

// Spread layout: each piece followed by its tail.
const SPREAD_DX = (() => {
  const dx: number[] = [];
  let cursor = 0;
  PIECES.forEach((p, i) => {
    dx.push(cursor - p.left);
    cursor += p.right - p.left + TAIL_GAP + p.tailW + (i < PIECES.length - 1 ? WORD_GAP : 0);
  });
  return dx;
})();
const SPREAD_RIGHT =
  PIECES[3].right + SPREAD_DX[3] + TAIL_GAP + PIECES[3].tailW;
const SPREAD_CX = SPREAD_RIGHT / 2;
const SPREAD_SCALE = 1720 / (SPREAD_RIGHT * LOGO_SCALE);

const HEAD = { x: 645.067, y: 151.406, r: 39.8 };
const STOP = { x: 1345, y: 272, r: 30 }; // full stop after the E

// Beat grid
const BPM = 170;
const BEAT = (30 * 60) / BPM;
const beat = (n: number) => Math.round(n * BEAT);
const SLIDE = 7;
const LAND = (i: number) => beat(i + 1);
const GATHER = beat(5);
const GATHERED = beat(6);
const DOT_POP = beat(7);
const HOP = beat(8);
const LANDED = beat(10);
const TAGLINE = beat(11);
const FLIPS = [GATHERED, LANDED];

const STREAKS = new Array(26).fill(true).map((_, i) => ({
  y: 520 + (random(`y-${i}`) - 0.5) * 300,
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
const SHOOT = Easing.bezier(0.1, 0.85, 0.15, 1);
const SUCK = Easing.bezier(0.8, 0, 0.9, 0.5);

export const RiseIntroLogoStart: React.FC = () => {
  const frame = useCurrentFrame();

  const inverted = FLIPS.filter((f) => frame >= f).length % 2 === 1;
  const bg = inverted ? PAPER : INK;
  const fg = inverted ? INK : PAPER;

  const gatherAt = (f: number) => interpolate(f, [GATHER, GATHERED], [0, 1], { ...clamp, easing: SUCK });
  const g = gatherAt(frame);

  // Group transform: spread layout (smaller, centred on the phrase) to the logo.
  const s = LOGO_SCALE * (SPREAD_SCALE + (1 - SPREAD_SCALE) * g);
  const cx = SPREAD_CX + (LOGO_CX - SPREAD_CX) * g;
  const group = `translate(${SCREEN_CX} ${SCREEN_CY}) scale(${s}) translate(${-cx} ${-LOGO_CY})`;

  const slideAt = (f: number, i: number) =>
    interpolate(f, [LAND(i) - SLIDE, LAND(i)], [1, 0], { ...clamp, easing: SHOOT });

  let streakDir = 0;
  let streakPower = 0;
  PIECES.forEach((p, i) => {
    const v = Math.abs(slideAt(frame, i) - slideAt(frame - 1, i)) * 6;
    if (v > streakPower) {
      streakPower = Math.min(1, v);
      streakDir = -p.from;
    }
  });
  const gatherPower = frame >= GATHER && frame < GATHERED ? Math.min(1, (g - gatherAt(frame - 1)) * 9) : 0;

  // Full stop after the E, then the hop onto the "i".
  const hopAt = (f: number) => interpolate(f, [HOP, LANDED], [0, 1], { ...clamp, easing: MOVE });
  const dotAt = (f: number): [number, number] => {
    const h = hopAt(f);
    return [STOP.x + (HEAD.x - STOP.x) * h, STOP.y + (HEAD.y - STOP.y) * h - 320 * 4 * h * (1 - h)];
  };
  const [dotX, dotY] = dotAt(frame);
  const dotR =
    interpolate(frame, [DOT_POP, DOT_POP + 5], [0, STOP.r], { ...clamp, easing: OUT }) +
    (HEAD.r - STOP.r) * hopAt(frame);
  const swoosh = interpolate(frame, [GATHER + 4, GATHERED + 4], [290, 940], { ...clamp, easing: MOVE });
  const flag = interpolate(frame, [LANDED, LANDED + 8], [0, 1], {
    ...clamp,
    easing: Easing.spring({ damping: 14 }),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {/* Speed lines (screen space) */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {streakPower > 0.03
          ? STREAKS.map((st, i) => {
              const x = ((((st.phase + frame * st.speed * streakDir) % 2600) + 2600) % 2600) - 300;
              return (
                <line
                  key={`s${i}`}
                  x1={x}
                  y1={st.y}
                  x2={x - streakDir * st.len * (0.4 + 0.6 * streakPower)}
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
              const side = i % 2 === 0 ? -1 : 1;
              const x = 960 + side * (interpolate(g, [0, 1], [1100, 200]) + st.phase * 0.15);
              return (
                <line
                  key={`g${i}`}
                  x1={x}
                  y1={st.y}
                  x2={x + side * st.len * gatherPower}
                  y2={st.y}
                  stroke={fg}
                  strokeWidth={st.width}
                  strokeLinecap="round"
                  opacity={gatherPower * st.alpha}
                />
              );
            })
          : null}
      </svg>

      {/* The logo, spread out into the phrase and gathered back together */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="ls-swoosh">
            <rect x={-40} y={0} width={swoosh + 40} height={600} />
          </clipPath>
        </defs>
        <g transform={group}>
          {PIECES.map((p, i) => {
            if (frame < LAND(i) - SLIDE) {
              return null;
            }
            const dx = SPREAD_DX[i] * (1 - g) + slideAt(frame, i) * 3200 * p.from;
            const tailX = p.right + TAIL_GAP;
            return (
              <g key={p.key} transform={`translate(${dx} 0)`}>
                {/* The R's stem is the start of the swoosh */}
                {i === 0 ? <path d={PATH_SWOOSH} fill={fg} clipPath="url(#ls-swoosh)" /> : null}
                {p.paths.map((d, k) => (
                  <path key={k} d={d} fill={fg} />
                ))}
                {g < 1 ? (
                  <g>
                    <clipPath id={`ls-tail-${p.key}`}>
                      <rect x={tailX - 10} y={-200} width={(p.tailW + 60) * (1 - g)} height={900} />
                    </clipPath>
                    <text
                      x={tailX}
                      y={p.base}
                      fill={fg}
                      clipPath={`url(#ls-tail-${p.key})`}
                      style={{
                        fontFamily: "Kanit",
                        fontStyle: "italic",
                        fontWeight: 800,
                        fontSize: TAIL_SIZE,
                        opacity: 1 - g * g,
                      }}
                    >
                      {p.tail}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Flag pops once the note head lands */}
          <path
            d={PATH_FLAG}
            fill={fg}
            style={{ transformBox: "fill-box", transformOrigin: "0% 100%", scale: `${flag}` }}
          />

          {/* Dot trail during the hop */}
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
                    strokeWidth={STOP.r * 1.8 * (1 - i / TRAIL)}
                    strokeLinecap="round"
                    opacity={1 - i / TRAIL}
                  />
                );
              })
            : null}
          {frame >= DOT_POP ? <circle cx={dotX} cy={dotY} r={dotR} fill={fg} /> : null}
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          top: 300 + 552 * LOGO_SCALE + 64,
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

import { loadFont } from "@remotion/google-fonts/Montserrat";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import {
  PATH_E,
  PATH_FLAG,
  PATH_I,
  PATH_R,
  PATH_S,
  PATH_SWOOSH,
} from "./logoPaths";

loadFont("normal", { weights: ["500", "700"], subsets: ["latin"] });

// Signature intro built from the references:
// a runner dot draws a GPS route split into four songs, the route straightens
// into a baseline, the four segments rise up as Run / In / Sound / Energy,
// the words fold into RISE, and the dot hops up to land as the dot of the "i"
// with a soft sound ripple. Choreography is computed per frame.

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";

// --- Phrase layout (same metrics as the horizontal acronym versions) ---
const FONT_SIZE = 130;
const K = FONT_SIZE / 160;
const TIGHT_GAP = 16;
const WORD_GAP = 46;
const TEXT_Y = 540;
const BASE_Y = TEXT_Y + 92;
const ROWS = [
  { initial: "R", tail: "un", initialW: 117.7 * K, tailW: 217.2 * K },
  { initial: "I", tail: "n", initialW: 52.5 * K, tailW: 108.9 * K },
  { initial: "S", tail: "ound", initialW: 102 * K, tailW: 427.9 * K },
  { initial: "E", tail: "nergy", initialW: 107.4 * K, tailW: 470.1 * K },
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
const OPEN_LAYOUT = layout(1);

// --- The run: a meandering route whose song breaks sit at the word starts ---
const SONG_VERTEX = [0, 3, 5, 9]; // route vertex where each song (word) begins
const ROUTE_X = [
  OPEN_LAYOUT.lefts[0], 330, 440, OPEN_LAYOUT.lefts[1], 640, OPEN_LAYOUT.lefts[2],
  850, 980, 1100, OPEN_LAYOUT.lefts[3], 1330, 1450, 1570, OPEN_LAYOUT.end,
];
const ROUTE_Y = [700, 640, 690, 610, 650, 590, 640, 700, 660, 600, 650, 610, 680, 630];
const SEG = ROUTE_X.slice(1).map((x, i) => Math.hypot(x - ROUTE_X[i], ROUTE_Y[i + 1] - ROUTE_Y[i]));
const ROUTE_LEN = SEG.reduce((a, b) => a + b, 0);
const vertexProgress = (v: number) => SEG.slice(0, v).reduce((a, b) => a + b, 0) / ROUTE_LEN;

// --- Logo placement; the head of the note is where the dot lands ---
const LOGO_W = 900;
const LOGO_SCALE = LOGO_W / 1300;
const LOGO_X = (1920 - LOGO_W) / 2;
const LOGO_Y = 300;
const HEAD = { x: 645.067, y: 151.406, r: 39.8 };
const HEAD_X = LOGO_X + HEAD.x * LOGO_SCALE;
const HEAD_Y = LOGO_Y + HEAD.y * LOGO_SCALE;
const HEAD_R = HEAD.r * LOGO_SCALE;
const DOT_R = 14;

// --- Timeline (30fps) ---
const DOT_IN = 4;
const RUN_START = 10;
const RUN_END = 66;
const STRAIGHTEN = 68;
const STRAIGHTEN_LEN = 18;
const WORDS_UP = 82;
const REWIND = 104;
const SWEEP = 114;
const SWEEP_END = 150;
const FOLD = 156;
const FOLD_LEN = 16;
const HOP = 180;
const HOP_LEN = 20;
const LANDED = HOP + HOP_LEN;
const TAGLINE = 214;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);
const RUNNING = Easing.bezier(0.3, 0, 0.7, 1);

export const RiseIntroSignature: React.FC = () => {
  const frame = useCurrentFrame();

  // Route geometry: drawn, then straightened onto the baseline.
  const run = interpolate(frame, [RUN_START, RUN_END], [0, 1], { ...clamp, easing: RUNNING });
  const flat = interpolate(frame, [STRAIGHTEN, STRAIGHTEN + STRAIGHTEN_LEN], [0, 1], {
    ...clamp,
    easing: MOVE,
  });
  const routeY = ROUTE_Y.map((y) => y + (BASE_Y - y) * flat);
  const pointAt = (p: number): [number, number] => {
    let d = p * ROUTE_LEN;
    for (let i = 0; i < SEG.length; i++) {
      if (d <= SEG[i] || i === SEG.length - 1) {
        const t = Math.min(1, d / SEG[i]);
        return [
          ROUTE_X[i] + (ROUTE_X[i + 1] - ROUTE_X[i]) * t,
          routeY[i] + (routeY[i + 1] - routeY[i]) * t,
        ];
      }
      d -= SEG[i];
    }
    return [ROUTE_X[ROUTE_X.length - 1], routeY[routeY.length - 1]];
  };

  // Phrase: open after the words rise, folds back into RISE.
  const closing = interpolate(frame, [FOLD, FOLD + FOLD_LEN], [0, 1], { ...clamp, easing: MOVE });
  const open = 1 - closing;
  const L = layout(open);

  // Runner dot.
  let dotX: number;
  let dotY: number;
  let dotR = DOT_R * interpolate(frame, [DOT_IN, DOT_IN + 6], [0, 1], { ...clamp, easing: OUT });
  if (frame < REWIND) {
    [dotX, dotY] = pointAt(run);
  } else if (frame < SWEEP) {
    const t = interpolate(frame, [REWIND, SWEEP - 2], [0, 1], { ...clamp, easing: MOVE });
    dotX = OPEN_LAYOUT.end + (OPEN_LAYOUT.lefts[0] - OPEN_LAYOUT.end) * t;
    dotY = BASE_Y;
  } else if (frame < FOLD) {
    const t = interpolate(frame, [SWEEP, SWEEP_END], [0, 1], { ...clamp, easing: RUNNING });
    dotX = OPEN_LAYOUT.lefts[0] + (OPEN_LAYOUT.end - OPEN_LAYOUT.lefts[0]) * t;
    dotY = BASE_Y;
  } else if (frame < HOP) {
    dotX = L.end;
    dotY = BASE_Y;
  } else {
    const t = interpolate(frame, [HOP, LANDED], [0, 1], { ...clamp, easing: MOVE });
    const startX = layout(0).end;
    dotX = startX + (HEAD_X - startX) * t;
    dotY = BASE_Y + (HEAD_Y - BASE_Y) * t - 230 * 4 * t * (1 - t);
    dotR = DOT_R + (HEAD_R - DOT_R) * t;
  }

  const lineFade = interpolate(frame, [FOLD + FOLD_LEN, HOP + 6], [1, 0], clamp);
  const numbersFade = interpolate(frame, [FOLD, FOLD + 8], [1, 0], clamp);
  const textOut = interpolate(frame, [HOP + 2, HOP + 14], [0, 1], clamp);
  const logoWipe = interpolate(frame, [HOP + 4, LANDED + 2], [0, 1300], { ...clamp, easing: MOVE });
  const flag = interpolate(frame, [LANDED, LANDED + 9], [0, 1], {
    ...clamp,
    easing: Easing.spring({ damping: 14 }),
  });
  const ring = (delay: number) => {
    const t = interpolate(frame, [LANDED + delay, LANDED + delay + 24], [0, 1], { ...clamp, easing: OUT });
    return { r: HEAD_R + t * 170, o: frame >= LANDED + delay ? 0.5 * (1 - t) : 0 };
  };
  const ringA = ring(0);
  const ringB = ring(7);

  const push = interpolate(frame, [WORDS_UP, FOLD, HOP], [1, 1.03, 1], {
    ...clamp,
    easing: [Easing.bezier(0.33, 0, 0.67, 1), MOVE],
  });

  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <AbsoluteFill style={{ scale: push }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
          <defs>
            <clipPath id="sig-logo-wipe">
              <rect x={-30} y={-40} width={logoWipe + 30} height={640} />
            </clipPath>
          </defs>

          {/* Route, later the baseline */}
          {frame < FOLD ? (
            <polyline
              points={ROUTE_X.map((x, i) => `${x},${routeY[i]}`).join(" ")}
              fill="none"
              stroke={PAPER}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - run}
              opacity={interpolate(frame, [WORDS_UP, WORDS_UP + 12], [1, 0.35], clamp)}
            />
          ) : (
            <line
              x1={L.lefts[0]}
              y1={BASE_Y}
              x2={L.end}
              y2={BASE_Y}
              stroke={PAPER}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.35 * lineFade}
            />
          )}

          {/* Song breaks: one marker where each song (word) starts */}
          {SONG_VERTEX.map((v, i) => {
            if (run < vertexProgress(v) || frame >= HOP + 6) {
              return null;
            }
            const x = frame < FOLD ? ROUTE_X[v] : L.lefts[i];
            const y = frame < FOLD ? routeY[v] : BASE_Y;
            const pop = interpolate(
              frame,
              [RUN_START + vertexProgress(v) * (RUN_END - RUN_START), RUN_START + vertexProgress(v) * (RUN_END - RUN_START) + 6],
              [0, 1],
              { ...clamp, easing: OUT },
            );
            return (
              <circle
                key={v}
                cx={x}
                cy={y}
                r={8 * pop}
                fill={INK}
                stroke={PAPER}
                strokeWidth={3}
                opacity={lineFade}
              />
            );
          })}

          {/* Logo: letters wipe in while the dot hops up */}
          {frame >= HOP ? (
            <g transform={`translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`} clipPath="url(#sig-logo-wipe)">
              <path d={PATH_SWOOSH} fill={PAPER} />
              <path d={PATH_R} fill={PAPER} />
              <path d={PATH_I} fill={PAPER} />
              <path d={PATH_S} fill={PAPER} />
              <path d={PATH_E} fill={PAPER} />
              <path
                d={PATH_FLAG}
                fill={PAPER}
                style={{ transformBox: "fill-box", transformOrigin: "0% 100%", scale: `${flag}` }}
              />
            </g>
          ) : null}

          {/* Sound ripple on landing */}
          {frame >= LANDED ? (
            <>
              <circle cx={HEAD_X} cy={HEAD_Y} r={ringA.r} fill="none" stroke={PAPER} strokeWidth={3} opacity={ringA.o} />
              <circle cx={HEAD_X} cy={HEAD_Y} r={ringB.r} fill="none" stroke={PAPER} strokeWidth={3} opacity={ringB.o} />
            </>
          ) : null}

          {/* Runner dot / note head */}
          <circle cx={dotX} cy={dotY} r={dotR} fill={PAPER} />
        </svg>

        {/* Words and song numbers */}
        {ROWS.map((row, i) => {
          const v = SONG_VERTEX[i];
          const reached = run >= vertexProgress(v);
          const rise = interpolate(frame, [WORDS_UP + i * 3, WORDS_UP + i * 3 + 14], [1, 0], {
            ...clamp,
            easing: OUT,
          });
          const right = L.lefts[i] + L.widths[i];
          const lit = frame >= SWEEP && frame < FOLD
            ? interpolate(dotX, [L.lefts[i] - 30, L.lefts[i] + 10, right, right + 90], [0, 1, 1, 0], clamp)
            : 0;
          const tailGray = Math.round(130 + 125 * lit);
          const numberY = interpolate(flat, [0, 1], [ROUTE_Y[v] - 54, TEXT_Y - 128]);

          return (
            <div key={row.initial}>
              <div
                style={{
                  position: "absolute",
                  left: (frame < FOLD ? ROUTE_X[v] : L.lefts[i]) - 2,
                  top: numberY,
                  fontFamily: "Montserrat",
                  fontWeight: 500,
                  fontSize: 28,
                  letterSpacing: "0.1em",
                  color: "#6E6E6E",
                  opacity: (reached ? 1 : 0) * numbersFade,
                }}
              >
                {`0${i + 1}`}
              </div>

              <div
                style={{
                  position: "absolute",
                  left: L.lefts[i],
                  top: TEXT_Y - FONT_SIZE / 2,
                  height: FONT_SIZE,
                  display: "flex",
                  alignItems: "center",
                  fontFamily: "Montserrat",
                  fontSize: FONT_SIZE,
                  lineHeight: `${FONT_SIZE}px`,
                  whiteSpace: "nowrap",
                  // Words rise out of the baseline.
                  clipPath: `inset(-60px -30px ${FONT_SIZE / 2 - (BASE_Y - TEXT_Y)}px -30px)`,
                  opacity: 1 - textOut,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", translate: `0px ${rise * 150}px` }}>
                  <span style={{ fontWeight: 700, color: PAPER }}>{row.initial}</span>
                  <span
                    style={{
                      display: "inline-flex",
                      width: row.tailW * open,
                      clipPath: "inset(-60px 0px -90px 0px)",
                    }}
                  >
                    <span
                      style={{
                        flexShrink: 0,
                        fontWeight: 500,
                        color: `rgb(${tailGray}, ${tailGray}, ${tailGray})`,
                        opacity: 1 - closing * closing,
                      }}
                    >
                      {row.tail}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Tagline */}
        <div
          style={{
            position: "absolute",
            top: LOGO_Y + 552 * LOGO_SCALE + 64,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            fontFamily: "Montserrat",
            fontWeight: 500,
            fontSize: 32,
            letterSpacing: "0.32em",
            color: "#8A8A8A",
            whiteSpace: "pre",
          }}
        >
          {"RUN IN SOUND ENERGY".split("").map((ch, k) => (
            <span
              key={k}
              style={{
                display: "inline-block",
                opacity: interpolate(frame, [TAGLINE + k, TAGLINE + k + 8], [0, 1], clamp),
                translate: `0px ${interpolate(frame, [TAGLINE + k, TAGLINE + k + 10], [12, 0], {
                  ...clamp,
                  easing: OUT,
                })}px`,
              }}
            >
              {ch}
            </span>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

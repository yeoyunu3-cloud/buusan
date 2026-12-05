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
// Heavy italic to echo the slanted, sporty RISE lettering.
loadKanit("italic", { weights: ["800"], subsets: ["latin"] });

// Speed version of 시점-2, built around running to music: every cut lands on a
// beat of a 170 BPM running track, and fast moves leave crisp speed lines
// instead of blur (camera swing, fold, the dot's hop, a burst on landing).
// Base: the final intro with one viewpoint shift: "Run In Sound Energy" is first
// seen from the side at an angle as solid, extruded letters, receding into the distance like running
// alongside it, and the camera swings round to face it just as the words fold
// into RISE. Everything after that matches the final intro. Computed per frame.

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";

const FONT_SIZE = 130;
const K = FONT_SIZE / 160; // Kanit 800 italic widths below were measured at 160px
const TIGHT_GAP = 16;
const WORD_GAP = 46;
const TEXT_Y = 540;
const MASK_Y = TEXT_Y + 92; // words rise out from behind this line
const ROWS = [
  { initial: "R", tail: "un", initialW: 103.2 * K, tailW: 197.1 * K },
  { initial: "I", tail: "n", initialW: 47.4 * K, tailW: 98.6 * K },
  { initial: "S", tail: "ound", initialW: 89.3 * K, tailW: 392 * K },
  { initial: "E", tail: "nergy", initialW: 89.1 * K, tailW: 447.7 * K },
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

// Timeline on a 170 BPM beat grid (30fps).
const BPM = 170;
const BEAT = (30 * 60) / BPM;
const beat = (n: number) => Math.round(n * BEAT);
const WORDS_UP = 2;
const FOLD = beat(4);
const FOLDED = beat(6);
const DOT_POP = beat(7);
const HOP = beat(8);
const LANDED = beat(10);
const TAGLINE = beat(11);

// Speed lines: one generated template.
const STREAKS = new Array(30).fill(true).map((_, i) => ({
  y: 540 + (random(`sy-${i}`) - 0.5) * 420,
  len: 140 + random(`sl-${i}`) * 420,
  speed: 70 + random(`sv-${i}`) * 90,
  phase: random(`sp-${i}`) * 2600,
  width: 2 + random(`sw-${i}`) * 2.5,
  alpha: 0.45 + random(`sa-${i}`) * 0.55,
}));
const BURST = new Array(20).fill(true).map((_, i) => ({
  side: i % 2 === 0 ? -1 : 1,
  y: (random(`by-${i}`) - 0.5) * 320,
  reach: 500 + random(`br-${i}`) * 900,
  start: 180 + random(`bs-${i}`) * 220,
  width: 2 + random(`bw-${i}`) * 3,
}));
const TRAIL = 6;

// Two beats flip the frame: the fold (to white) and the landing (back to black).
const FLIPS = [FOLDED, LANDED];

// Letter thickness: copies stacked behind the face.
const DEPTH_LAYERS = Array.from({ length: 14 }, (_, k) => 14 - k);
const DEPTH_STEP = 2.6;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

export const RiseIntroSpeed: React.FC = () => {
  const frame = useCurrentFrame();

  const inverted = FLIPS.filter((f) => frame >= f).length % 2 === 1;
  const bg = inverted ? PAPER : INK;
  const fg = inverted ? INK : PAPER;

  const closing = interpolate(frame, [FOLD, FOLDED], [0, 1], { ...clamp, easing: MOVE });
  const open = 1 - closing;
  const L = layout(open);

  // The dot pops out beside RISE, then hops up onto the "i".
  const hop = interpolate(frame, [HOP, LANDED], [0, 1], { ...clamp, easing: MOVE });
  const dotX = DOT_START_X + (HEAD_X - DOT_START_X) * hop;
  const dotY = DOT_START_Y + (HEAD_Y - DOT_START_Y) * hop - 220 * 4 * hop * (1 - hop);
  const dotR =
    interpolate(frame, [DOT_POP, DOT_POP + 5], [0, DOT_R], { ...clamp, easing: OUT }) +
    (HEAD_R - DOT_R) * hop;

  // Speed: how fast the camera turns and the words fold, plus a landing burst.
  const viewAt = (f: number) => interpolate(f, [0, FOLD], [0, 1], { ...clamp, easing: MOVE });
  const closeAt = (f: number) => interpolate(f, [FOLD, FOLDED], [0, 1], { ...clamp, easing: MOVE });
  const speed = Math.min(
    1,
    Math.abs(viewAt(frame) - viewAt(frame - 1)) * 34 + Math.abs(closeAt(frame) - closeAt(frame - 1)) * 22,
  );
  const burstT = interpolate(frame, [LANDED, LANDED + 9], [0, 1], { ...clamp, easing: OUT });
  const burstOn = frame >= LANDED && frame < LANDED + 9;
  const dotAt = (f: number): [number, number] => {
    const h = interpolate(f, [HOP, LANDED], [0, 1], { ...clamp, easing: MOVE });
    return [
      DOT_START_X + (HEAD_X - DOT_START_X) * h,
      DOT_START_Y + (HEAD_Y - DOT_START_Y) * h - 220 * 4 * h * (1 - h),
    ];
  };
  const trailOn = frame > HOP && frame <= LANDED;

  const textOut = interpolate(frame, [HOP, HOP + 10], [0, 1], clamp);
  const logoWipe = interpolate(frame, [HOP + 2, LANDED], [0, 1300], { ...clamp, easing: MOVE });
  const flag = interpolate(frame, [LANDED, LANDED + 8], [0, 1], {
    ...clamp,
    easing: Easing.spring({ damping: 14 }),
  });

  // Viewpoint: from looking along the ground to facing the words, done by the fold.
  const view = interpolate(frame, [0, FOLD], [0, 1], { ...clamp, easing: MOVE });
  const camera = `translateX(${-230 * (1 - view)}px) rotateY(${-52 * (1 - view)}deg) rotateX(${22 * (1 - view)}deg)`;
  // The extrusion shows while the camera is angled and fades as it squares up.
  const depthFade = interpolate(view, [0.6, 0.95], [1, 0], clamp);
  const depthOn = depthFade > 0;
  const depthColor = (k: number) => {
    const g = Math.round(150 - (k / DEPTH_LAYERS.length) * 110);
    return `rgb(${g},${g},${g})`;
  };

  const renderWords = (ink: string) => (
    <>
            {ROWS.map((row, i) => {
        const rise = interpolate(frame, [WORDS_UP + i * 2, WORDS_UP + i * 2 + 14], [1, 0], {
          ...clamp,
          easing: OUT,
        });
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
              clipPath: `inset(-60px -30px ${FONT_SIZE / 2 - (MASK_Y - TEXT_Y)}px -30px)`,
              opacity: 1 - textOut,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", translate: `0px ${rise * 150}px` }}>
              <span style={{ color: ink }}>{row.initial}</span>
              <span
                style={{
                  display: "inline-flex",
                  width: row.tailW * open,
                  // Leave room for the italic overhang, but clip tight while folding.
                  clipPath: `inset(-60px ${closing > 0 ? 0 : -24}px -90px 0px)`,
                }}
              >
                <span
                  style={{
                    flexShrink: 0,
                    color: ink,
                    opacity: 1 - closing * closing,
                  }}
                >
                  {row.tail}
                </span>
              </span>
            </div>
          </div>
        );
      })}
    </>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      {/* Speed lines */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {speed > 0.02
          ? STREAKS.map((st, i) => {
              const x = ((((st.phase - frame * st.speed) % 2600) + 2600) % 2600) - 300;
              return (
                <line
                  key={i}
                  x1={x}
                  y1={st.y}
                  x2={x + st.len * (0.4 + 0.6 * speed)}
                  y2={st.y}
                  stroke={fg}
                  strokeWidth={st.width}
                  strokeLinecap="round"
                  opacity={speed * st.alpha}
                />
              );
            })
          : null}
        {burstOn
          ? BURST.map((b, i) => {
              const x0 = 960 + b.side * (b.start + b.reach * burstT);
              const len = 260 * (1 - burstT) + 30;
              return (
                <line
                  key={i}
                  x1={x0}
                  y1={HEAD_Y + 80 + b.y}
                  x2={x0 + b.side * len}
                  y2={HEAD_Y + 80 + b.y}
                  stroke={fg}
                  strokeWidth={b.width}
                  strokeLinecap="round"
                  opacity={1 - burstT}
                />
              );
            })
          : null}
        {trailOn
          ? new Array(TRAIL).fill(true).map((_, i) => {
              const [x1, y1] = dotAt(frame - i);
              const [x2, y2] = dotAt(frame - i - 1);
              return (
                <line
                  key={i}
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
      <AbsoluteFill style={{ perspective: 800, perspectiveOrigin: "50% 45%" }}>
        <AbsoluteFill
          style={{ transform: camera, transformOrigin: "50% 50%", transformStyle: "preserve-3d" }}
        >
          {/* Depth: stacked copies behind the face give the letters thickness */}
          {depthOn
            ? DEPTH_LAYERS.map((k) => (
                <AbsoluteFill
                  key={k}
                  style={{
                    transform: `translateZ(${-k * DEPTH_STEP}px)`,
                    opacity: depthFade,
                  }}
                >
                  {renderWords(depthColor(k))}
                </AbsoluteFill>
              ))
            : null}
          {/* Face */}
          <AbsoluteFill>{renderWords(fg)}</AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>

      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="speed-logo-wipe">
            <rect x={-30} y={-40} width={logoWipe + 30} height={640} />
          </clipPath>
        </defs>

        {/* Logo */}
        {frame >= HOP ? (
          <g transform={`translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`}>
            <g clipPath="url(#speed-logo-wipe)">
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

        {/* Dot / note head */}
        {frame >= DOT_POP ? <circle cx={dotX} cy={dotY} r={dotR} fill={fg} /> : null}
      </svg>

      {/* Tagline */}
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
          opacity: interpolate(frame, [TAGLINE, TAGLINE + 14], [0, 1], clamp),
        }}
      >
        RUN IN SOUND ENERGY
      </div>
    </AbsoluteFill>
  );
};

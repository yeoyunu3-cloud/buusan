import { loadFont as loadKanit } from "@remotion/google-fonts/Kanit";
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

loadFont("normal", { weights: ["500"], subsets: ["latin"] });
// Heavy italic to echo the slanted, sporty RISE lettering.
loadKanit("italic", { weights: ["800"], subsets: ["latin"] });

// Modern cut of 시점-2: expo easing, motion blur on fast moves, a focus-pull
// logo reveal and a tracking-in tagline. No logo camera moves.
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
const LOGO_CENTER_Y = LOGO_Y + (552 * LOGO_SCALE) / 2;
const DOT_START_X = layout(0).end + 30;
const DOT_START_Y = TEXT_Y + 34;

// Timeline (30fps, 6.5s)
const WORDS_UP = 4;
const FOLD = 44;
const FOLD_LEN = 20;
const FOLDED = FOLD + FOLD_LEN;
const DOT_POP = FOLDED + 12; // let RISE sit on white for a beat first
const HOP = DOT_POP + 8;
const LANDED = HOP + 22;
const TAGLINE = LANDED + 14;

// Two beats flip the frame: the fold (to white) and the landing (back to black).
const FLIPS = [FOLDED, LANDED];

// Letter thickness: copies stacked behind the face.
const DEPTH_LAYERS = Array.from({ length: 14 }, (_, k) => 14 - k);
const DEPTH_STEP = 2.6;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const MOVE = Easing.bezier(0.87, 0, 0.13, 1); // expo in-out: snappy, then settles

export const RiseIntroModern: React.FC = () => {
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

  const textOut = interpolate(frame, [HOP, HOP + 10], [0, 1], clamp);
  // Logo pulls into focus while the dot hops, landing sharp.
  const logoIn = interpolate(frame, [HOP + 2, LANDED], [0, 1], { ...clamp, easing: OUT });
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

  // Motion blur scales with how fast the camera turns and the words fold.
  const viewAt = (f: number) => interpolate(f, [0, FOLD], [0, 1], { ...clamp, easing: MOVE });
  const closeAt = (f: number) => interpolate(f, [FOLD, FOLDED], [0, 1], { ...clamp, easing: MOVE });
  const motionBlur = Math.min(
    9,
    Math.abs(viewAt(frame) - viewAt(frame - 1)) * 180 +
      Math.abs(closeAt(frame) - closeAt(frame - 1)) * 120,
  );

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
      <AbsoluteFill
        style={{ perspective: 800, perspectiveOrigin: "50% 45%", filter: `blur(${motionBlur}px)` }}
      >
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

        {/* Logo */}
        {frame >= HOP ? (
          <g
            transform={`translate(960 ${LOGO_CENTER_Y}) scale(${1.08 - 0.08 * logoIn}) translate(-960 ${-LOGO_CENTER_Y}) translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`}
            style={{ filter: `blur(${22 * (1 - logoIn)}px)`, opacity: logoIn }}
          >
            <g>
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
          letterSpacing: `${interpolate(frame, [TAGLINE, TAGLINE + 24], [0.9, 0.32], {
            ...clamp,
            easing: OUT,
          })}em`,
          filter: `blur(${interpolate(frame, [TAGLINE, TAGLINE + 16], [8, 0], clamp)}px)`,
          color: "#8A8A8A",
          opacity: interpolate(frame, [TAGLINE, TAGLINE + 14], [0, 1], clamp),
        }}
      >
        RUN IN SOUND ENERGY
      </div>
    </AbsoluteFill>
  );
};

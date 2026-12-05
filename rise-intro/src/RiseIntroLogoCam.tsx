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

// Logo camera version: same opening angle and white RISE beat as 시점-2, then
// after the dot lands the extruded logo goes through a run of camera moves
// (orbit, low/high angles, roll, push) before locking front-on.
// Opening: the final intro with one viewpoint shift: "Run In Sound Energy" is first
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
// Logo camera keyframes, in frames after landing.
const CAM_T = [0, 14, 30, 44, 58, 68];
const CAM_ROT_Y = [0, -38, 32, -14, 9, 0];
const CAM_ROT_X = [0, 20, -26, 40, -6, 0];
const CAM_ROT_Z = [0, -5, 7, 0, -2, 0];
const CAM_SCALE = [1, 1.06, 0.9, 1.14, 0.98, 1];
const SETTLED = LANDED + CAM_T[CAM_T.length - 1];
const TAGLINE = SETTLED + 4;

// Two beats flip the frame: the fold (to white) and the landing (back to black).
const FLIPS = [FOLDED, LANDED];

// Letter thickness: copies stacked behind the face.
const DEPTH_LAYERS = Array.from({ length: 14 }, (_, k) => 14 - k);
const DEPTH_STEP = 2.6;
const LOGO_DEPTH = Array.from({ length: 16 }, (_, k) => 16 - k);
const LOGO_DEPTH_STEP = 3;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

export const RiseIntroLogoCam: React.FC = () => {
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

  // Logo camera: keyframed orbit after landing, flat before.
  const since = frame - LANDED;
  const camOpts = { ...clamp, easing: CAM_T.slice(1).map(() => MOVE) };
  const camY = since > 0 ? interpolate(since, CAM_T, CAM_ROT_Y, camOpts) : 0;
  const camX = since > 0 ? interpolate(since, CAM_T, CAM_ROT_X, camOpts) : 0;
  const camZ = since > 0 ? interpolate(since, CAM_T, CAM_ROT_Z, camOpts) : 0;
  const camS = since > 0 ? interpolate(since, CAM_T, CAM_SCALE, camOpts) : 1;
  const logoCam = `scale(${camS}) rotateY(${camY}deg) rotateX(${camX}deg) rotateZ(${camZ}deg)`;
  const logoAngle = Math.max(Math.abs(camY) / 38, Math.abs(camX) / 40);
  const logoDepthFade = interpolate(logoAngle, [0.03, 0.25], [0, 1], clamp);
  const logoDepthOn = logoDepthFade > 0;
  const logoDepthColor = (k: number) => {
    const g = Math.round(160 - (k / LOGO_DEPTH.length) * 120);
    return `rgb(${g},${g},${g})`;
  };
  const renderLogo = (ink: string, key: string) => (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id={`logocam-wipe-${key}`}>
          <rect x={-30} y={-40} width={logoWipe + 30} height={640} />
        </clipPath>
      </defs>
      <g transform={`translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`}>
        <g clipPath={`url(#logocam-wipe-${key})`}>
          <path d={PATH_SWOOSH} fill={ink} />
          <path d={PATH_R} fill={ink} />
          <path d={PATH_I} fill={ink} />
          <path d={PATH_S} fill={ink} />
          <path d={PATH_E} fill={ink} />
          <path
            d={PATH_FLAG}
            fill={ink}
            style={{ transformBox: "fill-box", transformOrigin: "0% 100%", scale: `${flag}` }}
          />
        </g>
        {frame >= LANDED ? <circle cx={HEAD.x} cy={HEAD.y} r={HEAD.r} fill={ink} /> : null}
      </g>
    </svg>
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

        {/* Dot, until it lands and becomes part of the logo */}
        {frame >= DOT_POP && frame < LANDED ? (
          <circle cx={dotX} cy={dotY} r={dotR} fill={fg} />
        ) : null}
      </svg>

      {/* Logo in 3D: extruded copies behind the face, moved by the logo camera */}
      {frame >= HOP ? (
        <AbsoluteFill style={{ perspective: 1000, perspectiveOrigin: `50% ${LOGO_CENTER_Y}px` }}>
          <AbsoluteFill
            style={{
              transform: logoCam,
              transformOrigin: `960px ${LOGO_CENTER_Y}px`,
              transformStyle: "preserve-3d",
            }}
          >
            {logoDepthOn
              ? LOGO_DEPTH.map((k) => (
                  <AbsoluteFill
                    key={k}
                    style={{ transform: `translateZ(${-k * LOGO_DEPTH_STEP}px)`, opacity: logoDepthFade }}
                  >
                    {renderLogo(logoDepthColor(k), `d${k}`)}
                  </AbsoluteFill>
                ))
              : null}
            <AbsoluteFill>{renderLogo(fg, "face")}</AbsoluteFill>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}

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

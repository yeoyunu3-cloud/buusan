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

// "Precision Tactile Snap": the horizontal acronym in brushed metal.
// Each word glides out on a curved path leaning ~10° into the motion, then
// locks upright with zero bounce and a glint across its edge. Folding mirrors
// it. Starts as a macro close-up on the R. Choreography is computed per frame.

const INK = "#0A0A0A";
const FONT_SIZE = 130;
const K = FONT_SIZE / 160; // widths below were measured at 160px
const TIGHT_GAP = 16;
const WORD_GAP = 46;
const TILT = 10;

const ROWS = [
  { initial: "R", tail: "un", initialW: 117.7 * K, tailW: 217.2 * K },
  { initial: "I", tail: "n", initialW: 52.5 * K, tailW: 108.9 * K },
  { initial: "S", tail: "ound", initialW: 102 * K, tailW: 427.9 * K },
  { initial: "E", tail: "nergy", initialW: 107.4 * K, tailW: 470.1 * K },
];

// Timeline (30fps)
const GLIDE = 16; // travel time
const SNAP = 3; // lock time
const OPEN = (i: number) => 22 + i * 12;
const FOLD = (i: number) => 146 + (ROWS.length - 1 - i) * 10;
const RISE_GLINT = 200;
const LOGO_IN = 214;
const LOGO_GLINT = 238;
const TAGLINE = 244;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GLIDE_EASE = Easing.bezier(0.45, 0, 0.55, 1); // ease-in-out, weighted
const LOCK = Easing.bezier(0.2, 0.9, 0.3, 1); // fast settle, no overshoot
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

// Brushed metal text: bright top, dark horizon line, soft bottom.
const metal = (shift: number, dim: number): React.CSSProperties => ({
  backgroundImage: `linear-gradient(180deg,
    rgb(${250 - dim},${250 - dim},${250 - dim}) 0%,
    rgb(${196 - dim},${196 - dim},${196 - dim}) 42%,
    rgb(${96 - dim / 2},${96 - dim / 2},${96 - dim / 2}) 54%,
    rgb(${150 - dim},${150 - dim},${150 - dim}) 70%,
    rgb(${224 - dim},${224 - dim},${224 - dim}) 100%)`,
  backgroundSize: "100% 140%",
  backgroundPosition: `0% ${50 + shift}%`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

// A narrow diagonal highlight passing over the glyphs.
const glint = (p: number): React.CSSProperties => ({
  backgroundImage:
    "linear-gradient(105deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 60%)",
  backgroundSize: "300% 100%",
  backgroundPosition: `${100 - p * 100}% 0%`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

const wordState = (frame: number, i: number) => {
  const o = OPEN(i);
  const f = FOLD(i);
  const out = interpolate(frame, [o, o + GLIDE], [0, 1], { ...clamp, easing: GLIDE_EASE });
  const back = interpolate(frame, [f, f + GLIDE], [0, 1], { ...clamp, easing: GLIDE_EASE });
  const open = out * (1 - back);
  // Lean into the motion, hold, then lock upright.
  const tilt =
    frame < f
      ? interpolate(frame, [o, o + GLIDE - 2, o + GLIDE, o + GLIDE + SNAP], [0, TILT, TILT, 0], {
          ...clamp,
          easing: [GLIDE_EASE, Easing.linear, LOCK],
        })
      : interpolate(frame, [f, f + GLIDE - 2, f + GLIDE, f + GLIDE + SNAP], [0, -TILT, -TILT, 0], {
          ...clamp,
          easing: [GLIDE_EASE, Easing.linear, LOCK],
        });
  // Curved trajectory: the tail rides a shallow arc on the way out and back.
  const arc = -26 * Math.sin(Math.PI * (frame < f ? out : back));
  const lockAt = frame < f ? o + GLIDE : f + GLIDE;
  const glintP = interpolate(frame, [lockAt, lockAt + 9], [0, 1], clamp);
  const glintOn = frame >= lockAt && frame < lockAt + 9 ? 1 : 0;
  return { open, tilt, arc, glintP, glintOn };
};

const LogoShapes: React.FC<{ readonly fill: string }> = ({ fill }) => (
  <>
    <path d={PATH_SWOOSH} fill={fill} />
    <path d={PATH_R} fill={fill} />
    <path d={PATH_I} fill={fill} />
    <path d={PATH_S} fill={fill} />
    <path d={PATH_E} fill={fill} />
    <path d={PATH_FLAG} fill={fill} />
    <circle cx={645.067} cy={151.406} r={39.8} fill={fill} />
  </>
);

export const RiseIntroSnap: React.FC = () => {
  const frame = useCurrentFrame();
  const states = ROWS.map((_, i) => wordState(frame, i));

  const widths = ROWS.map((r, i) => r.initialW + r.tailW * states[i].open);
  const gaps = ROWS.slice(0, -1).map(
    (_, i) =>
      TIGHT_GAP + (WORD_GAP - TIGHT_GAP) * Math.max(states[i].open, states[i + 1].open),
  );
  const total = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  const lefts = ROWS.map(
    (_, i) =>
      960 - total / 2 + widths.slice(0, i).reduce((a, b) => a + b, 0) +
      gaps.slice(0, i).reduce((a, b) => a + b, 0),
  );

  // Macro close-up on the R, pulling back as the words unfold.
  const compactTotal =
    ROWS.reduce((s, r) => s + r.initialW, 0) + TIGHT_GAP * (ROWS.length - 1);
  const rCenter = 960 - compactTotal / 2 + ROWS[0].initialW / 2;
  const cam = interpolate(frame, [12, 88], [0, 1], { ...clamp, easing: MOVE });
  const camScale = 2.6 + (1 - 2.6) * cam;
  const camX = (960 - rCenter) * 2.6 * (1 - cam);

  // Soft studio highlight drifting over the metal while it holds.
  const drift = interpolate(frame, [0, 270], [-14, 14], clamp);

  const riseGlint = interpolate(frame, [RISE_GLINT, RISE_GLINT + 12], [0, 1], clamp);
  const riseGlintOn = frame >= RISE_GLINT && frame < RISE_GLINT + 12 ? 1 : 0;
  const textOut = interpolate(frame, [LOGO_IN - 2, LOGO_IN + 10], [0, 1], clamp);
  const logoIn = interpolate(frame, [LOGO_IN, LOGO_IN + 18], [0, 1], { ...clamp, easing: OUT });
  const logoGlint = interpolate(frame, [LOGO_GLINT, LOGO_GLINT + 16], [-400, 1700], clamp);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: INK,
        backgroundImage:
          "radial-gradient(ellipse 55% 45% at 50% 46%, #1D1D1F 0%, #0A0A0A 70%)",
      }}
    >
      <AbsoluteFill
        style={{
          scale: camScale,
          translate: `${camX}px 0px`,
          opacity: textOut < 1 ? 1 - textOut : 0,
        }}
      >
        {ROWS.map((row, i) => {
          const s = states[i];
          const lit = Math.max(s.glintOn, riseGlintOn);
          const glintPos = s.glintOn ? s.glintP : riseGlint;
          return (
            <div
              key={row.initial}
              style={{
                position: "absolute",
                left: lefts[i],
                top: 540 - FONT_SIZE / 2,
                height: FONT_SIZE,
                display: "flex",
                alignItems: "center",
                fontFamily: "Montserrat",
                fontSize: FONT_SIZE,
                lineHeight: `${FONT_SIZE}px`,
                whiteSpace: "nowrap",
                rotate: `${s.tilt}deg`,
                transformOrigin: `${row.initialW / 2}px 85%`,
                opacity: interpolate(frame, [0, 8], [0, 1], clamp),
              }}
            >
              {/* Initial */}
              <span style={{ position: "relative", display: "inline-block", fontWeight: 700 }}>
                <span style={metal(drift + s.tilt * 1.6, 0)}>{row.initial}</span>
                {lit ? (
                  <span style={{ position: "absolute", inset: 0, ...glint(glintPos) }}>
                    {row.initial}
                  </span>
                ) : null}
              </span>
              {/* Tail rides out along an arc, clipped at the initial */}
              <span
                style={{
                  display: "inline-flex",
                  width: row.tailW * s.open,
                  clipPath: "inset(-80px 0px -100px 0px)",
                }}
              >
                <span
                  style={{
                    position: "relative",
                    display: "inline-block",
                    flexShrink: 0,
                    fontWeight: 500,
                    translate: `${-row.tailW * (1 - s.open) * 0.35}px ${s.arc}px`,
                  }}
                >
                  <span style={metal(drift + s.tilt * 1.6, 34)}>{row.tail}</span>
                  {lit ? (
                    <span style={{ position: "absolute", inset: 0, ...glint(glintPos) }}>
                      {row.tail}
                    </span>
                  ) : null}
                </span>
              </span>
            </div>
          );
        })}
      </AbsoluteFill>

      {/* Logo in brushed metal with a glint sweep */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          opacity: logoIn,
        }}
      >
        <svg
          width={900}
          height={382}
          viewBox="0 0 1300 552"
          style={{ overflow: "visible", scale: 1.05 - 0.05 * logoIn }}
        >
          <defs>
            <linearGradient id="snap-metal" x1="0" y1="0" x2="0" y2="552" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#F6F6F6" />
              <stop offset="0.42" stopColor="#C4C4C4" />
              <stop offset="0.55" stopColor="#6A6A6A" />
              <stop offset="0.72" stopColor="#A6A6A6" />
              <stop offset="1" stopColor="#E2E2E2" />
            </linearGradient>
            <linearGradient
              id="snap-glint"
              gradientUnits="userSpaceOnUse"
              x1={logoGlint - 160}
              y1={0}
              x2={logoGlint + 40}
              y2={552}
            >
              <stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
              <stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.95} />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <LogoShapes fill="url(#snap-metal)" />
          {frame >= LOGO_GLINT && frame < LOGO_GLINT + 16 ? (
            <LogoShapes fill="url(#snap-glint)" />
          ) : null}
        </svg>
        <div
          style={{
            marginTop: 60,
            fontFamily: "Montserrat",
            fontWeight: 500,
            fontSize: 32,
            color: "#8A8A8A",
            opacity: interpolate(frame, [TAGLINE, TAGLINE + 14], [0, 1], clamp),
            letterSpacing: `${interpolate(frame, [TAGLINE, TAGLINE + 22], [0.5, 0.32], {
              ...clamp,
              easing: OUT,
            })}em`,
          }}
        >
          RUN IN SOUND ENERGY
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

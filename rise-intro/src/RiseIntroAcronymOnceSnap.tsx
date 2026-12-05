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

// 6-3 with a tactile snap: RISE opens into "Run In Sound Energy" in one move
// with every word leaning ~10° into the motion, then locking upright with no
// bounce. Folding back mirrors it. Choreography is computed per frame.

const INK = "#0A0A0A";
const FONT_SIZE = 130;
const K = FONT_SIZE / 160; // widths below were measured at 160px
const TIGHT_GAP = 16;
const WORD_GAP = 46;

const ROWS = [
  { initial: "R", tail: "un", initialW: 117.7 * K, tailW: 217.2 * K },
  { initial: "I", tail: "n", initialW: 52.5 * K, tailW: 108.9 * K },
  { initial: "S", tail: "ound", initialW: 102 * K, tailW: 427.9 * K },
  { initial: "E", tail: "nergy", initialW: 107.4 * K, tailW: 470.1 * K },
];

// Timeline (30fps)
const ENTER = (i: number) => 6 + i * 4;
const OPEN = 34;
const OPEN_LEN = 18;
const LETTER_STEP = 1.5;
const SWEEP = 70;
const CLOSE = 118;
const CLOSE_LEN = 16;
const LOGO_IN = 150;
const TAGLINE = 178;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN = Easing.bezier(0.55, 0, 0.75, 0);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);
const GLIDE = Easing.bezier(0.45, 0, 0.55, 1); // weighted ease-in-out
const LOCK = Easing.bezier(0.2, 0.9, 0.3, 1); // fast settle, no overshoot
const TILT = 10;
const SNAP = 3;

const Logo: React.FC = () => (
  <>
    <path d={PATH_SWOOSH} fill="#FFFFFF" />
    <path d={PATH_R} fill="#FFFFFF" />
    <path d={PATH_I} fill="#FFFFFF" />
    <path d={PATH_S} fill="#FFFFFF" />
    <path d={PATH_E} fill="#FFFFFF" />
    <path d={PATH_FLAG} fill="#FFFFFF" />
    <circle cx={645.067} cy={151.406} r={39.8} fill="#FFFFFF" />
  </>
);

export const RiseIntroAcronymOnceSnap: React.FC = () => {
  const frame = useCurrentFrame();

  const opening = interpolate(frame, [OPEN, OPEN + OPEN_LEN], [0, 1], {
    ...clamp,
    easing: GLIDE,
  });
  const closing = interpolate(frame, [CLOSE, CLOSE + CLOSE_LEN], [0, 1], {
    ...clamp,
    easing: GLIDE,
  });
  const open = opening * (1 - closing);

  // Words lean into the motion, then lock upright the moment they arrive.
  const tilt =
    frame < CLOSE
      ? interpolate(
          frame,
          [OPEN, OPEN + OPEN_LEN - 2, OPEN + OPEN_LEN, OPEN + OPEN_LEN + SNAP],
          [0, TILT, TILT, 0],
          { ...clamp, easing: [GLIDE, Easing.linear, LOCK] },
        )
      : interpolate(
          frame,
          [CLOSE, CLOSE + CLOSE_LEN - 2, CLOSE + CLOSE_LEN, CLOSE + CLOSE_LEN + SNAP],
          [0, -TILT, -TILT, 0],
          { ...clamp, easing: [GLIDE, Easing.linear, LOCK] },
        );

  const widths = ROWS.map((r) => r.initialW + r.tailW * open);
  const gap = TIGHT_GAP + (WORD_GAP - TIGHT_GAP) * open;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (ROWS.length - 1);
  const lefts = ROWS.map(
    (_, i) => 960 - total / 2 + widths.slice(0, i).reduce((a, b) => a + b, 0) + gap * i,
  );

  const push = interpolate(frame, [0, CLOSE, CLOSE + 24], [1, 1.04, 1], {
    ...clamp,
    easing: [Easing.bezier(0.33, 0, 0.67, 1), MOVE],
  });
  const guide = interpolate(frame, [CLOSE + 6, CLOSE + 18], [1, 0], clamp);
  const guideDraw = interpolate(frame, [0, 28], [0, 1], { ...clamp, easing: OUT });
  const sweep = interpolate(frame, [SWEEP, SWEEP + 26], [0, 1], { ...clamp, easing: MOVE });
  const bright = interpolate(frame, [OPEN, OPEN + 6, OPEN + 30, OPEN + 46], [0, 1, 1, 0], clamp);
  const tailGray = Math.round(140 + 115 * bright);
  const riseOut = interpolate(frame, [LOGO_IN - 2, LOGO_IN + 12], [0, 1], {
    ...clamp,
    easing: IN,
  });
  const logoWipe = interpolate(frame, [LOGO_IN, LOGO_IN + 26], [0, 1300], {
    ...clamp,
    easing: MOVE,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <AbsoluteFill style={{ scale: push }}>
        {/* Guide line under the whole phrase */}
        <div
          style={{
            position: "absolute",
            left: lefts[0] - 30,
            top: 540 + 92,
            width: total + 60,
            height: 3,
            backgroundColor: "#3A3A3A",
            scale: `${guideDraw} 1`,
            opacity: guide,
          }}
        />

        {/* One underline sweep across the whole phrase */}
        <div
          style={{
            position: "absolute",
            left: lefts[0],
            top: 540 + 90,
            width: total,
            height: 7,
            backgroundColor: "#FFFFFF",
            clipPath: `inset(0px ${Math.max(0, 1 - sweep * 2) * 100}% 0px ${
              Math.max(0, sweep * 2 - 1) * 100
            }%)`,
          }}
        />

        {ROWS.map((row, i) => {
          const enter = ENTER(i);
          const tail = row.tail.split("");

          return (
            <div key={row.initial}>
              <div
                style={{
                  position: "absolute",
                  left: lefts[i],
                  top: 540 - 128,
                  fontFamily: "Montserrat",
                  fontWeight: 500,
                  fontSize: 28,
                  letterSpacing: "0.1em",
                  color: "#6E6E6E",
                  opacity: interpolate(frame, [enter + 4, enter + 14], [0, 1], clamp) * guide,
                }}
              >
                {`0${i + 1}`}
              </div>
              <div
                style={{
                  position: "absolute",
                  left: lefts[i] + 2,
                  top: 540 + 82,
                  width: 3,
                  height: 22,
                  backgroundColor: "#6E6E6E",
                  opacity: interpolate(frame, [enter + 4, enter + 14], [0, 1], clamp) * guide,
                }}
              />

              <div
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
                  opacity: 1 - riseOut,
                  translate: `${riseOut * (i - 1.5) * 90}px 0px`,
                  rotate: `${tilt}deg`,
                  transformOrigin: `${row.initialW / 2}px 85%`,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    fontWeight: 700,
                    color: "#FFFFFF",
                    clipPath: "inset(-20px -20px 0px -20px)",
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      translate: `0px ${interpolate(frame, [enter, enter + 14], [60, 0], {
                        ...clamp,
                        easing: OUT,
                      })}px`,
                      opacity: interpolate(frame, [enter, enter + 6], [0, 1], clamp),
                    }}
                  >
                    {row.initial}
                  </span>
                </span>
                {/* Tail: its box narrows on close, so it rolls back into the initial */}
                <span
                  style={{
                    display: "inline-flex",
                    width: row.tailW * open,
                    clipPath: "inset(-60px 0px -90px 0px)",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      flexShrink: 0,
                      opacity: 1 - closing * closing,
                    }}
                  >
                    {tail.map((ch, k) => {
                      const inAt = OPEN + k * LETTER_STEP;
                      const shown = interpolate(frame, [inAt, inAt + 10], [0, 1], {
                        ...clamp,
                        easing: OUT,
                      });
                      return (
                        <span
                          key={k}
                          style={{
                            display: "inline-block",
                            fontWeight: 500,
                            color: `rgb(${tailGray}, ${tailGray}, ${tailGray})`,
                            opacity: shown,
                            translate: `${(shown - 1) * 30}px 0px`,
                          }}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                </span>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>

      {/* Logo wipes in from the left */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          opacity: frame >= LOGO_IN ? 1 : 0,
        }}
      >
        <svg
          width={900}
          height={382}
          viewBox="0 0 1300 552"
          style={{
            overflow: "visible",
            scale: interpolate(frame, [LOGO_IN, LOGO_IN + 40], [1.06, 1], {
              ...clamp,
              easing: OUT,
            }),
          }}
        >
          <defs>
            <clipPath id="oncesnap-logo-wipe">
              <rect x={-20} y={-40} width={logoWipe + 20} height={640} />
            </clipPath>
          </defs>
          <g clipPath="url(#oncesnap-logo-wipe)">
            <Logo />
          </g>
        </svg>
        <div
          style={{
            marginTop: 60,
            display: "flex",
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
                opacity: interpolate(frame, [TAGLINE + k, TAGLINE + k + 10], [0, 1], clamp),
                translate: `0px ${interpolate(frame, [TAGLINE + k, TAGLINE + k + 12], [14, 0], {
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

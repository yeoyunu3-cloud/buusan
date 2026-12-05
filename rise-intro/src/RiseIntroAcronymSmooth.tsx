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

// The vertical acronym (6번) with steady, clean motion throughout:
// per-letter unfolding, a guide line with row numbers, underline sweeps,
// a slow camera push, letters dropping away, and a wipe-in logo.
// Choreography is computed per frame.

const INK = "#0A0A0A";
const FONT_SIZE = 160;
const ROW_GAP = 190;
const LETTER_GAP = 24;

const ROWS = [
  { initial: "R", tail: "un", initialW: 117.7, tailW: 217.2 },
  { initial: "I", tail: "n", initialW: 52.5, tailW: 108.9 },
  { initial: "S", tail: "ound", initialW: 102, tailW: 427.9 },
  { initial: "E", tail: "nergy", initialW: 107.4, tailW: 470.1 },
];

const BLOCK_W = Math.max(...ROWS.map((r) => r.initialW + r.tailW));
const COLUMN_X = 960 - BLOCK_W / 2 + 40;
const ROW_Y = ROWS.map((_, i) => 540 + (i - 1.5) * ROW_GAP);
const RISE_W =
  ROWS.reduce((s, r) => s + r.initialW, 0) + LETTER_GAP * (ROWS.length - 1);
const RISE_X = ROWS.map(
  (_, i) =>
    960 -
    RISE_W / 2 +
    ROWS.slice(0, i).reduce((s, r) => s + r.initialW + LETTER_GAP, 0),
);

// Timeline (30fps)
const ENTER = (i: number) => 6 + i * 5;
const OPEN = (i: number) => 36 + i * 14;
const LETTER_STEP = 2;
const SWEEP = (i: number) => 104 + i * 8;
const CLOSE = (i: number) => 150 + (ROWS.length - 1 - i) * 4;
const STAIR_X = 172;
const STAIR_Y = 184;
const RISE_SET = 202;
const LOGO_IN = 212;
const TAGLINE = 240;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN = Easing.bezier(0.55, 0, 0.75, 0);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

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

export const RiseIntroAcronymSmooth: React.FC = () => {
  const frame = useCurrentFrame();

  // Slow camera push while the list is up, released as it collapses.
  const push = interpolate(frame, [0, 150, 200], [1, 1.05, 1], {
    ...clamp,
    easing: [Easing.bezier(0.33, 0, 0.67, 1), MOVE],
  });
  const guide = interpolate(frame, [150, 164], [1, 0], clamp);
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
        {/* Guide line */}
        <div
          style={{
            position: "absolute",
            left: COLUMN_X - 46,
            top: ROW_Y[0] - 80,
            width: 3,
            height: ROW_Y[3] - ROW_Y[0] + 160,
            backgroundColor: "#3A3A3A",
            transformOrigin: "50% 0%",
            scale: `1 ${interpolate(frame, [0, 34], [0, 1], { ...clamp, easing: OUT })}`,
            opacity: guide,
          }}
        />

        {ROWS.map((row, i) => {
          const enter = ENTER(i);
          const open = OPEN(i);
          const close = CLOSE(i);
          const tail = row.tail.split("");
          const moveX = interpolate(frame, [STAIR_X + i * 2, STAIR_X + i * 2 + 16], [0, 1], {
            ...clamp,
            easing: MOVE,
          });
          const moveY = interpolate(frame, [STAIR_Y, RISE_SET], [0, 1], {
            ...clamp,
            easing: MOVE,
          });
          const x = COLUMN_X + (RISE_X[i] - COLUMN_X) * moveX;
          const y = ROW_Y[i] + (540 - ROW_Y[i]) * moveY;
          // While a word is unfolding it is bright; afterwards it settles grey.
          const active = interpolate(frame, [open, open + 4, open + 22, open + 34], [0, 1, 1, 0], clamp);
          const tailGray = Math.round(140 + 115 * active);
          const sweep = interpolate(frame, [SWEEP(i), SWEEP(i) + 14], [0, 1], {
            ...clamp,
            easing: MOVE,
          });

          return (
            <div key={row.initial}>
              {/* Row number */}
              <div
                style={{
                  position: "absolute",
                  left: COLUMN_X - 120,
                  top: ROW_Y[i] - 14,
                  fontFamily: "Montserrat",
                  fontWeight: 500,
                  fontSize: 30,
                  letterSpacing: "0.1em",
                  color: "#6E6E6E",
                  opacity: interpolate(frame, [enter + 4, enter + 14], [0, 1], clamp) * guide,
                }}
              >
                {`0${i + 1}`}
              </div>

              {/* Underline sweep */}
              <div
                style={{
                  position: "absolute",
                  left: COLUMN_X,
                  top: ROW_Y[i] + 74,
                  width: row.initialW + row.tailW,
                  height: 6,
                  backgroundColor: "#FFFFFF",
                  clipPath: `inset(0px ${Math.max(0, 1 - sweep * 2) * 100}% 0px ${
                    Math.max(0, sweep * 2 - 1) * 100
                  }%)`,
                }}
              />

              <div
                style={{
                  position: "absolute",
                  left: x,
                  top: y - FONT_SIZE / 2,
                  height: FONT_SIZE,
                  display: "flex",
                  alignItems: "center",
                  fontFamily: "Montserrat",
                  fontSize: FONT_SIZE,
                  lineHeight: `${FONT_SIZE}px`,
                  whiteSpace: "nowrap",
                  opacity: 1 - riseOut,
                  translate: `${riseOut * (i - 1.5) * 90}px 0px`,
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
                      translate: `0px ${interpolate(frame, [enter, enter + 14], [70, 0], {
                        ...clamp,
                        easing: OUT,
                      })}px`,
                      opacity: interpolate(frame, [enter, enter + 6], [0, 1], clamp),
                    }}
                  >
                    {row.initial}
                  </span>
                </span>
                {tail.map((ch, k) => {
                  const inAt = open + k * LETTER_STEP;
                  const outAt = close + (tail.length - 1 - k) * 1.5;
                  const shown = interpolate(frame, [inAt, inAt + 10], [0, 1], {
                    ...clamp,
                    easing: OUT,
                  });
                  const gone = interpolate(frame, [outAt, outAt + 9], [0, 1], {
                    ...clamp,
                    easing: IN,
                  });
                  return (
                    <span
                      key={k}
                      style={{
                        display: "inline-block",
                        fontWeight: 500,
                        color: `rgb(${tailGray}, ${tailGray}, ${tailGray})`,
                        opacity: shown * (1 - gone),
                        translate: `${(shown - 1) * 28}px ${gone * 60}px`,
                        rotate: `${gone * (k % 2 ? 10 : -8)}deg`,
                        // Collapsed letters stop taking up room so the row
                        // keeps the initial where it is.
                        width: frame >= outAt + 9 ? 0 : undefined,
                      }}
                    >
                      {ch}
                    </span>
                  );
                })}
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
            <clipPath id="smooth-logo-wipe">
              <rect x={-20} y={-40} width={logoWipe + 20} height={640} />
            </clipPath>
          </defs>
          <g clipPath="url(#smooth-logo-wipe)">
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

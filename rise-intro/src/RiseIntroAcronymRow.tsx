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

// Horizontal acronym: "RISE" sits tight in the middle, each initial unfolds
// its word to the right and pushes the next one along until the line reads
// "Run In Sound Energy", always re-centred. Then it folds back into RISE and
// the logo wipes in. Choreography is computed per frame.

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
const ENTER = (i: number) => 8 + i * 5;
const OPEN = (i: number) => 38 + i * 16;
const LETTER_STEP = 2;
const SWEEP = (i: number) => 112 + i * 8;
const CLOSE = (i: number) => 152 + (ROWS.length - 1 - i) * 5;
const LOGO_IN = 204;
const TAGLINE = 234;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN = Easing.bezier(0.55, 0, 0.75, 0);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

const openAmount = (frame: number, i: number) => {
  const n = ROWS[i].tail.length;
  // The word makes room slightly ahead of its letters...
  const opening = interpolate(frame, [OPEN(i), OPEN(i) + n * LETTER_STEP + 10], [0, 1], {
    ...clamp,
    easing: OUT,
  });
  // ...and only closes the gap once its letters have dropped away.
  const closeAt = CLOSE(i) + n * 1.5 + 6;
  const closing = interpolate(frame, [closeAt, closeAt + 12], [0, 1], {
    ...clamp,
    easing: MOVE,
  });
  return opening * (1 - closing);
};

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

export const RiseIntroAcronymRow: React.FC = () => {
  const frame = useCurrentFrame();

  // Current layout of the line.
  const opens = ROWS.map((_, i) => openAmount(frame, i));
  const widths = ROWS.map((r, i) => r.initialW + r.tailW * opens[i]);
  const gaps = ROWS.slice(0, -1).map(
    (_, i) => TIGHT_GAP + (WORD_GAP - TIGHT_GAP) * Math.max(opens[i], opens[i + 1]),
  );
  const total = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
  const lefts = ROWS.map(
    (_, i) =>
      960 - total / 2 + widths.slice(0, i).reduce((a, b) => a + b, 0) +
      gaps.slice(0, i).reduce((a, b) => a + b, 0),
  );

  const push = interpolate(frame, [0, 152, 196], [1, 1.04, 1], {
    ...clamp,
    easing: [Easing.bezier(0.33, 0, 0.67, 1), MOVE],
  });
  const guide = interpolate(frame, [170, 184], [1, 0], clamp);
  const guideDraw = interpolate(frame, [0, 30], [0, 1], { ...clamp, easing: OUT });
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

        {ROWS.map((row, i) => {
          const enter = ENTER(i);
          const open = OPEN(i);
          const close = CLOSE(i);
          const tail = row.tail.split("");
          const active = interpolate(
            frame,
            [open, open + 4, open + 22, open + 34],
            [0, 1, 1, 0],
            clamp,
          );
          const tailGray = Math.round(140 + 115 * active);
          const sweep = interpolate(frame, [SWEEP(i), SWEEP(i) + 14], [0, 1], {
            ...clamp,
            easing: MOVE,
          });

          return (
            <div key={row.initial}>
              {/* Tick and number above each word */}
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

              {/* Underline sweep */}
              <div
                style={{
                  position: "absolute",
                  left: lefts[i],
                  top: 540 + 90,
                  width: widths[i],
                  height: 7,
                  backgroundColor: "#FFFFFF",
                  clipPath: `inset(0px ${Math.max(0, 1 - sweep * 2) * 100}% 0px ${
                    Math.max(0, sweep * 2 - 1) * 100
                  }%)`,
                }}
              />

              {/* The word */}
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
                <span
                  style={{
                    display: "inline-flex",
                    width: row.tailW * opens[i],
                    clipPath: "inset(-60px 0px -90px -10px)",
                  }}
                >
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
                          flexShrink: 0,
                          fontWeight: 500,
                          color: `rgb(${tailGray}, ${tailGray}, ${tailGray})`,
                          opacity: shown * (1 - gone),
                          translate: `${(shown - 1) * 24}px ${gone * 50}px`,
                          rotate: `${gone * (k % 2 ? 10 : -8)}deg`,
                        }}
                      >
                        {ch}
                      </span>
                    );
                  })}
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
            <clipPath id="row-logo-wipe">
              <rect x={-20} y={-40} width={logoWipe + 20} height={640} />
            </clipPath>
          </defs>
          <g clipPath="url(#row-logo-wipe)">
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

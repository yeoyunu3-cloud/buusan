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

// R / I / S / E stacked vertically, each initial unfolds into its word
// (Run, In, Sound, Energy), folds back, and the initials line up as RISE
// before turning into the logo. Choreography is computed per frame.

const INK = "#0A0A0A";
const FONT_SIZE = 160;
const ROW_GAP = 190;
const LETTER_GAP = 24;

// Advance widths of Montserrat at 160px, measured in the browser.
const ROWS = [
  { initial: "R", tail: "un", initialW: 117.7, tailW: 217.2 },
  { initial: "I", tail: "n", initialW: 52.5, tailW: 108.9 },
  { initial: "S", tail: "ound", initialW: 102, tailW: 427.9 },
  { initial: "E", tail: "nergy", initialW: 107.4, tailW: 470.1 },
];

const BLOCK_W = Math.max(...ROWS.map((r) => r.initialW + r.tailW));
const COLUMN_X = 960 - BLOCK_W / 2;
const ROW_Y = ROWS.map((_, i) => 540 + (i - 1.5) * ROW_GAP);

const RISE_W =
  ROWS.reduce((s, r) => s + r.initialW, 0) + LETTER_GAP * (ROWS.length - 1);
const RISE_X = ROWS.map(
  (_, i) =>
    960 -
    RISE_W / 2 +
    ROWS.slice(0, i).reduce((s, r) => s + r.initialW + LETTER_GAP, 0),
);

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN = Easing.bezier(0.7, 0, 0.84, 0);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

export const RiseIntroAcronym: React.FC = () => {
  const frame = useCurrentFrame();

  const textOut = interpolate(frame, [206, 218], [0, 1], { ...clamp, easing: IN });

  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <AbsoluteFill
        style={{
          opacity: 1 - textOut,
          scale: 1 + textOut * 0.4,
          filter: `blur(${textOut * 12}px)`,
        }}
      >
        {ROWS.map((row, i) => {
          const dropStart = 4 + i * 5;
          const openStart = 30 + i * 10;
          const closeStart = 140 + (ROWS.length - 1 - i) * 5;
          const moveStart = 168 + i * 2;

          const tailOpen =
            frame < closeStart
              ? interpolate(frame, [openStart, openStart + 16], [0, 1], {
                  ...clamp,
                  easing: OUT,
                })
              : interpolate(frame, [closeStart, closeStart + 12], [1, 0], {
                  ...clamp,
                  easing: IN,
                });

          // Spread sideways into a staircase first, then collapse into one line.
          const moveX = interpolate(frame, [moveStart, moveStart + 16], [0, 1], {
            ...clamp,
            easing: MOVE,
          });
          const moveY = interpolate(
            frame,
            [moveStart + 12, moveStart + 30],
            [0, 1],
            { ...clamp, easing: MOVE },
          );
          const x = COLUMN_X + (RISE_X[i] - COLUMN_X) * moveX;
          const y = ROW_Y[i] + (540 - ROW_Y[i]) * moveY;

          return (
            <div
              key={row.initial}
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
                opacity: interpolate(frame, [dropStart, dropStart + 6], [0, 1], clamp),
                translate: `0px ${interpolate(
                  frame,
                  [dropStart, dropStart + 12],
                  [50, 0],
                  { ...clamp, easing: OUT },
                )}px`,
              }}
            >
              <span style={{ fontWeight: 700, color: "#FFFFFF" }}>
                {row.initial}
              </span>
              <span
                style={{
                  display: "inline-block",
                  width: row.tailW,
                  clipPath: `inset(-60px ${(1 - tailOpen) * 100}% -80px 0px)`,
                  fontWeight: 500,
                  color: "#8F8F8F",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    translate: `${(tailOpen - 1) * 40}px 0px`,
                  }}
                >
                  {row.tail}
                </span>
              </span>
            </div>
          );
        })}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          opacity: interpolate(frame, [208, 222], [0, 1], clamp),
          scale: interpolate(frame, [208, 242], [0.9, 1], { ...clamp, easing: OUT }),
        }}
      >
        <svg width={900} height={382} viewBox="0 0 1300 552" style={{ overflow: "visible" }}>
          <path d={PATH_SWOOSH} fill="#FFFFFF" />
          <path d={PATH_R} fill="#FFFFFF" />
          <path d={PATH_I} fill="#FFFFFF" />
          <path d={PATH_S} fill="#FFFFFF" />
          <path d={PATH_E} fill="#FFFFFF" />
          <path d={PATH_FLAG} fill="#FFFFFF" />
          <circle cx={645.067} cy={151.406} r={39.8} fill="#FFFFFF" />
        </svg>
        <div
          style={{
            marginTop: 60,
            fontFamily: "Montserrat",
            fontWeight: 500,
            fontSize: 32,
            color: "#8A8A8A",
            opacity: interpolate(frame, [220, 236], [0, 1], clamp),
            letterSpacing: `${interpolate(frame, [220, 246], [0.6, 0.32], {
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

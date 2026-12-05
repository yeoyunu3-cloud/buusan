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

loadFont("normal", { weights: ["500", "700", "800"], subsets: ["latin"] });

// Punchier take on the vertical acronym: every word hits as a full-screen
// flash before it unfolds in the list, with hard cuts, shakes and a
// zoom-through into the logo. Choreography is computed per frame.

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";
const FONT_SIZE = 160;
const ROW_GAP = 190;
const LETTER_GAP = 24;

const ROWS = [
  { initial: "R", tail: "un", initialW: 117.7, tailW: 217.2, flashSize: 560 },
  { initial: "I", tail: "n", initialW: 52.5, tailW: 108.9, flashSize: 680 },
  { initial: "S", tail: "ound", initialW: 102, tailW: 427.9, flashSize: 420 },
  { initial: "E", tail: "nergy", initialW: 107.4, tailW: 470.1, flashSize: 350 },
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

// Timeline (frames at 30fps)
const SLAM = (i: number) => 2 + i * 4;
const WORD = (i: number) => 24 + i * 22; // flash starts; list returns at +6
const FLASH_LEN = 6;
const PULSES = [118, 133, 148];
const RETRACT = (i: number) => 156 + (ROWS.length - 1 - i) * 3;
const STAIR_X = 166;
const STAIR_Y = 174;
const IMPACT = 190;
const ZOOM = 206;
const LOGO_HIT = 216;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN = Easing.bezier(0.7, 0, 0.84, 0);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

const SHAKES = [
  ...ROWS.map((_, i) => ({ at: SLAM(i), amp: 7, len: 6 })),
  ...ROWS.map((_, i) => ({ at: WORD(i) + FLASH_LEN, amp: 16, len: 9 })),
  { at: IMPACT, amp: 22, len: 12 },
  { at: LOGO_HIT, amp: 14, len: 10 },
];

const shakeAt = (frame: number) => {
  let x = 0;
  let y = 0;
  for (const s of SHAKES) {
    const t = frame - s.at;
    if (t >= 0 && t < s.len) {
      const k = s.amp * (1 - t / s.len);
      x += (random(`sx-${s.at}-${t}`) - 0.5) * 2 * k;
      y += (random(`sy-${s.at}-${t}`) - 0.5) * 2 * k;
    }
  }
  return `${x}px ${y}px`;
};

const flashingWord = (frame: number) =>
  ROWS.findIndex((_, i) => frame >= WORD(i) && frame < WORD(i) + FLASH_LEN);

const GhostText: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const line = "RUN IN SOUND ENERGY · RUN IN SOUND ENERGY · ";
  const style: React.CSSProperties = {
    position: "absolute",
    whiteSpace: "nowrap",
    fontFamily: "Montserrat",
    fontWeight: 800,
    fontSize: 300,
    lineHeight: 1,
    color: "transparent",
    WebkitTextStroke: "2px #2B2B2B",
  };
  return (
    <AbsoluteFill
      style={{ opacity: interpolate(frame, [16, 40, IMPACT - 6, IMPACT], [0, 1, 1, 0], clamp) }}
    >
      <div style={{ ...style, top: 40, left: -frame * 6 }}>{line}</div>
      <div style={{ ...style, top: 720, left: -2600 + frame * 6 }}>{line}</div>
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ readonly fill: string }> = ({ fill }) => (
  <svg width={900} height={382} viewBox="0 0 1300 552" style={{ overflow: "visible" }}>
    <path d={PATH_SWOOSH} fill={fill} />
    <path d={PATH_R} fill={fill} />
    <path d={PATH_I} fill={fill} />
    <path d={PATH_S} fill={fill} />
    <path d={PATH_E} fill={fill} />
    <path d={PATH_FLAG} fill={fill} />
    <circle cx={645.067} cy={151.406} r={39.8} fill={fill} />
  </svg>
);

export const RiseIntroAcronymPunch: React.FC = () => {
  const frame = useCurrentFrame();
  const flashIdx = flashingWord(frame);
  const impactFlash = frame >= IMPACT && frame < IMPACT + 3;
  const logoFlash = frame >= LOGO_HIT - 2 && frame < LOGO_HIT;
  const inverted = impactFlash || logoFlash;

  // Full-screen word flash
  if (flashIdx >= 0) {
    const row = ROWS[flashIdx];
    const t = frame - WORD(flashIdx);
    return (
      <AbsoluteFill
        style={{ backgroundColor: PAPER, justifyContent: "center", alignItems: "center" }}
      >
        <div
          style={{
            fontFamily: "Montserrat",
            fontWeight: 800,
            fontSize: row.flashSize,
            letterSpacing: "-0.04em",
            lineHeight: 1,
            color: INK,
            scale: interpolate(t, [0, FLASH_LEN], [1.3, 1], { ...clamp, easing: OUT }),
            translate: `${interpolate(t, [0, FLASH_LEN], [-80, 0], { ...clamp, easing: OUT })}px 0px`,
          }}
        >
          {(row.initial + row.tail).toUpperCase()}
        </div>
      </AbsoluteFill>
    );
  }

  const zoom = interpolate(frame, [ZOOM, LOGO_HIT - 2], [0, 1], { ...clamp, easing: IN });
  const pulse = PULSES.reduce(
    (s, p) => s + interpolate(frame, [p, p + 8], [0.05, 0], clamp) * (frame >= p ? 1 : 0),
    0,
  );
  const impactPunch = interpolate(frame, [IMPACT, IMPACT + 10], [0.14, 0], clamp) *
    (frame >= IMPACT ? 1 : 0);

  return (
    <AbsoluteFill style={{ backgroundColor: inverted ? PAPER : INK }}>
      {frame < LOGO_HIT ? <GhostText frame={frame} /> : null}

      {frame < LOGO_HIT - 2 ? (
        <AbsoluteFill
          style={{
            translate: shakeAt(frame),
            scale: 1 + pulse + impactPunch + zoom * 9,
            filter: `blur(${zoom * 10}px)`,
          }}
        >
          {ROWS.map((row, i) => {
            const slam = SLAM(i);
            const back = WORD(i) + FLASH_LEN;
            const tailOpen =
              frame < RETRACT(i)
                ? interpolate(frame, [back, back + 6], [0, 1], { ...clamp, easing: OUT })
                : interpolate(frame, [RETRACT(i), RETRACT(i) + 6], [1, 0], {
                    ...clamp,
                    easing: IN,
                  });
            const rowPunch =
              frame >= back ? interpolate(frame, [back, back + 9], [0.2, 0], clamp) : 0;
            const tailColor = interpolate(frame, [back, back + 14], [1, 0], clamp);
            const moveX = interpolate(frame, [STAIR_X + i * 2, STAIR_X + i * 2 + 10], [0, 1], {
              ...clamp,
              easing: MOVE,
            });
            const moveY = interpolate(frame, [STAIR_Y, IMPACT], [0, 1], {
              ...clamp,
              easing: Easing.bezier(0.7, 0, 1, 1),
            });
            const x = COLUMN_X + (RISE_X[i] - COLUMN_X) * moveX;
            const y = ROW_Y[i] + (540 - ROW_Y[i]) * moveY;
            const gray = Math.round(143 + (255 - 143) * tailColor);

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
                  transformOrigin: "0% 50%",
                  opacity: frame >= slam ? 1 : 0,
                  scale:
                    interpolate(frame, [slam, slam + 6], [2.4, 1], { ...clamp, easing: OUT }) +
                    rowPunch,
                }}
              >
                <span style={{ fontWeight: 700, color: inverted ? INK : PAPER }}>
                  {row.initial}
                </span>
                <span
                  style={{
                    display: "inline-block",
                    width: row.tailW,
                    clipPath: `inset(-60px ${(1 - tailOpen) * 100}% -80px 0px)`,
                    fontWeight: 500,
                    color: `rgb(${gray}, ${gray}, ${gray})`,
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      translate: `${(tailOpen - 1) * 60}px 0px`,
                    }}
                  >
                    {row.tail}
                  </span>
                </span>
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}

      {frame >= LOGO_HIT ? (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
            translate: shakeAt(frame),
          }}
        >
          <div
            style={{
              scale: interpolate(frame, [LOGO_HIT, LOGO_HIT + 14], [1.35, 1], {
                ...clamp,
                easing: Easing.spring({ damping: 14 }),
              }),
            }}
          >
            <Logo fill={PAPER} />
          </div>
          <div
            style={{
              marginTop: 60,
              fontFamily: "Montserrat",
              fontWeight: 500,
              fontSize: 32,
              color: "#8A8A8A",
              opacity: interpolate(frame, [LOGO_HIT + 16, LOGO_HIT + 30], [0, 1], clamp),
              letterSpacing: `${interpolate(frame, [LOGO_HIT + 16, LOGO_HIT + 42], [0.6, 0.32], {
                ...clamp,
                easing: OUT,
              })}em`,
            }}
          >
            RUN IN SOUND ENERGY
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

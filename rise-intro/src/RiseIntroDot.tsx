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

// The dot of the "i" drives everything: it grows to flip the frame to black,
// the logo assembles in slanted pieces, the dot pops back in, and a circle
// opens from it to flip the frame back to white. Computed per frame.

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";

const LOGO_SCALE = 1000 / 1300;
const LOGO_X = (1920 - 1000) / 2;
const LOGO_Y = 270;
const HEAD = { x: 645.067, y: 151.406, r: 39.8 };
const HEAD_X = LOGO_X + HEAD.x * LOGO_SCALE;
const HEAD_Y = LOGO_Y + HEAD.y * LOGO_SCALE;
const HEAD_R = HEAD.r * LOGO_SCALE;
const COVER_R = 1400;

// Slanted strips that follow the italic of the lettering.
const SLANT = 0.4;
const BOUNDS = [-260, 110, 320, 520, 640, 770, 890, 1010, 1120, 1230, 1420];
const STRIP_ORDER = [0, 2, 1, 3, 5, 4, 6, 8, 7, 9];
const STRIP_START = 22;
const STRIP_STEP = 2.5;
const ASSEMBLED = Math.ceil(STRIP_START + (STRIP_ORDER.length - 1) * STRIP_STEP + 6);

// Timeline (30fps)
const DOT_POP = 0;
const DOT_GROW = 6;
const HEAD_POP = 50;
const FLIP = 60;
const TAGLINE = 92;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN = Easing.bezier(0.7, 0, 0.84, 0);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

const stripPolygon = (x0: number, x1: number) => {
  const top = 552 * SLANT;
  return `${x0 + top},-20 ${x1 + top},-20 ${x1},572 ${x0},572`;
};

const Letters: React.FC<{ readonly fill: string }> = ({ fill }) => (
  <>
    <path d={PATH_SWOOSH} fill={fill} />
    <path d={PATH_R} fill={fill} />
    <path d={PATH_I} fill={fill} />
    <path d={PATH_S} fill={fill} />
    <path d={PATH_E} fill={fill} />
    <path d={PATH_FLAG} fill={fill} />
  </>
);

const LOGO_TRANSFORM = `translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`;

export const RiseIntroDot: React.FC = () => {
  const frame = useCurrentFrame();

  const dotScale = interpolate(frame, [DOT_POP, DOT_POP + 6], [0, 1], { ...clamp, easing: OUT });
  const darkR = interpolate(frame, [DOT_GROW, DOT_GROW + 14], [HEAD_R, COVER_R], {
    ...clamp,
    easing: IN,
  });
  const headScale = interpolate(frame, [HEAD_POP, HEAD_POP + 7], [0, 1], { ...clamp, easing: OUT });
  const lightR = interpolate(frame, [FLIP, FLIP + 20], [HEAD_R, COVER_R], {
    ...clamp,
    easing: MOVE,
  });
  const settle = interpolate(frame, [FLIP, 180], [1.0, 1.03], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, scale: settle }}
      >
        <defs>
          {BOUNDS.slice(0, -1).map((x0, i) => (
            <clipPath key={i} id={`dot-strip-${i}`}>
              <polygon points={stripPolygon(x0 - 2, BOUNDS[i + 1] + 2)} />
            </clipPath>
          ))}
          <clipPath id="dot-light">
            <circle cx={HEAD_X} cy={HEAD_Y} r={lightR} />
          </clipPath>
        </defs>

        {/* Phase 1: a single dot on white grows until the frame is black */}
        {frame < FLIP + 20 ? (
          <circle
            cx={HEAD_X}
            cy={HEAD_Y}
            r={frame < DOT_GROW ? HEAD_R * dotScale : darkR}
            fill={INK}
          />
        ) : null}

        {/* Phase 2: the logo assembles in white, strip by strip */}
        {/* Once every strip has landed, swap to the whole logo so no seams show */}
        {frame >= ASSEMBLED && frame < FLIP + 20 ? (
          <g transform={LOGO_TRANSFORM}>
            <Letters fill={PAPER} />
          </g>
        ) : null}
        {frame >= STRIP_START && frame < ASSEMBLED
          ? STRIP_ORDER.map((strip, k) => {
              const at = STRIP_START + k * STRIP_STEP;
              if (frame < at) {
                return null;
              }
              const pop = interpolate(frame, [at, at + 6], [0, 1], { ...clamp, easing: OUT });
              return (
                <g key={strip} transform={LOGO_TRANSFORM}>
                  <g clipPath={`url(#dot-strip-${strip})`}>
                    <g transform={`translate(0 ${(1 - pop) * 34})`}>
                      <Letters fill={PAPER} />
                    </g>
                  </g>
                </g>
              );
            })
          : null}

        {/* The dot of the i pops back in */}
        {frame >= HEAD_POP ? (
          <circle cx={HEAD_X} cy={HEAD_Y} r={HEAD_R * headScale} fill={PAPER} />
        ) : null}

        {/* Phase 3: a white circle opens from the dot, flipping back to ink on paper */}
        {frame >= FLIP ? (
          <g clipPath="url(#dot-light)">
            <rect x={0} y={0} width={1920} height={1080} fill={PAPER} />
            <g transform={LOGO_TRANSFORM}>
              <Letters fill={INK} />
              <circle cx={HEAD.x} cy={HEAD.y} r={HEAD.r} fill={INK} />
            </g>
          </g>
        ) : null}
      </svg>

      <div
        style={{
          position: "absolute",
          top: LOGO_Y + 552 * LOGO_SCALE + 70,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          fontFamily: "Montserrat",
          fontWeight: 500,
          fontSize: 32,
          letterSpacing: "0.32em",
          color: "#555555",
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
  );
};

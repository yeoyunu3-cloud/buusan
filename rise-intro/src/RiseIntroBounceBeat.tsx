import { loadFont } from "@remotion/google-fonts/Montserrat";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  interpolateColors,
  staticFile,
  useCurrentFrame,
} from "remotion";

loadFont("normal", { weights: ["500", "600"], subsets: ["latin"] });

// Same choreography as RiseIntroBounce, retimed onto a 150 BPM grid
// (one beat = 12 frames). Every landing sits on a beat; the cut to black
// lands on the drop of the beat in public/rise-beat.wav.

export const BEAT_DURATION = 288;
const DROP = 108;
const FADE_FROM = 246;

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";

// Logo placement: 1300x552 artwork drawn 1000px wide, centered in 1920x1080.
export const LOGO_SCALE = 1000 / 1300;
export const LOGO_X = (1920 - 1000) / 2;
export const LOGO_Y = (1080 - 552 * LOGO_SCALE) / 2;
const HEAD = { x: 645.067, y: 151.406, r: 39.8 };
const HEAD_SCREEN = {
  x: LOGO_X + HEAD.x * LOGO_SCALE,
  y: LOGO_Y + HEAD.y * LOGO_SCALE,
  r: HEAD.r * LOGO_SCALE,
};

export const PATH_R =
  "M462.914 105.601C373.55 111.648 225.619 152.672 97.2841 206.648C73.5434 216.615 -0.814473 252.45 0.00674862 253.495C0.417359 253.719 11.8771 250.36 25.6139 245.768C128.117 211.202 250.405 176.823 321.44 162.638C392.476 148.454 427.49 150.133 431.857 168.051C437.083 188.059 390.833 223.67 335.401 242.409C322.709 246.776 322.261 247 304.792 271.562C295.012 285.112 287.509 296.983 287.919 297.804C288.741 299.26 418.755 398.628 429.58 406.354C430.812 406.989 444.362 405.72 459.779 403.219L487.924 398.628L493.561 385.077C496.696 377.798 499.384 370.706 499.384 369.25C499.384 367.794 477.099 349.877 449.999 329.234C422.712 308.592 397.702 289.442 394.156 286.531L387.922 281.529L397.291 277.796C418.12 269.658 464.37 245.096 485.834 230.912C513.979 212.36 544.178 182.982 552.091 166.744C556.272 158.42 557.541 152.149 557.728 143.19C557.915 134.232 556.347 130.461 551.046 123.593C538.131 106.907 510.209 102.353 462.914 105.452V105.601Z";
export const PATH_I =
  "M647.913 193.695C631.451 196.831 615.549 201.086 611.854 202.019C608.42 202.99 604.575 203.475 603.754 204.894C603.156 205.939 602.373 207.283 600.954 210.344C594.496 224.416 577.811 260.923 543.319 349.914C534.361 373.468 527.082 392.841 527.268 393.028C528.537 394.26 608.084 379.478 609.54 377.835C611.219 376.156 649.966 278.878 671.206 223.894C676.432 210.157 681.62 196.793 682.666 194.106C683.897 191.381 684.756 188.88 684.756 188.469C684.756 186.79 678.933 187.648 647.876 193.695H647.913Z";
export const PATH_S =
  "M890.847 140.577C838.55 151.215 792.114 160.995 787.709 162.451C760.833 170.999 734.181 193.284 726.678 213.292C721.452 227.253 721.265 232.89 725.222 242.67C731.269 256.854 739.593 259.542 804.395 267.679C827.091 270.591 848.144 274.137 851.279 275.593C857.326 278.505 859.193 284.962 855.647 291.644C850.645 300.827 834.407 305.381 761.878 317.699C681.137 332.033 692.746 329.98 678.114 332.892C677.33 333.041 676.695 333.564 676.359 334.273C673.074 341.44 664.078 358.872 661.316 366.413C660.681 368.13 662.1 369.884 663.929 369.66C672.365 368.578 694.127 365.032 719.399 360.627C751.277 354.804 799.206 346.479 825.448 341.888C884.389 331.473 903.166 325.837 922.315 312.287C963.563 283.133 971.887 241.438 938.777 228.335C931.684 225.424 896.297 220.198 838.588 213.554C831.719 212.732 824.664 210.605 821.902 208.328C817.348 204.557 817.385 204.221 820.222 198.734C821.939 195.412 826.456 191.231 830.002 188.954C833.959 186.677 862.105 179.995 898.761 172.716C932.73 166.035 960.838 160.435 961.248 160.435C963.749 160.435 974.164 144.235 978.009 138.524C984.205 128.93 989.58 120.868 987.49 121.091C986.669 121.091 943.107 130.05 890.81 140.689L890.847 140.577Z";
export const PATH_E =
  "M1216.79 73.7229C1053.26 111.238 1064.35 105.377 1050.83 119.338C1039.6 130.798 1042.66 133.709 1011.38 213.928C993.684 258.498 979.275 296.237 979.275 297.468C979.275 299.148 981.552 299.335 987.189 298.103C999.881 295.378 1159.91 265.179 1201.15 257.9C1234.9 251.853 1243.67 246.217 1255.54 223.111C1260.13 213.741 1260.32 212.696 1257 213.741C1254.91 214.376 1240.54 217.063 1225.12 219.975C1209.7 222.887 1182.01 228.112 1163.68 231.435C1101.6 243.118 1080.96 246.441 1080.14 245.619C1078.87 244.388 1093.05 206.649 1095.33 204.596C1096.15 203.774 1128.44 197.093 1166.78 190C1238.45 176.674 1245.95 174.808 1253.45 167.491C1258.23 162.9 1272 140.204 1270.73 138.935C1270.1 138.525 1231.35 145.617 1120.53 166.633C1115.11 167.678 1110.11 168.089 1109.7 167.678C1108.66 166.446 1118.02 142.668 1121.98 136.434C1126.76 129.342 1136.76 123.743 1150.09 121.018C1203.62 110.379 1269.84 96.5304 1274.84 94.0294C1282.12 90.2966 1300 58.7169 1300 56.0293";
export const PATH_SWOOSH =
  "M235.624 263.312L198.109 269.732C198.109 269.732 197.848 269.807 197.773 269.919L160.632 303.104C83.7729 371.862 37.0753 422.479 21.8827 454.134C11.0575 476.643 11.4682 501.615 23.1146 517.256C42.4879 543.498 107.29 556.003 191.017 550.179C367.281 537.488 672.253 453.014 889.951 360.925C906.823 353.833 920.373 347.599 919.963 346.964C919.328 346.554 914.326 348.01 908.316 350.287C866.845 366.748 623.353 438.083 527.307 460.368C413.755 486.609 313.976 502.026 255.856 502.026C208.151 502.026 182.32 495.158 164.813 478.285C151.486 465.146 147.94 454.731 151.262 438.083C155.63 415.984 165.223 401.613 231.257 319.118C257.088 287.053 278.776 259.728 279.373 258.496C281.463 255.361 278.962 255.585 235.624 263.274V263.312Z";
export const PATH_FLAG =
  "M667.286 128.036L727.347 4.66603C727.609 4.10611 730.259 2.27702 730.782 1.94107L733.88 0L733.282 4.85267C732.835 8.51084 733.357 12.281 734.888 15.6032C739.031 24.4873 747.206 38.0375 765.646 54.3872C765.646 54.3872 826.752 97.1654 776.807 127.588C782.63 123.594 799.615 108.439 765.31 84.6231C761.988 82.3088 758.442 80.2557 754.784 78.4266C747.84 74.9551 728.616 60.1358 720.068 47.3695L684.084 146.177M779.233 112.207C778.674 112.58 778.151 112.954 777.554 113.327C777.554 113.327 778.226 112.954 779.233 112.207Z";

export type Hop = {
  readonly f: number;
  readonly x: number;
  readonly y: number;
  // Arc height of the hop that arrives at this key. 0 = straight fall.
  readonly h: number;
};

const SQUASH = [0.38, 0.22, 0.08];

export const hopAt = (frame: number, keys: Hop[]) => {
  if (frame <= keys[0].f) {
    return { x: keys[0].x, y: keys[0].y, squash: 0 };
  }
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (frame < b.f) {
      const t = (frame - a.f) / (b.f - a.f);
      const sinceLanding = Math.floor(frame - a.f);
      const squash =
        i > 1 && sinceLanding < SQUASH.length ? SQUASH[sinceLanding] : 0;
      if (b.h === 0) {
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t * t,
          squash,
        };
      }
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t - b.h * 4 * t * (1 - t),
        squash,
      };
    }
  }
  const last = keys[keys.length - 1];
  const sinceLanding = Math.floor(frame - last.f);
  return {
    x: last.x,
    y: last.y,
    squash: sinceLanding < SQUASH.length ? SQUASH[sinceLanding] : 0,
  };
};

// Phase A: dot hops across the tagline, one word per landing.
const WORDS = [
  { text: "RUN", width: 150 },
  { text: "IN", width: 90 },
  { text: "SOUND", width: 230 },
  { text: "ENERGY", width: 270 },
];
const WORD_GAP = 36;
const LINE_WIDTH =
  WORDS.reduce((s, w) => s + w.width, 0) + WORD_GAP * (WORDS.length - 1);
const WORD_CENTERS = WORDS.map((w, i) => {
  const left =
    960 -
    LINE_WIDTH / 2 +
    WORDS.slice(0, i).reduce((s, x) => s + x.width + WORD_GAP, 0);
  return left + w.width / 2;
});
const LAND_Y = 500;
const LANDINGS = [12, 24, 36, 48];

const DOT_KEYS: Hop[] = [
  { f: 0, x: WORD_CENTERS[0], y: -30, h: 0 },
  { f: 12, x: WORD_CENTERS[0], y: LAND_Y, h: 0 },
  { f: 24, x: WORD_CENTERS[1], y: LAND_Y, h: 110 },
  { f: 36, x: WORD_CENTERS[2], y: LAND_Y, h: 110 },
  { f: 48, x: WORD_CENTERS[3], y: LAND_Y, h: 110 },
  { f: 60, x: WORD_CENTERS[3], y: LAND_Y, h: 60 },
  { f: 84, x: 960, y: 540, h: 260 },
  { f: 90, x: 960, y: 540, h: 40 },
  { f: 96, x: 960, y: 540, h: 12 },
];

// Phase D: the note head hops over the letters as they are written,
// then lands as the dot of the "i". Logo coordinates.
const HEAD_KEYS: Hop[] = [
  { f: 108, x: 420, y: -420, h: 0 },
  { f: 120, x: 420, y: 62, h: 0 },
  { f: 132, x: 850, y: 105, h: 170 },
  { f: 144, x: 1150, y: 50, h: 170 },
  { f: 156, x: HEAD.x, y: HEAD.y, h: 220 },
];

// Swoosh and note flag: grow out together, quick but smooth, the instant the head lands.
const SWOOSH_SHOOT = 156; // the frame the note head lands on the "i"
const SWOOSH_LEN = 10;
// Slanted clip polygon whose cut edge follows the italic of the lettering.
const slantClip = (w: number) => `-40,-40 ${w + 230},-40 ${w},600 -40,600`;

const wipe = (frame: number, from: number, to: number, x0: number, x1: number) =>
  interpolate(frame, [from, to], [0, x1 - x0], {
    easing: Easing.bezier(0.45, 0, 0.25, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

const LogoShapes: React.FC<{ readonly fill: string; readonly frame: number }> = ({
  fill,
  frame,
}) => (
  <g transform={`translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`}>
    <path d={PATH_R} fill={fill} clipPath="url(#wipe-r)" />
    <path d={PATH_I} fill={fill} clipPath="url(#wipe-i)" />
    <path d={PATH_S} fill={fill} clipPath="url(#wipe-s)" />
    <path d={PATH_E} fill={fill} clipPath="url(#wipe-e)" />
    <path d={PATH_SWOOSH} fill={fill} clipPath="url(#wipe-swoosh)" />
    <path
      d={PATH_FLAG}
      fill={fill}
      clipPath="url(#wipe-flag)"
    />
  </g>
);

export const RiseIntroBounceBeat: React.FC<{
  track?: string;
  fadeFrom?: number;
  // >1 plays the animation faster so its 150 BPM grid lands on a slower song's grid
  speed?: number;
  // frames of the track to skip, so the song's drop lines up with DROP
  trimBefore?: number;
  durationInFrames?: number;
  // skip the built-in track (used when a parent composition plays its own audio)
  muted?: boolean;
}> = ({
  track = "rise-beat.wav",
  fadeFrom = FADE_FROM,
  speed = 1,
  trimBefore = 0,
  durationInFrames = BEAT_DURATION,
  muted = false,
}) => {
  const frame = useCurrentFrame() * speed;
  const strokeDraw = interpolate(frame, [SWOOSH_SHOOT, SWOOSH_SHOOT + SWOOSH_LEN], [0, 1], {
    easing: Easing.bezier(0.22, 0.61, 0.36, 1), // quick start, smooth finish
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Phase A/B background flips on every landing.
  const flips = LANDINGS.filter((f) => frame >= f).length;
  const dark = frame < 96 && flips % 2 === 1;
  const fg = dark ? PAPER : INK;

  const dot = hopAt(frame, DOT_KEYS);
  const dotR = 14;

  // Phase C/E: big ink circle grows from the dot, later shrinks into the head.
  const circleR =
    frame < 180
      ? interpolate(frame, [96, DROP], [dotR, 1250], {
          easing: Easing.bezier(0.7, 0, 0.84, 0),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : interpolate(frame, [180, 204], [1250, HEAD_SCREEN.r], {
          easing: Easing.bezier(0.65, 0, 0.35, 1),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const circleX = interpolate(frame, [180, 204], [960, HEAD_SCREEN.x], {
    easing: Easing.bezier(0.65, 0, 0.35, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const circleY = interpolate(frame, [180, 204], [540, HEAD_SCREEN.y], {
    easing: Easing.bezier(0.65, 0, 0.35, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const head = hopAt(frame, HEAD_KEYS);
  const headFill = interpolateColors(frame, [200, 204], [PAPER, INK]);

  return (
    <AbsoluteFill style={{ backgroundColor: dark ? INK : PAPER }}>
      {muted ? null : <Audio
        // Original beats written on the same 150 BPM grid (scripts in src/beats/).
        src={staticFile(track)}
        trimBefore={trimBefore}
        volume={(f) =>
          interpolate(f, [0, 2, fadeFrom, durationInFrames], [0, 1, 1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />}
      {/* Phase A: tagline revealed word by word */}
      {frame < 72 ? (
        <div
          style={{
            position: "absolute",
            left: 960 - LINE_WIDTH / 2,
            top: 540 - 30,
            height: 60,
            display: "flex",
            gap: WORD_GAP,
            alignItems: "center",
            fontFamily: "Montserrat",
            fontWeight: 600,
            fontSize: 44,
            letterSpacing: "0.08em",
            color: fg,
            opacity: interpolate(frame, [62, 70], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {WORDS.map((w, i) => (
            <span
              key={w.text}
              style={{
                width: w.width,
                textAlign: "center",
                opacity: frame >= LANDINGS[i] ? 1 : 0,
              }}
            >
              {w.text}
            </span>
          ))}
        </div>
      ) : null}

      <svg
        width={1920}
        height={1080}
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <clipPath id="wipe-r">
            <rect x={0} y={0} height={560} width={wipe(frame, 108, 120, 0, 560)} />
          </clipPath>
          <clipPath id="wipe-i">
            <rect x={525} y={0} height={560} width={wipe(frame, 120, 128, 525, 690)} />
          </clipPath>
          <clipPath id="wipe-s">
            <rect x={655} y={0} height={560} width={wipe(frame, 126, 138, 655, 990)} />
          </clipPath>
          <clipPath id="wipe-e">
            <rect x={975} y={0} height={560} width={wipe(frame, 136, 148, 975, 1300)} />
          </clipPath>
          <clipPath id="wipe-swoosh">
            {/* The instant the note head lands, the swoosh (the R's stem and its
                long tail) and the note's flag shoot out together: same slanted
                cut edge, same speed and curve, both stopping dead together. */}
            <polygon points={slantClip(-240 + 1200 * strokeDraw)} />
          </clipPath>
          <clipPath id="wipe-flag">
            <polygon points={slantClip(430 + 260 * strokeDraw)} />
          </clipPath>
          <clipPath id="inside-circle">
            <circle cx={circleX} cy={circleY} r={circleR} />
          </clipPath>
          <mask
            id="outside-circle"
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={1920}
            height={1080}
          >
            <rect x={0} y={0} width={1920} height={1080} fill="white" />
            <circle cx={circleX} cy={circleY} r={circleR} fill="black" />
          </mask>
        </defs>

        {/* Phase A/B dot */}
        {frame < 96 ? (
          <ellipse
            cx={dot.x}
            cy={dot.y + dotR * dot.squash}
            rx={dotR * (1 + dot.squash)}
            ry={dotR * (1 - dot.squash)}
            fill={fg}
          />
        ) : null}

        {frame >= 96 ? (
          <>
            {/* Ink circle with the white logo inside it */}
            <circle cx={circleX} cy={circleY} r={circleR} fill={INK} />
            <g clipPath="url(#inside-circle)">
              <LogoShapes fill={PAPER} frame={frame} />
            </g>
            {/* Ink logo on paper outside the circle */}
            <g mask="url(#outside-circle)">
              <LogoShapes fill={INK} frame={frame} />
            </g>
          </>
        ) : null}

        {/* Note head: hops over the letters, lands on the "i" */}
        {frame >= 108 ? (
          <g transform={`translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`}>
            <ellipse
              cx={head.x}
              cy={head.y + HEAD.r * head.squash}
              rx={HEAD.r * (1 + head.squash)}
              ry={HEAD.r * (1 - head.squash)}
              fill={headFill}
            />
          </g>
        ) : null}
      </svg>

      {/* Final tagline */}
      <div
        style={{
          position: "absolute",
          top: 820,
          width: "100%",
          textAlign: "center",
          fontFamily: "Montserrat",
          fontWeight: 500,
          fontSize: 32,
          color: "#555555",
          opacity: interpolate(frame, [204, 222], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          letterSpacing: `${interpolate(frame, [204, 234], [0.6, 0.32], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}em`,
        }}
      >
        RUN IN SOUND ENERGY
      </div>
    </AbsoluteFill>
  );
};

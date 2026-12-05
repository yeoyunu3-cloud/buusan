import { loadFont } from "@remotion/google-fonts/Montserrat";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  useCurrentFrame,
} from "remotion";
import {
  PATH_E,
  PATH_FLAG,
  PATH_I,
  PATH_R,
  PATH_S,
  PATH_SWOOSH,
} from "./logoPaths";

loadFont("normal", { weights: ["500", "700"], subsets: ["latin"] });

// The four letters gather in the middle, then fly out to the corners and
// frame a scene, then gather again. Choreography is computed per frame.

const INK = "#0A0A0A";
const EASE = Easing.bezier(0.65, 0, 0.35, 1);

const LETTERS = ["R", "I", "S", "E"] as const;
// Positions relative to the frame center: compact word, halfway, corners.
const COMPACT = [
  [-114, 0],
  [-38, 0],
  [38, 0],
  [114, 0],
];
const MID = [
  [-330, -170],
  [330, -170],
  [-330, 170],
  [330, 170],
];
const CORNER = [
  [-790, -400],
  [790, -400],
  [-790, 400],
  [790, 400],
];

const KEYS = [0, 15, 30, 45, 135, 148, 160, 175, 188, 200, 270, 283, 295];
const STATES = [
  COMPACT, COMPACT, MID, CORNER,
  CORNER, MID, COMPACT,
  COMPACT, MID, CORNER,
  CORNER, MID, COMPACT,
];

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const letterPos = (frame: number, i: number) => {
  const easing = KEYS.slice(1).map(() => EASE);
  return {
    x: interpolate(frame, KEYS, STATES.map((s) => s[i][0]), { ...clamp, easing }),
    y: interpolate(frame, KEYS, STATES.map((s) => s[i][1]), { ...clamp, easing }),
  };
};

// Scene A: a run route drawn over a street grid, split into songs.
const ROUTE: [number, number][] = [
  [470, 760], [560, 700], [600, 610], [700, 580], [760, 500], [880, 520],
  [960, 450], [1010, 360], [1120, 380], [1200, 330], [1300, 360], [1380, 300],
  [1450, 330],
];
const SEGMENT_LENGTHS = ROUTE.slice(1).map((p, i) =>
  Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]),
);
const ROUTE_LENGTH = SEGMENT_LENGTHS.reduce((a, b) => a + b, 0);
// Song changes happen at these route vertices.
const SONG_BREAKS = [
  { vertex: 4, label: "01   5'12\"/km" },
  { vertex: 8, label: "02   4'48\"/km" },
  { vertex: 12, label: "03   4'31\"/km" },
];
const vertexProgress = (v: number) =>
  SEGMENT_LENGTHS.slice(0, v).reduce((a, b) => a + b, 0) / ROUTE_LENGTH;

const pointAt = (p: number) => {
  let d = p * ROUTE_LENGTH;
  for (let i = 0; i < SEGMENT_LENGTHS.length; i++) {
    if (d <= SEGMENT_LENGTHS[i]) {
      const t = d / SEGMENT_LENGTHS[i];
      return [
        ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * t,
        ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * t,
      ];
    }
    d -= SEGMENT_LENGTHS[i];
  }
  return ROUTE[ROUTE.length - 1];
};

const STREETS = new Array(22).fill(true).map((_, i) => {
  const vertical = i % 2 === 0;
  const pos = random(`street-${i}`);
  const tilt = (random(`tilt-${i}`) - 0.5) * 120;
  return vertical
    ? { x1: 300 + pos * 1320, y1: 160, x2: 300 + pos * 1320 + tilt, y2: 920 }
    : { x1: 260, y1: 180 + pos * 720, x2: 1660, y2: 180 + pos * 720 + tilt };
});

const RouteScene: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const progress = interpolate(frame, [50, 125], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.33, 0, 0.67, 1),
  });
  const head = pointAt(progress);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {STREETS.map((s, i) => (
        <line key={i} {...s} stroke="#262626" strokeWidth={2} />
      ))}
      <polyline
        points={ROUTE.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - progress}
      />
      {SONG_BREAKS.map((b) => {
        const shown = progress >= vertexProgress(b.vertex);
        const [x, y] = ROUTE[b.vertex];
        return shown ? (
          <g key={b.vertex}>
            <circle cx={x} cy={y} r={11} fill={INK} stroke="#FFFFFF" strokeWidth={4} />
            <text
              x={x + 22}
              y={y + 46}
              fill="#9A9A9A"
              fontFamily="Montserrat"
              fontWeight={500}
              fontSize={32}
            >
              {`♪ ${b.label}`}
            </text>
          </g>
        ) : null;
      })}
      <circle cx={head[0]} cy={head[1]} r={13} fill="#FFFFFF" />
      <circle
        cx={head[0]}
        cy={head[1]}
        r={13 + ((frame * 1.5) % 30)}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2}
        opacity={1 - ((frame * 1.5) % 30) / 30}
      />
    </svg>
  );
};

// Scene B: an equalizer pulsing across the middle.
const BARS = new Array(56).fill(true).map((_, i) => ({
  speed: 0.18 + random(`bs-${i}`) * 0.32,
  phase: random(`bp-${i}`) * Math.PI * 2,
  amp: 0.4 + random(`ba-${i}`) * 0.6,
}));

const EqualizerScene: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const width = 1180;
  const barW = 12;
  const gap = (width - BARS.length * barW) / (BARS.length - 1);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap, height: 420 }}>
        {BARS.map((b, i) => {
          const envelope = Math.sin((i / (BARS.length - 1)) * Math.PI);
          const h =
            16 +
            380 * envelope * b.amp * Math.abs(Math.sin(frame * b.speed + b.phase));
          return (
            <div
              key={i}
              style={{
                width: barW,
                height: h,
                borderRadius: barW / 2,
                backgroundColor: i % 7 === 3 ? "#FFFFFF" : "#BDBDBD",
              }}
            />
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 260,
          fontFamily: "Montserrat",
          fontWeight: 500,
          fontSize: 28,
          letterSpacing: "0.3em",
          color: "#9A9A9A",
        }}
      >
        {`♪ ${172 + Math.round(Math.sin(frame / 6) * 2)} BPM`}
      </div>
    </AbsoluteFill>
  );
};

export const RiseIntroFrame: React.FC = () => {
  const frame = useCurrentFrame();

  const rotate = interpolate(
    frame,
    [0, 135, 148, 160, 270, 283, 295],
    [0, 0, -7, 0, 0, 7, 0],
    { ...clamp, easing: [EASE, EASE, EASE, EASE, EASE, EASE] },
  );
  const lettersOut = interpolate(frame, [295, 308], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.7, 0, 0.84, 0),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <AbsoluteFill
        style={{
          opacity: interpolate(frame, [40, 52, 130, 140], [0, 1, 1, 0], clamp),
        }}
      >
        <RouteScene frame={frame} />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          opacity: interpolate(frame, [190, 202, 265, 275], [0, 1, 1, 0], clamp),
        }}
      >
        <EqualizerScene frame={frame} />
      </AbsoluteFill>

      {/* Corner letters */}
      <AbsoluteFill
        style={{
          rotate: `${rotate}deg`,
          opacity: 1 - lettersOut,
          scale: 1 + lettersOut * 0.6,
          filter: `blur(${lettersOut * 12}px)`,
        }}
      >
        {LETTERS.map((l, i) => {
          const p = letterPos(frame, i);
          return (
            <div
              key={l}
              style={{
                position: "absolute",
                left: 960 + p.x - 50,
                top: 540 + p.y - 60,
                width: 100,
                height: 120,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                fontFamily: "Montserrat",
                fontWeight: 700,
                fontSize: 104,
                color: "#FFFFFF",
                opacity: interpolate(frame, [0, 6], [0, 1], clamp),
              }}
            >
              {l}
            </div>
          );
        })}
      </AbsoluteFill>

      {/* Logo */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          opacity: interpolate(frame, [298, 312], [0, 1], clamp),
          scale: interpolate(frame, [298, 330], [0.9, 1], {
            ...clamp,
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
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
            opacity: interpolate(frame, [315, 330], [0, 1], clamp),
            letterSpacing: `${interpolate(frame, [315, 340], [0.6, 0.32], {
              ...clamp,
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            })}em`,
          }}
        >
          RUN IN SOUND ENERGY
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

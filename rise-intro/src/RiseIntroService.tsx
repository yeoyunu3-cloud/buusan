import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadKr } from "@remotion/google-fonts/NotoSansKR";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  Hop,
  hopAt,
  LOGO_SCALE,
  LOGO_X,
  LOGO_Y,
  PATH_E,
  PATH_FLAG,
  PATH_I,
  PATH_R,
  PATH_S,
  PATH_SWOOSH,
  RiseIntroBounceBeat,
} from "./RiseIntroBounceBeat";

const KR = loadKr("normal", { weights: ["500", "700"], subsets: ["korean", "latin"] }).fontFamily;
const MONO = loadMono("normal", { weights: ["500"], subsets: ["latin"] }).fontFamily;
const MONT = loadMontserrat("normal", { weights: ["500"], subsets: ["latin"] }).fontFamily;

// Service explainer: the bounce intro, then one scene per few beats of the song.
// Tempo-driven: the bounce part runs at `speed` (bpm/75: one bounce = one song 8th) so its
// drop (frame 108) lands on the song's drop; scene cuts sit on song beats counted from the drop.
// Each scene's inner timing is in steps `u` (frames), so the same choreography fits any tempo.
export type ServiceProps = {
  track: string;
  bpm: number;
  speed: number;
  // beats after the drop where scenes 01, 02, 03, the end card and the final hit start
  starts: readonly number[];
  // one choreography step per scene (01, 02, 03, end), in song beats
  units: readonly number[];
  duration: number;
};

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";
const DOT_R = 14;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Element snaps in on a beat: quick rise with a small overshoot.
const pop = (t: number, at: number) => {
  const p = interpolate(t, [at, at + 6], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.back(2.2)),
  });
  return {
    opacity: interpolate(t, [at, at + 2], [0, 1], clamp),
    transform: `translateY(${(1 - p) * 40}px)`,
  };
};

const Dot: React.FC<{ t: number; keys: Hop[]; fill: string }> = ({ t, keys, fill }) => {
  const d = hopAt(t, keys);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <ellipse
        cx={d.x}
        cy={d.y + DOT_R * d.squash}
        rx={DOT_R * (1 + d.squash)}
        ry={DOT_R * (1 - d.squash)}
        fill={fill}
      />
    </svg>
  );
};

const Headline: React.FC<{ t: number; index: string; text: string; color: string }> = ({
  t,
  index,
  text,
  color,
}) => (
  <div
    style={{
      position: "absolute",
      top: 300,
      width: "100%",
      textAlign: "center",
      color,
      ...pop(t, 0),
    }}
  >
    <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 30, opacity: 0.55, letterSpacing: "0.1em" }}>
      {index}
    </div>
    <div style={{ fontFamily: KR, fontWeight: 700, fontSize: 84, letterSpacing: "-0.02em", marginTop: 12 }}>
      {text}
    </div>
  </div>
);

// 01: same song, faster -> the record breaks on the beat
const SceneRecord: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const broke = t >= 2 * u;
  const squash = interpolate(t, [2 * u, 2 * u + 5], [1.14, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const keys: Hop[] = [
    { f: -8, x: 960, y: 480, h: 0 },
    { f: 0, x: 960, y: 530, h: 0 },
    { f: 2 * u, x: 960, y: 530, h: 20 },
    { f: 3 * u, x: 960, y: 772, h: 40 },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Headline t={t} index="01" text="같은 노래, 더 빠르게" color={PAPER} />
      <div
        style={{
          position: "absolute",
          top: 520,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 500,
          fontSize: 190,
          color: PAPER,
          transform: `scale(${squash})`,
          opacity: interpolate(t, [0, 2], [0, 1], clamp),
        }}
      >
        {broke ? "03:58" : "04:12"}
      </div>
      <div
        style={{
          position: "absolute",
          top: 790,
          width: "100%",
          textAlign: "center",
          fontFamily: KR,
          fontWeight: 500,
          fontSize: 36,
          color: PAPER,
          ...pop(t, 3 * u),
        }}
      >
        기록 갱신
      </div>
      <Dot t={t} keys={keys} fill={PAPER} />
    </AbsoluteFill>
  );
};

// 02: one song is enough -> the dot rides the song's progress bar, one hop per beat
const BAR_X0 = 560;
const BAR_X1 = 1360;
const BAR_Y = 660;
const SceneOneSong: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const step = (BAR_X1 - BAR_X0) / 3;
  const keys: Hop[] = [
    { f: -8, x: BAR_X0, y: BAR_Y - 200, h: 0 },
    { f: 0, x: BAR_X0, y: BAR_Y - DOT_R, h: 0 },
    { f: u, x: BAR_X0 + step, y: BAR_Y - DOT_R, h: 60 },
    { f: 2 * u, x: BAR_X0 + 2 * step, y: BAR_Y - DOT_R, h: 60 },
    { f: 3 * u, x: BAR_X1, y: BAR_Y - DOT_R, h: 60 },
  ];
  const fill = hopAt(t, keys).x - BAR_X0;
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <Headline t={t} index="02" text="노래 한 곡이면 충분해" color={INK} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <rect x={BAR_X0} y={BAR_Y} width={BAR_X1 - BAR_X0} height={6} fill="#DDDDDD" />
        <rect x={BAR_X0} y={BAR_Y} width={fill} height={6} fill={INK} />
      </svg>
      {[
        { x: BAR_X0, s: "0:00" },
        { x: BAR_X1, s: "3:24" },
      ].map((l) => (
        <div
          key={l.s}
          style={{
            position: "absolute",
            top: BAR_Y + 28,
            left: l.x - 100,
            width: 200,
            textAlign: "center",
            fontFamily: MONO,
            fontWeight: 500,
            fontSize: 28,
            color: "#777777",
          }}
        >
          {l.s}
        </div>
      ))}
      <div
        style={{
          position: "absolute",
          top: 760,
          width: "100%",
          textAlign: "center",
          fontFamily: KR,
          fontWeight: 500,
          fontSize: 36,
          color: INK,
          ...pop(t, 3 * u),
        }}
      >
        기록 저장 완료
      </div>
      <Dot t={t} keys={keys} fill={INK} />
    </AbsoluteFill>
  );
};

// 03: ranking widens from my neighbourhood, one level per beat
const LEVELS = [
  { text: "동", x: 600, size: 64 },
  { text: "구", x: 820, size: 80 },
  { text: "시", x: 1060, size: 96 },
  { text: "전국", x: 1350, size: 120 },
];
const LEVEL_Y = 720;
const SceneRanking: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const top = (i: number) => LEVEL_Y - LEVELS[i].size / 2 - DOT_R - 6;
  const keys: Hop[] = [
    { f: -8, x: LEVELS[0].x, y: top(0) - 200, h: 0 },
    ...LEVELS.map((l, i) => ({ f: i * u, x: l.x, y: top(i), h: i ? 60 : 0 })),
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Headline t={t} index="03" text="우리 동네부터 전국까지" color={PAPER} />
      {LEVELS.map((l, i) => (
        <div
          key={l.text}
          style={{
            position: "absolute",
            left: l.x - 200,
            width: 400,
            top: LEVEL_Y - l.size * 0.62,
            textAlign: "center",
            fontFamily: KR,
            fontWeight: 700,
            fontSize: l.size,
            color: PAPER,
            opacity: t >= i * u ? (i === LEVELS.length - 1 || t < (i + 1) * u ? 1 : 0.4) : 0,
          }}
        >
          {l.text}
        </div>
      ))}
      <Dot t={t} keys={keys} fill={PAPER} />
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ fill: string }> = ({ fill }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
    <g transform={`translate(${LOGO_X} ${LOGO_Y}) scale(${LOGO_SCALE})`} fill={fill}>
      <path d={PATH_R} />
      <path d={PATH_I} />
      <path d={PATH_S} />
      <path d={PATH_E} />
      <path d={PATH_SWOOSH} />
      <path d={PATH_FLAG} />
      <circle cx={645.067} cy={151.406} r={39.8} />
    </g>
  </svg>
);

// 04: end card. On END the song stops dead and the card inverts on the last hit.
const SceneEnd: React.FC<{ t: number; u: number; end: number }> = ({ t, u, end }) => {
  const inverted = t >= end;
  const bg = inverted ? INK : PAPER;
  const fg = inverted ? PAPER : INK;
  const logoIn = interpolate(t, [0, 7], [0.9, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
  const hit = interpolate(t, [end, end + 6], [1.06, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <AbsoluteFill style={{ transform: `scale(${logoIn * hit})`, opacity: interpolate(t, [0, 2], [0, 1], clamp) }}>
        <Logo fill={fg} />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 800,
          width: "100%",
          textAlign: "center",
          fontFamily: KR,
          fontWeight: 500,
          fontSize: 38,
          color: inverted ? "#BBBBBB" : "#555555",
          ...pop(t, u / 2),
        }}
      >
        노래 한 곡으로 달리는 우리 동네 랭킹
      </div>
      <div
        style={{
          position: "absolute",
          top: 870,
          width: "100%",
          textAlign: "center",
          fontFamily: MONT,
          fontWeight: 500,
          fontSize: 26,
          letterSpacing: "0.32em",
          color: inverted ? "#888888" : "#999999",
          ...pop(t, u),
        }}
      >
        RUN IN SOUND ENERGY
      </div>
    </AbsoluteFill>
  );
};

export const RiseIntroService: React.FC<ServiceProps> = ({ track, bpm, speed, starts, units, duration }) => {
  const frame = useCurrentFrame();
  const B = 1800 / bpm; // one song beat in frames
  const drop = 108 / speed;
  const [s1, s2, s3, s4, end] = starts.map((k) => drop + k * B);
  const [u1, u2, u3, u4] = units.map((k) => k * B);
  const fadeOut = interpolate(frame, [duration - 24, duration], [1, 0], clamp);
  let scene: React.ReactNode;
  if (frame < s1) {
    scene = <RiseIntroBounceBeat muted speed={speed} />;
  } else if (frame < s2) {
    scene = <SceneRecord t={frame - s1} u={u1} />;
  } else if (frame < s3) {
    scene = <SceneOneSong t={frame - s2} u={u2} />;
  } else if (frame < s4) {
    scene = <SceneRanking t={frame - s3} u={u3} />;
  } else {
    scene = <SceneEnd t={frame - s4} u={u4} end={end - s4} />;
  }
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Audio src={staticFile(track)} />
      <AbsoluteFill style={{ opacity: fadeOut }}>{scene}</AbsoluteFill>
    </AbsoluteFill>
  );
};

// sub_clair 95 BPM, short cut (src/beats/service_heavy.py)
export const SERVICE_SUBCLAIR: ServiceProps = {
  track: "service-intro.wav",
  bpm: 95,
  speed: 95 / 75,
  starts: [6, 8, 10, 14, 18],
  units: [0.5, 0.5, 1, 1],
  duration: 465,
};

// Liquify - Sky Dive 120 BPM, kicks + claps ad cut (src/beats/sky_mix.py)
export const SERVICE_SKYDIVE: ServiceProps = {
  track: "skydive-intro.wav",
  bpm: 120,
  speed: 120 / 75,
  starts: [8, 12, 16, 20, 24],
  units: [1, 1, 1, 1],
  duration: 467,
};

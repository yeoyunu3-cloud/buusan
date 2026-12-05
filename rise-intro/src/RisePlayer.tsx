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
  PATH_E,
  PATH_FLAG,
  PATH_I,
  PATH_R,
  PATH_S,
  PATH_SWOOSH,
} from "./RiseIntroBounceBeat";
import spectrum from "./player/skydive-spectrum.json";

const KR = loadKr("normal", { weights: ["500", "700"], subsets: ["korean", "latin"] }).fontFamily;
const MONO = loadMono("normal", { weights: ["500"], subsets: ["latin"] }).fontFamily;
const MONT = loadMontserrat("normal", { weights: ["700"], subsets: ["latin"] }).fontFamily;

// Music-player intro: RISE logo lit by an LED equalizer, a progress bar, player controls
// and a scrolling waveform, all driven by spectrum data precomputed from the audio
// (src/beats/player_analyze.py). Monochrome, white on black.
export const PLAYER_DURATION = 540;
const DROP = 180; // song drop, 6.0s into the clip
const END = 450; // end card
const SONG_START = 34; // clip starts 0:34 into the track
const SONG_LEN = 210; // 3:30

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const BANDS = spectrum.bands as number[][];
const RMS = spectrum.rms as number[];
const at = <T,>(arr: T[], f: number) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(f)))];

// ---------- logo + LED equalizer ----------
const LOGO_W = 1300;
const LOGO_H = 552;
const L_SCALE = 0.66;
const L_X = (1920 - LOGO_W * L_SCALE) / 2;
const L_Y = 110;
const COLS = 44;
const COL_W = LOGO_W / COLS;
const SEG_H = 17;
const SEG_GAP = 6;
const SEGS = Math.floor(LOGO_H / (SEG_H + SEG_GAP));

const LogoPaths = () => (
  <>
    <path d={PATH_R} />
    <path d={PATH_I} />
    <path d={PATH_S} />
    <path d={PATH_E} />
    <path d={PATH_SWOOSH} />
    <path d={PATH_FLAG} />
  </>
);

const LogoEq: React.FC<{ frame: number; fill: number; flash: number }> = ({ frame, fill, flash }) => {
  const bands = at(BANDS, frame);
  const preDrop = frame < DROP;
  const cells: React.ReactNode[] = [];
  for (let c = 0; c < COLS; c++) {
    // bands run low -> high left to right; a little boost so the logo reads
    const pos = (c / (COLS - 1)) * (bands.length - 1);
    const k = Math.floor(pos);
    const band = bands[k] + (bands[Math.min(k + 1, bands.length - 1)] - bands[k]) * (pos - k);
    const tilt = 1 + 0.6 * (c / (COLS - 1));
    const v = Math.min(1, band * tilt * (preDrop ? 0.8 : 1.15) + fill);
    const lit = Math.round(v * SEGS);
    // unlit segments are not drawn (pure black)
    for (let s = 0; s < lit; s++) {
      const on = s < lit;
      const top = s === lit - 1;
      cells.push(
        <rect
          key={`${c}-${s}`}
          x={c * COL_W + 3}
          y={LOGO_H - (s + 1) * (SEG_H + SEG_GAP) + SEG_GAP}
          width={COL_W - 6}
          height={SEG_H}
          fill={PAPER}
          opacity={on ? (top ? 1 : 0.92) : 0}
        />,
      );
    }
  }
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id="logoClip">
          <LogoPaths />
        </clipPath>
      </defs>
      <g transform={`translate(${L_X} ${L_Y}) scale(${L_SCALE})`}>
        <g clipPath="url(#logoClip)">{cells}</g>
        <g fill={PAPER} opacity={flash}>
          <LogoPaths />
        </g>
      </g>
    </svg>
  );
};

// ---------- controls ----------
const Controls: React.FC<{ pulse: number }> = ({ pulse }) => {
  const y = 790;
  const st = { stroke: PAPER, strokeWidth: 3.5, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {/* repeat */}
      <g transform={`translate(720 ${y})`} {...st}>
        <path d="M-16 -4 V-10 H14 M8 -16 L14 -10 L8 -4" />
        <path d="M16 4 V10 H-14 M-8 16 L-14 10 L-8 4" />
      </g>
      {/* prev */}
      <g transform={`translate(840 ${y})`} fill={PAPER}>
        <path d="M2 -12 L-14 0 L2 12 Z M18 -12 L2 0 L18 12 Z" />
      </g>
      {/* pause */}
      <g transform={`translate(960 ${y}) scale(${1 + pulse * 0.08})`}>
        <circle r={34} {...st} />
        <rect x={-10} y={-12} width={6} height={24} rx={2} fill={PAPER} />
        <rect x={4} y={-12} width={6} height={24} rx={2} fill={PAPER} />
      </g>
      {/* next */}
      <g transform={`translate(1080 ${y})`} fill={PAPER}>
        <path d="M-2 -12 L14 0 L-2 12 Z M-18 -12 L-2 0 L-18 12 Z" />
      </g>
      {/* shuffle */}
      <g transform={`translate(1200 ${y})`} {...st}>
        <path d="M-16 -10 H-6 L6 10 H16 M10 4 L16 10 L10 16" />
        <path d="M-16 10 H-6 L6 -10 H16 M10 -16 L16 -10 L10 -4" />
      </g>
    </svg>
  );
};

// ---------- scrolling waveform ----------
const WAVE_BARS = 120;
const Waveform: React.FC<{ frame: number }> = ({ frame }) => {
  const cx = 960;
  const y = 940;
  const step = 8;
  const x0 = cx - (WAVE_BARS * step) / 2;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: WAVE_BARS }, (_, i) => {
        // newest sample at the right edge; older ones scroll left
        const f = frame - (WAVE_BARS - 1 - i) * 0.5;
        const r = f < 0 ? 0 : at(RMS, f);
        const b = f < 0 ? 0 : at(BANDS, f)[(i * 7) % 28];
        const h = 2 + Math.pow(r * 0.55 + b * 0.45, 1.8) * 95 * (0.45 + 0.55 * Math.sin(i * 1.7 + 0.3) ** 2);
        const fade = interpolate(i, [0, 14, WAVE_BARS - 1], [0.15, 1, 1], clamp);
        return <rect key={i} x={x0 + i * step} y={y - h} width={3} height={h * 2} rx={1.5} fill={PAPER} opacity={fade} />;
      })}
    </svg>
  );
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const RisePlayer: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const rms = at(RMS, frame);

  const intro = interpolate(frame, [0, 24], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const flash = frame < DROP ? 0 : interpolate(frame, [DROP, DROP + 10], [0.9, 0], clamp);
  const endP = interpolate(frame, [END, END + 18], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const fill = endP;
  const ui = (1 - endP) * intro;
  const outro = interpolate(frame, [PLAYER_DURATION - 20, PLAYER_DURATION], [1, 0], clamp);

  const songT = SONG_START + t;
  const prog = songT / SONG_LEN;
  const barX0 = 560;
  const barX1 = 1360;
  const barY = 690;
  const knobX = barX0 + (barX1 - barX0) * prog;
  const km = 0.82 + t * 0.0033;

  const endText = interpolate(frame, [END + 10, END + 26], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const endSub = interpolate(frame, [END + 22, END + 38], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const logoLift = endP * 50;

  return (
    <AbsoluteFill style={{ backgroundColor: INK, opacity: outro }}>
      <Audio src={staticFile("player-skydive.wav")} />

      <AbsoluteFill style={{ opacity: intro, transform: `translateY(${logoLift}px)` }}>
        <LogoEq frame={frame} fill={fill} flash={flash} />
      </AbsoluteFill>

      {/* track info */}
      <div
        style={{
          position: "absolute",
          top: 548,
          width: "100%",
          textAlign: "center",
          opacity: ui,
          transform: `translateY(${(1 - intro) * 20}px)`,
        }}
      >
        <div style={{ fontFamily: MONT, fontWeight: 700, fontSize: 40, letterSpacing: 10, color: PAPER }}>SKY DIVE</div>
        <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 4, color: PAPER, opacity: 0.55, marginTop: 10 }}>
          RISE RUN · {km.toFixed(2)} KM
        </div>
      </div>

      {/* progress */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: ui }}>
        <line x1={barX0} y1={barY} x2={barX1} y2={barY} stroke={PAPER} strokeOpacity={0.25} strokeWidth={4} strokeLinecap="round" />
        <line x1={barX0} y1={barY} x2={knobX} y2={barY} stroke={PAPER} strokeWidth={4} strokeLinecap="round" />
        <circle cx={knobX} cy={barY} r={11 + rms * 5} fill={PAPER} />
      </svg>
      <div style={{ position: "absolute", top: barY + 18, left: barX0, fontFamily: MONO, fontSize: 22, color: PAPER, opacity: 0.6 * ui }}>
        {fmt(songT)}
      </div>
      <div
        style={{
          position: "absolute",
          top: barY + 18,
          left: barX1 - 200,
          width: 200,
          textAlign: "right",
          fontFamily: MONO,
          fontSize: 22,
          color: PAPER,
          opacity: 0.6 * ui,
        }}
      >
        {fmt(SONG_LEN)}
      </div>

      <AbsoluteFill style={{ opacity: ui }}>
        <Controls pulse={frame >= DROP ? rms : 0} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: ui }}>
        <Waveform frame={frame} />
      </AbsoluteFill>

      {/* end card */}
      <div
        style={{
          position: "absolute",
          top: 640,
          width: "100%",
          textAlign: "center",
          fontFamily: KR,
          fontWeight: 700,
          fontSize: 72,
          color: PAPER,
          opacity: endText,
          transform: `translateY(${(1 - endText) * 30}px)`,
        }}
      >
        노래 한 곡이면 충분해
      </div>
      <div
        style={{
          position: "absolute",
          top: 750,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 26,
          letterSpacing: 8,
          color: PAPER,
          opacity: endSub * 0.7,
        }}
      >
        RUN IN SOUND ENERGY
      </div>
    </AbsoluteFill>
  );
};

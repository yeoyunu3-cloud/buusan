import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadKr } from "@remotion/google-fonts/NotoSansKR";
import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  random,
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
import spectrum from "./player/hype6-spectrum.json";

const KR = loadKr("normal", { weights: ["700", "900"], subsets: ["korean", "latin"] }).fontFamily;
const MONO = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily;
const MONT = loadMontserrat("normal", { weights: ["800", "900"], subsets: ["latin"] }).fontFamily;

// 6s version of RiseHype (same scenes, retimed). Audio: src/beats/hype6_mix.py.
// Build 0-30, drop 30, cuts on beats 0/2/3/5/6/7 after the drop, end slam at 150.
// Original notes: 9.5s hype cut of the RISE player. Audio: src/beats/hype_mix.py (Sky Dive, 120 BPM, beat = 15f).
// Build 0-60, drop at 60, a new scene every 2 beats, hard stop + logo slam at 240.
// Every kick punches the camera, every cut flashes + glitches. Monochrome only.
export const HYPE6_DURATION = 180;
const HYPE_DURATION = HYPE6_DURATION;
const DROP = 30;
const BEAT = 15;
const END = 150;
const CUTS = [30, 60, 75, 105, 120, 135, 150];
const KICKS = [0, 7.5, 15, 22.5, 30, 60, 75, 90, 105, 120, 135, 138.75, 142.5, 146.25, 150];
const ROLL = [15, 18.75, 22.5, 24.4, 26.25, 28.1];
const HALF = BEAT / 2;

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const BANDS = spectrum.bands as number[][];
const RMS = spectrum.rms as number[];
const at = <T,>(arr: T[], f: number) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(f)))];
const since = (f: number, list: number[]) => {
  let d = Infinity;
  for (const k of list) if (f >= k) d = Math.min(d, f - k);
  return d;
};
const pop = (f: number, start: number, dur = 6) =>
  interpolate(f, [start, start + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2.2)) });

// ---------------- LED logo ----------------
const LOGO_W = 1300;
const LOGO_H = 552;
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
const bandAt = (bands: number[], c: number, cols: number) => {
  const pos = (c / (cols - 1)) * (bands.length - 1);
  const k = Math.floor(pos);
  const b = bands[k] + (bands[Math.min(k + 1, bands.length - 1)] - bands[k]) * (pos - k);
  return b * (1 + 0.6 * (c / (cols - 1)));
};

const LedLogo: React.FC<{ frame: number; scale: number; cy: number; fill?: number; id: string }> = ({
  frame,
  scale,
  cy,
  fill = 0,
  id,
}) => {
  const bands = at(BANDS, frame);
  const cells: React.ReactNode[] = [];
  for (let c = 0; c < COLS; c++) {
    const v = Math.min(1, bandAt(bands, c, COLS) * 1.25 + fill);
    const lit = Math.round(v * SEGS);
    // unlit segments are not drawn (pure black)
    for (let s = 0; s < lit; s++) {
      cells.push(
        <rect
          key={`${c}-${s}`}
          x={c * COL_W + 3}
          y={LOGO_H - (s + 1) * (SEG_H + SEG_GAP) + SEG_GAP}
          width={COL_W - 6}
          height={SEG_H}
          fill={PAPER}
          opacity={1}
        />,
      );
    }
  }
  const x = 960 - (LOGO_W * scale) / 2;
  const y = cy - (LOGO_H * scale) / 2;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id={id}>
          <LogoPaths />
        </clipPath>
      </defs>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <g clipPath={`url(#${id})`}>{cells}</g>
      </g>
    </svg>
  );
};

// ---------------- pieces ----------------
const Wave: React.FC<{ frame: number; y: number; width: number; maxH: number; bars: number; bar: number }> = ({
  frame,
  y,
  width,
  maxH,
  bars,
  bar,
}) => {
  const step = width / bars;
  const x0 = 960 - width / 2;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: bars }, (_, i) => {
        const f = frame - (bars - 1 - i) * 0.5;
        const r = f < 0 ? 0 : at(RMS, f);
        const b = f < 0 ? 0 : at(BANDS, f)[(i * 7) % 28];
        const h = 2 + Math.pow(r * 0.55 + b * 0.45, 1.8) * maxH * (0.45 + 0.55 * Math.sin(i * 1.7 + 0.3) ** 2);
        return <rect key={i} x={x0 + i * step} y={y - h} width={bar} height={h * 2} rx={bar / 2} fill={PAPER} />;
      })}
    </svg>
  );
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const Player: React.FC<{ frame: number; songT: number }> = ({ frame, songT }) => {
  const x0 = 560;
  const x1 = 1360;
  const y = 700;
  const kx = x0 + (x1 - x0) * Math.min(1, songT / 210);
  const rms = at(RMS, frame);
  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={x0} y1={y} x2={x1} y2={y} stroke={PAPER} strokeOpacity={0.25} strokeWidth={5} strokeLinecap="round" />
        <line x1={x0} y1={y} x2={kx} y2={y} stroke={PAPER} strokeWidth={5} strokeLinecap="round" />
        <circle cx={kx} cy={y} r={12 + rms * 8} fill={PAPER} />
      </svg>
      <div style={{ position: "absolute", top: y + 22, left: x0, fontFamily: MONO, fontSize: 24, color: PAPER, opacity: 0.7 }}>
        {fmt(songT)}
      </div>
      <div
        style={{ position: "absolute", top: y + 22, left: x1 - 200, width: 200, textAlign: "right", fontFamily: MONO, fontSize: 24, color: PAPER, opacity: 0.7 }}
      >
        3:30
      </div>
    </>
  );
};

const Big: React.FC<{ children: React.ReactNode; size: number; font?: string; weight?: number; top?: number; color?: string; s?: number; spacing?: number }> = ({
  children,
  size,
  font = MONT,
  weight = 900,
  top = 540,
  color = PAPER,
  s = 1,
  spacing = 0,
}) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: top - size * 0.62,
      textAlign: "center",
      fontFamily: font,
      fontWeight: weight,
      fontSize: size,
      lineHeight: 1.2,
      letterSpacing: spacing,
      color,
      transform: `scale(${s})`,
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);

// ---------------- scenes ----------------
const Build: React.FC<{ f: number }> = ({ f }) => {
  const words = ["SAME", "SONG", "FASTER"];
  const wi = Math.min(2, Math.floor(f / HALF));
  const wStart = wi * HALF;
  const inRoll = f >= 22.5;
  const rollIdx = ROLL.filter((r) => f >= r).length;
  const inv = inRoll && rollIdx % 2 === 1;
  const swell = interpolate(f, [24, 30], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const bar = interpolate(f, [0, 30], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: inv ? PAPER : INK }}>
      {!inRoll ? (
        <Big size={300} s={interpolate(pop(f, wStart, 3), [0, 1], [1.5, 1]) + (f - wStart) * 0.004} spacing={-6}>
          {words[wi]}
        </Big>
      ) : (
        <Big size={380} color={inv ? INK : PAPER} s={1 + (f - 22.5) * 0.02} spacing={-8}>
          RISE
        </Big>
      )}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <rect x={360} y={860} width={1200} height={3} fill={inv ? INK : PAPER} opacity={0.2} />
        <rect x={360} y={860} width={1200 * bar} height={3} fill={inv ? INK : PAPER} />
      </svg>
      <div
        style={{ position: "absolute", top: 885, left: 360, fontFamily: MONO, fontSize: 22, letterSpacing: 6, color: inv ? INK : PAPER, opacity: 0.7 }}
      >
        LOADING RUN
      </div>
      <div
        style={{ position: "absolute", top: 885, left: 1360, width: 200, textAlign: "right", fontFamily: MONO, fontSize: 22, color: inv ? INK : PAPER, opacity: 0.7 }}
      >
        {Math.floor(bar * 100)}%
      </div>
      <AbsoluteFill style={{ backgroundColor: PAPER, opacity: swell }} />
    </AbsoluteFill>
  );
};

const Hero: React.FC<{ f: number }> = ({ f }) => {
  const slam = interpolate(f, [DROP, DROP + 7], [1.7, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <AbsoluteFill style={{ transform: `scale(${slam})` }}>
        <LedLogo frame={f} scale={0.68} cy={330} id="hero6Clip" />
      </AbsoluteFill>
      <Big size={40} font={MONT} weight={800} top={620} spacing={12}>
        SKY DIVE
      </Big>
      <Player frame={f} songT={39 + f / 30} />
      <Wave frame={f} y={900} width={1000} maxH={90} bars={110} bar={3} />
    </AbsoluteFill>
  );
};

const FullEq: React.FC<{ f: number }> = ({ f }) => {
  const bands = at(BANDS, f);
  const cols = 32;
  const rows = 22;
  const cw = 1920 / cols;
  const rh = 1080 / rows;
  const cells: React.ReactNode[] = [];
  for (let c = 0; c < cols; c++) {
    // mirror: bass in the middle, highs on the edges
    const m = Math.abs(c - (cols - 1) / 2) / ((cols - 1) / 2);
    const v = Math.min(1, bandAt(bands, Math.round(m * (cols - 1)), cols) * 1.3);
    const lit = Math.round(v * rows);
    for (let r = 0; r < lit; r++) {
      cells.push(<rect key={`${c}-${r}`} x={c * cw + 4} y={1080 - (r + 1) * rh + 4} width={cw - 8} height={rh - 8} fill={PAPER} />);
    }
  }
  const s = pop(f, 60, 4);
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {cells}
      </svg>
      <AbsoluteFill style={{ transform: `scaleY(${s})` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, height: 320, backgroundColor: INK }} />
      </AbsoluteFill>
      <Big size={240} font={KR} weight={900} s={interpolate(s, [0, 1], [1.4, 1])} spacing={-8}>
        같은 노래
      </Big>
    </AbsoluteFill>
  );
};

const Timer: React.FC<{ f: number }> = ({ f }) => {
  const secs = Math.round(interpolate(f, [76, 88], [252, 238], { ...clamp, easing: Easing.in(Easing.quad) }));
  const done = f >= 90;
  const t = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  const s = done ? interpolate(pop(f, 90, 5), [0, 1], [1.25, 1]) : interpolate(pop(f, 75, 4), [0, 1], [1.4, 1]);
  return (
    <AbsoluteFill style={{ backgroundColor: done ? PAPER : INK }}>
      <Big size={380} font={MONO} weight={700} top={500} color={done ? INK : PAPER} s={s} spacing={-10}>
        {t}
      </Big>
      <Big size={64} font={KR} weight={900} top={800} color={done ? INK : PAPER} s={done ? pop(f, 90, 5) : 1}>
        {done ? "기록 갱신" : "더 빠르게"}
      </Big>
    </AbsoluteFill>
  );
};

const OneSong: React.FC<{ f: number }> = ({ f }) => {
  const s = pop(f, 105, 4);
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Wave frame={f} y={700} width={1840} maxH={260} bars={92} bar={10} />
      <Big size={150} font={KR} weight={900} top={260} s={interpolate(s, [0, 1], [1.5, 1])} spacing={-4}>
        노래 한 곡이면 충분해
      </Big>
    </AbsoluteFill>
  );
};

const Levels: React.FC<{ f: number }> = ({ f }) => {
  const words = ["동", "구", "시", "전국"];
  const i = Math.min(3, Math.floor((f - 120) / 3.75));
  const start = 120 + i * 3.75;
  const inv = i % 2 === 1;
  const s = interpolate(pop(f, start, 2), [0, 1], [1.4, 1]) + (f - start) * 0.012;
  return (
    <AbsoluteFill style={{ backgroundColor: inv ? PAPER : INK }}>
      <Big size={i === 3 ? 520 : 600} font={KR} weight={900} color={inv ? INK : PAPER} s={s} spacing={-20}>
        {words[i]}
      </Big>
      <div
        style={{
          position: "absolute",
          bottom: 90,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 26,
          letterSpacing: 10,
          color: inv ? INK : PAPER,
          opacity: 0.7,
        }}
      >
        RANKING · {["DONG", "GU", "SI", "NATIONAL"][i]}
      </div>
    </AbsoluteFill>
  );
};

const Rip: React.FC<{ f: number }> = ({ f }) => {
  // the knob rips through the whole song: one song = one run
  const songT = interpolate(f, [135, 148], [44, 210], { ...clamp, easing: Easing.in(Easing.cubic) });
  const s = pop(f, 135, 4);
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Big size={170} font={KR} weight={900} top={400} s={interpolate(s, [0, 1], [1.4, 1])} spacing={-4}>
        우리 동네 1등
      </Big>
      <Player frame={f} songT={songT} />
      <Wave frame={f} y={900} width={1000} maxH={90} bars={110} bar={3} />
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const slam = interpolate(f, [END, END + 6], [1.6, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const tag = interpolate(f, [END + 12, END + 20], [0, 1], clamp);
  const fade = interpolate(f, [HYPE_DURATION - 10, HYPE_DURATION], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <AbsoluteFill style={{ opacity: fade }}>
      <AbsoluteFill style={{ transform: `scale(${slam + (f - END) * 0.0015})` }}>
        <LedLogo frame={f} scale={0.9} cy={470} fill={1} id="end6Clip" />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: 830,
          width: "100%",
          textAlign: "center",
          fontFamily: MONO,
          fontWeight: 500,
          fontSize: 30,
          letterSpacing: 16,
          color: PAPER,
          opacity: tag,
          transform: `translateY(${(1 - tag) * 16}px)`,
        }}
      >
        RUN IN SOUND ENERGY
      </div>
    </AbsoluteFill>
    </AbsoluteFill>
  );
};

const sceneAt = (f: number) => {
  if (f < DROP) return <Build f={f} />;
  if (f < 60) return <Hero f={f} />;
  if (f < 75) return <FullEq f={f} />;
  if (f < 105) return <Timer f={f} />;
  if (f < 120) return <OneSong f={f} />;
  if (f < 135) return <Levels f={f} />;
  if (f < END) return <Rip f={f} />;
  return <EndCard f={f} />;
};

// horizontal slice glitch for a couple of frames after each cut
const Glitch: React.FC<{ f: number; amount: number; children: React.ReactNode }> = ({ f, amount, children }) => {
  if (amount <= 0.01) return <>{children}</>;
  const strips = 7;
  return (
    <>
      {Array.from({ length: strips }, (_, i) => {
        const top = (i / strips) * 100;
        const bottom = 100 - ((i + 1) / strips) * 100;
        const dx = (random(`g${Math.floor(f)}-${i}`) - 0.5) * 160 * amount;
        return (
          <AbsoluteFill key={i} style={{ clipPath: `inset(${top}% 0 ${bottom}% 0)`, transform: `translateX(${dx}px)` }}>
            {children}
          </AbsoluteFill>
        );
      })}
    </>
  );
};

export const RiseHype6: React.FC = () => {
  const frame = useCurrentFrame();
  const k = since(frame, KICKS);
  const cut = since(frame, CUTS);
  const kickAmt = frame < DROP ? 0.5 : 1;
  const punch = 1 + 0.06 * kickAmt * Math.exp(-k / 3);
  const shakeAmt = 18 * kickAmt * Math.exp(-k / 2.5) + (frame >= END ? 26 * Math.exp(-(frame - END) / 4) : 0);
  const sx = (random(`sx${frame}`) - 0.5) * 2 * shakeAmt;
  const sy = (random(`sy${frame}`) - 0.5) * 2 * shakeAmt;
  const rot = (random(`r${frame}`) - 0.5) * 0.012 * shakeAmt;
  // hard 1-frame invert on every cut (2 frames on drop / end): no grey fades
  const flash = cut < 1 || ((frame === DROP + 1 || frame === END + 1) && cut < 2) ? 1 : 0;
  const glitch = cut < 3 ? 1 - cut / 3 : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <Audio src={staticFile("rise-hype6.wav")} />
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) rotate(${rot}deg) scale(${punch})` }}>
        <Glitch f={frame} amount={glitch}>
          {sceneAt(frame)}
        </Glitch>
      </AbsoluteFill>
      {/* film grain-ish scanlines keep the flat black alive */}
      <AbsoluteFill
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 4px)",
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill style={{ backgroundColor: PAPER, opacity: flash, mixBlendMode: "difference" }} />
    </AbsoluteFill>
  );
};

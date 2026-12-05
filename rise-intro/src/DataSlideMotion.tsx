import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadKR } from "@remotion/google-fonts/IBMPlexSansKR";
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";

const KR = loadKR("normal", { weights: ["400", "500", "700"] }).fontFamily;
const MONO = loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily;

// Motion version of deck slide "02 / 07" (러닝 참여 13배). One virtual camera flies over the real
// slide layout: hook counter -> bar chart (x13 on the drop) -> 61% card -> 66% ring card -> pull back
// to the full slide. The last ~3s are exactly the static slide, so the deck can cut to it seamlessly.
// Layout is authored in 1024x576 slide units (S = 1.875 to 1920x1080). Events sit on a 120 BPM grid
// (15 frames/beat) to match public/data-slide.wav (src/beats/data_mix.py).
export const DATA_SLIDE_DURATION = 320;
// whole build-up runs at 1/SLOW speed (timings below are in "fast" frames)
const SLOW = 2.3;
const START = 0;
const S = 1920 / 1024;
const BG = "#0A0A0A";
const CARD = "#161616";
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.7, 0, 0.2, 1);
const OUT = Easing.out(Easing.cubic);

const ramp = (f: number, a: number, b: number, ease = OUT) => interpolate(f, [a, b], [0, 1], { ...c, easing: ease });

// camera keyframes: [frame, focusX, focusY, zoom]
const CAM: [number, number, number, number][] = [
  [0, 512, 288, 1],
];
const camAt = (f: number) => {
  if (f <= CAM[0][0]) return { x: CAM[0][1], y: CAM[0][2], z: CAM[0][3] };
  for (let i = 0; i < CAM.length - 1; i++) {
    const [f0, x0, y0, z0] = CAM[i];
    const [f1, x1, y1, z1] = CAM[i + 1];
    if (f <= f1) {
      const t = EASE((f - f0) / (f1 - f0));
      const raw = (f - f0) / (f1 - f0);
      // dolly out a little in the middle of a pan (not on the final pull-back)
      const dip = z0 === z1 ? 1 - 0.18 * Math.sin(Math.PI * raw) : 1;
      return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, z: (z0 + (z1 - z0) * t) * dip };
    }
  }
  const l = CAM[CAM.length - 1];
  return { x: l[1], y: l[2], z: l[3] };
};

// reveal: fade + rise
// reveal: fade + rise + de-blur (soft, expo-out)
const XO = Easing.out(Easing.exp);
const rise = (f: number, at: number, dist = 10, dur = 16): React.CSSProperties => {
  const p = ramp(f, at, at + dur, XO);
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)`, filter: p < 1 ? `blur(${(1 - p) * 4}px)` : undefined };
};

const T: React.FC<{ x: number; y: number; size: number; color?: string; weight?: number; mono?: boolean; style?: React.CSSProperties; children: React.ReactNode; right?: boolean; center?: boolean }> = ({ x, y, size, color = "#fff", weight = 400, mono, style, children, right, center }) => (
  <div
    style={{
      position: "absolute",
      left: right ? undefined : center ? x - 200 : x,
      right: right ? 1024 - x : undefined,
      width: center ? 400 : undefined,
      textAlign: center ? "center" : right ? "right" : "left",
      top: y,
      fontFamily: mono ? MONO : KR,
      fontSize: size,
      fontWeight: weight,
      color,
      lineHeight: 1.25,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

// title line revealed from under a mask
const MaskLine: React.FC<{ f: number; at: number; x: number; y: number; size: number; h: number; children: React.ReactNode }> = ({ f, at, x, y, size, h, children }) => {
  const p = ramp(f, at, at + 18, Easing.out(Easing.exp));
  return (
    <div style={{ position: "absolute", left: x, top: y, height: h, overflow: "hidden" }}>
      <div style={{ transform: `translateY(${(1 - p) * h}px)`, fontFamily: KR, fontWeight: 700, fontSize: size, color: "#fff", lineHeight: `${h}px`, whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>
        {children}
      </div>
    </div>
  );
};

const Chip: React.FC<{ f: number; at: number; x: number; w: number; label: string }> = ({ f, at, x, w, label }) => {
  const p = ramp(f, at, at + 12);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 37,
        width: w,
        height: 23,
        borderRadius: 12,
        background: "#1E1E1E",
        opacity: p,
        transform: `translateX(${(1 - p) * -8}px)`,
        fontFamily: MONO,
        fontSize: 10,
        color: "#E6E6E6",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {label}
    </div>
  );
};

// slot-machine number: each digit is a reel that spins and lands on its target (staggered left->right).
// p = 0..1 progress; at p >= 1 it renders the plain text so the last frame matches the static slide.
const Odo: React.FC<{ text: string; p: number; spins?: number }> = ({ text, p, spins = 2 }) => {
  if (p >= 1) return <>{text}</>;
  const digits = text.split("").filter((ch) => /\d/.test(ch)).length;
  let di = 0;
  return (
    <span style={{ display: "inline-flex" }}>
      {text.split("").map((ch, i) => {
        if (!/\d/.test(ch)) return <span key={i} style={{ opacity: Math.min(1, p * 3) }}>{ch}</span>;
        const k = di++;
        const lag = 0.18 * (digits - 1);
        const q = XO(Math.max(0, Math.min(1, (p - 0.18 * k) / (1 - lag))));
        const steps = (spins + k) * 10 + Number(ch);
        const pos = q * steps;
        const base = Math.floor(pos);
        const frac = pos - base;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", overflow: "hidden", padding: "0 0.3em", margin: "0 -0.3em", verticalAlign: "top", WebkitMaskImage: "linear-gradient(transparent, #000 22%, #000 78%, transparent)", maskImage: "linear-gradient(transparent, #000 22%, #000 78%, transparent)" }}>
            <span style={{ opacity: 0 }}>{ch}</span>
            {[0, 1].map((o) => (
              <span key={o} style={{ position: "absolute", left: 0, right: 0, textAlign: "center", top: `${(o - frac) * 1.25}em` }}>
                {(base + o) % 10}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
};

export const DataSlideMotion: React.FC = () => {
  const f = useCurrentFrame() / SLOW + START;
  const cam = camAt(f);
  const prev = camAt(f - 1);
  const speed = Math.hypot((cam.x - prev.x) * cam.z * S, (cam.y - prev.y) * cam.z * S) + Math.abs(cam.z - prev.z) * 600;
  const blur = Math.min(5, speed * 0.05);
  // hit shake on the x13 slam
  const shake = 0;
  const sx = shake * Math.sin(f * 2.3);
  const sy = shake * Math.cos(f * 3.1);

  // --- chart ---
  const base = ramp(f, 12, 26, EASE);
  const b23 = ramp(f, 18, 34, XO);
  // 13 copies of the 2023 bar fly over and stack into the 2024 bar, then fuse into one white bar
  const BLK = 153 / 13;
  const blockStart = (i: number) => 32 + i * 2.6 - i * i * 0.06;
  const FLY = 9;
  const landed = Array.from({ length: 13 }, (_, i) => f >= blockStart(i) + FLY).filter(Boolean).length;
  const merge = ramp(f, 68, 80, XO);
  const h24 = 153;
  const xShow = ramp(f, 38, 46, XO);
  const grid = 0;

  // --- card 1 ---
  const c1 = ramp(f, 74, 92, XO);
  const kr = ramp(f, 86, 106, EASE);
  const wd = ramp(f, 94, 106, EASE);
  // --- card 2 ---
  const c2 = ramp(f, 86, 104, XO);
  const ring = interpolate(f, [94, 120], [0, 0.66], { ...c, easing: EASE });
  const R = 46;
  const circ = 2 * Math.PI * R;

  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <AbsoluteFill style={{ filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1024,
            height: 576,
            transformOrigin: "0 0",
            transform: `translate(${960 + sx}px, ${540 + sy}px) scale(${cam.z * S}) translate(${-cam.x}px, ${-cam.y}px)`,
          }}
        >
          {/* fine grid, gone by the final slide */}
          <svg width={1024} height={576} style={{ position: "absolute", inset: 0, opacity: grid * ramp(f, 56, 76) }}>
            {Array.from({ length: 33 }, (_, i) => (
              <line key={`v${i}`} x1={i * 32} y1={0} x2={i * 32} y2={576} stroke="#fff" strokeOpacity={0.045} strokeWidth={0.5} />
            ))}
            {Array.from({ length: 19 }, (_, i) => (
              <line key={`h${i}`} x1={0} y1={i * 32} x2={1024} y2={i * 32} stroke="#fff" strokeOpacity={0.045} strokeWidth={0.5} />
            ))}
          </svg>

          {/* header */}
          <Chip f={f} at={0} x={55} w={45} label="rise" />
          <Chip f={f} at={3} x={107} w={85} label="01 근거 분석" />
          <T x={972} y={42} size={10} mono color="#8A8A8A" right style={rise(f, 6, 6)}>
            02 / 07
          </T>
          <T x={52} y={95} size={13} color="#A0A0A0" style={{ ...rise(f, 2, 8), letterSpacing: "0.1em" }}>
            그래프로 보는 러닝 천만 시대
          </T>
          <MaskLine f={f} at={5} x={52} y={122} size={34.5} h={46}>
            달리기 참여,
          </MaskLine>
          <MaskLine f={f} at={9} x={52} y={167} size={34.5} h={46}>
            1년 만에 13배 늘었어요
          </MaskLine>

          {/* chart */}
          <div style={{ position: "absolute", left: 55, top: 451, width: 400 * base, height: 1, background: "#3A3A3A" }} />
          <div style={{ position: "absolute", left: 66, top: 451 - 11 * b23, width: 158, height: 11 * b23, background: "#5C5C5C", borderRadius: "5px 5px 0 0" }} />
          <T x={144} y={407} size={25.5} mono color="#A8A8A8" center style={rise(f, 22, 8)}>
            <Odo text="0.5%" p={ramp(f, 22, 40, (t) => t)} spins={1} />
          </T>
          <T x={145} y={464} size={13.5} mono color="#B0B0B0" center style={rise(f, 20, 6)}>
            2023
          </T>
          {merge < 1 &&
            Array.from({ length: 13 }, (_, i) => {
              const q = ramp(f, blockStart(i), blockStart(i) + FLY, Easing.inOut(Easing.cubic));
              if (q <= 0) return null;
              const gap = 2 * (1 - merge);
              const top = 451 - (i + 1) * BLK;
              const x = 66 + (277 - 66) * q;
              const y = 440 + (top - 440) * q - 70 * Math.sin(Math.PI * q);
              const h = 11 + (BLK - 11) * q;
              const land = f - (blockStart(i) + FLY);
              const squash = land >= 0 && land < 4 ? 1 - 0.25 * Math.exp(-land) : 1;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: x,
                    top: y + gap / 2 + (h - gap) * (1 - squash),
                    width: 158,
                    height: Math.max(1, (h - gap) * squash),
                    background: "#5C5C5C",
                    borderRadius: i === 12 ? "6px 6px 0 0" : 1.5 * (1 - merge),
                    transform: `rotate(${-10 * Math.sin(Math.PI * q)}deg)`,
                    opacity: Math.min(1, q * 4),
                  }}
                />
              );
            })}
          <div
            style={{
              position: "absolute",
              left: 277,
              top: 451 - h24,
              width: 158,
              height: h24,
              background: "#fff",
              borderRadius: "8px 8px 0 0",
              opacity: merge,
              boxShadow: merge < 1 ? `0 0 ${40 * (1 - merge)}px rgba(255,255,255,${0.5 * merge})` : undefined,
            }}
          />
          <T x={356} y={451 - h24 - 65} size={48.5} mono weight={500} center style={{ ...rise(f, 70, 8), letterSpacing: "0.02em" }}>
            <Odo text="6.8%" p={ramp(f, 70, 92, (t) => t)} />
          </T>
          <T x={356} y={464} size={13.5} mono color="#E0E0E0" center style={rise(f, 30, 6)}>
            2024
          </T>
          <div
            style={{
              position: "absolute",
              left: 466,
              top: 306,
              fontFamily: KR,
              fontWeight: 700,
              fontSize: 41,
              color: merge > 0 ? "#fff" : "#8A8A8A",
              lineHeight: 1,
              opacity: xShow,
              transform: `scale(${1 + 0.12 * Math.sin(Math.PI * merge)})`,
              transformOrigin: "0% 50%",
            }}
          >
            ×{Math.max(1, landed)}
          </div>
          <T x={469} y={354} size={13} color="#A0A0A0" style={rise(f, 80, 6)}>
            1년 만에
          </T>
          <T x={54} y={490} size={12.7} color="#C4C4C4" style={rise(f, 84, 6)}>
            최근 1년 달리기 참여 경험 (복수응답) · 2023 → 2024
          </T>
          <T x={54} y={514} size={9.6} color="#6A6A6A" style={rise(f, 87, 6)}>
            출처: 문화체육관광부, 2024 국민생활체육조사
          </T>

          {/* card 1: 61% */}
          <div style={{ position: "absolute", left: 630, top: 117, width: 342, height: 171, borderRadius: 16, background: CARD, opacity: c1, transform: `translateY(${(1 - c1) * 16}px)` }} />
          <T x={656} y={142} size={55} weight={700} style={{ ...rise(f, 78, 10), letterSpacing: "-0.13em" }}>
            <Odo text="61%" p={ramp(f, 78, 102, (t) => t)} />
          </T>
          <T x={655} y={211} size={13.6} color="#D2D2D2" style={rise(f, 88, 6)}>
            국내 러닝 인구 증가율
          </T>
          <T x={655} y={231} size={13.6} color="#D2D2D2" style={rise(f, 91, 6)}>
            세계 평균의 약 10배
          </T>
          <T x={658} y={260} size={9.5} color="#6E6E6E" style={rise(f, 96, 6)}>
            가민 커넥트 데이터 · 2025
          </T>
          <T x={822} y={148} size={10.5} color="#CFCFCF" style={rise(f, 84, 6)}>
            한국
          </T>
          <T x={947} y={148} size={10.5} weight={700} right style={rise(f, 84, 6)}>
            61%
          </T>
          <div style={{ position: "absolute", left: 822, top: 167, width: 125, height: 8, borderRadius: 4, background: "#2A2A2A", opacity: c1 }} />
          <div style={{ position: "absolute", left: 822, top: 167, width: 125 * kr, height: 8, borderRadius: 4, background: "#fff" }} />
          <T x={822} y={190} size={10.5} color="#CFCFCF" style={rise(f, 92, 6)}>
            세계 평균
          </T>
          <T x={950} y={190} size={10.5} weight={700} right style={rise(f, 92, 6)}>
            <span style={{ color: "#9A9A9A", fontWeight: 400 }}>약 </span>6%
          </T>
          <div style={{ position: "absolute", left: 822, top: 210, width: 125, height: 8, borderRadius: 4, background: "#2A2A2A", opacity: c1 }} />
          <div style={{ position: "absolute", left: 822, top: 210, width: Math.max(0, 12 * wd), height: 8, borderRadius: 4, background: "#6A6A6A" }} />
          <T x={822} y={231} size={8.5} color="#666" style={rise(f, 98, 6)}>
            러닝 인구 증가율 · 2025
          </T>

          {/* card 2: 66% */}
          <div style={{ position: "absolute", left: 630, top: 301, width: 342, height: 171, borderRadius: 16, background: CARD, opacity: c2, transform: `translateY(${(1 - c2) * 16}px)` }} />
          <T x={656} y={326} size={55} weight={700} style={{ ...rise(f, 90, 10), letterSpacing: "-0.13em" }}>
            <Odo text="66%" p={ramp(f, 90, 114, (t) => t)} />
          </T>
          <T x={655} y={394} size={13} color="#D2D2D2" style={rise(f, 100, 6)}>
            서울마라톤 참가자 중
          </T>
          <T x={655} y={413} size={13} color="#D2D2D2" style={rise(f, 103, 6)}>
            MZ세대 비중 (3만 5천 명)
          </T>
          <T x={658} y={444} size={9.5} color="#6E6E6E" style={rise(f, 108, 6)}>
            JTBC 서울마라톤 · 2024
          </T>
          <svg width={1024} height={576} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <circle cx={899} cy={387} r={R} fill="none" stroke="#262626" strokeWidth={11} opacity={c2} />
            <circle
              cx={899}
              cy={387}
              r={R}
              fill="none"
              stroke="#fff"
              strokeWidth={11}
              strokeDasharray={`${circ * ring} ${circ}`}
              transform={`rotate(-90 899 387)`}
            />
          </svg>
          <T x={896} y={371} size={16} mono weight={500} center style={rise(f, 98, 6)}>
            MZ
          </T>
          <T x={896} y={397} size={9.5} color="#A8A8A8" center style={rise(f, 102, 6)}>
            66%
          </T>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { C, inter, noto } from "./theme";

// 등고선 위에 최단 경로(빨강, 언덕을 곧장 넘음)와 편한길로 경로(파랑, 둘러 감)가 그려진다.
const SHORT = "M 360 860 L 760 640 L 1060 430 L 1500 250";
const LENIS = "M 360 860 C 620 900 900 860 1120 720 S 1440 470 1500 250";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const RouteDraw: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ease = Easing.inOut(Easing.cubic);
  const pShort = interpolate(frame, [12, 60], [0, 1], { ...clamp, easing: ease });
  const pComfort = interpolate(frame, [62, 120], [0, 1], { ...clamp, easing: ease });
  const stair = spring({ frame: frame - 44, fps, config: { damping: 9, stiffness: 160 } });
  const cardA = spring({ frame: frame - 58, fps, config: { damping: 20 } });
  const cardB = spring({ frame: frame - 118, fps, config: { damping: 20 } });
  const fade = interpolate(frame, [192, 210], [1, 0], clamp);
  const contours = Array.from({ length: 9 }, (_, i) => i);
  const L = 1600;
  return (
    <AbsoluteFill style={{ backgroundColor: C.navy, opacity: fade }}>
      <svg width={1920} height={1080}>
        {contours.map((i) => (
          <ellipse key={i} cx={980} cy={500} rx={120 + i * 85} ry={70 + i * 52} fill="none" stroke={C.line} strokeWidth={2}
            transform={`rotate(-18 980 500)`} opacity={interpolate(frame, [i * 2, i * 2 + 16], [0, 1], clamp)} />
        ))}
        <path d={SHORT} fill="none" stroke={C.red} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L} strokeDashoffset={L * (1 - pShort)} opacity={interpolate(frame, [120, 140], [1, 0.35], clamp)} />
        <path d={LENIS} fill="none" stroke={C.blueL} strokeWidth={16} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - pComfort)} />
        <circle cx={360} cy={860} r={18} fill={C.white} />
        <circle cx={1500} cy={250} r={18} fill={C.white} opacity={interpolate(frame, [50, 60], [0, 1], clamp)} />
        <g transform={`translate(905 535) scale(${stair})`}>
          <circle r={34} fill={C.red} />
          <path d="M -16 12 h 10 v -8 h 10 v -8 h 10 v -8" stroke={C.white} strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 120, top: 100, fontFamily: noto, fontWeight: 700, fontSize: 40, color: C.muted }}>부산역 → 이바구캠프 · 어르신</div>
      {[
        { x: 120, y: 200, s: cardA, color: C.red, title: "최단 경로", a: "계단 1곳", b: "최대 경사 30%" },
        { x: 120, y: 390, s: cardB, color: C.blueL, title: "편한길로", a: "계단 0곳", b: "최대 경사 약 15%" },
      ].map((c) => (
        <div key={c.title} style={{ position: "absolute", left: c.x, top: c.y, width: 620, padding: "26px 34px", borderRadius: 28, background: C.card, borderLeft: `10px solid ${c.color}`, opacity: c.s, transform: `translateX(${(1 - c.s) * -40}px)` }}>
          <div style={{ fontFamily: c.title === "편한길로" ? inter : noto, fontWeight: 800, fontSize: 34, color: c.color }}>{c.title}</div>
          <div style={{ fontFamily: noto, fontWeight: 900, fontSize: 56, color: C.white }}>{c.a}<span style={{ color: C.muted, fontSize: 36, fontWeight: 700 }}>{"  ·  " + c.b}</span></div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

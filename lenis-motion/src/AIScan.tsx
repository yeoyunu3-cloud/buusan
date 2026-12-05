import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { C, inter, noto } from "./theme";

// 점 격자로 그린 계단 거리 → 스캔선이 지나가면 탐지 박스가 뜨고 숫자가 1,076까지 오른다.
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const COLS = 48, ROWS = 26, GAP = 22, OX = 120, OY = 260;

// 계단 모양: 오른쪽 아래에서 위로 올라가는 7단
const isStair = (c: number, r: number) => {
  const step = Math.floor((c - 8) / 4);
  return c >= 8 && c < 36 && step >= 0 && r >= ROWS - 4 - step * 3 && r < ROWS;
};
const isRamp = (c: number, r: number) => c >= 38 && c < 47 && r >= ROWS - 1 - Math.floor((c - 38) * 0.7) && r < ROWS;

const BOXES = [
  { c0: 7, r0: 3, c1: 36, r1: 26, label: "stairs 0.64", color: C.blueL, at: 50 },
  { c0: 37, r0: 18, c1: 47, r1: 26, label: "ramp", color: C.sky, at: 70 },
  { c0: 0, r0: 22, c1: 7, r1: 26, label: "curb", color: C.red, at: 86 },
];

export const AIScan: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scanX = interpolate(frame, [20, 100], [OX - 40, OX + COLS * GAP + 40], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const count = Math.round(interpolate(frame, [40, 130], [0, 1076], { ...clamp, easing: Easing.out(Easing.cubic) }));
  const fade = interpolate(frame, [192, 210], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: C.navy, opacity: fade }}>
      <svg width={1920} height={1080}>
        {Array.from({ length: COLS * ROWS }).map((_, i) => {
          const c = i % COLS, r = Math.floor(i / COLS);
          const x = OX + c * GAP, y = OY + r * GAP;
          const on = isStair(c, r) || isRamp(c, r);
          const lit = scanX > x;
          const appear = interpolate(frame, [(c + r) * 0.25, (c + r) * 0.25 + 10], [0, 1], clamp);
          return <circle key={i} cx={x} cy={y} r={on ? 7 : 3} fill={on ? (lit ? C.white : C.muted) : C.line} opacity={appear} />;
        })}
        <rect x={scanX - 3} y={OY - 40} width={6} height={ROWS * GAP + 60} fill={C.blueL} opacity={frame > 20 && frame < 104 ? 0.9 : 0} />
        {BOXES.map((b) => {
          const s = spring({ frame: frame - b.at, fps, config: { damping: 14, stiffness: 180 } });
          const x = OX + b.c0 * GAP - 14, y = OY + b.r0 * GAP - 14, w = (b.c1 - b.c0) * GAP + 6, h = (b.r1 - b.r0) * GAP + 6;
          return (
            <g key={b.label} opacity={s} transform={`translate(${x + w / 2} ${y + h / 2}) scale(${0.92 + s * 0.08}) translate(${-w / 2} ${-h / 2})`}>
              <rect width={w} height={h} rx={10} fill="none" stroke={b.color} strokeWidth={5} />
              <rect y={-46} width={b.label.length * 19 + 28} height={42} rx={8} fill={b.color} />
              <text x={14} y={-16} fontFamily={inter} fontWeight={800} fontSize={28} fill={C.navy}>{b.label}</text>
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: 120, top: 100, fontFamily: noto, fontWeight: 700, fontSize: 40, color: C.muted }}>YOLO11n · 부산 거리 사진 2,547장</div>
      <div style={{ position: "absolute", right: 120, top: 300, textAlign: "right" }}>
        <div style={{ fontFamily: inter, fontWeight: 800, fontSize: 200, color: C.white, letterSpacing: -6, fontVariantNumeric: "tabular-nums" }}>{count.toLocaleString("en-US")}</div>
        <div style={{ fontFamily: noto, fontWeight: 700, fontSize: 44, color: C.blueL }}>AI가 찾은 장애물</div>
      </div>
    </AbsoluteFill>
  );
};

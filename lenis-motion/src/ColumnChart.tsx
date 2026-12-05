import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, inter, noto } from "./theme";

// 세로 막대가 바닥선에서 왼쪽부터 차례로 솟고, 숫자가 막대 꼭대기를 따라 올라간다 (한 번 재생 후 멈춤).
export type Bar = { label: string; sub?: string; value: number; display: string; color: string; group?: number };
export type ColumnChartProps = {
  bars: Bar[];
  dark?: boolean;
  title?: string;
  legend?: { label: string; color: string }[];
  barWidth?: number;
};

const expo = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// "17.6%" → 0에서 17.6까지 같은 소수 자리로 세기
const countText = (display: string, p: number) =>
  display.replace(/[\d,]+(\.\d+)?/, (m) => {
    const n = parseFloat(m.replace(/,/g, ""));
    const dec = (m.split(".")[1] || "").length;
    const v = n * p;
    return dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US");
  });

export const ColumnChart: React.FC<ColumnChartProps> = ({ bars, dark, title, legend, barWidth = 120 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const bg = dark ? C.navy : C.white;
  const ink = dark ? C.white : "#102640";
  const muted = dark ? C.muted : "#6B7889";
  const grid = dark ? "rgba(255,255,255,0.07)" : "rgba(16,38,64,0.07)";

  const top = title || legend ? 86 : 40;
  const bottom = height - (bars.some((b) => b.sub) ? 118 : 84);
  const chartH = bottom - top - 64; // 숫자가 올라갈 자리
  const groups = Array.from(new Set(bars.map((b, i) => b.group ?? i)));
  const groupGap = barWidth * 0.9, innerGap = barWidth * 0.22;
  const totalW = bars.length * barWidth + (groups.length - 1) * groupGap + (bars.length - groups.length) * innerGap;
  let x = (width - totalW) / 2;
  const xs = bars.map((b, i) => {
    if (i > 0) x += (b.group ?? i) === (bars[i - 1].group ?? i - 1) ? innerGap : groupGap;
    const at = x; x += barWidth; return at;
  });

  const base = interpolate(frame, [0, 0.5 * fps], [0, 1], { ...clamp, easing: expo });
  return (
    <AbsoluteFill style={{ backgroundColor: bg }}>
      <svg width={width} height={height} style={{ position: "absolute" }}>
        {Array.from({ length: Math.floor(width / 28) }).map((_, i) =>
          Array.from({ length: Math.floor((bottom - top) / 28) }).map((__, j) => (
            <circle key={`${i}-${j}`} cx={14 + i * 28} cy={top + 14 + j * 28} r={1.6} fill={grid} />
          )),
        )}
        <rect x={(width - totalW) / 2 - 30} y={bottom} width={(totalW + 60) * base} height={3} rx={1.5} fill={dark ? C.line : "#DCE2EA"} />
      </svg>
      {title && <div style={{ position: "absolute", left: 0, top: 6, fontFamily: noto, fontWeight: 700, fontSize: 30, color: ink }}>{title}</div>}
      {legend && (
        <div style={{ position: "absolute", right: 0, top: 10, display: "flex", gap: 28 }}>
          {legend.map((l) => (
            <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: noto, fontWeight: 700, fontSize: 24, color: muted }}>
              <span style={{ width: 18, height: 18, borderRadius: 5, background: l.color }} />{l.label}
            </div>
          ))}
        </div>
      )}
      {bars.map((b, i) => {
        const start = 0.35 * fps + i * 0.13 * fps;
        const p = interpolate(frame, [start, start + 1.25 * fps], [0, 1], { ...clamp, easing: expo });
        const h = Math.max(b.value * chartH * p, p > 0 ? 6 : 0);
        const label = interpolate(frame, [start + 0.15 * fps, start + 0.5 * fps], [0, 1], clamp);
        const showName = (b.group === undefined || i === 0 || b.group !== bars[i - 1].group);
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: xs[i], top: bottom - h, width: barWidth, height: h, borderRadius: "16px 16px 4px 4px", background: b.color }} />
            <div style={{ position: "absolute", left: xs[i] - 40, width: barWidth + 80, top: bottom - h - 58, textAlign: "center", fontFamily: inter, fontWeight: 800, fontSize: 40, letterSpacing: -1, color: b.color === C.sky ? ink : b.color, opacity: label, fontVariantNumeric: "tabular-nums" }}>
              {countText(b.display, p)}
            </div>
            {b.label && (b.group === undefined || showName) && (
              <div style={{ position: "absolute", top: bottom + 18, left: xs[i] - 60, width: (b.group === undefined ? barWidth : barWidth * 2 + innerGap) + 120, textAlign: "center", fontFamily: noto, fontWeight: 700, fontSize: 28, color: ink, opacity: base }}>
                {b.label}
                {b.sub && <div style={{ fontWeight: 500, fontSize: 21, color: muted, marginTop: 4 }}>{b.sub}</div>}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

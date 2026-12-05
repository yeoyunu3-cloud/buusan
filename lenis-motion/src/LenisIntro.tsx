import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { C, inter, noto } from "./theme";

// 가장 빠른 길 (회색 띠) → 한 줄이 '가장 편한 길'(파랑)로 바뀜 → 편한길로 로고
const Band: React.FC<{ text: string; y: number; speed: number; color: string; dir: 1 | -1; opacity: number }> = ({ text, y, speed, color, dir, opacity }) => {
  const frame = useCurrentFrame();
  // 같은 묶음을 두 번 이어 붙이고 0 → -50%로 움직이면 이음새 없이 반복된다
  const p = (frame * speed * 0.02) % 50;
  const x = dir === -1 ? -p : -50 + p;
  const block = (
    <span style={{ display: "inline-block" }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} style={{ marginRight: 72 }}>{text}</span>
      ))}
    </span>
  );
  return (
    <div style={{ position: "absolute", top: y, left: 0, width: "max-content", display: "flex", whiteSpace: "nowrap", fontFamily: noto, fontWeight: 900, fontSize: 132, color, opacity, letterSpacing: -4, transform: `translateX(${x}%)` }}>
      {block}
      {block}
    </div>
  );
};

export const LenisIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(frame, [70, 92], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const swap = interpolate(frame, [28, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const logo = spring({ frame: frame - 88, fps, config: { damping: 18, stiffness: 120 } });
  const tag = spring({ frame: frame - 104, fps, config: { damping: 20 } });
  const fadeEnd = interpolate(frame, [168, 180], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rows = [80, 260, 440, 620, 800];
  return (
    <AbsoluteFill style={{ backgroundColor: C.navy, overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: out, transform: `scale(${interpolate(out, [0, 1], [1.08, 1])})` }}>
        {rows.map((y, i) =>
          i === 2 ? (
            <React.Fragment key={i}>
              <Band text="가장 빠른 길" y={y} speed={9} color={C.line} dir={-1} opacity={1 - swap} />
              <Band text="가장 편한 길" y={y} speed={9} color={C.blueL} dir={-1} opacity={swap} />
            </React.Fragment>
          ) : (
            <Band key={i} text="가장 빠른 길" y={y} speed={5 + i * 1.5} color={C.line} dir={i % 2 ? 1 : -1} opacity={1} />
          ),
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: fadeEnd }}>
        <div style={{ fontFamily: inter, fontWeight: 800, fontSize: 300, color: C.white, letterSpacing: -10, transform: `translateY(${(1 - logo) * 60}px) scale(${0.9 + logo * 0.1})`, opacity: logo }}>
          편한길로
        </div>
        <div style={{ fontFamily: noto, fontWeight: 700, fontSize: 52, color: C.sky, marginTop: 8, opacity: tag, transform: `translateY(${(1 - tag) * 24}px)` }}>
          가장 빠른 길이 아니라, 나에게 가장 편한 길
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

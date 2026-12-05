import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { LOGO_SCALE, LOGO_X, RiseIntroBounceBeat } from "./RiseIntroBounceBeat";

// The final bounce intro (1112-4) with a waveform underneath that is driven by the ball itself:
// every landing (dot hops, the drop, the note-head hops) kicks the bars up exactly on that frame,
// peaking right under where the ball lands and rippling outward. No audio analysis, so the sync
// is frame-exact with the animation (and the hits in subclair-heavier.wav sit on the same landings).
const SPEED = 95 / 75;
export const BOUNCE_WAVE_DURATION = 228;

// RiseIntroBounceBeat word centers (RUN / IN / SOUND / ENERGY)
export const WC = [611, 767, 963, 1249];
export const headX = (x: number) => LOGO_X + x * LOGO_SCALE;

// [animation frame, screen x, strength, spread]
export const LANDINGS: [number, number, number, number][] = [
  [12, WC[0], 0.7, 1],
  [24, WC[1], 0.7, 1],
  [36, WC[2], 0.7, 1],
  [48, WC[3], 0.8, 1],
  [60, WC[3], 0.45, 1],
  [84, 960, 1.0, 1.3],
  [90, 960, 0.55, 1],
  [96, 960, 0.35, 1],
  [108, 960, 1.35, 4], // drop: the whole line goes
  [120, headX(420), 0.7, 1],
  [132, headX(850), 0.7, 1],
  [144, headX(1150), 0.75, 1],
  [156, headX(645.067), 1.1, 1.6], // head lands on the i, swoosh shoots
];

export const BARS = 96;
export const X0 = 960 - 560;
export const X1 = 960 + 560;
export const Y = 880;
export const MAX_H = 120;
const gauss = (d: number, s: number) => Math.exp(-(d * d) / (2 * s * s));

export const heightAt = (a: number, x: number, i: number, landings = LANDINGS) => {
  let h = 0;
  for (const [L, lx, s, spread] of landings) {
    const dt = a - L;
    if (dt < 0 || dt > 40) continue;
    const d = x - lx;
    const body = s * Math.exp(-dt / 6) * gauss(d, (90 + dt * 14) * spread);
    const ripple = s * 0.45 * Math.exp(-dt / 7) * gauss(Math.abs(d) - dt * 38, 45);
    h += body + ripple;
  }
  const texture = 0.55 + 0.45 * random(`bar${i}`);
  return Math.min(1.2, h) * texture;
};

export const RiseIntroBounceWave: React.FC = () => {
  const frame = useCurrentFrame();
  const a = frame * SPEED;
  const step = (X1 - X0) / (BARS - 1);
  const show = interpolate(frame, [0, 6, BOUNCE_WAVE_DURATION - 8, BOUNCE_WAVE_DURATION], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill>
      <RiseIntroBounceBeat track="subclair-heavier.wav" speed={SPEED} durationInFrames={228} fadeFrom={226} />
      {/* white + difference: reads on both the white and the black phases */}
      <AbsoluteFill style={{ mixBlendMode: "difference", opacity: show }}>
        <svg width={1920} height={1080}>
          {Array.from({ length: BARS }, (_, i) => {
            const x = X0 + i * step;
            const idle = 2 + 2.5 * random(`idle${i}`);
            const h = idle + heightAt(a, x, i) * MAX_H;
            return <rect key={i} x={x - 2} y={Y - h} width={4} height={h * 2} rx={2} fill="#FFFFFF" />;
          })}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

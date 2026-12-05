import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, random, staticFile, useCurrentFrame } from "remotion";
import { BARS, headX, heightAt, MAX_H, WC, X0, X1, Y } from "./RiseIntroBounceWave";

// Same ball-driven waveform as RiseIntroBounceWave, laid over the user's original intro video
// (public/intro-original.mp4, its own music kept as is). Landing times were measured from that
// video's frames (background flips for the dot, lowest head positions for the note head), since
// its logo phase runs slower than RiseIntroBounceBeat's defaults.
export const BOUNCE_WAVE_ORIG_DURATION = 408; // 13.6s
const U = 36; // time unit for heightAt's decay constants: 36 per second
export const T = (sec: number) => sec * U;
export const ORIG_LANDINGS: [number, number, number, number][] = [
  [T(0.333), WC[0], 0.7, 1],
  [T(0.667), WC[1], 0.7, 1],
  [T(1.0), WC[2], 0.7, 1],
  [T(1.333), WC[3], 0.8, 1],
  [T(1.646), WC[3], 0.45, 1],
  [T(2.354), 960, 1.0, 1.3],
  [T(2.52), 960, 0.55, 1],
  [T(2.69), 960, 0.35, 1],
  [T(3.13), 960, 1.35, 4], // circle fills the screen
  [T(3.708), headX(420), 0.7, 1], // head on R
  [T(4.167), headX(850), 0.7, 1], // S
  [T(4.625), headX(1150), 0.75, 1], // E
  [T(5.229), headX(645.067), 1.1, 1.6], // lands on the i, swoosh shoots
];

export const RiseIntroBounceWaveOrig: React.FC = () => {
  const frame = useCurrentFrame();
  const a = T(frame / 30);
  const step = (X1 - X0) / (BARS - 1);
  // in after the first frames, out before the circle wipe / tagline (~6.3s) so it never covers them
  const show = interpolate(frame, [4, 8, 180, 190], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <OffthreadVideo src={staticFile("intro-original.mp4")} style={{ width: 1920, height: 1080 }} />
      <AbsoluteFill style={{ mixBlendMode: "difference", opacity: show }}>
        <svg width={1920} height={1080}>
          {Array.from({ length: BARS }, (_, i) => {
            const x = X0 + i * step;
            const idle = 2 + 2.5 * random(`idle${i}`);
            const h = idle + heightAt(a, x, i, ORIG_LANDINGS) * MAX_H;
            return <rect key={i} x={x - 2} y={Y - h} width={4} height={h * 2} rx={2} fill="#FFFFFF" />;
          })}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

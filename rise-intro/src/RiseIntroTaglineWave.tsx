import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, random, staticFile, useCurrentFrame } from "remotion";
import { heightAt, Y } from "./RiseIntroBounceWave";
import { ORIG_LANDINGS, T } from "./RiseIntroBounceWaveOrig";
import spectrum from "./player/origintro-spectrum.json";

const MONT = loadMontserrat("normal", { weights: ["800"], subsets: ["latin"] }).fontFamily;

// The waveform under the original intro is the tagline "RUN IN SOUND ENERGY" lit as an LED
// equalizer (same look as the LED logo in RisePlayer): the text is a mask over a grid of square
// segments, each column lights from the bottom up. Resting level follows the original music
// (src/player/origintro-spectrum.json) plus a slow flicker; every ball landing drives the columns
// under the ball to full and ripples outward (ORIG_LANDINGS). Unlit segments are not drawn (black).
// After the last landing the whole line fills so it reads before fading out.
export const TAGLINE_WAVE_DURATION = 408;
const TEXT = "RUN IN SOUND ENERGY";
const FONT_SIZE = 104;
const CAP = FONT_SIZE * 0.7; // Montserrat cap height
const HALF_W = 760;
const COL = 10; // column pitch
const SEG_W = 7.5;
const ROW = 8; // row pitch
const SEG_H = 6;
const COLS = Math.floor((HALF_W * 2) / COL);
const TOP = Y - CAP / 2 - 2;
const BOTTOM = Y + CAP / 2 + 2;
const ROWS = Math.ceil((BOTTOM - TOP) / ROW);

const BANDS = spectrum.bands as number[][];
const at = <T,>(arr: T[], f: number) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(f)))];

export const RiseIntroTaglineWave: React.FC = () => {
  const frame = useCurrentFrame();
  const a = T(frame / 30);
  const show = interpolate(frame, [4, 10, 180, 190], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // after the head lands on the i (5.23s) and its ripple settles, light everything up
  const fill = interpolate(frame, [162, 172], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const bands = at(BANDS, frame);
  const x0 = 960 - HALF_W;
  const cells: React.ReactNode[] = [];
  for (let c = 0; c < COLS; c++) {
    const x = x0 + c * COL;
    const k = Math.min(bands.length - 1, Math.floor((c / COLS) * bands.length));
    // slow per-column flicker (changes every 3 frames) so the resting line breathes
    const flick = random(`f${c}-${Math.floor(frame / 3)}`);
    const rest = 0.22 + 0.22 * flick + bands[k] * 0.5;
    const pulse = heightAt(a, x + SEG_W / 2, c, ORIG_LANDINGS) * 1.6;
    const v = Math.min(1, rest + pulse + fill);
    const lit = Math.round(v * ROWS);
    for (let r = 0; r < lit; r++) {
      cells.push(<rect key={`${c}-${r}`} x={x} y={BOTTOM - (r + 1) * ROW + (ROW - SEG_H)} width={SEG_W} height={SEG_H} fill="#FFFFFF" />);
    }
  }
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <OffthreadVideo src={staticFile("intro-original.mp4")} style={{ width: 1920, height: 1080 }} />
      {/* white + difference: reads on both the white and the black phases */}
      <AbsoluteFill style={{ mixBlendMode: "difference", opacity: show }}>
        <svg width={1920} height={1080}>
          <defs>
            <clipPath id="taglineClip">
              <text
                x={960}
                y={Y + CAP / 2}
                textAnchor="middle"
                fontFamily={MONT}
                fontWeight={800}
                fontSize={FONT_SIZE}
                letterSpacing={FONT_SIZE * 0.05}
              >
                {TEXT}
              </text>
            </clipPath>
          </defs>
          <g clipPath="url(#taglineClip)">{cells}</g>
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

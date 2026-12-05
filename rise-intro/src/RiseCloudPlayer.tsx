import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  Sequence,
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
import spectrum from "./player/cloud-spectrum.json";

const MONO = loadMono("normal", { weights: ["500"], subsets: ["latin"] }).fontFamily;

// Calm 6s player intro: dark cloud sky, RISE logo, a minimal music-player UI.
// The play button is tapped at frame 30, the song starts on its drop and the logo lights up.
// No slogans; motion stays subtle (slow sky drift, soft logo pulse on the beat).
export const CLOUD_DURATION = 180;
const PLAY = 30;
const SONG_START = 40; // song position when play is tapped (Sky Dive drop)
const SONG_LEN = 210;

const PAPER = "#FFFFFF";
const INK = "#0A0A0A";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RMS = spectrum.rms as number[];
const at = (arr: number[], f: number) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(f)))];

const LOGO_W = 1300;
const LOGO_H = 552;
const LOGO_SCALE = 0.5;

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const Icons: React.FC<{ playing: boolean; press: number }> = ({ playing, press }) => {
  const y = 800;
  const st = { stroke: PAPER, strokeWidth: 3.5, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {/* shuffle */}
      <g transform={`translate(700 ${y})`} {...st}>
        <path d="M-15 -9 H-6 L6 9 H15 M10 4 L15 9 L10 14" />
        <path d="M-15 9 H-6 L6 -9 H15 M10 -14 L15 -9 L10 -4" />
      </g>
      {/* prev */}
      <g transform={`translate(830 ${y})`} fill={PAPER}>
        <rect x={-14} y={-14} width={5} height={28} rx={1.5} />
        <path d="M14 -14 L-7 0 L14 14 Z" />
      </g>
      {/* play / pause */}
      <g transform={`translate(960 ${y}) scale(${press})`}>
        <circle r={46} fill={PAPER} />
        {playing ? (
          <>
            <rect x={-11} y={-15} width={7} height={30} rx={2} fill={INK} />
            <rect x={4} y={-15} width={7} height={30} rx={2} fill={INK} />
          </>
        ) : (
          <path d="M-9 -16 L17 0 L-9 16 Z" fill={INK} />
        )}
      </g>
      {/* next */}
      <g transform={`translate(1090 ${y})`} fill={PAPER}>
        <rect x={9} y={-14} width={5} height={28} rx={1.5} />
        <path d="M-14 -14 L7 0 L-14 14 Z" />
      </g>
      {/* repeat */}
      <g transform={`translate(1220 ${y})`} {...st}>
        <path d="M-15 3 V-3 Q-15 -9 -9 -9 H13 M8 -14 L13 -9 L8 -4" />
        <path d="M15 -3 V3 Q15 9 9 9 H-13 M-8 14 L-13 9 L-8 4" />
      </g>
    </svg>
  );
};

export const RiseCloudPlayer: React.FC = () => {
  const frame = useCurrentFrame();
  const playing = frame >= PLAY;
  const songF = frame - PLAY;
  const rms = playing ? at(RMS, songF) : 0;

  const ui = interpolate(frame, [0, 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const out = interpolate(frame, [CLOUD_DURATION - 24, CLOUD_DURATION], [1, 0], clamp);
  // tap: button dips then springs back
  const press =
    frame < PLAY - 4
      ? 1
      : frame < PLAY
        ? interpolate(frame, [PLAY - 4, PLAY], [1, 0.88], clamp)
        : interpolate(frame, [PLAY, PLAY + 8], [0.88, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });

  // logo: dim until play, then lights up with a soft glow; gentle pulse on loud beats
  const light = interpolate(frame, [PLAY, PLAY + 10], [0.35, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pulse = 1 + Math.max(0, rms - 0.55) * 0.05;
  const glow = playing ? 6 + rms * 14 : 0;

  // sky: slow push-in, slightly faster drift once music plays
  const zoom = 1.04 + frame * 0.00025;
  const drift = -frame * 0.12;
  const sky = interpolate(frame, [PLAY, PLAY + 12], [0.75, 1], clamp);

  const songT = playing ? SONG_START + songF / 30 : SONG_START;
  const prog = songT / SONG_LEN;
  const x0 = 560;
  const x1 = 1360;
  const barY = 690;
  const kx = x0 + (x1 - x0) * prog;

  const lx = 960 - (LOGO_W * LOGO_SCALE) / 2;
  const ly = 360 - (LOGO_H * LOGO_SCALE) / 2;

  return (
    <AbsoluteFill style={{ backgroundColor: INK, opacity: out }}>
      <Sequence from={PLAY} layout="none">
        <Audio src={staticFile("cloud-play.wav")} />
      </Sequence>

      <AbsoluteFill style={{ overflow: "hidden", opacity: sky }}>
        <Img
          src={staticFile("clouds.png")}
          style={{
            position: "absolute",
            width: 1920,
            top: -560,
            left: 0,
            transform: `translateX(${drift}px) scale(${zoom})`,
            transformOrigin: "50% 70%",
          }}
        />
        {/* vignette keeps the UI readable */}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.55) 100%)" }} />
      </AbsoluteFill>

      <AbsoluteFill style={{ opacity: ui }}>
        <svg
          width={1920}
          height={1080}
          style={{ position: "absolute", inset: 0, filter: `drop-shadow(0 0 ${glow}px rgba(255,255,255,0.45))` }}
        >
          <g
            transform={`translate(960 360) scale(${pulse}) translate(-960 -360) translate(${lx} ${ly}) scale(${LOGO_SCALE})`}
            fill={PAPER}
            opacity={light}
          >
            <path d={PATH_R} />
            <path d={PATH_I} />
            <path d={PATH_S} />
            <path d={PATH_E} />
            <path d={PATH_SWOOSH} />
            <path d={PATH_FLAG} />
          </g>
        </svg>

        {/* heart */}
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <path
            transform={`translate(1346 645)`}
            d="M0 6 C-3 -1 -14 -1 -14 8 C-14 15 -5 20 0 24 C5 20 14 15 14 8 C14 -1 3 -1 0 6 Z"
            fill="none"
            stroke={PAPER}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <line x1={x0} y1={barY} x2={x1} y2={barY} stroke={PAPER} strokeOpacity={0.3} strokeWidth={4} strokeLinecap="round" />
          <line x1={x0} y1={barY} x2={kx} y2={barY} stroke={PAPER} strokeWidth={4} strokeLinecap="round" />
          <circle cx={kx} cy={barY} r={9} fill={PAPER} />
        </svg>
        <div style={{ position: "absolute", top: barY + 16, left: x0, fontFamily: MONO, fontSize: 20, color: PAPER, opacity: 0.85 }}>
          {fmt(songT)}
        </div>
        <div
          style={{ position: "absolute", top: barY + 16, left: x1 - 200, width: 200, textAlign: "right", fontFamily: MONO, fontSize: 20, color: PAPER, opacity: 0.85 }}
        >
          -{fmt(SONG_LEN - songT)}
        </div>
        <Icons playing={playing} press={press} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

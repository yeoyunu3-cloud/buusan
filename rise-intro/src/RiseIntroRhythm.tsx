import { loadFont as loadArchivoBlack } from "@remotion/google-fonts/ArchivoBlack";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  Sequence,
  Track,
  useCurrentFrame,
} from "remotion";
import {
  PATH_E,
  PATH_FLAG,
  PATH_I,
  PATH_R,
  PATH_S,
  PATH_SWOOSH,
} from "./logoPaths";

loadFont("normal", { weights: ["500"], subsets: ["latin"] });
// Archivo Black has clean, non-overlapping contours, so outlines stay tidy.
loadArchivoBlack("normal", { weights: ["400"], subsets: ["latin"] });

// Rhythmic typography: one bold word per beat, black/white cuts, and a
// different micro-animation for every word. Each beat is its own Sequence on
// the "Beats" track; the letter motion inside is computed per frame.

const INK = "#0A0A0A";
const PAPER = "#FFFFFF";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const MOVE = Easing.bezier(0.65, 0, 0.35, 1);

const TYPE: React.CSSProperties = {
  fontFamily: "Archivo Black",
  fontWeight: 400,
  textTransform: "uppercase",
  letterSpacing: "0.01em",
  lineHeight: 1,
  whiteSpace: "nowrap",
};

const Center: React.FC<{ readonly bg: string; readonly children: React.ReactNode }> = ({
  bg,
  children,
}) => (
  <AbsoluteFill style={{ backgroundColor: bg, justifyContent: "center", alignItems: "center" }}>
    {children}
  </AbsoluteFill>
);

// A white bar opens across the middle and splits apart.
const BarIntro: React.FC = () => {
  const f = useCurrentFrame();
  const w = interpolate(f, [0, 5], [0, 900], { ...clamp, easing: OUT });
  const split = interpolate(f, [5, 10], [0, 560], { ...clamp, easing: MOVE });
  const bar = (dy: number): React.CSSProperties => ({
    position: "absolute",
    left: 960 - w / 2,
    top: 540 - 18 + dy,
    width: w,
    height: 36,
    backgroundColor: PAPER,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <div style={bar(-split)} />
      <div style={bar(split)} />
    </AbsoluteFill>
  );
};

// Letters arrive at scattered heights and angles, then snap onto the baseline.
const ScatterSnap: React.FC<{ readonly word: string }> = ({ word }) => {
  const f = useCurrentFrame();
  return (
    <Center bg={PAPER}>
      <div style={{ ...TYPE, fontSize: 230, color: INK, display: "flex" }}>
        {word.split("").map((ch, i) => {
          const t = interpolate(f, [i * 1.5, i * 1.5 + 9], [0, 1], { ...clamp, easing: OUT });
          const dy = (random(`sy-${word}-${i}`) - 0.5) * 260;
          const rot = (random(`sr-${word}-${i}`) - 0.5) * 50;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                translate: `0px ${dy * (1 - t)}px`,
                rotate: `${rot * (1 - t)}deg`,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
    </Center>
  );
};

// Typed in letter by letter behind an underline cursor.
const TypeUnderline: React.FC<{ readonly word: string }> = ({ word }) => {
  const f = useCurrentFrame();
  const n = Math.min(word.length, Math.floor(f / 3) + 1);
  return (
    <Center bg={PAPER}>
      <div style={{ ...TYPE, fontSize: 230, color: INK, display: "flex", alignItems: "flex-end" }}>
        <span>{word.slice(0, n)}</span>
        <span
          style={{
            display: "inline-block",
            width: 120,
            height: 22,
            marginLeft: 14,
            marginBottom: 6,
            backgroundColor: INK,
            opacity: f < word.length * 3 + 4 ? 1 : 0,
          }}
        />
      </div>
    </Center>
  );
};

// Opens from a line in the middle; echoes stack above and below.
const EchoReveal: React.FC<{ readonly word: string }> = ({ word }) => {
  const f = useCurrentFrame();
  const open = (delay: number) =>
    interpolate(f, [delay, delay + 6], [50, 0], { ...clamp, easing: OUT });
  const line = (dy: number, delay: number, echo: boolean) => (
    <div
      style={{
        ...TYPE,
        position: "absolute",
        width: "100%",
        textAlign: "center",
        top: 540 - 95 + dy,
        fontSize: 190,
        color: echo ? "transparent" : PAPER,
        WebkitTextStroke: echo ? "3px #FFFFFF" : undefined,
        opacity: echo ? 0.55 : 1,
        clipPath: `inset(${open(delay)}% 0% ${open(delay)}% 0%)`,
        scale: interpolate(f, [0, 22], [1, 1.06], clamp),
      }}
    >
      {word}
    </div>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      {line(-200, 4, true)}
      {line(0, 0, false)}
      {line(200, 4, true)}
    </AbsoluteFill>
  );
};

// A white panel slides across; letters spin in and invert where they cross it.
const SpinSplit: React.FC<{ readonly word: string }> = ({ word }) => {
  const f = useCurrentFrame();
  const edge = interpolate(f, [0, 24], [0, 1920], { ...clamp, easing: MOVE });
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <div
        style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: edge, backgroundColor: PAPER }}
      />
      <AbsoluteFill
        style={{ justifyContent: "center", alignItems: "center", mixBlendMode: "difference" }}
      >
        <div style={{ ...TYPE, fontSize: 210, color: PAPER, display: "flex" }}>
          {word.split("").map((ch, i) => {
            const t = interpolate(f, [i * 1.5, i * 1.5 + 10], [0, 1], { ...clamp, easing: OUT });
            const dx = (random(`px-${word}-${i}`) - 0.5) * 900;
            const dy = (random(`py-${word}-${i}`) - 0.5) * 700;
            const rot = (random(`pr-${word}-${i}`) - 0.5) * 540;
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  opacity: t > 0 ? 1 : 0,
                  translate: `${dx * (1 - t)}px ${dy * (1 - t)}px`,
                  rotate: `${rot * (1 - t)}deg`,
                  scale: 0.4 + 0.6 * t,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Two lines push up out of a mask, one after the other.
const StackTwo: React.FC<{ readonly top: string; readonly bottom: string }> = ({ top, bottom }) => {
  const f = useCurrentFrame();
  const rise = (delay: number) =>
    interpolate(f, [delay, delay + 8], [100, 0], { ...clamp, easing: OUT });
  const row = (text: string, delay: number) => (
    <div style={{ overflow: "hidden", height: 150 }}>
      <div style={{ ...TYPE, fontSize: 150, color: INK, translate: `0px ${rise(delay)}%` }}>{text}</div>
    </div>
  );
  return (
    <Center bg={PAPER}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        {row(top, 0)}
        {row(bottom, 6)}
      </div>
    </Center>
  );
};

// Outline first, then it fills and outline echoes appear above and below.
const OutlineFill: React.FC<{ readonly word: string }> = ({ word }) => {
  const f = useCurrentFrame();
  const filled = f >= 8;
  const echo = (dy: number) => (
    <div
      style={{
        ...TYPE,
        position: "absolute",
        width: "100%",
        textAlign: "center",
        top: 540 - 120 + dy,
        fontSize: 240,
        color: "transparent",
        WebkitTextStroke: "3px #FFFFFF",
        opacity: interpolate(f, [10, 13], [0, 0.6], clamp),
        translate: `0px ${interpolate(f, [10, 16], [-dy * 0.3, 0], { ...clamp, easing: OUT })}px`,
      }}
    >
      {word}
    </div>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      {echo(-250)}
      {echo(250)}
      <div
        style={{
          ...TYPE,
          position: "absolute",
          width: "100%",
          textAlign: "center",
          top: 540 - 120,
          fontSize: 240,
          color: filled ? PAPER : "transparent",
          WebkitTextStroke: "3px #FFFFFF",
          scale: interpolate(f, [0, 8, 10], [0.9, 1, 1.04], clamp),
        }}
      >
        {word}
      </div>
    </AbsoluteFill>
  );
};

// Grey word filling up with white from left to right.
const FillSweep: React.FC<{ readonly word: string }> = ({ word }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 12], [100, 0], { ...clamp, easing: MOVE });
  const style: React.CSSProperties = { ...TYPE, fontSize: 280, gridArea: "1 / 1" };
  return (
    <Center bg={INK}>
      <div style={{ display: "grid" }}>
        <div style={{ ...style, color: "#3C3C3C" }}>{word}</div>
        <div style={{ ...style, color: PAPER, clipPath: `inset(0% ${p}% 0% 0%)` }}>{word}</div>
      </div>
    </Center>
  );
};

// Logo opens from the middle line, tagline follows.
const LogoEnd: React.FC = () => {
  const f = useCurrentFrame();
  const open = interpolate(f, [4, 14], [50, 0], { ...clamp, easing: OUT });
  const lineW = interpolate(f, [0, 5], [0, 1000], { ...clamp, easing: OUT });
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <div
        style={{
          position: "absolute",
          left: 960 - lineW / 2,
          top: 540 - 70 - 3,
          width: lineW,
          height: 6,
          backgroundColor: PAPER,
          opacity: f < 14 ? 1 : 0,
        }}
      />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column" }}>
        <svg
          width={900}
          height={382}
          viewBox="0 0 1300 552"
          style={{
            overflow: "visible",
            clipPath: `inset(${open}% -10% ${open}% -10%)`,
            scale: interpolate(f, [4, 40], [1.05, 1], { ...clamp, easing: OUT }),
          }}
        >
          <path d={PATH_SWOOSH} fill={PAPER} />
          <path d={PATH_R} fill={PAPER} />
          <path d={PATH_I} fill={PAPER} />
          <path d={PATH_S} fill={PAPER} />
          <path d={PATH_E} fill={PAPER} />
          <path d={PATH_FLAG} fill={PAPER} />
          <circle cx={645.067} cy={151.406} r={39.8} fill={PAPER} />
        </svg>
        <div
          style={{
            marginTop: 60,
            fontFamily: "Montserrat",
            fontWeight: 500,
            fontSize: 32,
            letterSpacing: "0.32em",
            color: "#8A8A8A",
            opacity: interpolate(f, [24, 36], [0, 1], clamp),
          }}
        >
          RUN IN SOUND ENERGY
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const RiseIntroRhythm: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      <Track name="Beats">
        <Sequence name="Bar intro" from={0} durationInFrames={10}>
          <BarIntro />
        </Sequence>
        <Sequence name="RUN" from={10} durationInFrames={18}>
          <ScatterSnap word="Run" />
        </Sequence>
        <Sequence name="IN" from={28} durationInFrames={16}>
          <TypeUnderline word="In" />
        </Sequence>
        <Sequence name="SOUND" from={44} durationInFrames={22}>
          <EchoReveal word="Sound" />
        </Sequence>
        <Sequence name="ENERGY" from={66} durationInFrames={24}>
          <SpinSplit word="Energy" />
        </Sequence>
        <Sequence name="Run In / Sound Energy" from={90} durationInFrames={24}>
          <StackTwo top="Run In" bottom="Sound Energy" />
        </Sequence>
        <Sequence name="RISE outline" from={114} durationInFrames={22}>
          <OutlineFill word="Rise" />
        </Sequence>
        <Sequence name="RISE fill" from={136} durationInFrames={16}>
          <FillSweep word="Rise" />
        </Sequence>
        <Sequence name="Logo" from={152} durationInFrames={88}>
          <LogoEnd />
        </Sequence>
      </Track>
    </AbsoluteFill>
  );
};

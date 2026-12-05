import { loadFont } from "@remotion/google-fonts/Inter";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  random,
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

loadFont("normal", { weights: ["400", "500"], subsets: ["latin"] });

const FONT: React.CSSProperties = {
  fontFamily: "Inter",
  fontWeight: 400,
  letterSpacing: "-0.04em",
  lineHeight: 1,
};

// One word, centered. Background and color come from the instance style.
const WordInner: React.FC<{
  readonly text: string;
  readonly size: number;
}> = ({ text, size }) => (
  <span style={{ ...FONT, fontSize: size }}>{text}</span>
);

const Word = Interactive.create({
  Component: WordInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    ...Interactive.textSchema,
    text: { type: "string", default: "", description: "Word" },
    size: {
      type: "number",
      default: 120,
      min: 10,
      description: "Font size",
      hiddenFromList: false,
    },
  },
});

// Two words stacked and offset; the second one cuts in a beat later.
const TwoLineInner: React.FC<{
  readonly top: string;
  readonly bottom: string;
}> = ({ top, bottom }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ ...FONT, fontSize: 170, display: "flex", flexDirection: "column" }}>
      <span style={{ translate: "-140px 0px" }}>{top}</span>
      <span
        style={{
          alignSelf: "flex-end",
          translate: "140px 0px",
          opacity: frame >= 10 ? 1 : 0,
        }}
      >
        {bottom}
      </span>
    </div>
  );
};

const TwoLine = Interactive.create({
  Component: TwoLineInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    ...Interactive.textSchema,
    top: { type: "string", default: "", description: "Top word" },
    bottom: { type: "string", default: "", description: "Bottom word" },
  },
});

// Three words spread to the corners of the frame, cutting in one by one.
const CornersInner: React.FC<{
  readonly tl: string;
  readonly mr: string;
  readonly bl: string;
  readonly dots: boolean;
}> = ({ tl, mr, bl, dots }) => {
  const frame = useCurrentFrame();
  const word: React.CSSProperties = { ...FONT, position: "absolute", fontSize: 190 };
  return (
    <>
      <span style={{ ...word, left: 110, top: 100 }}>{tl}</span>
      <span
        style={{
          ...word,
          right: 110,
          top: 540 - 95,
          opacity: frame >= 6 ? 1 : 0,
        }}
      >
        {mr}
      </span>
      <span
        style={{
          ...word,
          left: 110,
          bottom: 100,
          opacity: frame >= 12 ? 1 : 0,
        }}
      >
        {bl}
      </span>
      {dots ? (
        <span
          style={{
            ...FONT,
            position: "absolute",
            right: 120,
            bottom: 120,
            fontSize: 44,
            letterSpacing: "0.1em",
          }}
        >
          {".....".slice(0, Math.max(0, Math.floor((frame - 14) / 3)) % 6)}
        </span>
      ) : null}
    </>
  );
};

const Corners = Interactive.create({
  Component: CornersInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    ...Interactive.textSchema,
    tl: { type: "string", default: "", description: "Top left" },
    mr: { type: "string", default: "", description: "Middle right" },
    bl: { type: "string", default: "", description: "Bottom left" },
    dots: { type: "boolean", default: false, description: "Loading dots" },
  },
});

// The note from the logo with a particle burst (or slow drift).
// Particles are one generated template.
const PARTICLES = new Array(46).fill(true).map((_, i) => ({
  angle: random(`a-${i}`) * Math.PI * 2,
  dist: 180 + random(`d-${i}`) * 520,
  size: 5 + random(`s-${i}`) * 14,
  square: random(`q-${i}`) > 0.5,
  drift: (random(`v-${i}`) - 0.5) * 1.6,
}));

const NoteBurstInner: React.FC<{
  readonly color: string;
  readonly burst: boolean;
}> = ({ color, burst }) => {
  const frame = useCurrentFrame();
  const spread = burst
    ? interpolate(frame, [0, 10], [0.15, 1], {
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  return (
    <>
      {PARTICLES.map((p, i) => {
        const d = p.dist * spread + (burst ? 0 : frame * 1.2);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 960 + Math.cos(p.angle) * d * 1.3 - p.size / 2,
              top: 540 + Math.sin(p.angle) * d - p.size / 2 + (burst ? 0 : frame * p.drift),
              width: p.size,
              height: p.size,
              borderRadius: p.square ? 0 : "50%",
              backgroundColor: color,
              rotate: `${p.angle * 57 + frame * 4}deg`,
            }}
          />
        );
      })}
      <svg width={300} height={300} viewBox="600 -10 200 200" style={{ overflow: "visible" }}>
        <path d={PATH_FLAG} fill={color} />
        <circle cx={645.067} cy={151.406} r={39.8} fill={color} />
      </svg>
    </>
  );
};

const NoteBurst = Interactive.create({
  Component: NoteBurstInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    color: { type: "color", default: "#FFFFFF", description: "Ink color" },
    burst: { type: "boolean", default: true, description: "Burst (off = drift)" },
  },
});

// A wall of a repeated phrase. Vertical: stacked rows scrolling up, the row
// crossing the middle turns white. Horizontal: long rows sliding sideways with
// scattered white words. Generated from the phrase, so one template.
const WallInner: React.FC<{
  readonly phrase: string;
  readonly vertical: boolean;
}> = ({ phrase, vertical }) => {
  const frame = useCurrentFrame();
  const rowH = 86;
  const rows = 16;

  if (vertical) {
    const scroll = frame * 3;
    return (
      <>
        {new Array(rows).fill(true).map((_, r) => {
          const y = r * rowH - scroll - rowH;
          const center = y + rowH / 2;
          const lit = Math.abs(center - 540) < rowH / 2;
          return (
            <div
              key={r}
              style={{
                ...FONT,
                position: "absolute",
                left: 110,
                top: y,
                fontSize: 80,
                whiteSpace: "nowrap",
                color: lit ? "#FFFFFF" : "#0A0A0A",
              }}
            >
              {`${phrase} ${phrase} ${phrase} ${phrase} ${phrase}`}
            </div>
          );
        })}
      </>
    );
  }

  return (
    <>
      {new Array(rows - 3).fill(true).map((_, r) => (
        <div
          key={r}
          style={{
            ...FONT,
            position: "absolute",
            left: -200 - (r % 2) * 160 - frame * (r % 2 ? 5 : 3),
            top: r * rowH,
            fontSize: 80,
            whiteSpace: "nowrap",
          }}
        >
          {new Array(8).fill(true).map((__, k) => (
            <span
              key={k}
              style={{ color: (k + r * 2) % 5 === 0 ? "#FFFFFF" : "#0A0A0A" }}
            >
              {phrase}{" "}
            </span>
          ))}
        </div>
      ))}
    </>
  );
};

const Wall = Interactive.create({
  Component: WallInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    phrase: { type: "string", default: "", description: "Phrase" },
    vertical: { type: "boolean", default: true, description: "Vertical wall" },
  },
});

const LogoEndInner: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <svg
        width={1000}
        height={425}
        viewBox="0 0 1300 552"
        style={{
          overflow: "visible",
          scale: interpolate(frame, [0, 12], [1.04, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <path d={PATH_SWOOSH} fill="#FFFFFF" />
        <path d={PATH_R} fill="#FFFFFF" />
        <path d={PATH_I} fill="#FFFFFF" />
        <path d={PATH_S} fill="#FFFFFF" />
        <path d={PATH_E} fill="#FFFFFF" />
        <path d={PATH_FLAG} fill="#FFFFFF" />
        <circle cx={645.067} cy={151.406} r={39.8} fill="#FFFFFF" />
      </svg>
      <span
        style={{
          ...FONT,
          position: "absolute",
          right: 110,
          bottom: 100,
          fontSize: 34,
          letterSpacing: "0.02em",
          color: "#FFFFFF",
          opacity: frame >= 14 ? 0.7 : 0,
        }}
      >
        Run In Sound Energy
      </span>
    </>
  );
};

const LogoEnd = Interactive.create({
  Component: LogoEndInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
  },
});

export const RiseIntroCuts: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0A0A0A" }}>
      <Track name="Cuts">
        <Word
          name="Press small"
          from={0}
          durationInFrames={10}
          text="Press"
          size={64}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="Press big"
          from={10}
          durationInFrames={11}
          text="Press"
          size={230}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <TwoLine
          name="Press play"
          from={21}
          durationInFrames={21}
          top="Press"
          bottom="play"
          style={{ backgroundColor: "#FFFFFF", color: "#0A0A0A", justifyContent: "center", alignItems: "center" }}
        />
        <Corners
          name="Press play and run"
          from={42}
          durationInFrames={21}
          tl="Press"
          mr="play"
          bl="and run"
          dots={false}
          style={{ backgroundColor: "#8C8C8C", color: "#FFFFFF" }}
        />
        <Word
          name="180"
          from={63}
          durationInFrames={10}
          text="180"
          size={560}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="180 crop"
          from={73}
          durationInFrames={11}
          text="180"
          size={1400}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <NoteBurst
          name="Note burst"
          from={84}
          durationInFrames={10}
          color="#0A0A0A"
          burst
          style={{ backgroundColor: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <NoteBurst
          name="Note drift"
          from={94}
          durationInFrames={21}
          color="#FFFFFF"
          burst={false}
          style={{ backgroundColor: "#8C8C8C", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="every"
          from={115}
          durationInFrames={10}
          text="every"
          size={72}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="song."
          from={125}
          durationInFrames={22}
          text="song."
          size={72}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="Every"
          from={147}
          durationInFrames={10}
          text="Every"
          size={110}
          style={{ backgroundColor: "#FFFFFF", color: "#0A0A0A", justifyContent: "center", alignItems: "center" }}
        />
        <Wall
          name="Wall every song"
          from={157}
          durationInFrames={21}
          phrase="Every song."
          vertical
          style={{ backgroundColor: "#8C8C8C" }}
        />
        <Word
          name="leaves"
          from={178}
          durationInFrames={10}
          text="leaves"
          size={110}
          style={{ backgroundColor: "#FFFFFF", color: "#0A0A0A", justifyContent: "center", alignItems: "center" }}
        />
        <Wall
          name="Wall a route"
          from={188}
          durationInFrames={21}
          phrase="a route."
          vertical={false}
          style={{ backgroundColor: "#8C8C8C" }}
        />
        <Word
          name="don't"
          from={209}
          durationInFrames={11}
          text="don't"
          size={110}
          style={{ backgroundColor: "#FFFFFF", color: "#0A0A0A", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="stop 1"
          from={220}
          durationInFrames={11}
          text="stop"
          size={280}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="won't"
          from={231}
          durationInFrames={10}
          text="won't"
          size={110}
          style={{ backgroundColor: "#FFFFFF", color: "#0A0A0A", justifyContent: "center", alignItems: "center" }}
        />
        <Word
          name="stop 2"
          from={241}
          durationInFrames={11}
          text="stop"
          size={400}
          style={{ backgroundColor: "#0A0A0A", color: "#FFFFFF", justifyContent: "center", alignItems: "center" }}
        />
        <Corners
          name="Run In Sound Energy"
          from={252}
          durationInFrames={42}
          tl="Run"
          mr="In Sound"
          bl="Energy."
          dots
          style={{ backgroundColor: "#8C8C8C", color: "#FFFFFF" }}
        />
        <LogoEnd
          name="Logo"
          from={294}
          durationInFrames={81}
          style={{ backgroundColor: "#0A0A0A", justifyContent: "center", alignItems: "center" }}
        />
      </Track>
    </AbsoluteFill>
  );
};

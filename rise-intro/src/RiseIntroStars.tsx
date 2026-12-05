import { loadFont } from "@remotion/google-fonts/Montserrat";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  random,
  Sequence,
  Track,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

loadFont("normal", { weights: ["500", "600"], subsets: ["latin"] });

// Decorative starfield: one template, not individually editable.
const STARS = new Array(90).fill(true).map((_, i) => ({
  x: random(`x-${i}`) * 100,
  y: random(`y-${i}`) * 100,
  size: 1 + random(`s-${i}`) * 2.2,
  speed: 0.02 + random(`v-${i}`) * 0.06,
  phase: random(`p-${i}`) * Math.PI * 2,
}));

const Starfield: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {STARS.map((s, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${s.x}%`,
            top: `${(((s.y - frame * s.speed) % 100) + 100) % 100}%`,
            width: s.size,
            height: s.size,
            borderRadius: "50%",
            backgroundColor: "#FFFFFF",
            opacity: 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(frame / 9 + s.phase)),
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

// Words of `text` appear one after another on one centered line.
// The first word lands with a zoom-out. Word timing is computed per frame.
const WordLineInner: React.FC<{ readonly text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  const step = 8;

  return (
    <div
      style={{
        display: "flex",
        gap: "0.32em",
        fontFamily: "Montserrat",
        fontWeight: 600,
        fontSize: 76,
        color: "#FFFFFF",
      }}
    >
      {words.map((w, i) => {
        const start = i * step;
        if (frame < start) {
          return null;
        }
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity:
                i === 0
                  ? 1
                  : interpolate(frame, [start, start + 3], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
              scale:
                i === 0
                  ? interpolate(frame, [0, 7], [5, 1], {
                      easing: Easing.bezier(0.16, 1, 0.3, 1),
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      output: "perceptual-scale",
                    })
                  : 1,
              translate: `0px ${interpolate(frame, [start, start + 5], [14, 0], {
                easing: Easing.bezier(0.16, 1, 0.3, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px`,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

const WordLine = Interactive.create({
  Component: WordLineInner,
  layout: "absolute-fill",
  schema: {
    text: { type: "string", default: "", description: "Sentence" },
  },
});

// Hard cut to white with one black word.
const FlashInner: React.FC<{ readonly word: string }> = ({ word }) => {
  const frame = useCurrentFrame();
  return (
    <span
      style={{
        fontFamily: "Montserrat",
        fontWeight: 600,
        fontSize: 76,
        color: "#0A0A0A",
        scale: interpolate(frame, [0, 8], [1.08, 1], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          output: "perceptual-scale",
        }),
      }}
    >
      {word}
    </span>
  );
};

const Flash = Interactive.create({
  Component: FlashInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    word: { type: "string", default: "", description: "Word" },
  },
});

// Current word centered and bright, the previous word dimmed to its left.
const FocusInner: React.FC<{ readonly prev: string; readonly word: string }> = ({
  prev,
  word,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        alignItems: "baseline",
        fontFamily: "Montserrat",
        fontWeight: 600,
        fontSize: 76,
      }}
    >
      <span
        style={{
          justifySelf: "end",
          marginRight: "0.32em",
          color: "#FFFFFF",
          opacity: interpolate(frame, [0, 4], [1, 0.28], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {prev}
      </span>
      <span
        style={{
          color: "#FFFFFF",
          opacity: interpolate(frame, [0, 3], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: `0px ${interpolate(frame, [0, 5], [14, 0], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}px`,
        }}
      >
        {word}
      </span>
      <span />
    </div>
  );
};

const Focus = Interactive.create({
  Component: FocusInner,
  layout: "absolute-fill",
  schema: {
    prev: { type: "string", default: "", description: "Previous word" },
    word: { type: "string", default: "", description: "Current word" },
  },
});

const LogoRevealInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <>
      <Interactive.Div
        name="Logo"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          scale: interpolate(frame, [0, 4.5 * fps], [0.95, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            output: "perceptual-scale",
          }),
        }}
      >
        <Interactive.Svg
          name="RISE logo"
          width={1000}
          height={425}
          viewBox="0 0 1300 552"
          fill="none"
          style={{ overflow: "visible" }}
        >
          <defs>
            <clipPath id="stars-swoosh-wipe">
              <rect
                x={0}
                y={0}
                height={560}
                width={interpolate(frame, [0.4 * fps, 0.9 * fps], [0, 1300], {
                  easing: Easing.bezier(0.65, 0, 0.35, 1),
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
              />
            </clipPath>
          </defs>

          <g clipPath="url(#stars-swoosh-wipe)">
            <Interactive.Path
              name="Swoosh"
              d="M235.624 263.312L198.109 269.732C198.109 269.732 197.848 269.807 197.773 269.919L160.632 303.104C83.7729 371.862 37.0753 422.479 21.8827 454.134C11.0575 476.643 11.4682 501.615 23.1146 517.256C42.4879 543.498 107.29 556.003 191.017 550.179C367.281 537.488 672.253 453.014 889.951 360.925C906.823 353.833 920.373 347.599 919.963 346.964C919.328 346.554 914.326 348.01 908.316 350.287C866.845 366.748 623.353 438.083 527.307 460.368C413.755 486.609 313.976 502.026 255.856 502.026C208.151 502.026 182.32 495.158 164.813 478.285C151.486 465.146 147.94 454.731 151.262 438.083C155.63 415.984 165.223 401.613 231.257 319.118C257.088 287.053 278.776 259.728 279.373 258.496C281.463 255.361 278.962 255.585 235.624 263.274V263.312Z"
              fill="#FFFFFF"
            />
          </g>

          <Interactive.Path
            name="R"
            d="M462.914 105.601C373.55 111.648 225.619 152.672 97.2841 206.648C73.5434 216.615 -0.814473 252.45 0.00674862 253.495C0.417359 253.719 11.8771 250.36 25.6139 245.768C128.117 211.202 250.405 176.823 321.44 162.638C392.476 148.454 427.49 150.133 431.857 168.051C437.083 188.059 390.833 223.67 335.401 242.409C322.709 246.776 322.261 247 304.792 271.562C295.012 285.112 287.509 296.983 287.919 297.804C288.741 299.26 418.755 398.628 429.58 406.354C430.812 406.989 444.362 405.72 459.779 403.219L487.924 398.628L493.561 385.077C496.696 377.798 499.384 370.706 499.384 369.25C499.384 367.794 477.099 349.877 449.999 329.234C422.712 308.592 397.702 289.442 394.156 286.531L387.922 281.529L397.291 277.796C418.12 269.658 464.37 245.096 485.834 230.912C513.979 212.36 544.178 182.982 552.091 166.744C556.272 158.42 557.541 152.149 557.728 143.19C557.915 134.232 556.347 130.461 551.046 123.593C538.131 106.907 510.209 102.353 462.914 105.452V105.601Z"
            fill="#FFFFFF"
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              opacity: interpolate(frame, [0, 1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              scale: interpolate(frame, [0, 0.25 * fps], [1.15, 1], {
                easing: Easing.bezier(0.16, 1, 0.3, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />

          <Interactive.Path
            name="I"
            d="M647.913 193.695C631.451 196.831 615.549 201.086 611.854 202.019C608.42 202.99 604.575 203.475 603.754 204.894C603.156 205.939 602.373 207.283 600.954 210.344C594.496 224.416 577.811 260.923 543.319 349.914C534.361 373.468 527.082 392.841 527.268 393.028C528.537 394.26 608.084 379.478 609.54 377.835C611.219 376.156 649.966 278.878 671.206 223.894C676.432 210.157 681.62 196.793 682.666 194.106C683.897 191.381 684.756 188.88 684.756 188.469C684.756 186.79 678.933 187.648 647.876 193.695H647.913Z"
            fill="#FFFFFF"
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              opacity: interpolate(frame, [0.1 * fps, 0.1 * fps + 1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              scale: interpolate(frame, [0.1 * fps, 0.35 * fps], [1.15, 1], {
                easing: Easing.bezier(0.16, 1, 0.3, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />

          <Interactive.Path
            name="S"
            d="M890.847 140.577C838.55 151.215 792.114 160.995 787.709 162.451C760.833 170.999 734.181 193.284 726.678 213.292C721.452 227.253 721.265 232.89 725.222 242.67C731.269 256.854 739.593 259.542 804.395 267.679C827.091 270.591 848.144 274.137 851.279 275.593C857.326 278.505 859.193 284.962 855.647 291.644C850.645 300.827 834.407 305.381 761.878 317.699C681.137 332.033 692.746 329.98 678.114 332.892C677.33 333.041 676.695 333.564 676.359 334.273C673.074 341.44 664.078 358.872 661.316 366.413C660.681 368.13 662.1 369.884 663.929 369.66C672.365 368.578 694.127 365.032 719.399 360.627C751.277 354.804 799.206 346.479 825.448 341.888C884.389 331.473 903.166 325.837 922.315 312.287C963.563 283.133 971.887 241.438 938.777 228.335C931.684 225.424 896.297 220.198 838.588 213.554C831.719 212.732 824.664 210.605 821.902 208.328C817.348 204.557 817.385 204.221 820.222 198.734C821.939 195.412 826.456 191.231 830.002 188.954C833.959 186.677 862.105 179.995 898.761 172.716C932.73 166.035 960.838 160.435 961.248 160.435C963.749 160.435 974.164 144.235 978.009 138.524C984.205 128.93 989.58 120.868 987.49 121.091C986.669 121.091 943.107 130.05 890.81 140.689L890.847 140.577Z"
            fill="#FFFFFF"
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              opacity: interpolate(frame, [0.2 * fps, 0.2 * fps + 1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              scale: interpolate(frame, [0.2 * fps, 0.45 * fps], [1.15, 1], {
                easing: Easing.bezier(0.16, 1, 0.3, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />

          <Interactive.Path
            name="E"
            d="M1216.79 73.7229C1053.26 111.238 1064.35 105.377 1050.83 119.338C1039.6 130.798 1042.66 133.709 1011.38 213.928C993.684 258.498 979.275 296.237 979.275 297.468C979.275 299.148 981.552 299.335 987.189 298.103C999.881 295.378 1159.91 265.179 1201.15 257.9C1234.9 251.853 1243.67 246.217 1255.54 223.111C1260.13 213.741 1260.32 212.696 1257 213.741C1254.91 214.376 1240.54 217.063 1225.12 219.975C1209.7 222.887 1182.01 228.112 1163.68 231.435C1101.6 243.118 1080.96 246.441 1080.14 245.619C1078.87 244.388 1093.05 206.649 1095.33 204.596C1096.15 203.774 1128.44 197.093 1166.78 190C1238.45 176.674 1245.95 174.808 1253.45 167.491C1258.23 162.9 1272 140.204 1270.73 138.935C1270.1 138.525 1231.35 145.617 1120.53 166.633C1115.11 167.678 1110.11 168.089 1109.7 167.678C1108.66 166.446 1118.02 142.668 1121.98 136.434C1126.76 129.342 1136.76 123.743 1150.09 121.018C1203.62 110.379 1269.84 96.5304 1274.84 94.0294C1282.12 90.2966 1300 58.7169 1300 56.0293"
            fill="#FFFFFF"
            style={{
              transformBox: "fill-box",
              transformOrigin: "center",
              opacity: interpolate(frame, [0.3 * fps, 0.3 * fps + 1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              scale: interpolate(frame, [0.3 * fps, 0.55 * fps], [1.15, 1], {
                easing: Easing.bezier(0.16, 1, 0.3, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />

          <Interactive.Path
            name="Note flag"
            d="M667.286 128.036L727.347 4.66603C727.609 4.10611 730.259 2.27702 730.782 1.94107L733.88 0L733.282 4.85267C732.835 8.51084 733.357 12.281 734.888 15.6032C739.031 24.4873 747.206 38.0375 765.646 54.3872C765.646 54.3872 826.752 97.1654 776.807 127.588C782.63 123.594 799.615 108.439 765.31 84.6231C761.988 82.3088 758.442 80.2557 754.784 78.4266C747.84 74.9551 728.616 60.1358 720.068 47.3695L684.084 146.177M779.233 112.207C778.674 112.58 778.151 112.954 777.554 113.327C777.554 113.327 778.226 112.954 779.233 112.207Z"
            fill="#FFFFFF"
            style={{
              transformBox: "fill-box",
              transformOrigin: "0% 100%",
              scale: interpolate(frame, [0.95 * fps, 1.3 * fps], [0, 1], {
                easing: Easing.spring({ damping: 12 }),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                output: "perceptual-scale",
              }),
            }}
          />

          <Interactive.Circle
            name="Note head"
            cx={645.067}
            cy={151.406}
            r={39.8}
            fill="#FFFFFF"
            style={{
              opacity: interpolate(frame, [0.6 * fps, 0.7 * fps], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(
                frame,
                [0.6 * fps, 1.15 * fps],
                ["0px -240px", "0px 0px"],
                {
                  easing: Easing.spring({ damping: 11 }),
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                },
              ),
            }}
          />
        </Interactive.Svg>

        <Interactive.Div
          name="Tagline"
          style={{
            marginTop: 64,
            fontFamily: "Montserrat",
            fontWeight: 500,
            fontSize: 34,
            color: "#8A8A8A",
            textTransform: "uppercase",
            opacity: interpolate(frame, [1.3 * fps, 1.8 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            letterSpacing: interpolate(
              frame,
              [1.3 * fps, 2.2 * fps],
              ["0.6em", "0.32em"],
              {
                easing: Easing.bezier(0.16, 1, 0.3, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              },
            ),
          }}
        >
          Run In Sound Energy
        </Interactive.Div>
      </Interactive.Div>

      <Interactive.Div
        name="Landing flash"
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "#FFFFFF",
          opacity: interpolate(frame, [0, 0.2 * fps], [0.9, 0], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
    </>
  );
};

const LogoReveal = Interactive.create({
  Component: LogoRevealInner,
  layout: "absolute-fill",
  schema: {},
});

export const RiseIntroStars: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#050507",
        backgroundImage:
          "radial-gradient(ellipse 70% 45% at 50% 0%, #1E1E26 0%, #050507 70%)",
      }}
    >
      <Sequence name="Starfield" layout="absolute-fill">
        <Starfield />
      </Sequence>

      <Track name="Beats">
        <WordLine
          name="Every run has a song"
          from={0}
          durationInFrames={48}
          text="Every run has a song."
          style={{ justifyContent: "center", alignItems: "center" }}
        />
        <Flash
          name="Flash Run"
          from={48}
          durationInFrames={12}
          word="Run"
          style={{
            backgroundColor: "#FFFFFF",
            justifyContent: "center",
            alignItems: "center",
          }}
        />
        <Focus
          name="Focus In"
          from={60}
          durationInFrames={12}
          prev="Run"
          word="In"
          style={{ justifyContent: "center", alignItems: "center" }}
        />
        <Flash
          name="Flash Sound"
          from={72}
          durationInFrames={12}
          word="Sound"
          style={{
            backgroundColor: "#FFFFFF",
            justifyContent: "center",
            alignItems: "center",
          }}
        />
        <Focus
          name="Focus Energy"
          from={84}
          durationInFrames={18}
          prev="Sound"
          word="Energy."
          style={{ justifyContent: "center", alignItems: "center" }}
        />
        <LogoReveal
          name="Logo reveal"
          from={102}
          durationInFrames={138}
          style={{ justifyContent: "center", alignItems: "center" }}
        />
      </Track>
    </AbsoluteFill>
  );
};

import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadNoto } from "@remotion/google-fonts/NotoSansKR";

export const inter = loadInter("normal", { weights: ["700", "800"] }).fontFamily;
export const noto = loadNoto("normal", { weights: ["500", "700", "900"] }).fontFamily;

export const C = {
  navy: "#0B192C",
  card: "#13233A",
  line: "#22334C",
  white: "#FFFFFF",
  muted: "#9EADC2",
  blue: "#1B64DA",
  blueL: "#66A1FF",
  sky: "#DDEBFF",
  red: "#ED5C54",
};

import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// Reading face for the whole frame: Chakra Petch, squared like arcade lettering, with Thai and Latin glyphs.
export const arcadeSans = {
  variable: "ff-arcade",
  preload: [
    "/fonts/chakra-petch-600-thai.0c876eaa.woff2",
    "/fonts/chakra-petch-600-latin.4d6d5f0b.woff2",
    "/fonts/chakra-petch-700-latin.3c2433eb.woff2",
    "/fonts/chakra-petch-400-thai.f14313e6.woff2",
    "/fonts/chakra-petch-700-thai.af0a3801.woff2",
    "/fonts/chakra-petch-400-latin.e5928180.woff2",
  ],
};

export const geistMono = {
  variable: "ff-geist-mono",
  preload: ["/fonts/geist-mono-latin.5f3d6ad6.woff2"],
};

// Pixel face: headings and the brand (app/arcade.css), and inside the game panels (scores, labels).
// Never for paragraph text; an 8-bit face is illegible at body size.
export const pressStart = {
  variable: "ff-press-start",
  preload: ["/fonts/press-start-2p-latin.42144b97.woff2"],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}

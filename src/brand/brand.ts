import { oklch } from '@reactive/silk-core/color';

/**
 * The brand: name, words, colors and fonts. The theme, the screens, the icon
 * script and the app config all read it from here. The colors and fonts are the
 * approved look (docs/plans/first-version.md); the monogram is a placeholder
 * until an app icon is chosen.
 */
export const brand = {
  name: 'My Lookbook',
  purpose: 'Picks outfits from the clothes you own and shows you wearing them.',
  monogram: 'ML',
} as const;

export type Scheme = 'light' | 'dark';

/** One color in OKLCH: lightness 0–1, chroma, hue in degrees, and opacity 0–1 when it isn't solid. */
type Lch = readonly [l: number, c: number, h: number, alpha?: number];

/** Colors that several roles share. */
const swatch = {
  ink: [0.207, 0.018, 37],
  cream: [0.988, 0.006, 43],
  white: [1, 0, 0],
  rose: [0.571, 0.157, 14.4],
  blush: [0.951, 0.024, 27],
  pink: [0.798, 0.092, 13],
} as const satisfies Record<string, Lch>;

/** Photo prints and clothing tags: the same paper, and the same ink on it, in both schemes. */
const paper = {
  print: swatch.white,
  whiteTag: swatch.cream,
  /** A photo that didn't come out. */
  blankPhoto: [0.908, 0.013, 41],
  onPaper: swatch.ink,
} as const satisfies Record<string, Lch>;

const colors = {
  light: {
    ground: swatch.cream,
    text: swatch.ink,
    headline: [0.205, 0.053, 17],
    /** Over the page, behind a dialog. */
    veil: [0.205, 0.053, 17, 0.62],
    textSecondary: [0.482, 0.023, 38],
    surface: swatch.white,
    brush: swatch.ink,
    onBrush: swatch.cream,
    tag: [0.898, 0.042, 18],
    tagStitch: swatch.rose,
    cardStitch: [0.765, 0.093, 12],
    accent: [0.443, 0.134, 13.5],
    selected: swatch.rose,
    danger: [0.56, 0.13, 25],
    success: [0.5, 0.1, 150],
    ...paper,
  },
  dark: {
    ground: [0.181, 0.013, 37],
    text: swatch.blush,
    headline: swatch.blush,
    veil: [0.124, 0.011, 19, 0.76],
    textSecondary: [0.803, 0.023, 35],
    surface: [0.249, 0.02, 34],
    brush: swatch.pink,
    onBrush: swatch.ink,
    tag: swatch.pink,
    tagStitch: [0.429, 0.102, 11],
    cardStitch: [0.554, 0.109, 11],
    accent: swatch.pink,
    selected: swatch.pink,
    danger: [0.73, 0.13, 25],
    success: [0.77, 0.1, 150],
    ...paper,
  },
} as const satisfies Record<Scheme, Record<string, Lch>>;

export type BrandColor = keyof (typeof colors)['light'];

/** A brand color as the sRGB string React Native draws. */
export function brandColor(scheme: Scheme, name: BrandColor): string {
  const [l, c, h, alpha]: Lch = colors[scheme][name];
  return oklch(l, c, h, alpha);
}

/**
 * The fonts, each with the faces the app draws with, keyed by CSS weight and
 * named as the font package names them. iOS links them into the app
 * (app.config.ts) and the web loads them at runtime (src/theme/webFonts.ts); a
 * weight missing here draws as a neighbouring face.
 */
export const brandFonts = {
  /** Handwriting: headings, buttons, tags and labels on prints. */
  script: {
    family: 'Vujahday Script',
    package: '@expo-google-fonts/vujahday-script',
    faces: { 400: '400Regular' },
  },
  /** Typed text and explanations. */
  text: {
    family: 'Figtree',
    package: '@expo-google-fonts/figtree',
    faces: {
      400: '400Regular',
      500: '500Medium',
      600: '600SemiBold',
      700: '700Bold',
    },
  },
} as const;

type BrandFont = (typeof brandFonts)[keyof typeof brandFonts];

/** The file of each of a font's faces, by weight, as a path under `node_modules`. */
export function brandFontFiles<Font extends BrandFont>(font: Font) {
  const name = font.family.replaceAll(' ', '');
  return Object.fromEntries(
    Object.entries(font.faces).map(([weight, face]) => [
      weight,
      `${font.package}/${face}/${name}_${face}.ttf`,
    ]),
  ) as Record<keyof Font['faces'], string>;
}

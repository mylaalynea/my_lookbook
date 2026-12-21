import { oklch } from '@reactive/silk-core/color';

/**
 * The brand: name, words, colors and fonts. The theme, the screens, the icon
 * script and the app config all read it from here. Colors and logo are
 * placeholders until a look is chosen.
 */
export const brand = {
  name: 'My Lookbook',
  purpose:
    'Choose how to style yourself. Super quick and easy for each day, with the possibility of maximal creative expression.',
  monogram: 'ML',
} as const;

export type Scheme = 'light' | 'dark';

/** One color in OKLCH: lightness 0–1, chroma, hue in degrees. */
type Lch = readonly [l: number, c: number, h: number];

const colors = {
  light: {
    ground: [0.97, 0, 0],
    surface: [1, 0, 0],
    text: [0.22, 0, 0],
    textSecondary: [0.45, 0, 0],
    accent: [0.5, 0, 0],
    danger: [0.56, 0.13, 25],
    success: [0.5, 0.1, 150],
  },
  dark: {
    ground: [0.18, 0, 0],
    surface: [0.25, 0, 0],
    text: [0.95, 0, 0],
    textSecondary: [0.75, 0, 0],
    accent: [0.75, 0, 0],
    danger: [0.73, 0.13, 25],
    success: [0.77, 0.1, 150],
  },
} as const satisfies Record<Scheme, Record<string, Lch>>;

export type BrandColor = keyof (typeof colors)['light'];

/** A brand color as the sRGB string React Native draws. */
export function brandColor(scheme: Scheme, name: BrandColor): string {
  const [l, c, h] = colors[scheme][name];
  return oklch(l, c, h);
}

/**
 * The faces the app draws with, keyed by CSS weight, named as the font package
 * names them. iOS links them into the app (app.config.ts) and the web loads
 * them at runtime (src/theme/webFonts.ts); a weight missing here draws as a
 * neighbouring face.
 */
export const brandFont = {
  family: 'Inter',
  package: '@expo-google-fonts/inter',
  faces: {
    400: '400Regular',
    500: '500Medium',
    600: '600SemiBold',
    700: '700Bold',
  },
} as const;

/** A face's file, relative to the font package. */
export function brandFontFile(face: BrandFace): string {
  return `${face}/${brandFont.family}_${face}.ttf`;
}

export type BrandFace = (typeof brandFont.faces)[keyof typeof brandFont.faces];

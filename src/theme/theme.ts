import type { Theme } from '@reactive/silk-core';
import { createTheme, generateScale } from '@reactive/silk-core/theme';

import { type BrandColor, brandColor, brandFonts, type Scheme } from '../brand/brand';

// Handwriting is much smaller than its font size, so headings are set larger
// than Silk's, and it reaches far above and below the line, which iOS can cut
// off when lines are set tight.
const handwritten = { family: 'serif', weight: 400, lineHeight: 1.15 } as const;

function brandTheme(scheme: Scheme): Theme {
  const c = (name: BrandColor) => brandColor(scheme, name);
  return createTheme({
    colorScheme: scheme,
    palette: {
      gray: generateScale(c('textSecondary'), scheme),
      // Silk's accent scale.
      blue: generateScale(c('accent'), scheme),
      red: generateScale(c('danger'), scheme),
      green: generateScale(c('success'), scheme),
    },
    semantic: {
      color: {
        surface: c('ground'),
        surfaceRaised: c('surface'),
        textPrimary: c('text'),
        textSecondary: c('textSecondary'),
        overlay: c('veil'),
      },
      fontFamily: {
        sans: `${brandFonts.text.family}, system-ui, sans-serif`,
        serif: `${brandFonts.script.family}, cursive`,
      },
      typography: {
        headingSm: { ...handwritten, size: 26 },
        heading: { ...handwritten, size: 29 },
        headingLg: { ...handwritten, size: 32 },
        headingXl: { ...handwritten, size: 45 },
      },
    },
  });
}

/** The brand as Silk themes. */
export const themes: Readonly<Record<Scheme, Theme>> = {
  light: brandTheme('light'),
  dark: brandTheme('dark'),
};

import type { Theme } from '@reactive/silk-core';
import { createTheme, generateScale } from '@reactive/silk-core/theme';

import { type BrandColor, brandColor, brandFont, type Scheme } from '../brand/brand';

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
      },
      fontFamily: { sans: `${brandFont.family}, system-ui, sans-serif` },
      // The app's name: the brand font, never Silk's serif.
      typography: { headingXl: { family: 'sans', size: 36, lineHeight: 1.15, weight: 700 } },
    },
  });
}

/** The brand as Silk themes. */
export const themes: Readonly<Record<Scheme, Theme>> = {
  light: brandTheme('light'),
  dark: brandTheme('dark'),
};

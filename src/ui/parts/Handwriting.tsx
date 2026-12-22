import type { ReactNode } from 'react';
import { type StyleProp, Text, type TextStyle } from 'react-native';

import { brandFonts } from '../../brand/brand';

/** Handwriting starts large; past this, one word no longer fits its shape or the screen. */
export const MAX_SCRIPT_SCALE = 1.3;

/** Words on a button, tag or print, in the brand's handwriting. */
export function Handwriting({
  size,
  color,
  lines,
  style,
  children,
}: {
  readonly size: number;
  readonly color: string;
  /** The most lines it may take, cut off after them. On one line it shrinks first, on iOS. */
  readonly lines?: number;
  readonly style?: StyleProp<TextStyle>;
  readonly children: ReactNode;
}) {
  return (
    <Text
      maxFontSizeMultiplier={lines === 1 ? 1.2 : MAX_SCRIPT_SCALE}
      numberOfLines={lines}
      adjustsFontSizeToFit={lines === 1}
      style={[
        {
          color,
          fontFamily: brandFonts.script.family,
          fontSize: size,
          lineHeight: size * 1.15,
          textAlign: 'center',
        },
        // Slanted letters reach past their line, where a cut-off text is clipped.
        lines !== undefined && { paddingHorizontal: 4 },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

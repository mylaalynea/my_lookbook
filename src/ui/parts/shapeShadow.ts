import { Platform, type ViewStyle } from 'react-native';

import { brandColor } from '../../brand/brand';

/** The dark wine of shadows, all but the print's in the dark, at an opacity from 0 to 1. */
export function shadowColor(opacity: number): string {
  const alpha = Math.round(opacity * 255);
  return brandColor('light', 'headline') + alpha.toString(16).padStart(2, '0');
}

export interface ShapeShadow {
  /** How far down it falls. */
  readonly y: number;
  readonly blur: number;
  readonly opacity: number;
}

/**
 * A shadow that follows the torn or pointed shape of the picture inside, where `boxShadow` would
 * draw a rectangle. iOS does that for `shadow*` on a view with no background; the web needs a filter.
 */
export function shapeShadow({ y, blur, opacity }: ShapeShadow): ViewStyle {
  const color = shadowColor(opacity);
  if (Platform.OS === 'web') return { filter: `drop-shadow(0 ${y}px ${blur}px ${color})` };
  return {
    shadowColor: color,
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: y },
    // CSS blurs by half of the length it is given; iOS by all of it.
    shadowRadius: blur / 2,
  };
}

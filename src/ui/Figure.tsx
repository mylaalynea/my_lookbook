import { useId } from 'react';
import Svg, { Defs, Image, LinearGradient, Mask, Rect, Stop } from 'react-native-svg';

import { sketch } from '../../assets/ui';

/** Where the fade starts and ends, as shares of the picture's height. */
const FADES_FROM = 0.67;
const FADED_AT = 0.78;

/** Its height over its width. Nothing shows below the fade, so the drawing ends there too. */
export const FIGURE_SHAPE = (sketch.height * FADED_AT) / sketch.width;

/** The sketch of the woman, fading out toward the bottom. Decoration: screen readers skip it. */
export function Figure({
  width = 340,
}: {
  /** The lookbook's is 176. */
  readonly width?: number;
}) {
  const id = useId();
  const height = sketch.width * FIGURE_SHAPE;
  const box = { x: 0, y: 0, width: sketch.width, height };
  return (
    <Svg
      width={width}
      height={width * FIGURE_SHAPE}
      viewBox={`0 0 ${sketch.width} ${height}`}
      pointerEvents="none"
      aria-hidden
    >
      <Defs>
        {/* Its stops are shares of the shortened drawing, not of the whole picture. */}
        <LinearGradient id={`${id}fade`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset={FADES_FROM / FADED_AT} stopColor="white" stopOpacity="1" />
          <Stop offset="1" stopColor="white" stopOpacity="0" />
        </LinearGradient>
        <Mask id={`${id}mask`} {...box} maskUnits="userSpaceOnUse">
          <Rect {...box} fill={`url(#${id}fade)`} />
        </Mask>
      </Defs>
      <Image
        width={sketch.width}
        height={sketch.height}
        href={sketch.source}
        mask={`url(#${id}mask)`}
      />
    </Svg>
  );
}

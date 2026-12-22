import Svg, { Path } from 'react-native-svg';

import type { BrandColor } from '../brand/brand';
import { useBrandColor } from './parts/useBrandColor';

interface Drawing {
  readonly paths: readonly string[];
  /** Line width, in the units of `box`. */
  readonly line: number;
  /** The SVG view box, when it isn't 24 by 24. */
  readonly box?: string;
}

const drawings = {
  camera: {
    paths: [
      'M4 8H7.5L9 5.5H15L16.5 8H20V19H4Z',
      'M8.5 13A3.5 3.5 0 1 0 15.5 13A3.5 3.5 0 1 0 8.5 13Z',
    ],
    line: 1.8,
  },
  photos: {
    paths: [
      'M4 5H20V19H4Z',
      'M4 16L9 11L13 15L16 12.5L20 16',
      'M14.5 8.7A1 1 0 1 0 16.5 8.7A1 1 0 1 0 14.5 8.7Z',
    ],
    line: 1.8,
  },
  remove: { paths: ['M4 4L14 14M14 4L4 14'], line: 2, box: '0 0 18 18' },
  back: {
    paths: ['M34 23C28 25 22 24 16 24M23 16C20 19 18 22 15 24C18 26 21 29 24 32'],
    line: 2.4,
    box: '12.5 12 24 24',
  },
  closet: {
    paths: ['M9.5 6.5A2.5 2.5 0 1 1 12 9V11L21 17.5V19H3V17.5L12 11'],
    line: 1.8,
  },
  lookbook: {
    paths: [
      'M5 4H19V20H5ZM8.5 4V20',
      'M13.8 14.5C11.5 12.7 11 11.7 11.3 10.7C11.7 9.5 13.3 9.5 13.8 10.9C14.3 9.5 15.9 9.5 16.3 10.7C16.6 11.7 16.1 12.7 13.8 14.5Z',
    ],
    line: 1.8,
  },
  heart: {
    paths: ['M20 35C10 25 4 19 7 11C10 4 18 6 20 14C23 5 32 5 34 12C36 20 28 26 19 36'],
    line: 3,
    box: '0 0 40 40',
  },
  warning: { paths: ['M12 4.5L21 19.5H3Z', 'M12 10V14.2', 'M12 16.9V17'], line: 1.8 },
} satisfies Record<string, Drawing>;

export type IconName = keyof typeof drawings;

/** A line icon, hidden from screen readers: label the control it is in. */
export function Icon({
  name,
  size = 24,
  color = 'text',
}: {
  readonly name: IconName;
  readonly size?: number;
  readonly color?: BrandColor;
}) {
  return <IconDrawing name={name} size={size} color={useBrandColor()(color)} />;
}

/** `Icon` in any color, for this folder: white paper keeps its light colors in the dark. */
export function IconDrawing({
  name,
  size,
  color,
}: {
  readonly name: IconName;
  readonly size: number;
  readonly color: string;
}) {
  const { paths, line, box = '0 0 24 24' }: Drawing = drawings[name];
  return (
    <Svg width={size} height={size} viewBox={box} fill="none" style={{ flexShrink: 0 }} aria-hidden>
      {paths.map((path) => (
        <Path
          key={path}
          d={path}
          stroke={color}
          strokeWidth={line}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

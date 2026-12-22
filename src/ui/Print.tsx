import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { brandColor } from '../brand/brand';
import { IconDrawing, type IconName } from './Icon';
import { Handwriting } from './parts/Handwriting';
import { PrintFrame } from './parts/PrintFrame';
import { clamp } from './screenRoom';

/** Each size's frame, picture shape and tape, in the approved drawings' proportions. */
const shapes = {
  large: {
    border: 11,
    aspectRatio: 227 / 388,
    tape: { length: 92, above: 14 },
    caption: { fontSize: 29, height: 46, drop: 5 },
  },
  medium: {
    border: 7,
    aspectRatio: 140 / 238,
    tape: { length: 60, above: 18 },
    caption: { fontSize: 23, height: 35, drop: 5 },
  },
  small: { border: 6, aspectRatio: 95 / 126, foot: 18, tape: { length: 44, above: 17 } },
  opened: { border: 7, aspectRatio: 267 / 376, foot: 9, tape: { length: 92, above: 13 } },
  piece: { border: 7, aspectRatio: 42 / 60, foot: 9 },
  fanned: { border: 4, aspectRatio: 50 / 74, foot: 12 },
} as const;

/** Where a small print's picture ends, for what is laid over its corner. */
export const smallPictureCorner = { right: shapes.small.border, bottom: shapes.small.foot };

/** Below this a large print's label is written as small as a medium one's: "Adventurous" is one word. */
const NARROW = 160;

/** Any narrower, even that no longer fits. */
const LEAST_WIDTH = 130;

/**
 * How wide to draw a print: as in the drawings, or narrower where it would be taller than `maxHeight`.
 * A label the person wrote may take a second line on a narrower one: `longLabel` leaves room for it.
 */
export function printWidth(
  size: 'large' | 'opened',
  {
    drawn,
    maxHeight,
    longLabel = false,
  }: { readonly drawn: number; readonly maxHeight: number; readonly longLabel?: boolean },
): number {
  const shape = shapes[size];
  const foot = 'caption' in shape ? shape.caption.height : shape.foot;
  const widthAt = (height: number) =>
    (height - shape.border - foot) * shape.aspectRatio + 2 * shape.border;
  if (widthAt(maxHeight) >= drawn) return drawn;
  const secondLine = longLabel && 'caption' in shape ? shape.caption.fontSize * 1.15 : 0;
  return clamp(widthAt(maxHeight - secondLine), LEAST_WIDTH, drawn);
}

type PrintProps = {
  /** From `printWidth`. Otherwise it is as wide as its parent. */
  readonly width?: number;
  /** Degrees, clockwise: 1 to 4 either way. */
  readonly tilt?: number;
  /** The picture. It fills its frame when styled `flex: 1`; with none, the frame is empty. */
  readonly children?: ReactNode;
} & (
  | {
      /** `large` is one look on its own, `medium` one of a page of looks. */
      readonly size: 'large' | 'medium';
      readonly label?: string;
      /** Drawn after the label. */
      readonly labelIcon?: IconName;
      /** Leopard tape at the top, for a few prints and never all. */
      readonly tape?: boolean;
    }
  | {
      /** `small` is one piece of clothing in a grid, or the person; `opened` that piece up close. */
      readonly size: 'small' | 'opened';
      readonly tape?: boolean;
    }
  | {
      /** `piece` is one of the clothes in a look, `fanned` a look among others that overlap it. */
      readonly size: 'piece' | 'fanned';
      readonly tape?: undefined;
    }
);

/**
 * A photo print in its white frame, as wide as its parent. White in the dark too. A `large` one
 * stops at 273 wide, in the middle.
 */
export function Print(props: PrintProps) {
  const { size, width = '100%', tilt, children } = props;
  const { border, aspectRatio } = shapes[size];
  return (
    <View style={[{ width }, size === 'large' && styles.large]}>
      <PrintFrame
        border={border}
        aspectRatio={aspectRatio}
        tilt={tilt}
        picture={children}
        foot={
          props.size === 'large' || props.size === 'medium' ? (
            <Caption
              size={props.size}
              narrow={props.width !== undefined && props.width < NARROW}
              label={props.label}
              labelIcon={props.labelIcon}
            />
          ) : (
            <View style={{ height: shapes[props.size].foot }} />
          )
        }
        tape={props.tape ? shapes[props.size].tape : undefined}
      />
    </View>
  );
}

/** The frame's wider foot, with the label written on it. */
function Caption({
  size,
  narrow,
  label,
  labelIcon,
}: {
  readonly size: 'large' | 'medium';
  readonly narrow: boolean;
  readonly label?: string;
  readonly labelIcon?: IconName;
}) {
  const { border, caption } = shapes[size];
  const { height, drop, fontSize } = caption;
  return (
    <View
      style={[
        styles.caption,
        { minHeight: height, paddingTop: drop, paddingBottom: 3 },
        // The label may be as wide as the paper, wider than the picture.
        { marginHorizontal: -border },
      ]}
    >
      {label && (
        <Handwriting
          size={narrow ? shapes.medium.caption.fontSize : fontSize}
          color={brandColor('light', 'onPaper')}
          lines={2}
          style={styles.label}
        >
          {label}
        </Handwriting>
      )}
      {labelIcon && (
        // The paper is white in the dark too, so the icon keeps its light color.
        <IconDrawing name={labelIcon} size={22} color={brandColor('light', 'selected')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  large: { maxWidth: 273, alignSelf: 'center' },
  caption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  // On the web a label is otherwise never narrower than its longest word, such as a pasted link.
  label: { flexShrink: 1, minWidth: 0 },
});

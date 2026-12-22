import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { brandColor } from '../brand/brand';
import { IconDrawing, type IconName } from './Icon';
import { Handwriting } from './parts/Handwriting';
import { PrintFrame } from './parts/PrintFrame';
import { Tape } from './parts/Tape';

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
  small: { border: 6, aspectRatio: 95 / 126, tape: { length: 44, above: 17 } },
} as const;

type PrintProps = {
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
      /** One piece of clothing in a grid, or the person. */
      readonly size: 'small';
      readonly tape?: boolean;
    }
);

/**
 * A photo print in its white frame, as wide as its parent. White in the dark too. A `large` one
 * stops at 273 wide, in the middle.
 */
export function Print(props: PrintProps) {
  const { size, tilt, tape, children } = props;
  const { border, aspectRatio, tape: tapeShape } = shapes[size];
  return (
    <View style={[styles.print, size === 'large' && styles.large]}>
      <PrintFrame border={border} aspectRatio={aspectRatio} tilt={tilt} picture={children}>
        {props.size === 'small' ? (
          <View style={styles.smallFoot} />
        ) : (
          <Caption size={props.size} label={props.label} labelIcon={props.labelIcon} />
        )}
        {tape && <Tape {...tapeShape} />}
      </PrintFrame>
    </View>
  );
}

/** The frame's wider foot, with the label written on it. */
function Caption({
  size,
  label,
  labelIcon,
}: {
  readonly size: 'large' | 'medium';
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
          size={fontSize}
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
  // A parent that centers its children would otherwise shrink it to nothing.
  print: { width: '100%' },
  large: { maxWidth: 273, alignSelf: 'center' },
  caption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  // On the web a label is otherwise never narrower than its longest word, such as a pasted link.
  label: { flexShrink: 1, minWidth: 0 },
  smallFoot: { height: 18 },
});

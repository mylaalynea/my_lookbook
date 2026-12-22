import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Handwriting } from './parts/Handwriting';
import { PrintFrame } from './parts/PrintFrame';
import { useBrandColor } from './parts/useBrandColor';
import { Springy } from './Springy';

/**
 * A small print to pick, one of a few side by side, its label under it. As wide as its parent; the
 * view around them all needs `role="radiogroup"`.
 */
export function PrintChoice({
  label,
  selected,
  onPress,
  disabled,
  tilt,
  accessibilityLabel = label,
  children,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  /** Not drawn faint: its picture shows why it can't be chosen. */
  readonly disabled?: boolean;
  /** Degrees, clockwise: 1 to 4 either way. */
  readonly tilt?: number;
  /** When the picture says more than the label, such as "Bolder, failed". */
  readonly accessibilityLabel?: string;
  /** The picture. It fills its frame when styled `flex: 1`; with none, the frame is empty. */
  readonly children?: ReactNode;
}) {
  const color = useBrandColor();
  return (
    <Springy
      accessibilityLabel={accessibilityLabel}
      checked={selected}
      onPress={onPress}
      disabled={disabled}
      faint={false}
    >
      <View style={styles.choice}>
        <View style={styles.frame}>
          <PrintFrame
            border={5}
            aspectRatio={72 / 116}
            selected={selected}
            tilt={tilt}
            picture={children}
            tape={selected ? { length: 44, above: 13 } : undefined}
          />
        </View>
        <View style={styles.label}>
          <Handwriting size={25} color={color('text')} lines={1}>
            {label}
          </Handwriting>
        </View>
      </View>
    </Springy>
  );
}

const styles = StyleSheet.create({
  choice: { alignItems: 'center', gap: 4 },
  frame: { width: '80%' },
  // "Adventurous" is wider than its print.
  label: { alignSelf: 'stretch', marginHorizontal: -16 },
});

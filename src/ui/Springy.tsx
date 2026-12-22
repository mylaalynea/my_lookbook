import { Pressable, useMotion } from '@reactive/silk-native';
import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

export interface SpringyProps {
  /** What a screen reader says it is. */
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  /** As something disabled is drawn, unless it shows in another way that it is. */
  readonly faint?: boolean;
  /** Makes it one choice of several: chosen, or not. */
  readonly checked?: boolean;
  /** Degrees, clockwise. */
  readonly tilt?: number;
  /** Its place and size on the screen. */
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

/**
 * Makes what is in it one button, which gives under the thumb and springs back. Every button in
 * `src/ui` is one; use it for a print or paper to tap.
 */
export function Springy({
  accessibilityLabel,
  onPress,
  disabled = false,
  faint = disabled,
  checked,
  tilt = 0,
  style,
  children,
}: SpringyProps) {
  const spring = useMotion('snappy');
  return (
    <Pressable
      role={checked === undefined ? 'button' : 'radio'}
      aria-checked={checked}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      style={[styles.touchTarget, style]}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            faint && styles.faint,
            {
              transform: [{ rotate: `${tilt}deg` }, { scale: pressed ? 0.95 : 1 }],
              transitionProperty: 'transform',
              transitionDuration: spring.durationMs,
              transitionTimingFunction: spring.easing,
            },
          ]}
        >
          {children}
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touchTarget: { minWidth: 44, minHeight: 44 },
  faint: { opacity: 0.4 },
});

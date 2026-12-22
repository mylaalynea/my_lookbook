import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { backBrush } from '../../assets/ui';
import { Icon, type IconName } from './Icon';
import { Art } from './parts/Art';
import { useBrandColor } from './parts/useBrandColor';
import { Springy } from './Springy';

/** A small button for one icon on a dab of the brush, 50 by 48. */
export function BrushDab({
  icon,
  accessibilityLabel,
  onPress,
  disabled,
  style,
}: {
  readonly icon: IconName;
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  /** Its place on the screen. */
  readonly style?: StyleProp<ViewStyle>;
}) {
  const color = useBrandColor();
  return (
    <Springy
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      style={[styles.dab, style]}
    >
      <Art art={backBrush} tint={color('brush')} />
      <View style={styles.icon}>
        <Icon name={icon} color="onBrush" />
      </View>
    </Springy>
  );
}

const styles = StyleSheet.create({
  dab: { width: backBrush.width, height: backBrush.height },
  icon: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});

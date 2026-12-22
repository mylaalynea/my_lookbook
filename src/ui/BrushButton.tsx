import { StyleSheet, View } from 'react-native';

import { brush } from '../../assets/ui';
import { Art } from './parts/Art';
import { Handwriting } from './parts/Handwriting';
import { useBrandColor } from './parts/useBrandColor';
import { Springy } from './Springy';

/** The one main button of a screen, a brush stroke as wide as its parent. It goes in `Screen`'s `footer`. */
export function BrushButton({
  label,
  onPress,
  disabled,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
}) {
  const color = useBrandColor();
  return (
    <Springy accessibilityLabel={label} onPress={onPress} disabled={disabled}>
      <View style={styles.stroke}>
        <Art art={brush} tint={color('brush')} style={StyleSheet.absoluteFill} />
        <Handwriting size={39} color={color('onBrush')}>
          {label}
        </Handwriting>
      </View>
    </Springy>
  );
}

const styles = StyleSheet.create({
  stroke: {
    minHeight: brush.height,
    justifyContent: 'center',
    // The handwriting sits high in its line.
    paddingTop: 13,
    paddingBottom: 10,
    paddingHorizontal: 32,
  },
});

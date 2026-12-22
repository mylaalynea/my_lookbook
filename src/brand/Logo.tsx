import { StyleSheet, Text, View } from 'react-native';

import { brand, brandColor, brandFonts, type Scheme } from './brand';
import { tile } from './tile';

/** The monogram tile, in the same proportions as the app icon (scripts/draw-icons.ts). */
export function Logo({ scheme, size }: { readonly scheme: Scheme; readonly size: number }) {
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size * tile.radius,
          backgroundColor: brandColor(scheme, 'text'),
        },
      ]}
      // The name beside it says the same thing.
      accessibilityElementsHidden
      aria-hidden
    >
      <Text
        allowFontScaling={false}
        style={{
          color: brandColor(scheme, 'ground'),
          fontFamily: brandFonts.text.family,
          fontWeight: tile.weight,
          fontSize: size * tile.letters,
        }}
      >
        {brand.monogram}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
});

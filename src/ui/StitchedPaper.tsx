import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { paper, paperSmall } from '../../assets/ui';
import { aroundShape, StitchedShape } from './parts/StitchedShape';
import { Tape } from './parts/Tape';
import { useBrandColor } from './parts/useBrandColor';

/** Torn, stitched paper: whatever would otherwise be a card. It is as tall as what is on it. */
export function StitchedPaper({
  size = 'card',
  tape = false,
  style,
  children,
}: {
  /** `tile` is for one place in a grid. */
  readonly size?: 'card' | 'tile';
  /** Leopard tape at the top. */
  readonly tape?: boolean;
  /** How what is on it is laid out, and its place on the screen. */
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}) {
  const color = useBrandColor();
  return (
    <View style={[aroundShape, styles[size], style]}>
      <StitchedShape
        art={size === 'card' ? paper : paperSmall}
        tint={color('surface')}
        shadow={{ y: 10, blur: 16, opacity: 0.26 }}
        stitches={{ path: stitches, color: color('cardStitch'), width: 1.3, dashes: [6, 4] }}
      />
      {tape && <Tape length={76} above={10} />}
      {children}
    </View>
  );
}

function stitches({ width, height }: { readonly width: number; readonly height: number }) {
  return `M10 10H${width - 10}V${height - 10}H10Z`;
}

const styles = StyleSheet.create({
  card: { paddingTop: 22, paddingBottom: 20, paddingHorizontal: 26 },
  tile: { paddingVertical: 16, paddingHorizontal: 12 },
});

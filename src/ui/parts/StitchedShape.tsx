import { StyleSheet, View } from 'react-native';

import type { StretchyArtwork } from '../../../assets/ui';
import { Art } from './Art';
import { type ShapeShadow, shapeShadow } from './shapeShadow';
import { type Stitches, Stitching } from './Stitching';

/** Fills its parent with a cut-out shape, its shadow and its stitches, under what is written on it. */
export function StitchedShape({
  art,
  tint,
  shadow,
  stitches,
}: {
  readonly art: StretchyArtwork;
  readonly tint: string;
  readonly shadow: ShapeShadow;
  readonly stitches: Stitches;
}) {
  return (
    <View style={styles.under} aria-hidden>
      {/* A shadow that follows a shape is slow to draw, so iOS keeps the finished picture. */}
      <View style={[StyleSheet.absoluteFill, shapeShadow(shadow)]} shouldRasterizeIOS>
        <Art art={art} tint={tint} style={StyleSheet.absoluteFill} />
      </View>
      <Stitching {...stitches} />
    </View>
  );
}

/** The parent of a `StitchedShape` needs this, so that the shape goes under that parent's content only. */
export const aroundShape = { zIndex: 0 } as const;

const styles = StyleSheet.create({
  // On the web a text box or an icon after the shape would otherwise be drawn beneath it.
  under: { ...StyleSheet.absoluteFill, zIndex: -1, pointerEvents: 'none' },
});

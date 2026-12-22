import { Image, type ImageStyle, type StyleProp, StyleSheet } from 'react-native';

import type { Artwork, StretchyArtwork } from '../../../assets/ui';

export interface ArtProps {
  readonly art: Artwork | StretchyArtwork;
  /** The color of a `tinted` picture. */
  readonly tint?: string;
  /** Its place and, for one that stretches, its size; any other is drawn at its own size. */
  readonly style?: StyleProp<ImageStyle>;
}

/** One picture from assets/ui, hidden from screen readers. `Art.web.tsx` is the web's. */
export function Art({ art, tint, style }: ArtProps) {
  const stretches = 'fixedEdges' in art;
  return (
    <Image
      source={art.source}
      style={[stretches ? styles.stretched : { width: art.width, height: art.height }, style]}
      resizeMode="stretch"
      capInsets={stretches ? art.fixedEdges : undefined}
      tintColor={art.tinted ? tint : undefined}
      accessible={false}
      accessibilityElementsHidden
    />
  );
}

const styles = StyleSheet.create({
  // iOS otherwise gives it its file's size, even where it is told to fill its parent.
  stretched: { width: '100%', height: '100%' },
});

import type { CSSProperties } from 'react';
import { Image, type ImageURISource, StyleSheet, View } from 'react-native';

import type { StretchyArtwork } from '../../../assets/ui';
import type { ArtProps } from './Art';

/** A tinted picture is a colored box seen through the picture, which also lets it stretch. */
export function Art({ art, tint, style }: ArtProps) {
  // On the web, a required picture is an object with its address.
  const { uri } = art.source as ImageURISource;
  const size = 'fixedEdges' in art ? null : { width: art.width, height: art.height };
  if (!art.tinted) {
    return <Image source={art.source} style={[size, style]} resizeMode="stretch" aria-hidden />;
  }
  const mask: CSSProperties =
    'fixedEdges' in art
      ? { WebkitMaskBoxImage: stretch(uri, art) }
      : { mask: `url("${uri}") 0 0 / 100% 100%` };
  // On its own layer, one that stretches has no seams when it is tilted.
  return (
    <View style={[size, style as object]} aria-hidden>
      <div style={{ ...fill, backgroundColor: tint, willChange: 'transform', ...mask }} />
    </View>
  );
}

const fill = StyleSheet.flatten(StyleSheet.absoluteFill) as CSSProperties;

/** `mask-border` under the name every browser knows: only what is between the edges stretches. */
function stretch(uri: string | undefined, { width, height, fixedEdges }: StretchyArtwork) {
  const { top, right, bottom, left } = fixedEdges;
  const share = (points: number, of: number) => `${(points / of) * 100}%`;
  const slice = [
    share(top, height),
    share(right, width),
    share(bottom, height),
    share(left, width),
  ];
  return `url("${uri}") ${slice.join(' ')} fill / ${top}px ${right}px ${bottom}px ${left}px stretch`;
}

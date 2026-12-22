import { StyleSheet } from 'react-native';

import { developing } from '../../assets/ui';
import { Art } from './parts/Art';

/** Where a small print's piece of the picture starts. Each leaves room for a print of 107 by 288. */
const parts = {
  left: { left: -10, top: -60 },
  right: { left: -120, top: -100 },
  top: { left: -70, top: 0 },
};
export type DevelopingPart = keyof typeof parts;

/** Fills a `Print` whose picture is still being made. */
export function DevelopingPhoto({
  part,
}: {
  /** For a small print, a piece of the picture at its own size. Otherwise all of it. */
  readonly part?: DevelopingPart;
}) {
  return <Art art={developing} style={part ? [styles.part, parts[part]] : styles.whole} />;
}

const styles = StyleSheet.create({
  whole: { width: '100%', height: '100%' },
  part: { position: 'absolute' },
});

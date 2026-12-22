import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { brandColor } from '../../brand/brand';
import { useScheme } from '../../theme/useScheme';
import { shadowColor } from './shapeShadow';
import { Tape, type TapeProps } from './Tape';

/** A tilted sheet of photo paper with a picture on it, as wide as its parent. */
export function PrintFrame({
  border,
  aspectRatio,
  selected = false,
  tilt = 0,
  picture,
  foot,
  tape,
}: {
  /** The paper left bare at the top and sides, and at the bottom when there is no foot. */
  readonly border: number;
  /** The picture's width over its height. */
  readonly aspectRatio: number;
  readonly selected?: boolean;
  readonly tilt?: number;
  readonly picture: ReactNode;
  /** Bare paper under the picture, wider than the border, with what is written on it. */
  readonly foot?: ReactNode;
  readonly tape?: TapeProps;
}) {
  const scheme = useScheme();
  return (
    <View
      style={{
        width: '100%',
        padding: border,
        paddingBottom: foot ? 0 : border,
        backgroundColor: brandColor(scheme, selected ? 'selected' : 'print'),
        boxShadow: shadows[scheme],
        transform: [{ rotate: `${tilt}deg` }],
      }}
    >
      <View style={[styles.picture, { aspectRatio }]}>{picture}</View>
      {foot}
      {tape && <Tape {...tape} />}
    </View>
  );
}

const shadows = {
  light: `0 10px 24px ${shadowColor(0.24)}`,
  dark: '0 12px 28px #00000099',
};

const styles = StyleSheet.create({
  // An empty one shows as unexposed film.
  picture: { width: '100%', overflow: 'hidden', backgroundColor: brandColor('light', 'tag') },
});

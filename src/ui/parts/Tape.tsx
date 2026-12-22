import { StyleSheet, View } from 'react-native';

import { tape } from '../../../assets/ui';
import { Art } from './Art';

/** Leopard tape across the middle of the top edge, `above` points of it past the edge. */
export function Tape({
  length,
  above,
}: {
  readonly length: keyof typeof tape;
  readonly above: number;
}) {
  return (
    <View style={[styles.edge, { top: -above }]}>
      <Art art={tape[length]} />
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'none' },
});

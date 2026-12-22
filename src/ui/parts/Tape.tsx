import { StyleSheet, View } from 'react-native';

import { tape } from '../../../assets/ui';
import { Art } from './Art';

export interface TapeProps {
  readonly length: keyof typeof tape;
  /** How many points of it are past the edge. */
  readonly above: number;
}

/** Leopard tape across the middle of the top edge. */
export function Tape({ length, above }: TapeProps) {
  return (
    <View style={[styles.edge, { top: -above }]}>
      <Art art={tape[length]} />
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, right: 0, alignItems: 'center', pointerEvents: 'none' },
});

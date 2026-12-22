import { Text } from '@reactive/silk-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Notice } from '../ui/Notice';
import { useBrandColor } from '../ui/parts/useBrandColor';
import { StitchedPaper } from '../ui/StitchedPaper';
import { useAdding, useForgetNotice } from './adding';

/** Before this, one or two photos are done, and a progress bar would only flash. */
const TAKES_A_WHILE_MS = 500;

/**
 * How far the photos being added are, and what went wrong with them. It goes over the main button,
 * to be seen wherever the closet is scrolled.
 */
export function AddingStatus() {
  const { total, left, notice } = useAdding();
  useForgetNotice();
  if (left > 0) return <Progress done={total - left} total={total} />;
  if (!notice) return null;
  return (
    <View style={styles.place}>
      <Notice>{notice}</Notice>
    </View>
  );
}

function Progress({ done, total }: { readonly done: number; readonly total: number }) {
  const color = useBrandColor();
  const [takesAWhile, setTakesAWhile] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTakesAWhile(true), TAKES_A_WHILE_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!takesAWhile) return null;
  return (
    <View
      style={styles.place}
      accessible
      role="progressbar"
      accessibilityLabel="Adding your clothes"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
    >
      <StitchedPaper style={styles.paper}>
        <Text>{`Adding your clothes: ${done} of ${total}`}</Text>
        <View style={[styles.track, { backgroundColor: color('cardStitch') }]}>
          <View
            style={[
              styles.done,
              { backgroundColor: color('accent'), width: `${(100 * done) / total}%` },
            ]}
          />
        </View>
      </StitchedPaper>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { marginBottom: 14 },
  paper: { gap: 10 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  done: { height: '100%', borderRadius: 4 },
});

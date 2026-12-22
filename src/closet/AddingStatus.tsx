import { Progress, Text } from '@reactive/silk-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Notice } from '../ui/Notice';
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
  if (left > 0) return <AddingProgress done={total - left} total={total} />;
  if (!notice) return null;
  return (
    <View style={styles.place}>
      <Notice>{notice}</Notice>
    </View>
  );
}

function AddingProgress({ done, total }: { readonly done: number; readonly total: number }) {
  const [takesAWhile, setTakesAWhile] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setTakesAWhile(true), TAKES_A_WHILE_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!takesAWhile) return null;
  return (
    <View style={styles.place}>
      <StitchedPaper style={styles.paper}>
        <Text>{`Adding your clothes: ${done} of ${total}`}</Text>
        <Progress value={done} max={total} label="Adding your clothes" />
      </StitchedPaper>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { marginBottom: 14 },
  paper: { gap: 10 },
});

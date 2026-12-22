import { Text } from '@reactive/silk-native';
import { useEffect } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

import { StitchedPaper } from './StitchedPaper';

/** A short message that says what to do, read out by a screen reader when it appears. */
export function Notice({ children }: { readonly children: string }) {
  useEffect(() => {
    // The web reads a new `alert` out by itself. Queued, because what brings a notice up (the
    // camera closing) also moves the reader, which would cut it off.
    if (Platform.OS !== 'web') {
      AccessibilityInfo.announceForAccessibilityWithOptions(children, { queue: true });
    }
  }, [children]);
  return (
    <View accessible role="alert">
      <StitchedPaper>
        <Text>{children}</Text>
      </StitchedPaper>
    </View>
  );
}

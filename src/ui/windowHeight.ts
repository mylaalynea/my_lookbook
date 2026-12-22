import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

import { DRAWN_HEIGHT } from './screenRoom';

function subscribe(onChange: () => void) {
  const subscription = Dimensions.addEventListener('change', onChange);
  return () => subscription.remove();
}

/** The height of the app's window. The keyboard doesn't change it. */
export function useWindowHeight(): number {
  return useSyncExternalStore(
    subscribe,
    () => Dimensions.get('window').height,
    () => DRAWN_HEIGHT,
  );
}

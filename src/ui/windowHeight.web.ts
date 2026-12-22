import { useSyncExternalStore } from 'react';

import { DRAWN_HEIGHT } from './screenRoom';

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

/**
 * The height the page is laid out in. React Native's `Dimensions` would give the part an iPhone's
 * browser leaves above its keyboard, and the screen would change size while typing.
 */
export function useWindowHeight(): number {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.clientHeight,
    () => DRAWN_HEIGHT,
  );
}

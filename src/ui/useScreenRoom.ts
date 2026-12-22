import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { screenRoom } from './screenRoom';
import { useWindowHeight } from './windowHeight';

/**
 * How a screen divides the window it is in now. A screen reads `content` to draw its largest picture
 * smaller in a short window, so that what is under the picture stays in view.
 */
export function useScreenRoom() {
  return screenRoom(useWindowHeight(), useSafeAreaInsets());
}

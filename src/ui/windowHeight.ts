import { useWindowDimensions } from 'react-native';

/** The height of the app's window. The keyboard doesn't change it. */
export function useWindowHeight(): number {
  return useWindowDimensions().height;
}

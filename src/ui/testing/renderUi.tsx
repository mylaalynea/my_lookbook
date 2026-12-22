import { SilkProvider } from '@reactive/silk-native';
import { render } from '@testing-library/react-native';
import type { PropsWithChildren, ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { themes } from '../../theme/theme';

const metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, right: 0, bottom: 34, left: 0 },
};

function Around({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <SilkProvider theme={themes.light}>{children}</SilkProvider>
    </SafeAreaProvider>
  );
}

/** For tests in this folder: what its components need around them, on an iPhone. */
export function renderUi(element: ReactElement) {
  return render(element, { wrapper: Around });
}

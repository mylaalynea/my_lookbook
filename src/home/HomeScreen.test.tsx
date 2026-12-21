import { describe, expect, it } from '@jest/globals';
import { SilkProvider } from '@reactive/silk-native';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { brand } from '../brand/brand';
import { themes } from '../theme/theme';
import { HomeScreen } from './HomeScreen';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

describe('HomeScreen', () => {
  it('shows the name and the purpose', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <SilkProvider theme={themes.light}>
          <HomeScreen />
        </SilkProvider>
      </SafeAreaProvider>,
    );
    expect(screen.getByRole('header', { name: brand.name })).toBeTruthy();
    expect(screen.getByText(brand.purpose)).toBeTruthy();
  });
});

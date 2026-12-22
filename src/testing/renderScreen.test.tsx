import { describe, expect, it } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { renderScreen } from './renderScreen';

function ShowsRequest() {
  return <Text>{useLocalSearchParams<{ request: string }>().request}</Text>;
}

describe('renderScreen', () => {
  it('draws the screen at its address, with its search params', async () => {
    const { getPathname } = await renderScreen(<ShowsRequest />, { url: '/looks?request=r' });
    expect(getPathname()).toBe('/looks');
    expect(screen.getByText('r')).toBeTruthy();
  });

  it('has an empty page at every other address', async () => {
    const { getPathname } = await renderScreen(<Text>here</Text>);
    await act(() => router.replace('/film'));
    expect(getPathname()).toBe('/film');
    expect(screen.queryByText('here')).toBeNull();
  });
});

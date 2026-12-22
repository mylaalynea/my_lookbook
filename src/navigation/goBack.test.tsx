import { describe, expect, it } from '@jest/globals';
import { act } from '@testing-library/react-native';
import { router } from 'expo-router';

import { renderScreen } from '../testing/renderScreen';
import { goBack } from './goBack';

describe('goBack', () => {
  it('goes back to the page before', async () => {
    const { getPathname } = await renderScreen(<></>, { url: '/closet' });
    await act(() => router.push('/film'));
    await act(goBack);
    expect(getPathname()).toBe('/closet');
  });

  it('goes to the ask screen when there is no page before', async () => {
    const { getPathname } = await renderScreen(<></>, { url: '/closet' });
    await act(goBack);
    expect(getPathname()).toBe('/');
  });
});

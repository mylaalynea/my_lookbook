import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import type { Mood } from '../ai/contract';
import { renderScreen } from '../testing/renderScreen';
import { lookRequestStore, type Look } from './lookRequest';
import { SavedScreen } from './SavedScreen';

jest.mock('../photos/photoStore', () => ({ locatePhoto: async (id: string) => `located ${id}` }));

const look = (photoId: string): Look => ({
  outfit: { garmentIds: ['dress'] },
  picture: { status: 'ready', photoId },
});

function putRequest(savedMood: Mood | null) {
  lookRequestStore.put({
    id: 'r',
    askedAt: 1,
    idea: { words: 'Rooftop dinner', photoId: null },
    outfits: {
      status: 'chosen',
      looks: { safe: look('1'), bolder: look('2'), adventurous: look('3') },
    },
    savedMood,
  });
}

const open = (url = '/saved?request=r') => renderScreen(<SavedScreen />, { url });

beforeEach(() => localStorage.clear());

describe('SavedScreen', () => {
  it('shows the saved look, named by its request', async () => {
    putRequest('bolder');
    await open();
    expect(screen.getByText('Rooftop dinner')).toBeTruthy();
    expect(screen.getByLabelText('The look you picked').props.source).toEqual([
      expect.objectContaining({ uri: 'located 2' }),
    ]);
  });

  it.each([
    ['Ask for another', '/'],
    ['See my lookbook', '/lookbook'],
  ])('%s leads to %s', async (name, path) => {
    putRequest('safe');
    const { getPathname } = await open();
    // Past the time in which a tap is taken for a stray one.
    jest.advanceTimersByTime(500);
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(getPathname()).toBe(path);
  });

  it('ignores a tap on "Ask for another" as it opens, the second of a double tap', async () => {
    putRequest('safe');
    const { getPathname } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Ask for another' }));
    expect(getPathname()).toBe('/saved');
  });

  it('leads to the ask screen when no look is saved', async () => {
    putRequest(null);
    const { getPathname } = await open();
    expect(getPathname()).toBe('/');
  });

  it('leads to the ask screen when there is no such request', async () => {
    const { getPathname } = await open('/saved?request=gone');
    expect(getPathname()).toBe('/');
  });
});

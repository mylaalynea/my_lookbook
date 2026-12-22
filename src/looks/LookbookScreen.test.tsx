import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { renderScreen } from '../testing/renderScreen';
import { LookbookScreen } from './LookbookScreen';
import { lookRequestStore } from './lookRequest';
import { chosenRequest } from './testing/chosenRequest';

const savedRequest = (id: string, askedAt: number, words: string) =>
  chosenRequest({
    id,
    askedAt,
    idea: { words, photoId: null },
    savedMood: 'bolder',
    pictures: { bolder: { status: 'ready', photoId: 'p' } },
  });

const open = () => renderScreen(<LookbookScreen />, { url: '/lookbook' });

beforeEach(() => localStorage.clear());

describe('LookbookScreen', () => {
  it('says so when nothing is saved, whatever else was asked for', async () => {
    lookRequestStore.put({ ...savedRequest('a', 1, 'Rooftop dinner'), savedMood: null });
    await open();
    expect(screen.getByText('Nothing saved yet')).toBeTruthy();
    expect(screen.queryByText('Rooftop dinner')).toBeNull();
  });

  it('shows saved looks, newest first, each with its request', async () => {
    lookRequestStore.put(savedRequest('a', 1, 'Rooftop dinner'));
    lookRequestStore.put(savedRequest('c', 3, 'Gallery night'));
    lookRequestStore.put(savedRequest('b', 2, ''));
    await open();
    const titles = screen
      .getAllByText(/^(Rooftop dinner|Gallery night|From a picture)$/)
      .map((title) => title.props.children);
    expect(titles).toEqual(['Gallery night', 'From a picture', 'Rooftop dinner']);
    expect(screen.getAllByLabelText('You in the bolder look')).toHaveLength(3);
    expect(screen.queryByText('Nothing saved yet')).toBeNull();
  });

  it('leads to the ask screen', async () => {
    const { getPathname } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Ask for a new look' }));
    expect(getPathname()).toBe('/');
  });
});

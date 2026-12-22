import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { garmentStore } from '../closet/garment';
import { personStore } from '../person/person';
import { renderScreen } from '../testing/renderScreen';
import { AskScreen } from './AskScreen';

const person = { id: 'me', stillIds: ['s1'], filmedAt: 1 } as const;
const garment = { id: 'a', photoId: 'p', addedAt: 1, reading: { status: 'waiting' } } as const;

beforeEach(() => localStorage.clear());

describe('AskScreen', () => {
  it('leads to filming when there is no person', async () => {
    garmentStore.put(garment);
    const { getPathname } = await renderScreen(<AskScreen />);
    expect(getPathname()).toBe('/film');
  });

  it('leads to adding clothes when there are none', async () => {
    personStore.put(person);
    const { getPathname } = await renderScreen(<AskScreen />);
    expect(getPathname()).toBe('/clothes');
  });

  it('stays when setup is done', async () => {
    personStore.put(person);
    garmentStore.put(garment);
    const { getPathname } = await renderScreen(<AskScreen />);
    expect(getPathname()).toBe('/');
    expect(screen.getByText('AskScreen: 1 garments')).toBeTruthy();
  });
});

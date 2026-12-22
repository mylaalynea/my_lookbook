import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Text } from 'react-native';

import { garmentStore, useCloset } from '../closet/garment';
import { resumeReading } from '../closet/readGarments';
import {
  lookRequestStore,
  requestTitle,
  useLookbook,
  useLookRequest,
  type Look,
  type LookRequest,
} from '../looks/lookRequest';
import { resumeLooks } from '../looks/looks';
import { personStore, usePerson } from '../person/person';
import type { RecordOf } from '../records/recordStore';
import { renderScreen } from '../testing/renderScreen';

// The records here have no photos, so the work left in them would fail.
jest.mock('../looks/looks', () => ({ resumeLooks: jest.fn() }));
jest.mock('../closet/readGarments', () => ({ resumeReading: jest.fn() }));

const garment = (id: string, addedAt: number) => ({
  id,
  photoId: `photo-${id}`,
  addedAt,
  reading: { status: 'waiting' } as const,
  removedAt: null,
});

const request = (id: string, askedAt: number): RecordOf<LookRequest> => ({
  id,
  askedAt,
  idea: { words: id, photoId: null },
  outfits: { status: 'choosing' },
  savedMood: null,
});

function Everything() {
  const closet = useCloset();
  const lookbook = useLookbook();
  const stills = usePerson()?.stillIds;
  return (
    <>
      <Text testID="person">{JSON.stringify(stills ?? null)}</Text>
      <Text testID="closet">{JSON.stringify(closet.map((item) => item.id))}</Text>
      <Text testID="lookbook">{JSON.stringify(lookbook.map(requestTitle))}</Text>
    </>
  );
}

function OneRequest() {
  return <Text testID="request">{JSON.stringify(useLookRequest('r') ?? null)}</Text>;
}

const shown = (testID: string): unknown =>
  JSON.parse(String(screen.getByTestId(testID).props.children));

beforeEach(() => localStorage.clear());

describe('records in a screen', () => {
  it('shows empty lists as [] and no person', async () => {
    await renderScreen(<Everything />);
    expect(shown('person')).toBeNull();
    expect(shown('closet')).toEqual([]);
    expect(shown('lookbook')).toEqual([]);
  });

  it('shows what was on the device: the closet oldest first, saved looks newest first', async () => {
    personStore.put({ id: 'me', stillIds: ['s1', 's2'], filmedAt: 1 });
    garmentStore.put(garment('new', 2));
    garmentStore.put(garment('old', 1));
    lookRequestStore.put({ ...request('first', 1), savedMood: 'safe' });
    lookRequestStore.put({ ...request('second', 2), savedMood: 'bolder' });
    lookRequestStore.put(request('unsaved', 3));
    await renderScreen(<Everything />);
    expect(shown('person')).toEqual(['s1', 's2']);
    expect(shown('closet')).toEqual(['old', 'new']);
    expect(shown('lookbook')).toEqual(['second', 'first']);
  });

  it('shows a record written outside React', async () => {
    await renderScreen(<Everything />);
    await act(() => {
      personStore.put({ id: 'me', stillIds: ['s1'], filmedAt: 1 });
      garmentStore.put(garment('a', 1));
      lookRequestStore.put({ ...request('r', 1), savedMood: 'safe' });
    });
    expect(shown('person')).toEqual(['s1']);
    expect(shown('closet')).toEqual(['a']);
    expect(shown('lookbook')).toEqual(['r']);
  });

  it('keeps both of two updates to one request', async () => {
    const look: Look = { outfit: { garmentIds: ['a'] }, picture: { status: 'developing' } };
    lookRequestStore.put({
      ...request('r', 1),
      outfits: { status: 'chosen', looks: { safe: look, bolder: look, adventurous: look } },
    });
    await renderScreen(<OneRequest />);
    const finish = (mood: 'safe' | 'bolder') =>
      lookRequestStore.update('r', (record) => {
        if (record.outfits.status !== 'chosen') throw new Error('no looks yet');
        const ready = { ...look, picture: { status: 'ready', photoId: mood } as const };
        return {
          ...record,
          outfits: { status: 'chosen', looks: { ...record.outfits.looks, [mood]: ready } },
        };
      });
    await act(() => {
      finish('safe');
      finish('bolder');
    });
    expect(shown('request')).toMatchObject({
      outfits: {
        looks: {
          safe: { picture: { status: 'ready', photoId: 'safe' } },
          bolder: { picture: { status: 'ready', photoId: 'bolder' } },
          adventurous: { picture: { status: 'developing' } },
        },
      },
    });
  });

  it('keeps a list whole after the cache clean-up runs with its screen gone', async () => {
    garmentStore.put(garment('a', 1));
    await renderScreen(<Everything />);
    await act(() => garmentStore.put(garment('b', 2)));
    expect(shown('closet')).toEqual(['a', 'b']);
    await act(() => router.replace('/elsewhere'));
    expect(screen.queryByTestId('closet')).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(60 * 60 * 1000));
    await act(() => router.replace('/'));
    expect(shown('closet')).toEqual(['a', 'b']);
  });
});

it('resumes unread clothes and unfinished looks once, when the app opens', async () => {
  jest.mocked(resumeReading).mockClear();
  jest.mocked(resumeLooks).mockClear();
  await renderScreen(<Everything />);
  await act(() => router.replace('/elsewhere'));
  expect(resumeReading).toHaveBeenCalledTimes(1);
  expect(resumeLooks).toHaveBeenCalledTimes(1);
});

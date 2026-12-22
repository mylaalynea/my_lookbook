import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import type { DescribeGarment } from '../ai/contract';
import { choosePhotos, takePhoto, type Captured } from '../capture/capture';
import { personStore } from '../person/person';
import { renderScreen } from '../testing/renderScreen';
import { ClosetScreen } from './ClosetScreen';
import { ClothesScreen } from './ClothesScreen';
import { garmentStore, type GarmentReading } from './garment';

jest.mock('../ai/ai', () => ({
  describeGarment: async ({ jobId }: Parameters<DescribeGarment>[0]) => ({
    kind: 'top',
    summary: `shirt ${jobId}`,
  }),
}));
jest.mock('../capture/capture', () => ({
  ...jest.requireActual<object>('../capture/capture'),
  takePhoto: jest.fn(),
  choosePhotos: jest.fn(),
}));
jest.mock('../photos/photoStore', () => ({
  savePhoto: async (from: string) => `kept ${from}`,
  locatePhoto: async (id: string) => `file:///${id}`,
}));

const taken = (...photos: string[]): Captured => ({ status: 'taken', photos, unreadable: 0 });
const putGarment = (id: string, reading: GarmentReading) =>
  garmentStore.put({ id, photoId: `photo-${id}`, addedAt: 1, reading });

const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.press(button(name));
const addFrom = async (opener: string, source: 'Camera' | 'Photos') => {
  await press(opener);
  await press(source);
  // The garments show before the AI has read them.
  await act(() => jest.runOnlyPendingTimersAsync());
};

beforeEach(() => {
  localStorage.clear();
});

describe('ClothesScreen', () => {
  const open = () => renderScreen(<ClothesScreen />, { url: '/clothes' });

  it('goes on only once there are clothes', async () => {
    const { getPathname } = await open();
    expect(button('That’s my closet')).toBeDisabled();
    await act(() => putGarment('a', { status: 'waiting' }));
    await press('That’s my closet');
    expect(getPathname()).toBe('/');
  });

  it('goes back to filming', async () => {
    const { getPathname } = await open();
    await press('Back');
    expect(getPathname()).toBe('/film');
  });

  it('adds several photos at once', async () => {
    jest.mocked(choosePhotos).mockResolvedValue(taken('a', 'b', 'c'));
    await open();
    await addFrom('Add more', 'Photos');
    expect(choosePhotos).toHaveBeenCalledWith({ multiple: true });
    expect(screen.getAllByLabelText(/^shirt/)).toHaveLength(3);
  });
});

describe('ClosetScreen', () => {
  const open = () => renderScreen(<ClosetScreen />, { url: '/closet' });

  it('marks only the garment that can not be read', async () => {
    putGarment('fine', { status: 'read', description: { kind: 'top', summary: 'silk blouse' } });
    putGarment('dark', { status: 'failed' });
    await open();
    expect(screen.getByLabelText('silk blouse')).toBeTruthy();
    expect(screen.getAllByLabelText(/can't be read/)).toHaveLength(1);
  });

  it('shows the person, and leads to filming again', async () => {
    personStore.put({ id: 'me', stillIds: ['s1', 's2'], filmedAt: 1 });
    const { getPathname } = await open();
    expect(screen.getByLabelText('You')).toBeTruthy();
    await press('Change your video');
    expect(getPathname()).toBe('/film');
  });

  it('adds clothes', async () => {
    jest.mocked(takePhoto).mockResolvedValue(taken('a'));
    await open();
    await addFrom('Add clothes', 'Camera');
    expect(screen.getAllByLabelText(/^shirt/)).toHaveLength(1);
  });
});

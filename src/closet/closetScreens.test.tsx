import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import type { DescribeGarment } from '../ai/contract';
import { type Captured, pickPhotos, takePhoto } from '../capture/capture';
import { personStore } from '../person/person';
import { renderScreen } from '../testing/renderScreen';
import { ClosetScreen } from './ClosetScreen';
import { ClothesScreen } from './ClothesScreen';
import { closetNow, garmentStore, type GarmentReading } from './garment';

jest.mock('../ai/ai', () => ({
  describeGarment: async ({ jobId }: Parameters<DescribeGarment>[0]) => ({
    kind: 'top',
    summary: `shirt ${jobId}`,
  }),
}));
jest.mock('../capture/capture', () => ({
  ...jest.requireActual<object>('../capture/capture'),
  takePhoto: jest.fn(),
  pickPhotos: jest.fn(),
}));
jest.mock('../photos/photoStore', () => ({
  savePhoto: async (from: string) => {
    if (from === 'unsavable') throw new Error('disk full');
    return `kept ${from}`;
  },
  locatePhoto: async (id: string) => `file:///${id}`,
}));

const taken = (...photos: string[]): Captured => ({ status: 'taken', photos, unreadable: 0 });
const pick = (...photos: Promise<string | null>[]) =>
  jest.mocked(pickPhotos).mockResolvedValue({ status: 'taken', photos });
const putGarment = (id: string, reading: GarmentReading) =>
  garmentStore.put({ id, photoId: `photo-${id}`, addedAt: 1, reading, removedAt: null });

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
    pick(...['a', 'b', 'c'].map(async (photo) => photo));
    await open();
    await addFrom('Add more', 'Photos');
    expect(pickPhotos).toHaveBeenCalledWith('library');
    expect(screen.getAllByLabelText(/^shirt/)).toHaveLength(3);
  });
});

describe('adding many photos', () => {
  const open = () => renderScreen(<ClothesScreen />, { url: '/clothes' });
  const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
  const shirts = () => screen.queryAllByLabelText(/^shirt/);

  it('shows each one when it is ready, in the order picked, and how many are done', async () => {
    const [first, second] = [Promise.withResolvers<string>(), Promise.withResolvers<string>()];
    pick(first.promise, second.promise);
    await open();
    await addFrom('Add more', 'Photos');
    await wait(1000);
    expect(screen.getByText('Adding your clothes: 0 of 2')).toBeTruthy();

    second.resolve('b');
    await wait(0);
    expect(shirts()).toHaveLength(1);
    expect(screen.getByText('Adding your clothes: 1 of 2')).toBeTruthy();
    expect(button('That’s my closet')).toBeEnabled();

    first.resolve('a');
    await wait(0);
    expect(closetNow().map(({ photoId }) => photoId)).toEqual(['kept a', 'kept b']);
    expect(screen.queryByText(/^Adding your clothes/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('counts photos picked meanwhile along with the others', async () => {
    const slow = Promise.withResolvers<string>();
    pick(slow.promise, Promise.resolve('a'));
    await open();
    await addFrom('Add more', 'Photos');
    pick(new Promise(() => {}));
    await addFrom('Add more', 'Photos');
    await wait(1000);
    expect(screen.getByText('Adding your clothes: 1 of 3')).toBeTruthy();
  });

  it('adds what could be opened, and says what could not', async () => {
    pick(Promise.resolve('a'), Promise.resolve(null), Promise.resolve(null));
    await open();
    await addFrom('Add more', 'Photos');
    expect(shirts()).toHaveLength(1);
    expect(screen.getByText(/^2 files couldn't be opened/)).toBeTruthy();
  });

  it('says so when a photo can not be saved, and keeps the others', async () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    pick(Promise.resolve('unsavable'), Promise.resolve('a'), Promise.resolve(null));
    await open();
    await addFrom('Add more', 'Photos');
    expect(shirts()).toHaveLength(1);
    expect(screen.getByText(/^1 photo couldn't be saved.* 1 file couldn't be opened/)).toBeTruthy();
  });
});

describe('the note on ClothesScreen about what is missing', () => {
  const open = () => renderScreen(<ClothesScreen />, { url: '/clothes' });
  const dress = { status: 'read', description: { kind: 'one-piece', summary: 'dress' } } as const;

  it('says what to add, and lets the person go on without it', async () => {
    putGarment('dress', dress);
    await open();
    expect(screen.getByText('No shoes yet')).toBeTruthy();
    expect(button('That’s my closet')).toBeEnabled();
  });

  it('goes once it is there', async () => {
    putGarment('dress', dress);
    await open();
    await act(() =>
      putGarment('boots', { status: 'read', description: { kind: 'shoes', summary: 'boots' } }),
    );
    expect(screen.queryByText('No shoes yet')).toBeNull();
  });
});

describe('ClosetScreen', () => {
  const open = () => renderScreen(<ClosetScreen />, { url: '/closet' });

  it('marks only the garment that can not be read', async () => {
    putGarment('fine', { status: 'read', description: { kind: 'top', summary: 'silk blouse' } });
    putGarment('dark', { status: 'failed' });
    await open();
    expect(button('silk blouse')).toBeTruthy();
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
    pick(Promise.resolve('a'));
    await open();
    await addFrom('Add clothes', 'Camera');
    expect(pickPhotos).toHaveBeenCalledWith('camera');
    expect(screen.getAllByRole('button', { name: /^shirt/ })).toHaveLength(1);
  });

  describe('a tap on a garment', () => {
    const blouse = { status: 'read', description: { kind: 'top', summary: 'blouse' } } as const;
    /** Opens the only garment, up close. */
    const openGarment = async () => {
      putGarment('blouse', blouse);
      await open();
      await press('blouse');
    };
    const inGrid = (name: string) => screen.queryByRole('button', { name });

    it('removes it, and keeps its record for the looks made with it', async () => {
      await openGarment();
      await press('Remove');
      expect(inGrid('blouse')).toBeNull();
      expect(garmentStore.get('blouse')).toMatchObject({
        photoId: 'photo-blouse',
        removedAt: expect.any(Number),
      });
    });

    it('says so when the device can not save the change, and keeps the garment', async () => {
      jest.spyOn(console, 'error').mockImplementationOnce(() => {});
      await openGarment();
      const full = jest.spyOn(garmentStore, 'update').mockImplementationOnce(() => {
        throw new Error('disk full');
      });
      await press('Remove');
      full.mockRestore();
      expect(screen.getByText(/couldn't be saved/)).toBeTruthy();
      expect(inGrid('blouse')).toBeTruthy();
    });

    it('takes a new photo in its place', async () => {
      jest.mocked(takePhoto).mockResolvedValue(taken('better'));
      await openGarment();
      await press('Retake');
      await act(() => jest.runOnlyPendingTimersAsync());
      expect(inGrid('blouse')).toBeNull();
      expect(screen.getAllByRole('button', { name: /^shirt/ })).toHaveLength(1);
    });

    it('changes nothing when the camera is canceled', async () => {
      jest.mocked(takePhoto).mockResolvedValue({ status: 'canceled' });
      await openGarment();
      await press('Retake');
      expect(button('Retake')).toBeEnabled();
      await press('Close');
      expect(garmentStore.all()).toMatchObject([{ id: 'blouse', removedAt: null }]);
    });

    it('says so when the photo can not be opened', async () => {
      jest.mocked(takePhoto).mockResolvedValue({ status: 'taken', photos: [], unreadable: 1 });
      await openGarment();
      await press('Retake');
      expect(screen.getByText(/couldn't be opened/)).toBeTruthy();
      expect(garmentStore.all()).toMatchObject([{ id: 'blouse', removedAt: null }]);
    });

    it('can not be closed or removed while the camera is open', async () => {
      jest.mocked(takePhoto).mockReturnValue(new Promise(() => {}));
      await openGarment();
      await press('Retake');
      expect(button('Remove')).toBeDisabled();
      expect(button('Close')).toBeDisabled();
    });
  });
});

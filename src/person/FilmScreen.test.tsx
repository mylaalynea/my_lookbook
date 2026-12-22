import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { filmPerson, type Captured } from '../capture/capture';
import { savePhoto } from '../photos/photoStore';
import { renderScreen } from '../testing/renderScreen';
import { FilmScreen } from './FilmScreen';
import { personStore } from './person';

jest.mock('../capture/capture', () => ({
  ...jest.requireActual<typeof import('../capture/capture')>('../capture/capture'),
  filmPerson: jest.fn(),
}));
jest.mock('../photos/photoStore', () => ({
  savePhoto: jest.fn(async (from: string) => `kept ${from}`),
  locatePhoto: async (id: string) => `file:///${id}.jpg`,
}));

const person = { id: 'me', stillIds: ['old'], filmedAt: 1 } as const;
const video: Captured = { status: 'taken', photos: ['1', '2'], unreadable: 0 };

const filmButton = () => screen.getByRole('button', { name: 'Film my video' });
const backArrow = () => screen.queryByRole('button', { name: 'Back' });
const stillIds = () => personStore.get('me')?.stillIds;

/** Presses the button, with the camera giving `captured`. */
async function film(captured: Captured) {
  jest.mocked(filmPerson).mockResolvedValueOnce(captured);
  await fireEvent.press(filmButton());
}

beforeEach(() => localStorage.clear());

describe('FilmScreen in first setup', () => {
  it('has no way back and no still', async () => {
    await renderScreen(<FilmScreen />, { url: '/film' });
    expect(backArrow()).toBeNull();
    expect(screen.queryByLabelText('You')).toBeNull();
  });

  it('keeps the stills and goes on to the ask screen', async () => {
    const { getPathname } = await renderScreen(<FilmScreen />, { url: '/film' });
    await film(video);
    expect(stillIds()).toEqual(['kept 1', 'kept 2']);
    expect(getPathname()).toBe('/');
  });

  it('stays, with nothing to say, when filming is canceled', async () => {
    const { getPathname } = await renderScreen(<FilmScreen />, { url: '/film' });
    await film({ status: 'canceled' });
    expect(getPathname()).toBe('/film');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(filmButton()).toBeEnabled();
  });

  it('says how to allow the camera when it is blocked', async () => {
    const { getPathname } = await renderScreen(<FilmScreen />, { url: '/film' });
    await film({ status: 'blocked' });
    expect(screen.getByText(/allow Camera/)).toBeTruthy();
    expect(getPathname()).toBe('/film');
  });

  it('says so when the video is unreadable, until the next try', async () => {
    const { getPathname } = await renderScreen(<FilmScreen />, { url: '/film' });
    await film({ status: 'taken', photos: [], unreadable: 1 });
    expect(screen.getByText(/couldn't be opened/)).toBeTruthy();
    expect(stillIds()).toBeUndefined();
    expect(getPathname()).toBe('/film');
    await film({ status: 'canceled' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says so when the stills cannot be saved', async () => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(savePhoto).mockRejectedValueOnce(new Error('disk full'));
    const { getPathname } = await renderScreen(<FilmScreen />, { url: '/film' });
    await film(video);
    expect(screen.getByText(/couldn't be saved/)).toBeTruthy();
    expect(getPathname()).toBe('/film');
    expect(logged).toHaveBeenCalledWith(new Error('disk full'));
    logged.mockRestore();
  });
});

describe('FilmScreen for a change', () => {
  /** Opens it from the closet. Every other route is an empty page. */
  async function openFromCloset() {
    personStore.put(person);
    const app = await renderScreen(<FilmScreen />, { url: '/film' });
    await act(() => router.replace('/closet'));
    await act(() => router.push('/film'));
    return app;
  }

  it('shows the current still, and goes back without filming', async () => {
    const { getPathname } = await openFromCloset();
    expect(screen.getByLabelText('You')).toBeTruthy();
    await fireEvent.press(backArrow()!);
    expect(getPathname()).toBe('/closet');
    expect(stillIds()).toEqual(['old']);
  });

  it('puts the new stills in place of the old ones and returns to the closet', async () => {
    const { getPathname } = await openFromCloset();
    await film(video);
    expect(stillIds()).toEqual(['kept 1', 'kept 2']);
    expect(getPathname()).toBe('/closet');
  });

  it('keeps a video that is read after leaving, without going back twice', async () => {
    const { getPathname } = await openFromCloset();
    let finish!: (captured: Captured) => void;
    jest.mocked(filmPerson).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    await fireEvent.press(filmButton());
    expect(filmButton()).toBeDisabled();
    await fireEvent.press(backArrow()!);
    await act(async () => finish(video));
    expect(stillIds()).toEqual(['kept 1', 'kept 2']);
    expect(getPathname()).toBe('/closet');
  });

  it('shows a video that is still being read when they come back, and what became of it', async () => {
    await openFromCloset();
    const reading = Promise.withResolvers<Captured>();
    jest.mocked(filmPerson).mockReturnValueOnce(reading.promise);
    await fireEvent.press(filmButton());
    await fireEvent.press(backArrow()!);
    await act(() => router.push('/film'));
    expect(screen.getByText('Developing')).toBeTruthy();
    expect(filmButton()).toBeDisabled();
    await act(async () => reading.resolve({ status: 'taken', photos: [], unreadable: 1 }));
    expect(screen.getByText('Just you')).toBeTruthy();
    expect(screen.getByText(/couldn't be opened/)).toBeTruthy();
    expect(filmButton()).toBeEnabled();

    await fireEvent.press(backArrow()!);
    await act(() => router.push('/film'));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

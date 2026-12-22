import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PermissionStatus } from 'expo';
import { ImageManipulator } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { getThumbnailAsync } from 'expo-video-thumbnails';

import {
  captureAndSave,
  captureNotice,
  type Captured,
  choosePhoto,
  filmPerson,
  type PickedPhotos,
  pickPhotos,
  takePhoto,
} from './capture';
import { discard } from './discard';

jest.mock('expo-image-picker', () => ({
  CameraType: { back: 'back', front: 'front' },
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock('./discard', () => ({ discard: jest.fn() }));
jest.mock('expo-video-thumbnails', () => ({ getThumbnailAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: { manipulate: jest.fn() },
}));

const picker = jest.mocked(ImagePicker);
const manipulate = jest.mocked(ImageManipulator.manipulate);

const picked = (...uris: string[]): ImagePicker.ImagePickerResult => ({
  canceled: false,
  assets: uris.map((uri) => ({ uri, width: 4000, height: 3000 })),
});
const film = (duration: number | null): ImagePicker.ImagePickerResult => ({
  canceled: false,
  assets: [{ uri: 'film.mov', width: 1080, height: 1920, type: 'video', duration }],
});
const canceled: ImagePicker.ImagePickerResult = { canceled: true, assets: null };

const allowCamera = (granted: boolean) =>
  picker.requestCameraPermissionsAsync.mockResolvedValue({
    granted,
    status: granted ? PermissionStatus.GRANTED : PermissionStatus.DENIED,
    canAskAgain: granted,
    expires: 'never',
  });

const release = jest.fn();
const discarded = () => jest.mocked(discard).mock.calls.map(([uri]) => uri);

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  allowCamera(true);
  jest.mocked(getThumbnailAsync).mockImplementation(async (uri, options) => ({
    uri: `${uri}@${options?.time}`,
    width: 1080,
    height: 1920,
  }));
  // Stands in for the native module: turns `x` into `small x`, and can't open names with "bad".
  manipulate.mockImplementation(((uri: string) => ({
    release,
    renderAsync: async () => {
      if (uri.includes('bad')) throw new Error('unknown format');
      return { release, saveAsync: async () => ({ uri: `small ${uri}` }) };
    },
  })) as unknown as typeof ImageManipulator.manipulate);
});

describe('takePhoto', () => {
  it('returns the photo, made smaller', async () => {
    picker.launchCameraAsync.mockResolvedValue(picked('shirt'));
    expect(await takePhoto()).toEqual({ status: 'taken', photos: ['small shirt'], unreadable: 0 });
    expect(manipulate).toHaveBeenCalledWith('shirt', { maxWidth: 1280, maxHeight: 1280 });
  });

  it('says when the person canceled', async () => {
    picker.launchCameraAsync.mockResolvedValue(canceled);
    expect(await takePhoto()).toEqual({ status: 'canceled' });
  });

  it('does not open a camera the person refused', async () => {
    allowCamera(false);
    expect(await takePhoto()).toEqual({ status: 'blocked' });
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });
});

describe('choosePhoto', () => {
  it('counts a file the picker itself rejects', async () => {
    picker.launchImageLibraryAsync.mockRejectedValue(new Error('Unsupported file type'));
    expect(await choosePhoto()).toEqual({ status: 'taken', photos: [], unreadable: 1 });
  });

  it('needs no camera access', async () => {
    allowCamera(false);
    picker.launchImageLibraryAsync.mockResolvedValue(canceled);
    expect(await choosePhoto()).toEqual({ status: 'canceled' });
  });
});

describe('pickPhotos', () => {
  const opened = async (picked: PickedPhotos) =>
    picked.status === 'taken' ? Promise.all(picked.photos) : picked.status;

  it('gives every photo in order, with null for one that does not open', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue(picked('a', 'bad 1', 'b', 'bad 2'));
    expect(await opened(await pickPhotos('library'))).toEqual(['small a', null, 'small b', null]);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsMultipleSelection: true }),
    );
    // Two for each photo that opened, one for each that didn't.
    expect(release).toHaveBeenCalledTimes(6);
    expect(discarded()).toEqual(['a', 'bad 1', 'b', 'bad 2']);
  });

  it('settles before the photos are open, and opens one at a time', async () => {
    const slow = Promise.withResolvers<never>();
    manipulate.mockImplementation((() => ({
      release,
      renderAsync: () => slow.promise,
    })) as unknown as typeof ImageManipulator.manipulate);
    picker.launchImageLibraryAsync.mockResolvedValue(picked('a', 'b'));
    const picking = await pickPhotos('library');
    await new Promise((resolve) => setImmediate(resolve));
    expect(manipulate).toHaveBeenCalledTimes(1);
    slow.reject(new Error('unknown format'));
    expect(await opened(picking)).toEqual([null, null]);
    expect(manipulate).toHaveBeenCalledTimes(2);
  });

  it('does not open a camera the person refused', async () => {
    allowCamera(false);
    expect(await opened(await pickPhotos('camera'))).toBe('blocked');
  });
});

describe('filmPerson', () => {
  it('returns 8 evenly spaced stills', async () => {
    picker.launchCameraAsync.mockResolvedValue(film(8100));
    const times = [506, 1519, 2531, 3544, 4556, 5569, 6581, 7594];
    expect(await filmPerson()).toEqual({
      status: 'taken',
      photos: times.map((time) => `small film.mov@${time}`),
      unreadable: 0,
    });
    expect(discarded()).toEqual([...times.map((time) => `film.mov@${time}`), 'film.mov']);
  });

  it.each([null, 0, Infinity])('counts a video of length %s as unreadable', async (duration) => {
    picker.launchCameraAsync.mockResolvedValue(film(duration));
    expect(await filmPerson()).toEqual({ status: 'taken', photos: [], unreadable: 1 });
    expect(discarded()).toEqual(['film.mov']);
  });

  it('leaves no picture behind when a still fails', async () => {
    picker.launchCameraAsync.mockResolvedValue(film(8000));
    jest
      .mocked(getThumbnailAsync)
      .mockResolvedValueOnce({ uri: 'still 1', width: 1080, height: 1920 })
      .mockResolvedValueOnce({ uri: 'bad still 2', width: 1080, height: 1920 });
    expect(await filmPerson()).toEqual({ status: 'taken', photos: [], unreadable: 1 });
    expect(getThumbnailAsync).toHaveBeenCalledTimes(2);
    expect(discarded()).toEqual(['still 1', 'bad still 2', 'small still 1', 'film.mov']);
  });

  it('says when the camera is refused', async () => {
    allowCamera(false);
    expect(await filmPerson()).toEqual({ status: 'blocked' });
  });
});

describe('captureNotice', () => {
  it('is silent when all went well or the person canceled', () => {
    expect(captureNotice({ status: 'taken', photos: ['a'], unreadable: 0 })).toBeNull();
    expect(captureNotice({ status: 'canceled' })).toBeNull();
  });

  it('says how to allow the camera', () => {
    expect(captureNotice({ status: 'blocked' })).toMatch(/Settings.*Camera/);
  });

  it('says how many files were left out', () => {
    expect(captureNotice({ status: 'taken', photos: [], unreadable: 1 })).toMatch(
      /couldn't be opened/,
    );
    expect(captureNotice({ status: 'taken', photos: [], unreadable: 2 })).toMatch(/^Those /);
    expect(captureNotice({ status: 'taken', photos: ['a'], unreadable: 1 })).toMatch(/^1 file /);
    expect(captureNotice({ status: 'taken', photos: ['a'], unreadable: 2 })).toMatch(/^2 files /);
  });
});

describe('captureAndSave', () => {
  const save = jest.fn<(photos: readonly string[]) => Promise<void>>();
  const capturing = (captured: Captured) => captureAndSave(async () => captured, save);

  beforeEach(() => void save.mockReset().mockResolvedValue());

  it('saves what could be opened, and says what could not', async () => {
    const outcome = await capturing({ status: 'taken', photos: ['a'], unreadable: 1 });
    expect(save.mock.calls).toEqual([[['a']]]);
    expect(outcome).toEqual({ saved: true, notice: expect.stringMatching(/^1 file /) });
  });

  it.each<Captured>([
    { status: 'canceled' },
    { status: 'blocked' },
    { status: 'taken', photos: [], unreadable: 1 },
  ])('saves nothing for %j', async (captured) => {
    expect((await capturing(captured)).saved).toBe(false);
    expect(save).not.toHaveBeenCalled();
  });
});

import {
  CameraType,
  launchCameraAsync,
  requestCameraPermissionsAsync,
  type ImagePickerAsset,
} from 'expo-image-picker';

import { brand } from '../brand/brand';
import type { PhotoUri } from '../photos/photo';
import { discard } from './discard';
import { photoFromCamera, photosFromLibrary, type Picked, type PickedPhoto } from './photoPicker';
import { toPhoto } from './toPhoto';
import { forEachStill } from './videoStills';

export type Captured =
  /** `unreadable` counts files this device can't open, such as a damaged photo. */
  | { readonly status: 'taken'; readonly photos: readonly PhotoUri[]; readonly unreadable: number }
  | { readonly status: 'canceled' }
  | { readonly status: 'blocked' }; // the person refused camera access

const LONGEST_FILM_SECONDS = 15;

/** What the person picked, known as soon as they have, while the photos are still being opened. */
export type PickedPhotos =
  /** In the order picked. Each settles when it is ready: null for one this device can't open. */
  | { readonly status: 'taken'; readonly photos: readonly Promise<PhotoUri | null>[] }
  | Exclude<Captured, { readonly status: 'taken' }>;

export function takePhoto(): Promise<Captured> {
  return onceOpened(takeOne());
}

export function choosePhoto(): Promise<Captured> {
  return onceOpened(chooseFromLibrary({ multiple: false }));
}

/** For many photos, which take a while: the camera gives one, the library any number. */
export function pickPhotos(from: 'camera' | 'library'): Promise<PickedPhotos> {
  return from === 'camera' ? takeOne() : chooseFromLibrary({ multiple: true });
}

/** Films up to 15 seconds and returns 8 evenly spaced stills. The video itself is not kept. */
export function filmPerson(): Promise<Captured> {
  return withCamera(filmAndRead);
}

/** What to tell the person, or null when all went well. */
export function captureNotice(captured: Captured): string | null {
  switch (captured.status) {
    case 'canceled':
      return null;
    case 'blocked':
      return `${brand.name} can't use the camera. Open the iPhone's Settings and allow Camera for ${brand.name}.`;
    case 'taken': {
      const { photos, unreadable } = captured;
      return unreadableNotice({ opened: photos.length, unreadable });
    }
  }
}

export function unreadableNotice({
  opened,
  unreadable,
}: {
  readonly opened: number;
  readonly unreadable: number;
}): string | null {
  if (unreadable === 0) return null;
  if (opened === 0 && unreadable === 1) return "That couldn't be opened. Try another one.";
  if (opened === 0) return "Those couldn't be opened. Try other ones.";
  return unreadable === 1
    ? "1 file couldn't be opened, so it was left out."
    : `${unreadable} files couldn't be opened, so they were left out.`;
}

export interface SaveOutcome {
  readonly saved: boolean;
  /** What to tell the person, or null when there is nothing to say. */
  readonly notice: string | null;
}

/** Captures, then saves what could be opened: `save` gets at least one photo, or isn't called. */
export async function captureAndSave(
  capture: () => Promise<Captured>,
  save: (photos: readonly PhotoUri[]) => Promise<void>,
): Promise<SaveOutcome> {
  const captured = await capture();
  const saved = captured.status === 'taken' && captured.photos.length > 0;
  if (saved) await save(captured.photos);
  return { saved, notice: captureNotice(captured) };
}

function takeOne(): Promise<PickedPhotos> {
  return withCamera(() => openPicked(photoFromCamera));
}

function chooseFromLibrary(options: { readonly multiple: boolean }): Promise<PickedPhotos> {
  return openPicked(() => photosFromLibrary(options));
}

async function withCamera<Result>(
  capture: () => Promise<Result>,
): Promise<Result | { readonly status: 'blocked' }> {
  const { granted } = await requestCameraPermissionsAsync();
  return granted ? capture() : { status: 'blocked' };
}

async function openPicked(pick: () => Promise<Picked<PickedPhoto>>): Promise<PickedPhotos> {
  const picked = await orUnreadable(pick());
  // One file the picker can't read rejects everything picked with it, without saying how many.
  if (!picked) return { status: 'taken', photos: [Promise.resolve(null)] };
  if (picked.canceled) return { status: 'canceled' };
  return { status: 'taken', photos: picked.assets.map(({ uri }) => orUnreadable(toPhoto(uri))) };
}

async function onceOpened(picking: Promise<PickedPhotos>): Promise<Captured> {
  const picked = await picking;
  if (picked.status !== 'taken') return picked;
  const opened = await Promise.all(picked.photos);
  const photos = opened.filter((photo) => photo !== null);
  return { status: 'taken', photos, unreadable: opened.length - photos.length };
}

async function filmAndRead(): Promise<Captured> {
  const unreadable: Captured = { status: 'taken', photos: [], unreadable: 1 };
  const picked = await orUnreadable(
    launchCameraAsync({
      mediaTypes: ['videos'],
      // The screen faces the person, who films alone and has to see that all of them is in view.
      cameraType: CameraType.front,
      videoMaxDuration: LONGEST_FILM_SECONDS,
    }),
  );
  if (!picked) return unreadable;
  if (picked.canceled) return { status: 'canceled' };
  const photos = await orUnreadable(stillsFrom(picked.assets[0]!));
  return photos ? { status: 'taken', photos, unreadable: 0 } : unreadable;
}

/** Null, and a warning, for what this device can't open. */
async function orUnreadable<Opened>(opening: Promise<Opened>): Promise<Opened | null> {
  try {
    return await opening;
  } catch (error) {
    console.warn('Could not open a picked file', error);
    return null;
  }
}

async function stillsFrom(video: ImagePickerAsset): Promise<PhotoUri[]> {
  const photos: PhotoUri[] = [];
  try {
    await forEachStill(video, async (still) => {
      photos.push(await toPhoto(still));
    });
    return photos;
  } catch (error) {
    // The whole film counts as unreadable, so nobody gets these.
    for (const photo of photos) discard(photo);
    throw error;
  } finally {
    discard(video.uri);
  }
}

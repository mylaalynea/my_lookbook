import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  CameraType,
  launchCameraAsync,
  requestCameraPermissionsAsync,
  type ImagePickerAsset,
} from 'expo-image-picker';

import { brand } from '../brand/brand';
import type { PhotoUri } from '../photos/photo';
import { discard } from './discard';
import { openHeic } from './openHeic';
import { photoFromCamera, photosFromLibrary, type Picked, type PickedPhoto } from './photoPicker';
import { putOnWhite } from './putOnWhite';
import { forEachStill } from './videoStills';

export type Captured =
  /** `unreadable` counts files this device can't open, such as a damaged photo. */
  | { readonly status: 'taken'; readonly photos: readonly PhotoUri[]; readonly unreadable: number }
  | { readonly status: 'canceled' }
  | { readonly status: 'blocked' }; // the person refused camera access

const LONGEST_FILM_SECONDS = 15;
const LONGEST_PHOTO_SIDE = 1280;

export function takePhoto(): Promise<Captured> {
  return withCamera(photoFromCamera, photosFrom);
}

export function choosePhotos({ multiple }: { readonly multiple: boolean }): Promise<Captured> {
  return capture(() => photosFromLibrary({ multiple }), photosFrom);
}

/** Films up to 15 seconds and returns 8 evenly spaced stills. The video itself is not kept. */
export function filmPerson(): Promise<Captured> {
  return withCamera(
    () =>
      launchCameraAsync({
        mediaTypes: ['videos'],
        // The screen faces the person, who films alone and has to see that all of them is in view.
        cameraType: CameraType.front,
        videoMaxDuration: LONGEST_FILM_SECONDS,
      }),
    stillsFrom,
  );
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
      if (unreadable === 0) return null;
      if (photos.length === 0) return "That couldn't be opened. Try another one.";
      return unreadable === 1
        ? "1 file couldn't be opened, so it was left out."
        : `${unreadable} files couldn't be opened, so they were left out.`;
    }
  }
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

type PickAssets<Asset> = () => Promise<Picked<Asset>>;
type ReadAsset<Asset> = (asset: Asset) => Promise<PhotoUri[]>;

async function withCamera<Asset>(
  pick: PickAssets<Asset>,
  read: ReadAsset<Asset>,
): Promise<Captured> {
  const { granted } = await requestCameraPermissionsAsync();
  if (!granted) return { status: 'blocked' };
  return capture(pick, read);
}

async function capture<Asset>(pick: PickAssets<Asset>, read: ReadAsset<Asset>): Promise<Captured> {
  let picked: Picked<Asset>;
  try {
    picked = await pick();
  } catch (error) {
    // One file the picker can't read rejects everything picked with it, without saying how many.
    console.warn('The picker could not read a file', error);
    return { status: 'taken', photos: [], unreadable: 1 };
  }
  if (picked.canceled) return { status: 'canceled' };

  const photos: PhotoUri[] = [];
  let unreadable = 0;
  // One at a time: each full-size picture takes tens of megabytes while it is open.
  for (const asset of picked.assets) {
    try {
      photos.push(...(await read(asset)));
    } catch (error) {
      console.warn('Could not open a picked file', error);
      unreadable += 1;
    }
  }
  return { status: 'taken', photos, unreadable };
}

async function photosFrom({ uri }: PickedPhoto): Promise<PhotoUri[]> {
  return [await toPhoto(await openHeic(uri, LONGEST_PHOTO_SIDE))];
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

/**
 * Turns a temporary picture (the picker's own copy, or a still) into a JPEG on white that is small
 * enough to keep and to send, and discards the temporary one. A smaller picture is not enlarged.
 */
async function toPhoto(temporary: string): Promise<PhotoUri> {
  const context = ImageManipulator.manipulate(temporary, {
    maxWidth: LONGEST_PHOTO_SIDE,
    maxHeight: LONGEST_PHOTO_SIDE,
  });
  try {
    const image = await context.renderAsync();
    try {
      putOnWhite(image);
      return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 })).uri;
    } finally {
      image.release();
    }
  } finally {
    context.release();
    discard(temporary);
  }
}

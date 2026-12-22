import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { PhotoUri } from '../photos/photo';
import { discard } from './discard';
import { JPEG_QUALITY, LONGEST_PHOTO_SIDE } from './photoSize';

let lastOne: Promise<unknown> = Promise.resolve();

/**
 * Turns a temporary picture (the picker's own copy, or a still) into a JPEG on white that is small
 * enough to keep and to send, and discards the temporary one. A smaller picture is not enlarged.
 *
 * Call it for as many as there are: they wait for each other here, because each full-size picture
 * takes tens of megabytes while it is open.
 *
 * iOS opens HEIC itself, and probably saves a see-through picture on white already. White is
 * ImageIO's documented default (`kCGImageDestinationBackgroundColor`), but the library saves with
 * `UIImage.jpegData`, whose documentation doesn't say. Not checked on a device.
 */
export function toPhoto(temporary: string): Promise<PhotoUri> {
  const photo = lastOne.then(() => makePhoto(temporary));
  lastOne = photo.catch(() => {});
  return photo;
}

async function makePhoto(temporary: string): Promise<PhotoUri> {
  const context = ImageManipulator.manipulate(temporary, {
    maxWidth: LONGEST_PHOTO_SIDE,
    maxHeight: LONGEST_PHOTO_SIDE,
  });
  try {
    const image = await context.renderAsync();
    try {
      return (await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY })).uri;
    } finally {
      image.release();
    }
  } finally {
    context.release();
    discard(temporary);
  }
}

import { Image } from 'react-native';

import type { PhotoUri } from '../../photos/photo';
import type { DescribeGarment, GarmentKind } from '../contract';
import { pause } from './work';

/** Tops and bottoms first, so even a small closet makes an outfit. */
const KIND_CYCLE = [
  'top',
  'bottom',
  'shoes',
  'outerwear',
  'one-piece',
  'accessory',
] as const satisfies readonly GarmentKind[];
const MIN_WIDTH = 64;

let calls = 0;

/** Can't tell what is in a photo, so it goes by the order of the calls. */
export const describeGarment: DescribeGarment = async ({ photo }) => {
  const kind = KIND_CYCLE[calls++ % KIND_CYCLE.length]!;
  await pause(300);
  const width = await widthOf(photo);
  if (width < MIN_WIDTH) {
    throw new Error(`The photo is ${width} pixels wide; it takes ${MIN_WIDTH} to see a garment`);
  }
  return { kind, summary: `placeholder ${kind}` };
};

function widthOf(photo: PhotoUri): Promise<number> {
  // With callbacks, because `getSize` returns no promise on web.
  return new Promise((resolve, reject) => {
    Image.getSize(photo, resolve, (cause) =>
      reject(new Error("The photo can't be opened", { cause })),
    );
  });
}

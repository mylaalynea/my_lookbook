import { heicTo } from 'heic-to';

import { answerPhotos, latin1 } from './answerPhotos';
import { drawPhoto } from './drawPhoto';

// A worker, on web only. Apart from `photoWorker.ts`, because the converter is a large download.
answerPhotos(async (file) => {
  const colorSpace = (await isDisplayP3(file)) ? 'display-p3' : 'srgb';
  // The converter returns an iPhone's wide colors as they are.
  return { photo: await drawPhoto(await heicTo({ blob: file, type: 'bitmap' }), colorSpace) };
});

/** A HEIC file describes its pictures, color profiles included, before their data. */
const DESCRIPTION_BYTES = 64 * 1024;

async function isDisplayP3(file: Blob): Promise<boolean> {
  const description = await latin1(file.slice(0, DESCRIPTION_BYTES));
  // The profile holds its name in ASCII on older iPhones, and in UTF-16 on newer ones.
  return description.replaceAll('\0', '').includes('Display P3');
}

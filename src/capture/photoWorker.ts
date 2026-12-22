import { answerPhotos, latin1 } from './answerPhotos';
import { drawPhoto } from './drawPhoto';

// A worker, on web only: `toPhoto.web.ts` starts it.
answerPhotos(async (file) => {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file);
  } catch (error) {
    // Only Safari opens HEIC itself.
    if (await isHeic(file)) return { isHeic: true };
    throw error;
  }
  return { photo: await drawPhoto(picture, 'srgb') };
});

/** The kinds of file, named in bytes 4 to 12, that hold HEIC pictures. */
const HEIC = /^ftyp(hei[cxms]|hev[cx]|mif1|msf1)$/;

/** Reads the file itself: its type is empty where the system doesn't know HEIC. */
async function isHeic(file: Blob): Promise<boolean> {
  return HEIC.test(await latin1(file.slice(4, 12)));
}

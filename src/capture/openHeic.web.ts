import { discard } from './discard';

/**
 * Gives a temporary picture back in a format this browser opens. A HEIC photo, which only Safari
 * opens, becomes a PNG no larger than `longestSide`, and the HEIC is discarded. The converter runs
 * in the page, so the photo never leaves the device; it is a large download, fetched only when needed.
 */
export async function openHeic(temporary: string, longestSide: number): Promise<string> {
  const file = await (await fetch(temporary)).blob();
  if (!(await isHeic(file)) || (await opens(temporary))) return temporary;
  try {
    const [{ heicTo }, displayP3] = await Promise.all([import('heic-to'), isDisplayP3(file)]);
    const photo = await heicTo({ blob: file, type: 'bitmap' });
    try {
      return await toPng(photo, longestSide, displayP3);
    } finally {
      photo.close();
    }
  } finally {
    discard(temporary);
  }
}

/** The kinds of file, named in bytes 4 to 12, that hold HEIC pictures. */
const HEIC = /^ftyp(hei[cxms]|hev[cx]|mif1|msf1)$/;

/** Reads the file itself: its type is empty where the system doesn't know HEIC. */
async function isHeic(file: Blob): Promise<boolean> {
  return HEIC.test(await latin1(file.slice(4, 12)));
}

function opens(uri: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = uri;
  });
}

/** A HEIC file describes its pictures, color profiles included, before their data. */
const DESCRIPTION_BYTES = 64 * 1024;

/** Whether the colors are an iPhone's wide ones. The converter returns them as they are. */
async function isDisplayP3(file: Blob): Promise<boolean> {
  const description = await latin1(file.slice(0, DESCRIPTION_BYTES));
  // The profile holds its name in ASCII on older iPhones, and in UTF-16 on newer ones.
  return description.replaceAll('\0', '').includes('Display P3');
}

/** One character for each byte. */
async function latin1(bytes: Blob): Promise<string> {
  return new TextDecoder('latin1').decode(await bytes.arrayBuffer());
}

async function toPng(photo: ImageBitmap, longestSide: number, displayP3: boolean): Promise<string> {
  const scale = Math.min(1, longestSide / Math.max(photo.width, photo.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(photo.width * scale));
  canvas.height = Math.max(1, Math.round(photo.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas to draw the photo on');
  context.imageSmoothingQuality = 'high';
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  if (displayP3) {
    // The same numbers, read as the wide colors they are: the canvas converts them to its own.
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    context.putImageData(new ImageData(data, width, height, { colorSpace: 'display-p3' }), 0, 0);
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((png) =>
      png ? resolve(URL.createObjectURL(png)) : reject(new Error('The photo has no picture')),
    );
  });
}

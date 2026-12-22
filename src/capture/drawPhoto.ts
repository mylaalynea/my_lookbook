import { JPEG_QUALITY, LONGEST_PHOTO_SIDE } from './photoSize';

/** Draws a picture as the photo to keep, and closes it. Runs in a browser's worker. */
export async function drawPhoto(
  picture: ImageBitmap,
  /** The one its pixels were saved in, where the picture itself wrongly says sRGB. */
  colorSpace: PredefinedColorSpace,
): Promise<Blob> {
  try {
    const scale = Math.min(1, LONGEST_PHOTO_SIDE / Math.max(picture.width, picture.height));
    const width = Math.max(1, Math.round(picture.width * scale));
    const height = Math.max(1, Math.round(picture.height * scale));
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No canvas to draw the photo on');
    // Behind what is see-through, such as around a cut-out garment: a browser's JPEG has it black.
    context.fillStyle = 'white';
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(picture, 0, 0, width, height);
    if (colorSpace !== 'srgb') {
      // The same numbers, read as the wide colors they are: the canvas converts them to its own.
      const { data } = context.getImageData(0, 0, width, height);
      context.putImageData(new ImageData(data, width, height, { colorSpace }), 0, 0);
    }
    return await canvas.convertToBlob({ type: 'image/jpeg', quality: JPEG_QUALITY });
  } finally {
    picture.close();
  }
}

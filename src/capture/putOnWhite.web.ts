import type { ImageRef } from 'expo-image-manipulator';

/** Fills in what is see-through, such as around a cut-out garment: a browser's JPEG has it black. */
export function putOnWhite(image: ImageRef): void {
  // The web version of an image is a canvas, which the shared type leaves out.
  const { canvas } = image as ImageRef & { readonly canvas: HTMLCanvasElement };
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas to put the picture on white');
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
}

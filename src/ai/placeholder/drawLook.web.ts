import type { PhotoUri } from '../../photos/photo';
import type { LookDrawing } from './drawLook';

/** The shape of the large print on the pick screen. */
const WIDTH = 720;
const HEIGHT = 1232;
const LABEL_HEIGHT = 88;
const GARMENTS_WIDTH = 240;
const GAP = 16;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Who and what went in, side by side: the person, the garments top to bottom, and the mood. */
export async function drawLook({ person, garments, mood }: LookDrawing): Promise<PhotoUri> {
  const [personImage, garmentImages] = await Promise.all([
    loadImage(person),
    Promise.all(garments.map(loadImage)),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser gave no canvas to draw the look on');

  context.fillStyle = 'white';
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const photosHeight = HEIGHT - LABEL_HEIGHT;
  const personWidth = WIDTH - GARMENTS_WIDTH;
  drawInside(context, personImage, { x: 0, y: 0, width: personWidth, height: photosHeight });
  const rowHeight = photosHeight / garmentImages.length;
  garmentImages.forEach((image, row) => {
    drawInside(context, image, {
      x: personWidth,
      y: row * rowHeight,
      width: GARMENTS_WIDTH,
      height: rowHeight,
    });
  });

  context.fillStyle = 'black';
  context.font = '600 40px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`Placeholder: ${mood}`, WIDTH / 2, HEIGHT - LABEL_HEIGHT / 2);

  // Not an object URL, which someone would have to release.
  return canvas.toDataURL('image/jpeg', 0.85);
}

async function loadImage(photo: PhotoUri): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = photo;
  await image.decode();
  return image;
}

/** The whole image, as large as fits in the middle of the box. */
function drawInside(context: CanvasRenderingContext2D, image: HTMLImageElement, box: Box) {
  const scale = Math.min(
    (box.width - 2 * GAP) / image.naturalWidth,
    (box.height - 2 * GAP) / image.naturalHeight,
  );
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(
    image,
    box.x + (box.width - width) / 2,
    box.y + (box.height - height) / 2,
    width,
    height,
  );
}

/** The canvas as a temporary picture: a PNG, unless `type` says otherwise. */
export function canvasUri(
  canvas: HTMLCanvasElement,
  type?: 'image/jpeg',
  quality?: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('The canvas gave no picture')),
      type,
      quality,
    );
  });
}

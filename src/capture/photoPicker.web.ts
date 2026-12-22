import type { Picked, PickedPhoto } from './photoPicker';

/**
 * Names HEIC by its file endings too: a browser on Windows may not know that it is a picture. Expo's
 * web picker doesn't, and it refuses everything picked together with a file of an unknown type.
 */
const PICTURES = 'image/*,.heic,.heif';

/** A computer has no camera to open, so its browser lets the person choose a file instead. */
export function photoFromCamera(): Promise<Picked<PickedPhoto>> {
  return pickFiles((input) => input.setAttribute('capture', 'environment'));
}

export function photosFromLibrary(options: {
  readonly multiple: boolean;
}): Promise<Picked<PickedPhoto>> {
  return pickFiles((input) => {
    input.multiple = options.multiple;
  });
}

function pickFiles(setUp: (input: HTMLInputElement) => void): Promise<Picked<PickedPhoto>> {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = PICTURES;
  input.style.display = 'none';
  setUp(input);
  // Safari can lose the events of an input that is not in the page.
  document.body.append(input);
  return new Promise<Picked<PickedPhoto>>((resolve) => {
    input.addEventListener('cancel', () => resolve({ canceled: true }));
    input.addEventListener('change', () => {
      const assets = Array.from(input.files ?? [], (file) => ({ uri: URL.createObjectURL(file) }));
      resolve(assets.length > 0 ? { canceled: false, assets } : { canceled: true });
    });
    input.click();
  }).finally(() => input.remove());
}

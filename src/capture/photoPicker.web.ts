import type { Picked, PickedPhoto } from './photoPicker';

/**
 * Names HEIC by its file endings too: a browser on Windows may not know that it is a picture. Expo's
 * web picker doesn't, and it refuses everything picked together with a file of an unknown type.
 */
const PICTURES = 'image/*,.heic,.heif';

/** A computer has no camera to open, so its browser lets the person choose a file instead. */
export function photoFromCamera(): Promise<Picked<PickedPhoto>> {
  return pickFiles({ capture: 'environment' });
}

export function photosFromLibrary(options: {
  readonly multiple: boolean;
}): Promise<Picked<PickedPhoto>> {
  return pickFiles(options);
}

function pickFiles(
  options: Partial<Pick<HTMLInputElement, 'capture' | 'multiple'>>,
): Promise<Picked<PickedPhoto>> {
  const input = document.createElement('input');
  Object.assign(input, { type: 'file', accept: PICTURES, ...options });
  input.style.display = 'none';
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

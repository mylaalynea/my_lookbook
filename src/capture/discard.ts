import { File } from 'expo-file-system';

/** Deletes a temporary file. One that won't go is no reason to lose the photo made from it. */
export function discard(uri: string): void {
  try {
    new File(uri).delete();
  } catch (error) {
    console.warn('Could not delete a temporary file', error);
  }
}

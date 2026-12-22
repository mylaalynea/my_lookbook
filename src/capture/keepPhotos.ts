import type { PhotoId, PhotoUri } from '../photos/photo';
import { savePhoto } from '../photos/photoStore';
import { discard } from './discard';

/**
 * Saves captured photos, gives their ids in the same order, and discards the temporary pictures. It
 * does so also when one can't be saved: then it rejects, and the person has to capture them again.
 */
export async function keepPhotos(captured: readonly PhotoUri[]): Promise<PhotoId[]> {
  const saves = captured.map(savePhoto);
  // Every copy has to end before its original may go, even once another has failed.
  await Promise.allSettled(saves);
  captured.forEach(discard);
  return Promise.all(saves);
}

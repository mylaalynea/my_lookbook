import type { PhotoUri } from '../photos/photo';
import { savePhoto } from '../photos/photoStore';
import { personStore } from './person';

/** Keeps the stills from a new video, in filming order, in place of the last one's. */
export async function savePerson(stills: readonly PhotoUri[]): Promise<void> {
  if (stills.length === 0) throw new Error('A person needs at least one still to be dressed');
  const stillIds = await Promise.all(stills.map(savePhoto));
  personStore.put({ id: 'me', stillIds, filmedAt: Date.now() });
}

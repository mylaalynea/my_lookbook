import type { PhotoUri } from '../photos/photo';
import { savePhoto } from '../photos/photoStore';
import { personStore } from './person';

/**
 * Keeps the stills from a new video, in filming order, in place of the last one's. A video can take
 * long to read, so one filmed later may be here already: then that one stays.
 */
export async function savePerson(stills: readonly PhotoUri[], filmedAt: number): Promise<void> {
  if (stills.length === 0) throw new Error('A person needs at least one still to be dressed');
  const stillIds = await Promise.all(stills.map(savePhoto));
  const current = personStore.get('me');
  if (current && current.filmedAt > filmedAt) return;
  personStore.put({ id: 'me', stillIds, filmedAt });
}

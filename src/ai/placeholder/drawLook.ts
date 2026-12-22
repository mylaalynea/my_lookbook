import type { PhotoUri } from '../../photos/photo';
import type { Mood } from '../contract';

export interface LookDrawing {
  readonly person: PhotoUri;
  readonly garments: readonly PhotoUri[];
  readonly mood: Mood;
}

/** iOS has no canvas, so there the look is the person as filmed. Web draws the garments too. */
export async function drawLook({ person }: LookDrawing): Promise<PhotoUri> {
  return person;
}

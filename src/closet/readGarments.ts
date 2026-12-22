import { uuid } from 'expo';

import { describeGarment } from '../ai/ai';
import { keepPhotos } from '../capture/keepPhotos';
import { singleFlight } from '../jobs/singleFlight';
import type { PhotoUri } from '../photos/photo';
import { locatePhoto } from '../photos/photoStore';
import type { RecordOf } from '../records/recordStore';
import { garmentStore, oldestFirst, type Garment, type GarmentReading } from './garment';

/** Settles once the garments are in the closet. The AI goes on reading them after that. */
export async function addGarments(photos: readonly PhotoUri[]): Promise<void> {
  const photoIds = await keepPhotos(photos);
  const lastAddedAt = Math.max(0, ...garmentStore.all().map((garment) => garment.addedAt));
  // After every garment already there, even one added in this same millisecond.
  const firstAddedAt = Math.max(Date.now(), lastAddedAt + 1);
  photoIds.forEach((photoId, index) =>
    garmentStore.put({
      id: uuid.v4(),
      photoId,
      addedAt: firstAddedAt + index,
      reading: { status: 'waiting' },
    }),
  );
  void readGarments();
}

/**
 * Has the AI describe every garment it hasn't read yet, those it failed on included. Settles when
 * all are done; one that can't be read is marked `failed`, and doesn't reject.
 */
export async function readGarments(): Promise<void> {
  await readThose(({ reading }) => reading.status !== 'read');
}

/** Goes on with the reading that was under way when the app last closed. Retries no failed one. */
export async function resumeReading(): Promise<void> {
  await readThose(({ reading }) => reading.status === 'waiting');
}

async function readThose(isMeant: (garment: RecordOf<Garment>) => boolean): Promise<void> {
  const garments = garmentStore.all().filter(isMeant).sort(oldestFirst);
  await Promise.all(
    garments.map((garment) => singleFlight(garment.id, () => readGarment(garment))),
  );
}

/** Every garment the AI has read, as it is sent to the AI again, oldest first. */
export async function loadReadGarments() {
  const read = garmentStore
    .all()
    .filter((garment) => garment.reading.status === 'read')
    .sort(oldestFirst);
  return Promise.all(read.map((garment) => loadGarment(garment.id)));
}

/** One garment, as it is sent to the AI again. Rejects when the AI hasn't read it. */
export async function loadGarment(id: string) {
  const garment = garmentStore.get(id);
  if (garment?.reading.status !== 'read') throw new Error(`Garment ${id} has not been read`);
  const { description } = garment.reading;
  return { id, photo: await locatePhoto(garment.photoId), description };
}

async function readGarment({ id, photoId }: RecordOf<Garment>): Promise<void> {
  try {
    const description = await describeGarment({ jobId: id, photo: await locatePhoto(photoId) });
    setReading(id, { status: 'read', description });
  } catch (error) {
    console.error(`Could not read garment ${id}`, error);
    setReading(id, { status: 'failed' });
  }
}

function setReading(id: string, reading: GarmentReading) {
  garmentStore.update(id, (garment) => ({ ...garment, reading }));
}

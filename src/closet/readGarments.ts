import { uuid } from 'expo';

import { describeGarment } from '../ai/ai';
import { keepPhotos } from '../capture/keepPhotos';
import { singleFlight } from '../jobs/singleFlight';
import type { PhotoUri } from '../photos/photo';
import { locatePhoto } from '../photos/photoStore';
import type { RecordOf } from '../records/recordStore';
import { closetNow, garmentStore, isInCloset, type Garment, type GarmentReading } from './garment';

let lastReserved = 0;

/**
 * An `addedAt` for each of this many garments still to be added, in order. They come after every
 * garment already there and every one still on its way.
 */
export function reserveAddedAt(count: number): number[] {
  const lastAddedAt = Math.max(0, ...garmentStore.all().map((garment) => garment.addedAt));
  // They can be ahead of the clock: several share a millisecond.
  const first = Math.max(Date.now(), lastAddedAt + 1, lastReserved + 1);
  lastReserved = first + count - 1;
  return Array.from({ length: count }, (_, index) => first + index);
}

/** Settles once the garment is in the closet. The AI goes on reading it after that. */
export async function addGarment(photo: PhotoUri, addedAt: number): Promise<void> {
  const [photoId] = await keepPhotos([photo]);
  void startReading([putUnread({ photoId: photoId!, addedAt })]);
}

/**
 * Puts a garment with the new photo in the old one's place. The old one stays as it was for the
 * looks made with it. Settles as `addGarment` does.
 */
export async function retakeGarment(id: string, photo: PhotoUri): Promise<void> {
  const [photoId] = await keepPhotos([photo]);
  const { addedAt } = getGarment(id);
  removeGarment(id);
  try {
    putUnread({ photoId: photoId!, addedAt });
  } catch (error) {
    // The device is full. The old one came from there, so it still fits.
    setRemovedAt(id, null);
    throw error;
  }
  void readGarments();
}

/** Takes a garment out of the closet: no new look uses it. Looks made with it still show it. */
export function removeGarment(id: string): void {
  setRemovedAt(id, Date.now());
}

function setRemovedAt(id: string, removedAt: number | null): void {
  garmentStore.update(id, (garment) => ({ ...garment, removedAt }));
}

function getGarment(id: string): RecordOf<Garment> {
  const garment = garmentStore.get(id);
  if (!garment) throw new Error(`There is no garment ${id}`);
  return garment;
}

function putUnread(garment: Pick<Garment, 'photoId' | 'addedAt'>): RecordOf<Garment> {
  const unread: RecordOf<Garment> = {
    ...garment,
    id: uuid.v4(),
    reading: { status: 'waiting' },
    removedAt: null,
  };
  garmentStore.put(unread);
  return unread;
}

/**
 * Has the AI describe every garment in the closet it hasn't read yet, those it failed on included.
 * Settles when all are done; one that can't be read is marked `failed`, and doesn't reject.
 */
export async function readGarments(): Promise<void> {
  await readThose(({ reading }) => reading.status !== 'read');
}

/** Goes on with the reading that was under way when the app last closed. Retries no failed one. */
export async function resumeReading(): Promise<void> {
  await readThose(({ reading }) => reading.status === 'waiting');
}

async function readThose(isMeant: (garment: RecordOf<Garment>) => boolean): Promise<void> {
  await startReading(closetNow().filter(isMeant));
}

async function startReading(garments: readonly RecordOf<Garment>[]): Promise<void> {
  await Promise.all(
    garments.map((garment) => singleFlight(garment.id, () => readGarment(garment))),
  );
}

/** Every garment in the closet the AI has read, as it is sent to the AI again, oldest first. */
export async function loadReadGarments() {
  const read = closetNow().filter((garment) => garment.reading.status === 'read');
  return Promise.all(read.map((garment) => loadGarment(garment.id)));
}

/**
 * One garment, removed or not, in the form the AI takes. Rejects when the AI hasn't read it. Ask
 * `isInCloset` before sending it.
 */
export async function loadGarment(id: string) {
  const garment = getGarment(id);
  if (garment.reading.status !== 'read') throw new Error(`Garment ${id} has not been read`);
  const { description } = garment.reading;
  return { id, photo: await locatePhoto(garment.photoId), description };
}

async function readGarment({ id, photoId }: RecordOf<Garment>): Promise<void> {
  try {
    const photo = await locatePhoto(photoId);
    if (!isInCloset(id)) return;
    const description = await describeGarment({ jobId: id, photo });
    setReading(id, { status: 'read', description });
  } catch (error) {
    console.error(`Could not read garment ${id}`, error);
    setReading(id, { status: 'failed' });
  }
}

function setReading(id: string, reading: GarmentReading) {
  garmentStore.update(id, (garment) => ({ ...garment, reading }));
}

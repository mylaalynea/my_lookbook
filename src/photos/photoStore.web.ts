import { uuid } from 'expo';

import type { PhotoId, PhotoUri } from './photo';

const DATABASE = 'my-lookbook';
const PHOTOS = 'photos';

/** Copies the picture in, so the original may disappear. */
export async function savePhoto(from: PhotoUri): Promise<PhotoId> {
  const picture = await (await fetch(from)).blob();
  const id: PhotoId = uuid.v4();
  await inPhotos('readwrite', (photos) => photos.put(picture, id));
  return id;
}

// An object URL keeps its picture in memory until the page closes, so each photo gets only one.
const located = new Map<PhotoId, Promise<PhotoUri>>();

/** Rejects when there is no such photo. The address stays good until the page closes. */
export function locatePhoto(id: PhotoId): Promise<PhotoUri> {
  let uri = located.get(id);
  if (!uri) {
    uri = createPhotoUrl(id);
    located.set(id, uri);
    // A failure isn't kept: the next call looks again.
    uri.catch(() => located.delete(id));
  }
  return uri;
}

async function createPhotoUrl(id: PhotoId): Promise<PhotoUri> {
  const picture = await inPhotos<Blob | undefined>('readonly', (photos) => photos.get(id));
  if (!picture) throw new Error(`No photo ${id} on this device`);
  return URL.createObjectURL(picture);
}

/** Runs one request on the stored photos, and settles once its transaction has. */
async function inPhotos<T>(
  mode: IDBTransactionMode,
  request: (photos: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(PHOTOS, mode);
      const running = request(transaction.objectStore(PHOTOS));
      transaction.oncomplete = () => resolve(running.result);
      // A full disk aborts the transaction without an error on the request.
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(DATABASE, 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(PHOTOS);
    opening.onsuccess = () => resolve(opening.result);
    opening.onerror = () => reject(opening.error);
  });
}

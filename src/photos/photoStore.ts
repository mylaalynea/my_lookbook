import { uuid } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';

import type { PhotoId, PhotoUri } from './photo';

const folder = new Directory(Paths.document, 'photos');

/** Copies the picture in, so the original may disappear. */
export async function savePhoto(from: PhotoUri): Promise<PhotoId> {
  const id: PhotoId = uuid.v4();
  folder.create({ idempotent: true });
  const file = new File(folder, id);
  if (from.startsWith('data:')) {
    await file.write(base64Of(from), { encoding: 'base64' });
  } else {
    await new File(from).copy(file);
  }
  return id;
}

/** Rejects when there is no such photo. The address stays good until the app closes. */
export async function locatePhoto(id: PhotoId): Promise<PhotoUri> {
  const file = new File(folder, id);
  if (!file.exists) throw new Error(`No photo ${id} on this device`);
  return file.uri;
}

function base64Of(dataUri: string): string {
  const comma = dataUri.indexOf(',');
  const header = dataUri.slice(0, comma);
  if (!header.endsWith(';base64')) throw new Error(`Not a base64 picture: ${header}`);
  return dataUri.slice(comma + 1);
}

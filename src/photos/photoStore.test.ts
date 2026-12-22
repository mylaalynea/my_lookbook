import 'fake-indexeddb/auto';

import { runInThisContext } from 'node:vm';

import { beforeAll, describe, expect, it, jest } from '@jest/globals';
import * as expo from 'expo';
import * as files from 'expo-file-system';

import type { PhotoUri } from './photo';

const { File, Paths } = files;

type PhotoStore = typeof import('./photoStore');

// Bytes that are not valid text, so a store that treats a picture as text fails.
const PICTURE = [0xff, 0xd8, 0x00, 0x80, 0xff, 0xd9];
const DATA_URI = `data:image/jpeg;base64,${Buffer.from(PICTURE).toString('base64')}`;

/** Loads the module anew, as a relaunch does. What it saved on the device stays. */
function launch(path: string): PhotoStore {
  jest.resetModules();
  // Expo's stand-in for the device's files keeps them in its own module, so launches share it.
  jest.doMock('expo-file-system', () => files);
  // Loading Expo again would undo the web set-up below.
  jest.doMock('expo', () => expo);
  return jest.requireActual<PhotoStore>(path);
}

function itKeepsPhotos(path: string, read: (uri: PhotoUri) => Promise<number[]>) {
  it('finds a saved photo again after a fresh start', async () => {
    const id = await launch(path).savePhoto(DATA_URI);
    expect(await read(await launch(path).locatePhoto(id))).toEqual(PICTURE);
  });

  it('gives each photo its own id', async () => {
    const { savePhoto } = launch(path);
    expect(await savePhoto(DATA_URI)).not.toBe(await savePhoto(DATA_URI));
  });

  it('rejects an unknown id', async () => {
    await expect(launch(path).locatePhoto('unknown')).rejects.toThrow('No photo unknown');
  });
}

describe('on iOS', () => {
  const path = './photoStore';
  const read = async (uri: PhotoUri) => [...(await new File(uri).bytes())];

  itKeepsPhotos(path, read);

  it('keeps its own copy of a file', async () => {
    const original = new File(Paths.cache, 'from-camera.jpg');
    original.writeSync(Uint8Array.from(PICTURE));
    const { savePhoto, locatePhoto } = launch(path);
    const id = await savePhoto(original.uri);
    original.delete();
    expect(await read(await locatePhoto(id))).toEqual(PICTURE);
  });

  it('rejects a data URI it would misread', async () => {
    await expect(launch(path).savePhoto('data:image/svg+xml,<svg/>')).rejects.toThrow('base64');
  });
});

describe('on web', () => {
  const path = './photoStore.web';
  const read = async (uri: PhotoUri) => [...new Uint8Array(await (await fetch(uri)).arrayBuffer())];

  beforeAll(() => {
    // Expo puts its own versions of these in every test, and they can't handle a Blob without a
    // device. Node's can, as a browser's do.
    globalThis.fetch = runInThisContext('fetch');
    globalThis.structuredClone = runInThisContext('structuredClone');
    URL.createObjectURL = runInThisContext('URL.createObjectURL');
    URL.revokeObjectURL = runInThisContext('URL.revokeObjectURL');
  });

  itKeepsPhotos(path, read);

  it('keeps its own copy of an object URL', async () => {
    const original = URL.createObjectURL(new Blob([Uint8Array.from(PICTURE)]));
    const { savePhoto, locatePhoto } = launch(path);
    const id = await savePhoto(original);
    URL.revokeObjectURL(original);
    expect(await read(await locatePhoto(id))).toEqual(PICTURE);
  });

  it('makes one object URL per photo', async () => {
    const { savePhoto, locatePhoto } = launch(path);
    const id = await savePhoto(DATA_URI);
    const [first, second] = await Promise.all([locatePhoto(id), locatePhoto(id)]);
    expect(second).toBe(first);
    expect(await locatePhoto(id)).toBe(first);
  });

  it('looks again after a failed lookup', async () => {
    const { savePhoto, locatePhoto } = launch(path);
    const id = await savePhoto(DATA_URI);
    jest.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new Error('Storage is busy');
    });
    await expect(locatePhoto(id)).rejects.toThrow('busy');
    expect(await read(await locatePhoto(id))).toEqual(PICTURE);
  });
});

import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { DescribeGarment } from '../ai/contract';
import { closetNow, garmentStore } from './garment';
import {
  addGarment,
  loadGarment,
  loadReadGarments,
  reserveAddedAt,
  readGarments,
  removeGarment,
  resumeReading,
  retakeGarment,
} from './readGarments';

const mockDescribe = jest.fn<DescribeGarment>();
const mockLocate = jest.fn<(id: string) => Promise<string>>();

jest.mock('../ai/ai', () => ({
  describeGarment: (...job: Parameters<DescribeGarment>) => mockDescribe(...job),
}));
jest.mock('../photos/photoStore', () => ({
  savePhoto: async (from: string) => {
    if (from === 'unsavable') throw new Error('disk full');
    return `kept ${from}`;
  },
  locatePhoto: (id: string) => mockLocate(id),
}));

const top = { kind: 'top', summary: 'white shirt' } as const;
const addGarments = async (photos: string[]) => {
  const addedAt = reserveAddedAt(photos.length);
  await Promise.all(photos.map((photo, index) => addGarment(photo, addedAt[index]!)));
};
const statuses = () => closetNow().map((garment) => garment.reading.status);

beforeEach(() => {
  localStorage.clear();
  mockDescribe.mockReset().mockResolvedValue(top);
  mockLocate.mockReset().mockImplementation(async (id) => `located ${id}`);
  jest.spyOn(console, 'error').mockReset();
});

describe('addGarment', () => {
  it('puts the photos in the closet in order, then has each one read', async () => {
    const answer = Promise.withResolvers<typeof top>();
    mockDescribe.mockReturnValue(answer.promise);
    await addGarments(['a', 'b', 'c']);
    expect(closetNow().map((garment) => garment.photoId)).toEqual(['kept a', 'kept b', 'kept c']);
    expect(statuses()).toEqual(['waiting', 'waiting', 'waiting']);

    answer.resolve(top);
    await readGarments();
    expect(closetNow().map((garment) => garment.reading)).toEqual(
      Array(3).fill({ status: 'read', description: top }),
    );
    expect(mockDescribe.mock.calls).toEqual(
      closetNow().map(({ id, photoId }) => [{ jobId: id, photo: `located ${photoId}` }]),
    );
  });
});

describe('adding twice at the same moment', () => {
  it('keeps the closet in the order of adding', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1000);
    await addGarments(['a', 'b', 'c']);
    await addGarments(['d', 'e']);
    jest.mocked(Date.now).mockRestore();
    expect(closetNow().map((garment) => garment.photoId)).toEqual(
      ['a', 'b', 'c', 'd', 'e'].map((photo) => `kept ${photo}`),
    );
    expect(new Set(closetNow().map((garment) => garment.addedAt)).size).toBe(5);
  });
});

describe('reserveAddedAt', () => {
  it('counts garments that are still on their way', () => {
    jest.spyOn(Date, 'now').mockReturnValue(Date.now());
    const first = reserveAddedAt(3);
    const second = reserveAddedAt(2);
    jest.mocked(Date.now).mockRestore();
    expect(second[0]).toBeGreaterThan(first[2]!);
  });
});

describe('readGarments', () => {
  it('marks a garment that can not be read, and tries only that one again', async () => {
    mockDescribe.mockRejectedValueOnce(new Error('too dark'));
    await addGarments(['dark', 'fine']);
    await new Promise((resolve) => setImmediate(resolve));
    expect(statuses()).toEqual(['failed', 'read']);
    expect(console.error).toHaveBeenCalledTimes(1);

    mockDescribe.mockClear();
    await readGarments();
    expect(statuses()).toEqual(['read', 'read']);
    expect(mockDescribe.mock.calls.map(([job]) => job.jobId)).toEqual([closetNow()[0]!.id]);
  });
});

describe('resumeReading', () => {
  it('reads what was still waiting, and leaves a failed garment alone', async () => {
    const garment = { photoId: 'p', addedAt: 1, removedAt: null };
    garmentStore.put({ ...garment, id: 'waiting', reading: { status: 'waiting' } });
    garmentStore.put({ ...garment, id: 'failed', reading: { status: 'failed' } });
    await resumeReading();
    expect(mockDescribe.mock.calls.map(([job]) => job.jobId)).toEqual(['waiting']);
    expect(garmentStore.get('waiting')?.reading.status).toBe('read');
  });
});

describe('removeGarment', () => {
  it('never offers the garment to the AI again, and still loads it for looks made with it', async () => {
    await addGarments(['a', 'b']);
    await readGarments();
    const [removed, kept] = closetNow();
    removeGarment(removed!.id);
    expect((await loadReadGarments()).map((garment) => garment.id)).toEqual([kept!.id]);
    expect(await loadGarment(removed!.id)).toEqual({
      id: removed!.id,
      photo: 'located kept a',
      description: top,
    });
  });

  it('keeps the garment from the AI also while its photo is loading', async () => {
    const photo = Promise.withResolvers<string>();
    mockLocate.mockReturnValue(photo.promise);
    await addGarments(['a']);
    removeGarment(closetNow()[0]!.id);
    photo.resolve('located kept a');
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockDescribe).not.toHaveBeenCalled();
  });

  it('leaves the garment unread when the AI had not got to it', async () => {
    mockDescribe.mockRejectedValueOnce(new Error('too dark'));
    await addGarments(['dark']);
    await readGarments();
    removeGarment(closetNow()[0]!.id);
    mockDescribe.mockClear();
    await readGarments();
    expect(mockDescribe).not.toHaveBeenCalled();
  });

  it('keeps clothes saved before anything could be removed', async () => {
    const reading = { status: 'read', description: top };
    const old = { id: 'old', photoId: 'p', addedAt: 1, reading };
    localStorage.setItem('Garment/old', JSON.stringify(old));
    expect((await loadReadGarments()).map((garment) => garment.id)).toEqual(['old']);
  });
});

describe('retakeGarment', () => {
  it('puts a new garment in the place of the old one, and has it read', async () => {
    await addGarments(['a', 'b', 'c']);
    await readGarments();
    const [, old] = closetNow();
    mockDescribe.mockClear();
    await retakeGarment(old!.id, 'better');
    await readGarments();
    expect(closetNow().map((garment) => garment.photoId)).toEqual([
      'kept a',
      'kept better',
      'kept c',
    ]);
    expect(statuses()).toEqual(['read', 'read', 'read']);
    expect(mockDescribe.mock.calls.map(([job]) => job.jobId)).toEqual([closetNow()[1]!.id]);
    expect(garmentStore.get(old!.id)?.photoId).toBe('kept b');
  });

  it('keeps the old garment when there is no room for the new one', async () => {
    await addGarments(['a']);
    const full = jest.spyOn(garmentStore, 'put').mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    await expect(retakeGarment(closetNow()[0]!.id, 'better')).rejects.toThrow('disk full');
    full.mockRestore();
    expect(closetNow().map((garment) => garment.photoId)).toEqual(['kept a']);
  });

  it('adds nothing when the old garment can not be removed', async () => {
    await addGarments(['a']);
    await readGarments();
    const full = jest.spyOn(garmentStore, 'update').mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    await expect(retakeGarment(closetNow()[0]!.id, 'better')).rejects.toThrow('disk full');
    full.mockRestore();
    expect(closetNow().map((garment) => garment.photoId)).toEqual(['kept a']);
  });

  it('keeps the old garment when the new photo can not be saved', async () => {
    await addGarments(['a']);
    await expect(retakeGarment(closetNow()[0]!.id, 'unsavable')).rejects.toThrow('disk full');
    expect(closetNow().map((garment) => garment.photoId)).toEqual(['kept a']);
  });
});

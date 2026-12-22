import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { DescribeGarment } from '../ai/contract';
import { garmentStore, oldestFirst } from './garment';
import { addGarments, readGarments, resumeReading } from './readGarments';

const mockDescribe = jest.fn<DescribeGarment>();

jest.mock('../ai/ai', () => ({
  describeGarment: (...job: Parameters<DescribeGarment>) => mockDescribe(...job),
}));
jest.mock('../photos/photoStore', () => ({
  savePhoto: async (from: string) => `kept ${from}`,
  locatePhoto: async (id: string) => `located ${id}`,
}));

const top = { kind: 'top', summary: 'white shirt' } as const;
const closet = () => garmentStore.all().sort(oldestFirst);
const statuses = () => closet().map((garment) => garment.reading.status);

beforeEach(() => {
  localStorage.clear();
  mockDescribe.mockReset().mockResolvedValue(top);
  jest.spyOn(console, 'error').mockReset();
});

describe('addGarments', () => {
  it('puts the photos in the closet in order, then has each one read', async () => {
    await addGarments(['a', 'b', 'c']);
    expect(closet().map((garment) => garment.photoId)).toEqual(['kept a', 'kept b', 'kept c']);
    expect(statuses()).toEqual(['waiting', 'waiting', 'waiting']);

    await readGarments();
    expect(closet().map((garment) => garment.reading)).toEqual(
      Array(3).fill({ status: 'read', description: top }),
    );
    expect(mockDescribe.mock.calls).toEqual(
      closet().map(({ id, photoId }) => [{ jobId: id, photo: `located ${photoId}` }]),
    );
  });
});

describe('adding twice at the same moment', () => {
  it('keeps the closet in the order of adding', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1000);
    await addGarments(['a', 'b', 'c']);
    await addGarments(['d', 'e']);
    jest.mocked(Date.now).mockRestore();
    expect(closet().map((garment) => garment.photoId)).toEqual(
      ['a', 'b', 'c', 'd', 'e'].map((photo) => `kept ${photo}`),
    );
    expect(new Set(closet().map((garment) => garment.addedAt)).size).toBe(5);
  });
});

describe('readGarments', () => {
  it('marks a garment that can not be read, and tries only that one again', async () => {
    mockDescribe.mockRejectedValueOnce(new Error('too dark'));
    await addGarments(['dark', 'fine']);
    await readGarments();
    expect(statuses()).toEqual(['failed', 'read']);
    expect(console.error).toHaveBeenCalledTimes(1);

    mockDescribe.mockClear();
    await readGarments();
    expect(statuses()).toEqual(['read', 'read']);
    expect(mockDescribe.mock.calls.map(([job]) => job.jobId)).toEqual([closet()[0]!.id]);
  });
});

describe('resumeReading', () => {
  it('reads what was still waiting, and leaves a failed garment alone', async () => {
    const garment = { photoId: 'p', addedAt: 1 };
    garmentStore.put({ ...garment, id: 'waiting', reading: { status: 'waiting' } });
    garmentStore.put({ ...garment, id: 'failed', reading: { status: 'failed' } });
    await resumeReading();
    expect(mockDescribe.mock.calls.map(([job]) => job.jobId)).toEqual(['waiting']);
    expect(garmentStore.get('waiting')?.reading.status).toBe('read');
  });
});

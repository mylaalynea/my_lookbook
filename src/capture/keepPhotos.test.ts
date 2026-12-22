import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { savePhoto } from '../photos/photoStore';
import { discard } from './discard';
import { keepPhotos } from './keepPhotos';

jest.mock('../photos/photoStore', () => ({ savePhoto: jest.fn() }));
jest.mock('./discard', () => ({ discard: jest.fn() }));

const discarded = () => jest.mocked(discard).mock.calls.map(([uri]) => uri);

beforeEach(() => {
  jest.mocked(discard).mockReset();
  jest.mocked(savePhoto).mockReset();
});

describe('keepPhotos', () => {
  it('saves the photos in order, then discards the temporary pictures', async () => {
    jest.mocked(savePhoto).mockImplementation(async (from) => {
      expect(discarded()).toEqual([]);
      return `kept ${from}`;
    });
    expect(await keepPhotos(['a', 'b'])).toEqual(['kept a', 'kept b']);
    expect(discarded()).toEqual(['a', 'b']);
  });

  it('discards them all when one can not be saved, once the others are done', async () => {
    const slow = Promise.withResolvers<string>();
    jest.mocked(savePhoto).mockRejectedValueOnce(new Error('disk full'));
    jest.mocked(savePhoto).mockReturnValueOnce(slow.promise);
    const kept = expect(keepPhotos(['a', 'b'])).rejects.toThrow('disk full');
    await new Promise((resolve) => setImmediate(resolve));
    expect(discarded()).toEqual([]);
    slow.resolve('kept b');
    await kept;
    expect(discarded()).toEqual(['a', 'b']);
  });
});

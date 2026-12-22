import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { personStore } from './person';
import { savePerson } from './savePerson';

jest.mock('../photos/photoStore', () => ({ savePhoto: async (from: string) => `kept ${from}` }));

beforeEach(() => localStorage.clear());

describe('savePerson', () => {
  it('keeps the stills in filming order, in place of the last video', async () => {
    await savePerson(['old']);
    await savePerson(['1', '2', '3']);
    expect(personStore.all()).toEqual([
      { id: 'me', stillIds: ['kept 1', 'kept 2', 'kept 3'], filmedAt: expect.any(Number) },
    ]);
  });

  it('rejects a video with no stills and keeps the person', async () => {
    await savePerson(['1']);
    await expect(savePerson([])).rejects.toThrow('at least one still');
    expect(personStore.get('me')?.stillIds).toEqual(['kept 1']);
  });
});

import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { personStore } from './person';
import { savePerson } from './savePerson';

jest.mock('../photos/photoStore', () => ({ savePhoto: async (from: string) => `kept ${from}` }));

beforeEach(() => localStorage.clear());

describe('savePerson', () => {
  it('keeps the stills in filming order, in place of the last video', async () => {
    await savePerson(['old'], 1);
    await savePerson(['1', '2', '3'], 2);
    expect(personStore.all()).toEqual([
      { id: 'me', stillIds: ['kept 1', 'kept 2', 'kept 3'], filmedAt: 2 },
    ]);
  });

  it('keeps the video filmed last, even when an earlier one is read after it', async () => {
    await savePerson(['later'], 2);
    await savePerson(['earlier'], 1);
    expect(personStore.get('me')?.stillIds).toEqual(['kept later']);
  });

  it('rejects a video with no stills and keeps the person', async () => {
    await savePerson(['1'], 1);
    await expect(savePerson([], 2)).rejects.toThrow('at least one still');
    expect(personStore.get('me')?.stillIds).toEqual(['kept 1']);
  });
});

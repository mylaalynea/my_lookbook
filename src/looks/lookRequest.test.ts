import { describe, expect, it } from '@jest/globals';

import { picturesOf, savedPhotoId } from './lookRequest';
import { chosenRequest } from './testing/chosenRequest';

const ready = { status: 'ready', photoId: 'p' } as const;

describe('savedPhotoId', () => {
  it('is the picture of the look the person saved', () => {
    const request = chosenRequest({ savedMood: 'bolder', pictures: { bolder: ready } });
    expect(savedPhotoId(request)).toBe('p');
  });

  it('is undefined until a look is saved', () => {
    expect(savedPhotoId(chosenRequest({ pictures: { bolder: ready } }))).toBeUndefined();
  });

  it('is undefined while the saved look has no picture', () => {
    const request = chosenRequest({ savedMood: 'bolder', pictures: { safe: ready } });
    expect(savedPhotoId(request)).toBeUndefined();
  });
});

describe('picturesOf', () => {
  it.each([
    ['choosing', 'developing'],
    ['failed', 'failed'],
  ] as const)('gives every look the same while outfits are %s', (status, picture) => {
    expect(picturesOf({ status })).toEqual({
      safe: { status: picture },
      bolder: { status: picture },
      adventurous: { status: picture },
    });
  });
});

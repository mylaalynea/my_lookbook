import { describe, expect, it } from '@jest/globals';

import { savedPhotoId } from './lookRequest';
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

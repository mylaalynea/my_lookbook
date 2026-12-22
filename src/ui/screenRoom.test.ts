import { describe, expect, it } from '@jest/globals';

import { screenRoom } from './screenRoom';

const web = { top: 0, bottom: 0 };

describe('screenRoom', () => {
  it('leaves the drawn margins at the drawn height', () => {
    expect(screenRoom(852, web)).toEqual({ top: 56, footerMargin: 30, belowPage: 0, content: 682 });
  });

  it('takes from the margins first in a short window, down to a limit', () => {
    expect(screenRoom(600, web)).toMatchObject({ top: 22, footerMargin: 12, content: 482 });
    expect(screenRoom(400, web)).toMatchObject({ top: 22, footerMargin: 12, content: 282 });
  });

  it('never goes under the safe areas', () => {
    expect(screenRoom(600, { top: 59, bottom: 34 })).toMatchObject({ top: 59, footerMargin: 34 });
  });

  it('ends the page at the tallest iPhone in a taller window', () => {
    expect(screenRoom(956, web).belowPage).toBe(0);
    expect(screenRoom(1440, web)).toMatchObject({
      belowPage: 484,
      content: screenRoom(956, web).content,
    });
  });
});

import { describe, expect, it, jest } from '@jest/globals';

import { singleFlight } from './singleFlight';

describe('singleFlight', () => {
  it('runs a job once while it is under way, and again once it has ended', async () => {
    let finish = () => {};
    const run = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const first = singleFlight('a', run);
    expect(singleFlight('a', run)).toBe(first);
    expect(run).toHaveBeenCalledTimes(1);
    finish();
    await first;
    const second = singleFlight('a', run);
    expect(run).toHaveBeenCalledTimes(2);
    finish();
    await second;
  });

  it('keeps different keys apart', async () => {
    const run = jest.fn(async () => {});
    await Promise.all([singleFlight('a', run), singleFlight('b', run)]);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('passes on a rejection, then runs again', async () => {
    const fail = async () => {
      throw new Error('broken');
    };
    await expect(singleFlight('a', fail)).rejects.toThrow('broken');
    await expect(singleFlight('a', async () => {})).resolves.toBeUndefined();
  });
});

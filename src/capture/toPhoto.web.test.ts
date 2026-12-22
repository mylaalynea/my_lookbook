import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { discard } from './discard';
import { toPhoto } from './toPhoto.web';

jest.mock('./discard', () => ({ discard: jest.fn() }));

/** Answers when the test says so. Which file it runs doesn't show here. */
class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage?: (event: { data: unknown }) => void;
  onerror?: (event: { message: string }) => void;
  asked: string[] = [];
  terminate = jest.fn();
  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(uri: string) {
    this.asked.push(uri);
  }
}

const settle = () => new Promise((resolve) => setImmediate(resolve));
const photo = { photo: 'jpeg' };

beforeEach(() => {
  FakeWorker.all = [];
  jest.mocked(discard).mockReset();
  Object.assign(globalThis, { Worker: FakeWorker });
  Object.defineProperty(globalThis, 'navigator', {
    value: { hardwareConcurrency: 3 },
    configurable: true,
  });
  jest.spyOn(URL, 'createObjectURL').mockImplementation((made) => `blob:${String(made)}`);
});

describe('toPhoto on web', () => {
  it('leaves one core free, gives a worker the next photo, and ends it after the last', async () => {
    const photos = ['a', 'b', 'c'].map(toPhoto);
    const [first, second] = FakeWorker.all;
    expect(FakeWorker.all).toHaveLength(2);
    first!.onmessage!({ data: photo });
    await settle();
    expect(first!.asked).toEqual(['a', 'c']);
    first!.onmessage!({ data: photo });
    second!.onmessage!({ data: photo });
    expect(await Promise.all(photos)).toEqual(['blob:jpeg', 'blob:jpeg', 'blob:jpeg']);
    await settle();
    expect(FakeWorker.all.every(({ terminate }) => terminate.mock.calls.length === 1)).toBe(true);
    expect(jest.mocked(discard).mock.calls.flat().sort()).toEqual(['a', 'b', 'c']);
  });

  it('sends a HEIC photo on to the converter', async () => {
    const made = toPhoto('a');
    FakeWorker.all[0]!.onmessage!({ data: { isHeic: true } });
    await settle();
    expect(FakeWorker.all[1]!.asked).toEqual(['a']);
    FakeWorker.all[1]!.onmessage!({ data: photo });
    expect(await made).toBe('blob:jpeg');
  });

  it('keeps the worker after a picture it can not open', async () => {
    Object.assign(navigator, { hardwareConcurrency: 1 });
    const unreadable = expect(toPhoto('a')).rejects.toThrow('not a picture');
    const next = toPhoto('b');
    FakeWorker.all[0]!.onmessage!({ data: { error: 'not a picture' } });
    await unreadable;
    await settle();
    expect(FakeWorker.all[0]!.asked).toEqual(['a', 'b']);
    FakeWorker.all[0]!.onmessage!({ data: photo });
    expect(await next).toBe('blob:jpeg');
  });

  it('goes on with new workers after one breaks', async () => {
    Object.assign(navigator, { hardwareConcurrency: 1 });
    const broken = expect(toPhoto('a')).rejects.toThrow('no network');
    const next = toPhoto('b');
    FakeWorker.all[0]!.onerror!({ message: 'no network' });
    await broken;
    await settle();
    expect(FakeWorker.all[0]!.terminate).toHaveBeenCalled();
    expect(FakeWorker.all[1]!.asked).toEqual(['b']);
    FakeWorker.all[1]!.onmessage!({ data: photo });
    expect(await next).toBe('blob:jpeg');
  });
});

import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Image } from 'react-native';

import { chooseOutfits, describeGarment, renderLook } from '.';
import { MOODS, type GarmentKind, type Idea, type Mood } from '../contract';
import { testChooseOutfits, testDescribeGarment, testRenderLook } from '../contractTests';
import { samplePhotos } from '../samplePhotos';

beforeEach(() => {
  jest.useFakeTimers();
  // Tests have no image loader: read the width from the PNG itself.
  jest.spyOn(Image, 'getSize').mockImplementation(((
    uri: string,
    success: (width: number, height: number) => void,
    failure: (error: unknown) => void,
  ) => {
    const png = Buffer.from(uri.split(',')[1] ?? '', 'base64');
    if (png.toString('latin1', 1, 4) === 'PNG') success(png.readUInt32BE(16), png.readUInt32BE(20));
    else failure(new Error('Not a PNG'));
  }) as typeof Image.getSize);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

/** The result of work already started, without the wait. */
async function hurry<Result>(work: Promise<Result>): Promise<Result> {
  const [result] = await Promise.all([work, jest.runAllTimersAsync()]);
  return result;
}

testDescribeGarment((job) => hurry(describeGarment(job)));
testChooseOutfits((job) => hurry(chooseOutfits(job)));
testRenderLook((job) => hurry(renderLook(job)));

function asking(words: string): Idea {
  return { words, picture: null };
}

/** One garment per kind given, with ids such as `top1`. */
function closetOf(...kinds: GarmentKind[]) {
  return kinds.map((kind, index) => ({
    id: `${kind}${kinds.slice(0, index + 1).filter((other) => other === kind).length}`,
    photo: samplePhotos.top,
    description: { kind, summary: kind },
  }));
}

describe('describeGarment', () => {
  it('makes a varied closet of any six photos', async () => {
    const photos = Array.from({ length: 6 }, (_, index) => ({
      jobId: `garment-${index}`,
      photo: samplePhotos.top,
    }));
    const descriptions = await hurry(Promise.all(photos.map(describeGarment)));
    expect(new Set(descriptions.map(({ kind }) => kind)).size).toBe(6);
  });

  it.each([
    [63, false],
    [64, true],
  ])('reads a photo %d pixels wide: %s', async (width, readable) => {
    jest
      .spyOn(Image, 'getSize')
      .mockImplementation(((_uri: string, success: (width: number, height: number) => void) =>
        success(width, 500)) as typeof Image.getSize);
    const result = hurry(describeGarment({ jobId: `${width} wide`, photo: samplePhotos.top }));
    if (readable) await expect(result).resolves.toBeDefined();
    else await expect(result).rejects.toThrow('63 pixels wide');
  });
});

describe('chooseOutfits', () => {
  async function chooseFrom(...kinds: GarmentKind[]) {
    const outfits = await hurry(
      chooseOutfits({
        jobId: 'choose',
        garments: closetOf(...kinds),
        idea: asking(''),
      }),
    );
    return MOODS.map((mood) => outfits[mood]);
  }

  async function outfitsFrom(...kinds: GarmentKind[]) {
    return (await chooseFrom(...kinds)).map(({ garmentIds }) => garmentIds);
  }

  it.each<[GarmentKind[], (string | null)[]]>([
    [
      ['top', 'bottom'],
      ['shoes', 'shoes', 'shoes'],
    ],
    [
      ['one-piece', 'shoes'],
      [null, 'jacket', 'jacket'],
    ],
    [
      ['one-piece', 'shoes', 'outerwear'],
      [null, null, 'scarf'],
    ],
  ])('names the first layer that %j lacks', async (kinds, missing) => {
    expect((await chooseFrom(...kinds)).map(({ missingPiece }) => missingPiece)).toEqual(missing);
  });

  it('adds layers with each bolder mood, from the skin outward', async () => {
    expect(
      await outfitsFrom('accessory', 'outerwear', 'shoes', 'one-piece', 'bottom', 'top'),
    ).toEqual([
      ['top1', 'bottom1', 'shoes1'],
      ['one-piece1', 'shoes1', 'outerwear1'],
      ['top1', 'bottom1', 'shoes1', 'outerwear1', 'accessory1'],
    ]);
  });

  it('pairs worn garments anew before repeating an outfit', async () => {
    expect(await outfitsFrom('top', 'top', 'bottom', 'bottom')).toEqual([
      ['top1', 'bottom1'],
      ['top2', 'bottom2'],
      ['top1', 'bottom2'],
    ]);
  });

  it('changes the shoes when a body has to come back', async () => {
    expect(await outfitsFrom('top', 'top', 'bottom', 'shoes', 'shoes')).toEqual([
      ['top1', 'bottom1', 'shoes1'],
      ['top2', 'bottom1', 'shoes2'],
      ['top1', 'bottom1', 'shoes2'],
    ]);
  });

  it('dresses from whatever there is', async () => {
    expect(await outfitsFrom('top', 'shoes')).toEqual([
      ['top1', 'shoes1'],
      ['top1', 'shoes1'],
      ['top1', 'shoes1'],
    ]);
    expect(await outfitsFrom('accessory')).toEqual([
      ['accessory1'],
      ['accessory1'],
      ['accessory1'],
    ]);
  });
});

describe('words that ask for trouble', () => {
  const choose = (jobId: string, words: string) =>
    chooseOutfits({ jobId, garments: closetOf('top', 'bottom'), idea: asking(words) });
  const render = (jobId: string, mood: Mood, words: string) =>
    renderLook({
      jobId,
      person: [samplePhotos.person],
      garments: closetOf('top', 'bottom'),
      mood,
      idea: asking(words),
    });

  it('[fail choosing] fails once for each request', async () => {
    const words = 'dinner [Fail choosing]';
    await expect(hurry(choose('request-1', words))).rejects.toThrow('[fail choosing]');
    await expect(hurry(choose('request-1', words))).resolves.toBeDefined();
    await expect(hurry(choose('request-2', words))).rejects.toThrow('[fail choosing]');
  });

  it.each(MOODS)('[fail %s] fails that look once, and no other', async (failing) => {
    const words = `[fail ${failing}]`;
    await expect(hurry(choose(`request-${failing}`, words))).resolves.toBeDefined();
    for (const mood of MOODS) {
      const jobId = `request-${failing}/${mood}`;
      if (mood === failing) await expect(hurry(render(jobId, mood, words))).rejects.toThrow(words);
      await expect(hurry(render(jobId, mood, words))).resolves.toBeDefined();
    }
  });

  it.each<[string, () => Promise<unknown>, number]>([
    ['choosing', () => choose('time', ''), 800],
    ['the safe look', () => render('time', 'safe', ''), 1500],
    ['the bolder look', () => render('time', 'bolder', ''), 3000],
    ['the adventurous look', () => render('time', 'adventurous', ''), 4500],
    ['choosing with [slow]', () => choose('time', '[slow]'), 30_000],
    ['a look with [slow]', () => render('time', 'safe', '[slow]'), 30_000],
  ])('%s takes its time', async (_name, start, ms) => {
    const done = jest.fn();
    const work = start().then(done);
    await jest.advanceTimersByTimeAsync(ms - 1);
    expect(done).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalledTimes(1);
    await work;
  });
});

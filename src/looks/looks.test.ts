import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  MOODS,
  type ChooseOutfits,
  type DescribeGarment,
  type Mood,
  type Outfit,
  type RenderLook,
} from '../ai/contract';
import type { PhotoUri } from '../photos/photo';

/** The AI, answering when a test tells it to. Relaunches share it, as they would a server. */
const mockAi = {
  describeGarment: jest.fn<DescribeGarment>(),
  chooseOutfits: jest.fn<ChooseOutfits>(),
  renderLook: jest.fn<RenderLook>(),
};
const mockLocate = jest.fn<(id: string) => Promise<PhotoUri>>();
jest.mock('../ai/ai', () => mockAi);
jest.mock('../photos/photoStore', () => ({
  savePhoto: async (from: string) => `kept ${from}`,
  locatePhoto: (id: string) => mockLocate(id),
}));

/** Loads the app anew. Its records stay; the work it was doing is forgotten. */
function launch() {
  jest.resetModules();
  return {
    ...jest.requireActual<typeof import('./looks')>('./looks'),
    ...jest.requireActual<typeof import('./lookRequest')>('./lookRequest'),
    ...jest.requireActual<typeof import('../closet/garment')>('../closet/garment'),
    ...jest.requireActual<typeof import('../closet/readGarments')>('../closet/readGarments'),
    ...jest.requireActual<typeof import('../person/person')>('../person/person'),
  };
}
type App = ReturnType<typeof launch>;

/** Lets everything that isn't waiting for the AI finish. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

const idea = { words: 'dinner', picture: 'inspiration' };
const outfits: Record<Mood, Outfit> = {
  safe: { garmentIds: ['shirt', 'jeans'], missingPiece: 'jacket' },
  bolder: { garmentIds: ['jeans', 'shirt'], missingPiece: null },
  adventurous: { garmentIds: ['jeans'], missingPiece: null },
};

/** The renders under way, by `jobId`. */
let renders: Map<string, PromiseWithResolvers<PhotoUri>>;
let app: App;

function setUp({ garmentStore, personStore }: App) {
  personStore.put({ id: 'me', stillIds: ['front', 'side'], filmedAt: 1 });
  ['shirt', 'jeans'].forEach((id, addedAt) =>
    garmentStore.put({
      id,
      photoId: `${id} photo`,
      addedAt,
      reading: { status: 'waiting' },
      removedAt: null,
    }),
  );
}

function pictures(requestId: string) {
  const request = app.lookRequestStore.get(requestId)!;
  if (request.outfits.status !== 'chosen') return request.outfits.status;
  const { looks } = request.outfits;
  return MOODS.map((mood) => looks[mood].picture.status);
}

async function ask() {
  const id = await app.askForLooks(idea);
  await settle();
  return id;
}

async function finishRender(jobId: string) {
  renders.get(jobId)!.resolve(`drawn ${jobId}`);
  await settle();
}

beforeEach(() => {
  jest.spyOn(console, 'error').mockReset();
  renders = new Map();
  mockLocate.mockReset().mockImplementation(async (id) => `located ${id}`);
  mockAi.describeGarment
    .mockReset()
    .mockImplementation(async ({ jobId }) => ({ kind: 'top', summary: jobId }));
  mockAi.chooseOutfits.mockReset().mockResolvedValue(outfits);
  mockAi.renderLook.mockReset().mockImplementation(({ jobId }) => {
    const render = Promise.withResolvers<PhotoUri>();
    renders.set(jobId, render);
    return render.promise;
  });
  app = launch();
  localStorage.clear();
  setUp(app);
});

describe('askForLooks', () => {
  it('keeps all three looks, in whatever order they arrive', async () => {
    const id = await ask();
    expect(pictures(id)).toEqual(['developing', 'developing', 'developing']);
    await finishRender(`${id}/adventurous`);
    expect(pictures(id)).toEqual(['developing', 'developing', 'ready']);
    await finishRender(`${id}/safe`);
    await finishRender(`${id}/bolder`);
    expect(app.lookRequestStore.get(id)).toEqual({
      id,
      askedAt: expect.any(Number),
      idea: { words: 'dinner', photoId: 'kept inspiration' },
      outfits: {
        status: 'chosen',
        looks: Object.fromEntries(
          MOODS.map((mood) => [
            mood,
            {
              outfit: outfits[mood],
              picture: { status: 'ready', photoId: `kept drawn ${id}/${mood}` },
            },
          ]),
        ),
      },
      savedMood: null,
    });
  });

  it('gives the AI the person, the clothes in outfit order, and the idea', async () => {
    const id = await ask();
    const sent = (garment: string) => ({
      id: garment,
      photo: `located ${garment} photo`,
      description: { kind: 'top', summary: garment } as const,
    });
    const sentIdea = { words: 'dinner', picture: 'located kept inspiration' };
    expect(mockAi.chooseOutfits.mock.calls).toEqual([
      [{ jobId: id, garments: [sent('shirt'), sent('jeans')], idea: sentIdea }],
    ]);
    expect(mockAi.renderLook).toHaveBeenCalledWith({
      jobId: `${id}/bolder`,
      person: ['located front', 'located side'],
      garments: [sent('jeans'), sent('shirt')],
      mood: 'bolder',
      idea: sentIdea,
    });
  });

  it('leaves out a garment that can not be read', async () => {
    mockAi.describeGarment.mockImplementation(async ({ jobId }) => {
      if (jobId === 'shirt') throw new Error('too dark');
      return { kind: 'bottom', summary: jobId };
    });
    const onlyJeans = { garmentIds: ['jeans'], missingPiece: null };
    mockAi.chooseOutfits.mockResolvedValue({
      safe: onlyJeans,
      bolder: onlyJeans,
      adventurous: onlyJeans,
    });
    const id = await ask();
    expect(mockAi.chooseOutfits.mock.calls[0]![0].garments.map((item) => item.id)).toEqual([
      'jeans',
    ]);
    expect(pictures(id)).toEqual(['developing', 'developing', 'developing']);
  });

  it('fails when no garment can be read', async () => {
    mockAi.describeGarment.mockRejectedValue(new Error('too dark'));
    expect(pictures(await ask())).toBe('failed');
    expect(mockAi.chooseOutfits).not.toHaveBeenCalled();
  });

  it.each([
    ['names an unknown garment', { garmentIds: ['jeans', 'hat'], missingPiece: null }],
    ['is empty', { garmentIds: [], missingPiece: null }],
  ])('fails when an outfit %s', async (_, bolder) => {
    mockAi.chooseOutfits.mockResolvedValue({ ...outfits, bolder });
    expect(pictures(await ask())).toBe('failed');
    expect(mockAi.renderLook).not.toHaveBeenCalled();
  });
});

describe('askAgain', () => {
  it('makes a request of its own from the same idea, and leaves the first alone', async () => {
    const id = await ask();
    const again = app.askAgain(id);
    await settle();
    expect(again).not.toBe(id);
    expect(pictures(again)).toEqual(['developing', 'developing', 'developing']);
    expect(app.lookRequestStore.get(again)?.idea).toEqual({
      words: 'dinner',
      photoId: 'kept inspiration',
    });
    expect(pictures(id)).toEqual(['developing', 'developing', 'developing']);
  });
});

describe('trying again', () => {
  it('chooses again after choosing failed', async () => {
    mockAi.chooseOutfits.mockRejectedValueOnce(new Error('busy'));
    const id = await ask();
    expect(pictures(id)).toBe('failed');
    app.retryFailed(id);
    app.retryFailed(id);
    expect(pictures(id)).toBe('choosing');
    await settle();
    expect(pictures(id)).toEqual(['developing', 'developing', 'developing']);
    expect(mockAi.chooseOutfits.mock.calls.map(([job]) => job.jobId)).toEqual([id, id]);
  });

  it('renders only the look that failed, under the same jobId', async () => {
    const id = await ask();
    await finishRender(`${id}/safe`);
    renders.get(`${id}/bolder`)!.reject(new Error('busy'));
    await settle();
    expect(pictures(id)).toEqual(['ready', 'failed', 'developing']);

    mockAi.renderLook.mockClear();
    app.retryLook(id, 'bolder');
    app.retryLook(id, 'bolder');
    await settle();
    expect(mockAi.renderLook.mock.calls.map(([job]) => job.jobId)).toEqual([`${id}/bolder`]);
    await finishRender(`${id}/bolder`);
    expect(pictures(id)).toEqual(['ready', 'ready', 'developing']);
  });

  it('renders every look that failed, and no other', async () => {
    const id = await ask();
    await finishRender(`${id}/safe`);
    for (const mood of ['bolder', 'adventurous']) {
      renders.get(`${id}/${mood}`)!.reject(new Error('busy'));
    }
    await settle();
    app.retryFailed(id);
    expect(pictures(id)).toEqual(['ready', 'developing', 'developing']);
    expect(mockAi.chooseOutfits).toHaveBeenCalledTimes(1);
  });

  it('never sends the AI a garment that has left the closet', async () => {
    const id = await ask();
    for (const mood of MOODS) renders.get(`${id}/${mood}`)!.reject(new Error('busy'));
    await settle();
    mockAi.renderLook.mockClear();
    app.removeGarment('shirt');
    app.retryFailed(id);
    await settle();
    // Only the adventurous look has no shirt.
    expect(mockAi.renderLook.mock.calls.map(([job]) => job.jobId)).toEqual([`${id}/adventurous`]);
    expect(pictures(id)).toEqual(['failed', 'failed', 'developing']);
  });

  it('throws nothing away when nothing failed', async () => {
    const id = await ask();
    await finishRender(`${id}/safe`);
    app.retryFailed(id);
    app.retryLook(id, 'safe');
    expect(pictures(id)).toEqual(['ready', 'developing', 'developing']);
  });
});

describe('a garment removed while photos load', () => {
  /** Holds back the loading of one photo. Returns what lets it finish. */
  function hold(photoId: string) {
    const photo = Promise.withResolvers<PhotoUri>();
    mockLocate.mockImplementation((id) =>
      id === photoId ? photo.promise : Promise.resolve(`located ${id}`),
    );
    return async () => {
      photo.resolve(`located ${photoId}`);
      await settle();
    };
  }

  it('is not offered for an outfit', async () => {
    const finishLoading = hold('kept inspiration');
    await ask();
    app.removeGarment('shirt');
    await finishLoading();
    expect(mockAi.chooseOutfits.mock.calls[0]![0].garments.map((item) => item.id)).toEqual([
      'jeans',
    ]);
  });

  it('is not drawn', async () => {
    const finishLoading = hold('front');
    const id = await ask();
    expect(mockAi.renderLook).not.toHaveBeenCalled();
    app.removeGarment('shirt');
    await finishLoading();
    expect(mockAi.renderLook.mock.calls.map(([job]) => job.jobId)).toEqual([`${id}/adventurous`]);
    expect(pictures(id)).toEqual(['failed', 'failed', 'developing']);
  });
});

describe('resumeLooks', () => {
  it('asks the AI nothing twice while the work is under way', async () => {
    const choosing = Promise.withResolvers<Record<Mood, Outfit>>();
    mockAi.chooseOutfits.mockReturnValue(choosing.promise);
    await ask();
    app.resumeLooks();
    choosing.resolve(outfits);
    await settle();
    app.resumeLooks();
    await settle();
    expect(mockAi.describeGarment).toHaveBeenCalledTimes(2);
    expect(mockAi.chooseOutfits).toHaveBeenCalledTimes(1);
    expect(mockAi.renderLook).toHaveBeenCalledTimes(3);
  });

  it('finishes after a relaunch the one look that was still developing', async () => {
    const id = await ask();
    await finishRender(`${id}/safe`);
    await finishRender(`${id}/adventurous`);
    mockAi.renderLook.mockClear();

    app = launch();
    app.resumeLooks();
    await settle();
    expect(mockAi.renderLook.mock.calls.map(([job]) => job.jobId)).toEqual([`${id}/bolder`]);
    await finishRender(`${id}/bolder`);
    expect(pictures(id)).toEqual(['ready', 'ready', 'ready']);
  });

  it('does not finish a look whose garment has left the closet', async () => {
    const id = await ask();
    app.removeGarment('shirt');
    mockAi.renderLook.mockClear();
    app = launch();
    app.resumeLooks();
    await settle();
    expect(mockAi.renderLook.mock.calls.map(([job]) => job.jobId)).toEqual([`${id}/adventurous`]);
    expect(pictures(id)).toEqual(['failed', 'failed', 'developing']);
  });

  it('chooses after a relaunch when the app closed before it had', async () => {
    mockAi.chooseOutfits.mockReturnValueOnce(new Promise(() => {}));
    const id = await ask();
    expect(pictures(id)).toBe('choosing');
    app = launch();
    app.resumeLooks();
    await settle();
    expect(pictures(id)).toEqual(['developing', 'developing', 'developing']);
  });
});

describe('saveLook', () => {
  it('saves a look that has its picture, and no other', async () => {
    const id = await ask();
    expect(() => app.saveLook(id, 'bolder')).toThrow('no picture');
    await finishRender(`${id}/bolder`);
    app.saveLook(id, 'bolder');
    expect(app.lookRequestStore.get(id)?.savedMood).toBe('bolder');
  });
});

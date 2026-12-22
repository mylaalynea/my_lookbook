import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { MOODS, type ChooseOutfits, type Mood, type Outfit, type RenderLook } from '../ai/contract';
import { garmentStore } from '../closet/garment';
import { removeGarment } from '../closet/readGarments';
import { personStore } from '../person/person';
import type { PhotoUri } from '../photos/photo';
import { renderScreen } from '../testing/renderScreen';
import { lookRequestStore, type Look, type LookOutfits, type LookPicture } from './lookRequest';
import { PickScreen } from './PickScreen';

/** The AI, answering when a test tells it to. */
const mockAi = {
  chooseOutfits: jest.fn<ChooseOutfits>(),
  renderLook: jest.fn<RenderLook>(),
};
jest.mock('../ai/ai', () => ({
  chooseOutfits: (job: Parameters<ChooseOutfits>[0]) => mockAi.chooseOutfits(job),
  renderLook: (job: Parameters<RenderLook>[0]) => mockAi.renderLook(job),
}));
jest.mock('../photos/photoStore', () => ({
  savePhoto: async (from: string) => `kept ${from}`,
  locatePhoto: async (id: string) => `located ${id}`,
}));

const outfit: Outfit = { garmentIds: ['dress'], missingPiece: null };
const developing: LookPicture = { status: 'developing' };
const failed: LookPicture = { status: 'failed' };
const ready = (mood: Mood): LookPicture => ({ status: 'ready', photoId: `${mood} photo` });

function chosen(pictures: Record<Mood, LookPicture>, worn: Look['outfit'] = outfit): LookOutfits {
  const look = (mood: Mood) => ({ outfit: worn, picture: pictures[mood] });
  return {
    status: 'chosen',
    looks: { safe: look('safe'), bolder: look('bolder'), adventurous: look('adventurous') },
  };
}

async function open(outfits: LookOutfits) {
  lookRequestStore.put({
    id: requestId,
    askedAt: 1,
    idea: { words: 'dinner', photoId: null },
    outfits,
    savedMood: null,
  });
  return renderScreen(<PickScreen />, { url: `/looks?request=${requestId}` });
}

const putGarment = (id: string, summary = id) =>
  garmentStore.put({
    id,
    photoId: `${id} photo`,
    addedAt: 1,
    reading: { status: 'read', description: { kind: 'one-piece', summary } },
    removedAt: null,
  });

const allReady = {
  safe: ready('safe'),
  bolder: ready('bolder'),
  adventurous: ready('adventurous'),
};

const chooseButton = () => screen.getByRole('button', { name: 'Choose this one' });
const press = (role: 'button' | 'radio', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));

/** New for each test, because work left pending under an id stops the next test's from starting. */
let requestId: string;
let requestCount = 0;

/** The renders under way, by `jobId`. */
let renders: Map<string, PromiseWithResolvers<PhotoUri>>;

async function finishRender(mood: Mood) {
  await waitFor(() => expect(renders.has(`${requestId}/${mood}`)).toBe(true));
  await act(async () => renders.get(`${requestId}/${mood}`)!.resolve(`drawn ${mood}`));
}

beforeEach(() => {
  jest.spyOn(console, 'error').mockReset();
  localStorage.clear();
  personStore.put({ id: 'me', stillIds: ['front'], filmedAt: 1 });
  putGarment('dress', 'rust dress');
  requestId = `r${++requestCount}`;
  renders = new Map();
  mockAi.chooseOutfits
    .mockReset()
    .mockResolvedValue({ safe: outfit, bolder: outfit, adventurous: outfit });
  mockAi.renderLook.mockReset().mockImplementation(({ jobId }) => {
    const render = Promise.withResolvers<PhotoUri>();
    renders.set(jobId, render);
    return render.promise;
  });
});

describe('PickScreen', () => {
  it('shows three prints developing until the first look arrives', async () => {
    mockAi.chooseOutfits.mockReturnValue(new Promise(() => {}));
    await open({ status: 'choosing' });
    expect(screen.getByText('Making your looks')).toBeTruthy();
    expect(screen.getByText('Developing')).toBeTruthy();
    expect(screen.getByText(/We save them if you leave/)).toBeTruthy();
    for (const name of ['Safe', 'Bolder', 'Adventurous']) {
      const print = screen.getByRole('radio', { name: `${name}, developing` });
      expect(print).toBeDisabled();
      expect(print).not.toBeChecked();
    }
    expect(screen.queryByRole('button', { name: 'Choose this one' })).toBeNull();
  });

  it('shows the first look to arrive, keeps it there, and saves it when chosen', async () => {
    const { getPathname, getSearchParams } = await open(
      chosen({ safe: developing, bolder: developing, adventurous: developing }),
    );
    await finishRender('bolder');
    expect(screen.getByText('Your first look')).toBeTruthy();
    expect(screen.getByText('Two more are still developing.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '3 new looks' })).toBeNull();

    await finishRender('safe');
    expect(screen.getByText('Pick your look')).toBeTruthy();
    expect(screen.getByText('One more is still developing.')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Bolder' })).toBeChecked();
    expect(screen.getByLabelText('Bolder look')).toBeTruthy();

    await press('button', 'Choose this one');
    expect(lookRequestStore.get(requestId)?.savedMood).toBe('bolder');
    expect(getPathname()).toBe('/saved');
    expect(getSearchParams()).toMatchObject({ request: requestId });
  });

  it('makes a small print the large one', async () => {
    await open(chosen(allReady));
    expect(screen.getByLabelText('Safe look')).toBeTruthy();
    await press('radio', 'Adventurous');
    expect(screen.getByLabelText('Adventurous look')).toBeTruthy();
    await press('button', 'Choose this one');
    expect(lookRequestStore.get(requestId)?.savedMood).toBe('adventurous');
  });

  it('still shows a piece that has left the closet', async () => {
    removeGarment('dress');
    await open(chosen(allReady));
    expect(screen.getByLabelText('rust dress')).toBeTruthy();
  });

  it('shows the pieces used, and names the missing one', async () => {
    await open(chosen(allReady, { garmentIds: ['dress'], missingPiece: 'jacket' }));
    expect(screen.getByText('From your closet')).toBeTruthy();
    expect(screen.getByLabelText('rust dress')).toBeTruthy();
    expect(screen.getByText('No jacket to match yet')).toBeTruthy();
  });

  it.each<[string, Look['outfit']]>([
    ['nothing is missing', { garmentIds: ['dress'], missingPiece: null }],
    ['the request is from before missing pieces were named', { garmentIds: ['dress'] }],
  ])('has no note when %s', async (_, worn) => {
    await open(chosen(allReady, worn));
    expect(screen.getByLabelText('rust dress')).toBeTruthy();
    expect(screen.queryByText(/to match yet/)).toBeNull();
  });

  it('asks for 3 new looks, which take the place of these', async () => {
    mockAi.chooseOutfits.mockReturnValue(new Promise(() => {}));
    const { getSearchParams } = await open(chosen(allReady));
    await press('radio', 'Bolder');
    await press('button', '3 new looks');
    expect(screen.getByText('Making your looks')).toBeTruthy();
    const requests = lookRequestStore.all();
    expect(requests).toHaveLength(2);
    const added = requests.find(({ id }) => id !== requestId)!;
    expect(added.idea).toEqual({ words: 'dinner', photoId: null });
    expect(getSearchParams()).toMatchObject({ request: added.id });
  });

  it.each<[string, LookOutfits, string]>([
    ['3 new looks are asked for', chosen(allReady), '3 new looks'],
    ['a look is chosen', chosen(allReady), 'Choose this one'],
    [
      'a failed look is tried again',
      chosen({ ...allReady, bolder: failed }),
      'Try the Bolder look again',
    ],
    ['choosing outfits is tried again', { status: 'failed' }, 'Try again'],
  ])(
    'says so when %s but that can not be saved, and a second tap works',
    async (_, outfits, tap) => {
      mockAi.chooseOutfits.mockReturnValue(new Promise(() => {}));
      await open(outfits);
      const before = lookRequestStore.all();
      const full = jest.spyOn(lookRequestStore, 'put').mockImplementation(() => {
        throw new Error('disk full');
      });
      const fullUpdate = jest.spyOn(lookRequestStore, 'update').mockImplementation(() => {
        throw new Error('disk full');
      });
      await press('button', tap);
      expect(screen.getByText(/couldn't be saved/)).toBeTruthy();
      expect(lookRequestStore.all()).toEqual(before);
      if (outfits.status === 'chosen') expect(screen.getByLabelText('Safe look')).toBeTruthy();

      full.mockRestore();
      fullUpdate.mockRestore();
      await press('button', tap);
      expect(screen.queryByText(/couldn't be saved/)).toBeNull();
      expect(lookRequestStore.all()).not.toEqual(before);
    },
  );

  it('tries only the failed look again, from its small print', async () => {
    await open(chosen({ ...allReady, bolder: failed }));
    expect(screen.getByRole('radio', { name: 'Bolder, failed' })).toBeDisabled();
    await press('button', 'Try the Bolder look again');
    expect(screen.getByRole('radio', { name: 'Bolder, developing' })).toBeTruthy();
    expect(screen.getByLabelText('Safe look')).toBeTruthy();

    await finishRender('bolder');
    await press('radio', 'Bolder');
    expect(screen.getByLabelText('Bolder look')).toBeTruthy();
    expect([...renders.keys()]).toEqual([`${requestId}/bolder`]);
  });

  it('tries all three again when no look came out, and shows the first to arrive', async () => {
    await open(chosen({ safe: failed, bolder: failed, adventurous: failed }));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(chooseButton()).toBeDisabled();

    await press('button', 'Try again');
    expect(screen.queryByRole('alert')).toBeNull();
    await finishRender('adventurous');
    expect(screen.getByLabelText('Adventurous look')).toBeTruthy();
    expect(chooseButton()).toBeEnabled();
    expect(mockAi.chooseOutfits).not.toHaveBeenCalled();
    expect(renders.size).toBe(3);
  });

  describe('with clothes that have left the closet', () => {
    const outOfCloset = () => {
      putGarment('jeans');
      removeGarment('dress');
    };

    it('offers 3 new looks, not the failed look again', async () => {
      outOfCloset();
      await open(chosen({ ...allReady, bolder: failed }));
      expect(screen.getByRole('radio', { name: 'Bolder, failed' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Try the Bolder look again' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '3 new looks' })).toBeEnabled();
    });

    it('chooses anew, from the closet as it is, when no look came out', async () => {
      outOfCloset();
      const jeans: Outfit = { garmentIds: ['jeans'], missingPiece: null };
      mockAi.chooseOutfits.mockResolvedValue({ safe: jeans, bolder: jeans, adventurous: jeans });
      const { getSearchParams } = await open(
        chosen({ safe: failed, bolder: failed, adventurous: failed }),
      );
      await press('button', 'Try again');
      await waitFor(() => expect(renders.size).toBe(3));
      const sent = mockAi.renderLook.mock.calls.flatMap(([job]) => job.garments);
      expect(new Set(sent.map((garment) => garment.description.summary))).toEqual(
        new Set(['jeans']),
      );
      expect(getSearchParams()).not.toMatchObject({ request: requestId });
    });
  });

  it('tries choosing outfits again when that failed', async () => {
    await open({ status: 'failed' });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(chooseButton()).toBeDisabled();

    await press('button', 'Try again');
    expect(screen.queryByRole('alert')).toBeNull();
    for (const mood of MOODS) await finishRender(mood);
    expect(screen.getByLabelText('Safe look')).toBeTruthy();
    expect(chooseButton()).toBeEnabled();
  });

  it.each(['/looks?request=gone', '/looks'])('leads to the ask screen from %s', async (url) => {
    const { getPathname } = await renderScreen(<PickScreen />, { url });
    expect(getPathname()).toBe('/');
  });
});

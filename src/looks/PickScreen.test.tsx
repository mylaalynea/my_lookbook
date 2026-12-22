import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { MOODS, type ChooseOutfits, type Mood, type RenderLook } from '../ai/contract';
import { garmentStore } from '../closet/garment';
import { personStore } from '../person/person';
import type { PhotoUri } from '../photos/photo';
import { renderScreen } from '../testing/renderScreen';
import { lookRequestStore, type LookOutfits, type LookPicture } from './lookRequest';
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

const outfit = { garmentIds: ['dress'] };
const developing: LookPicture = { status: 'developing' };
const failed: LookPicture = { status: 'failed' };
const ready = (mood: Mood): LookPicture => ({ status: 'ready', photoId: `${mood} photo` });

function chosen(pictures: Record<Mood, LookPicture>): LookOutfits {
  const look = (mood: Mood) => ({ outfit, picture: pictures[mood] });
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
  garmentStore.put({
    id: 'dress',
    photoId: 'dress photo',
    addedAt: 1,
    reading: { status: 'read', description: { kind: 'one-piece', summary: 'rust dress' } },
  });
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
  it('waits on the safe look while outfits are being chosen', async () => {
    mockAi.chooseOutfits.mockReturnValue(new Promise(() => {}));
    await open({ status: 'choosing' });
    expect(screen.getByText('Developing')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Safe, developing' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Bolder, developing' })).not.toBeChecked();
    expect(chooseButton()).toBeDisabled();
  });

  it('offers each look as it arrives, and saves the one chosen', async () => {
    const { getPathname, getSearchParams } = await open(
      chosen({ safe: developing, bolder: developing, adventurous: developing }),
    );
    await finishRender('bolder');
    expect(chooseButton()).toBeDisabled();

    await press('radio', 'Bolder');
    expect(screen.getByLabelText('Bolder look')).toBeTruthy();
    expect(chooseButton()).toBeEnabled();

    await press('button', 'Choose this one');
    expect(lookRequestStore.get(requestId)?.savedMood).toBe('bolder');
    expect(getPathname()).toBe('/saved');
    expect(getSearchParams()).toMatchObject({ request: requestId });
  });

  it('tries only the failed look again', async () => {
    await open(chosen({ safe: ready('safe'), bolder: failed, adventurous: ready('adventurous') }));
    expect(screen.queryByRole('button', { name: /again/ })).toBeNull();

    await press('radio', 'Bolder, failed');
    expect(chooseButton()).toBeDisabled();
    await press('button', 'Try the Bolder look again');
    expect(screen.getByText('Developing')).toBeTruthy();

    await finishRender('bolder');
    expect(screen.getByLabelText('Bolder look')).toBeTruthy();
    expect(chooseButton()).toBeEnabled();
    expect([...renders.keys()]).toEqual([`${requestId}/bolder`]);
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

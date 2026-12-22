/**
 * Turns a request into three looks. What is left to do is read from the request's record alone, so a
 * first run, a retry and a relaunch are the same code: `startPendingWork`.
 */
import { uuid } from 'expo';

import { chooseOutfits, renderLook } from '../ai/ai';
import { MOODS, type Idea, type Mood, type Outfit } from '../ai/contract';
import { isInCloset } from '../closet/garment';
import { loadGarment, loadReadGarments, readGarments } from '../closet/readGarments';
import { singleFlight } from '../jobs/singleFlight';
import { personStore } from '../person/person';
import type { PhotoUri } from '../photos/photo';
import { locatePhoto, savePhoto } from '../photos/photoStore';
import type { RecordOf } from '../records/recordStore';
import {
  lookRequestStore,
  type Look,
  type LookOutfits,
  type LookPicture,
  type LookRequest,
} from './lookRequest';

/** Saves the request, starts the work, and returns the request's id without waiting for looks. */
export async function askForLooks({ words, picture }: Idea): Promise<string> {
  const photoId = picture === null ? null : await savePhoto(picture);
  return startRequest({ words, photoId });
}

/** Asks for three other looks from the same idea, as a request of its own. Returns its id. */
export function askAgain(requestId: string): string {
  return startRequest(getRequest(requestId).idea);
}

/** Tries again whatever failed, and nothing else, so a second tap can't throw away looks. */
export function retryFailed(requestId: string): void {
  const { outfits } = getRequest(requestId);
  if (outfits.status === 'failed') {
    setOutfits(requestId, { status: 'choosing' });
    startPendingWork(requestId);
  } else if (outfits.status === 'chosen') {
    MOODS.forEach((mood) => retryLook(requestId, mood));
  }
}

/**
 * Does nothing unless this look's picture failed, so a second tap can't throw one away. Throws
 * while the request has no looks.
 */
export function retryLook(requestId: string, mood: Mood): void {
  if (chosenLooks(getRequest(requestId))[mood].picture.status !== 'failed') return;
  setPicture(requestId, mood, { status: 'developing' });
  startPendingWork(requestId);
}

/** Puts the look in the lookbook. Throws when it has no picture. */
export function saveLook(requestId: string, mood: Mood): void {
  if (chosenLooks(getRequest(requestId))[mood].picture.status !== 'ready') {
    throw new Error(`The ${mood} look of request ${requestId} has no picture to save`);
  }
  lookRequestStore.update(requestId, (request) => ({ ...request, savedMood: mood }));
}

/** Starts the work that was under way when the app last closed. */
export function resumeLooks(): void {
  lookRequestStore.all().forEach((request) => startPendingWork(request.id));
}

function startRequest(idea: LookRequest['idea']): string {
  const id = uuid.v4();
  lookRequestStore.put({
    id,
    askedAt: Date.now(),
    idea,
    outfits: { status: 'choosing' },
    savedMood: null,
  });
  startPendingWork(id);
  return id;
}

/** The AI's `jobId` for one look: the same on every try. */
function lookJobId(requestId: string, mood: Mood): string {
  return `${requestId}/${mood}`;
}

/** Starts every pending step that isn't already running. The keys are the AI's `jobId`s. */
function startPendingWork(requestId: string): void {
  const { outfits } = getRequest(requestId);
  if (outfits.status === 'choosing') {
    void singleFlight(requestId, () => fillOutfits(requestId));
  }
  if (outfits.status === 'chosen') {
    MOODS.filter((mood) => outfits.looks[mood].picture.status === 'developing').forEach((mood) => {
      void singleFlight(lookJobId(requestId, mood), () => fillPicture(requestId, mood));
    });
  }
}

async function fillOutfits(requestId: string): Promise<void> {
  try {
    setOutfits(requestId, { status: 'chosen', looks: await chooseLooks(requestId) });
  } catch (error) {
    console.error(`Could not choose outfits for request ${requestId}`, error);
    setOutfits(requestId, { status: 'failed' });
  }
  startPendingWork(requestId);
}

async function fillPicture(requestId: string, mood: Mood): Promise<void> {
  try {
    const photoId = await savePhoto(await drawPicture(requestId, mood));
    setPicture(requestId, mood, { status: 'ready', photoId });
  } catch (error) {
    console.error(`Could not render look ${lookJobId(requestId, mood)}`, error);
    setPicture(requestId, mood, { status: 'failed' });
  }
}

async function chooseLooks(requestId: string): Promise<Readonly<Record<Mood, Look>>> {
  await readGarments();
  const [loaded, idea] = await Promise.all([loadReadGarments(), loadIdea(getRequest(requestId))]);
  const garments = loaded.filter((garment) => isInCloset(garment.id));
  if (garments.length === 0) throw new Error('No garment in the closet could be read');

  const outfits = await chooseOutfits({ jobId: requestId, garments, idea });

  const offered = new Set(garments.map((garment) => garment.id));
  const developing = (mood: Mood): Look => {
    const outfit = outfits[mood];
    checkOutfit(outfit, offered);
    return { outfit, picture: { status: 'developing' } };
  };
  return {
    safe: developing('safe'),
    bolder: developing('bolder'),
    adventurous: developing('adventurous'),
  };
}

async function drawPicture(requestId: string, mood: Mood): Promise<PhotoUri> {
  const request = getRequest(requestId);
  const { garmentIds } = chosenLooks(request)[mood].outfit;
  const [person, garments, idea] = await Promise.all([
    loadPerson(),
    Promise.all(garmentIds.map(loadGarment)),
    loadIdea(request),
  ]);
  if (!garmentIds.every(isInCloset)) throw new Error('A garment of the look has left the closet');
  return renderLook({ jobId: lookJobId(requestId, mood), person, garments, mood, idea });
}

function checkOutfit({ garmentIds }: Outfit, offered: ReadonlySet<string>): void {
  if (garmentIds.length === 0) throw new Error('The AI chose an outfit with no garments');
  const unknown = garmentIds.find((id) => !offered.has(id));
  if (unknown !== undefined) throw new Error(`The AI chose garment ${unknown}, not offered to it`);
}

async function loadPerson(): Promise<PhotoUri[]> {
  const person = personStore.get('me');
  if (!person) throw new Error('There is no person to dress');
  return Promise.all(person.stillIds.map(locatePhoto));
}

async function loadIdea({ idea }: RecordOf<LookRequest>): Promise<Idea> {
  const picture = idea.photoId === null ? null : await locatePhoto(idea.photoId);
  return { words: idea.words, picture };
}

function getRequest(id: string): RecordOf<LookRequest> {
  const request = lookRequestStore.get(id);
  if (!request) throw new Error(`There is no request ${id}`);
  return request;
}

function chosenLooks({ id, outfits }: RecordOf<LookRequest>): Readonly<Record<Mood, Look>> {
  if (outfits.status !== 'chosen') throw new Error(`Request ${id} has no outfits yet`);
  return outfits.looks;
}

function setOutfits(requestId: string, outfits: LookOutfits): void {
  lookRequestStore.update(requestId, (request) => ({ ...request, outfits }));
}

function setPicture(requestId: string, mood: Mood, picture: LookPicture): void {
  lookRequestStore.update(requestId, (request) => {
    const looks = chosenLooks(request);
    return {
      ...request,
      outfits: { status: 'chosen', looks: { ...looks, [mood]: { ...looks[mood], picture } } },
    };
  });
}

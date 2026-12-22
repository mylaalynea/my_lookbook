import { Entity } from '@data-client/endpoint';
import { type Controller, useController, useQuery } from '@data-client/react';
import { useEffect } from 'react';

import { captureNotice, pickPhotos, type SaveOutcome, unreadableNotice } from '../capture/capture';
import type { PhotoUri } from '../photos/photo';
import { addGarment, readGarments, reserveAddedAt } from './readGarments';

/**
 * The photos being opened and added to the closet. Kept with the app's shared data and not by a
 * screen, because adding goes on after the person leaves; kept in no record, because closing the
 * app ends it.
 */
class Adding extends Entity {
  readonly id = 'me';
  /** All those picked since the last time none was left, and how many of them are left. */
  readonly total: number = 0;
  readonly left: number = 0;
  /** What to tell the person about those that failed; null when none did. */
  readonly notice: string | null = null;

  static key = 'Adding';
}

const ME = { id: 'me' } as const;
type AddingState = Pick<Adding, 'total' | 'left' | 'notice'>;

export function useAdding(): AddingState {
  return useQuery(Adding, ME) ?? new Adding();
}

/** For the screens that show the notice: whoever leaves has read it, so it is told once. */
export function useForgetNotice(): void {
  const controller = useController();
  useEffect(() => () => change(controller, (now) => ({ ...now, notice: null })), [controller]);
}

export function useAddClothes() {
  const controller = useController();
  /** Settles once the person has picked. The photos then come into the closet one by one. */
  return async (from: 'camera' | 'library'): Promise<SaveOutcome> => {
    const picked = await pickPhotos(from);
    if (picked.status !== 'taken') return { saved: false, notice: captureNotice(picked) };
    void addAll(controller, picked.photos);
    return { saved: true, notice: null };
  };
}

async function addAll(
  controller: Controller,
  photos: readonly Promise<PhotoUri | null>[],
): Promise<void> {
  if (!controller.get(Adding, ME, controller.getState())) {
    void controller.set(Adding, ME, { ...new Adding() });
  }
  change(controller, ({ total, left }) => ({
    total: (left === 0 ? 0 : total) + photos.length,
    left: left + photos.length,
    notice: null,
  }));
  // Has the AI try again what it couldn't read before.
  void readGarments();
  const addedAt = reserveAddedAt(photos.length);
  const results = await Promise.all(
    photos.map(async (photo, index) => {
      const result = await addOne(photo, addedAt[index]!);
      change(controller, (now) => ({ ...now, left: now.left - 1 }));
      return result;
    }),
  );
  const count = (wanted: Result) => results.filter((result) => result === wanted).length;
  const unreadable = count('unreadable');
  const notices = [
    unsavedNotice(count('unsaved')),
    unreadableNotice({ opened: photos.length - unreadable, unreadable }),
  ].filter((notice) => notice !== null);
  if (notices.length > 0) change(controller, (now) => ({ ...now, notice: notices.join(' ') }));
}

type Result = 'added' | 'unreadable' | 'unsaved';

async function addOne(opening: Promise<PhotoUri | null>, addedAt: number): Promise<Result> {
  const photo = await opening;
  if (photo === null) return 'unreadable';
  try {
    await addGarment(photo, addedAt);
    return 'added';
  } catch (error) {
    console.error('Could not add a photo to the closet', error);
    return 'unsaved';
  }
}

function unsavedNotice(count: number): string | null {
  if (count === 0) return null;
  return count === 1
    ? "1 photo couldn't be saved. Add it again."
    : `${count} photos couldn't be saved. Add them again.`;
}

/** Does nothing before the first photos are picked. */
function change(controller: Controller, next: (now: AddingState) => AddingState): void {
  void controller.set(Adding, ME, (now) => ({ ...ME, ...next(now) }));
}

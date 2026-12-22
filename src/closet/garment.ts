import { All, Entity, Query } from '@data-client/endpoint';
import { useQuery } from '@data-client/react';

import type { GarmentDescription } from '../ai/contract';
import type { PhotoId } from '../photos/photo';
import { recordStore, type RecordOf } from '../records/recordStore';

/** What the AI made of the garment's photo. */
export type GarmentReading =
  | { readonly status: 'waiting' }
  | { readonly status: 'read'; readonly description: GarmentDescription }
  | { readonly status: 'failed' };

export class Garment extends Entity {
  readonly id: string = '';
  readonly photoId: PhotoId = '';
  /** Orders the closet, so garments added together each need their own. */
  readonly addedAt: number = 0;
  readonly reading: GarmentReading = { status: 'waiting' };
  /** When it left the closet; null while it is there. Looks made with it still show it. */
  readonly removedAt: number | null = null;

  static key = 'Garment';
}

export const garmentStore = recordStore(Garment);

/** Sorts garments into the closet's order. */
function oldestFirst(a: RecordOf<Garment>, b: RecordOf<Garment>): number {
  return a.addedAt - b.addedAt;
}

/** Not removed. Garments saved before they could be have no `removedAt` in the store. */
function inCloset({ removedAt }: RecordOf<Garment>): boolean {
  return !removedAt;
}

/** The garments that are in the closet, oldest first. */
function closetOf<G extends RecordOf<Garment>>(garments: readonly G[]): G[] {
  return garments.filter(inCloset).sort(oldestFirst);
}

/** The closet as the store has it now. */
export function closetNow(): RecordOf<Garment>[] {
  return closetOf(garmentStore.all());
}

/**
 * Whether the garment is in the closet now. Ask right before each call that sends its photo to the
 * AI, with nothing awaited in between: the person can remove it while the photos load.
 */
export function isInCloset(id: string): boolean {
  const garment = garmentStore.get(id);
  return garment !== undefined && inCloset(garment);
}

const queryCloset = new Query(new All(Garment), (garments) => closetOf(garments));

/** Every garment in the closet, oldest first. */
export function useCloset(): readonly Garment[] {
  return useQuery(queryCloset) ?? [];
}

/** One garment, removed or not. Undefined when there never was one. */
export function useGarment(id: string): Garment | undefined {
  return useQuery(Garment, { id });
}

/** What a screen reader calls a garment's photo. */
export function spokenName(reading: GarmentReading): string {
  switch (reading.status) {
    case 'read':
      return reading.description.summary;
    case 'waiting':
      return 'New clothes';
    case 'failed':
      return 'Unknown clothes';
  }
}

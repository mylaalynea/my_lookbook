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

  static key = 'Garment';
}

export const garmentStore = recordStore(Garment);

/** Sorts garments into the closet's order. */
export function oldestFirst(a: RecordOf<Garment>, b: RecordOf<Garment>): number {
  return a.addedAt - b.addedAt;
}

const queryCloset = new Query(new All(Garment), (garments) => [...garments].sort(oldestFirst));

/** Every garment, oldest first. */
export function useCloset(): readonly Garment[] {
  return useQuery(queryCloset) ?? [];
}

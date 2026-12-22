import { All, Entity, Query } from '@data-client/endpoint';
import { useQuery } from '@data-client/react';

import type { Mood, Outfit } from '../ai/contract';
import type { PhotoId } from '../photos/photo';
import { recordStore, type RecordOf } from '../records/recordStore';

export type LookPicture =
  | { readonly status: 'developing' }
  | { readonly status: 'ready'; readonly photoId: PhotoId }
  | { readonly status: 'failed' };

export interface Look {
  readonly outfit: Outfit;
  readonly picture: LookPicture;
}

export type LookOutfits =
  | { readonly status: 'choosing' }
  | { readonly status: 'failed' }
  | { readonly status: 'chosen'; readonly looks: Readonly<Record<Mood, Look>> };

/** One ask, and the three looks it led to. */
export class LookRequest extends Entity {
  readonly id: string = '';
  readonly askedAt: number = 0;
  readonly idea: { readonly words: string; readonly photoId: PhotoId | null } = {
    words: '',
    photoId: null,
  };
  readonly outfits: LookOutfits = { status: 'choosing' };
  /** The look the person chose; null until then. */
  readonly savedMood: Mood | null = null;

  static key = 'LookRequest';
}

export const lookRequestStore = recordStore(LookRequest);

/** Undefined when there is no such request, or no id in the page's address. */
export function useLookRequest(id: string | undefined): LookRequest | undefined {
  return useQuery(LookRequest, id === undefined ? null : { id });
}

const queryLookbook = new Query(new All(LookRequest), (requests) =>
  requests.filter((request) => request.savedMood !== null).sort((a, b) => b.askedAt - a.askedAt),
);

/** Every request with a saved look, newest first. */
export function useLookbook(): readonly LookRequest[] {
  return useQuery(queryLookbook) ?? [];
}

export function requestTitle(request: RecordOf<LookRequest>): string {
  return request.idea.words || 'From a picture';
}

/** The picture of the look the person saved; undefined until they save one. */
export function savedPhotoId({ outfits, savedMood }: RecordOf<LookRequest>): PhotoId | undefined {
  if (savedMood === null || outfits.status !== 'chosen') return undefined;
  const { picture } = outfits.looks[savedMood];
  return picture.status === 'ready' ? picture.photoId : undefined;
}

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
  /** Requests saved before the AI named a missing piece have none. */
  readonly outfit: Omit<Outfit, 'missingPiece'> & Partial<Outfit>;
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

function newestFirst(a: LookRequest, b: LookRequest): number {
  return b.askedAt - a.askedAt;
}

const queryLookbook = new Query(new All(LookRequest), (requests) =>
  requests.filter((request) => request.savedMood !== null).sort(newestFirst),
);

/** Every request with a saved look, newest first. */
export function useLookbook(): readonly LookRequest[] {
  return useQuery(queryLookbook) ?? [];
}

const queryUnchosen = new Query(new All(LookRequest), (requests) => {
  const newest = [...requests].sort(newestFirst)[0];
  return newest?.savedMood === null ? newest : undefined;
});

/** The newest request, until the person chooses one of its looks. Older ones are given up. */
export function useUnchosenRequest(): LookRequest | undefined {
  return useQuery(queryUnchosen);
}

/** Each look's picture. All are developing from the moment the person asks, before any outfit is chosen. */
export function picturesOf(outfits: LookOutfits): Readonly<Record<Mood, LookPicture>> {
  if (outfits.status === 'chosen') {
    const { safe, bolder, adventurous } = outfits.looks;
    return { safe: safe.picture, bolder: bolder.picture, adventurous: adventurous.picture };
  }
  const picture: LookPicture = { status: outfits.status === 'choosing' ? 'developing' : 'failed' };
  return { safe: picture, bolder: picture, adventurous: picture };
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

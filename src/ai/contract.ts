/**
 * What the app asks of an AI. Each function type can be implemented by a different provider;
 * `src/ai/ai.ts` picks which one the app uses.
 *
 * Every implementation:
 * - settles in the end, so it sets its own time limits;
 * - rejects when it can't do the job, and never returns a stand-in for the result;
 * - may answer a `jobId` it has already finished with the same result. The app asks again with the
 *   same id after a failure or a relaunch, so a server can keep the work instead of redoing it.
 */
import type { PhotoUri } from '../photos/photo';

export const GARMENT_KINDS = [
  'top',
  'bottom',
  'one-piece',
  'outerwear',
  'shoes',
  'accessory',
] as const;
export type GarmentKind = (typeof GARMENT_KINDS)[number];

export interface GarmentDescription {
  readonly kind: GarmentKind;
  /** What it looks like, for the outfit chooser to read: "rust satin wrap dress, midi". */
  readonly summary: string;
}

export const MOODS = ['safe', 'bolder', 'adventurous'] as const;
export type Mood = (typeof MOODS)[number];

/** What the person asked for: words, a picture, or both. */
export interface Idea {
  readonly words: string;
  readonly picture: PhotoUri | null;
}

export interface Outfit {
  /** At least one, none twice, from the skin outward. */
  readonly garmentIds: readonly string[];
  /**
   * One thing the closet lacks that would finish the outfit, named to follow "No": "jacket",
   * "shoes". Null when nothing is missing.
   */
  readonly missingPiece: string | null;
}

export type DescribeGarment = (job: {
  readonly jobId: string;
  readonly photo: PhotoUri;
}) => Promise<GarmentDescription>;

/** With few clothes, two outfits may be the same. */
export type ChooseOutfits = (job: {
  readonly jobId: string;
  /** At least one. */
  readonly garments: readonly {
    readonly id: string;
    readonly photo: PhotoUri;
    readonly description: GarmentDescription;
  }[];
  readonly idea: Idea;
}) => Promise<Readonly<Record<Mood, Outfit>>>;

export type RenderLook = (job: {
  readonly jobId: string;
  /** Stills from the person's video, in filming order. At least one. */
  readonly person: readonly PhotoUri[];
  /** From the skin outward. At least one. */
  readonly garments: readonly {
    readonly photo: PhotoUri;
    readonly description: GarmentDescription;
  }[];
  readonly mood: Mood;
  readonly idea: Idea;
}) => Promise<PhotoUri>;

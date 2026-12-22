/**
 * Checks an implementation against `contract.ts`. Call these from a test file beside it; the calls
 * are real, so a provider that charges is charged.
 */
import { describe, expect, it } from '@jest/globals';

import {
  GARMENT_KINDS,
  MOODS,
  type ChooseOutfits,
  type DescribeGarment,
  type Idea,
  type RenderLook,
} from './contract';
import { samplePhotos } from './samplePhotos';

const TIMEOUT_MS = 180_000;
const NOT_A_PICTURE = 'data:image/png;base64,bm90IGEgcGljdHVyZQ==';

const WORDS: Idea = { words: 'Rooftop dinner, a bit 70s', picture: null };
const IDEAS: [string, Idea][] = [
  ['words', WORDS],
  ['a picture', { words: '', picture: samplePhotos.person }],
  ['words and a picture', { ...WORDS, picture: samplePhotos.person }],
];

const TOP = {
  id: 'garment-top',
  photo: samplePhotos.top,
  description: { kind: 'top', summary: 'red cotton T-shirt' },
} as const;
const BOTTOM = {
  id: 'garment-bottom',
  photo: samplePhotos.bottom,
  description: { kind: 'bottom', summary: 'straight blue trousers' },
} as const;
const COAT = {
  id: 'garment-coat',
  photo: samplePhotos.outerwear,
  description: { kind: 'outerwear', summary: 'long tan wool coat' },
} as const;

export function testDescribeGarment(describeGarment: DescribeGarment) {
  describe('describeGarment follows the contract', () => {
    it(
      'gives a kind and a summary',
      async () => {
        const { kind, summary } = await describeGarment({
          jobId: 'describe',
          photo: samplePhotos.top,
        });
        expect(GARMENT_KINDS).toContain(kind);
        expect(summary.trim()).not.toBe('');
      },
      TIMEOUT_MS,
    );

    it(
      'rejects a file that is not a picture',
      async () => {
        await expect(
          describeGarment({ jobId: 'describe-broken', photo: NOT_A_PICTURE }),
        ).rejects.toBeInstanceOf(Error);
      },
      TIMEOUT_MS,
    );
  });
}

export function testChooseOutfits(chooseOutfits: ChooseOutfits) {
  describe('chooseOutfits follows the contract', () => {
    const closets = [
      ['one garment', [TOP]],
      ['three garments', [COAT, BOTTOM, TOP]],
    ] as const;
    const cases = closets.flatMap(([closet, garments]) =>
      IDEAS.map(([from, idea]) => ({ closet, garments, from, idea })),
    );

    it.each(cases)(
      'dresses every mood from $closet, asked with $from',
      async ({ closet, garments, from, idea }) => {
        const outfits = await chooseOutfits({ jobId: `choose/${closet}/${from}`, garments, idea });
        const owned = garments.map((garment) => garment.id);
        for (const mood of MOODS) {
          const { garmentIds, missingPiece } = outfits[mood];
          expect(garmentIds.length).toBeGreaterThan(0);
          expect(new Set(garmentIds).size).toBe(garmentIds.length);
          expect(owned).toEqual(expect.arrayContaining([...garmentIds]));
          if (missingPiece !== null) expect(missingPiece.trim()).not.toBe('');
          // From the skin outward; an outfit may leave the coat out.
          if (garmentIds.includes(COAT.id)) expect(garmentIds.at(-1)).toBe(COAT.id);
        }
      },
      TIMEOUT_MS,
    );
  });
}

export function testRenderLook(renderLook: RenderLook) {
  describe('renderLook follows the contract', () => {
    const cases = MOODS.flatMap((mood) => IDEAS.map(([from, idea]) => ({ mood, from, idea })));

    it.each(cases)(
      'gives a $mood picture, asked with $from',
      async ({ mood, from, idea }) => {
        const picture = await renderLook({
          jobId: `render/${from}/${mood}`,
          person: [samplePhotos.person],
          garments: [TOP, BOTTOM],
          mood,
          idea,
        });
        expect(picture).toMatch(/^(file|blob|data:image\/)/);
      },
      TIMEOUT_MS,
    );
  });
}

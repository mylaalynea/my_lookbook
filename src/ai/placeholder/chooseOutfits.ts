import type { ChooseOutfits, GarmentKind, Outfit } from '../contract';
import { pretendToWork } from './work';

type Garment = Parameters<ChooseOutfits>[0]['garments'][number];

/** What goes over the body, in order, and its name when the closet has none. */
const LAYERS = [
  { kind: 'shoes', name: 'shoes' },
  { kind: 'outerwear', name: 'jacket' },
  { kind: 'accessory', name: 'scarf' },
] as const satisfies readonly { readonly kind: GarmentKind; readonly name: string }[];

/** Goes by kind alone, and prefers the garments its earlier outfits wear least. */
export const chooseOutfits: ChooseOutfits = async ({ jobId, garments, idea }) => {
  await pretendToWork({ jobId, idea, step: 'choosing', ms: 800 });

  const ofKind = (kind: GarmentKind) =>
    garments.filter((garment) => garment.description.kind === kind);
  const bodies = bodiesFrom(ofKind('top'), ofKind('bottom'), ofKind('one-piece'));
  const shoes = singly(ofKind('shoes'));
  const extras = LAYERS.slice(1)
    .map(({ kind }) => singly(ofKind(kind)))
    .filter((choices) => choices.length > 0);

  const earlier: Garment[][] = [];
  const dress = (extraCount: number): Outfit => {
    // From the skin outward.
    const layers = [bodies, shoes, ...extras.slice(0, extraCount)];
    const worn = layers.reduce<Garment[]>(
      (under, choices) => [...under, ...freshest(choices, under, earlier)],
      [],
    );
    const outfit = worn.length > 0 ? worn : freshest(singly(garments), [], earlier);
    earlier.push(outfit);
    const missing = LAYERS.slice(0, 1 + extraCount).find(({ kind }) => ofKind(kind).length === 0);
    return {
      garmentIds: outfit.map((garment) => garment.id),
      missingPiece: missing?.name ?? null,
    };
  };
  return { safe: dress(0), bolder: dress(1), adventurous: dress(2) };
};

/** Everything that can be worn next to the skin; half an outfit only when there is no whole one. */
function bodiesFrom(tops: Garment[], bottoms: Garment[], onePieces: Garment[]): Garment[][] {
  const separates = tops.flatMap((top) => bottoms.map((bottom) => [top, bottom]));
  const whole = [...separates, ...singly(onePieces)];
  return whole.length > 0 ? whole : singly([...tops, ...bottoms]);
}

function singly(garments: readonly Garment[]): Garment[][] {
  return garments.map((garment) => [garment]);
}

/**
 * The choice that, over what is already on, repeats the fewest earlier outfits, then the one whose
 * garments they wear least; nothing when there is no choice.
 */
function freshest(choices: Garment[][], under: Garment[], earlier: Garment[][]): Garment[] {
  const timesWorn = (garments: Garment[]) =>
    earlier.filter((outfit) => garments.every((garment) => outfit.includes(garment))).length;
  const repeats = (choice: Garment[]) => timesWorn([...under, ...choice]);
  const wearPerGarment = (choice: Garment[]) =>
    choice.reduce((sum, garment) => sum + timesWorn([garment]), 0) / choice.length;
  const [first = []] = [...choices].sort(
    (a, b) => repeats(a) - repeats(b) || wearPerGarment(a) - wearPerGarment(b),
  );
  return first;
}

import type { GarmentKind } from '../ai/contract';
import type { Garment } from './garment';

/** What every outfit needs. A one-piece is both a top and a bottom. */
export type NeededKind = Extract<GarmentKind, 'top' | 'bottom' | 'shoes'>;

/**
 * The first thing these clothes lack for a whole outfit; null when they have it all. Null too while
 * the AI is still reading one, because that may be it, and when it has read none.
 */
export function missingKind(garments: readonly Pick<Garment, 'reading'>[]): NeededKind | null {
  if (garments.some(({ reading }) => reading.status === 'waiting')) return null;
  const kinds = new Set(
    garments.flatMap(({ reading }) =>
      reading.status === 'read' ? [reading.description.kind] : [],
    ),
  );
  if (kinds.size === 0) return null;
  if (!kinds.has('one-piece')) {
    if (!kinds.has('top')) return 'top';
    if (!kinds.has('bottom')) return 'bottom';
  }
  return kinds.has('shoes') ? null : 'shoes';
}

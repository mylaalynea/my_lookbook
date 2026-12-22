import { describe, expect, it } from '@jest/globals';

import type { GarmentKind } from '../ai/contract';
import type { GarmentReading } from './garment';
import { missingKind } from './missingKind';

const read = (kind: GarmentKind): GarmentReading => ({
  status: 'read',
  description: { kind, summary: kind },
});
const missingFrom = (...readings: GarmentReading[]) =>
  missingKind(readings.map((reading) => ({ reading })));

describe('missingKind', () => {
  it.each<[missing: string | null, has: GarmentKind[]]>([
    [null, []],
    ['top', ['shoes', 'bottom']],
    ['bottom', ['top', 'shoes']],
    ['shoes', ['top', 'bottom', 'outerwear']],
    ['shoes', ['one-piece']],
    [null, ['one-piece', 'shoes']],
    [null, ['top', 'bottom', 'shoes']],
  ])('is %s with %j', (missing, has) => {
    expect(missingFrom(...has.map(read))).toBe(missing);
  });

  it('waits until every garment is read', () => {
    expect(missingFrom(read('one-piece'), { status: 'waiting' })).toBeNull();
  });

  it('does not count a garment that can not be read', () => {
    expect(missingFrom(read('one-piece'), { status: 'failed' })).toBe('shoes');
    expect(missingFrom({ status: 'failed' })).toBeNull();
  });
});

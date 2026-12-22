import { Entity } from '@data-client/endpoint';
import { useQuery } from '@data-client/react';

import type { PhotoId } from '../photos/photo';
import { recordStore } from '../records/recordStore';

/** The person the app dresses. There is one, so there is one record. */
export class Person extends Entity {
  readonly id = 'me';
  /** Stills from their video, in filming order. */
  readonly stillIds: readonly PhotoId[] = [];
  readonly filmedAt: number = 0;

  static key = 'Person';
}

export const personStore = recordStore(Person);

/** Undefined until they have filmed themselves. */
export function usePerson(): Person | undefined {
  return useQuery(Person, { id: 'me' });
}

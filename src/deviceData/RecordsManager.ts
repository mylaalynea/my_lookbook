import type { Entity } from '@data-client/endpoint';
import type { Controller, Manager, Middleware } from '@data-client/react';

import { garmentStore } from '../closet/garment';
import { lookRequestStore } from '../looks/lookRequest';
import { personStore } from '../person/person';
import type { RecordStore } from '../records/recordStore';

/** Passes every record written on the device to Data Client, so the screens showing it redraw. */
export class RecordsManager implements Manager {
  private controller!: Controller;
  private unsubscribes: readonly (() => void)[] = [];

  middleware: Middleware = (controller) => {
    this.controller = controller;
    return (next) => next;
  };

  init() {
    this.unsubscribes = [
      this.follow(personStore),
      this.follow(garmentStore),
      this.follow(lookRequestStore),
    ];
  }

  cleanup() {
    this.unsubscribes.forEach((unsubscribe) => unsubscribe());
  }

  private follow<E extends Entity & { readonly id: string }>(store: RecordStore<E>) {
    return store.subscribe((record) => void this.controller.set([store.entity], [record]));
  }
}

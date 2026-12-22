import type { Manager, Middleware } from '@data-client/react';

import { resumeLooks } from './looks';

/** Finishes, once the app opens, the looks it was making when it last closed. */
export class ResumeLooksManager implements Manager {
  middleware: Middleware = () => (next) => next;

  init() {
    resumeLooks();
  }

  cleanup() {}
}

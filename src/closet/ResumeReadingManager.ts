import type { Manager, Middleware } from '@data-client/react';

import { resumeReading } from './readGarments';

/** Goes on, once the app opens, with the clothes it was reading. */
export class ResumeReadingManager implements Manager {
  middleware: Middleware = () => (next) => next;

  init() {
    void resumeReading();
  }

  cleanup() {}
}

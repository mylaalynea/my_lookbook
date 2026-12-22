import type { ReactElement } from 'react';
import { renderRouter } from 'expo-router/testing-library';

import RootLayout from '../app/_layout';

// Data Client's cache clean-up, which runs once a test moves the clock five minutes, waits for an
// idle moment. React Native offers this and Jest doesn't.
globalThis.requestIdleCallback ??= (callback) => Number(setTimeout(callback, 0));

/**
 * Draws one screen the way the app does: the app's own layout (device data, theme, safe area) and
 * router around it. `url` is the screen's address, search params included. Every other route is an
 * empty page, so a test can check where the screen leads: `expect(screen).toHavePathname('/film')`.
 * Turns on Jest's fake timers. Put records in the stores before the call, or in `act` after it.
 */
export function renderScreen(element: ReactElement, { url = '/' }: { readonly url?: string } = {}) {
  const route = new URL(url, 'https://app').pathname.slice(1) || 'index';
  return renderRouter(
    { _layout: RootLayout, '[...others]': () => null, [route]: () => element },
    { initialUrl: url },
  );
}

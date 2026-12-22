import { AsyncBoundary, useSuspense } from '@data-client/react';
import { useSyncExternalStore, type PropsWithChildren } from 'react';

import { getDeviceData } from './getDeviceData';

const subscribeToNothing = () => () => {};

/**
 * Draws its children once the records on the device are loaded, so nothing below it checks for "not
 * loaded yet". The pre-rendered page can't read the device, so it stays empty until it is hydrated.
 */
export function DeviceData({ children }: PropsWithChildren) {
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  if (!hydrated) return null;
  return (
    <AsyncBoundary fallback={null}>
      <Loaded>{children}</Loaded>
    </AsyncBoundary>
  );
}

function Loaded({ children }: PropsWithChildren) {
  useSuspense(getDeviceData);
  return children;
}

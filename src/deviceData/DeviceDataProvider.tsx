import { DataProvider, GCPolicy, getDefaultManagers } from '@data-client/react';
import { useState, type PropsWithChildren } from 'react';

import { ResumeReadingManager } from '../closet/ResumeReadingManager';
import { ResumeLooksManager } from '../looks/ResumeLooksManager';
import { RecordsManager } from './RecordsManager';

const managers = () => [
  new RecordsManager(),
  new ResumeReadingManager(),
  new ResumeLooksManager(),
  ...getDefaultManagers(),
];

/** Data Client for the whole app, fed by the records on the device. */
export function DeviceDataProvider({ children }: PropsWithChildren) {
  // Never forgets: by default, a record no screen has shown for two minutes goes missing from lists.
  const [gcPolicy] = useState(() => new GCPolicy({ expiresAt: () => Infinity }));
  return (
    <DataProvider managers={managers} gcPolicy={gcPolicy}>
      {children}
    </DataProvider>
  );
}

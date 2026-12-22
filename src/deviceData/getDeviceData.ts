import { Endpoint } from '@data-client/endpoint';

import { garmentStore } from '../closet/garment';
import { lookRequestStore } from '../looks/lookRequest';
import { personStore } from '../person/person';

/** Every record on the device. After this first read, `RecordsManager` brings the changes. */
export const getDeviceData = new Endpoint(
  // Reads before any `await`, so no write falls between the read and the answer.
  async () => ({
    person: personStore.all(),
    garments: garmentStore.all(),
    lookRequests: lookRequestStore.all(),
  }),
  {
    name: 'getDeviceData',
    schema: {
      person: [personStore.entity],
      garments: [garmentStore.entity],
      lookRequests: [lookRequestStore.entity],
    },
    dataExpiryLength: Infinity,
  },
);

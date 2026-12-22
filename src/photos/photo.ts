/** A picture this device can read now: `file:` or `data:` on iOS, `blob:` or `data:` on web. */
export type PhotoUri = string;

/** A picture the app keeps. Records hold this, never a path: iOS moves the app's folder. */
export type PhotoId = string;

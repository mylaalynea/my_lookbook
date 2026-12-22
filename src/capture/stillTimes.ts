const STILLS = 8;

/**
 * Evenly spaced moments in a video, in the unit of `duration`. Each is the middle of its eighth, so
 * none is the first or last frame, which can be blank.
 */
export function stillTimes(duration: number | null | undefined): number[] {
  // A recording made in a browser can report no length, or an endless one.
  if (!duration || !Number.isFinite(duration)) throw new Error(`Video of length ${duration}`);
  return Array.from({ length: STILLS }, (_, index) => ((index + 0.5) * duration) / STILLS);
}

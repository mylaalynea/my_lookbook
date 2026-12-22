import type { ImagePickerAsset } from 'expo-image-picker';
import { getThumbnailAsync } from 'expo-video-thumbnails';

import { stillTimes } from './stillTimes';

/**
 * Gives `onStill` a full-size still of each evenly spaced moment, in order. Each is a temporary file
 * for `onStill` to delete, and the next is made only when `onStill` is done.
 */
export async function forEachStill(
  video: ImagePickerAsset,
  onStill: (still: string) => Promise<void>,
): Promise<void> {
  // Milliseconds here; seconds on web. The native side takes only whole ones.
  for (const time of stillTimes(video.duration)) {
    const still = await getThumbnailAsync(video.uri, { time: Math.round(time) });
    await onStill(still.uri);
  }
}

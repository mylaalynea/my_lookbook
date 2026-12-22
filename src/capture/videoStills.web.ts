import type { ImagePickerAsset } from 'expo-image-picker';

import { stillTimes } from './stillTimes';

/** The browser's version of `videoStills.ts`. */
export async function forEachStill(
  { uri }: ImagePickerAsset,
  onStill: (still: string) => Promise<void>,
): Promise<void> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    const loaded = nextEvent(video, 'loadeddata');
    video.src = uri;
    await loaded;

    for (const time of stillTimes(video.duration)) {
      const seeked = nextEvent(video, 'seeked');
      video.currentTime = time;
      await seeked;
      await onStill(await currentFrame(video));
    }
  } finally {
    // Frees the decoder now: browsers allow only a few.
    video.removeAttribute('src');
    video.load();
  }
}

function nextEvent(video: HTMLVideoElement, name: 'loadeddata' | 'seeked'): Promise<void> {
  return new Promise((resolve, reject) => {
    video.addEventListener(name, () => resolve(), { once: true });
    video.addEventListener(
      'error',
      () => reject(new Error(`Can't play the video: ${video.error?.message}`)),
      { once: true },
    );
  });
}

async function currentFrame(video: HTMLVideoElement): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas to draw the video on');
  context.drawImage(video, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('The video has no picture')),
      'image/jpeg',
      1,
    );
  });
}

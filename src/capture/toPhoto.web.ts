import type { PhotoUri } from '../photos/photo';
import type { PhotoAnswer } from './answerPhotos';
import { discard } from './discard';

interface Job {
  readonly temporary: string;
  readonly resolve: (photo: PhotoUri) => void;
  readonly reject: (reason: unknown) => void;
}

const waiting: Job[] = [];
let lines = 0;

/** Each line of work holds one full-size picture, tens of megabytes. One core stays for the page. */
const mostLines = () => Math.max(1, Math.min(3, navigator.hardwareConcurrency - 1));

/**
 * The browser's version of `toPhoto.ts`. It works in workers, so the page stays quick meanwhile. In
 * the page, Chromium also holds back each `canvas.toBlob()` for about a second while it is busy.
 */
export async function toPhoto(temporary: string): Promise<PhotoUri> {
  try {
    return await new Promise<PhotoUri>((resolve, reject) => {
      waiting.push({ temporary, resolve, reject });
      if (lines < mostLines()) void work();
    });
  } finally {
    discard(temporary);
  }
}

/** Does the waiting jobs one by one, then ends its workers: the HEIC converter takes much memory. */
async function work(): Promise<void> {
  lines += 1;
  let photoWorker: Worker | undefined;
  let heicWorker: Worker | undefined;
  for (let job = waiting.shift(); job; job = waiting.shift()) {
    try {
      photoWorker ??= new Worker(new URL('./photoWorker', import.meta.url));
      let answer = await ask(photoWorker, job.temporary);
      if ('isHeic' in answer) {
        heicWorker ??= new Worker(new URL('./heicWorker', import.meta.url));
        answer = await ask(heicWorker, job.temporary);
      }
      if (!('photo' in answer)) throw new Error('error' in answer ? answer.error : 'No photo');
      job.resolve(URL.createObjectURL(answer.photo));
    } catch (error) {
      job.reject(error);
    }
  }
  photoWorker?.terminate();
  heicWorker?.terminate();
  lines -= 1;
}

function ask(worker: Worker, uri: string): Promise<PhotoAnswer> {
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<PhotoAnswer>) => resolve(data);
    // It could not be loaded, or broke.
    worker.onerror = ({ message }) => reject(new Error(`A photo worker failed: ${message}`));
    worker.postMessage(uri);
  });
}

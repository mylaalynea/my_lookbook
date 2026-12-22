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
  let workers = new Workers();
  for (let job = waiting.shift(); job; job = waiting.shift()) {
    try {
      job.resolve(URL.createObjectURL(await workers.makePhoto(job.temporary)));
    } catch (error) {
      job.reject(error);
      if (error instanceof BrokenWorker) {
        workers.end();
        workers = new Workers();
      }
    }
  }
  workers.end();
  lines -= 1;
}

/** It never answers again, unlike one that only couldn't open a picture. */
class BrokenWorker extends Error {}

/** One line's two workers, each started when it is first needed. */
class Workers {
  private photoWorker?: Worker;
  private heicWorker?: Worker;

  async makePhoto(uri: string): Promise<Blob> {
    this.photoWorker ??= new Worker(new URL('./photoWorker', import.meta.url));
    let answer = await ask(this.photoWorker, uri);
    if ('isHeic' in answer) {
      this.heicWorker ??= new Worker(new URL('./heicWorker', import.meta.url));
      answer = await ask(this.heicWorker, uri);
    }
    if ('photo' in answer) return answer.photo;
    throw new Error('error' in answer ? answer.error : 'The HEIC converter gave no photo');
  }

  end(): void {
    this.photoWorker?.terminate();
    this.heicWorker?.terminate();
  }
}

function ask(worker: Worker, uri: string): Promise<PhotoAnswer> {
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<PhotoAnswer>) => resolve(data);
    // It could not be loaded, or broke.
    worker.onerror = ({ message }) => reject(new BrokenWorker(message));
    worker.postMessage(uri);
  });
}

export type PhotoAnswer =
  | { readonly photo: Blob }
  /** The browser can't open this HEIC picture; `heicWorker.ts` can. */
  | { readonly isHeic: true }
  | { readonly error: string };

/** Makes this file's worker answer the address of each picture it is sent, one at a time. */
export function answerPhotos(answer: (file: Blob) => Promise<PhotoAnswer>): void {
  // The app's types have a page's `globalThis`, not a worker's.
  const worker = globalThis as unknown as {
    onmessage: (event: MessageEvent<string>) => void;
    postMessage: (answer: PhotoAnswer) => void;
  };
  worker.onmessage = async ({ data: uri }) => {
    try {
      worker.postMessage(await answer(await (await fetch(uri)).blob()));
    } catch (error) {
      worker.postMessage({ error: String(error) });
    }
  };
}

/** One character for each byte. */
export async function latin1(bytes: Blob): Promise<string> {
  return new TextDecoder('latin1').decode(await bytes.arrayBuffer());
}

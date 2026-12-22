import { useState } from 'react';

import type { SaveOutcome } from '../capture/capture';

/**
 * For a dialog that changes the closet: it stays open until the change is saved,
 * and longer when there is something to say about it.
 */
export function useClosetChange(onOpenChange: (open: boolean) => void) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  return {
    busy,
    notice,
    // The dialog stays open under the camera and the photo library: iOS shows them on top of it, and
    // closing it first would close them too.
    change: async (makeChange: () => SaveOutcome | Promise<SaveOutcome>) => {
      setBusy(true);
      setNotice(null);
      const result = await outcomeOf(makeChange);
      setBusy(false);
      setNotice(result.notice);
      onOpenChange(!result.saved || result.notice !== null);
    },
    close: () => {
      // The change under way decides whether it closes, so it can't close or reopen it later.
      if (busy) return;
      setNotice(null);
      onOpenChange(false);
    },
  };
}

async function outcomeOf(
  makeChange: () => SaveOutcome | Promise<SaveOutcome>,
): Promise<SaveOutcome> {
  try {
    return await makeChange();
  } catch (error) {
    console.error('Could not change the closet', error);
    return { saved: false, notice: "That couldn't be saved. Try again." };
  }
}

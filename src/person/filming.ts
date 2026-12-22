import { Entity } from '@data-client/endpoint';
import { useController, useQuery } from '@data-client/react';
import { useEffect } from 'react';

import { captureAndSave, filmPerson, type SaveOutcome } from '../capture/capture';
import { savePerson } from './savePerson';

/**
 * The video being filmed and read. Kept with the app's shared data and not by the screen, because
 * reading goes on after the person leaves; kept in no record, because closing the app ends it.
 */
class Filming extends Entity {
  readonly id = 'me';
  readonly underWay: boolean = false;
  /** What to tell the person about the last try; null when it went well. */
  readonly notice: string | null = null;

  static key = 'Filming';
}

const ME = { id: 'me' } as const;

export function useFilming() {
  const controller = useController();
  const { underWay, notice } = useQuery(Filming, ME) ?? new Filming();
  const set = (state: Pick<Filming, 'underWay' | 'notice'>) =>
    controller.set(Filming, ME, { ...ME, ...state });
  // Told once: whoever leaves has read it, and it shouldn't greet them the next time.
  useEffect(() => () => void controller.set(Filming, ME, { ...ME, notice: null }), [controller]);
  return {
    underWay,
    notice,
    /** Films, and keeps the stills. Gives whether there is a new video of the person. */
    film: async (): Promise<boolean> => {
      void set({ underWay: true, notice: null });
      const result = await filmAndSave();
      void set({ underWay: false, notice: result.notice });
      return result.saved;
    },
  };
}

async function filmAndSave(): Promise<SaveOutcome> {
  const filmedAt = Date.now();
  try {
    return await captureAndSave(filmPerson, (stills) => savePerson(stills, filmedAt));
  } catch (error) {
    console.error(error);
    return { saved: false, notice: "Your video couldn't be saved. Try again." };
  }
}

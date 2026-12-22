import type { Mood, RenderLook } from '../contract';
import { drawLook } from './drawLook';
import { pretendToWork } from './work';

/** Each mood takes longer than the last, so the looks arrive one by one. */
const RENDER_MS: Record<Mood, number> = { safe: 1500, bolder: 3000, adventurous: 4500 };

export const renderLook: RenderLook = async ({ jobId, person, garments, mood, idea }) => {
  await pretendToWork({ jobId, idea, step: mood, ms: RENDER_MS[mood] });
  return drawLook({ person: person[0]!, garments: garments.map(({ photo }) => photo), mood });
};

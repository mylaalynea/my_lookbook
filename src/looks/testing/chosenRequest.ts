import type { Mood } from '../../ai/contract';
import type { RecordOf } from '../../records/recordStore';
import type { Look, LookPicture, LookRequest } from '../lookRequest';

/** For tests: a request whose outfits are chosen. Looks not in `pictures` are still developing. */
export function chosenRequest({
  pictures = {},
  ...rest
}: Partial<Pick<LookRequest, 'id' | 'askedAt' | 'idea' | 'savedMood'>> & {
  readonly pictures?: Partial<Record<Mood, LookPicture>>;
}): RecordOf<LookRequest> {
  const look = (mood: Mood): Look => ({
    outfit: { garmentIds: ['g'] },
    picture: pictures[mood] ?? { status: 'developing' },
  });
  return {
    id: 'r',
    askedAt: 1,
    idea: { words: 'Rooftop dinner', photoId: null },
    savedMood: null,
    ...rest,
    outfits: {
      status: 'chosen',
      looks: { safe: look('safe'), bolder: look('bolder'), adventurous: look('adventurous') },
    },
  };
}

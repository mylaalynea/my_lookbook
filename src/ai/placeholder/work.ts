import type { Idea, Mood } from '../contract';

export function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const SLOW_MS = 30_000;
const alreadyFailed = new Set<string>();

/**
 * Takes as long as an AI might, and obeys the words that ask for trouble. `[slow]` takes 30
 * seconds. `[fail <step>]` rejects the first call with each `jobId`, so trying again works; the app
 * forgets which calls those were when it relaunches.
 */
export async function pretendToWork(job: {
  readonly jobId: string;
  readonly idea: Idea;
  readonly step: 'choosing' | Mood;
  readonly ms: number;
}): Promise<void> {
  const words = job.idea.words.toLowerCase();
  const fails = words.includes(`[fail ${job.step}]`) && !alreadyFailed.has(job.jobId);
  if (fails) alreadyFailed.add(job.jobId);
  await pause(words.includes('[slow]') ? SLOW_MS : job.ms);
  if (fails) throw new Error(`The request asked for this failure: [fail ${job.step}]`);
}

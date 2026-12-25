import type { Day } from './calendar';

/** The chosen Option id for each marked day. Empty Days are absent. */
export type Marks = Record<Day, string>;
export type MarksByTracker = Record<string, Marks>;

export const marksKey = (year: number) => ['marks', year];
export const yearOf = (day: Day) => Number(day.slice(0, 4));

export function withMark(
  all: MarksByTracker,
  { trackerId, day, optionId }: { trackerId: string; day: Day; optionId: string | null },
): MarksByTracker {
  const marks = { ...all[trackerId] };
  if (optionId) marks[day] = optionId;
  else delete marks[day];
  return { ...all, [trackerId]: marks };
}

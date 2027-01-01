import { type Day, daysInMonth } from './calendar';
import { type Marks, yearOf } from './marksCache';
import type { Option } from './trackers';

export type CountedOption = Option & { days: number };

/** How many days of one year each Option was marked on. The order of the Options is kept. */
export function countDays(options: Option[], marks: Marks): CountedOption[] {
  const days = new Map<string, number>();
  for (const id of Object.values(marks)) days.set(id, (days.get(id) ?? 0) + 1);
  return options.map((o) => ({ ...o, days: days.get(o.id) ?? 0 }));
}

export const formatDays = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`;

/** The year's length is shown only once the year is over: before that it would read as a shortfall. */
export function summarize(options: CountedOption[], year: number, today: Day): string {
  const colored = options.reduce((sum, o) => sum + o.days, 0);
  if (year >= yearOf(today)) return `${formatDays(colored)} colored`;
  let length = 0;
  for (let month = 1; month <= 12; month++) length += daysInMonth(year, month);
  return `${colored} of ${length} days colored`;
}

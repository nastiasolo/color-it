import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import type { Day } from './calendar';
import { type Marks, type MarksByTracker, marksKey, withMark, yearOf } from './marksCache';
import { useOutbox } from './outbox';
import { supabase } from './supabase';

const NONE: Marks = {};

const yearQuery = (year: number) => ({
  queryKey: marksKey(year),
  queryFn: async (): Promise<MarksByTracker> => {
    const { data, error } = await supabase.rpc('marks_in_year', { p_year: year });
    if (error) throw error;
    return Object.fromEntries(data.map((row) => [row.tracker_id, row.marks as Marks]));
  },
});

/**
 * Marks of every Tracker in one year, with taps still waiting to sync laid on top.
 * `marksOf` is undefined until the year has loaded.
 */
export function useYearMarks(year: number) {
  const { data, isError, refetch } = useQuery(yearQuery(year));
  const { changes } = useOutbox();
  const all = useMemo(
    () => data && changes.filter((c) => yearOf(c.day) === year).reduce(withMark, data),
    [data, changes, year],
  );
  return {
    marksOf: all && ((trackerId: string) => all[trackerId] ?? NONE),
    failed: isError && !data,
    retry: () => void refetch(),
  };
}

/** Loads next year during December, so 1 January can be coloured without a connection. */
export function usePrepareNextYear(today: Day) {
  useQuery({ ...yearQuery(yearOf(today) + 1), enabled: today.slice(5, 7) === '12' });
}

export function useSetMark() {
  const { add } = useOutbox();
  return useCallback(
    (trackerId: string, day: Day, optionId: string | null) =>
      add({ trackerId, day, optionId, tappedAt: new Date().toISOString() }),
    [add],
  );
}

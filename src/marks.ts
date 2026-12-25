import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Day } from './calendar';
import { supabase } from './supabase';

/** The chosen Option id for each marked day. Empty Days are absent. */
export type Marks = Record<Day, string>;
type MarksByTracker = Record<string, Marks>;

interface MarkChange {
  trackerId: string;
  day: Day;
  /** Null clears the day. */
  optionId: string | null;
  tappedAt: string;
}

const NONE: Marks = {};
const keyFor = (year: number) => ['marks', year];
const yearOf = (day: Day) => Number(day.slice(0, 4));

async function fetchMarks(year: number): Promise<MarksByTracker> {
  const { data, error } = await supabase.rpc('marks_in_year', { p_year: year });
  if (error) throw error;
  return Object.fromEntries(data.map((row) => [row.tracker_id, row.marks as Marks]));
}

/** Marks of every Tracker in one year. `marksOf` is undefined until they have loaded. */
export function useYearMarks(year: number) {
  const { data, isError, refetch } = useQuery({ queryKey: keyFor(year), queryFn: () => fetchMarks(year) });
  return {
    marksOf: data && ((trackerId: string) => data[trackerId] ?? NONE),
    failed: isError && !data,
    retry: () => void refetch(),
  };
}

function withMark(all: MarksByTracker = {}, { trackerId, day }: MarkChange, optionId: string | null): MarksByTracker {
  const marks = { ...all[trackerId] };
  if (optionId) marks[day] = optionId;
  else delete marks[day];
  return { ...all, [trackerId]: marks };
}

/** Shows a Mark at once and saves it. If saving fails, the day goes back to what it was. */
export function useSetMark() {
  const client = useQueryClient();
  const { mutate, isError } = useMutation({
    mutationKey: ['set-mark'],
    mutationFn: async ({ trackerId, day, optionId, tappedAt }: MarkChange) => {
      const { error } = await supabase
        .from('marks')
        .upsert({ tracker_id: trackerId, day, option_id: optionId, tapped_at: tappedAt });
      if (error) throw error;
    },
    onMutate: async (change) => {
      const key = keyFor(yearOf(change.day));
      await client.cancelQueries({ queryKey: key });
      const before = client.getQueryData<MarksByTracker>(key)?.[change.trackerId]?.[change.day] ?? null;
      client.setQueryData<MarksByTracker>(key, (all) => withMark(all, change, change.optionId));
      return { before };
    },
    onError: (_error, change, context) => {
      if (!context) return;
      client.setQueryData<MarksByTracker>(keyFor(yearOf(change.day)), (all) => {
        const current = all?.[change.trackerId]?.[change.day] ?? null;
        // A newer tap on the same day must not be undone by an older failure.
        return current === change.optionId ? withMark(all, change, context.before) : all;
      });
    },
    onSettled: (_data, _error, change) => {
      // Reload only after the last of several quick taps, so a reply does not flash an older state.
      if (client.isMutating({ mutationKey: ['set-mark'] }) === 1) {
        void client.invalidateQueries({ queryKey: keyFor(yearOf(change.day)) });
      }
    },
  });

  return {
    setMark: (trackerId: string, day: Day, optionId: string | null) =>
      mutate({ trackerId, day, optionId, tappedAt: new Date().toISOString() }),
    failed: isError,
  };
}

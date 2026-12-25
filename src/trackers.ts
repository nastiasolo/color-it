import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

export const MAX_OPTIONS = 12;

export interface Option {
  id: string;
  label: string;
  color: string;
}

export interface Tracker {
  id: string;
  name: string;
  archived: boolean;
  legend: Option[];
  /** `used` is false when no day shows it, as far as the server knows. */
  archivedOptions: (Option & { used: boolean })[];
}

export interface TrackerDraft {
  id: string;
  name: string;
  legend: Option[];
  removed: string[];
  create: boolean;
}

const KEY = ['trackers'];

/** Every Option a Mark may use, archived ones included. */
export function optionsById(tracker: Tracker): Map<string, Option> {
  return new Map([...tracker.legend, ...tracker.archivedOptions].map((o) => [o.id, o]));
}

async function fetchTrackers(): Promise<Tracker[]> {
  const { data, error } = await supabase
    .from('trackers')
    .select('id, name, archived_at, options (id, label, color, position, archived_at, used)')
    .order('position')
    .order('created_at')
    .order('position', { referencedTable: 'options' });
  if (error) throw error;
  return data.map((t) => {
    return {
      id: t.id,
      name: t.name,
      archived: t.archived_at !== null,
      legend: t.options.filter((o) => !o.archived_at).map(({ id, label, color }) => ({ id, label, color })),
      archivedOptions: t.options
        .filter((o) => o.archived_at)
        .map(({ id, label, color, used }) => ({ id, label, color, used: used === true })),
    };
  });
}

export function useTrackers() {
  return useQuery({ queryKey: KEY, queryFn: fetchTrackers });
}

/** Runs a change, then waits for the fresh list so the next screen shows it. */
function useTrackerChange<T>(change: (input: T) => PromiseLike<{ error: unknown }>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: T) => {
      const { error } = await change(input);
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
    // Not awaited: offline, the reload retries for a while and would hold back the error message.
    onError: () => void client.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSaveTracker() {
  return useTrackerChange((draft: TrackerDraft) =>
    supabase.rpc('save_tracker', {
      p_id: draft.id,
      p_name: draft.name,
      p_options: draft.legend.map(({ id, label, color }) => ({ id, label, color })),
      p_removed: draft.removed,
      p_create: draft.create,
    }),
  );
}

export function useArchiveTracker() {
  return useTrackerChange(({ id, archived }: { id: string; archived: boolean }) =>
    supabase
      .from('trackers')
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq('id', id),
  );
}

export function useDeleteTracker() {
  return useTrackerChange((id: string) => supabase.from('trackers').delete().eq('id', id));
}

export function useReorderTrackers() {
  const client = useQueryClient();
  const { mutate, isError } = useTrackerChange((ids: string[]) => supabase.rpc('reorder_trackers', { p_ids: ids }));
  const reorder = (ordered: Tracker[]) => {
    // Shown at once; if saving fails, the refetch puts the saved order back.
    void client.cancelQueries({ queryKey: KEY });
    client.setQueryData<Tracker[]>(KEY, (all = []) => [...ordered, ...all.filter((t) => t.archived)]);
    mutate(ordered.map((t) => t.id));
  };
  return { reorder, isError };
}

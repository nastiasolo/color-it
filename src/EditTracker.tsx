import { useLocation } from 'wouter';
import { TrackerForm } from './TrackerForm';
import { type Tracker, useArchiveTracker } from './trackers';

export function EditTracker({ tracker }: { tracker: Tracker }) {
  const [, navigate] = useLocation();
  const archive = useArchiveTracker();
  const leave = () => navigate('/', { replace: true });

  return (
    <main>
      <TrackerForm title="Edit tracker" submitLabel="Save" initial={tracker} create={false} onSaved={leave} />
      <div className="archive">
        <button
          type="button"
          className="secondary"
          disabled={archive.isPending}
          onClick={() => archive.mutate({ id: tracker.id, archived: true }, { onSuccess: leave })}
        >
          Archive tracker
        </button>
        <p className="hint">Hides it from your list. You can bring it back in Settings.</p>
        {archive.isError && (
          <p className="error" role="alert">
            Couldn't archive. Check your connection and try again.
          </p>
        )}
      </div>
    </main>
  );
}

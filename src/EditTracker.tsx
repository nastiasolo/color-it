import { useLocation } from 'wouter';
import { TrackerForm } from './TrackerForm';
import { type Tracker, useArchiveTracker } from './trackers';

export function EditTracker({ tracker }: { tracker: Tracker }) {
  const [, navigate] = useLocation();
  const archive = useArchiveTracker();
  const page = `/trackers/${tracker.id}`;

  return (
    <main>
      <TrackerForm
        title="Edit tracker"
        submitLabel="Save"
        initial={{ ...tracker, archivedOptions: tracker.archivedOptions.filter((o) => o.used) }}
        create={false}
        cancelHref={page}
        onSaved={() => navigate(page, { replace: true })}
      />
      <div className="archive">
        <button
          type="button"
          className="secondary"
          disabled={archive.isPending}
          onClick={() => archive.mutate({ id: tracker.id, archived: true }, { onSuccess: () => navigate('/', { replace: true }) })}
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

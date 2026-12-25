import { Link } from 'wouter';
import { usePrepareNextYear, useSetMark, useYearMarks } from './marks';
import { SortableList } from './SortableList';
import { SyncStatus } from './SyncStatus';
import { TrackerCard } from './TrackerCard';
import { type Tracker, useReorderTrackers } from './trackers';
import { useToday } from './useToday';

export function Home({ trackers }: { trackers: Tracker[] }) {
  const today = useToday();
  const { marksOf, failed: loadFailed, retry } = useYearMarks(Number(today.slice(0, 4)));
  usePrepareNextYear(today);
  const setMark = useSetMark();
  const { reorder, isError: orderFailed } = useReorderTrackers();
  const active = trackers.filter((t) => !t.archived);

  return (
    <main>
      <header className="bar">
        <h1>Color It</h1>
        <Link href="/settings" className="quiet">
          Settings
        </Link>
      </header>
      <SyncStatus />

      {loadFailed && active.length > 0 && (
        <div className="load-error" role="alert">
          <p className="error">Couldn't load your colored days. Check your connection and try again.</p>
          <button type="button" className="secondary" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {active.length === 0 ? (
        <p className="empty">Pick something to track, choose your colors, and color in one square a day.</p>
      ) : (
        <SortableList items={active} nameOf={(t) => t.name} onReorder={reorder} className="cards">
          {(tracker, handle) => (
            <TrackerCard
              tracker={tracker}
              today={today}
              marks={marksOf?.(tracker.id)}
              onMark={(optionId) => setMark(tracker.id, today, optionId)}
              handle={handle}
            />
          )}
        </SortableList>
      )}
      <Link href="/new" className="primary">
        New tracker
      </Link>

      {orderFailed && (
        <p className="notice" role="alert">
          Couldn't save the new order. Check your connection and try again.
        </p>
      )}
    </main>
  );
}

import { Link } from 'wouter';
import { SortableList } from './SortableList';
import { Swatch } from './Swatch';
import { type Tracker, useReorderTrackers } from './trackers';

export function Home({ trackers }: { trackers: Tracker[] }) {
  const { reorder, isError } = useReorderTrackers();
  const active = trackers.filter((t) => !t.archived);

  return (
    <main>
      <header className="bar">
        <h1>Color It</h1>
        <Link href="/settings" className="quiet">
          Settings
        </Link>
      </header>

      {active.length === 0 ? (
        <p className="empty">Pick something to track, choose your colors, and color in one square a day.</p>
      ) : (
        <SortableList items={active} nameOf={(t) => t.name} onReorder={reorder} className="cards">
          {(tracker, handle) => (
            <div className="card-row">
              <Link href={`/trackers/${tracker.id}/edit`} className="card">
                <span className="card-name">{tracker.name}</span>
                <span className="swatches">
                  {tracker.legend.map((o) => (
                    <Swatch key={o.id} color={o.color} />
                  ))}
                </span>
              </Link>
              {handle}
            </div>
          )}
        </SortableList>
      )}
      {isError && (
        <p className="error" role="alert">
          Couldn't save the new order. Check your connection and try again.
        </p>
      )}
      <Link href="/new" className="primary">
        New tracker
      </Link>
    </main>
  );
}

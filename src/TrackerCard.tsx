import { type ReactNode, useCallback, useMemo } from 'react';
import { Link } from 'wouter';
import type { Day } from './calendar';
import type { Marks } from './marksCache';
import { MiniYear } from './MiniYear';
import { Swatch } from './Swatch';
import { type Tracker, optionsById } from './trackers';

interface Props {
  tracker: Tracker;
  today: Day;
  /** Undefined while loading. */
  marks: Marks | undefined;
  onMark: (optionId: string | null) => void;
  handle: ReactNode;
}

export function TrackerCard({ tracker, today, marks, onMark, handle }: Props) {
  const options = useMemo(() => optionsById(tracker), [tracker]);
  const colorOf = useCallback((day: Day) => options.get(marks?.[day] ?? '')?.color, [options, marks]);
  const current = marks && options.get(marks[today] ?? '');

  return (
    <div className="card">
      <MiniYear year={Number(today.slice(0, 4))} colorOf={colorOf} />
      <div className="card-body">
        <div className="card-top">
          <Link href={`/trackers/${tracker.id}`} className="card-name tracker-name">
            {tracker.name}
          </Link>
          {handle}
        </div>
        <p className="hint" aria-live="polite">
          {marks ? (current ? `Today: ${current.label}` : 'Today: not colored yet') : 'Loading…'}
        </p>
        <div className="today-options" role="group" aria-label={`Today in ${tracker.name}`}>
          {tracker.legend.map((o) => {
            const chosen = o.id === current?.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-label={o.label}
                aria-pressed={chosen}
                title={o.label}
                disabled={!marks}
                onClick={() => onMark(chosen ? null : o.id)}
              >
                <Swatch color={o.color} size={26} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { type Day, formatDay } from './calendar';
import { useSetMark, useYearMarks } from './marks';
import { ShareSheet } from './ShareSheet';
import { countDays, summarize } from './stats';
import { StatsSheet } from './StatsSheet';
import { Swatch } from './Swatch';
import { SyncStatus } from './SyncStatus';
import { type Tracker, optionsById } from './trackers';
import { YearGrid } from './YearGrid';

export const FIRST_YEAR = 2000;

export function TrackerPage({ tracker, year, today }: { tracker: Tracker; year: number; today: Day }) {
  const [, navigate] = useLocation();
  const { marksOf, failed: loadFailed, retry } = useYearMarks(year);
  const setMark = useSetMark();
  const [picked, setPicked] = useState<Day | null>(null);
  const [sharing, setSharing] = useState(false);
  const [showingStats, setShowingStats] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);

  const marks = marksOf?.(tracker.id);
  const options = useMemo(() => optionsById(tracker), [tracker]);
  const optionOf = useCallback((day: Day) => options.get(marks?.[day] ?? ''), [options, marks]);
  const colorOf = useCallback((day: Day) => optionOf(day)?.color, [optionOf]);

  const thisYear = Number(today.slice(0, 4));
  const goTo = (next: number) =>
    navigate(next === thisYear ? `/trackers/${tracker.id}` : `/trackers/${tracker.id}/${next}`, { replace: true });

  // Removed colours are explained only in years that still show them.
  const used = new Set(Object.values(marks ?? {}));
  const legend = [...tracker.legend, ...tracker.archivedOptions.filter((o) => used.has(o.id))];
  const counted = countDays(legend, marks ?? {});
  const summary = summarize(counted, year, today);

  const current = picked ? optionOf(picked) : undefined;
  const currentRemoved = current && !tracker.legend.includes(current);

  const choose = (optionId: string | null) => {
    if (picked) setMark(tracker.id, picked, optionId);
    sheet.current?.close();
  };

  return (
    <main>
      <nav className="bar" aria-label="Tracker">
        <Link href="/" className="quiet back">
          All trackers
        </Link>
        <div>
          <button type="button" className="quiet" disabled={!marks} onClick={() => setShowingStats(true)}>
            Stats
          </button>
          <button type="button" className="quiet" disabled={!marks} onClick={() => setSharing(true)}>
            Share
          </button>
          <Link href={`/trackers/${tracker.id}/edit`} className="quiet">
            Edit
          </Link>
        </div>
      </nav>
      <SyncStatus />
      <h1 className="tracker-name">{tracker.name}</h1>

      <ul className="legend">
        {legend.map((o) => (
          <li key={o.id}>
            <Swatch color={o.color} />
            {o.label}
          </li>
        ))}
      </ul>

      <div className="year-nav" role="group" aria-label="Year">
        <button type="button" className="icon" aria-label="Previous year" disabled={year <= FIRST_YEAR} onClick={() => goTo(year - 1)}>
          <Chevron d="M10 3L5 8l5 5" />
        </button>
        <span aria-live="polite">{year}</span>
        <button type="button" className="icon" aria-label="Next year" disabled={year >= thisYear} onClick={() => goTo(year + 1)}>
          <Chevron d="M6 3l5 5-5 5" />
        </button>
      </div>

      {loadFailed && (
        <div className="load-error" role="alert">
          <p className="error">Couldn't load this year. Check your connection and try again.</p>
          <button type="button" className="secondary" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      <YearGrid
        year={year}
        today={today}
        colorOf={colorOf}
        labelOf={(day) => optionOf(day)?.label}
        disabled={!marks}
        onPick={(day) => {
          setPicked(day);
          sheet.current?.showModal();
        }}
      />

      <dialog
        ref={sheet}
        className="sheet"
        aria-labelledby="sheet-title"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="sheet-inner">
          <h2 id="sheet-title">{picked && formatDay(picked)}</h2>
          {currentRemoved && <p className="hint">Now “{current.label}”, a color you removed.</p>}
          <div className="choices">
            {tracker.legend.map((o) => (
              <button key={o.id} type="button" className="choice" aria-pressed={o.id === current?.id} onClick={() => choose(o.id)}>
                <Swatch color={o.color} size={26} />
                {o.label}
              </button>
            ))}
          </div>
          {current && (
            <button type="button" className="secondary" onClick={() => choose(null)}>
              Clear this day
            </button>
          )}
        </div>
      </dialog>

      {showingStats && (
        <StatsSheet year={year} options={counted} summary={summary} onClose={() => setShowingStats(false)} />
      )}
      {sharing && (
        <ShareSheet
          story={{ name: tracker.name, year, legend: counted, summary, colorOf }}
          onClose={() => setSharing(false)}
        />
      )}
    </main>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

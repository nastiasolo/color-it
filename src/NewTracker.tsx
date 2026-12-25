import { useState } from 'react';
import { Link, Redirect, useLocation } from 'wouter';
import { nextColor } from './palette';
import { Swatch } from './Swatch';
import { TEMPLATES } from './templates';
import { TrackerForm } from './TrackerForm';

export function ChooseTemplate() {
  return (
    <main>
      <header className="bar">
        <h1>New tracker</h1>
        <Link href="/" className="quiet">
          Cancel
        </Link>
      </header>
      <Link href="/new/blank" className="primary">
        Start from scratch
      </Link>
      <h2 className="section-title">Or start with an idea</h2>
      <ul className="cards">
        {TEMPLATES.map((t) => (
          <li key={t.slug}>
            <Link href={`/new/${t.slug}`} className="template">
              <span className="template-name tracker-name">{t.name}</span>
              <span className="swatches">
                {t.legend.map((o) => (
                  <Swatch key={o.label} color={o.color} />
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function NewTracker({ slug }: { slug: string }) {
  const [, navigate] = useLocation();
  const template = TEMPLATES.find((t) => t.slug === slug);
  // Kept for the life of the form, so retrying a save cannot create a second tracker.
  const [initial] = useState(() => ({
    id: crypto.randomUUID() as string,
    name: template?.name ?? '',
    legend: (template?.legend ?? [{ label: '', color: nextColor([]) }]).map((o) => ({ ...o, id: crypto.randomUUID() as string })),
    archivedOptions: [],
  }));

  if (!template && slug !== 'blank') return <Redirect to="/new" replace />;
  return (
    <main>
      <TrackerForm
        title="New tracker"
        submitLabel="Create tracker"
        initial={initial}
        create
        cancelHref="/new"
        onSaved={() => navigate('/', { replace: true })}
      />
    </main>
  );
}

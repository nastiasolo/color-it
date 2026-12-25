import { type FormEvent, useState } from 'react';
import { Link } from 'wouter';
import { ColorPicker } from './ColorPicker';
import { colorName, nextColor } from './palette';
import { SortableList } from './SortableList';
import { Swatch } from './Swatch';
import { MAX_OPTIONS, type Option, type TrackerDraft, useSaveTracker } from './trackers';

interface Props {
  title: string;
  submitLabel: string;
  initial: { id: string; name: string; legend: Option[]; archivedOptions: Option[] };
  create: boolean;
  cancelHref: string;
  onSaved: () => void;
}

export function TrackerForm({ title, submitLabel, initial, create, cancelHref, onSaved }: Props) {
  const [name, setName] = useState(initial.name);
  const [legend, setLegend] = useState(initial.legend);
  const [archived, setArchived] = useState(initial.archivedOptions);
  const [removed, setRemoved] = useState<string[]>([]);
  const [added, setAdded] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const save = useSaveTracker();

  const full = legend.length >= MAX_OPTIONS;
  const picked = legend.find((o) => o.id === picking);
  const nameMissing = checked && !name.trim();

  const change = (id: string, patch: Partial<Option>) =>
    setLegend((all) => all.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  const add = () => {
    const id = crypto.randomUUID();
    setLegend((all) => [...all, { id, label: '', color: nextColor(all.map((o) => o.color)) }]);
    setAdded(id);
  };

  const remove = (id: string) => {
    setLegend((all) => all.filter((o) => o.id !== id));
    // Always named, even for a new Tracker: an earlier save may have worked although its reply was lost.
    if (!initial.archivedOptions.some((o) => o.id === id)) setRemoved((all) => [...all, id]);
    // A restored Option that is removed again simply stays archived.
    const wasArchived = initial.archivedOptions.find((o) => o.id === id);
    if (wasArchived) setArchived((all) => [...all, wasArchived]);
  };

  const restore = (option: Option) => {
    setArchived((all) => all.filter((o) => o.id !== option.id));
    setLegend((all) => [...all, option]);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    setChecked(true);
    if (!name.trim() || legend.some((o) => !o.label.trim())) {
      const inputs = event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="text"]');
      [...inputs].find((i) => !i.value.trim())?.focus();
      return;
    }
    const draft: TrackerDraft = { id: initial.id, name, legend, removed, create };
    save.mutate(draft, { onSuccess: onSaved });
  };

  return (
    <form className="tracker-form" onSubmit={submit} noValidate>
      <header className="bar">
        <h1>{title}</h1>
        <Link href={cancelHref} className="quiet">
          Cancel
        </Link>
      </header>

      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          type="text"
          className="input"
          maxLength={80}
          autoComplete="off"
          value={name}
          aria-invalid={nameMissing}
          aria-describedby={nameMissing ? 'name-error' : undefined}
          onChange={(e) => setName(e.target.value)}
        />
        {nameMissing && <p id="name-error" className="error">Give your tracker a name.</p>}
      </div>

      <section className="field" aria-labelledby="colors-title">
        <h2 id="colors-title">Colors</h2>
        <SortableList
          items={legend}
          nameOf={(o) => o.label || colorName(o.color)}
          onReorder={setLegend}
          className="legend-rows"
        >
          {(option, handle) => {
            const missing = checked && !option.label.trim();
            return (
              <>
                <div className="legend-row">
                  <button
                    type="button"
                    className="color-button"
                    aria-label={`Color: ${colorName(option.color)}. Change`}
                    onClick={() => setPicking(option.id)}
                  >
                    <Swatch color={option.color} size={32} />
                  </button>
                  <input
                    type="text"
                    className="input"
                    aria-label={`Meaning of ${colorName(option.color)}`}
                    placeholder="What it means"
                    maxLength={60}
                    autoComplete="off"
                    autoFocus={option.id === added}
                    value={option.label}
                    aria-invalid={missing}
                    aria-describedby={missing ? `error-${option.id}` : undefined}
                    onChange={(e) => change(option.id, { label: e.target.value })}
                  />
                  {legend.length > 1 && (
                    <button
                      type="button"
                      className="icon"
                      aria-label={`Remove ${option.label || colorName(option.color)}`}
                      onClick={() => remove(option.id)}
                    >
                      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                        <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </button>
                  )}
                  {handle}
                </div>
                {missing && <p id={`error-${option.id}`} className="error">Say what this color means.</p>}
              </>
            );
          }}
        </SortableList>
        <button type="button" className="secondary" disabled={full} onClick={add}>
          {full ? `${MAX_OPTIONS} colors is the most` : 'Add color'}
        </button>
        {!create && initial.legend.some((o) => removed.includes(o.id)) && <p className="hint">Days you already colored will keep the removed color.</p>}
      </section>

      {archived.length > 0 && (
        <section className="field" aria-labelledby="archived-title">
          <h2 id="archived-title">Removed colors</h2>
          <p className="hint">Still shown on past days.</p>
          <ul className="plain-list">
            {archived.map((option) => (
              <li key={option.id}>
                <Swatch color={option.color} />
                <span className="grow">{option.label}</span>
                <button type="button" className="quiet" disabled={full} onClick={() => restore(option)}>
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {save.isError && (
        <p className="error" role="alert">
          Couldn't save. Check your connection and try again.
        </p>
      )}
      <button type="submit" className="primary" disabled={save.isPending}>
        {save.isPending ? 'Saving…' : submitLabel}
      </button>

      {picked && (
        <ColorPicker
          color={picked.color}
          onChange={(color) => change(picked.id, { color })}
          onClose={() => setPicking(null)}
        />
      )}
    </form>
  );
}

import { useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { isAppleTouch, isInstalled, useInstall } from './install';
import { useOutbox } from './outbox';
import { supabase } from './supabase';
import { type Tracker, useArchiveTracker, useDeleteTracker } from './trackers';

export function Settings({ email, trackers }: { email: string; trackers: Tracker[] }) {
  const archived = trackers.filter((t) => t.archived);
  const restore = useArchiveTracker();
  const remove = useDeleteTracker();
  const [deleting, setDeleting] = useState<Tracker | null>(null);
  const [, navigate] = useLocation();
  const install = useInstall();
  const unsynced = useOutbox().changes.length;
  const [signOutFailed, setSignOutFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const signOut = async () => {
    // Only this device: other phones and laptops stay signed in.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    setSignOutFailed(error !== null);
    // So the next sign-in starts on the home screen.
    if (!error) navigate('/', { replace: true });
  };

  return (
    <main>
      <header className="bar">
        <h1>Settings</h1>
        <Link href="/" className="quiet">
          Done
        </Link>
      </header>

      <section className="field" aria-labelledby="archive-title">
        <h2 id="archive-title">Archived trackers</h2>
        {archived.length === 0 ? (
          <p className="hint">Trackers you archive will wait here.</p>
        ) : (
          <ul className="plain-list">
            {archived.map((t) => (
              <li key={t.id}>
                <span className="grow">{t.name}</span>
                <button
                  type="button"
                  className="quiet"
                  aria-label={`Restore ${t.name}`}
                  disabled={restore.isPending}
                  onClick={() => restore.mutate({ id: t.id, archived: false })}
                >
                  Restore
                </button>
                <button
                  type="button"
                  className="quiet"
                  aria-label={`Delete ${t.name}`}
                  onClick={() => {
                    remove.reset();
                    setDeleting(t);
                    dialog.current?.showModal();
                  }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
        {restore.isError && (
          <p className="error" role="alert">
            Couldn't restore. Check your connection and try again.
          </p>
        )}
      </section>

      {!isInstalled() && (install || isAppleTouch()) && (
        <section className="field" aria-labelledby="install-title">
          <h2 id="install-title">Put Color It on your home screen</h2>
          {install ? (
            <button type="button" className="secondary" onClick={install}>
              Install
            </button>
          ) : (
            <p className="hint">In Safari, tap Share, then Add to Home Screen. You'll sign in once more there.</p>
          )}
        </section>
      )}

      <section className="field" aria-labelledby="account-title">
        <h2 id="account-title">Account</h2>
        <p className="hint">Signed in as {email}</p>
        {unsynced > 0 && (
          <p className="hint">
            {unsynced === 1 ? "1 day hasn't" : `${unsynced} days haven't`} synced yet. If you sign out now, they'll sync
            the next time you sign in on this device.
          </p>
        )}
        <button type="button" className="secondary" onClick={signOut}>
          Sign out
        </button>
        {signOutFailed && (
          <p className="error" role="alert">
            Couldn't sign out. Try again.
          </p>
        )}
      </section>

      <dialog ref={dialog} className="sheet" aria-labelledby="delete-title">
        <div className="sheet-inner">
          <h2 id="delete-title">Delete “{deleting?.name}” forever?</h2>
          <p>All its colored days will be erased. You can't undo this.</p>
          {remove.isError && (
            <p className="error" role="alert">
              Couldn't delete. Check your connection and try again.
            </p>
          )}
          <button
            type="button"
            className="primary danger"
            disabled={remove.isPending}
            onClick={() => deleting && remove.mutate(deleting.id, { onSuccess: () => dialog.current?.close() })}
          >
            {remove.isPending ? 'Deleting…' : 'Delete forever'}
          </button>
          <button type="button" className="secondary" autoFocus onClick={() => dialog.current?.close()}>
            Keep it
          </button>
        </div>
      </dialog>
    </main>
  );
}

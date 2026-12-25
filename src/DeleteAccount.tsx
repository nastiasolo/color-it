import { useState } from 'react';
import { useLocation } from 'wouter';
import { ConfirmSheet } from './ConfirmSheet';
import { useOutbox } from './outbox';
import { supabase } from './supabase';

export function DeleteAccount() {
  const [, navigate] = useLocation();
  const { discard } = useOutbox();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc('delete_account');
    if (error) {
      setBusy(false);
      setError("Couldn't delete your account. Check your connection and try again.");
      return;
    }
    discard();
    navigate('/', { replace: true });
    // The account is gone, so this only clears the device.
    await supabase.auth.signOut({ scope: 'local' });
  };

  return (
    <>
      <button type="button" className="quiet delete-account" onClick={() => setAsking(true)}>
        Delete account
      </button>
      {asking && (
        <ConfirmSheet
          title="Delete your account?"
          confirmLabel="Delete account forever"
          busy={busy}
          error={error}
          onConfirm={remove}
          onClose={() => {
            setAsking(false);
            setError(null);
          }}
        >
          All your trackers and every colored day will be erased, archived ones too. You can't undo this.
        </ConfirmSheet>
      )}
    </>
  );
}

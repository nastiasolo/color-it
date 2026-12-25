import { type ReactNode, useEffect, useRef } from 'react';

interface Props {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before something that cannot be undone. Opens as soon as it is rendered. */
export function ConfirmSheet({ title, children, confirmLabel, busy, error, onConfirm, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="confirm-title" onCancel={onClose}>
      <div className="sheet-inner">
        <h2 id="confirm-title">{title}</h2>
        <p>{children}</p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="primary danger" disabled={busy} onClick={onConfirm}>
          {busy ? 'Deleting…' : confirmLabel}
        </button>
        <button type="button" className="secondary" autoFocus disabled={busy} onClick={onClose}>
          Keep it
        </button>
      </div>
    </dialog>
  );
}

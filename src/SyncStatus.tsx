import { useOutbox } from './outbox';

/** Silent while everything is saved. */
export function SyncStatus() {
  const { changes, waiting, refused } = useOutbox();
  const days = changes.length === 1 ? '1 day' : `${changes.length} days`;
  return (
    <div className="sync-status" role="status">
      {waiting && changes.length > 0 && <p>{days} saved on this device. Will sync when you're back online.</p>}
      {refused && <p>A day couldn't be saved, so it went back to how it was.</p>}
    </div>
  );
}

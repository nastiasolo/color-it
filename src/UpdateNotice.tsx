import { useRegisterSW } from 'virtual:pwa-register/react';

/** Asks before updating, because an update reloads the page and could lose a half-filled form. */
export function UpdateNotice() {
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW();
  if (!ready) return null;
  return (
    <div className="update" role="status">
      <span>A new version is ready.</span>
      <button type="button" onClick={() => updateServiceWorker(true)}>
        Update
      </button>
    </div>
  );
}

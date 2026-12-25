import { clear, del, get, set } from 'idb-keyval';

let open = false;

/** Where the copy of server data for offline use is kept. */
export const cacheStorage = {
  getItem: async (key: string) => (await get<string>(key)) ?? null,
  // A delayed write must not bring the copy back after signing out.
  setItem: async (key: string, value: string) => {
    if (open) await set(key, value);
  },
  removeItem: (key: string) => del(key),
};

export function openCache() {
  open = true;
}

/** Leaves nothing readable on a shared device. Taps that have not synced are kept, see outbox.ts. */
export async function clearCache() {
  open = false;
  await clear();
}

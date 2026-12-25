import type { QueryClient } from '@tanstack/react-query';
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Day } from './calendar';
import { type MarksByTracker, marksKey, withMark, yearOf } from './marksCache';
import { supabase } from './supabase';

/** A tap that has not reached the server yet. Null clears the day. */
export interface MarkChange {
  trackerId: string;
  day: Day;
  optionId: string | null;
  tappedAt: string;
}

export interface OutboxState {
  /** At most one per Tracker and day: the latest tap. */
  changes: MarkChange[];
  /** The server is out of reach or slow to answer. */
  waiting: boolean;
  /** The server refused a change for good, so the day went back to what it was. */
  refused: boolean;
}

const RETRY_MS = 30_000;
const TIMEOUT_MS = 10_000;
/** Renewing a sign-in can take half a minute to fail, so say something sooner. */
const SLOW_MS = 3_000;

const sameDay = (a: MarkChange, b: MarkChange) => a.trackerId === b.trackerId && a.day === b.day;

/** Everything except a clear refusal is worth another try: no connection, expired sign-in, server trouble. */
const isTemporary = (status: number) => status === 0 || status === 401 || status === 408 || status === 429 || status >= 500;

async function upload(changes: MarkChange[]) {
  return supabase
    .from('marks')
    .upsert(
      changes.map((c) => ({ tracker_id: c.trackerId, day: c.day, option_id: c.optionId, tapped_at: c.tappedAt })),
    )
    .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
}

/**
 * Keeps taps on the device until the server has them. They live in localStorage, which is written
 * before the tap handler returns, so closing the app straight after a tap loses nothing.
 */
export class Outbox {
  private readonly storageKey: string;
  private readonly listeners = new Set<() => void>();
  private state: OutboxState;
  private sending = false;

  constructor(
    private readonly userId: string,
    private readonly client: QueryClient,
  ) {
    this.storageKey = `color-it:outbox:${userId}`;
    this.state = { changes: this.read(), waiting: false, refused: false };
  }

  /** Starts sending, and keeps trying whenever the connection may be back. Returns a function that stops. */
  start = () => {
    const send = () => void this.send();
    const onVisible = () => document.visibilityState === 'visible' && send();
    const onStorage = (e: StorageEvent) => e.key === this.storageKey && this.update({ changes: this.read() });
    const timer = setInterval(() => this.state.changes.length > 0 && onVisible(), RETRY_MS);
    window.addEventListener('online', send);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    // An expired sign-in is renewed as soon as the server is back, which is the earliest moment to catch up.
    const { data: auth } = supabase.auth.onAuthStateChange((event) => {
      if (event !== 'TOKEN_REFRESHED') return;
      // Deferred, because the library must not be called from inside its own callback.
      setTimeout(() => {
        void this.client.invalidateQueries();
        send();
      });
    });
    send();
    return () => {
      clearInterval(timer);
      auth.subscription.unsubscribe();
      window.removeEventListener('online', send);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisible);
    };
  };

  add = (change: MarkChange) => {
    this.write([...this.read().filter((c) => !sameDay(c, change)), change]);
    this.update({ refused: false });
    void this.send();
  };

  /** Forgets every waiting tap, for when the account itself is deleted. */
  discard = () => this.write([]);

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  getState = () => this.state;

  private async send() {
    if (this.sending || this.read().length === 0) return;
    this.sending = true;
    const slow = setTimeout(() => this.update({ waiting: true }), SLOW_MS);
    try {
      // Taps made while a batch is on its way go in the next one.
      for (let batch = this.read(); batch.length > 0; batch = this.read()) {
        if (!(await this.sendBatch(batch))) {
          this.update({ waiting: true });
          return;
        }
      }
      this.update({ waiting: false });
      // Everything, not just Marks: other devices may have changed Trackers while this one was away.
      void this.client.invalidateQueries();
    } catch {
      this.update({ waiting: true });
    } finally {
      clearTimeout(slow);
      this.sending = false;
    }
  }

  /** False if the server could not be reached; the changes then stay for later. */
  private async sendBatch(batch: MarkChange[]): Promise<boolean> {
    if (!navigator.onLine) return false;
    // Without a valid sign-in the server answers "forbidden", which would look like a refusal.
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id !== this.userId) return false;

    const { error, status } = await upload(batch);
    if (!error) {
      await this.accept(batch);
      return true;
    }
    if (isTemporary(status)) return false;

    // One bad change fails the whole batch, so find it by sending them one at a time.
    for (const change of batch) {
      const single = await upload([change]);
      if (!single.error) {
        await this.accept([change]);
      } else if (isTemporary(single.status)) {
        return false;
      } else {
        this.forget([change]);
        // 42501: the Tracker was deleted on another device, so there is no day left to tell about.
        if (single.error.code !== '42501') this.update({ refused: true });
      }
    }
    return true;
  }

  /** Moves changes into the cached Marks in one go, so the day never flashes its old colour. */
  private async accept(changes: MarkChange[]) {
    await Promise.all(changes.map((c) => this.client.cancelQueries({ queryKey: marksKey(yearOf(c.day)) })));
    for (const change of changes) {
      this.client.setQueryData<MarksByTracker>(marksKey(yearOf(change.day)), (all) => all && withMark(all, change));
    }
    this.forget(changes);
  }

  /** A newer tap on the same day stays. */
  private forget(changes: MarkChange[]) {
    this.write(this.read().filter((c) => !changes.some((done) => sameDay(c, done) && c.tappedAt === done.tappedAt)));
  }

  private read(): MarkChange[] {
    const saved = localStorage.getItem(this.storageKey);
    return saved ? (JSON.parse(saved) as MarkChange[]) : [];
  }

  private write(changes: MarkChange[]) {
    if (changes.length > 0) localStorage.setItem(this.storageKey, JSON.stringify(changes));
    else localStorage.removeItem(this.storageKey);
    this.update({ changes });
  }

  private update(patch: Partial<OutboxState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }
}

export const OutboxContext = createContext<Outbox | null>(null);

export function useOutbox() {
  const outbox = useContext(OutboxContext);
  if (!outbox) throw new Error('OutboxContext is missing');
  const state = useSyncExternalStore(outbox.subscribe, outbox.getState);
  return { ...state, add: outbox.add, discard: outbox.discard };
}

import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useEffect, useState } from 'react';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { cacheStorage, openCache } from './cache';
import { EditTracker } from './EditTracker';
import { Home } from './Home';
import { ChooseTemplate, NewTracker } from './NewTracker';
import { Outbox, OutboxContext } from './outbox';
import type { Person } from './session';
import { Settings } from './Settings';
import { FIRST_YEAR, TrackerPage } from './TrackerPage';
import { useTrackers } from './trackers';
import { useToday } from './useToday';

/** Change this when the shape of cached data changes, so old copies are dropped. */
const CACHE_VERSION = '1';

function createStores(personId: string) {
  openCache();
  const client = new QueryClient({
    defaultOptions: {
      // Try even when the browser says it is offline: cached data shows meanwhile, and changes fail with a message.
      queries: { networkMode: 'always', refetchOnReconnect: true, gcTime: Infinity },
      mutations: { networkMode: 'always' },
    },
  });
  const persister = createAsyncStoragePersister({
    storage: cacheStorage,
    key: `color-it:cache:${personId}`,
  });
  return { client, persister, outbox: new Outbox(personId, client) };
}

/** Give it a key per person, so one account never sees another's data. */
export function SignedIn({ person }: { person: Person }) {
  const [{ client, persister, outbox }] = useState(() => createStores(person.id));
  useEffect(() => outbox.start(), [outbox]);

  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{ persister, maxAge: Infinity, buster: CACHE_VERSION }}
    >
      <OutboxContext value={outbox}>
        <Screens email={person.email} />
      </OutboxContext>
    </PersistQueryClientProvider>
  );
}

function Screens({ email }: { email: string }) {
  const [location] = useLocation();
  const today = useToday();
  const { data: trackers, isError, refetch } = useTrackers();

  // Changing the year keeps the place on the page.
  const screen = location.replace(/\/\d{4}$/, '');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  if (!trackers) {
    return (
      <main>
        {isError ? (
          <div className="empty" role="alert">
            <p>Couldn't load your trackers. Check your connection and try again.</p>
            <button type="button" className="secondary" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : (
          <p className="empty" role="status">Loading…</p>
        )}
      </main>
    );
  }

  return (
    <Switch>
      <Route path="/">
        <Home trackers={trackers} />
      </Route>
      <Route path="/new">
        <ChooseTemplate />
      </Route>
      <Route path="/new/:slug">{({ slug }) => <NewTracker key={slug} slug={slug} />}</Route>
      <Route path="/trackers/:id/edit">
        {({ id }) => {
          const tracker = trackers.find((t) => t.id === id && !t.archived);
          return tracker ? <EditTracker key={id} tracker={tracker} /> : <Redirect to="/" replace />;
        }}
      </Route>
      <Route path="/trackers/:id/:year?">
        {({ id, year: param }) => {
          const tracker = trackers.find((t) => t.id === id && !t.archived);
          const thisYear = Number(today.slice(0, 4));
          const year = param === undefined ? thisYear : Number(param);
          if (!tracker) return <Redirect to="/" replace />;
          if (!Number.isInteger(year) || year < FIRST_YEAR || year > thisYear) {
            return <Redirect to={`/trackers/${id}`} replace />;
          }
          return <TrackerPage key={id} tracker={tracker} year={year} today={today} />;
        }}
      </Route>
      <Route path="/settings">
        <Settings email={email} trackers={trackers} />
      </Route>
      <Route>
        <Redirect to="/" replace />
      </Route>
    </Switch>
  );
}

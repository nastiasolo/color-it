import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { EditTracker } from './EditTracker';
import { Home } from './Home';
import { ChooseTemplate, NewTracker } from './NewTracker';
import { Settings } from './Settings';
import { useTrackers } from './trackers';

/** Give it a key per person, so one account never sees another's cached data. */
export function SignedIn({ email }: { email: string }) {
  const [client] = useState(
    () =>
      new QueryClient({
        // Fail with a message when offline instead of waiting silently.
        defaultOptions: { queries: { networkMode: 'always' }, mutations: { networkMode: 'always' } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Screens email={email} />
    </QueryClientProvider>
  );
}

function Screens({ email }: { email: string }) {
  const [location] = useLocation();
  const { data: trackers, isError, refetch } = useTrackers();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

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
      <Route path="/settings">
        <Settings email={email} trackers={trackers} />
      </Route>
      <Route>
        <Redirect to="/" replace />
      </Route>
    </Switch>
  );
}

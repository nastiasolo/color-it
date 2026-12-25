import { useState } from 'react';
import { supabase } from './supabase';

export function Home({ email }: { email: string }) {
  const [failed, setFailed] = useState(false);

  const signOut = async () => {
    // Only this device: other phones and laptops stay signed in.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    setFailed(error !== null);
  };

  return (
    <main>
      <header className="home-header">
        <h1>Color It</h1>
        <button type="button" className="quiet" onClick={signOut}>
          Sign out
        </button>
      </header>
      <p className="empty">
        You're signed in as {email}. No trackers yet.
      </p>
      {failed && <p role="alert">Couldn't sign out. Try again.</p>}
    </main>
  );
}

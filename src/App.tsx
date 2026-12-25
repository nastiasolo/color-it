import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { SignedIn } from './SignedIn';
import { SignIn } from './SignIn';
import { supabase } from './supabase';

export function App() {
  // Undefined until the saved session has been read, so the sign-in screen does not flash.
  const [session, setSession] = useState<Session | null>();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return null;
  return session ? <SignedIn key={session.user.id} email={session.user.email ?? ''} /> : <SignIn />;
}

import { useEffect, useState } from 'react';
import { clearCache } from './cache';
import { AUTH_STORAGE_KEY, supabase } from './supabase';

export interface Person {
  id: string;
  email: string;
}

/**
 * The person whose sign-in is saved on this device. Read directly, because offline the library
 * cannot renew an expired sign-in and reports nobody, although the person never signed out.
 */
function savedPerson(): Person | null {
  try {
    const user = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) ?? 'null')?.user;
    return user?.id ? { id: user.id, email: user.email ?? '' } : null;
  } catch {
    return null;
  }
}

export function usePerson(): Person | null {
  const [person, setPerson] = useState(savedPerson);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') void clearCache();
      const next = session ? { id: session.user.id, email: session.user.email ?? '' } : savedPerson();
      setPerson((now) => (now?.id === next?.id && now?.email === next?.email ? now : next));
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return person;
}

import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Supabase settings are missing. Run `pnpm db:start` and `pnpm db:env`.');

export const AUTH_STORAGE_KEY = 'color-it:auth';

export const supabase = createClient<Database>(url, key, { auth: { storageKey: AUTH_STORAGE_KEY } });

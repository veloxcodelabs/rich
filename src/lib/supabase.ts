import { createClient, type AuthChangeEvent, type Session } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://pqbinimfufdyaahmobho.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ZsrV5480wjHZlOTtSV2ktA_1WZsYpdU';

export const AUTH_REDIRECT_URL = 'https://rich.martitony.com';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
export const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || DEFAULT_SUPABASE_PUBLISHABLE_KEY;

function readAuthCallback(): { type: string | null; error: string | null } {
  if (typeof window === 'undefined') return { type: null, error: null };
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(window.location.search);
  return {
    type: query.get('type') || hash.get('type'),
    error: query.get('error_description') || hash.get('error_description'),
  };
}

export const authCallback = readAuthCallback();

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});

type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;

const listeners = new Set<AuthListener>();
let recoveryPending = authCallback.type === 'recovery';

supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') recoveryPending = true;
  for (const listener of listeners) listener(event, session);
});

export function subscribeAuth(listener: AuthListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isPasswordRecoveryPending(): boolean {
  return recoveryPending;
}

export function clearPasswordRecovery(): void {
  recoveryPending = false;
}

export function clearAuthCallbackFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const hadAuthParams =
    url.searchParams.has('code') ||
    url.searchParams.has('error') ||
    url.searchParams.has('error_description') ||
    url.hash.includes('access_token') ||
    url.hash.includes('type=') ||
    url.hash.includes('error');
  if (!hadAuthParams) return;
  url.searchParams.delete('code');
  url.searchParams.delete('error');
  url.searchParams.delete('error_code');
  url.searchParams.delete('error_description');
  url.hash = '';
  const next = `${url.pathname}${url.search}`;
  window.history.replaceState({}, '', next);
}

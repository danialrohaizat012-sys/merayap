import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Null when the env vars are missing: the game then runs fully offline with local saves. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;

/** Signs the player in anonymously on first visit (enable "Anonymous sign-ins" in Supabase Auth). */
export async function ensureSession(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error) { console.warn('[merayap] anonymous sign-in failed', error.message); return null; }
  return signed.user?.id ?? null;
}

/**
 * Google login. If the player is already playing as a guest (anonymous), the Google identity is LINKED to the
 * same user, so stamps and Pitis are kept. Otherwise a normal Google sign-in starts.
 * Needs: Supabase Auth → Providers → Google enabled, and "Manual linking" turned on for identity linking.
 */
export async function signInWithGoogle(): Promise<void> {
  if (!supabase) return;
  const redirectTo = window.location.href.split('#')[0];
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.is_anonymous) {
    const { error } = await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo } });
    if (!error) return;
    console.warn('[merayap] link Google failed, falling back to sign-in', error.message);
  }
  await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
}

/** 'google' when a Google identity is attached, 'guest' for anonymous play, null when offline/no session. */
export async function accountKind(): Promise<'google' | 'guest' | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return data.user.identities?.some((i) => i.provider === 'google') ? 'google' : 'guest';
}

/** Who is signed in, for the title screen. */
export async function accountInfo(): Promise<{ kind: 'google' | 'guest'; name: string | null; id: string } | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const u = data.session?.user;
  if (!u) return null;
  const google = u.identities?.some((i) => i.provider === 'google');
  const meta = u.user_metadata as Record<string, unknown>;
  const name = (meta.full_name as string) || (meta.name as string) || u.email || null;
  return { kind: google ? 'google' : 'guest', name: google ? name : null, id: u.id };
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Null when the env vars are missing: the game then runs fully offline with local saves. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;

/** Signs the player in anonymously on first visit (enable "Anonymous sign-ins" in Supabase Auth). */
export async function ensureSession(): Promise<string | null> {
  if (!supabase) return null;
  if (await recoverLinkConflict()) return null; // page is leaving for a normal Google sign-in
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error) { console.warn('[merayap] anonymous sign-in failed', error.message); return null; }
  return signed.user?.id ?? null;
}

/**
 * Linking Google to a guest fails at the callback ("identity_already_exists") when that Google account already
 * belongs to another user, e.g. a returning player on a new device. The error comes back in the URL, so on the next
 * page load we drop the guest session link attempt and do a normal Google sign-in instead. Returns true if it redirected.
 */
export async function recoverLinkConflict(): Promise<boolean> {
  if (!supabase || new URLSearchParams(window.location.search).get('error_code') !== 'identity_already_exists') return false;
  const clean = new URL(window.location.href); ['error', 'error_code', 'error_description'].forEach((k) => clean.searchParams.delete(k));
  history.replaceState(null, '', clean.pathname + clean.search);
  await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: clean.href.split('#')[0] } });
  return true;
}

/** Plain Google sign-in with no guest linking (used by the admin page). */
export async function signInPlainGoogle(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/admin/' } });
}

/**
 * Google login. If the player is already playing as a guest (anonymous), the Google identity is LINKED to the
 * same user, so stamps and Pitis are kept. Otherwise a normal Google sign-in starts.
 * Needs: Supabase Auth → Providers → Google enabled, and "Manual linking" turned on for identity linking.
 */
/** True inside app webviews (TikTok, Instagram, Facebook, WeChat...), where Google refuses OAuth ("disallowed_useragent"). */
export function isInAppBrowser(): boolean {
  return /FBAN|FBAV|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|MicroMessenger|; wv\)|\bLine\//i.test(navigator.userAgent);
}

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

/** Lightweight client error reporting: deduped and rate-limited on the server, no personal data. */
export function startErrorReporting(ver: string): void {
  if (!supabase || (window as any).__errRep) return;
  (window as any).__errRep = 1;
  let sent = 0;
  const send = (message: string, source?: string) => {
    if (sent >= 5 || import.meta.env.DEV) return; sent++; // at most 5 per page load
    try { void supabase!.rpc('report_error', { p_message: message, p_source: source || null, p_page: location.pathname, p_ver: ver, p_ua: navigator.userAgent }).then(() => {}, () => {}); } catch { /* ignore */ }
  };
  window.addEventListener('error', e => send(e.message || 'error', (e.filename || '').split('/').pop() + ':' + (e.lineno || 0)));
  window.addEventListener('unhandledrejection', e => send('rejection: ' + String((e.reason && e.reason.message) || e.reason), 'promise'));
}

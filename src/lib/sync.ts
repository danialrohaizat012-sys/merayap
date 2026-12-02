import { supabase, ensureSession } from './supabase';

export interface Progress {
  kupang: number;
  stamps: string[];
  watak: 'perantau' | 'pelancong' | null;
  arrival: string | null;
  mission: number;
  bag?: boolean;
  items?: string[];
  look?: Record<string, unknown> | null;
  licence?: boolean;
  flags?: Record<string, boolean>;
}

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: Progress | null = null;
let extrasMissing = false;

/**
 * Debounced upload of the player's progress to `player_progress` (one row per player, RLS: own row only).
 * Kupang and stamps here are client-reported and therefore cosmetic; anything with real-world value
 * (Cop Emas, vouchers) is awarded only by Edge Functions, never by this call.
 */
export function queueSync(state: Progress): void {
  if (!supabase) return;
  pending = { ...state, stamps: [...state.stamps] };
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, 2500);
}

async function flush(): Promise<void> {
  timer = null;
  const p = pending; pending = null;
  if (!supabase || !p) return;
  const uid = await ensureSession();
  if (!uid) return;
  const base = { player_id: uid, city: 'kb', kupang: p.kupang, stamps: p.stamps, watak: p.watak, arrival: p.arrival, mission: p.mission, updated_at: new Date().toISOString() };
  const full = { ...base, bag: !!p.bag, items: p.items ?? [], look: p.look ?? null, licence: !!p.licence, flags: p.flags ?? {} };
  let { error } = await supabase.from('player_progress').upsert(full);
  if (error && !extrasMissing) { // the extra columns come from migration 20261202030000; until it is applied, keep saving the basics
    extrasMissing = true; ({ error } = await supabase.from('player_progress').upsert(base));
  } else if (error && extrasMissing) ({ error } = await supabase.from('player_progress').upsert(base));
  if (error) console.warn('[merayap] sync failed', error.message);
}

/** Progress saved on the server for the signed-in player, used to continue on a new device or browser. */
export async function loadProgress(): Promise<Progress | null> {
  if (!supabase) return null;
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user.id;
  if (!uid) return null;
  const q = (cols: string) => supabase!.from('player_progress').select(cols).eq('player_id', uid).eq('city', 'kb').maybeSingle();
  let r = await q('kupang, stamps, watak, arrival, mission, bag, items, look, licence, flags');
  if (r.error) r = await q('kupang, stamps, watak, arrival, mission');
  if (r.error || !r.data) return null;
  const d = r.data as unknown as Progress;
  if (!d.look) delete d.look; // keep the local look when the server has none
  return d;
}

import { supabase, ensureSession } from './supabase';

export interface Progress {
  kupang: number;
  stamps: string[];
  watak: 'perantau' | 'pelancong' | null;
  arrival: string | null;
  mission: number;
}

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: Progress | null = null;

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
  const { error } = await supabase.from('player_progress').upsert({
    player_id: uid, city: 'kb', kupang: p.kupang, stamps: p.stamps, watak: p.watak, arrival: p.arrival, mission: p.mission,
    updated_at: new Date().toISOString(),
  });
  if (error) console.warn('[merayap] sync failed', error.message);
}

/** Progress saved on the server for the signed-in player, used to continue on a new device or browser. */
export async function loadProgress(): Promise<Progress | null> {
  if (!supabase) return null;
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user.id;
  if (!uid) return null;
  const { data, error } = await supabase.from('player_progress').select('kupang, stamps, watak, arrival, mission').eq('player_id', uid).eq('city', 'kb').maybeSingle();
  if (error || !data) return null;
  return data as Progress;
}

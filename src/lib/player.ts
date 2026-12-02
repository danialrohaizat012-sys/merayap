import { supabase } from './supabase';

export interface PlayerNo { player_no: number; title: 'Pengasas' | 'Perintis' | 'Pemain' }

/** Formats 1 → "#001". */
export const fmtNo = (n: number) => '#' + String(n).padStart(3, '0');

/** The signed-in player's number, or null for guests / offline. */
export async function getMyPlayer(): Promise<PlayerNo | null> {
  if (!supabase) return null;
  const { data: u } = await supabase.auth.getUser();
  if (!u.user || u.user.is_anonymous) return null;
  const { data } = await supabase.from('players').select('player_no,title').eq('player_id', u.user.id).maybeSingle();
  return (data as PlayerNo | null) ?? null;
}

/** Claims a reserved #001–#020 number with a Perintis invite code. Returns an error message in Malay on failure. */
export async function claimPerintis(code: string): Promise<{ ok: true; player: PlayerNo } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Tiada sambungan ke server.' };
  const { data, error } = await supabase.rpc('claim_perintis', { p_code: code });
  if (error) return { ok: false, error: error.message || 'Tak dapat tuntut kod sekarang.' };
  const row = (Array.isArray(data) ? data[0] : data) as PlayerNo | undefined;
  return row ? { ok: true, player: row } : { ok: false, error: 'Tak dapat tuntut kod sekarang.' };
}

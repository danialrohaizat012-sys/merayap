import { supabase, ensureSession } from './supabase';

type Stats = { total: number; online: number };
const fmt = (n: number) => n.toLocaleString('ms-MY');

/** Shows the public counters (opened the game / playing now) in #gsTotal and #gsOn, refreshed every 30 s. */
export function mountStats(): void {
  const box = document.getElementById('gameStats'), t = document.getElementById('gsTotal'), o = document.getElementById('gsOn');
  if (!supabase || !box || !t || !o) return;
  const load = async () => {
    const { data, error } = await supabase!.rpc('game_stats');
    const d = data as Stats | null;
    if (error || !d || typeof d.total !== 'number') return;
    if (d.total < 100) return; // hide the counters until they look healthy
    t.textContent = fmt(d.total); o.textContent = fmt(d.online); box.hidden = false;
    const chip = o.closest('.gs') as HTMLElement | null; if (chip) chip.hidden = d.online < 5; // a tiny live count looks lonely
  };
  load(); setInterval(() => { if (!document.hidden) load(); }, 30000);
}

/** Counts this browser as a player who opened the game, and keeps it "online" while the tab is visible. */
export function startPresence(): void {
  if (!supabase) return;
  const ping = async () => {
    try { if (document.hidden || !await ensureSession()) return; await supabase!.rpc('ping_game'); } catch { /* counters are optional */ }
  };
  ping(); setInterval(ping, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); });
}

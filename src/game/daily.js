// Daily loop and Pitis pacing. Pure state helpers (no DOM): main.js calls them and handles save / toast / HUD.
//  - Tugasan Harian: 3 tasks a day (one fishing, one mini-game, one explore), picked from the Malaysian date so every player sees the same set.
//  - Streak: finish all 3 on consecutive days. Day 3 and day 7 pay a bonus; day 7 also gives a cosmetic badge (no cash value).
//  - Pacing caps: Kopi Kilat / gril pay full for the first RUNS_FULL runs of the day, half after; Pasar Ikan Jeti gives its price bonus on MKT_QUOTA fish a day.
// Pitis have no cash value. These caps only keep the progression ladder meaningful (see the economy check in the session notes).

export const RUNS_FULL = 3, MKT_QUOTA = 15, ALL_BONUS = 100, STREAK_BONUS = { 3: 100, 7: 300 }, BADGE = 'Lencana Setia 7 Hari';

export const POOL = [
  { id: 'fish', g: 0, k: 'fish', need: 5, r: 60, t: 'Tangkap 5 ekor ikan' },
  { id: 'sea', g: 0, k: 'sea', need: 3, r: 90, t: 'Tangkap 3 ekor ikan di laut dalam' },
  { id: 'kopi', g: 1, k: 'kopi', need: 8, r: 60, t: 'Hidang 8 pelanggan di Toko Kopi Téja' },
  { id: 'grill', g: 1, k: 'grill', need: 6, r: 60, t: 'Hidang 6 pelanggan di Ikan Bakar Pok Su' },
  { id: 'kayak', g: 1, k: 'kayak', need: 1, r: 70, t: 'Habiskan 1 trek kayak di Min House Camp' },
  { id: 'atv', g: 1, k: 'atv', need: 1, r: 70, t: 'Habiskan 1 trek ATV di Min House Camp' },
  { id: 'kart', g: 1, k: 'kart', need: 1, r: 70, t: 'Habiskan 1 perlumbaan di Mos Kart' },
  { id: 'fps', g: 1, k: 'fps', need: 1, r: 70, t: 'Main 1 perlawanan di Arena Meney' },
  { id: 'batik', g: 2, k: 'batik', need: 1, r: 60, t: 'Buat 1 kain batik di Bengkel Batik, Gelanggang Seni' },
  { id: 'photo', g: 2, k: 'photo', need: 1, r: 50, t: 'Ambil 1 gambar dengan Mod Gambar' },
  { id: 'sight', g: 2, k: 'sight', need: 1, r: 80, t: 'Ambil gambar 1 haiwan laut dari bot' },
  { id: 'market', g: 2, k: 'market', need: 1, r: 50, t: 'Jual ikan di Pasar Ikan Jeti' },
  { id: 'visit', g: 2, k: 'visit', need: 3, r: 60, t: 'Lawat 3 tempat berlainan di Kota Bharu' },
];

// Tugasan Malam: one extra optional task, only counts 7.30 pm to 6.30 am Malaysia time. Not needed for the all-done bonus.
export const NIGHT_POOL = [
  { id: 'nfish', k: 'nfish', need: 3, r: 150, t: 'Tangkap 3 ekor ikan waktu malam' },
  { id: 'nphoto', k: 'nphoto', need: 2, r: 120, t: 'Ambil 2 gambar waktu malam' },
];
export const myDay = (off = 0) => new Date(Date.now() + 8 * 3600e3 + off * 864e5).toISOString().slice(0, 10);
const seed = d => { let h = 2166136261; for (const c of d) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const pickToday = d => { const h = seed(d); return [0, 1, 2].map(g => { const l = POOL.filter(p => p.g === g); return l[(h >>> (g * 5)) % l.length].id; }); };

/** The state for today; a new day resets progress. */
export function daily(S) {
  const f = S.flags, d = myDay();
  if (!f.daily || f.daily.d !== d) f.daily = { d, ids: pickToday(d), prog: {}, claimed: {}, bonus: false };
  { const pick = pickToday(d); f.daily.ids = f.daily.ids.map((id, i) => POOL.some(p => p.id === id) ? id : pick[i]); } // a task removed from the pool (e.g. guppy) must not break today's saved list
  if (!f.daily.night) f.daily.night = { p: 0, c: false };
  return f.daily;
}
export const nightTask = () => NIGHT_POOL[seed(daily_d()) % NIGHT_POOL.length];
const daily_d = () => myDay();
export const nightReady = S => { const n = daily(S).night, t = nightTask(); return !n.c && n.p >= t.need; };
export function claimNight(S) { if (!nightReady(S)) return null; daily(S).night.c = true; return { pay: nightTask().r }; }
export const taskOf = id => POOL.find(p => p.id === id);
export function dailyAdd(S, k, n = 1) { const st = daily(S); let hit = false; const nt = nightTask(); if (nt.k === k && !st.night.c) { st.night.p = Math.min(nt.need, st.night.p + n); hit = true; } for (const id of st.ids) { const t = taskOf(id); if (t.k === k && !st.claimed[id]) { st.prog[id] = Math.min(t.need, (st.prog[id] || 0) + n); hit = true; } } return hit; }
export const ready = (S, id) => { const st = daily(S), t = taskOf(id); return !st.claimed[id] && (st.prog[id] || 0) >= t.need; };
export const readyCount = S => daily(S).ids.filter(id => ready(S, id)).length + (nightReady(S) ? 1 : 0) + (allDone(S) && !daily(S).bonus ? 1 : 0);
export const allDone = S => daily(S).ids.every(id => daily(S).claimed[id]);

/** Claim one task. Returns { pay, badge, streak, note } or null. */
export function claim(S, id) {
  const st = daily(S); if (!ready(S, id)) return null; st.claimed[id] = true; return { pay: taskOf(id).r };
}
/** Claim the all-done bonus (and streak). Returns { pay, badge, streak } or null. */
export function claimBonus(S) {
  const st = daily(S); if (!allDone(S) || st.bonus) return null; st.bonus = true;
  const sk = S.flags.dstreak || { n: 0, last: '' }, n = sk.last === myDay(-1) ? sk.n + 1 : sk.last === st.d ? sk.n : 1; S.flags.dstreak = { n, last: st.d };
  const extra = STREAK_BONUS[n] || 0, badge = n === 7 && !S.items.includes(BADGE); if (badge) S.items.push(BADGE);
  return { pay: ALL_BONUS + extra, badge, streak: n };
}

/** Kopi Kilat / gril: full pay for the first RUNS_FULL runs a day, half after. Returns { pay, half, n }. */
export function runPay(S, kind, base) {
  const d = myDay(), r = S.flags.runs && S.flags.runs.d === d ? S.flags.runs : (S.flags.runs = { d }), n = r[kind] = (r[kind] || 0) + 1, half = n > RUNS_FULL;
  return { pay: half ? Math.round(base / 2) : base, half, n };
}

/** Pasar Ikan Jeti quota: how many of `count` fish still get the price bonus today. */
export function marketLeft(S) { const d = myDay(), m = S.flags.mkt; return Math.max(0, MKT_QUOTA - (m && m.d === d ? m.n : 0)); }
export function marketUse(S, n) { const d = myDay(); if (!S.flags.mkt || S.flags.mkt.d !== d) S.flags.mkt = { d, n: 0 }; S.flags.mkt.n += n; }

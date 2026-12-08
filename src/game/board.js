// Mini game leaderboards (Barista Specialty, Fix Mobile). Scores are submitted through mini_submit_score on the server; nothing here has real-world value.
import { t as T } from '../lib/i18n';
import { supabase, ensureSession } from '../lib/supabase';

const GAMES = { kopi: 'Barista Specialty', repair: 'Fix Mobile' };
let css = false;
const addCss = () => { if (css) return; css = true; const s = document.createElement('style'); s.textContent = `
#sboard{position:fixed;inset:0;z-index:60;background:rgba(10,10,30,.72);display:grid;place-items:center;padding:16px}
#sboard .sbc{width:min(380px,100%);max-height:88vh;overflow:auto;background:var(--ink,#1A1B3A);color:#FFF7E6;border:3px solid var(--gold,#FFC93C);border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:10px}
#sboard h3{margin:0;text-align:center;font:800 24px var(--display);color:var(--gold,#FFC93C)}
#sboard .sbs{text-align:center;font:700 14px var(--body)}
#sboard .sbt{display:flex;gap:6px}#sboard .sbt button{flex:1;border:0;border-radius:12px;padding:9px 4px;font:800 14px var(--display);background:rgba(255,255,255,.12);color:#FFF7E6}#sboard .sbt button.on{background:var(--gold,#FFC93C);color:var(--ink,#1A1B3A)}
#sboard .sbl{display:flex;flex-direction:column;gap:4px;min-height:60px}
#sboard .sbl p{margin:0;display:flex;gap:8px;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.07);font:700 14px var(--body)}#sboard .sbl p.me{background:rgba(255,201,60,.25);font-weight:800}
#sboard .sbl p b{width:30px;color:var(--gold,#FFC93C)}#sboard .sbl p span{margin-left:auto;font-variant-numeric:tabular-nums}
#sboard .sbx{border:0;border-radius:14px;padding:12px;font:800 16px var(--display);background:var(--red,#E8412F);color:#FFF7E6}`; document.head.appendChild(s); };

/** Send a score (best of the day is kept). Resolves true if the server took it; never throws. */
export async function submitScore(game, score) {
  try { if (!supabase || !await ensureSession()) return false; const { error } = await supabase.rpc('mini_submit_score', { p_game: game, p_score: Math.max(1, Math.round(score)) }); return !error; } catch { return false; }
}

/** Open the leaderboard for a game. opts: { score } shows "your score" at the top. */
export function openBoard(game, opts = {}) {
  addCss(); document.getElementById('sboard')?.remove();
  const root = document.createElement('div'); root.id = 'sboard'; document.body.appendChild(root);
  let period = 'day', seq = 0;
  const draw = () => {
    root.innerHTML = `<div class="sbc"><h3>${T(GAMES[game] || game)}</h3>${opts.score ? `<div class="sbs">${T('Skor kau')}: <b>${Math.round(opts.score)}</b></div>` : ''}
      <div class="sbt">${[['day', 'Hari ini'], ['week', 'Minggu ini'], ['month', 'Bulan ini']].map(([k, n]) => `<button data-p="${k}" class="${k === period ? 'on' : ''}">${T(n)}</button>`).join('')}</div>
      <div class="sbl" id="sbl">${T('Memuatkan kedudukan...')}</div><button class="sbx">${T('Tutup')}</button></div>`;
    root.querySelector('.sbx').onclick = () => root.remove(); root.onclick = e => { if (e.target === root) root.remove(); };
    root.querySelectorAll('.sbt button').forEach(b => b.onclick = () => { period = b.dataset.p; draw(); });
    load();
  };
  const load = async () => {
    const my = ++seq, el = root.querySelector('#sbl'); if (!el) return;
    try {
      if (!supabase || !await ensureSession()) throw new Error('offline');
      const { data, error } = await supabase.rpc('mini_board', { p_game: game, p_period: period }); if (error) throw error;
      if (my !== seq || !root.isConnected) return; el.replaceChildren();
      for (const r of data) { const p = document.createElement('p'); if (r.mine) p.className = 'me'; const b = document.createElement('b'); b.textContent = '#' + r.position; const n = document.createElement('i'); n.style.fontStyle = 'normal'; n.textContent = (r.title === 'Pemain' ? 'Pemain ' : r.title + ' ') + r.player_no + (r.mine ? ' (' + T('kau') + ')' : ''); const s = document.createElement('span'); s.textContent = String(r.score); p.append(b, n, s); el.appendChild(p); }
      if (!data.length) el.textContent = T('Belum ada skor. Jadi yang pertama!');
    } catch { if (my === seq && el.isConnected) el.textContent = T('Papan skor tak dapat dimuat sekarang.'); }
  };
  draw();
}

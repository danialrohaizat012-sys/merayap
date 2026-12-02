import { ensureSession, supabase } from '../lib/supabase';

const end = Date.parse('2026-12-07T00:00:00+08:00');
const start = Date.parse('2026-11-30T00:00:00+08:00');
const active = () => Date.now() >= start && Date.now() < end;

export function openPenalties() {
  if (document.querySelector('#stadiumEvent')) return;
  const panel = document.createElement('dialog');
  panel.id = 'stadiumEvent';
  panel.style.cssText = 'width:min(92vw,420px);max-height:88dvh;overflow:auto;box-sizing:border-box;padding:20px;border:0;border-radius:20px;color:#302539;background:#fff8ea';
  panel.innerHTML = `<h2>Sepakan Penalti</h2><p>Stadium Kota Bharu · 30 Nov – 6 Dis 2026</p>
    <p>Sasar ruang kosong. Tekan Sepak apabila penanda emas jauh daripada penjaga gol.</p>
    <div aria-hidden="true" style="position:relative;height:80px;border:5px solid white;background:repeating-linear-gradient(90deg,#285f46 0 18px,#337858 18px 20px);border-radius:4px">
      <span data-keeper style="position:absolute;bottom:0;width:24%;height:52%;background:#bd3143;border-radius:18px 18px 0 0;text-align:center;color:white">GK</span>
      <span data-aim style="position:absolute;top:12%;width:4px;height:85%;background:#ffdc59"></span></div>
    <p data-status aria-live="polite"></p><button class="btn red" data-shot>Sepak</button>
    <h3>Papan kedudukan minggu ini</h3><div data-board aria-live="polite"></div>
    <button class="btn line" data-close>Tutup</button>`;
  document.body.append(panel);
  const el = key => panel.querySelector('[data-' + key + ']');
  let shots = 0, goals = 0, frame, aim, keeper, request = 0;
  let origin = performance.now();
  function animate(now) {
    const t = (now - origin) / 1000;
    aim = .5 + .47 * Math.sin(t * (2.4 + shots * .2));
    keeper = .5 + .36 * Math.sin(t * 1.8 + shots);
    el('aim').style.left = aim * 100 + '%';
    el('keeper').style.left = (keeper - .12) * 100 + '%';
    frame = requestAnimationFrame(animate);
  }
  async function board(result = null) {
    const seq = ++request;
    el('board').textContent = 'Memuatkan kedudukan…';
    try {
      if (!supabase || !await ensureSession()) throw Error();
      const { data, error } = await supabase.rpc('stadium_board', { result });
      if (error) throw error;
      if (!panel.open || seq !== request) return;
      el('board').replaceChildren();
      for (const row of data) {
        const line = document.createElement('p');
        line.textContent = '#' + row.position + ' · Pemain ' + row.shirt + (row.mine ? ' (kau)' : '') + ' · ' + row.goals_scored + '/5 gol';
        el('board').append(line);
      }
      if (!data.length) el('board').textContent = 'Belum ada skor. Jadi pemain pertama!';
    } catch {
      if (!panel.open || seq !== request) return;
      el('board').textContent = result === null ? 'Kedudukan dalam talian belum tersedia. ' : 'Skor belum dihantar. ';
      const retry = document.createElement('button');
      retry.textContent = 'Cuba semula';
      retry.onclick = () => board(result);
      el('board').append(retry);
    }
  }
  function reset() {
    shots = goals = 0;
    el('shot').disabled = !active();
    el('shot').textContent = 'Sepak';
    el('status').textContent = active() ? 'Sepakan 1 daripada 5' : 'Acara telah ditutup.';
    origin = performance.now();
    if (active()) animate(origin);
  }
  el('shot').onclick = () => {
    if (!active()) { cancelAnimationFrame(frame); reset(); return; }
    if (shots === 5) { reset(); return; }
    const scored = Math.abs(aim - keeper) > .12;
    if (scored) goals++;
    shots++;
    el('status').textContent = (scored ? 'Gol!' : 'Diselamatkan!') + ' · ' + goals + ' gol selepas ' + shots + '/5 sepakan.';
    if (shots === 5) {
      cancelAnimationFrame(frame);
      el('shot').textContent = 'Main lagi';
      board(goals);
    }
  };
  el('close').onclick = () => panel.close();
  panel.onclose = () => { cancelAnimationFrame(frame); panel.remove(); };
  panel.showModal(); reset(); board();
}

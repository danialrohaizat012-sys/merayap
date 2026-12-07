// Guppy breeding at Min House Camp. Care every day (feed, change water, wipe glass) to keep fish healthy; healthy adults can be paired,
// the female carries fry for a day, and the fry inherit colour / tail / pattern genes from both parents (with rare mutations).
// Pitis only, no cash value. Fish never die: neglected fish just get sick (no breeding, low price) and recover with care.
// openGuppy({ S, save, toast, T_, gain, spend, onCare, onClose, stamp }) renders its own full-screen overlay.
const HOUR = 3600e3, GEST = 24 * HOUR, MATURE = 24 * HOUR, CAP = 6, QUOTA = 8;
const COL = { R: ['Merah', '#E03E36', 1], B: ['Biru', '#2F8FD8', 1], Y: ['Kuning', '#F2C21B', 1], W: ['Putih', '#EEF0F5', 2], G: ['Hijau', '#2FBF7A', 3], K: ['Hitam', '#2A2A33', 5] };
const BLEND = { BR: 'Ungu', RY: 'Oren', RW: 'Jambu', BY: 'Hijau laut', BW: 'Biru muda', WY: 'Krim', GR: 'Coklat', BG: 'Teal', GY: 'Limau', GW: 'Pudina', KR: 'Marun', BK: 'Nila', KY: 'Zaitun', KW: 'Kelabu', GK: 'Hijau tua' };
const TAIL = { r: ['Bulat', 0, 0], v: ['Selabir', 6, 1], d: ['Delta', 10, 2], s: ['Pedang', 16, 3] }, TORD = 'rvds';
const PAT = { p: ['Biasa', 0, 0], t: ['Belang', 8, 1], m: ['Mozek', 16, 2] }, PORD = 'ptm';
const ALL_COL = Object.keys(COL);
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, k = .5) => '#' + hex(a).map((v, i) => Math.round(v * (1 - k) + hex(b)[i] * k).toString(16).padStart(2, '0')).join('');

/** Phenotype from genes: colour is co-dominant (two different alleles blend), tail and pattern have a dominance order. */
export function phen(f) {
  const [a, b] = f.g.c, same = a === b, key = [a, b].sort().join(''), cn = same ? COL[a][0] : (BLEND[key] || 'Campuran'), ch = same ? COL[a][1] : mixHex(COL[a][1], COL[b][1]);
  const cr = same ? COL[a][2] : Math.ceil((COL[a][2] + COL[b][2]) / 2) + 1;
  const t = f.g.t.slice().sort((x, y) => TORD.indexOf(y) - TORD.indexOf(x))[0], p = f.g.p.slice().sort((x, y) => PORD.indexOf(y) - PORD.indexOf(x))[0];
  return { cn, ch, cr, t, p, key: (same ? a + a : key) + '|' + t + '|' + p, tn: TAIL[t][0], pn: PAT[p][0] };
}
export const TOTAL_PHEN = (ALL_COL.length + Object.keys(BLEND).length) * 4 * 3;
export const fishName = (f, T_) => { const q = phen(f); return `${T_(q.cn)} ${T_(q.tn)}${q.p !== 'p' ? ' ' + T_(q.pn) : ''}`; };
export const fishValue = f => { const q = phen(f); return Math.round((12 + q.cr * 8 + TAIL[q.t][1] + PAT[q.p][1]) * (f.hp >= 60 ? 1 : .5)); };
const newFish = (c, t, p, sex, now) => ({ id: Math.random().toString(36).slice(2, 8), sex: sex || (Math.random() < .5 ? 'J' : 'B'), g: { c: [c, c], t: [t, t], p: [p, p] }, born: now, hp: 100, preg: null });
const SHOP = [['B', 'v', 'p', 70], ['R', 'd', 'p', 110], ['W', 'r', 't', 140], ['Y', 's', 'p', 160]];
const age = (f, now) => now - f.born, adult = (f, now) => age(f, now) >= MATURE;

export function guppyState(S, now = Date.now()) {
  const G = S.flags.guppy || (S.flags.guppy = { tanks: [{ fish: [], food: 100, water: 100, glass: 100, t: now }], seen: {}, sold: { d: '', n: 0 }, care: { d: '', f: 0, w: 0, g: 0, done: 0 }, born: 0 });
  if (!G.tanks[0].fish.length && !G.started) { const a = newFish('R', 'r', 'p', 'J', now - 2 * MATURE), b = newFish('Y', 'r', 'p', 'B', now - 2 * MATURE); G.tanks[0].fish.push(a, b); G.started = true; G.seen[phen(a).key] = 1; G.seen[phen(b).key] = 1; }
  return G;
}
/** Advance a tank by the real time that passed: needs decay, health follows care, pregnancies come to term. Returns newborn fish. */
export function tickTank(tk, now) {
  const h = Math.min(72, Math.max(0, (now - tk.t) / HOUR)); tk.t = now; const born = [];
  tk.food = Math.max(0, tk.food - 3.2 * h); tk.water = Math.max(0, tk.water - 2.2 * h); tk.glass = Math.max(0, tk.glass - 1.6 * h);
  const ok = tk.food >= 20 && tk.water >= 25;
  for (const f of tk.fish) { f.hp = Math.max(10, Math.min(100, f.hp + (ok ? 5 : -6) * h)); if (f.preg && now >= f.preg.at + GEST) { const n = f.hp >= 60 ? 2 + rnd(4) : 1 + rnd(2), sire = f.preg.sire; f.preg = null; for (let i = 0; i < n; i++) born.push(fry(sire, f, now)); } }
  return born;
}
function fry(a, b, now) {
  const g = {}; for (const k of ['c', 't', 'p']) { g[k] = [pick(a.g[k]), pick(b.g[k])]; if (Math.random() < 1 / 14) g[k][rnd(2)] = k === 'c' ? pick(ALL_COL) : pick((k === 't' ? TORD : PORD).split('')); }
  return { id: Math.random().toString(36).slice(2, 8), sex: Math.random() < .5 ? 'J' : 'B', g, born: now, hp: 90, preg: null };
}

// ---------------------------------------------------------------- drawing
function drawFish(g, f, x, y, s, dir, t, o = {}) {
  const q = phen(f), baby = o.baby, col = baby ? mixHex(q.ch, '#9AA3AE', .6) : f.sex === 'B' ? mixHex(q.ch, '#B9C0C8', .38) : q.ch, tc = f.sex === 'J' ? q.ch : mixHex(q.ch, '#CBD2D8', .5), sw = Math.sin(t * 9 + x * .05) * .18 * s;
  g.save(); g.translate(x, y); g.scale(dir, 1); if (f.hp < 40) g.globalAlpha = .7;
  const tl = baby ? 0 : s * (f.sex === 'J' ? 1 : .6), rt = -s * .85;
  g.fillStyle = tc; g.globalAlpha *= .9; g.beginPath(); g.moveTo(rt, 0);
  if (q.t === 'r' || baby) g.ellipse(rt - s * .45, 0, s * .5, s * .38, 0, 0, 7);
  else if (q.t === 'v') { g.bezierCurveTo(rt - tl * .8, -tl * 1.1 + sw, rt - tl * 2.3, -tl * 1.2 + sw, rt - tl * 2.5, sw); g.bezierCurveTo(rt - tl * 2.3, tl * 1.2 + sw, rt - tl * .8, tl * 1.1 + sw, rt, 0); }
  else { g.lineTo(rt - tl * 2.2, -tl * 1 + sw); g.lineTo(rt - tl * 2.0, sw * .5); g.lineTo(rt - tl * 2.2, tl * 1 + sw); g.closePath(); if (q.t === 's') { g.moveTo(rt, 0); g.lineTo(rt - tl * 3.6, tl * .75 + sw); g.lineTo(rt - tl * .3, tl * .45); } }
  g.fill(); g.globalAlpha = f.hp < 40 ? .7 : 1;
  g.fillStyle = mixHex(col, '#000000', .25); g.beginPath(); g.moveTo(-s * .2, -s * .5); g.lineTo(-s * .6, -s * .95 + sw * .3); g.lineTo(-s * .75, -s * .45); g.fill(); // dorsal fin
  const bg = g.createLinearGradient(0, -s * .55, 0, s * .55); bg.addColorStop(0, mixHex(col, '#000000', .18)); bg.addColorStop(.55, col); bg.addColorStop(1, mixHex(col, '#FFFFFF', .45));
  g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, s, s * .52, 0, 0, 7); g.fill();
  g.save(); g.clip(); g.fillStyle = mixHex(col, '#000000', .35); g.globalAlpha = .55;
  if (!baby && q.p === 't') for (let i = -1; i <= 2; i++) g.fillRect(-s * .5 + i * s * .38, -s, s * .15, s * 2);
  if (!baby && q.p === 'm') for (let i = -4; i < 5; i++) for (let j = -2; j < 3; j++) if ((i + j) % 2 === 0) g.fillRect(i * s * .24, j * s * .26, s * .22, s * .24);
  g.restore(); g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(s * .55, -s * .1, s * .15, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(s * .58, -s * .1, s * .08, 0, 7); g.fill();
  if (f.preg) { g.fillStyle = 'rgba(40,20,10,.55)'; g.beginPath(); g.arc(-s * .3, s * .22, s * .16, 0, 7); g.fill(); }
  g.restore();
  if (o.sel) { g.save(); g.strokeStyle = '#FFE27A'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.ellipse(x, y, s * 1.9, s * 1.1, 0, 0, 7); g.stroke(); g.restore(); }
  if (f.hp < 40) { g.fillStyle = '#FF8A80'; g.font = `900 ${Math.round(s)}px system-ui`; g.fillText('!', x - 3, y - s * 1.3); }
}

export function openGuppy(o) {
  const { S, save, toast, T_, gain, spend, onCare, onClose, stamp } = o; const G = guppyState(S);
  const root = document.createElement('div'); root.id = 'guppy'; root.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0C2A3A;color:#fff;font-family:var(--body,system-ui);display:flex;flex-direction:column;touch-action:manipulation;user-select:none;-webkit-user-select:none;padding-top:env(safe-area-inset-top)';
  root.innerHTML = `<style>#guppy button{font:800 14px var(--body,system-ui);border:3px solid #1A1B3A;border-radius:14px;background:#FFC93C;color:#1A1B3A;min-height:44px;padding:0 12px}#guppy button.line{background:#fff}#guppy button:disabled{opacity:.45}#guppy .tab{flex:1;border-radius:0;border-width:0 0 3px;background:transparent;color:#fff;border-color:transparent}#guppy .tab.on{border-color:#FFC93C;color:#FFC93C}#guppy .bar{height:12px;border-radius:7px;background:rgba(0,0,0,.4);overflow:hidden;border:2px solid rgba(255,255,255,.5)}#guppy .bar i{display:block;height:100%}#guppy .row{display:flex;gap:8px;align-items:center}#guppy .gc{background:rgba(255,255,255,.09);border:2px solid rgba(255,255,255,.2);border-radius:16px;padding:10px 12px}#guppy small{opacity:.75}</style>
    <div class="row" style="padding:8px 12px;justify-content:space-between"><div><b style="font:900 20px var(--display,system-ui)">${T_('Ikan Guppy')}</b><br><small>${T_('Min House Camp')} · ${T_('Dianjurkan oleh')} Projek Paseto</small></div><div class="row"><span id="gP" style="font:900 16px system-ui;background:rgba(0,0,0,.35);border-radius:999px;padding:6px 12px"></span><button class="line" id="gX" style="min-height:40px;width:44px;padding:0">&#10005;</button></div></div>
    <div class="row" style="padding:0 6px"><button class="tab on" data-t="tank">${T_('Tangki')}</button><button class="tab" data-t="shop">${T_('Kedai')}</button><button class="tab" data-t="dex">${T_('Koleksi')}</button></div>
    <div id="gBody" style="flex:1;overflow:auto;padding:8px 12px calc(14px + env(safe-area-inset-bottom))"></div>`;
  document.body.appendChild(root); const $ = s => root.querySelector(s);
  let tab = 'tank', ti = 0, sel = null, pairing = null, raf = 0, cv = null, g2 = null, W = 0, H = 0, fs = [], bub = [], msg = '';
  const day = () => new Date(Date.now() + 8 * HOUR).toISOString().slice(0, 10);
  const cares = () => { if (G.care.d !== day()) G.care = { d: day(), f: 0, w: 0, g: 0, done: G.care.done && G.care.d === day() ? 1 : 0 }; return G.care; };
  const tank = () => G.tanks[ti];
  const sync = () => { const now = Date.now(); for (const tk of G.tanks) { const nb = tickTank(tk, now); for (const b of nb) { if (tk.fish.length < CAP + 6) tk.fish.push(b); G.born++; discover(b); } if (nb.length) msg = `${nb.length} ${T_('anak ikan baru lahir!')}`; } };
  const discover = f => { const k = phen(f).key; if (!G.seen[k]) { G.seen[k] = 1; gain(10); toast(`${T_('Baka baru')}: ${fishName(f, T_)} +10 ${T_('Pitis')}`, 3.5); } };
  const pit = () => { $('#gP').textContent = S.kupang + ' ' + T_('Pitis'); };
  const bars = tk => [['Lapar', tk.food, '#FFB74D'], ['Air', tk.water, '#4FC3F7'], ['Kaca', tk.glass, '#81C784']].map(([n, v, c]) => `<div style="flex:1"><small>${T_(n)}</small><div class="bar"><i style="width:${Math.round(v)}%;background:${v < 25 ? '#FF5A4A' : c}"></i></div></div>`).join('');
  function care(kind) {
    const tk = tank(), c = cares(); if (kind === 'f') { if (tk.food > 85) { toast(T_('Ikan masih kenyang.'), 2); return; } tk.food = Math.min(100, tk.food + 60); c.f++; } else if (kind === 'w') { tk.water = Math.min(100, tk.water + 70); c.w++; } else { tk.glass = Math.min(100, tk.glass + 80); c.g++; }
    if (c.f && c.w && c.g && !c.done) { c.done = 1; gain(15); toast(T_('Jagaan hari ini lengkap! +15 Pitis'), 3); onCare && onCare(); } save(); draw();
  }
  function pair(a, b) {
    const now = Date.now(), m = a.sex === 'J' ? a : b, f = a.sex === 'J' ? b : a; if (m.sex === f.sex) { toast(T_('Perlu sepasang jantan dan betina.'), 2.5); return; }
    if (!adult(m, now) || !adult(f, now)) { toast(T_('Ikan masih kecil. Tunggu sehari.'), 2.5); return; } if (m.hp < 60 || f.hp < 60) { toast(T_('Ikan sakit. Jaga dahulu: makan, air bersih.'), 3); return; } if (f.preg) { toast(T_('Betina sudah mengandung.'), 2.5); return; } if (tank().water < 50) { toast(T_('Air kotor. Tukar air dahulu.'), 2.5); return; }
    f.preg = { at: now, sire: JSON.parse(JSON.stringify(m)) }; pairing = null; msg = T_('Berpasangan! Anak lahir dalam 24 jam.'); save(); draw();
  }
  const sell = f => { const d = day(); if (G.sold.d !== d) G.sold = { d, n: 0 }; const v = Math.round(fishValue(f) * (G.sold.n >= QUOTA ? .5 : 1)); const tk = tank(); tk.fish.splice(tk.fish.indexOf(f), 1); G.sold.n++; gain(v); sel = null; toast(`${T_('Dijual')} +${v} ${T_('Pitis')}${G.sold.n > QUOTA ? ' (' + T_('harga separuh') + ')' : ''}`, 2.5); save(); draw(); };
  const info = f => { const q = phen(f), a = age(f, Date.now()), ad = a >= MATURE, hrs = f.preg ? Math.max(0, Math.ceil((f.preg.at + GEST - Date.now()) / HOUR)) : 0;
    return `<div class="gc"><div class="row" style="justify-content:space-between"><b style="font:900 17px var(--display,system-ui)">${fishName(f, T_)}</b><span>${f.sex === 'J' ? '♂ ' + T_('Jantan') : '♀ ' + T_('Betina')}</span></div>
      <small>${ad ? T_('Dewasa') : T_('Anak')} · ${T_('Sihat')} ${Math.round(f.hp)}%${f.hp < 40 ? ' · ' + T_('Sakit') : ''}${f.preg ? ' · ' + T_('Mengandung') + ' ' + hrs + ' ' + T_('jam') : ''}</small>
      <div class="row" style="margin-top:6px;flex-wrap:wrap"><button id="gPair" ${ad && f.hp >= 60 && !f.preg ? '' : 'disabled'}>${pairing && pairing === f ? T_('Pilih pasangan…') : T_('Pasangkan')}</button><button class="line" id="gSell">${T_('Jual')} · ${Math.round(fishValue(f) * (G.sold.d === day() && G.sold.n >= QUOTA ? .5 : 1))} ${T_('Pitis')}</button></div></div>`; };
  function draw() {
    cancelAnimationFrame(raf); sync(); pit(); const B = $('#gBody'), tk = tank();
    root.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'tank') {
      const c = cares();
      B.innerHTML = `<div class="row" style="margin-bottom:6px;flex-wrap:wrap">${G.tanks.map((t, i) => `<button class="${i === ti ? '' : 'line'}" data-ti="${i}" style="min-height:36px">${T_('Tangki')} ${i + 1}</button>`).join('')}${G.tanks.length < 3 ? `<button class="line" id="gBuyT" style="min-height:36px">+ ${T_('Tangki')} · ${G.tanks.length === 1 ? 300 : 600}</button>` : ''}</div>
        <canvas id="gC" style="width:100%;height:250px;border-radius:18px;border:3px solid #1A1B3A;display:block"></canvas>
        <div class="row" style="margin:8px 0">${bars(tk)}</div>
        <div class="row" style="flex-wrap:wrap"><button id="gF" style="flex:1">${T_('Beri makan')}</button><button id="gW" style="flex:1">${T_('Tukar air')}</button><button id="gG" style="flex:1">${T_('Cuci kaca')}</button></div>
        <small style="display:block;margin:6px 0">${T_('Jagaan hari ini')}: ${c.f ? '✓' : '○'} ${T_('Makan')} · ${c.w ? '✓' : '○'} ${T_('Air')} · ${c.g ? '✓' : '○'} ${T_('Kaca')} · ${tk.fish.length}/${CAP} ${T_('ekor')}</small>
        ${msg ? `<div class="gc" style="margin-bottom:8px">${msg}</div>` : ''}<div id="gInfo">${sel && tk.fish.includes(sel) ? info(sel) : `<small>${pairing ? T_('Ketuk ikan pasangan.') : T_('Ketuk seekor ikan untuk lihat maklumat. Pasangkan jantan dengan betina yang sihat untuk anak baru.')}</small>`}</div>`;
      cv = $('#gC'); const r = cv.getBoundingClientRect(), dp = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dp; cv.height = H * dp; g2 = cv.getContext('2d'); g2.setTransform(dp, 0, 0, dp, 0, 0);
      fs = tk.fish.map(f => { const o = fs.find(z => z.f === f); return o || { f, x: 30 + Math.random() * (W - 60), y: 40 + Math.random() * (H - 100), tx: 0, ty: 0, dir: 1, ph: Math.random() * 9 }; }); fs.forEach(z => { if (!z.tx) { z.tx = z.x; z.ty = z.y; } });
      if (!bub.length) for (let i = 0; i < 14; i++) bub.push({ x: Math.random() * 400, y: Math.random() * 250, v: 14 + Math.random() * 20 });
      cv.onclick = e => { const rr = cv.getBoundingClientRect(), px = e.clientX - rr.left, py = e.clientY - rr.top; let best = null, bd = 1e9; for (const z of fs) { const d = (z.x - px) ** 2 + (z.y - py) ** 2; if (d < bd) { bd = d; best = z; } } if (best && bd < 2800) { if (pairing && pairing !== best.f) { pair(pairing, best.f); return; } sel = best.f; pairing = null; msg = ''; draw(); } };
      B.querySelectorAll('[data-ti]').forEach(b => b.onclick = () => { ti = +b.dataset.ti; sel = null; pairing = null; draw(); });
      $('#gF').onclick = () => care('f'); $('#gW').onclick = () => care('w'); $('#gG').onclick = () => care('g');
      const bt = $('#gBuyT'); if (bt) bt.onclick = () => { const p = G.tanks.length === 1 ? 300 : 600; if (S.kupang < p) { toast(T_('Pitis tak cukup.'), 2); return; } spend(p); G.tanks.push({ fish: [], food: 100, water: 100, glass: 100, t: Date.now() }); ti = G.tanks.length - 1; save(); draw(); };
      const ps = $('#gPair'); if (ps) ps.onclick = () => { pairing = pairing === sel ? null : sel; draw(); }; const sl = $('#gSell'); if (sl) sl.onclick = () => { if (tk.fish.length <= 1 && G.tanks.length === 1) { toast(T_('Simpan sekurang-kurangnya seekor ikan.'), 2.5); return; } sell(sel); };
      const t0 = performance.now(); const loop = now => { raf = requestAnimationFrame(loop); const t = (now - t0) / 1000; anim(t, 1 / 60); }; raf = requestAnimationFrame(loop);
    } else if (tab === 'shop') {
      const full = tank().fish.length >= CAP;
      B.innerHTML = `<p style="margin:4px 0 8px"><small>${T_('Beli baka asli untuk dikacukkan dengan ikan kamu. Tangki muat')} ${CAP} ${T_('ekor')}.</small></p>` + SHOP.map(([c, t, p, pr], i) => { const f = newFish(c, t, p, 'J', 0), nm = fishName(f, T_); return `<div class="gc row" style="justify-content:space-between;margin-bottom:8px"><div><b>${nm}</b><br><small>${T_('Warna')} ${T_(COL[c][0])} · ${T_('Ekor')} ${T_(TAIL[t][0])}</small></div><button data-b="${i}" ${S.kupang < pr || full ? 'disabled' : ''}>${pr} ${T_('Pitis')}</button></div>`; }).join('') + `<small>${full ? T_('Tangki penuh. Jual atau pindah ikan dahulu.') : ''}</small>`;
      B.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const [c, t, p, pr] = SHOP[+b.dataset.b]; if (S.kupang < pr || tank().fish.length >= CAP) return; spend(pr); const f = newFish(c, t, p, null, Date.now() - MATURE); tank().fish.push(f); discover(f); toast(`${fishName(f, T_)} ${f.sex === 'J' ? '♂' : '♀'}`, 2.5); save(); draw(); });
    } else {
      const keys = Object.keys(G.seen).length, rows = ALL_COL.map(c => { const f = { g: { c: [c, c], t: ['r', 'r'], p: ['p', 'p'] }, hp: 100, sex: 'J' }; return `<div class="gc row" style="margin-bottom:6px;justify-content:space-between"><b>${T_(COL[c][0])}</b><small>${Object.keys(G.seen).filter(k => k.startsWith(c + c + '|')).length}/12</small></div>`; }).join('');
      B.innerHTML = `<div class="gc" style="margin-bottom:8px"><b style="font:900 22px var(--display,system-ui)">${keys}/${TOTAL_PHEN}</b> <small>${T_('baka ditemui')}</small><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, keys / TOTAL_PHEN * 100)}%;background:#FFC93C"></i></div><small>${T_('Anak dilahirkan')}: ${G.born} · ${T_('Warna asli (12 setiap satu)')}:</small></div>${rows}<small>${T_('Kacukkan warna berbeza untuk campuran baru: merah + biru = ungu. Mutasi jarang melahirkan warna istimewa.')}</small>`;
    }
  }
  function anim(t, dt) {
    if (!g2 || !cv.isConnected) return; const tk = tank(); g2.clearRect(0, 0, W, H);
    const bgd = g2.createLinearGradient(0, 0, 0, H); bgd.addColorStop(0, '#2AA3B8'); bgd.addColorStop(1, '#0D4A63'); g2.fillStyle = bgd; g2.fillRect(0, 0, W, H);
    g2.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 4; i++) { g2.beginPath(); g2.moveTo(W * (.1 + i * .25), 0); g2.lineTo(W * (.2 + i * .25), 0); g2.lineTo(W * (.05 + i * .25), H); g2.lineTo(W * (-.05 + i * .25), H); g2.fill(); }
    g2.fillStyle = '#C9B27A'; g2.fillRect(0, H - 22, W, 22); for (let i = 0; i < 26; i++) { g2.fillStyle = i % 2 ? '#A8935E' : '#E0CC94'; g2.beginPath(); g2.arc((i * 37) % W, H - 12 + (i * 7) % 9, 3 + i % 3, 0, 7); g2.fill(); }
    for (const [px, ph] of [[.12, 0], [.3, 1.4], [.78, .6], [.9, 2]]) { g2.strokeStyle = '#2FBF7A'; g2.lineWidth = 4; g2.lineCap = 'round'; for (let k = -1; k <= 1; k++) { g2.beginPath(); g2.moveTo(W * px + k * 6, H - 20); g2.quadraticCurveTo(W * px + k * 14 + Math.sin(t * 1.3 + ph) * 8, H - 60, W * px + k * 10 + Math.sin(t * 1.3 + ph + 1) * 12, H - 100 - k * 10); g2.stroke(); } }
    for (const b of bub) { b.y -= b.v * dt; if (b.y < -6) { b.y = H; b.x = Math.random() * W; } g2.strokeStyle = 'rgba(255,255,255,.55)'; g2.lineWidth = 1.5; g2.beginPath(); g2.arc(b.x % W, b.y, 3, 0, 7); g2.stroke(); }
    for (const z of fs) { const f = z.f, baby = !adult(f, Date.now()), s = baby ? 11 : 19 + (f.sex === 'B' ? 3 : 0), sp = (f.hp < 40 ? 14 : 34) * dt; if ((z.x - z.tx) ** 2 + (z.y - z.ty) ** 2 < 16 || Math.random() < dt * .1) { z.tx = 30 + Math.random() * (W - 60); z.ty = 36 + Math.random() * (H - 90); } const dx = z.tx - z.x, dy = z.ty - z.y, d = Math.hypot(dx, dy) || 1; z.x += dx / d * sp; z.y += dy / d * sp * .6; if (Math.abs(dx) > 3) z.dir = dx > 0 ? 1 : -1; drawFish(g2, f, z.x, z.y + Math.sin(t * 2 + z.ph) * 2, s, z.dir, t, { sel: sel === f || pairing === f, baby }); }
    if (tk.water < 60) { g2.fillStyle = `rgba(90,110,40,${(60 - tk.water) / 60 * .45})`; g2.fillRect(0, 0, W, H); }
    if (tk.glass < 70) { g2.fillStyle = `rgba(60,120,50,${(70 - tk.glass) / 70 * .35})`; g2.fillRect(0, 0, 14, H); g2.fillRect(W - 14, 0, 14, H); g2.fillRect(0, H - 34, W, 12); }
  }
  const close = () => { cancelAnimationFrame(raf); save(); root.remove(); onClose && onClose(); };
  $('#gX').onclick = close; root.querySelectorAll('.tab').forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); });
  sync(); save(); draw(); stamp && stamp();
  if (import.meta.env && import.meta.env.DEV) window.__guppy = { fs: () => fs.map(z => [z.f.sex, z.x, z.y]), G, draw, tickTank, phen, pair, setTank: v => { Object.assign(tank(), v); draw(); } };
}

// Toko Kopi Téja mini-game: a kopitiam counter. Customers queue with orders; build each drink from stations
// (brew kopi/teh by timing the pour, then sugar, milk, ice, tarik) and tap the customer's ticket to serve.
// Canvas 2D, tap-only, phone first. Resolves { served, spilled, score, stars, quit }.
import { richText, hasToken, drawIc } from './icons.js';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[(Math.random() * a.length) | 0];
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

// base: kopi | teh. gula = spoons of sugar, susu = condensed milk, ais = ice, tarik = pulled until frothy.
export const DRINKS = {
  kopio: { n: 'Kopi O', base: 'kopi', gula: 2, val: 22 },
  kopisusu: { n: 'Kopi Susu', base: 'kopi', gula: 1, susu: 1, val: 28 },
  tehoais: { n: 'Teh O Ais', base: 'teh', gula: 1, ais: 1, val: 26 },
  tehtarik: { n: 'Teh Tarik', base: 'teh', gula: 1, susu: 1, tarik: 1, val: 36 },
  kopikaw: { n: 'Kopi O Kaw', base: 'kopi', gula: 3, val: 30 },
  kopiais: { n: 'Kopi Susu Ais', base: 'kopi', gula: 1, susu: 1, ais: 1, val: 34 },
};
const SESSIONS = [
  { types: ['kopio', 'kopisusu', 'tehoais'], time: 50, pat: 32, gap: 2.6, speed: .6, label: 'Sesi 1/3 · Pagi' },
  { types: ['kopio', 'kopisusu', 'tehoais', 'tehtarik', 'kopikaw'], time: 50, pat: 28, gap: 2.1, speed: .68, label: 'Sesi 2/3 · Waktu rehat' },
  { types: ['kopisusu', 'tehoais', 'tehtarik', 'kopikaw', 'kopiais'], time: 55, pat: 25, gap: 1.7, speed: .76, label: 'Sesi 3/3 · Petang ramai' },
];
const STAR_AT = [500, 900, 1300];
const PEOPLE = [['AB', '#E8B48A'], ['KM', '#7A4A2E'], ['ZN', '#C99A6E'], ['HS', '#E8B48A'], ['WN', '#7A4A2E'], ['IR', '#C99A6E']];
const ZONE = [.72, .92]; // perfect pour window
const need = d => [d.base === 'kopi' ? '{coffee}' : '{tea}', d.gula ? '{sugar}×' + d.gula : '', d.susu ? '{milk}' : '', d.ais ? '{ice}' : '', d.tarik ? '↔' : ''].filter(Boolean);

export function playKopi(host) {
  return new Promise(resolve => {
    host.innerHTML = ''; const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;background:#2B1D16'; host.append(cv); const c = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, dead = false, raf = 0, last = performance.now(), regions = [];
    const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; if (w === W && h === H) return; W = w; H = h; cv.width = W * dpr; cv.height = H * dpr; };
    const st = { phase: 'intro', ses: 0, t: 0, score: 0, served: 0, spilled: 0, combo: 0, seats: [null, null, null], cup: null, pour: null, spawnT: 0, personI: 0, pops: [], msg: '', msgT: 0, anim: 0, shake: 0, ovFrom: 0 };
    const S = () => SESSIONS[st.ses];
    const say = (m, d = 1.6) => { st.msg = T_(m); st.msgT = d; };
    const pop = (x, y, text, col = '#FFC93C') => st.pops.push({ x, y, text, col, t: 0 });
    const startSession = () => { Object.assign(st, { phase: 'play', t: S().time, seats: [null, null, null], cup: null, pour: null, spawnT: .6 }); say(S().label, 2.2); };
    const finish = quit => { if (dead) return; dead = true; cancelAnimationFrame(raf); host.innerHTML = ''; const stars = STAR_AT.filter(v => st.score >= v).length; resolve({ served: st.served, spilled: st.spilled, score: st.score, stars, quit: !!quit }); };
    const newCustomer = i => { const s = S(), type = pick(s.types), p = PEOPLE[st.personI++ % PEOPLE.length]; st.seats[i] = { type, p, pat: 1, max: s.pat, mood: 0 }; };

    // ---- layout (phone first: 390x844)
    const L = {};
    const layout = () => {
      L.land = W > H * 1.15; L.pad = 10; L.gap = 8; L.cw = (W - L.pad * 2 - L.gap * 2) / 3; L.ty = L.land ? 52 : 58; L.th = L.land ? 106 : 118;
      if (L.land) { // sideways phone: cup on the left, the seven station buttons in a 3x3 grid on the right
        L.cupY = L.ty + L.th + 10; L.cupH = H - L.cupY - 10; L.bh = clamp((L.cupH - L.gap * 2) / 3, 34, 56); L.by = L.cupY;
        L.bx = Math.round(W * .5); L.bwid = W - L.pad - L.bx; L.cupW = L.bx - L.pad - 6; L.cx = L.pad + L.cupW / 2;
      } else {
        L.bh = clamp(H * .075, 50, 62); L.by = H - (L.bh * 3 + L.gap * 2 + 14 + 8);
        L.cupY = L.ty + L.th + 12; L.cupH = L.by - L.cupY - 10; L.bx = L.pad; L.bwid = W - L.pad * 2; L.cupW = W - L.pad * 2; L.cx = W / 2;
      }
    };
    const seatRect = i => ({ x: L.pad + i * (L.cw + L.gap), y: L.ty, w: L.cw, h: L.th });

    // ---- actions
    const cupBusy = () => st.pour || st.cup;
    const startPour = base => {
      if (st.pour) { stopPour(); return; }
      if (st.cup) { say('Cawan dah ada air. Hidang atau buang dahulu.'); return; }
      st.pour = { base, v: 0 }; sfx.click();
    };
    const stopPour = () => {
      const p = st.pour; if (!p) return; st.pour = null;
      const q = p.v >= ZONE[0] && p.v <= ZONE[1] ? 2 : p.v >= .55 ? 1 : 0;
      st.cup = { base: p.base, q, v: Math.min(1, p.v), gula: 0, susu: 0, ais: 0, tarik: 0 };
      pop(L.cx, L.cupY + L.cupH * .3, q === 2 ? T_('Sempurna!') : q === 1 ? T_('Boleh') : T_('Kurang penuh'), q === 2 ? '#FFD84D' : q === 1 ? '#9BE7B5' : '#FF8E86'); sfx.tick(q === 2 ? 14 : 8);
    };
    const addTo = (k, label) => {
      if (st.pour) { say('Henti tuang dahulu.'); return; }
      if (!st.cup) { say('Bancuh kopi atau teh dahulu.'); return; }
      st.cup[k]++; if (k === 'tarik' && !st.cup.susu) say('Tarik sedap bila ada susu.'); sfx.click(); pop(L.cx + (Math.random() - .5) * 60, L.cupY + L.cupH * .45, label, '#FFF7E6');
    };
    const bin = () => { if (st.pour) { st.pour = null; sfx.hit(); return; } if (st.cup) { st.cup = null; st.combo = 0; sfx.hit(); } };
    const problem = (cup, d) => {
      if (cup.base !== d.base) return 'Salah air! Pesanan ini lain.';
      if (cup.q === 0) return 'Cawan tak penuh.';
      if (cup.gula < (d.gula || 0)) return 'Kurang gula.'; if (cup.gula > (d.gula || 0)) return 'Terlalu manis. Buang dan buat baru.';
      if ((d.susu || 0) !== cup.susu) return d.susu ? 'Tak ada susu.' : 'Pesanan ini tanpa susu.';
      if ((d.ais || 0) !== cup.ais) return d.ais ? 'Tambah ais.' : 'Pesanan ini tanpa ais.';
      if (d.tarik ? cup.tarik < 4 : cup.tarik > 0) return d.tarik ? 'Tarik lagi! Ketik Tarik sampai berbuih.' : 'Pesanan ini tak perlu ditarik.';
      return '';
    };
    const tapSeat = i => {
      const o = st.seats[i], cup = st.cup; if (!o) return;
      if (!cup) { say('Buat air dahulu, kemudian ketik pelanggan.'); return; }
      if (st.pour) { say('Henti tuang dahulu.'); return; }
      const d = DRINKS[o.type], why = problem(cup, d);
      if (why) { say(why); st.shake = .25; sfx.hit(); if (cup.base !== d.base) st.combo = 0; return; }
      st.combo++; const mult = Math.min(2, 1 + .1 * (st.combo - 1)), gain = Math.round((d.val + (cup.q === 2 ? 8 : 0) + o.pat * 10) * mult);
      st.score += gain; st.served++; const r = seatRect(i); pop(r.x + r.w / 2, r.y + r.h, '+' + gain + (cup.q === 2 ? ' {star}' : ''), cup.q === 2 ? '#FFD84D' : '#9BE7B5'); sfx.coin();
      st.seats[i] = null; st.cup = null; st.spawnT = Math.max(st.spawnT, .5);
    };

    const update = dt => {
      st.anim += dt; st.shake = Math.max(0, st.shake - dt); st.msgT = Math.max(0, st.msgT - dt);
      st.pops.forEach(p => p.t += dt); st.pops = st.pops.filter(p => p.t < 1.1);
      if (st.phase !== 'play') return;
      st.t -= dt;
      if (st.pour) { st.pour.v += dt * S().speed; if (st.pour.v >= 1) { st.pour.v = 1; st.spilled++; stopPour(); st.cup.q = 1; st.cup.spill = true; say('Tumpah! Tuang lebih perlahan.'); st.shake = .25; sfx.hit(); } }
      st.spawnT -= dt;
      if (st.spawnT <= 0) { const free = st.seats.map((s, i) => s ? -1 : i).filter(i => i >= 0); if (free.length) { newCustomer(pick(free)); st.spawnT = S().gap * (.8 + Math.random() * .5); } else st.spawnT = .5; }
      st.seats.forEach((o, i) => { if (!o) return; o.pat -= dt / o.max; o.mood = o.pat < .3 ? 2 : o.pat < .6 ? 1 : 0; if (o.pat <= 0) { st.seats[i] = null; st.combo = 0; st.score = Math.max(0, st.score - 5); const r = seatRect(i); pop(r.x + r.w / 2, r.y + r.h, '−5', '#FF8E86'); sfx.hit(); } });
      if (st.t <= 0) { st.pour = null; st.phase = st.ses >= SESSIONS.length - 1 ? 'end' : 'between'; sfx.coin(); }
    };

    // ---- drawing
    const text = (t, x, y, size, col = '#FFF7E6', align = 'center', weight = 800) => { c.fillStyle = col; c.font = `${weight} ${size}px "Baloo 2","Nunito",system-ui,sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; if (hasToken(t)) richText(c, t, x, y, size, col, align); else c.fillText(t, x, y); };
    const btn = (x, y, w, h, label, fill, fg, fn, size = 18, id) => { rr(c, x, y, w, h, 16); c.fillStyle = fill; c.fill(); text(label, x + w / 2, y + h / 2 + 1, size, fg); regions.push({ x, y, w, h, fn, id }); };
    const card = (title, sub) => { c.fillStyle = 'rgba(10,8,22,.78)'; c.fillRect(0, 0, W, H); const w = Math.min(W - 32, 360), y0 = L.land ? H * .05 : H * .12, hh = L.land ? H * .9 : H * .72; rr(c, (W - w) / 2, y0, w, hh, 26); c.fillStyle = '#FFF8EA'; c.fill(); text(title, W / 2, y0 + 40, 30, '#302539'); if (sub) text(sub, W / 2, y0 + 70, 15, '#7A6A5A', 'center', 700); return { x: (W - w) / 2, y: y0, w, h: hh }; };
    const drawCup = (cx, cy, w, h, cup, pour) => {
      const tw = w, bw = w * .72, x0 = cx - tw / 2, x1 = cx + tw / 2, bx0 = cx - bw / 2, bx1 = cx + bw / 2, y0 = cy - h / 2, y1 = cy + h / 2;
      const base = cup ? cup.base : pour ? pour.base : null, v = cup ? cup.v : pour ? pour.v : 0;
      c.save(); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(bx1, y1); c.lineTo(bx0, y1); c.closePath(); c.clip();
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x0, y0, tw, h);
      if (base) {
        const top = y1 - h * v, col = base === 'kopi' ? '#4A2A18' : '#B5651D';
        c.fillStyle = cup && cup.susu ? (base === 'kopi' ? '#8A5A3A' : '#D9A066') : col; c.fillRect(x0, top, tw, y1 - top);
        if (pour) { c.fillStyle = col; c.fillRect(cx - 4, y0 - 40, 8, top - y0 + 40); }
        if (cup && cup.tarik >= 4) { c.fillStyle = 'rgba(255,247,230,.85)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x0 + tw * (i + .5) / 6, top, 7 + (i % 2) * 3, 0, 7); c.fill(); } }
        if (cup && cup.ais) { c.fillStyle = 'rgba(210,240,255,.7)'; for (let i = 0; i < cup.ais * 3; i++) rr(c, cx - tw * .3 + (i % 3) * tw * .22, top + 4 + ((i / 3) | 0) * 16, 22, 22, 5), c.fill(); }
      }
      c.restore(); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(bx0, y1); c.lineTo(bx1, y1); c.lineTo(x1, y0); c.stroke();
      c.beginPath(); c.arc(x1 + 4, cy - h * .05, h * .2, -1.2, 1.2); c.stroke();
    };
    const draw = () => {
      fit(); layout(); regions = []; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3A271C'); g.addColorStop(1, '#241811'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const sx = st.shake > 0 ? Math.sin(st.anim * 60) * 4 : 0; c.save(); c.translate(sx, 0);
      text(T_('Toko Kopi Téja'), 56, 18, 12, '#FFD98A', 'left', 800); text(T_('Kopi Kilat'), 56, 38, 22, '#FFF7E6', 'left');
      rr(c, 10, 8, 38, 38, 19); c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(); text('×', 29, 27, 26); regions.push({ x: 4, y: 2, w: 50, h: 50, fn: () => { if (st.phase === 'intro' || st.phase === 'end') finish(true); else st.phase = 'confirm'; } });
      rr(c, W - 192, 10, 84, 32, 16); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); text('{coin} ' + st.score, W - 150, 27, 16);
      rr(c, W - 100, 10, 88, 32, 16); c.fillStyle = st.t < 10 && st.phase === 'play' ? '#E03E36' : '#2E9D9A'; c.fill(); text(Math.max(0, Math.ceil(st.t)) + 's', W - 56, 27, 17);
      if (st.combo >= 2) text('Combo ×' + Math.min(2, 1 + .1 * (st.combo - 1)).toFixed(1), W / 2 + 20, 27, 15, '#FFD84D');
      if (st.phase === 'play' || st.phase === 'confirm') drawPlay();
      c.restore(); st.ovFrom = st.phase === 'play' ? 0 : regions.length;
      if (st.phase === 'intro') drawIntro(); else if (st.phase === 'between') drawBetween(); else if (st.phase === 'end') drawEnd(); else if (st.phase === 'confirm') drawConfirm();
      st.pops.forEach(p => { c.globalAlpha = 1 - p.t / 1.1; text(p.text, p.x, p.y - p.t * 40, 22, p.col); c.globalAlpha = 1; });
      if (st.msgT > 0 && st.phase === 'play') { c.globalAlpha = Math.min(1, st.msgT * 2); rr(c, L.cx - 160, L.cupY + 6, 320, 38, 14); c.fillStyle = 'rgba(10,8,22,.88)'; c.fill(); text(st.msg, L.cx, L.cupY + 25, 15); c.globalAlpha = 1; }
    };
    const drawPlay = () => {
      for (let i = 0; i < 3; i++) {
        const r = seatRect(i), o = st.seats[i];
        rr(c, r.x, r.y, r.w, r.h, 18); c.fillStyle = o ? '#FFF6E2' : 'rgba(255,255,255,.07)'; c.fill();
        if (!o) { text('…', r.x + r.w / 2, r.y + r.h / 2, 22, 'rgba(255,255,255,.3)'); continue; }
        regions.push({ x: r.x, y: r.y, w: r.w, h: r.h, fn: () => tapSeat(i), id: 'seat' + i });
        const d = DRINKS[o.type]; c.fillStyle = o.p[1]; c.beginPath(); c.arc(r.x + 20, r.y + 20, 14, 0, 7); c.fill(); text(o.p[0], r.x + 20, r.y + 21, 11, '#fff'); drawIc(c, ['smile', 'meh', 'angry'][o.mood], r.x + r.w - 18, r.y + 20, 22);
        text(T_(d.n), r.x + r.w / 2, r.y + 50, 14, '#302539');
        const ch = need(d); text(ch.join(' '), r.x + r.w / 2, r.y + 74, 14, '#5A4636', 'center', 700);
        rr(c, r.x + 8, r.y + r.h - 18, r.w - 16, 9, 4.5); c.fillStyle = '#E9DDC7'; c.fill(); rr(c, r.x + 8, r.y + r.h - 18, Math.max(6, (r.w - 16) * o.pat), 9, 4.5); c.fillStyle = o.pat > .5 ? '#1FA5A0' : o.pat > .25 ? '#FFC93C' : '#E03E36'; c.fill();
      }
      // counter: cup + pour gauge
      rr(c, L.pad, L.cupY, L.cupW, L.cupH, 22); c.fillStyle = '#16100C'; c.fill();
      const ch = Math.min(L.cupH - 70, 170), cw = ch * .62, cx = L.cx, cy = L.cupY + L.cupH * .55;
      drawCup(cx, cy, cw, ch, st.cup, st.pour);
      const gx = cx + cw / 2 + 40, gy0 = cy - ch / 2, gy1 = cy + ch / 2;
      rr(c, gx, gy0, 16, ch, 8); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
      c.fillStyle = 'rgba(80,220,130,.55)'; c.fillRect(gx, gy1 - ch * ZONE[1], 16, ch * (ZONE[1] - ZONE[0]));
      if (st.pour) { const my = gy1 - ch * st.pour.v; c.fillStyle = '#fff'; c.fillRect(gx - 6, my - 2, 28, 4); }
      const lines = st.cup ? [T_(st.cup.base === 'kopi' ? 'Kopi' : 'Teh'), st.cup.gula ? '{sugar}×' + st.cup.gula : '', st.cup.susu ? '{milk}×' + st.cup.susu : '', st.cup.ais ? '{ice}' : '', st.cup.tarik ? '↔×' + st.cup.tarik : ''].filter(Boolean) : [];
      text(st.pour ? T_('Ketik Henti bila penanda dalam kawasan hijau') : lines.length ? lines.join('  ') : T_('Cawan kosong. Pilih Kopi atau Teh.'), L.cx, L.cupY + L.cupH - 18, 14, '#FFD98A', 'center', 700);
      // stations
      const bw = (L.bwid - L.gap * 2) / 3, y = [L.by, L.by + L.bh + L.gap, L.by + (L.bh + L.gap) * 2], X = i => L.bx + i * (bw + L.gap);
      const pouring = st.pour && st.pour.base;
      btn(X(0), y[0], bw, L.bh, pouring === 'kopi' ? T_('Henti') : '{coffee} ' + T_('Kopi'), pouring === 'kopi' ? '#E03E36' : '#6B3F22', '#FFF7E6', () => startPour('kopi'), 17, 'kopi');
      btn(X(1), y[0], bw, L.bh, pouring === 'teh' ? T_('Henti') : '{tea} ' + T_('Teh'), pouring === 'teh' ? '#E03E36' : '#B5651D', '#FFF7E6', () => startPour('teh'), 17, 'teh');
      btn(X(2), y[0], bw, L.bh, '{trash} ' + T_('Buang'), '#5A4A4A', '#FFF7E6', bin, 16, 'bin');
      btn(X(0), y[1], bw, L.bh, '{sugar} ' + T_('Gula'), '#D98BB1', '#2B1D16', () => addTo('gula', '🍬'), 17, 'gula');
      btn(X(1), y[1], bw, L.bh, '{milk} ' + T_('Susu'), '#F2E6CF', '#2B1D16', () => addTo('susu', '🥛'), 17, 'susu');
      btn(X(2), y[1], bw, L.bh, '{ice} ' + T_('Ais'), '#9CD4EE', '#2B1D16', () => addTo('ais', '🧊'), 17, 'ais');
      btn(L.bx, y[2], L.bwid, L.bh, '↔ ' + T_('Tarik') + (st.cup && st.cup.tarik ? ' ' + st.cup.tarik : ''), '#2E9D9A', '#FFF7E6', () => addTo('tarik', '↔'), 18, 'tarik');
    };
    const drawIntro = () => {
      const k = card(T_('Kopi Kilat'), T_('Toko Kopi Téja'));
      ['Pelanggan beratur dengan pesanan. Ketik Kopi atau Teh, kemudian ketik Henti bila penanda dalam kawasan hijau.', 'Tambah gula, susu, ais atau Tarik ikut pesanan. Kemudian ketik pelanggan untuk menghidang.', 'Pelanggan yang menunggu lama akan pergi. Hidang berturut-turut untuk combo.'].forEach((s, i) => wrap(T_(s), k.x + k.w / 2, k.y + 110 + i * 92, k.w - 44, 18, 15, '#302539'));
      btn(k.x + 20, k.y + k.h - 70, k.w - 40, 52, T_('Mula bancuh'), '#B5651D', '#FFF7E6', () => { st.ses = 0; startSession(); sfx.click(); }, 20, 'start');
    };
    const wrap = (t, x, y, w, lh, size, col) => { const words = t.split(' '); let line = '', yy = y; c.font = `700 ${size}px "Baloo 2","Nunito",system-ui,sans-serif`; for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (c.measureText(tst).width > w && line) { text(line, x, yy, size, col, 'center', 700); line = wd; yy += lh; } else line = tst; } text(line, x, yy, size, col, 'center', 700); };
    const drawBetween = () => {
      const k = card(T_('Sesi siap!'), T_('Skor') + ' ' + st.score);
      text(S().label.replace(/ \/3.*/, '/3').replace('Sesi ', T_('Sesi') + ' '), k.x + k.w / 2, k.y + 130, 18, '#7A6A5A', 'center', 700);
      text(st.served + ' ' + T_('dihidang'), k.x + k.w / 2, k.y + 175, 20, '#302539');
      btn(k.x + 20, k.y + k.h - 70, k.w - 40, 52, T_('Sesi seterusnya'), '#B5651D', '#FFF7E6', () => { st.ses++; startSession(); sfx.click(); }, 20, 'next');
    };
    const drawEnd = () => {
      const stars = STAR_AT.filter(v => st.score >= v).length, k = card(stars >= 2 ? T_('Mantap!') : stars === 1 ? T_('Boleh la!') : T_('Cuba lagi!'), T_('Skor') + ' ' + st.score);
      for (let i = 0; i < 3; i++) { drawIc(c, i < stars ? 'star' : 'starOff', k.x + k.w / 2 + (i - 1) * 62, k.y + 130, 58); }
      text(st.served + ' ' + T_('dihidang') + ' · ' + st.spilled + ' ' + T_('tumpah'), k.x + k.w / 2, k.y + 190, 17, '#302539');
      text(T_('Bintang pada') + ' ' + STAR_AT.join(' / '), k.x + k.w / 2, k.y + 222, 14, '#7A6A5A', 'center', 700);
      btn(k.x + 20, k.y + k.h - 70, k.w - 40, 52, T_('Teruskan'), '#B5651D', '#FFF7E6', () => finish(false), 20, 'done');
    };
    const drawConfirm = () => {
      c.fillStyle = 'rgba(10,8,22,.7)'; c.fillRect(0, 0, W, H); const w = Math.min(W - 40, 320), x = (W - w) / 2, y = H * .34; rr(c, x, y, w, 190, 24); c.fillStyle = '#FFF8EA'; c.fill(); text(T_('Berhenti membancuh?'), W / 2, y + 40, 22, '#302539');
      btn(x + 16, y + 78, w - 32, 46, T_('Sambung'), '#B5651D', '#FFF7E6', () => { st.phase = 'play'; }, 18, 'resume'); btn(x + 16, y + 132, w - 32, 42, T_('Keluar'), '#E9DDC7', '#302539', () => finish(true), 16, 'quit');
    };

    const loop = now => { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(.08, (now - last) / 1000); last = now; update(dt); draw(); };
    cv.onpointerdown = e => { e.preventDefault(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (let i = regions.length - 1; i >= (st.ovFrom || 0); i--) { const g = regions[i]; if (x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h) { g.fn(); return; } } };
    raf = requestAnimationFrame(loop);
    if (import.meta.env.DEV) { window.__kopi = st; st.regionsOf = () => regions; st.problem = problem; }
  });
}

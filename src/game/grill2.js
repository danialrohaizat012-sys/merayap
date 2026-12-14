// "Panggang Kilat" v2 (Ikan Bakar Pok Su): a time-management grill sim in the spirit of Cooking Fever / Diner Dash / Overcooked.
// Pick raw food from the tray, lay it on the coals, keep the fire in the sweet spot with the fan, flip each piece, brush sambal for
// customers who asked for it and serve the right person before their patience runs out. 3 sessions, one upgrade between sessions,
// perfect serves build a combo multiplier. Canvas 2D, tap controls only (phone first). playGrill(host) -> Promise<{served, burnt, score, stars, quit}>
import { richText, hasToken, drawIc } from './icons.js';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';
import { fishSprites, stepOf } from './grillfish.js';
let SPR = null; // real 3D barramundi rendered to 12 cooking steps (grillfish.js)

const TYPES = {
  kembung: { n: 'Kembung', side: 4.6, col: '#9DB2C4', fish: .44 },
  siakap: { n: 'Siakap', side: 6.4, col: '#C9D3DA', fish: .62 },
  ayam: { n: 'Ayam Percik', side: 7, col: '#E8C9A0' },
  sotong: { n: 'Sotong', side: 3.6, col: '#E9DDE6' },
  udang: { n: 'Udang', side: 3, col: '#F0A58C' },
};
const SESSIONS = [
  { types: ['kembung', 'ayam'], sauce: 0, time: 50, pat: 30, gap: 2.2, label: 'Sesi 1/3 · Petang' },
  { types: ['kembung', 'siakap', 'ayam'], sauce: .45, time: 50, pat: 27, gap: 1.8, label: 'Sesi 2/3 · Waktu sibuk' },
  { types: ['kembung', 'siakap', 'sotong', 'udang'], sauce: .6, time: 55, pat: 24, gap: 1.4, label: 'Sesi 3/3 · Malam bazar' },
];
const UPGRADES = [
  { id: 'fan', n: 'Kipas kuat', d: 'Setiap kipas tambah api lebih banyak', ic: '{fan}' },
  { id: 'pat', n: 'Pelanggan sabar', d: 'Pelanggan menunggu 35% lebih lama', ic: '{smile}' },
  { id: 'coal', n: 'Bara tahan lama', d: 'Api susut perlahan', ic: '{flame}' },
];
const PEOPLE = [['PL', '#E8B48A'], ['MN', '#7A4A2E'], ['AY', '#C99A6E'], ['TK', '#E8B48A'], ['RZ', '#7A4A2E'], ['SF', '#C99A6E']];
const STAR_AT = [200, 380, 560];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[(Math.random() * a.length) | 0];

// 0 raw -> .55 half -> 1 cooked -> 1.45 burnt
function cookColor(v) {
  const a = [[205, 196, 184], [221, 168, 98], [184, 118, 48], [70, 44, 34]], k = v < .5 ? 0 : v < 1 ? 1 : v < 1.35 ? 2 : 3, t = k === 0 ? v / .5 : k === 1 ? (v - .5) / .5 : k === 2 ? (v - 1) / .35 : 1;
  const A = a[k], B = a[Math.min(3, k + 1)]; return `rgb(${A.map((x, i) => Math.round(lerp(x, B[i], clamp(t, 0, 1)))).join(',')})`;
}
function drawFood(c, type, x, y, s, top, bot, raw, topV) {
  if (TYPES[type].fish && SPR && topV != null) { const k = TYPES[type].fish * s * 1.3, img = SPR[stepOf(topV)]; c.save(); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x + 3, y + 10 * s, 120 * k * .46, 14 * k, 0, 0, 7); c.fill(); c.drawImage(img, x - 120 * k, y - 65 * k, 240 * k, 130 * k); c.restore(); return; }
  c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 4; c.strokeStyle = bot; c.fillStyle = top; c.lineJoin = 'round';
  if (type === 'kembung' || type === 'siakap') { c.beginPath(); c.moveTo(-30, 0); c.bezierCurveTo(-14, -22, 18, -22, 30, 0); c.bezierCurveTo(18, 22, -14, 22, -30, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(30, 0); c.lineTo(46, -14); c.lineTo(46, 14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#1A1B3A'; c.beginPath(); c.arc(-18, -3, 3, 0, 7); c.fill(); if (!raw) { c.strokeStyle = 'rgba(60,30,10,.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, -12); c.lineTo(0, 12); c.moveTo(8, -12); c.lineTo(14, 12); c.stroke(); } }
  else if (type === 'ayam') { c.beginPath(); c.ellipse(-6, 0, 24, 17, -.2, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#F4EFE4'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(16, 6); c.lineTo(40, 14); c.stroke(); c.fillStyle = '#F4EFE4'; c.beginPath(); c.arc(42, 10, 5, 0, 7); c.arc(42, 19, 5, 0, 7); c.fill(); }
  else if (type === 'sotong') { c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-6, -22, 18, -10); c.lineTo(18, 10); c.quadraticCurveTo(-6, 22, -34, 0); c.fill(); c.stroke(); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = bot; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(18, i * 4); c.quadraticCurveTo(30, i * 9, 42, i * 6 + (i % 2 ? 4 : -4)); c.stroke(); } c.fillStyle = '#1A1B3A'; c.beginPath(); c.arc(-10, -6, 2.6, 0, 7); c.fill(); }
  else { c.lineCap = 'round'; c.lineWidth = 22; c.strokeStyle = bot; c.beginPath(); c.arc(0, 4, 24, Math.PI * 1.05, Math.PI * 2.1); c.stroke(); c.lineWidth = 15; c.strokeStyle = top; c.beginPath(); c.arc(0, 4, 24, Math.PI * 1.05, Math.PI * 2.1); c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(60,30,10,.4)'; for (let i = 0; i < 4; i++) { const a = Math.PI * (1.25 + i * .22); c.beginPath(); c.moveTo(Math.cos(a) * 17, 4 + Math.sin(a) * 17); c.lineTo(Math.cos(a) * 31, 4 + Math.sin(a) * 31); c.stroke(); } c.lineWidth = 3; c.strokeStyle = bot; c.beginPath(); c.moveTo(-24, 6); c.lineTo(-38, 22); c.moveTo(-18, 12); c.lineTo(-28, 28); c.stroke(); }
  c.restore();
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

export function playGrill(host) {
  return new Promise(resolve => {
    fishSprites().then(sp => { SPR = sp; });
    host.innerHTML = ''; const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;background:#2A1F2E'; host.append(cv); const c = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, dead = false, raf = 0, last = performance.now(), regions = [];
    const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; if (w === W && h === H) return; W = w; H = h; cv.width = W * dpr; cv.height = H * dpr; };
    const st = { phase: 'intro', ses: 0, t: 0, heat: .45, score: 0, served: 0, burnt: 0, combo: 0, sel: 'kembung', held: null, slots: Array.from({ length: 6 }, () => null), seats: [null, null, null], spawnT: 0, up: { fan: 0, pat: 0, coal: 0 }, pops: [], shake: 0, msg: '', msgT: 0, sesScore: 0, sesServed: 0, picks: [], personI: 0, anim: 0 };
    const S = () => SESSIONS[st.ses];
    const say = (m, d = 1.6) => { st.msg = T_(m); st.msgT = d; };
    const pop = (x, y, text, col = '#FFC93C') => st.pops.push({ x, y, text, col, t: 0 });
    const startSession = () => {
      Object.assign(st, { phase: 'play', t: S().time, slots: Array.from({ length: 6 }, () => null), seats: [null, null, null], held: null, spawnT: .6, sesScore: 0, sesServed: 0, heat: Math.max(st.heat, .45) }); st.sel = S().types[0]; say(S().label, 2.2);
    };
    const finish = quit => { if (dead) return; dead = true; cancelAnimationFrame(raf); host.innerHTML = ''; const stars = STAR_AT.filter(v => st.score >= v).length; resolve({ served: st.served, burnt: st.burnt, score: st.score, stars, quit: !!quit }); };
    const newCustomer = i => { const s = S(), type = pick(s.types), pp = PEOPLE[st.personI++ % PEOPLE.length], pat = s.pat * (1 + .35 * st.up.pat); st.seats[i] = { type, sauce: Math.random() < s.sauce, p: pp, pat: 1, max: pat, mood: 0 }; };

    // ---- actions
    const tapRaw = type => { st.sel = type; sfx.click(); };
    const tapSlot = i => {
      const f = st.slots[i];
      if (!f) { st.slots[i] = { type: st.sel, a: 0, b: 0, down: 'a', t: 0 }; sfx.click(); return; }
      const mx = Math.max(f.a, f.b), mn = Math.min(f.a, f.b);
      if (mx > 1.45) { st.slots[i] = null; st.burnt++; st.combo = 0; st.shake = .3; pop(slotRect(i).cx, slotRect(i).cy, T_('Hangus!'), '#E03E36'); sfx.hit(); return; }
      if (mn >= .92) { if (st.held) { say('Tangan penuh. Hidang atau buang dahulu.'); return; } st.held = { type: f.type, perfect: mn <= 1.22 && mx <= 1.22, sauce: false, q: mx }; st.slots[i] = null; sfx.tick(10); return; }
      f.down = f.down === 'a' ? 'b' : 'a'; sfx.tick(8);
    };
    const tapSauce = () => { if (!st.held) { say('Ambil makanan yang siap dahulu.'); return; } if (st.held.sauce) return; st.held.sauce = true; sfx.click(); };
    const tapBin = () => { if (st.held) { st.held = null; st.combo = 0; sfx.hit(); } };
    const tapFan = () => { st.heat = clamp(st.heat + .085 * (1 + .6 * st.up.fan), 0, 1); st.fan = .25; sfx.tick(6); };
    const tapSeat = i => {
      const o = st.seats[i]; if (!o || !st.held) { if (o && !st.held) say('Ambil makanan yang siap dahulu.'); return; }
      const h = st.held, cx = seatRect(i);
      if (h.type !== o.type) { say('Salah pesanan!'); st.msg += ' ' + T_(TYPES[o.type].n); st.shake = .25; st.combo = 0; sfx.hit(); return; }
      if (o.sauce && !h.sauce) { say('Dia minta sambal!'); return; }
      if (!o.sauce && h.sauce) { say('Dia tak nak sambal.'); return; }
      const base = 10 + (h.perfect ? 5 : 0) + Math.round(o.pat * 5) + (o.sauce ? 3 : 0), mult = Math.min(2, 1 + .1 * st.combo), gain = Math.round(base * mult);
      st.score += gain; st.sesScore += gain; st.served++; st.sesServed++; st.combo++; st.held = null; st.seats[i] = null; st.spawnAt = st.spawnAt || []; st.spawnT = Math.min(st.spawnT, S().gap * .5);
      pop(cx.cx, cx.y + 20, '+' + gain + (h.perfect ? ' {star}' : ''), h.perfect ? '#FFD84D' : '#9BE7B5'); sfx.coin();
    };

    // ---- layout
    let L = null;
    const layout = () => {
      const pad = 12, hudH = 54, safeTop = 0; const gap = 8, land = W > H * 1.15;
      const cw = (W - pad * 2 - gap * 2) / 3, ch = land ? 84 : clamp(H * .16, 96, 132), cy = hudH + 6;
      const trayH = 62, sauceH = 54, heatH = 46;
      if (land) { // sideways phone: the grill on the left, heat / sauce / tray stacked on the right
        const gy = cy + ch + 8, gh = H - gy - 10, gw = Math.round(W * .56) - pad, sw = (gw - gap * 2) / 3, sh = (gh - gap - 16) / 2;
        const rx = pad + gw + 12, rwid = W - pad - rx, heatY = gy, sauceY = heatY + heatH + 12, trayY = sauceY + sauceH + 12;
        L = { pad, gap, hudH, cw, ch, cy, trayH, trayY, sauceH, sauceY, heatH, heatY, gy, gh, sw, sh, land, gx: pad, gw, rx, rwid, msgX: pad + gw / 2, msgY: gy + 22 };
      } else {
        const trayY = H - pad - trayH - 4, sauceY = trayY - sauceH - 8, heatY = sauceY - heatH - 8;
        const gy = cy + ch + 10, gh = Math.max(150, heatY - gy - 8), sw = (W - pad * 2 - gap * 2) / 3, sh = (gh - gap - 16) / 2;
        L = { pad, gap, hudH, cw, ch, cy, trayH, trayY, sauceH, sauceY, heatH, heatY, gy, gh, sw, sh, land, gx: pad, gw: W - pad * 2, rx: pad, rwid: W - pad * 2, msgX: W / 2, msgY: heatY - 36 };
      }
    };
    const seatRect = i => { const x = L.pad + i * (L.cw + L.gap); return { x, y: L.cy, w: L.cw, h: L.ch, cx: x + L.cw / 2 }; };
    const slotRect = i => { const col = i % 3, row = (i / 3) | 0, x = L.gx + col * (L.sw + L.gap), y = L.gy + 8 + row * (L.sh + L.gap); return { x, y, w: L.sw, h: L.sh, cx: x + L.sw / 2, cy: y + L.sh / 2 }; };

    // ---- update
    const update = dt => {
      st.anim += dt; if (st.msgT > 0) st.msgT -= dt; if (st.shake > 0) st.shake -= dt; if (st.fan > 0) st.fan -= dt; st.pops.forEach(p => { p.t += dt; }); st.pops = st.pops.filter(p => p.t < 1.1);
      if (st.phase !== 'play') return;
      st.t -= dt; const s = S();
      st.heat = clamp(st.heat - dt * .045 * (1 - .4 * st.up.coal), 0, 1);
      const rate = .3 + st.heat * 1.15;
      st.slots.forEach(f => { if (f) { f[f.down] += dt / TYPES[f.type].side * rate; } });
      // customers
      st.spawnT -= dt; if (st.spawnT <= 0) { const free = st.seats.map((o, i) => o ? -1 : i).filter(i => i >= 0); if (free.length) newCustomer(pick(free)); st.spawnT = s.gap + Math.random() * 1.2; }
      st.seats.forEach((o, i) => { if (!o) return; o.pat -= dt / o.max; o.mood = o.pat < .3 ? 2 : o.pat < .6 ? 1 : 0; if (o.pat <= 0) { st.seats[i] = null; st.combo = 0; st.score = Math.max(0, st.score - 5); st.sesScore = Math.max(0, st.sesScore - 5); st.shake = .3; pop(seatRect(i).cx, seatRect(i).y + 30, '−5', '#FF8A80'); sfx.hit(); } });
      if (st.t <= 0) { st.phase = st.ses >= SESSIONS.length - 1 ? 'end' : 'between'; if (st.phase === 'between') st.picks = UPGRADES.slice(); sfx.fish(); }
    };

    // ---- draw
    const text = (t, x, y, size, col = '#FFF7E6', align = 'center', weight = 800) => { c.fillStyle = col; c.font = `${weight} ${size}px "Baloo 2","Nunito",system-ui,sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; if (hasToken(t)) richText(c, t, x, y, size, col, align); else c.fillText(t, x, y); };
    const btn = (x, y, w, h, label, fill, fg, fn, size = 18, id) => { rr(c, x, y, w, h, 16); c.fillStyle = fill; c.fill(); text(label, x + w / 2, y + h / 2 + 1, size, fg); regions.push({ x, y, w, h, fn, id }); };
    const draw = () => {
      fit(); layout(); regions = []; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2F2338'); g.addColorStop(1, '#1D1626'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const sx = st.shake > 0 ? Math.sin(st.anim * 60) * 4 : 0; c.save(); c.translate(sx, 0);
      // HUD
      text(T_('Ikan Bakar Pok Su'), 56, 18, 12, '#FFD98A', 'left', 800); text(T_('Panggang Kilat'), 56, 38, W < 460 ? 17 : 22, '#FFF7E6', 'left');
      rr(c, 10, 8, 38, 38, 19); c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(); text('×', 29, 27, 26); regions.push({ x: 4, y: 2, w: 50, h: 50, fn: () => { if (st.phase === 'intro' || st.phase === 'end') finish(true); else { st.phase = 'confirm'; } } });
      rr(c, W - 192, 10, 84, 32, 16); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); text('{coin} ' + st.score, W - 150, 27, 16);
      rr(c, W - 100, 10, 88, 32, 16); c.fillStyle = st.t < 10 && st.phase === 'play' ? '#E03E36' : '#2E9D9A'; c.fill(); text(Math.max(0, Math.ceil(st.t)) + 's', W - 56, 27, 17);
      if (st.combo >= 2) { text('Combo ×' + Math.min(2, 1 + .1 * st.combo).toFixed(1), W / 2 + 20, 27, 15, '#FFD84D'); }
      if (st.phase === 'play' || st.phase === 'confirm') drawPlay();
      c.restore(); st.ovFrom = st.phase === 'play' ? 0 : regions.length;
      // overlays
      if (st.phase === 'intro') drawIntro(); else if (st.phase === 'between') drawBetween(); else if (st.phase === 'end') drawEnd(); else if (st.phase === 'confirm') drawConfirm();
      // floating texts
      st.pops.forEach(p => { c.globalAlpha = 1 - p.t / 1.1; text(p.text, p.x, p.y - p.t * 40, 22, p.col); c.globalAlpha = 1; });
      if (st.msgT > 0 && st.phase === 'play') { c.globalAlpha = Math.min(1, st.msgT * 2); rr(c, L.msgX - 150, L.msgY - 20, 300, 38, 14); c.fillStyle = 'rgba(10,8,22,.85)'; c.fill(); text(st.msg, L.msgX, L.msgY, 15); c.globalAlpha = 1; }
    };
    const drawPlay = () => {
      // customers
      for (let i = 0; i < 3; i++) {
        const r = seatRect(i), o = st.seats[i];
        rr(c, r.x, r.y, r.w, r.h, 18); c.fillStyle = o ? '#FFF6E2' : 'rgba(255,255,255,.07)'; c.fill();
        if (!o) { text('…', r.cx, r.y + r.h / 2, 22, 'rgba(255,255,255,.3)'); continue; }
        regions.push({ x: r.x, y: r.y, w: r.w, h: r.h, fn: () => tapSeat(i), id: 'seat' + i });
        c.fillStyle = o.p[1]; c.beginPath(); c.arc(r.x + 26, r.y + 28, 18, 0, 7); c.fill(); text(o.p[0], r.x + 26, r.y + 29, 13, '#fff'); drawIc(c, ['smile', 'meh', 'angry'][o.mood], r.x + 26, r.y + 56, 22);
        drawFood(c, o.type, r.x + r.w - 40, r.y + 38, .62, cookColor(.95), cookColor(.95), false, .95); if (o.sauce) drawIc(c, 'chili', r.x + r.w - 20, r.y + 16, 22);
        text(T_(TYPES[o.type].n), r.cx + 8, r.y + r.h - 34, 13, '#302539');
        rr(c, r.x + 10, r.y + r.h - 20, r.w - 20, 10, 5); c.fillStyle = '#E9DDC7'; c.fill(); rr(c, r.x + 10, r.y + r.h - 20, Math.max(6, (r.w - 20) * o.pat), 10, 5); c.fillStyle = o.pat > .5 ? '#1FA5A0' : o.pat > .25 ? '#FFC93C' : '#E03E36'; c.fill();
      }
      // grill bed
      const gx = L.gx, gw = L.gw; rr(c, gx, L.gy, gw, L.gh, 22); c.fillStyle = '#16121D'; c.fill();
      const glow = c.createRadialGradient(gx + gw / 2, L.gy + L.gh + 20, 10, gx + gw / 2, L.gy + L.gh, gw * .7); glow.addColorStop(0, `rgba(255,${100 + st.heat * 40},40,${.25 + st.heat * .55})`); glow.addColorStop(1, 'rgba(255,100,40,0)'); c.save(); rr(c, gx, L.gy, gw, L.gh, 22); c.clip(); c.fillStyle = glow; c.fillRect(gx, L.gy, gw, L.gh);
      c.fillStyle = 'rgba(120,118,140,.55)'; for (let x = gx + 10; x < gx + gw; x += 22) c.fillRect(x, L.gy, 3, L.gh); c.restore();
      for (let i = 0; i < 6; i++) {
        const r = slotRect(i), f = st.slots[i]; rr(c, r.x, r.y, r.w, r.h, 16); c.setLineDash(f ? [] : [7, 6]); c.lineWidth = 2.5; c.strokeStyle = f ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.28)'; c.stroke(); c.setLineDash([]);
        regions.push({ x: r.x, y: r.y, w: r.w, h: r.h, fn: () => tapSlot(i), id: 'slot' + i });
        if (!f) { c.globalAlpha = .28; drawFood(c, st.sel, r.cx, r.cy, Math.min(.8, r.w / 120), 'rgba(255,255,255,.12)', 'rgba(255,255,255,.2)', true, 0); c.globalAlpha = 1; continue; }
        const top = f.down === 'a' ? f.b : f.a, bot = f.down === 'a' ? f.a : f.b, mx = Math.max(f.a, f.b), mn = Math.min(f.a, f.b);
        const bob = Math.sin(st.anim * 6 + i) * 1.2; drawFood(c, f.type, r.cx, r.cy + bob, Math.min(.85, r.w / 115), cookColor(top), cookColor(bot), top < .15, top);
        const ready = mn >= .92 && mx <= 1.45, burnt = mx > 1.45, perfect = mn >= .92 && mx <= 1.22;
        // ring: progress of the face on the fire; green zone when both sides are done
        const dv = clamp(bot / 1.0, 0, 1); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(r.x + 18, r.y + 18, 11, 0, 7); c.stroke(); c.strokeStyle = bot > 1.22 ? '#E03E36' : bot >= .95 ? '#6EE7A0' : '#FFC93C'; c.beginPath(); c.arc(r.x + 18, r.y + 18, 11, -Math.PI / 2, -Math.PI / 2 + dv * Math.PI * 2); c.stroke();
        let tag = null, tcol = '#FFF7E6', fcol = '#1A1B3A';
        if (burnt) { tag = 'Hangus! Buang'; tcol = '#E03E36'; fcol = '#FFF7E6'; } else if (ready) { tag = perfect ? 'Siap · ambil {star}' : 'Siap · ambil'; tcol = '#6EE7A0'; fcol = '#0E3B24'; } else if (bot >= .95) { tag = 'Balik!'; tcol = '#FFC93C'; }
        if (tag) { const pulse = ready ? 1 + Math.sin(st.anim * 8) * .04 : 1; c.save(); c.translate(r.cx, r.y + r.h - 12); c.scale(pulse, pulse); rr(c, -52, -11, 104, 22, 11); c.fillStyle = tcol; c.fill(); text(T_(tag), 0, 1, 12, fcol); c.restore(); }
        if (bot > 1.2 && !burnt) { c.globalAlpha = .6; drawIc(c, 'wind', r.cx + 30, r.y + 22 - (st.anim * 20 % 10), 20); c.globalAlpha = 1; }
      }
      // heat gauge + fan
      const hy = L.heatY, hw = L.rwid - 112; text(T_('Api'), L.rx + 4, hy + 10, 12, '#FFD98A', 'left');
      rr(c, L.rx, hy + 20, hw, 20, 10); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
      const gr = c.createLinearGradient(L.rx, 0, L.rx + hw, 0); gr.addColorStop(0, '#4F8BFF'); gr.addColorStop(.35, '#3DDC84'); gr.addColorStop(.7, '#3DDC84'); gr.addColorStop(1, '#FF5A3C'); c.save(); rr(c, L.rx, hy + 20, hw, 20, 10); c.clip(); c.fillStyle = gr; c.globalAlpha = .35; c.fillRect(L.rx, hy + 20, hw, 20); c.globalAlpha = 1; c.fillStyle = gr; c.fillRect(L.rx, hy + 20, hw * st.heat, 20); c.restore();
      c.strokeStyle = '#FFF7E6'; c.lineWidth = 3; c.beginPath(); c.moveTo(L.rx + hw * st.heat, hy + 16); c.lineTo(L.rx + hw * st.heat, hy + 44); c.stroke();
      btn(L.rx + L.rwid - 100, hy + 2, 100, L.heatH, '{fan} ' + T_('Kipas'), st.fan > 0 ? '#FFD84D' : '#FFC93C', '#1A1B3A', tapFan, 17, 'fan');
      // sauce + bin + held
      const sy = L.sauceY, hh = L.sauceH, held = st.held;
      rr(c, L.rx, sy, 132, hh, 16); c.fillStyle = held ? '#FFF6E2' : 'rgba(255,255,255,.08)'; c.fill();
      if (held) { drawFood(c, held.type, L.rx + 46, sy + hh / 2, .55, cookColor(.98), cookColor(.98), false, .98); if (held.sauce) drawIc(c, 'chili', L.rx + 92, sy + hh / 2, 24); if (held.perfect) drawIc(c, 'star', L.rx + 114, sy + 14, 18); } else text(T_('Tangan kosong'), L.rx + 66, sy + hh / 2, 12, 'rgba(255,255,255,.5)');
      btn(L.rx + 140, sy, 108, hh, '{chili} ' + T_('Sambal'), '#D94B2B', '#FFF7E6', tapSauce, 16, 'sauce');
      btn(L.rx + 256, sy, L.rwid - 256, hh, '{trash} ' + T_('Buang'), 'rgba(255,255,255,.14)', '#FFF7E6', tapBin, 16, 'bin');
      // raw tray
      const types = S().types, tw = (L.rwid - 6 * (types.length - 1)) / types.length;
      types.forEach((tp, i) => { const x = L.rx + i * (tw + 6), y = L.trayY, on = st.sel === tp; rr(c, x, y, tw, L.trayH, 16); c.fillStyle = on ? '#FFF6E2' : 'rgba(255,255,255,.1)'; c.fill(); if (on) { c.lineWidth = 3; c.strokeStyle = '#FFC93C'; c.stroke(); } drawFood(c, tp, x + tw / 2, y + 24, .42, '#D7CFC4', '#B9AFA0', true, 0); text(T_(TYPES[tp].n), x + tw / 2, y + L.trayH - 11, 12, on ? '#302539' : '#FFF7E6'); regions.push({ x, y, w: tw, h: L.trayH, fn: () => tapRaw(tp), id: 'raw:' + tp }); });
    };
    const card = (title, sub) => { c.fillStyle = 'rgba(10,8,22,.78)'; c.fillRect(0, 0, W, H); const lnd = W > H * 1.15, w = Math.min(W - 32, lnd ? 560 : 360), y0 = lnd ? H * .05 : H * .12, hh = lnd ? H * .9 : H * .72; rr(c, (W - w) / 2, y0, w, hh, 26); c.fillStyle = '#FFF8EA'; c.fill(); text(title, W / 2, y0 + 40, 30, '#302539'); if (sub) text(sub, W / 2, y0 + 70, 15, '#7A6A5A', 'center', 700); return { x: (W - w) / 2, y: y0, w, h: hh }; };
    const wrap = (t, x, y, w, lh, size, col) => { c.font = `700 ${size}px "Baloo 2","Nunito",system-ui,sans-serif`; const words = T_(t).split(' '); let line = '', yy = y; words.forEach(wd => { const test = line ? line + ' ' + wd : wd; if (c.measureText(test).width > w && line) { text(line, x, yy, size, col, 'center', 700); line = wd; yy += lh; } else line = test; }); if (line) text(line, x, yy, size, col, 'center', 700); return yy + lh; };
    const drawIntro = () => {
      const k = card(T_('Panggang Kilat'), T_('3 sesi · naik taraf antara sesi')); const lnd = W > H * 1.15; let y = k.y + (lnd ? 92 : 100);
      [['1. Pilih makanan mentah dan letak atas bara', '{fish}'], ['2. Kipas api supaya kekal hijau. Balik makanan sebelum hangus', '{fan}'], ['3. Ambil bila siap, tambah sambal jika diminta, ketik pelanggan untuk hidang', '{chili}'], ['Hidang sempurna {star} dan berturut-turut untuk Combo', '{trophy}']].forEach(([t, ic]) => { text(ic, k.x + 34, y + 12, 24, '#000'); y = wrap(t, k.x + k.w / 2 + 16, y + 6, k.w - 100, 19, 15, '#302539') + 12; });
      if (lnd) { const bw = (k.w - 52) / 2; btn(k.x + 20, k.y + k.h - 62, bw, 48, T_('Keluar'), '#E9DDC7', '#302539', () => finish(true), 16); btn(k.x + 32 + bw, k.y + k.h - 62, bw, 48, T_('Mula panggang'), '#E03E36', '#FFF7E6', () => { st.ses = 0; startSession(); sfx.click(); }, 19); return; }
      btn(k.x + 20, k.y + k.h - 124, k.w - 40, 52, T_('Mula panggang'), '#E03E36', '#FFF7E6', () => { st.ses = 0; startSession(); sfx.click(); }, 20); btn(k.x + 20, k.y + k.h - 62, k.w - 40, 44, T_('Keluar'), '#E9DDC7', '#302539', () => finish(true), 16);
    };
    const drawBetween = () => {
      const k = card(T_('Sesi tamat'), T_('Skor sesi') + ' ' + st.sesScore + ' · ' + st.sesServed + ' ' + T_('dihidang')); text(T_('Pilih satu naik taraf'), k.x + k.w / 2, k.y + 110, 17, '#E03E36');
      st.picks.forEach((u, i) => { const lnd = W > H * 1.15, y = k.y + (lnd ? 104 + i * 76 : 130 + i * 84); rr(c, k.x + 16, y, k.w - 32, lnd ? 68 : 74, 18); c.fillStyle = '#FFE9B8'; c.fill(); text(u.ic, k.x + 48, y + 37, 30, '#000'); text(T_(u.n), k.x + 84, y + 24, 18, '#302539', 'left'); c.font = '700 13px "Baloo 2",system-ui,sans-serif'; text(T_(u.d), k.x + 84, y + 50, 13, '#6A5A4A', 'left', 700); regions.push({ x: k.x + 16, y, w: k.w - 32, h: W > H * 1.15 ? 68 : 74, fn: () => { st.up[u.id]++; st.ses++; startSession(); sfx.stamp(); } }); });
    };
    const drawEnd = () => {
      const stars = STAR_AT.filter(v => st.score >= v).length, k = card(stars >= 2 ? T_('Mantap!') : stars === 1 ? T_('Boleh la!') : T_('Cuba lagi!'), T_('Skor') + ' ' + st.score);
      for (let i = 0; i < 3; i++) { drawIc(c, i < stars ? 'star' : 'starOff', k.x + k.w / 2 + (i - 1) * 62, k.y + 130, 58); }
      text(st.served + ' ' + T_('dihidang') + ' · ' + st.burnt + ' ' + T_('hangus'), k.x + k.w / 2, k.y + 190, 17, '#302539');
      text(T_('Bintang pada') + ' ' + STAR_AT.join(' / '), k.x + k.w / 2, k.y + 222, 14, '#7A6A5A', 'center', 700);
      btn(k.x + 20, k.y + k.h - 70, k.w - 40, 52, T_('Teruskan'), '#E03E36', '#FFF7E6', () => finish(false), 20);
    };
    const drawConfirm = () => {
      c.fillStyle = 'rgba(10,8,22,.7)'; c.fillRect(0, 0, W, H); const w = Math.min(W - 40, 320), x = (W - w) / 2, y = H * .34; rr(c, x, y, w, 190, 24); c.fillStyle = '#FFF8EA'; c.fill(); text(T_('Berhenti memanggang?'), W / 2, y + 40, 22, '#302539');
      btn(x + 16, y + 78, w - 32, 46, T_('Sambung'), '#E03E36', '#FFF7E6', () => { st.phase = 'play'; }, 18); btn(x + 16, y + 132, w - 32, 42, T_('Keluar'), '#E9DDC7', '#302539', () => finish(true), 16);
    };

    const loop = now => { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(.08, (now - last) / 1000); last = now; update(dt); draw(); };
    cv.onpointerdown = e => { e.preventDefault(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (let i = regions.length - 1; i >= (st.ovFrom || 0); i--) { const g = regions[i]; if (x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h) { g.fn(); return; } } };
    raf = requestAnimationFrame(loop);
    if (import.meta.env.DEV) { window.__grill = st; st.regionsOf = () => regions; }
  });
}

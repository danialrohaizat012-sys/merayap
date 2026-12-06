// Story quest minigames (2D, light on phones). playMini(kind) resolves { win, bonus } when the player finishes or quits.
import { sfx } from './sfx.js';
//   pasar: tap the groceries Mek Nab ordered as they slide past      sapu: sweep leaves into the bin with your finger
//   litar: rotate wire tiles so power reaches every lamp              talam: serve the right dish to each guest before they lose patience
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} try { Array.isArray(p) ? (p.length > 2 ? sfx.stamp() : sfx.slip()) : (p >= 20 ? sfx.coin() : sfx.tick(p)); } catch (e) {} };

const CSS = `
#mgame{position:fixed;inset:0;z-index:60;background:linear-gradient(#1B2250,#0A1030);color:#FFF7E6;font-family:"Baloo 2",system-ui,sans-serif;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#mgame .mg-top{display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 8px}
#mgame .mg-x{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#FFF7E6;font:800 22px/1 sans-serif;cursor:pointer}
#mgame .mg-title{font-weight:800;font-size:20px;flex:1}
#mgame .mg-hud{font-weight:800;font-size:19px;display:flex;gap:12px;align-items:center}
#mgame .mg-stage{position:relative;flex:1;min-height:0;overflow:hidden}
#mgame canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#mgame .mg-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,16,48,.86);padding:20px;z-index:5}
#mgame .mg-card>div{background:#FFF8EA;color:#302539;border-radius:24px;padding:22px 20px;width:min(92vw,360px);text-align:center}
#mgame .mg-card h2{margin:0 0 6px;font:800 30px/1.1 "Baloo 2",sans-serif}
#mgame .mg-card p{margin:6px 0 10px;font-size:17px;line-height:1.35}
#mgame .mg-card .btn{width:100%;margin-top:8px}
#mgame .mg-order{display:flex;gap:14px;justify-content:center;font-size:22px;font-weight:800;padding:4px 12px;flex-wrap:wrap}
#mgame .mg-order b{background:rgba(255,255,255,.12);border-radius:14px;padding:4px 12px}
#mgame .mg-order b.ok{background:#2E9D5B}
#mgame .it{position:absolute;width:64px;height:64px;border-radius:18px;border:0;background:rgba(255,247,230,.95);font-size:38px;line-height:64px;text-align:center;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.25);padding:0}
#mgame .lane{position:absolute;left:0;right:0;height:78px;background:rgba(255,255,255,.06);border-top:3px solid rgba(255,255,255,.1);border-bottom:3px solid rgba(255,255,255,.1)}
#mgame .tbl{position:absolute;width:44%;height:36%;border-radius:20px;background:#7A4B2A;box-shadow:0 6px 0 #4F2E18;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;font-size:34px}
#mgame .tbl .pat{width:70%;height:9px;border-radius:6px;background:rgba(0,0,0,.35);overflow:hidden}
#mgame .tbl .pat i{display:block;height:100%;background:#4ADE80;width:100%}
#mgame .tbl.empty{opacity:.35}
#mgame .dishes{position:absolute;left:0;right:0;bottom:0;display:flex;gap:10px;justify-content:center;padding:12px;background:rgba(0,0,0,.25)}
#mgame .dishes button{width:72px;height:72px;border-radius:20px;border:4px solid transparent;background:#FFF7E6;font-size:40px;cursor:pointer;padding:0}
#mgame .dishes button.sel{border-color:#FFC93C;transform:translateY(-8px)}
#mgame .sbins{position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;justify-content:center;padding:10px;background:rgba(0,0,0,.28)}
#mgame .sbins button{flex:1;max-width:120px;min-height:84px;border-radius:18px;border:0;background:#FFF7E6;color:#302539;font:800 15px/1.1 "Baloo 2",sans-serif;cursor:pointer;padding:6px 4px;box-shadow:0 5px 0 rgba(0,0,0,.3)}
#mgame .sbins button b{display:block;font-size:34px;line-height:1.1}
#mgame .scard{position:absolute;left:50%;width:min(76vw,260px);margin-left:calc(min(76vw,260px)/-2);padding:12px;border-radius:20px;background:#FFC93C;color:#302539;text-align:center;font:800 22px/1.15 "Baloo 2",sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.28)}
#mgame .scard b{display:block;font-size:44px}
#mgame .mg-hint{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:3;border:0;border-radius:999px;padding:10px 20px;background:#FFC93C;color:#302539;font:800 17px/1 "Baloo 2",sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.28);cursor:pointer}#mgame .mg-hint.on{background:#FFF7E6}
#mgame .shake{animation:mgshake .3s}
@keyframes mgshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
`;

const GAMES = {
  pasar: {
    title: 'Pasar Siti Khadijah', intro: 'Mek Nab pesan 3 sayur dan 3 rempah. Ketik barang yang betul bila ia lalu. Jangan ketik barang yang bukan dari pasar!', time: 45, lives: 3,
    start(ctx) {
      const { stage, hud, win, lose } = ctx;
      const need = { sayur: 3, rempah: 3 }, got = { sayur: 0, rempah: 0 }, pool = { sayur: ['🥬', '🥒', '🥦', '🍆'], rempah: ['🌶️', '🧅', '🧄', '🫚'], decoy: ['👟', '🥫', '🧦', '🔧'] };
      let lives = 3, left = 45, mistakes = 0, spawn = .3, dead = false;
      const order = document.createElement('div'); order.className = 'mg-order'; stage.append(order);
      const paint = () => { order.innerHTML = `<b class="${got.sayur >= 3 ? 'ok' : ''}">🥬 ${got.sayur}/3</b><b class="${got.rempah >= 3 ? 'ok' : ''}">🌶️ ${got.rempah}/3</b>`; hud.textContent = '❤'.repeat(lives) + ' · ' + Math.ceil(left) + 's'; };
      const H = () => stage.clientHeight, lanes = [0, 1, 2].map(i => { const l = document.createElement('div'); l.className = 'lane'; stage.append(l); return l; });
      const lay = () => lanes.forEach((l, i) => l.style.top = (H() * (.2 + i * .25)) + 'px'); lay();
      const items = [];
      const loop = dt => {
        if (dead) return; left -= dt; spawn -= dt;
        if (spawn <= 0) {
          spawn = rnd(.55, .95); const lane = (Math.random() * 3) | 0, r = Math.random(), type = r < .36 ? 'sayur' : r < .72 ? 'rempah' : 'decoy';
          const el = document.createElement('button'); el.className = 'it'; el.textContent = pick(pool[type]); el.style.top = (H() * (.2 + lane * .25) + 7) + 'px'; el.style.left = '-70px'; stage.append(el);
          const it = { el, type, x: -70, v: rnd(90, 150) + (45 - left) * 2 }; items.push(it);
          el.onpointerdown = e => {
            e.stopPropagation(); if (dead) return; el.onpointerdown = null;
            if (type === 'decoy' || got[type] >= need[type]) { mistakes++; lives--; buzz([60, 40, 60]); el.classList.add('shake'); el.style.background = '#FF9A94'; setTimeout(() => el.remove(), 250); }
            else { got[type]++; buzz(20); el.style.transition = 'transform .25s,opacity .25s'; el.style.transform = 'scale(1.5)'; el.style.opacity = 0; setTimeout(() => el.remove(), 250); }
            items.splice(items.indexOf(it), 1); paint();
            if (got.sayur >= 3 && got.rempah >= 3) { dead = true; win(mistakes ? 0 : 40); } else if (lives <= 0) { dead = true; lose('Tiga kesilapan. Cuba lagi!'); }
          };
        }
        const W = stage.clientWidth;
        for (const it of items.slice()) { it.x += it.v * dt; it.el.style.left = it.x + 'px'; if (it.x > W + 20) { it.el.remove(); items.splice(items.indexOf(it), 1); } }
        if (left <= 0) { dead = true; lose('Masa habis. Cuba lagi!'); } paint();
      };
      paint(); return { loop, stop() { dead = true; } };
    },
  },

  sapu: {
    title: 'Halaman Masjid Muhammadi', intro: 'Daun bertaburan! Gosok jari untuk menyapu daun ke dalam tong. Angin akan tiup daun lagi, jadi cepat!', time: 50,
    start(ctx) {
      const { stage, hud, win, lose } = ctx; const cv = document.createElement('canvas'); stage.append(cv); const c = cv.getContext('2d');
      let W = 0, H = 0, dead = false, left = 50, wind = 7, collected = 0, spawned = 0; const GOAL = 30;
      const fit = () => { W = cv.width = stage.clientWidth; H = cv.height = stage.clientHeight; }; fit();
      const leaves = [], cols = ['#C98A2B', '#E0A63A', '#8A5A1E', '#6FA33A', '#D8642E'];
      const mk = (x, y) => leaves.push({ x, y, vx: 0, vy: 0, a: rnd(0, 6.28), s: rnd(11, 17), c: pick(cols), in: false, pop: 0 });
      for (let i = 0; i < 38; i++) { mk(rnd(30, W - 30), rnd(60, H * .68)); spawned++; }
      const bin = () => ({ x: W / 2 - 62, y: H - 82, w: 124, h: 70 });
      let ptr = null, pv = { x: 0, y: 0 };
      const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptr = pos(e); pv = { x: 0, y: 0 }; };
      cv.onpointermove = e => { if (!ptr) return; const p = pos(e); pv = { x: p.x - ptr.x, y: p.y - ptr.y }; ptr = p; };
      cv.onpointerup = cv.onpointercancel = () => { ptr = null; pv = { x: 0, y: 0 }; };
      const loop = dt => {
        if (dead) return; left -= dt; wind -= dt; fit();
        if (wind <= 0) { wind = rnd(6, 9); const d = rnd(-1, 1) * 160; leaves.forEach(l => { if (!l.in) { l.vx += d + rnd(-40, 40); l.vy += rnd(-60, 60); } }); for (let i = 0; i < 4; i++) { mk(rnd(20, W - 20), rnd(30, 120)); spawned++; } }
        const b = bin();
        for (const l of leaves) {
          if (l.in) { l.pop += dt; continue; }
          if (ptr) { const dx = l.x - ptr.x, dy = l.y - ptr.y, d = Math.hypot(dx, dy); if (d < 52) { const f = (1 - d / 52); l.vx += pv.x * 14 * f + (dx / (d || 1)) * 140 * f; l.vy += pv.y * 14 * f + (dy / (d || 1)) * 140 * f; l.a += f * .3; } }
          l.x += l.vx * dt; l.y += l.vy * dt; const fr = Math.pow(.04, dt); l.vx *= fr; l.vy *= fr;
          if (l.x < 8) { l.x = 8; l.vx = Math.abs(l.vx) * .5; } if (l.x > W - 8) { l.x = W - 8; l.vx = -Math.abs(l.vx) * .5; } if (l.y < 8) { l.y = 8; l.vy = Math.abs(l.vy) * .5; } if (l.y > H - 8) { l.y = H - 8; l.vy = -Math.abs(l.vy) * .5; }
          if (l.x > b.x && l.x < b.x + b.w && l.y > b.y && l.y < b.y + b.h) { l.in = true; collected++; buzz(12); }
        }
        // draw
        c.clearRect(0, 0, W, H); c.fillStyle = '#C9B98A'; c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < H; y += 46) for (let x = (y / 46 % 2) * 23; x < W; x += 46) c.fillRect(x, y, 22, 22);
        c.fillStyle = '#4F5B74'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = '#7C89A6'; c.fillRect(b.x - 6, b.y - 8, b.w + 12, 14); c.fillStyle = '#FFF7E6'; c.font = '800 18px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText('TONG', b.x + b.w / 2, b.y + 44);
        for (const l of leaves) { if (l.in && l.pop > .4) continue; c.save(); c.translate(l.x, l.in ? b.y + 6 - l.pop * 30 : l.y); c.rotate(l.a); c.globalAlpha = l.in ? Math.max(0, 1 - l.pop * 2.4) : 1; c.fillStyle = l.c; c.beginPath(); c.ellipse(0, 0, l.s, l.s * .5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(-l.s, 0); c.lineTo(l.s, 0); c.stroke(); c.restore(); }
        if (ptr) { c.fillStyle = 'rgba(255,247,230,.25)'; c.beginPath(); c.arc(ptr.x, ptr.y, 46, 0, 7); c.fill(); c.strokeStyle = '#8A5A1E'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(ptr.x, ptr.y); c.lineTo(ptr.x + 22, ptr.y + 38); c.stroke(); }
        hud.textContent = '🍂 ' + collected + '/' + GOAL + ' · ' + Math.ceil(Math.max(0, left)) + 's';
        if (collected >= GOAL) { dead = true; win(left > 20 ? 30 : 0); } else if (left <= 0) { dead = true; lose('Masa habis. Daun masih bersepah!'); }
      };
      return { loop, stop() { dead = true; } };
    },
  },

  litar: {
    title: 'Bazar Tok Guru', intro: 'Ketik kepingan wayar untuk memutarnya. Sambungkan kuasa dari penjana di bawah ke semua 3 lampu gerai di atas! Buntu? Ketik Hint untuk nampak bayang laluan, tapi bonus Pitis hilang.', time: 70,
    start(ctx) {
      const { stage, hud, win, lose } = ctx; const cv = document.createElement('canvas'); stage.append(cv); const c = cv.getContext('2d');
      const COLS = 5, ROWS = 6, N = 1, E = 2, S = 4, Wd = 8, DIRS = [[N, 0, -1, S], [E, 1, 0, Wd], [S, 0, 1, N], [Wd, -1, 0, E]];
      const rot = m => ((m << 1) & 15) | (m & 8 ? 1 : 0);
      let grid, lamps, src, left = 70, dead = false, W = 0, H = 0, lit = new Set(), moves = 0, sol = [], onPath = [], hintOn = false, usedHint = false;
      function gen() {
        src = { r: ROWS - 1, c: 2 }; const seen = new Set([src.r * COLS + src.c]), parent = {}, stack = [src];
        while (stack.length) { const cur = stack[stack.length - 1]; const nb = DIRS.map(d => ({ r: cur.r + d[2], c: cur.c + d[1] })).filter(p => p.r >= 0 && p.r < ROWS && p.c >= 0 && p.c < COLS && !seen.has(p.r * COLS + p.c)); if (!nb.length) { stack.pop(); continue; } const nx = pick(nb); seen.add(nx.r * COLS + nx.c); parent[nx.r * COLS + nx.c] = cur.r * COLS + cur.c; stack.push(nx); }
        const cols = [0, 1, 2, 3, 4].sort(() => Math.random() - .5).slice(0, 3); lamps = cols.map(cc => ({ r: 0, c: cc }));
        const mask = new Array(ROWS * COLS).fill(0), link = (a, b) => { const ar = (a / COLS) | 0, ac = a % COLS, br = (b / COLS) | 0, bc = b % COLS; for (const d of DIRS) if (ar + d[2] === br && ac + d[1] === bc) { mask[a] |= d[0]; mask[b] |= d[3]; } };
        for (const l of lamps) { let k = l.r * COLS + l.c; while (k !== src.r * COLS + src.c) { link(k, parent[k]); k = parent[k]; } }
        onPath = mask.map(m => m !== 0); sol = mask.slice(); // remembered for the hint silhouette
        for (let i = 0; i < mask.length; i++) if (!mask[i]) { const r = Math.random(); mask[i] = r < .3 ? N | S : r < .65 ? N | E : r < .85 ? N | E | S : N; }
        grid = mask.slice();
        const solved = () => lamps.every(l => calc().has(l.r * COLS + l.c));
        let guard = 0; do { for (let i = 0; i < grid.length; i++) if (i !== src.r * COLS + src.c) { const t = (Math.random() * 4) | 0; for (let k = 0; k < t; k++) grid[i] = rot(grid[i]); } } while (solved() && guard++ < 20);
      }
      function calc() {
        const s = new Set([src.r * COLS + src.c]), q = [src.r * COLS + src.c];
        while (q.length) { const k = q.shift(), r = (k / COLS) | 0, cc = k % COLS; for (const d of DIRS) { const nr = r + d[2], nc = cc + d[1]; if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue; const nk = nr * COLS + nc; if ((grid[k] & d[0]) && (grid[nk] & d[3]) && !s.has(nk)) { s.add(nk); q.push(nk); } } }
        return s;
      }
      gen(); lit = calc();
      const hb = document.createElement('button'); hb.className = 'mg-hint'; hb.textContent = '💡 Hint'; stage.append(hb);
      hb.onclick = () => { hintOn = !hintOn; if (hintOn) usedHint = true; hb.classList.toggle('on', hintOn); hb.textContent = hintOn ? '💡 Sorok hint' : '💡 Hint'; };
      const fit = () => { W = cv.width = stage.clientWidth; H = cv.height = stage.clientHeight; }; fit();
      const geom = () => { const cs = Math.min((W - 24) / COLS, (H - 24) / ROWS), ox = (W - cs * COLS) / 2, oy = (H - cs * ROWS) / 2; return { cs, ox, oy }; };
      cv.onpointerdown = e => {
        if (dead) return; const r = cv.getBoundingClientRect(), g = geom(), x = e.clientX - r.left, y = e.clientY - r.top, cc = Math.floor((x - g.ox) / g.cs), rr = Math.floor((y - g.oy) / g.cs);
        if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS || (rr === src.r && cc === src.c)) return;
        const k = rr * COLS + cc; grid[k] = rot(grid[k]); moves++; buzz(10); lit = calc();
        if (lamps.every(l => lit.has(l.r * COLS + l.c))) { dead = true; setTimeout(() => win(left > 25 && !usedHint ? 40 : 0), 500); }
      };
      const loop = dt => {
        if (dead && !lamps.every(l => lit.has(l.r * COLS + l.c))) return; if (!dead) left -= dt; fit(); const g = geom();
        c.clearRect(0, 0, W, H);
        for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) {
          const k = r * COLS + cc, x = g.ox + cc * g.cs, y = g.oy + r * g.cs, m = grid[k], on = lit.has(k), mx = x + g.cs / 2, my = y + g.cs / 2;
          c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); if (c.roundRect) c.roundRect(x + 3, y + 3, g.cs - 6, g.cs - 6, 12); else c.rect(x + 3, y + 3, g.cs - 6, g.cs - 6); c.fill();
          if (hintOn && onPath[k]) { c.lineCap = 'round'; c.lineWidth = Math.max(7, g.cs * .13) + 12; c.strokeStyle = 'rgba(255,247,230,.5)'; for (const d of DIRS) if (sol[k] & d[0]) { c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + d[1] * g.cs / 2, my + d[2] * g.cs / 2); c.stroke(); } c.fillStyle = 'rgba(255,247,230,.5)'; c.beginPath(); c.arc(mx, my, c.lineWidth * .5, 0, 7); c.fill(); }
          c.lineCap = 'round'; c.lineWidth = Math.max(7, g.cs * .13); c.strokeStyle = on ? '#FFC93C' : '#8A93B8'; if (on) { c.shadowColor = '#FFC93C'; c.shadowBlur = 14; }
          for (const d of DIRS) if (m & d[0]) { c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + d[1] * g.cs / 2, my + d[2] * g.cs / 2); c.stroke(); } c.shadowBlur = 0;
          c.fillStyle = on ? '#FFC93C' : '#8A93B8'; c.beginPath(); c.arc(mx, my, c.lineWidth * .6, 0, 7); c.fill();
        }
        const sx = g.ox + src.c * g.cs, sy = g.oy + src.r * g.cs; c.fillStyle = '#E03E36'; c.fillRect(sx + 8, sy + 8, g.cs - 16, g.cs - 16); c.fillStyle = '#FFF7E6'; c.font = '800 ' + g.cs * .46 + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚡', sx + g.cs / 2, sy + g.cs / 2 + 2);
        for (const l of lamps) { const lx = g.ox + l.c * g.cs + g.cs / 2, ly = g.oy + l.r * g.cs + g.cs / 2, on = lit.has(l.r * COLS + l.c); c.fillStyle = on ? '#FFE27A' : '#3B4166'; if (on) { c.shadowColor = '#FFE27A'; c.shadowBlur = 28; } c.beginPath(); c.arc(lx, ly, g.cs * .3, 0, 7); c.fill(); c.shadowBlur = 0; c.fillStyle = on ? '#7A4B2A' : '#8A93B8'; c.font = '800 ' + g.cs * .3 + 'px sans-serif'; c.fillText('💡', lx, ly + 2); }
        hud.textContent = '💡 ' + lamps.filter(l => lit.has(l.r * COLS + l.c)).length + '/3 · ' + Math.ceil(Math.max(0, left)) + 's';
        if (!dead && left <= 0) { dead = true; lose('Masa habis. Gerai masih gelap!'); }
      };
      return { loop, stop() { dead = true; } };
    },
  },

  talam: {
    title: 'Kenduri Besar', intro: 'Tetamu dah lapar! Ketik hidangan di bawah, kemudian ketik meja tetamu yang minta hidangan itu. Hidang 8 tetamu sebelum mereka marah.', time: 70, lives: 3,
    start(ctx) {
      const { stage, hud, win, lose } = ctx; const dishes = ['🍛', '🐟', '🥤', '🍡'], guests = ['🧑', '👵', '👩', '🧔', '👴', '👧'];
      const GOAL = 8; let served = 0, lives = 3, left = 70, mistakes = 0, sel = null, dead = false;
      const dEl = document.createElement('div'); dEl.className = 'dishes'; stage.append(dEl);
      dEl.innerHTML = dishes.map((d, i) => `<button data-i="${i}">${d}</button>`).join('');
      const pos = [[3, 3], [53, 3], [3, 40], [53, 40]], tables = pos.map(([x, y]) => { const el = document.createElement('div'); el.className = 'tbl empty'; el.style.left = x + '%'; el.style.top = y + '%'; el.innerHTML = '<span></span><span class="o"></span><div class="pat"><i></i></div>'; stage.append(el); return { el, want: null, pat: 0, max: 0, wait: rnd(.3, 1.5) }; });
      dEl.onpointerdown = e => { const b = e.target.closest('button'); if (!b || dead) return; sel = +b.dataset.i; [...dEl.children].forEach(x => x.classList.toggle('sel', x === b)); buzz(8); };
      tables.forEach(t => t.el.onpointerdown = () => {
        if (dead || t.want === null) return; if (sel === null) return;
        if (sel === t.want) { served++; buzz(20); t.el.querySelector('.o').textContent = '✅'; t.want = null; t.wait = rnd(.6, 1.6); setTimeout(() => { if (t.want === null) { t.el.className = 'tbl empty'; t.el.children[0].textContent = ''; t.el.children[1].textContent = ''; } }, 400); }
        else { mistakes++; lives--; buzz([60, 40, 60]); t.el.classList.add('shake'); setTimeout(() => t.el.classList.remove('shake'), 300); }
        if (served >= GOAL) { dead = true; win(mistakes <= 1 ? 60 : 0); } else if (lives <= 0) { dead = true; lose('Tetamu marah! Cuba lagi!'); }
      });
      const paint = () => { hud.textContent = '🍽 ' + served + '/' + GOAL + ' · ' + '❤'.repeat(lives) + ' · ' + Math.ceil(Math.max(0, left)) + 's'; };
      const loop = dt => {
        if (dead) return; left -= dt;
        for (const t of tables) {
          if (t.want === null) { if (!t.el.classList.contains('empty') && t.el.children[1].textContent === '✅') continue; t.wait -= dt; if (t.wait <= 0 && tables.filter(x => x.want !== null).length < 3 + (served > 3 ? 1 : 0)) { t.want = (Math.random() * dishes.length) | 0; t.max = t.pat = Math.max(7, 13 - served * .6); t.el.className = 'tbl'; t.el.children[0].textContent = pick(guests); t.el.children[1].textContent = '💬' + dishes[t.want]; } }
          else { t.pat -= dt; const f = clamp(t.pat / t.max, 0, 1), bar = t.el.querySelector('.pat i'); bar.style.width = f * 100 + '%'; bar.style.background = f > .5 ? '#4ADE80' : f > .25 ? '#FFC93C' : '#F0504A'; if (t.pat <= 0) { mistakes++; lives--; t.want = null; t.wait = rnd(1, 2); t.el.className = 'tbl empty'; t.el.children[0].textContent = ''; t.el.children[1].textContent = ''; buzz([60, 40, 60]); if (lives <= 0) { dead = true; lose('Tetamu marah! Cuba lagi!'); return; } } }
        }
        if (left <= 0) { dead = true; lose('Masa habis. Cuba lagi!'); } paint();
      };
      paint(); return { loop, stop() { dead = true; } };
    },
  },
};

// Generic sorting game: a card slides down, tap the right bin before it lands. Used by the UMK and HRPZ quests.
const sortGame = cfg => ({
  title: cfg.title, intro: cfg.intro, time: 60, lives: 3,
  start(ctx) {
    const { stage, hud, win, lose } = ctx; const GOAL = 10; let done = 0, lives = 3, mistakes = 0, dead = false, left = 60, card = null, y = 0, speed = 80, locked = false;
    const bins = document.createElement('div'); bins.className = 'sbins'; stage.append(bins);
    bins.innerHTML = cfg.bins.map((b, i) => `<button data-i="${i}"><b>${b[0]}</b>${b[1]}</button>`).join('');
    const next = () => { if (card) card.el.remove(); const it = pick(cfg.items); const el = document.createElement('div'); el.className = 'scard'; el.innerHTML = `<b>${it[0]}</b>${it[1]}`; stage.append(el); card = { el, bin: it[2] }; y = -90; locked = false; };
    const wrong = () => { mistakes++; lives--; buzz([60, 40, 60]); card.el.classList.add('shake'); if (lives <= 0) { dead = true; lose(cfg.fail); } else { locked = true; setTimeout(() => { if (!dead) next(); }, 350); } };
    bins.onpointerdown = e => {
      const b = e.target.closest('button'); if (!b || dead || locked || !card) return; locked = true;
      if (+b.dataset.i === card.bin) { done++; buzz(24); card.el.style.transition = 'transform .25s,opacity .25s'; card.el.style.opacity = 0; card.el.style.transform += ' scale(.5)'; speed = 80 + done * 9; if (done >= GOAL) { dead = true; win(mistakes === 0 ? 40 : 0); } else setTimeout(() => { if (!dead) next(); }, 260); }
      else { locked = false; wrong(); locked = true; }
    };
    const paint = () => { hud.textContent = '✔ ' + done + '/' + GOAL + ' · ' + '❤'.repeat(lives) + ' · ' + Math.ceil(Math.max(0, left)) + 's'; };
    const loop = dt => {
      if (dead) return; left -= dt;
      if (card && !locked) { y += speed * dt; const lim = stage.clientHeight - 84 - 100; if (y >= lim) { locked = true; wrong(); } }
      if (card) card.el.style.top = y + 'px';
      if (left <= 0 && !dead) { dead = true; lose('Masa habis. Cuba lagi!'); } paint();
    };
    next(); paint(); return { loop, stop() { dead = true; } };
  },
});
GAMES.umk = sortGame({ title: 'Hari Pendaftaran', intro: 'Aisyah keliru dengan kampus baharu. Ketik tempat yang betul untuk setiap keperluan sebelum kad mendarat. Susun 10 kad.', fail: 'Terlalu banyak silap. Cuba lagi!',
  bins: [['🏠', 'Asrama'], ['📚', 'Perpustakaan'], ['🍜', 'Kafe'], ['📝', 'Pejabat']],
  items: [['😴', 'Nak tidur', 0], ['🛏', 'Letak beg di bilik', 0], ['📖', 'Cari buku rujukan', 1], ['🤫', 'Belajar dengan senyap', 1], ['🍛', 'Nak makan tengah hari', 2], ['🥤', 'Beli air sejuk', 2], ['🧾', 'Daftar kursus', 3], ['🪪', 'Ambil kad pelajar', 3]] });
GAMES.hrpz = sortGame({ title: 'Di Hospital', intro: 'Mak Nab tak tahu ke mana nak pergi. Ketik tempat yang betul untuk setiap keperluan sebelum kad mendarat. Bantu 10 orang.', fail: 'Terlalu banyak silap. Cuba lagi!',
  bins: [['💊', 'Farmasi'], ['🚑', 'Kecemasan'], ['🛏', 'Wad'], ['💁', 'Pertanyaan']],
  items: [['💊', 'Ambil ubat', 0], ['🧴', 'Tebus preskripsi', 0], ['🤕', 'Kemalangan jalan raya', 1], ['😮‍💨', 'Sesak nafas teruk', 1], ['👶', 'Melawat anak di wad', 2], ['🕐', 'Waktu melawat pesakit', 2], ['❓', 'Tanya arah ke klinik', 3], ['📋', 'Ambil nombor giliran', 3]] });

export function playMini(kind) {
  const G = GAMES[kind]; if (!G) return Promise.resolve({ win: true, bonus: 0 });
  if (!document.getElementById('mgCss')) { const s = document.createElement('style'); s.id = 'mgCss'; s.textContent = CSS; document.head.append(s); }
  return new Promise(resolve => {
    const root = document.createElement('div'); root.id = 'mgame';
    root.innerHTML = `<div class="mg-top"><button class="mg-x" aria-label="Keluar">×</button><div class="mg-title">${G.title}</div><div class="mg-hud"></div></div><div class="mg-stage"></div>`;
    document.body.append(root);
    const stage = root.querySelector('.mg-stage'), hud = root.querySelector('.mg-hud'); let game = null, raf = 0, last = 0, finished = false;
    const done = r => { if (finished) return; finished = true; cancelAnimationFrame(raf); game?.stop(); root.remove(); resolve(r); };
    root.querySelector('.mg-x').onclick = () => done({ win: false, bonus: 0 });
    const card = (html, ...btns) => { const el = document.createElement('div'); el.className = 'mg-card'; el.innerHTML = `<div>${html}</div>`; btns.forEach(([txt, cls, fn]) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = txt; b.onclick = () => { el.remove(); fn(); }; el.firstChild.append(b); }); stage.append(el); };
    const run = () => {
      stage.querySelectorAll(':scope > :not(.mg-card)').forEach(n => n.remove()); finished = false; last = 0;
      const ctx = { stage, hud, win: bonus => { cancelAnimationFrame(raf); try { sfx.fish(); } catch (e) {} buzz([40, 50, 80]); card(`<h2>Siap!</h2><p>${bonus ? 'Bagus! Bonus +' + bonus + ' Pitis.' : 'Kerja siap. Lain kali cuba lebih cepat atau tanpa silap untuk bonus!'}</p>`, ['Teruskan', 'red', () => done({ win: true, bonus })]); }, lose: msg => { cancelAnimationFrame(raf); try { sfx.hit(); } catch (e) {} card(`<h2>Belum berjaya</h2><p>${msg}</p>`, ['Cuba lagi', 'red', run], ['Keluar', 'line', () => done({ win: false, bonus: 0 })]); } };
      game?.stop(); game = G.start(ctx);
      const tick = now => { raf = requestAnimationFrame(tick); const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now; game.loop(dt); }; raf = requestAnimationFrame(tick);
    };
    card(`<h2>${G.title}</h2><p>${G.intro}</p>`, ['Mula', 'red', run]);
  });
}

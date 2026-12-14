// Story quest minigames (2D, light on phones). playMini(kind) resolves { win, bonus } when the player finishes or quits.
import { sfx } from './sfx.js';
import { startSapu3D } from './sapu3d.js';
import { startKenduri3D } from './kenduri3d.js';
import { startPhoneRepair3D } from './phonerepair3d.js';
import { startPasar3D } from './pasar3d.js';
import { startUmk3D } from './umk3d.js';
import { startHrpz3D } from './hrpz3d.js';
//   pasar: tap the groceries Mek Nab ordered as they slide past      sapu: sweep leaves into the bin with your finger
//   litar: rotate wire tiles so power reaches every lamp              talam: serve the right dish to each guest before they lose patience
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} try { Array.isArray(p) ? (p.length > 2 ? sfx.stamp() : sfx.slip()) : (p >= 20 ? sfx.coin() : sfx.tick(p)); } catch (e) {} };

const CSS = `
#mgame.full .mg-top{position:absolute;left:0;right:0;top:0;z-index:7;pointer-events:none;padding:max(8px,env(safe-area-inset-top)) 8px 0}
#mgame.full .mg-x{pointer-events:auto;width:38px;height:38px;font-size:20px;background:rgba(26,27,58,.8)}
#mgame.full .mg-title{display:none}
#mgame{position:fixed;inset:0;z-index:60;background:linear-gradient(#1B2250,#0A1030);color:#FFF7E6;font-family:"Baloo 2",system-ui,sans-serif;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#mgame .mg-top{display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 8px}
#mgame .mg-x{flex:none;min-width:44px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#FFF7E6;font:800 22px/1 sans-serif;cursor:pointer}
#mgame .mg-title{font-weight:800;font-size:20px;flex:1}
#mgame .mg-hud{font-weight:800;font-size:19px;display:flex;gap:12px;align-items:center}
#mgame .mg-stage{position:relative;flex:1;min-height:0;overflow:hidden}
#mgame canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#mgame .mg-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,16,48,.86);padding:20px;z-index:5}
#mgame .mg-card>div{background:#FFF8EA;color:#302539;border-radius:24px;padding:22px 20px;width:min(92vw,360px);text-align:center}
#mgame .mg-card h2{margin:0 0 6px;font:800 30px/1.1 "Baloo 2",sans-serif}
#mgame .mg-card p{margin:6px 0 10px;font-size:17px;line-height:1.35}
#mgame .mg-card .btn{width:100%;margin-top:8px}
@media (orientation:landscape) and (max-height:520px){#mgame .mg-card{align-items:flex-start;overflow-y:auto;padding:62px 16px 12px}#mgame.full .mg-card{padding-top:12px}#mgame .mg-card>div{margin:0 auto;padding:14px 18px;width:min(86vw,520px)}#mgame .mg-card h2{font-size:22px}#mgame .mg-card p,#mgame .mg-card li{font-size:14px;line-height:1.3}}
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
#mgame .pz{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:6px 10px calc(env(safe-area-inset-bottom,0px) + 10px);box-sizing:border-box}
#mgame .pz-list{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:rgba(255,255,255,.1);border-radius:14px;padding:8px 10px}#mgame .pz-h{font:800 12px "Baloo 2",sans-serif;opacity:.75;width:100%}
#mgame .pz-list b{background:#FFF7E6;color:#302539;border-radius:12px;padding:4px 10px;font:800 18px "Baloo 2",sans-serif}#mgame .pz-list b small{font-size:12px;opacity:.7}#mgame .pz-list b.ok{background:#4ADE80}#mgame .pz-list b.bad{background:#FF9A94}
#mgame .pz-tabs{display:flex;gap:6px}#mgame .pz-tabs button{flex:1;border:0;border-radius:12px;padding:9px 4px;background:rgba(255,255,255,.12);color:#FFF7E6;font:800 13px/1.1 "Baloo 2",sans-serif;cursor:pointer}#mgame .pz-tabs button.on{background:#FFC93C;color:#302539}#mgame .pz-tabs .pz-hag{flex:0 0 auto;background:#7A4B2A}#mgame .pz-tabs .pz-hag:disabled{opacity:.55}
#mgame .pz-shelf{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-content:start;overflow:auto}
#mgame .pz-card{position:relative;border:0;border-radius:16px;background:#FFF7E6;color:#302539;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}#mgame .pz-card .e{font-size:38px;line-height:1.1}#mgame .pz-card .n{font:700 12px/1.1 "Baloo 2",sans-serif}#mgame .pz-card .p{font:800 16px "Baloo 2",sans-serif;color:#B4361F}
#mgame .pz-card.wilt{background:#CFC8B8;filter:saturate(.45)}#mgame .pz-card.wilt .e{opacity:.7}#mgame .pz-card i{position:absolute;top:4px;left:4px;font:800 10px "Baloo 2",sans-serif;font-style:normal;background:#6B5B45;color:#fff;border-radius:8px;padding:1px 6px}#mgame .pz-card u{position:absolute;top:-6px;right:-4px;background:#E03E36;color:#fff;border-radius:50%;width:22px;height:22px;line-height:22px;text-decoration:none;font:800 13px "Baloo 2",sans-serif}
#mgame .pz-bot{background:rgba(0,0,0,.25);border-radius:16px;padding:8px}#mgame .pz-bk{display:flex;gap:4px;flex-wrap:wrap;min-height:40px;align-items:center}#mgame .pz-bk button{border:0;background:rgba(255,255,255,.14);border-radius:10px;font-size:24px;padding:2px 6px;cursor:pointer}#mgame .pz-bk small{opacity:.7;font-size:13px}
#mgame .pz-row{display:flex;gap:10px;align-items:center;margin-top:6px}#mgame .pz-tot{flex:1;font:800 20px "Baloo 2",sans-serif}#mgame .pz-tot.over{color:#FF8A80}#mgame .pz-pay{width:auto!important;margin:0!important;padding:0 26px;min-height:46px}
#mgame .pz-note{position:absolute;left:12px;right:12px;top:40%;z-index:6;background:#E03E36;color:#fff;border-radius:16px;padding:12px;text-align:center;font:800 17px "Baloo 2",sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.3)}#mgame .pz-note.ok{background:#2E9D5B}
#mgame .pz-hg{position:absolute;inset:0;z-index:5;background:rgba(10,16,48,.88);display:flex;align-items:center;justify-content:center;padding:20px}#mgame .pz-hg>div{background:#FFF8EA;color:#302539;border-radius:24px;padding:20px;width:min(92vw,360px);text-align:center}#mgame .pz-hg b{font:800 26px "Baloo 2",sans-serif}#mgame .pz-hg p{margin:4px 0 14px;font-size:15px}
#mgame .pz-bar{position:relative;height:30px;border-radius:15px;background:#E85C4A;margin:10px 0 14px;overflow:hidden}#mgame .pz-bar i{position:absolute;top:0;bottom:0}#mgame .pz-bar .g{left:41%;width:18%;background:#3DBE6A}#mgame .pz-bar .y.l{left:28%;width:13%;background:#F2C23C}#mgame .pz-bar .y.r{left:59%;width:13%;background:#F2C23C}#mgame .pz-bar em{position:absolute;top:-2px;bottom:-2px;width:8px;margin-left:-4px;background:#302539;border-radius:4px}
#mgame .sp-stick{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(26px,env(safe-area-inset-bottom));width:132px;height:132px;border-radius:50%;background:rgba(255,247,230,.22);border:3px solid rgba(255,247,230,.55);z-index:4;touch-action:none}#mgame .sp-knob{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(255,247,230,.88);box-shadow:0 4px 0 rgba(0,0,0,.25);pointer-events:none}@media (orientation:landscape){#mgame .sp-stick{width:104px;height:104px;bottom:max(16px,env(safe-area-inset-bottom))}#mgame .sp-knob{width:46px;height:46px;margin:-23px 0 0 -23px}#mgame .sp3-hint{bottom:132px!important}}#mgame .sp-tiup{position:absolute;right:14px;top:60px;z-index:4;border:0;border-radius:999px;padding:12px 20px;background:#FFC93C;color:#302539;font:800 20px "Baloo 2",sans-serif;box-shadow:0 5px 0 rgba(0,0,0,.3);animation:mgpulse .6s infinite alternate}@keyframes mgpulse{to{transform:scale(1.08)}}
#mgame .ls,#mgame .um{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:8px 14px calc(env(safe-area-inset-bottom,0px) + 14px);box-sizing:border-box;overflow:auto}#mgame .ls canvas{position:absolute;inset:0;width:100%;height:100%}
#mgame .ls-top{display:flex;justify-content:space-between;font:800 15px "Baloo 2",sans-serif;opacity:.85}#mgame .ls-sign{width:min(52vw,200px);margin:4px auto;filter:drop-shadow(0 6px 8px rgba(0,0,0,.4))}#mgame .ls-q{text-align:center;font:800 18px/1.3 "Baloo 2",sans-serif}#mgame .ls-q.big{font-size:22px;margin:14px 0 6px}
#mgame .ls-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}#mgame .ls-bar i{display:block;height:100%;width:100%;background:#FFC93C}#mgame .ls .lqo{width:100%;margin:auto 0 0}
#mgame .ls-gate{margin:auto;background:#FFF8EA;color:#302539;border-radius:24px;padding:22px;width:min(92vw,360px);text-align:center}#mgame .ls-gate b{font:800 26px "Baloo 2",sans-serif}#mgame .ls-gate p{font-size:16px;line-height:1.35}#mgame .ls-gate .btn{width:100%}
#mgame .ls-msg{position:absolute;left:14px;right:14px;top:44px;text-align:center;background:#E03E36;color:#fff;border-radius:14px;padding:8px;font:800 17px "Baloo 2",sans-serif;opacity:0;transition:opacity .2s;pointer-events:none}#mgame .ls-msg.on{opacity:1}#mgame .ls-msg.ok{background:#2E9D5B}
@media (max-height:560px) and (min-aspect-ratio:3/2){#mgame .ls{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-auto-rows:min-content;column-gap:18px;row-gap:8px;align-content:start;padding-top:4px}#mgame .ls>.ls-top{grid-column:1/-1}#mgame .ls>.ls-sign{grid-column:1;width:min(34vh,130px);margin:0 auto}#mgame .ls>.ls-q{grid-column:1;font-size:16px}#mgame .ls>.ls-bar{grid-column:1}#mgame .ls>.lqo{grid-column:2;grid-row:2/span 4;margin:0;align-self:center}#mgame .ls .lqo .btn{min-height:44px;padding-top:6px;padding-bottom:6px;font-size:15px}#mgame .ls>.ls-gate{grid-column:1/-1}}
#mgame .um-rules{background:rgba(255,255,255,.1);border-radius:14px;padding:8px 12px}#mgame .um-rules span{font:800 11px "Baloo 2",sans-serif;opacity:.7;letter-spacing:.08em}#mgame .um-rules p{margin:2px 0;font:700 14px/1.3 "Baloo 2",sans-serif}#mgame .um-rules p.new{color:#FFC93C;animation:mgpulse .5s 4 alternate}
#mgame .um-st{font:800 17px "Baloo 2",sans-serif}#mgame .um-st .face{font-size:30px;vertical-align:middle;margin-right:6px}#mgame .um-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}#mgame .um-bar i{display:block;height:100%;width:100%;background:#4ADE80}
#mgame .um-docs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;flex:1}#mgame .doc{background:#FFF7E6;color:#302539;border-radius:12px;padding:8px 6px;font:700 11px/1.2 "Baloo 2",sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.25)}#mgame .doc b{display:block;font:800 11px "Baloo 2",sans-serif;color:#1F6E5A;border-bottom:2px solid #1F6E5A;margin-bottom:4px}#mgame .doc small{display:block;opacity:.6;font-size:9px;margin-top:4px}#mgame .doc p{margin:0;font:800 13px/1.15 "Baloo 2",sans-serif;word-break:break-word}
#mgame .um-btns{display:flex;gap:10px}#mgame .um-btns .btn{flex:1;min-height:56px;font-size:20px;margin:0}#mgame .um-no{background:#E03E36;color:#fff}#mgame .um-yes{background:#2E9D5B;color:#fff}#mgame .um-fb{min-height:24px;text-align:center;font:800 16px "Baloo 2",sans-serif}#mgame .um-fb.good{color:#6EE7A0}#mgame .um-fb.bad{color:#FF9A94}
#mgame .shake{animation:mgshake .3s}
@keyframes mgshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
`;

const GAMES = {
  pasar: {
    // 3D market run with haggling, stale produce, a rival shopper and a cat thief (see pasar3d.js)
    title: 'Pasar Siti Khadijah', intro: 'Mek Nab beri senarai dan duit yang tak cukup untuk harga biasa. Berjalan di pasar, periksa barang, tawar harga dan bayar di Kaunter sebelum masa tamat.',
    start(ctx) { const g = startPasar3D(ctx); if (import.meta.env.DEV) window.__pasarG = g; return g; },
  },

  sapu: {
    // 3D yard sweep in the mosque forecourt (see sapu3d.js)
    title: 'Halaman Masjid Muhammadi', intro: 'Halaman masjid kotor! Guna butang bulat untuk berjalan dan menyapu DAUN ke tong hijau. TIN dan SAMPAH (ada bulatan kuning): tekan dengan jari lalu TARIK ke tong sampah, atau tolak dengan penyapu. Awas angin! Sapu cepat berturut-turut untuk dapat Tiup. 3 pusingan.', time: 95,
    start(ctx) { const g = startSapu3D(ctx); if (import.meta.env.DEV) window.__sapu = g; return g; },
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

  repair: {
    // 3D phone-repair bench at Fix Mobile (see phonerepair3d.js)
    title: 'Repair Telefon', intro: 'Ikut turutan kerja tukang telefon sebenar. Panaskan, buka, cabut bateri dahulu, tukar alat ganti, kemudian pasang semula.',
    start(ctx) { const g = startPhoneRepair3D(ctx); if (import.meta.env.DEV) window.__repair = g; return g; },
  },

  talam: {
    // 3D kenduri at Wakaf Che Yeh with NPC guests and a closing scene (see kenduri3d.js)
    title: 'Kenduri Besar', intro: 'Tetamu dah ramai di kenduri! Guna butang bulat untuk berjalan. Ambil hidangan di kaunter belakang, kemudian hantar kepada tetamu yang memintanya sebelum mereka hilang sabar. Hidang 10 tetamu. Siapa yang kau tolong tadi turut hadir dan buat tetamu lebih sabar.',
    start(ctx) { const g = startKenduri3D(ctx); if (import.meta.env.DEV) window.__kenduri = g; return g; },
  },
};

// UMK registration: 3D three-lane campus run (see umk3d.js). Replaces the old Papers-Please style desk.
GAMES.umk = {
  full: true, title: 'Larian Daftar UMK', intro: 'Aisyah lewat nak daftar! Bantu dia lari di jalan kampus, kutip 4 dokumen (Kad Pengenalan, Surat Tawaran, Resit, Gambar) dan sampai ke kaunter sebelum masa tamat. Seret ke kiri atau kanan untuk tukar lorong, seret ke atas untuk lompat. Elak motosikal, kon dan papan sekat.', time: 0,
  start(ctx) { const g = startUmk3D(ctx); if (import.meta.env.DEV) window.__umkG = g; return g; },
};
// HRPZ hospital ward: 3D triage rush (see hrpz3d.js). Replaces the old card-sorting game.
GAMES.hrpz = {
  full: true, title: 'Wad Kecemasan HRPZ', intro: 'Hospital sesak! Ketik pesakit, kemudian ketik bilik yang betul: Farmasi untuk ubat, X-Ray untuk patah, Wad untuk demam, Kecemasan untuk kes berdarah. Rawat 14 pesakit sebelum masa tamat. Jangan biar 3 orang marah dan pergi.', time: 0,
  start(ctx) { const g = startHrpz3D(ctx); if (import.meta.env.DEV) window.__hrpzG = g; return g; },
};

export function playMini(kind, opts = {}) {
  const G = GAMES[kind]; if (!G) return Promise.resolve({ win: true, bonus: 0 });
  if (!document.getElementById('mgCss')) { const s = document.createElement('style'); s.id = 'mgCss'; s.textContent = CSS; document.head.append(s); }
  return new Promise(resolve => {
    const root = document.createElement('div'); root.id = 'mgame'; if (G.full) root.classList.add('full');
    root.innerHTML = `<div class="mg-top"><button class="mg-x" aria-label="Keluar">×</button><div class="mg-title">${G.title}</div><div class="mg-hud"></div></div><div class="mg-stage"></div>`;
    document.body.append(root);
    const stage = root.querySelector('.mg-stage'), hud = root.querySelector('.mg-hud'); let game = null, raf = 0, last = 0, finished = false;
    const done = r => { if (finished) return; finished = true; cancelAnimationFrame(raf); game?.stop(); root.remove(); resolve(r); };
    root.querySelector('.mg-x').onclick = () => done({ win: false, bonus: 0 });
    const card = (html, ...btns) => { const el = document.createElement('div'); el.className = 'mg-card'; el.innerHTML = `<div>${html}</div>`; btns.forEach(([txt, cls, fn]) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = txt; b.onclick = () => { el.remove(); fn(); }; el.firstChild.append(b); }); stage.append(el); };
    const run = () => {
      stage.querySelectorAll(':scope > :not(.mg-card)').forEach(n => n.remove()); finished = false; last = 0;
      const ctx = { opts, stage, hud, win: (bonus, msg, score) => { cancelAnimationFrame(raf); try { sfx.fish(); } catch (e) {} buzz([40, 50, 80]); card(msg ? msg + `<p>${bonus ? 'Bayaran +' + bonus + ' Pitis.' : ''}</p>` : `<h2>Siap!</h2><p>${bonus ? 'Bagus! Bonus +' + bonus + ' Pitis.' : 'Kerja siap. Lain kali cuba lebih cepat atau tanpa silap untuk bonus!'}</p>`, ['Teruskan', 'red', () => done({ win: true, bonus, score })]); }, lose: msg => { cancelAnimationFrame(raf); try { sfx.hit(); } catch (e) {} card(`<h2>Belum berjaya</h2><p>${msg}</p>`, ['Cuba lagi', 'red', run], ['Keluar', 'line', () => done({ win: false, bonus: 0 })]); } };
      game?.stop(); game = G.start(ctx);
      const tick = now => { raf = requestAnimationFrame(tick); const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now; game.loop(dt); }; raf = requestAnimationFrame(tick);
    };
    card(`<h2>${G.title}</h2><p>${G.intro}</p>`, ['Mula', 'red', run]);
  });
}

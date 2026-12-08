// Pasar Siti Khadijah in 3D (Mek Nab's shopping run). Walk the market with a joystick, read the stalls, spot stale produce, haggle sellers
// with different personalities, beat a rival shopper to the last stock, and pay at the counter before the clock runs out.
// Design references: Shuk-game (clock + shopping list + haggling tactics) and Merek's Market (seller patience meter).
// Hard on purpose: cash is ~10% below the fair price of the list, so every purchase needs good haggling; the cheap bargains are usually stale.
// Contract: start(ctx) -> { loop(dt), stop() }, ends through ctx.win(bonus, messageHtml) or ctx.lose(message).
import * as THREE from 'three';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[(Math.random() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, k) => a + (b - a) * k;
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
const RM = v => 'RM' + (Math.round(v * 10) / 10).toFixed(1).replace('.0', '');

const STALLS = [
  { id: 'ikan', n: 'Gerai Ikan', who: 'Mak Cik Senah', ic: '🐟', x: -11, col: '#2F7DB5', it: [['🐟', 'Ikan kembung', 6, 'ikan'], ['🦐', 'Udang', 9, 'udang'], ['🦑', 'Sotong', 8, 'sotong'], ['🦀', 'Ketam', 10, 'ketam']] },
  { id: 'sayur', n: 'Gerai Sayur', who: 'Kak Ngah', ic: '🥬', x: -5.5, col: '#3E9B4F', it: [['🥬', 'Bayam', 2.5, 'daun'], ['🍆', 'Terung', 4, 'terung'], ['🥒', 'Timun', 3, 'timun'], ['🥕', 'Lobak', 3.5, 'lobak']] },
  { id: 'rempah', n: 'Gerai Rempah', who: 'Mak Cik Leha', ic: '🌶️', x: 0, col: '#C2410C', it: [['🌶️', 'Cili', 3, 'cili'], ['🧅', 'Bawang', 3.5, 'bawang'], ['🫚', 'Halia', 4, 'halia'], ['🍋', 'Limau', 2.5, 'limau']] },
  { id: 'ayam', n: 'Gerai Ayam', who: 'Pak Su Mat', ic: '🍗', x: 5.5, col: '#B7791F', it: [['🍗', 'Ayam', 12, 'ayam'], ['🥚', 'Telur', 8, 'telur'], ['🥩', 'Daging', 18, 'daging'], ['🦆', 'Itik', 14, 'itik']] },
  { id: 'kelapa', n: 'Gerai Kelapa', who: 'Wan Cik', ic: '🥥', x: 11, col: '#8A5A2B', it: [['🥥', 'Kelapa', 5, 'kelapa'], ['🍌', 'Pisang', 4, 'pisang'], ['🍠', 'Keledek', 3.5, 'keledek'], ['🍍', 'Nanas', 4.5, 'nanas']] },
];
const MOODS = [
  { k: 'ramah', n: 'Ramah', face: '😊', w: .34, stale: .25, hint: 'Senang berunding' },
  { k: 'garang', n: 'Garang', face: '😠', w: .17, stale: .15, hint: 'Susah ditawar, jarang jual barang lembik' },
  { k: 'licik', n: 'Licik', face: '😏', w: .24, stale: .55, hint: 'Suka letak barang lembik di depan' },
];
const COLORS = { ikan: '#B9C6D4', udang: '#F2A28C', sotong: '#EFE6D8', ketam: '#D9482B', daun: '#3E9B4F', terung: '#5B2C83', timun: '#4C9A3C', lobak: '#E8872B', cili: '#D6281F', bawang: '#C9A06A', halia: '#D8B36A', limau: '#9ACD32', ayam: '#E8B48A', telur: '#EFE0C0', daging: '#B0303A', itik: '#C99A6E', kelapa: '#8A5A2B', pisang: '#F2D24B', keledek: '#B5651D', nanas: '#E3B52B' };

const CSS = `
.ps{position:absolute;inset:0;background:#2A2018;overflow:hidden;color:#FFF7E6;font-family:"Baloo 2",system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
.ps canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.ps-top{position:absolute;left:8px;right:8px;top:6px;pointer-events:none}
.ps-row{display:flex;gap:6px;align-items:center}.ps-pill{background:rgba(26,20,14,.88);border:2px solid #FFC93C;border-radius:12px;padding:1px 9px;font:800 15px "Baloo 2",sans-serif}.ps-pill.red{border-color:#E03E36}.ps-pill.fl{flex:1;text-align:center}
.ps-list{display:flex;gap:5px;margin-top:5px;flex-wrap:wrap}.ps-it{background:rgba(26,20,14,.88);border:2px solid #5A4332;border-radius:11px;padding:1px 8px;font:800 13px "Baloo 2",sans-serif}.ps-it.ok{border-color:#4ADE80;background:rgba(30,80,50,.9)}.ps-it small{opacity:.75;font-weight:700}
.ps-msg{position:absolute;left:12px;right:12px;top:128px;text-align:center;font:800 16px "Baloo 2",sans-serif;background:rgba(20,22,40,.92);border:2px solid #FFC93C;border-radius:14px;padding:6px 10px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:4}.ps-msg.on{opacity:1}.ps-msg.bad{border-color:#E03E36}.ps-msg.good{border-color:#4ADE80}
.ps-stick{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(24px,env(safe-area-inset-bottom));width:128px;height:128px;border-radius:50%;background:rgba(255,247,230,.16);border:3px solid rgba(255,247,230,.45);touch-action:none}.ps-stick i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(255,247,230,.7)}
.ps-act{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(34px,env(safe-area-inset-bottom));min-width:120px;height:68px;border-radius:20px;border:0;background:#E03E36;color:#fff;font:800 20px "Baloo 2",sans-serif;box-shadow:0 5px 0 #8A1F1A;display:none;padding:0 14px}.ps-act.on{display:block;animation:psP 1s ease-in-out infinite}@keyframes psP{50%{transform:scale(1.06)}}
.ps-cat{position:absolute;left:50%;top:40%;margin:-44px 0 0 -70px;width:140px;height:88px;border-radius:22px;border:0;background:#FFC93C;color:#1A1B3A;font:800 22px "Baloo 2",sans-serif;display:none;z-index:5;box-shadow:0 5px 0 #8A5A00}.ps-cat.on{display:block;animation:psP .4s ease-in-out infinite}
.ps-sheet{position:absolute;left:0;right:0;bottom:0;z-index:6;background:#FFF7E6;color:#2B1D16;border-radius:20px 20px 0 0;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 12px);box-shadow:0 -6px 20px rgba(0,0,0,.4);max-height:62%;overflow:auto}
.ps-sh{display:flex;align-items:center;gap:8px}.ps-sh b{font:800 18px "Baloo 2",sans-serif;flex:1;line-height:1.1}.ps-sh small{display:block;font:700 12px "Baloo 2",sans-serif;opacity:.7}.ps-x{width:36px;height:36px;border-radius:50%;border:2px solid #2B1D16;background:#fff;color:#2B1D16;font:800 20px/1 sans-serif;padding:0}
.ps-pat{font-size:15px;letter-spacing:2px}
.ps-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.ps-p{background:#fff;border:2px solid #D8C9A6;border-radius:14px;padding:6px;text-align:center;position:relative;font:700 12px "Baloo 2",sans-serif}.ps-p .ps-e{font-size:34px;line-height:1.1;display:block}.ps-p b{display:block;font:800 14px "Baloo 2",sans-serif}.ps-p .ps-pr{font:800 16px "Baloo 2",sans-serif;color:#C2410C}.ps-p .ps-s{opacity:.7;display:block}
.ps-p .tag{display:inline-block;border-radius:8px;padding:0 6px;font:800 11px "Baloo 2",sans-serif;background:#E8F7EC;color:#1B6A3C}.ps-p .tag.bad{background:#FDE4E2;color:#9A1F18}.ps-p .tag.q{background:#EEE;color:#555}
.ps-bt{display:flex;gap:5px;margin-top:5px}.ps-bt button{flex:1;height:36px;border-radius:10px;border:0;font:800 13px "Baloo 2",sans-serif;background:#2E9D5B;color:#fff}.ps-bt button.o{background:#E8872B}.ps-bt button.g{background:#5A4332}.ps-bt button[disabled]{opacity:.4}
.ps-hg{position:absolute;inset:0;z-index:7;background:rgba(10,8,6,.7);display:flex;align-items:flex-end;justify-content:center}.ps-hg>div{width:100%;background:#FFF7E6;color:#2B1D16;border-radius:20px 20px 0 0;padding:12px 14px calc(env(safe-area-inset-bottom,0px) + 14px);text-align:center;font:700 14px "Baloo 2",sans-serif}.ps-hg h3{margin:0;font:800 20px "Baloo 2",sans-serif}
.ps-pc{display:flex;gap:6px;margin:8px 0}.ps-pc button{flex:1;height:46px;border-radius:12px;border:2px solid #2B1D16;background:#fff;color:#2B1D16;font:800 16px "Baloo 2",sans-serif}.ps-pc button.on{background:#FFC93C}
.ps-bar{position:relative;height:30px;border-radius:15px;background:#3A2A20;overflow:hidden;margin:6px 0}.ps-bar u{position:absolute;top:0;bottom:0;background:rgba(74,222,128,.7);border-left:2px solid #4ADE80;border-right:2px solid #4ADE80}.ps-bar em{position:absolute;top:-2px;bottom:-2px;width:7px;margin-left:-3px;border-radius:4px;background:#FFC93C}
.ps-go{width:100%;height:54px;border-radius:16px;border:0;background:#E03E36;color:#fff;font:800 22px "Baloo 2",sans-serif;box-shadow:0 5px 0 #8A1F1A}
.ps-card{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.74);padding:16px}.ps-card>div{width:min(350px,100%);background:#FFF7E6;color:#2B1D16;border-radius:18px;padding:16px;font:700 14px/1.4 "Baloo 2",sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.35)}.ps-card h3{margin:0 0 6px;font:800 24px "Baloo 2",sans-serif}.ps-card ul{margin:6px 0;padding-left:18px}.ps-card .ps-go{margin-top:8px}
@media (orientation:landscape) and (max-height:520px){.ps-msg{top:70px}.ps-stick{width:104px;height:104px;bottom:10px}.ps-sheet{max-height:92%;left:auto;width:min(520px,60%);right:0;border-radius:20px 0 0 0}.ps-hg>div{width:min(520px,60%)}}
`;

export function startPasar3D(ctx) {
  const { stage, hud, win, lose } = ctx;
  if (!document.getElementById('psCss')) { const s = document.createElement('style'); s.id = 'psCss'; s.textContent = CSS; document.head.appendChild(s); }
  const root = document.createElement('div'); root.className = 'ps'; stage.append(root);

  // ---------------- data for this run ----------------
  const stalls = STALLS.map(s => {
    const mood = pick(MOODS);
    return { ...s, mood, pat: 3, closedT: 0, hagCool: 0, prod: s.it.map(([e, n, pr, kind]) => { const fresh = Math.random() > mood.stale; const base = pr * rnd(.92, 1.14); return { e, n, kind, base, fresh, stock: 1 + ((Math.random() * 2) | 0), price: base * (fresh ? 1 : .68), seen: false, cut: 0 }; }) };
  });
  // list: 5 wanted lines on different stalls (one stall twice); every wanted item has at least one fresh copy
  const list = []; const order = stalls.map((s, i) => i).sort(() => Math.random() - .5); const lines = order.concat([order[0]]).slice(0, 5);
  lines.forEach(si => { const s = stalls[si]; const free = s.prod.filter(p => !list.some(l => l.p === p)); const p = pick(free); p.fresh = true; p.price = p.base; p.stock = Math.max(p.stock, 1); list.push({ p, s, qty: 1 + (Math.random() < .35 ? 1 : 0), got: 0 }); });
  list.forEach(l => { l.p.stock = Math.max(l.p.stock, l.qty); });
  const fair = list.reduce((a, l) => a + l.p.base * l.qty, 0);
  let cash = Math.round(fair * .9 * 2) / 2, cash0 = cash, left = 110, strikes = 0, hidu = 3, basket = [], dead = false, nearStall = -1, mekCalled = false, sheet = null, hg = null, ended = false, saved = 0;
  const T0 = left;

  // ---------------- three.js ----------------
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const cv = renderer.domElement; root.append(cv);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#F2D9A8'); scene.fog = new THREE.Fog('#F2D9A8', 28, 60);
  const cam = new THREE.PerspectiveCamera(46, 1, .1, 120);
  scene.add(new THREE.HemisphereLight('#FFF1D6', '#8A6A48', 1.05)); const sun = new THREE.DirectionalLight('#FFE3B0', 1.7); sun.position.set(-6, 16, 8); scene.add(sun);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .7, metalness: o.m ?? 0, ...(o.t ? { transparent: true, opacity: o.o } : {}) });
  const B = (w, h, d, mat, x, y, z, p = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); p.add(m); return m; };
  const C = (rt, rb, h, mat, x, y, z, p = scene, seg = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); p.add(m); return m; };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // hall: tile floor, walls with arches, roof beams, bunting
  { const ft = tex(256, 256, (g, w, h) => { g.fillStyle = '#C9B28A'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#BFA77C' : '#D2BB93'; g.fillRect(x * 32, y * 32, 32, 32); } }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(10, 8);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: ft, roughness: .85 })); fl.rotation.x = -Math.PI / 2; scene.add(fl); }
  { const wt = tex(256, 128, (g, w, h) => { g.fillStyle = '#F4E4C0'; g.fillRect(0, 0, w, h); g.fillStyle = '#C2410C'; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#2E9D5B'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 28); g.lineTo(i * 32 + 32, 0); g.fill(); } }); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(5, 1);
    const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: .9 }); const w1 = new THREE.Mesh(new THREE.PlaneGeometry(32, 8), wm); w1.position.set(0, 4, -12); scene.add(w1); const w2 = new THREE.Mesh(new THREE.PlaneGeometry(24, 8), wm); w2.position.set(-16, 4, 0); w2.rotation.y = Math.PI / 2; scene.add(w2); const w3 = w2.clone(); w3.position.x = 16; w3.rotation.y = -Math.PI / 2; scene.add(w3); }
  for (let x = -14; x <= 14; x += 7) B(.5, 8, .5, M('#B8473A'), x, 4, -11.8); for (let z = -8; z <= 8; z += 8) { B(.5, 8, .5, M('#B8473A'), -15.8, 4, z); B(.5, 8, .5, M('#B8473A'), 15.8, 4, z); }
    { const colsB = ['#E03E36', '#FFC93C', '#2E9D5B', '#2F7DB5']; for (let i = 0; i < 28; i++) { const x = -14 + i, f = new THREE.Mesh(new THREE.ConeGeometry(.25, .5, 3), M(colsB[i % 4])); f.rotation.x = Math.PI; f.position.set(x, 6.3 - Math.sin(i / 27 * Math.PI) * -.4 - .4, -6.5); scene.add(f); } B(28, .02, .02, M('#222'), 0, 6.6, -6.5); }
  // central round pillars + market sign + entrance
  const solids = []; // AABB [x0,x1,z0,z1]
  for (const x of [-6, 6]) { C(.7, .7, 3, M('#B8473A'), x, 1.5, 1.5); solids.push([x - .8, x + .8, .7, 2.3]); }
  { const st = tex(512, 128, (g, w, h) => { g.fillStyle = '#7A1F3A'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFC93C'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#FFF7E6'; g.font = '800 54px sans-serif'; g.textAlign = 'center'; g.fillText('PASAR SITI KHADIJAH', 256, 80); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), new THREE.MeshBasicMaterial({ map: st })); sg.position.set(0, 6.2, -11.9); scene.add(sg); }
  // checkout counter (front right)
  const KAUNTER = { x: 10, z: 8 };
  { const kt = new THREE.Group(); kt.position.set(KAUNTER.x, 0, KAUNTER.z); scene.add(kt); B(4, 1.2, 1.4, M('#7A4E2C'), 0, .6, 0, kt); B(4.2, .12, 1.6, M('#C99A6E'), 0, 1.25, 0, kt); B(.8, .5, .6, M('#2B2B2E', { m: .4 }), -1, 1.55, 0, kt);
    const ct = tex(256, 64, (g, w, h) => { g.fillStyle = '#2E9D5B'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 40px sans-serif'; g.textAlign = 'center'; g.fillText('KAUNTER', 128, 46); }); const cs = new THREE.Mesh(new THREE.PlaneGeometry(3, .75), new THREE.MeshBasicMaterial({ map: ct })); cs.position.set(0, 3, 0); kt.add(cs); C(.04, .04, 1.8, M('#444'), -1.4, 2.1, 0, kt, 6); C(.04, .04, 1.8, M('#444'), 1.4, 2.1, 0, kt, 6);
    solids.push([KAUNTER.x - 2.1, KAUNTER.x + 2.1, KAUNTER.z - .8, KAUNTER.z + .8]); }
  // person builder (tudung for women sellers)
  const person = (bodyCol, headCol, tudung) => { const g = new THREE.Group(); const body = C(.42, .52, 1.1, M(bodyCol), 0, .75, 0, g, 12); const head = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 12), M(headCol)); head.position.y = 1.55; g.add(head); if (tudung) { const t = new THREE.Mesh(new THREE.SphereGeometry(.4, 14, 12, 0, Math.PI * 2, 0, Math.PI * .62), M(tudung)); t.position.y = 1.58; t.rotation.x = -.15; g.add(t); const t2 = C(.4, .5, .55, M(tudung), 0, 1.15, -.02, g, 12); } else { const h = new THREE.Mesh(new THREE.SphereGeometry(.36, 12, 10, 0, Math.PI * 2, 0, Math.PI * .5), M('#1B1B1D')); h.position.y = 1.6; g.add(h); } B(.2, .5, .2, M(headCol), -.52, .9, 0, g); B(.2, .5, .2, M(headCol), .52, .9, 0, g); g.userData.body = body; scene.add(g); return g; };
  // produce piles
  const pile = (p, parent, x, z) => { const g = new THREE.Group(); g.position.set(x, 1.3, z); parent.add(g); const col = new THREE.Color(COLORS[p.kind] || '#999'); if (!p.fresh) col.lerp(new THREE.Color('#6B5B45'), .55); const mat = M('#' + col.getHexString(), { r: p.fresh ? .45 : .95 }); const n = 6 + p.stock * 2;
    for (let i = 0; i < n; i++) { let m; const k = p.kind; if (['ikan', 'sotong', 'pisang', 'timun', 'lobak', 'terung', 'halia', 'keledek'].includes(k)) { m = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .32, 3, 8), mat); m.rotation.z = Math.PI / 2 + rnd(-.4, .4); m.rotation.y = rnd(0, 3); } else if (['kelapa', 'nanas', 'bawang', 'limau', 'cili'].includes(k)) { m = new THREE.Mesh(new THREE.SphereGeometry(k === 'kelapa' || k === 'nanas' ? .2 : .13, 8, 6), mat); } else if (k === 'daun') { m = new THREE.Mesh(new THREE.IcosahedronGeometry(.2, 0), mat); m.scale.y = .6; } else { m = new THREE.Mesh(new THREE.BoxGeometry(.24, .14, .2), mat); } m.position.set((Math.random() - .5) * .8, (i % 3) * .1 + .12, (Math.random() - .5) * .55); g.add(m); }
    if (!p.fresh) { const fl = new THREE.Mesh(new THREE.SphereGeometry(.035, 5, 4), new THREE.MeshBasicMaterial({ color: '#222' })); fl.position.set(.2, .5, .1); fl.userData.fly = true; g.add(fl); g.userData.fly = fl; } return g; };
  const sellers = [];
  stalls.forEach((s, si) => {
    const g = new THREE.Group(); g.position.set(s.x, 0, -9); scene.add(g); s.g = g;
    B(4.6, 1.2, 1.7, M('#7A4E2C'), 0, .6, 1.3, g); B(4.8, .1, 1.9, M('#C99A6E'), 0, 1.25, 1.3, g); B(4.6, 3.2, .3, M('#6B4A2B'), 0, 1.6, -.5, g); for (const x of [-2.2, 2.2]) C(.06, .06, 3.6, M('#555'), x, 1.8, 2.15, g, 6);
    const aw = tex(128, 64, (gx, w, h) => { for (let i = 0; i < 8; i++) { gx.fillStyle = i % 2 ? '#FFF7E6' : s.col; gx.fillRect(i * 16, 0, 16, h); } }); aw.wrapS = THREE.RepeatWrapping; const a = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.5), new THREE.MeshStandardMaterial({ map: aw, side: THREE.DoubleSide, roughness: .8 })); a.position.set(0, 3.6, .55); a.rotation.x = -Math.PI / 2 + .55; g.add(a);
    const sgn = tex(256, 96, (gx, w, h) => { gx.fillStyle = '#FFF7E6'; gx.fillRect(0, 0, w, h); gx.strokeStyle = s.col; gx.lineWidth = 8; gx.strokeRect(4, 4, w - 8, h - 8); gx.fillStyle = '#2B1D16'; gx.font = '800 34px sans-serif'; gx.textAlign = 'center'; gx.fillText(s.n, w / 2, 40); gx.font = '700 22px sans-serif'; gx.fillText(s.ic + ' ' + s.who, w / 2, 76); }); const sp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshBasicMaterial({ map: sgn })); sp.position.set(0, 3.9, 2.1); g.add(sp);
    s.piles = s.prod.map((p, i) => pile(p, g, -1.6 + i * 1.07, 1.3)); const sel = person(pick(['#E8B13A', '#2F7DB5', '#B8473A', '#2E9D5B', '#8A5A2B']), pick(['#E8B48A', '#C99A6E', '#7A4A2E']), s.id === 'ayam' ? null : pick(['#7A1F3A', '#2E5E8A', '#5B2C83', '#2F6F4F'])); sel.position.set(s.x, 0, -9 + .55); s.seller = sel; s.seed = Math.random() * 6;
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.6, 28), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .0, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(s.x, .05, -6.6); scene.add(ring); s.ring = ring;
    solids.push([s.x - 2.4, s.x + 2.4, -9.2, -6.8]);
  });
  // player + wandering shoppers + rival
  const me = person('#2E9D5B', '#C99A6E', null); me.position.set(0, 0, 7); let face = Math.PI;
  const crowd = []; for (let i = 0; i < 5; i++) { const p = person(pick(['#B8473A', '#2F7DB5', '#8A5A2B', '#E8B13A', '#5B2C83']), pick(['#E8B48A', '#C99A6E', '#7A4A2E']), pick(['#7A1F3A', '#2E5E8A', null])); p.position.set(rnd(-12, 12), 0, rnd(-3, 7)); crowd.push({ g: p, tx: rnd(-12, 12), tz: rnd(-3, 7), sp: rnd(.8, 1.4) }); }
  const rival = person('#E03E36', '#E8B48A', '#E03E36'); rival.position.set(-14, 0, 4); const rv = { g: rival, tx: -14, tz: 4, state: 'idle', t: rnd(16, 24), target: null, warn: 0 };
  { const m = new THREE.Mesh(new THREE.ConeGeometry(.18, .4, 8), new THREE.MeshBasicMaterial({ color: '#E03E36' })); m.rotation.x = Math.PI; m.position.y = 2.4; rival.add(m); rv.mark = m; }
  const cat = new THREE.Group(); { B(.5, .3, .25, M('#E8872B'), 0, .22, 0, cat); const h = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), M('#E8872B')); h.position.set(.3, .35, 0); cat.add(h); B(.4, .06, .06, M('#E8872B'), -.4, .3, 0, cat); } cat.visible = false; scene.add(cat);

  // ---------------- UI ----------------
  root.insertAdjacentHTML('beforeend', `<div class="ps-top"><div class="ps-row"><span class="ps-pill" id="psCash"></span><span class="ps-pill fl" id="psTime"></span><span class="ps-pill red" id="psHp"></span></div><div class="ps-list" id="psList"></div></div><div class="ps-msg"></div><div class="ps-stick"><i></i></div><button class="ps-act"></button><button class="ps-cat">${T_('Kucing! Halau!')}</button>`);
  const $ = s => root.querySelector(s), $msg = $('.ps-msg'), $act = $('.ps-act'), $cat = $('.ps-cat'), $stick = $('.ps-stick'), $knob = $('.ps-stick i');
  let msgT = 0; const say = (t, kind = '', d = 2.4) => { $msg.textContent = T_(t); $msg.className = 'ps-msg on ' + kind; msgT = d; };
  const have = l => basket.filter(b => b.p === l.p && b.p.fresh).length;
  const paintTop = () => { $('#psCash').textContent = '💰 ' + RM(cash); $('#psTime').textContent = '⏱ ' + Math.ceil(Math.max(0, left)) + 's · 👃 ' + hidu; $('#psHp').textContent = '❤'.repeat(3 - strikes) + '🖤'.repeat(strikes);
    $('#psList').innerHTML = list.map(l => { const g = basket.filter(b => b.p === l.p).length; return `<span class="ps-it ${g >= l.qty ? 'ok' : ''}">${l.qty}× ${l.p.e} ${T_(l.p.n)} <small>${g}/${l.qty} · ${T_(l.s.n.replace('Gerai ', ''))}</small></span>`; }).join(''); hud.textContent = RM(cash); };
  // stick
  const stick = { x: 0, z: 0, id: null };
  $stick.addEventListener('pointerdown', e => { if (sheet || hg) return; e.preventDefault(); stick.id = e.pointerId; $stick.setPointerCapture(e.pointerId); mv(e); });
  const mv = e => { if (e.pointerId !== stick.id) return; const r = $stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dz = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; } stick.x = dx; stick.z = dz; $knob.style.transform = `translate(${dx * 36}px,${dz * 36}px)`; };
  $stick.addEventListener('pointermove', mv); const rel = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.z = 0; $knob.style.transform = ''; }; $stick.addEventListener('pointerup', rel); $stick.addEventListener('pointercancel', rel);
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); const keys = {}; function kd(e) { keys[e.key] = 1; } function ku(e) { keys[e.key] = 0; }

  // ---------------- stall sheet ----------------
  const closeSheet = () => { if (sheet) { sheet.el.remove(); sheet = null; } };
  const openSheet = si => {
    closeSheet(); const s = stalls[si]; const el = document.createElement('div'); el.className = 'ps-sheet'; root.append(el); sheet = { el, si };
    const paint = () => {
      const pats = '🟢'.repeat(s.pat) + '⚪'.repeat(3 - s.pat);
      el.innerHTML = `<div class="ps-sh"><b>${s.ic} ${T_(s.n)} <small>${s.who} · ${s.mood.face} ${T_(s.mood.n)} · ${T_(s.mood.hint)}</small></b><span class="ps-pat">${pats}</span><button class="ps-x">×</button></div><div class="ps-grid">${s.prod.map((p, i) => { const tag = p.seen ? (p.fresh ? `<span class="tag">${T_('Segar')}</span>` : `<span class="tag bad">${T_('Lembik')}</span>`) : `<span class="tag q">${T_('Belum periksa')}</span>`; const ng = basket.filter(b => b.p === p).length; return `<div class="ps-p"><span class="ps-e">${p.e}</span><b>${T_(p.n)}</b><span class="ps-pr">${RM(p.price)}</span><span class="ps-s">${T_('Stok')} ${p.stock}${ng ? ' · ' + T_('Bakul') + ' ' + ng : ''}</span><div>${tag}</div><div class="ps-bt"><button class="g" data-a="i" data-i="${i}" ${p.seen || hidu < 1 ? 'disabled' : ''}>👃</button><button class="o" data-a="h" data-i="${i}" ${p.stock < 1 || s.pat < 1 || p.cut ? 'disabled' : ''}>${T_('Tawar')}</button><button data-a="b" data-i="${i}" ${p.stock < 1 ? 'disabled' : ''}>${T_('Beli')}</button></div></div>`; }).join('')}</div>`;
    };
    paint(); sheet.paint = paint;
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('ps-x')) return closeSheet(); const p = s.prod[+b.dataset.i]; if (!p) return; const a = b.dataset.a;
      if (a === 'i') { if (hidu < 1 || p.seen) return; hidu--; p.seen = true; sfx.click(); say(p.fresh ? `${T_(p.n)}: ${T_('segar, cantik')}` : `${T_(p.n)}: ${T_('lembik, jangan beli!')}`, p.fresh ? 'good' : 'bad'); paintTop(); paint(); }
      else if (a === 'b') buy(s, p); else if (a === 'h') startHaggle(s, p); };
  };
  const buy = (s, p) => { if (p.stock < 1) return; if (cash < p.price) { say('Duit tak cukup!', 'bad'); buzz([30, 30]); return; } cash = Math.round((cash - p.price) * 10) / 10; p.stock--; basket.push({ p, paid: p.price, s }); sfx.coin(); sfx.pop(); buzz(20); if (p.cut) saved += p.base * 1 - p.price; refreshPile(s); paintTop(); if (sheet) sheet.paint(); };
  const refreshPile = s => { s.piles.forEach((g, i) => { g.visible = s.prod[i].stock > 0; g.scale.setScalar(.6 + s.prod[i].stock * .2); }); };
  stalls.forEach(refreshPile);

  // ---------------- haggle duel ----------------
  const startHaggle = (s, p) => {
    if (hg) return; let pct = 20; const el = document.createElement('div'); el.className = 'ps-hg'; root.append(el);
    const draw = () => { const w = s.mood.w * (1 - (pct - 10) / 55); el.innerHTML = `<div><h3>${s.mood.face} ${T_('Tawar')} ${p.e} ${T_(p.n)}</h3><p>${T_('Harga')} ${RM(p.price)} · ${T_('Kesabaran')} ${'🟢'.repeat(s.pat)}${'⚪'.repeat(3 - s.pat)}</p><div class="ps-pc">${[10, 20, 30, 40].map(v => `<button data-v="${v}" class="${v === pct ? 'on' : ''}">-${v}%</button>`).join('')}</div><p>${T_('Makin besar tawaran, makin sempit zon hijau.')}</p><div class="ps-bar"><u style="left:${50 - w * 50}%;width:${w * 100}%"></u><em></em></div><button class="ps-go">${T_('Tawar!')}</button><button class="ps-go" style="background:#5A4332;box-shadow:0 5px 0 #3A2A20;height:40px;font-size:16px;margin-top:6px" data-c="1">${T_('Batal')}</button></div>`; hg.w = w; };
    hg = { el, t: Math.random() * 3, sp: 1.5 + Math.random() * .6, x: .5, w: .3 }; draw();
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { el.remove(); hg = null; return; } if (b.dataset.v) { pct = +b.dataset.v; draw(); return; }
      const d = Math.abs(hg.x - .5), full = d < hg.w / 2, near = !full && d < hg.w / 2 + .1; el.remove(); hg = null;
      if (full) { p.price = Math.round(p.price * (1 - pct / 100) * 10) / 10; p.cut = pct; sfx.coin(); say(`${s.who}: ${pct >= 30 ? T_('Hmm... ambillah, murah ni!') : T_('Okey, kurang sikit.')} -${pct}%`, 'good'); buzz(24); }
      else if (near) { const h = Math.max(5, Math.round(pct / 2)); p.price = Math.round(p.price * (1 - h / 100) * 10) / 10; p.cut = h; say(`${s.who}: ${T_('Setengah sahaja.')} -${h}%`, 'good', 2); }
      else { s.pat--; buzz([60, 40, 60]); sfx.hit(); if (s.pat <= 0) { s.hagCool = 20; p.price = Math.round(p.price * 1.1 * 10) / 10; say(`${s.who}: ${T_('Dah! Aku tak mahu berunding lagi!')}`, 'bad'); } else say(`${s.who}: ${T_('Mana boleh macam tu!')}`, 'bad'); }
      paintTop(); if (sheet) sheet.paint(); };
  };

  // ---------------- checkout ----------------
  const checkout = () => {
    if (hg || ended) return; closeSheet(); const wrong = [], stale = [], extra = []; basket.forEach(b => { if (!b.p.fresh) stale.push(b); else if (!list.some(l => l.p === b.p)) extra.push(b); });
    const missing = list.filter(l => have(l) < l.qty), over = list.filter(l => have(l) > l.qty);
    if (missing.length) { say(`${T_('Belum cukup:')} ${missing.map(l => l.p.e).join(' ')}`, 'bad'); buzz([30, 30]); return; }
    if (stale.length || extra.length || over.length) { strikes++; buzz([80, 50, 80]); const bad = stale.length ? T_('Eh, ada yang lembik!') : T_('Ini bukan yang aku minta!'); stale.concat(extra).forEach(b => { const i = basket.indexOf(b); if (i >= 0) basket.splice(i, 1); }); say(`Mek Nab: ${bad}`, 'bad', 3); sfx.hit(); paintTop(); if (strikes >= 3) { finish(false, T_('Mek Nab marah. Cuba lagi!')); } return; }
    finish(true);
  };
  const finish = (ok, msg) => {
    if (ended) return; ended = true; dead = true;
    if (!ok) return lose(msg);
    const sv = Math.max(0, Math.round((fair - (cash0 - cash)) * 10) / 10), speed = left > T0 * .3, clean = strikes === 0; const bonus = (clean ? 20 : 0) + (speed ? 15 : 0) + (cash >= 4 ? 15 : 0) + (sv >= fair * .1 ? 10 : 0);
    win(bonus, `<h2>${T_('Siap beli-belah!')}</h2><p>${T_('Mek Nab: Cantik semua! Terima kasih.')}</p><p>${T_('Belanja')} ${RM(cash0 - cash)} · ${T_('Baki')} ${RM(cash)} · ${T_('Jimat')} ${RM(sv)}</p><p>${clean ? T_('Tiada silap') + ' · ' : ''}${speed ? T_('Cepat') + ' · ' : ''}${T_('Bonus')} +${bonus}</p>`);
  };

  // ---------------- loop ----------------
  const fit = () => { const w = root.clientWidth || 390, h = root.clientHeight || 700; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .8 ? 58 : 46; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit); ro.observe(root); fit();
  let catT = rnd(35, 70), catAct = null, started = false, walk = 0, rivalWarn = 0;
  const step = (g, tx, tz, sp, dt) => { const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz); if (d < .1) return true; g.position.x += dx / d * sp * dt; g.position.z += dz / d * sp * dt; g.rotation.y = Math.atan2(dx, dz); return false; };
  const hitSolid = (x, z, r) => solids.some(([a, b, c, d]) => x + r > a && x - r < b && z + r > c && z - r < d) || x < -15 || x > 15 || z < -10.8 || z > 10.5;
  function loop(dt) {
    if (dead) return; if (msgT > 0) { msgT -= dt; if (msgT <= 0) $msg.className = 'ps-msg'; }
    const t = performance.now() / 1000;
    if (started && !sheet && !hg) {
      left -= dt; if (left <= 0) { dead = true; ended = true; return lose(T_('Masa habis. Mek Nab dah menunggu!')); }
      let ix = stick.x + (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), iz = stick.z + (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); const il = Math.hypot(ix, iz); if (il > .08) { if (il > 1) { ix /= il; iz /= il; } const sp = 6.2, nx = me.position.x + ix * sp * dt, nz = me.position.z + iz * sp * dt; if (!hitSolid(nx, me.position.z, .5)) me.position.x = nx; if (!hitSolid(me.position.x, nz, .5)) me.position.z = nz; face = Math.atan2(ix, iz); walk += dt * 10; if (Math.floor(walk / 3.4) !== Math.floor((walk - dt * 10) / 3.4)) sfx.tick(0); } me.rotation.y = lerp(me.rotation.y, face, .25); me.position.y = il > .1 ? Math.abs(Math.sin(walk)) * .08 : 0;
      // nearest stall / counter prompt
      nearStall = -1; stalls.forEach((s, i) => { if (Math.abs(me.position.x - s.x) < 2.7 && me.position.z < -4.4) nearStall = i; });
      const atK = Math.hypot(me.position.x - KAUNTER.x, me.position.z - (KAUNTER.z - 1.8)) < 2.6;
      if (nearStall >= 0) { $act.textContent = `${stalls[nearStall].ic} ${T_('Lihat gerai')}`; $act.className = 'ps-act on'; $act.onclick = () => openSheet(nearStall); } else if (atK) { $act.textContent = '💳 ' + T_('Bayar'); $act.className = 'ps-act on'; $act.onclick = checkout; } else $act.className = 'ps-act';
      // Mek Nab changes one item halfway
      if (!mekCalled && left < T0 * .55) { mekCalled = true; const l = pick(list.filter(x => have(x) === 0)); if (l) { const s = pick(stalls.filter(x => x !== l.s)); const free = s.prod.filter(p => !list.some(q => q.p === p)); const p = pick(free); p.fresh = true; p.price = p.base; p.stock = Math.max(p.stock, 1); const old = l.p; l.p = p; l.s = s; l.qty = 1; l.got = 0; say(`Mek Nab: ${T_('Eh, tukar! Tak jadi')} ${old.e}, ${T_('belikan')} ${p.e} ${T_('pula!')}`, 'bad', 4); sfx.bell(); buzz([40, 30, 40]); s.piles = s.piles; } }
      // rival shopper
      if (rv.state === 'idle') { rv.t -= dt; if (rv.t <= 0) { const cand = list.filter(l => l.p.stock > 0 && have(l) < l.qty); const l = cand.length ? pick(cand) : null; if (l) { rv.target = l; rv.state = 'go'; rv.tx = l.s.x + (Math.random() - .5); rv.tz = -5.6; l.s.ring.material.opacity = .7; say(`⚠ ${T_('Kak Kiah menuju')} ${T_(l.s.n)}!`, 'bad', 3); } else rv.t = 8; } }
      else if (rv.state === 'go') { const arrived = step(rival, rv.tx, rv.tz, 4.8, dt); if (arrived) { const l = rv.target; l.s.ring.material.opacity = 0; if (l.p.stock > 0 && Math.hypot(me.position.x - rv.tx, me.position.z - rv.tz) > 3.2) { l.p.stock = 0; refreshPile(l.s); say(`${T_('Kak Kiah ambil semua')} ${l.p.e}!`, 'bad', 3); sfx.hit(); if (sheet) sheet.paint(); } else if (l.p.stock > 0) say(`${T_('Kak Kiah mengalah, kamu dekat dahulu!')}`, 'good', 2); rv.state = 'leave'; rv.tx = -14; rv.tz = 4; } }
      else { if (step(rival, rv.tx, rv.tz, 4.8, dt)) { rv.state = 'idle'; rv.t = rnd(20, 30); } }
      // cat thief: shoo it in time or lose a fish item
      catT -= dt; if (catT <= 0 && !catAct && basket.some(b => ['ikan', 'udang', 'sotong', 'ketam'].includes(b.p.kind))) { catAct = { t: 3.2 }; catT = rnd(35, 60); cat.visible = true; cat.position.set(me.position.x + 4, 0, me.position.z + 1); $cat.classList.add('on'); say('Kucing nak curi ikan! Halau cepat!', 'bad', 2); sfx.hit(); }
      if (catAct) { catAct.t -= dt; cat.position.x = lerp(cat.position.x, me.position.x + .6, .06); cat.position.z = lerp(cat.position.z, me.position.z, .06); if (catAct.t <= 0) { const i = basket.findIndex(b => ['ikan', 'udang', 'sotong', 'ketam'].includes(b.p.kind)); if (i >= 0) { const b = basket.splice(i, 1)[0]; say(`${T_('Kucing curi')} ${b.p.e}!`, 'bad', 3); buzz([80, 40, 80]); } cat.visible = false; $cat.classList.remove('on'); catAct = null; paintTop(); } }
      stalls.forEach(s => { if (s.hagCool > 0) { s.hagCool -= dt; if (s.hagCool <= 0) s.pat = 2; } });
      paintTop();
    }
    $cat.onclick = () => { if (catAct) { cat.visible = false; $cat.classList.remove('on'); catAct = null; sfx.coin(); say('Kucing lari! Selamat.', 'good', 1.6); } };
    if (hg) { hg.t += dt * hg.sp; hg.x = (Math.sin(hg.t * Math.PI * 1.3) + 1) / 2; const em = hg.el.querySelector('em'); if (em) em.style.left = hg.x * 100 + '%'; }
    // ambience
    stalls.forEach((s, i) => { s.seller.position.y = Math.abs(Math.sin(t * 2 + s.seed)) * .04; s.seller.rotation.y = Math.PI + Math.sin(t * .8 + s.seed) * .3; if (i === nearStall) s.seller.rotation.y = Math.atan2(me.position.x - s.x, me.position.z + 8.5); s.piles.forEach(p => { if (p.userData.fly) { const f = p.userData.fly; f.position.set(Math.cos(t * 5) * .3, .5 + Math.sin(t * 7) * .1, Math.sin(t * 5) * .3); } }); if (s.ring.material.opacity > 0) s.ring.material.opacity = .45 + Math.sin(t * 8) * .3; });
    crowd.forEach(c => { if (step(c.g, c.tx, c.tz, c.sp, dt)) { c.tx = rnd(-12, 12); c.tz = rnd(-2, 8); } c.g.position.y = Math.abs(Math.sin(t * 6 + c.sp * 5)) * .05; if (hitSolid(c.g.position.x, c.g.position.z, .4)) { c.tx = rnd(-10, 10); c.tz = rnd(0, 8); } });
    rv.mark.position.y = 2.4 + Math.sin(t * 5) * .1;
    // camera follow (higher in portrait so stalls stay visible)
    const portrait = cam.aspect < .8; const tgt = new THREE.Vector3(me.position.x * .85, 0, me.position.z - 1.5); const cp = new THREE.Vector3(tgt.x, portrait ? 17 : 12, tgt.z + (portrait ? 10 : 9)); cam.position.lerp(cp, 1 - Math.exp(-4 * dt)); cam.lookAt(tgt.x, 1, tgt.z - 1);
    renderer.render(scene, cam);
  }
  // intro card
  const card = document.createElement('div'); card.className = 'ps-card'; card.innerHTML = `<div><h3>${T_('Pasar Siti Khadijah')}</h3><p>${T_('Mek Nab beri senarai dan duit yang tak cukup untuk harga biasa. Kamu mesti pandai berunding.')}</p><ul><li>${T_('Gunakan joystick untuk berjalan ke gerai')}</li><li>${T_('Periksa barang (👃 terhad). Yang murah selalunya lembik')}</li><li>${T_('Tawar harga. Setiap penjual ada perangai berbeza')}</li><li>${T_('Hati-hati Kak Kiah yang mengambil stok terakhir, dan kucing pencuri')}</li><li>${T_('Bayar di Kaunter sebelum masa tamat')}</li></ul><button class="ps-go">${T_('Mula')}</button></div>`;
  root.append(card); card.querySelector('button').onclick = () => { card.remove(); started = true; sfx.click(); say('Cari gerai pertama. Ketik Lihat gerai bila dekat.', '', 3); };
  paintTop();
  const api = { loop, stop() { dead = true; sfx.stopLoops(); ro.disconnect(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} root.remove(); } };
  if (import.meta.env.DEV) window.__pasar = { st: () => ({ cash, left, strikes, hidu, basket, list, stalls, me, rv, catAct }), me, stalls, list, openSheet, checkout, buy, tp: (x, z) => me.position.set(x, 0, z), setLeft: v => { left = v; } };
  return api;
}

// UMK registration run, in 3D. Aisyah runs through the Kampus Pengkalan Chepa road collecting the four documents she needs for registration while
// dodging bikes, cones, puddles and signboards, and reaches the registration counter before the clock runs out.
// Design reference: the three-lane endless runners (Subway Surfers, Temple Run): swipe to change lane, swipe up to jump, speed ramps up.
// Contract: start(ctx) -> { loop(dt), stop() }, ends through ctx.win(bonus, messageHtml) or ctx.lose(message).
import * as THREE from 'three';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';
import { clamp, rnd, pick, buzz, M, box, cyl, canvasTex, makeRenderer, person, swing, labelSprite } from './mg3dkit.js';

const LANES = [-2.5, 0, 2.5], D = 400, TIME = 62, SEG = 18, NSEG = 9;
const DOCS = [{ k: 'kp', n: 'Kad Pengenalan', s: 'KP', col: '#2F7DF6' }, { k: 'sr', n: 'Surat Tawaran', s: 'TAWARAN', col: '#E8782A' }, { k: 'rs', n: 'Resit Yuran', s: 'RESIT', col: '#2E9D5B' }, { k: 'gb', n: 'Gambar Pasport', s: 'FOTO', col: '#8E3FA8' }];
const CSS = `
.u3{position:absolute;inset:0;overflow:hidden;background:#9CD3F0;color:#FFF7E6;font-family:"Baloo 2",system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
.u3-top{position:absolute;left:54px;right:8px;top:max(10px,env(safe-area-inset-top));pointer-events:none;display:flex;flex-direction:column;gap:5px}
.u3-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.u3-pill{background:rgba(26,27,58,.86);border:2px solid #FFC93C;border-radius:12px;padding:1px 9px;font:800 15px "Baloo 2",sans-serif}.u3-pill.red{border-color:#E03E36}
.u3-doc{display:flex;align-items:center;gap:5px;background:rgba(26,27,58,.78);border:2px solid #4A4F80;border-radius:11px;padding:3px 5px;font-size:0;opacity:.7;transition:all .2s}.u3-doc i{width:18px;height:18px;border-radius:5px;display:inline-block}.u3-doc.got{opacity:1;border-color:#4ADE80;background:rgba(30,90,55,.92)}
.u3-bar{height:10px;border-radius:6px;background:rgba(26,27,58,.7);overflow:hidden;border:2px solid rgba(255,247,230,.5)}.u3-bar b{display:block;height:100%;background:linear-gradient(90deg,#4ADE80,#FFC93C);width:0}
.u3-msg{position:absolute;left:12px;right:12px;top:42%;text-align:center;font:800 28px "Baloo 2",sans-serif;text-shadow:0 3px 0 rgba(26,27,58,.8);pointer-events:none;opacity:0;transition:opacity .15s}
.u3-hint{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 22px);text-align:center;font:700 14px "Baloo 2",sans-serif;opacity:.9;pointer-events:none;text-shadow:0 2px 0 rgba(26,27,58,.8)}
`;

export function startUmk3D(ctx) {
  const { stage, win, lose } = ctx;
  if (!document.getElementById('u3Css')) { const s = document.createElement('style'); s.id = 'u3Css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = document.createElement('div'); root.className = 'u3'; stage.append(root);
  const R = makeRenderer(root), renderer = R.renderer;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#9CD3F0'); scene.fog = new THREE.Fog('#BFE3F5', 38, 112);
  const cam = new THREE.PerspectiveCamera(58, 1, .1, 160); R.onResize((w, h) => { cam.aspect = w / h; cam.fov = w / h < .8 ? 66 : 54; cam.updateProjectionMatrix(); });
  scene.add(new THREE.HemisphereLight('#FFF4DD', '#6E8A5A', 1.15)); const sun = new THREE.DirectionalLight('#FFF1CC', 1.9); sun.position.set(-8, 16, 6); scene.add(sun);

  // ---- road, grass, scrolling lane dashes ----
  const roadTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#4A4E57'; g.fillRect(0, 0, w, h); g.fillStyle = '#F4F0E4'; for (const x of [w / 3, w * 2 / 3]) g.fillRect(x - 2, 20, 4, 90), g.fillRect(x - 2, 148, 4, 90); g.fillStyle = '#E8B13A'; g.fillRect(2, 0, 4, h); g.fillRect(w - 6, 0, 4, h); });
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 14);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 224), new THREE.MeshStandardMaterial({ map: roadTex, roughness: .9 })); road.rotation.x = -Math.PI / 2; road.position.z = -90; scene.add(road);
  for (const sx of [-1, 1]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(40, 224), M('#6FAE57', { r: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(sx * 24.2, -.02, -90); scene.add(gr); const pv = new THREE.Mesh(new THREE.PlaneGeometry(3, 224), M('#CFC8B8', { r: .9 })); pv.rotation.x = -Math.PI / 2; pv.position.set(sx * 5.9, .01, -90); scene.add(pv); }

  // ---- side scenery: recycled segments (UMK-green buildings, trees, lamps) ----
  const segs = []; const BCOL = ['#E7E0CE', '#F1ECDF', '#DCD3BE', '#E9DCC6'];
  for (let i = 0; i < NSEG; i++) {
    const g = new THREE.Group(); scene.add(g);
    for (const sx of [-1, 1]) {
      const h = rnd(5, 10), w = rnd(7, 11), b = box(w, h, rnd(9, 13), M(pick(BCOL)), sx * (10.5 + w / 2), h / 2, 0, g); box(w + .6, .7, b.geometry.parameters.depth + .6, M('#1F6E5A'), sx * (10.5 + w / 2), h + .3, 0, g);
      for (let k = 0; k < 3; k++) box(.1, h * .22, 2, M('#BFE7EE', { r: .2, m: .2 }), sx * 10.45, h * .55, -3.2 + k * 3.2, g);
      const tx = sx * rnd(7.6, 9.2); cyl(.18, .24, 2.4, M('#7A5232'), tx, 1.2, rnd(-6, 6), g, 8); const cr = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), M(pick(['#3E9B4F', '#2F8A47', '#4CAD5A']))); cr.position.set(tx, 3.3, g.children[g.children.length - 1].position.z); cr.scale.y = .85; g.add(cr);
      cyl(.07, .09, 4.2, M('#8A8F99'), sx * 6.2, 2.1, rnd(-7, 7), g, 6);
    }
    g.userData.d = i * SEG; segs.push(g);
  }

  // ---- player: Aisyah with a backpack ----
  const me = person({ body: '#E8B13A', skin: '#C99A6E', tudung: '#1F6E5A', bag: '#2F7DF6', coat: '#F4F0E4' }); me.rotation.y = Math.PI; scene.add(me);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.55, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .03; scene.add(shadow);

  // ---- objects ----
  const objs = []; const docTex = {}; DOCS.forEach(d => { docTex[d.k] = canvasTex(160, 200, (g, w, h) => { g.fillStyle = '#FFF7E6'; g.fillRect(0, 0, w, h); g.fillStyle = d.col; g.fillRect(0, 0, w, 48); g.fillStyle = '#9A9AA8'; for (let i = 0; i < 4; i++) g.fillRect(16, 74 + i * 22, w - 32 - (i % 2) * 26, 8); g.fillStyle = '#fff'; g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.fillText(d.s, w / 2, 34); g.strokeStyle = d.col; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }); });
  const mkDoc = d => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, .08), [M('#fff'), M('#fff'), M('#fff'), M('#fff'), new THREE.MeshBasicMaterial({ map: docTex[d.k] }), new THREE.MeshBasicMaterial({ map: docTex[d.k] })]); g.add(c); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .06, 8, 28), new THREE.MeshBasicMaterial({ color: d.col })); g.add(ring); g.userData.ring = ring; return g; };
  const mkNote = () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.5, .62, .12), M('#FFC93C', { e: '#8A5A00', ei: .5 })); g.add(b); const p = new THREE.Mesh(new THREE.BoxGeometry(.4, .52, .02), M('#FFF7E6')); p.position.z = .07; g.add(p); return g; };
  const mkMoto = () => { const g = new THREE.Group(); const col = pick(['#E03E36', '#2F7DF6', '#2E9D5B', '#E8782A']); box(.62, .5, 1.7, M(col), 0, .65, 0, g); box(.5, .12, .9, M('#2A2A30'), 0, .98, -.1, g); cyl(.33, .33, .22, M('#1E1E22'), 0, .33, .62, g).rotation.z = Math.PI / 2; cyl(.33, .33, .22, M('#1E1E22'), 0, .33, -.62, g).rotation.z = Math.PI / 2; box(.9, .08, .08, M('#888'), 0, 1.15, .62, g); const rd = person({ body: pick(['#444', '#2F7DF6']), skin: '#C99A6E', scale: .62 }); rd.position.set(0, .45, -.1); rd.rotation.y = Math.PI; g.add(rd); return g; };
  const mkKon = () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(.42, 1.0, 14), M('#F0642A')); c.position.y = .6; g.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(.27, .33, .22, 14), M('#FFF7E6')); st.position.y = .55; g.add(st); box(1, .08, 1, M('#F0642A'), 0, .06, 0, g); return g; };
  const mkPuddle = () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), new THREE.MeshStandardMaterial({ color: '#4FA8C9', roughness: .1, metalness: .3, transparent: true, opacity: .85 })); m.rotation.x = -Math.PI / 2; m.position.y = .03; const g = new THREE.Group(); g.add(m); return g; };
  const mkSign = () => { const g = new THREE.Group(); box(.14, 2.6, .14, M('#555'), -1.0, 1.3, 0, g); box(.14, 2.6, .14, M('#555'), 1.0, 1.3, 0, g); const t = canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#E03E36'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 36, h); x.lineTo(i * 36 + 18, 0); x.lineTo(i * 36 + 36, 0); x.lineTo(i * 36 + 18, h); x.fill(); } x.fillStyle = '#1A1B3A'; x.fillRect(40, 22, w - 80, 52); x.fillStyle = '#FFC93C'; x.font = '800 30px sans-serif'; x.textAlign = 'center'; x.fillText('LALUAN TUTUP', w / 2, 58); }); const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, .9, .12), new THREE.MeshBasicMaterial({ map: t })); b.position.y = 1.9; g.add(b); return g; };
  const KINDS = { moto: { mk: mkMoto, jump: true, h: 1.1 }, kon: { mk: mkKon, jump: true, h: 1.0 }, sign: { mk: mkSign, jump: false, h: 3 }, puddle: { mk: mkPuddle, jump: true, h: .1, slow: true } };
  const add = (t, kind, d, lane, mesh, extra = {}) => { mesh.position.set(LANES[lane], t === 'doc' ? 1.5 : t === 'note' ? 1.1 : 0, 0); scene.add(mesh); objs.push({ t, kind, d, lane, mesh, hit: false, ...extra }); };

  // ---- state ----
  const got = new Set(); let dist = 0, left = TIME, lives = 3, speed = 0, lane = 1, px = 0, py = 0, vy = 0, inv = 0, slowT = 0, dead = false, started = false, countdown = 1.6, notes = 0, ended = false, phase = 0, docsOut = 0, nextRow = 34, rowI = 0, lean = 0;
  const DOCD = [70, 140, 215, 290];
  const spawnRow = d => {
    const p = d / D, due = docsOut < 4 && d >= DOCD[docsOut]; let free = (Math.random() * 3) | 0;
    const kinds = ['moto', 'kon', 'moto', 'sign', 'puddle', 'kon'];
    for (let l = 0; l < 3; l++) { if (l === free) continue; if (Math.random() < (rowI < 2 ? .5 : .85)) { const k = rowI < 2 ? pick(['kon', 'moto']) : pick(kinds); add('obs', k, d + rnd(-1, 1), l, KINDS[k].mk(), { kd: KINDS[k] }); } }
    if (Math.random() < .25 && !due) { const k = pick(['kon', 'puddle']); add('obs', k, d, free, KINDS[k].mk(), { kd: KINDS[k] }); free = (free + (Math.random() < .5 ? 1 : 2)) % 3; }
    if (due) { const dc = DOCS[docsOut++]; add('doc', dc.k, d, free, mkDoc(dc), { doc: dc }); } else for (let i = 1; i <= 3; i++) add('note', 'nota', d + i * 2.2 - 2.4, free, mkNote());
    rowI++; return 15 - p * 5 + rnd(0, 2);
  };

  // ---- HUD ----
  const top = document.createElement('div'); top.className = 'u3-top';
  top.innerHTML = `<div class="u3-row"><span class="u3-pill" data-t>${TIME}s</span><span class="u3-pill red" data-l>❤❤❤</span><span class="u3-pill" data-n>📒 0</span></div><div class="u3-row" data-d>${DOCS.map(d => `<span class="u3-doc" data-k="${d.k}"><i style="background:${d.col}"></i>${T_(d.n)}</span>`).join('')}</div><div class="u3-bar"><b data-p></b></div>`;
  root.append(top); const msg = document.createElement('div'); msg.className = 'u3-msg'; root.append(msg);
  const hint = document.createElement('div'); hint.className = 'u3-hint'; hint.textContent = T_('Seret ke kiri/kanan untuk tukar lorong, seret ke atas untuk lompat'); root.append(hint);
  const $ = s => top.querySelector(s); let msgT = 0; const say = (t, col = '#FFF7E6', secs = 1.1) => { msg.textContent = t; msg.style.color = col; msg.style.opacity = 1; msgT = secs; };
  const paint = () => { $('[data-t]').textContent = Math.ceil(Math.max(0, left)) + 's'; $('[data-l]').textContent = '❤'.repeat(Math.max(0, lives)) + '♡'.repeat(3 - Math.max(0, lives)); $('[data-n]').textContent = '📒 ' + notes; $('[data-p]').style.width = Math.min(100, dist / D * 100) + '%'; DOCS.forEach(d => top.querySelector(`[data-k="${d.k}"]`).classList.toggle("got", got.has(d.k))); };

  // ---- input ----
  const go = dx => { if (!started || dead) return; const n = clamp(lane + dx, 0, 2); if (n !== lane) { lane = n; sfx.click && sfx.click(); } };
  const jump = () => { if (!started || dead || py > .05) return; vy = 11.5; sfx.whoosh && sfx.whoosh(); };
  let p0 = null;
  root.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY, t: performance.now(), done: false }; });
  root.addEventListener('pointermove', e => { if (!p0 || p0.done) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) { go(dx > 0 ? 1 : -1); p0.done = true; } else if (dy < -30) { jump(); p0.done = true; } });
  root.addEventListener('pointerup', e => { if (p0 && !p0.done && performance.now() - p0.t < 350) { const r = root.getBoundingClientRect(), u = (e.clientX - r.left) / r.width; if (u < .33) go(-1); else if (u > .67) go(1); else jump(); } p0 = null; });
  const kd = e => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') go(-1); else if (k === 'arrowright' || k === 'd') go(1); else if (k === 'arrowup' || k === 'w' || k === ' ') jump(); }; window.addEventListener('keydown', kd);

  // ---- finish gate ----
  const gate = new THREE.Group(); { const t = canvasTex(512, 96, (x, w, h) => { x.fillStyle = '#1F6E5A'; x.fillRect(0, 0, w, h); x.strokeStyle = '#FFC93C'; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#FFF7E6'; x.font = '800 44px sans-serif'; x.textAlign = 'center'; x.fillText('KAUNTER PENDAFTARAN UMK', w / 2, 62); }); box(.5, 6, .5, M('#F1ECDF'), -4.4, 3, 0, gate); box(.5, 6, .5, M('#F1ECDF'), 4.4, 3, 0, gate); const b = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.6, .5), new THREE.MeshBasicMaterial({ map: t })); b.position.y = 6.2; gate.add(b); box(7, 1.2, 1.4, M('#7A4E2C'), 0, .6, -1.2, gate); box(7.2, .12, 1.6, M('#C99A6E'), 0, 1.25, -1.2, gate); const cf = person({ body: '#1F6E5A', tudung: '#F4F0E4', skin: '#E8B48A' }); cf.position.set(0, 0, -2.6); gate.add(cf); scene.add(gate); }

  const finish = () => {
    if (ended) return; ended = true; dead = true; speed = 0;
    const missing = DOCS.filter(d => !got.has(d.k));
    if (missing.length) { buzz([60, 40, 60]); setTimeout(() => lose(`${T_('Pegawai kaunter: dokumen tak lengkap.')} ${T_('Tertinggal')}: ${missing.map(d => T_(d.n)).join(', ')}.`), 700); }
    else { sfx.ok && sfx.ok(); const bonus = lives >= 3 ? 40 : lives === 2 ? 20 : 0; setTimeout(() => win(bonus, `<h2>${T_('Daftar berjaya!')}</h2><p>${T_('Aisyah dah sah jadi pelajar UMK. Semua dokumen lengkap dan sempat sampai ke kaunter.')}</p>`), 700); }
  };

  const hit = o => { if (inv > 0) return; lives--; inv = 1.5; speed *= .55; buzz([70, 40, 90]); sfx.bad && sfx.bad(); say(T_('Aduh!'), '#FF7A6E'); if (lives <= 0) { dead = true; setTimeout(() => lose(T_('Aisyah tersadung berkali-kali dan lambat ke kaunter. Cuba lagi!')), 500); } };

  const loop = dt => {
    if (ended && dead && !started) { renderer.render(scene, cam); return; }
    if (!started) { countdown -= dt; if (countdown < 1.2) say(countdown > .5 ? '3 · 2 · 1' : T_('Lari!'), '#FFC93C', .4); if (countdown <= 0) { started = true; hint.style.opacity = 0; } }
    if (started && !dead) {
      left -= dt; const p = dist / D; const target = 13 + 9 * p; speed += (target - speed) * Math.min(1, dt * 1.6); if (slowT > 0) { slowT -= dt; }
      const v = speed * (slowT > 0 ? .6 : 1); dist += v * dt; phase += v * dt * 1.1;
      while (nextRow < dist + 90 && nextRow < D - 24) nextRow += spawnRow(nextRow);
      if (left <= 0) { dead = true; ended = true; setTimeout(() => lose(T_('Masa habis. Kaunter dah tutup!')), 300); }
      if (dist >= D - 3) finish();
    }
    // lane / jump / lean
    const tx = LANES[lane]; const prev = px; px += (tx - px) * Math.min(1, dt * 14); lean += (((px - prev) / Math.max(dt, .001)) * -.05 - lean) * Math.min(1, dt * 10);
    if (py > 0 || vy > 0) { vy -= 34 * dt; py = Math.max(0, py + vy * dt); if (py === 0) vy = 0; }
    inv = Math.max(0, inv - dt);
    me.position.set(px, py, 0); me.rotation.z = lean; me.visible = inv <= 0 || Math.floor(inv * 14) % 2 === 0; shadow.position.x = px; shadow.scale.setScalar(1 - py * .18);
    swing(me, phase, py > .05 ? .25 : 1);
    // objects
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i], dz = o.d - dist; o.mesh.position.z = -dz; if (o.t === 'doc') { o.mesh.rotation.y += dt * 2.4; o.mesh.position.y = 1.5 + Math.sin(performance.now() / 260) * .12; o.mesh.userData.ring.rotation.z += dt * 1.5; } else if (o.t === 'note') o.mesh.rotation.y += dt * 3;
      if (!o.hit && started && !dead && Math.abs(dz) < .85 && Math.abs(px - LANES[o.lane]) < 1.05) {
        if (o.t === 'doc') { o.hit = true; got.add(o.kind); scene.remove(o.mesh); sfx.coin && sfx.coin(); buzz(25); say(T_(o.doc.n) + ' ✔', '#4ADE80', 1); }
        else if (o.t === 'note') { o.hit = true; notes++; scene.remove(o.mesh); sfx.pop && sfx.pop(); }
        else if (!(o.kd.jump && py > o.kd.h - .1)) { o.hit = true; if (o.kd.slow) { slowT = .9; sfx.pop && sfx.pop(); } else hit(o); }
      }
      if (dz < -6) { scene.remove(o.mesh); objs.splice(i, 1); }
    }
    // scenery + road + gate
    segs.forEach(g => { let z = -(g.userData.d - dist); if (z > SEG * 2) { g.userData.d += SEG * NSEG; z = -(g.userData.d - dist); } g.position.z = z; });
    roadTex.offset.y = (dist / 16) % 1; gate.position.z = -(D - dist);
    // camera
    cam.position.set(px * .55, 4.3 + py * .3, 7.6); cam.lookAt(px * .35, 1.5, -9);
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) msg.style.opacity = 0; }
    paint(); renderer.render(scene, cam);
  };
  const api = { loop, stop() { dead = true; window.removeEventListener('keydown', kd); R.dispose(); root.remove(); } };
  if (import.meta.env.DEV) window.__umk = { get: () => ({ dist, left, lives, got: [...got], notes, lane, dead, started, speed }), objs, go, jump, setDist: v => { dist = v; }, setLane: l => { lane = l; px = LANES[l]; }, auto: on => { api.auto = on; } };
  // simple autopilot for tests: aim for the lane with a document, else any lane clear of a solid obstacle ahead, jump jumpables
  if (import.meta.env.DEV) { const base = api.loop; api.loop = dt => { if (api.auto && started && !dead) { const ahead = objs.filter(o => o.d - dist > -1 && o.d - dist < 16); const bad = l => ahead.some(o => o.t === 'obs' && o.lane === l && (!o.kd.jump || o.kd.slow === undefined && false) && o.d - dist < 10 && !o.kd.jump); const want = ahead.find(o => o.t === 'doc'); const lanes = [0, 1, 2].filter(l => !bad(l)); let t = want && lanes.includes(want.lane) ? want.lane : lanes.includes(lane) ? lane : lanes[0]; if (t > lane) go(1); else if (t < lane) go(-1); if (ahead.some(o => o.t === 'obs' && o.kd.jump && o.lane === lane && o.d - dist < 3.2 && o.d - dist > 0)) jump(); } base(dt); }; }
  return api;
}

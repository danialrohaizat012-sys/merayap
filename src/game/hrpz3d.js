// HRPZ emergency ward rush, in 3D. Patients walk in with a complaint; tap a patient, then tap the right room (Farmasi, X-Ray, Wad, Kecemasan).
// A room treats one person at a time, so the order matters. Patience runs out, wrong rooms cost patience, three angry walk-outs end the shift.
// Design references: Diner Dash (seat and serve against patience bars) and Two Point Hospital / Hospital Frenzy (route the right patient to the right clinic).
// Contract: start(ctx) -> { loop(dt), stop() }, ends through ctx.win(bonus, messageHtml) or ctx.lose(message).
import * as THREE from 'three';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';
import { clamp, rnd, pick, buzz, M, box, cyl, canvasTex, makeRenderer, person, swing, labelSprite } from './mg3dkit.js';

const GOAL = 14, TIME = 105, SLOTS = [-5, -2.5, 0, 2.5, 5].map(x => ({ x, z: 6, who: null })), AISLE = 0, EXIT_X = 7.4, ENTRY_Z = 14.5;
const ROOMS = [
  { k: 'farmasi', n: 'Farmasi', col: '#2E9D5B', x: -3.7, z: -12, t: 1.7 },
  { k: 'xray', n: 'X-Ray', col: '#2F7DF6', x: 3.7, z: -12, t: 3 },
  { k: 'wad', n: 'Wad', col: '#8E3FA8', x: -3.7, z: -5, t: 3.6 },
  { k: 'kecemasan', n: 'Kecemasan', col: '#E03E36', x: 3.7, z: -5, t: 4 },
];
const COMPLAINTS = [
  { s: 'Ambil ubat', r: 'farmasi', w: 3 }, { s: 'Tebus preskripsi', r: 'farmasi', w: 2 },
  { s: 'Tangan patah', r: 'xray', w: 2 }, { s: 'Kaki terseliuh', r: 'xray', w: 2 },
  { s: 'Demam denggi', r: 'wad', w: 2 }, { s: 'Muntah dan lemah', r: 'wad', w: 2 },
  { s: 'Kemalangan, berdarah!', r: 'kecemasan', w: 1.6, urgent: true }, { s: 'Sesak nafas teruk', r: 'kecemasan', w: 1.4, urgent: true },
];
const CSS = `
.h3{position:absolute;inset:0;overflow:hidden;background:#CFE8EE;color:#FFF7E6;font-family:"Baloo 2",system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
.h3-top{position:absolute;left:54px;right:8px;top:max(10px,env(safe-area-inset-top));pointer-events:none;display:flex;flex-direction:column;gap:5px}
.h3-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.h3-pill{background:rgba(26,27,58,.86);border:2px solid #FFC93C;border-radius:12px;padding:1px 9px;font:800 15px "Baloo 2",sans-serif}.h3-pill.red{border-color:#E03E36}
.h3-bar{height:10px;border-radius:6px;background:rgba(26,27,58,.7);overflow:hidden;border:2px solid rgba(255,247,230,.5)}.h3-bar b{display:block;height:100%;background:linear-gradient(90deg,#4ADE80,#FFC93C);width:0}
.h3-msg{position:absolute;left:12px;right:12px;bottom:22%;text-align:center;font:800 16px "Baloo 2",sans-serif;background:rgba(26,27,58,.9);border:2px solid #FFC93C;border-radius:14px;padding:6px 10px;opacity:0;transition:opacity .2s;pointer-events:none}
.h3-leg{position:absolute;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);display:flex;gap:5px;pointer-events:none}.h3-leg span{flex:1;text-align:center;font:800 11px "Baloo 2",sans-serif;border-radius:10px;padding:2px 2px;background:rgba(26,27,58,.86);border:2px solid var(--c)}
`;

export function startHrpz3D(ctx) {
  const { stage, win, lose } = ctx;
  if (!document.getElementById('h3Css')) { const s = document.createElement('style'); s.id = 'h3Css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = document.createElement('div'); root.className = 'h3'; stage.append(root);
  const R = makeRenderer(root, 1.1), renderer = R.renderer;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#CFE8EE');
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 90); R.onResize((w, h) => { cam.aspect = w / h; cam.fov = 50; const tv = Math.tan(25 * Math.PI / 180), d = Math.max(7.4 / (tv * cam.aspect), 15.5 / tv); cam.position.set(0, d * .84, .6 + d * .54); cam.lookAt(0, 0, .6); cam.updateProjectionMatrix(); });
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#9AB4BE', 1.35)); const sun = new THREE.DirectionalLight('#FFFFFF', 1.5); sun.position.set(-6, 16, 8); scene.add(sun);

  // ---- hospital floor, walls, entrance ----
  const ft = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#F2F6F7'; g.fillRect(0, 0, w, h); g.fillStyle = '#E1EAED'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 11);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(17, 31), new THREE.MeshStandardMaterial({ map: ft, roughness: .6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, .6); scene.add(floor);
  box(17, 3.2, .4, M('#F7FBFC'), 0, 1.6, -15, scene); box(.4, 3.2, 31, M('#F7FBFC'), -8.5, 1.6, .6, scene); box(.4, 3.2, 31, M('#F7FBFC'), 8.5, 1.6, .6, scene);
  { const door = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#E03E36'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 34px sans-serif'; g.textAlign = 'center'; g.fillText('PINTU MASUK', w / 2, 44); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: door })); m.rotation.x = -Math.PI / 2; m.position.set(0, .03, 13.4); scene.add(m); }
  { const gl = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#2F8FA8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 38px sans-serif'; g.textAlign = 'center'; g.fillText('HOSPITAL RAJA PEREMPUAN ZAINAB II', w / 2, 46); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75), new THREE.MeshBasicMaterial({ map: gl })); m.position.set(0, 2.3, -14.75); scene.add(m); }
  // benches (waiting slots)
  SLOTS.forEach(s => { box(2.1, .35, .8, M('#2F7DF6'), s.x, .35, s.z + .9, scene); box(2.1, .6, .15, M('#2F7DF6'), s.x, .75, s.z + 1.3, scene); });

  // ---- rooms (open front, prop inside, sign on top) ----
  ROOMS.forEach(r => {
    const g = new THREE.Group(); g.position.set(r.x, 0, r.z); scene.add(g); r.g = g; r.door = { x: r.x, z: r.z + 3.3 }; r.row1 = r.z < -8; r.busy = null; r.q = null; r.prog = 0;
    box(5.2, .12, 4.6, M(r.col, { r: .8 }), 0, .06, 0, g); box(5.2, 2.4, .3, M('#F7FBFC'), 0, 1.2, -2.2, g); box(.3, 1.6, 4.6, M('#F7FBFC'), -2.6, .8, 0, g); box(.3, 1.6, 4.6, M('#F7FBFC'), 2.6, .8, 0, g);
    const sg = canvasTex(256, 96, (x, w, h) => { x.fillStyle = r.col; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#fff'; x.font = '800 40px sans-serif'; x.textAlign = 'center'; x.fillText(T_(r.n).toUpperCase(), w / 2, 62); });
    const sm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, .12), new THREE.MeshBasicMaterial({ map: sg })); sm.position.set(0, 1.5, -2.0); g.add(sm); const mat = new THREE.Mesh(new THREE.PlaneGeometry(3, .9), new THREE.MeshBasicMaterial({ map: sg, transparent: true, opacity: .9 })); mat.rotation.x = -Math.PI / 2; mat.position.set(0, .14, 3.3); g.add(mat);
    if (r.k === 'farmasi') { box(4, 1.1, .8, M('#C99A6E'), 0, .6, -1.4, g); for (let i = 0; i < 6; i++) box(.5, .7, .4, M(pick(['#E8B13A', '#E03E36', '#2F7DF6', '#FFFFFF'])), -1.6 + i * .64, 1.8, -2.0, g); }
    else if (r.k === 'xray') { box(3.2, .5, 1.2, M('#E8EEF0'), 0, .45, .2, g); const ring = new THREE.Mesh(new THREE.TorusGeometry(.95, .22, 10, 24), M('#2F7DF6', { m: .3 })); ring.position.set(0, 1.1, -.9); g.add(ring); }
    else if (r.k === 'wad') { for (const x of [-1.2, 1.2]) { box(1.5, .4, 2.6, M('#EDEFF3'), x, .5, -.2, g); box(1.5, .12, .9, M('#8E3FA8'), x, .75, .7, g); } }
    else { box(2.2, .5, 2.6, M('#EDEFF3'), 0, .55, -.2, g); box(.5, 1.4, .5, M('#E03E36'), 1.8, .8, -1.5, g); const sir = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 10), M('#FF3B30', { e: '#FF3B30', ei: 1 })); sir.position.set(1.8, 1.7, -1.5); g.add(sir); r.siren = sir; }
    r.bar = labelSprite(256, 112, 2.9); r.bar.position.set(r.x, 3.4, r.z + 1.2); scene.add(r.bar); r.bar.visible = false;
    r.hit = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3, 7.6), new THREE.MeshBasicMaterial({ visible: false })); r.hit.position.set(r.x, 1.5, r.z + 1.5); r.hit.userData.room = r; scene.add(r.hit);
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1.05, 24), new THREE.MeshBasicMaterial({ color: '#FFC93C', side: THREE.DoubleSide, transparent: true, opacity: .95, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .06; ring.visible = false; ring.renderOrder = 10; scene.add(ring);

  // ---- state ----
  let cured = 0, angry = 0, left = TIME, spawnT = 1.2, sel = null, dead = false, ended = false, started = true, streak = 0, firstDone = false, nid = 0;
  const pts = []; // all patients
  const SHIRTS = ['#E03E36', '#2F7DF6', '#E8B13A', '#8A5A2B', '#2E9D5B', '#8E3FA8', '#E8782A'], SKINS = ['#E8B48A', '#C99A6E', '#7A4A2E'];
  const pickC = () => { const tot = COMPLAINTS.reduce((a, c) => a + c.w, 0); let r = Math.random() * tot; for (const c of COMPLAINTS) { r -= c.w; if (r <= 0) return c; } return COMPLAINTS[0]; };
  const spawn = () => {
    const slot = SLOTS.find(s => !s.who); if (!slot) return false; const c = !firstDone && !pts.length ? COMPLAINTS[0] : pickC();
    const female = Math.random() < .5; const g = person({ body: pick(SHIRTS), skin: pick(SKINS), tudung: female && Math.random() < .7 ? pick(['#7A1F3A', '#2E5E8A', '#5B2C83', '#F4F0E4']) : null, scale: .95 }); g.position.set(rnd(-1, 1), 0, ENTRY_Z); scene.add(g);
    const lab = labelSprite(300, 112, 3.1); scene.add(lab); const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.3; g.add(hit);
    const p = { id: nid++, g, lab, hit, c, st: 'in', slot, path: [[slot.x, slot.z]], cb: () => { p.st = 'wait'; }, pat: c.urgent ? 20 : 30, max: c.urgent ? 20 : 30, room: null, ph: Math.random() * 6 }; hit.userData.pt = p; slot.who = p; pts.push(p); return true;
  };
  const walk = (p, path, cb) => { p.path = path.map(a => a.slice()); p.cb = cb || null; };
  // routes: the corridor between the two room rows is reached through the centre aisle
  const toDoor = (room, from, queued) => { const fx = from.x, tz = room.door.z, qx = queued ? room.door.x + (room.x < 0 ? 1.8 : -1.8) : room.door.x; return room.row1 ? [[fx, .5], [AISLE, .5], [AISLE, tz], [qx, tz]] : [[fx, tz + 1.6], [qx, tz]]; };
  const fromDoor = (room, x, z) => room.row1 ? [[AISLE, z], [AISLE, .5]] : [[x, .5]];
  const free = p => { if (p.slot) { p.slot.who = null; p.slot = null; } };
    const toast = (t, secs = 1.6) => { msg.textContent = t; msg.style.opacity = 1; msgT = secs; };
  const select = p => { sel = p; ring.visible = !!p; sfx.click && sfx.click(); if (p) toast(T_('Ketik bilik yang sesuai') + ': ' + T_(p.c.s), 1.4); };
  const send = (p, room) => {
    if (room.busy && room.q && room.q !== p) { toast(T_('Bilik penuh. Tunggu atau pilih bilik lain.')); sfx.bad && sfx.bad(); return; }
    const from = { x: p.g.position.x, z: p.g.position.z }; free(p); p.room = room; sel = null; ring.visible = false; p.st = 'go'; walk(p, toDoor(room, from, !!room.busy), () => arrive(p)); if (room.busy) room.q = p;
  };
  const arrive = p => {
    const room = p.room;
    if (room.k !== p.c.r) { // wrong clinic: patience hit, back to a free seat
      streak = 0; buzz([60, 40, 60]); sfx.bad && sfx.bad(); p.pat = Math.max(2, p.pat - p.max * .3); toast(T_('Salah bilik!') + ' ' + T_(p.c.s) + ' → ' + T_(ROOMS.find(r => r.k === p.c.r).n), 2); if (room.q === p) room.q = null; const sl = SLOTS.find(s => !s.who); const bx = p.g.position.x, bz = p.g.position.z; p.room = null; p.st = 'in'; if (sl) { sl.who = p; p.slot = sl; walk(p, [...fromDoor(room, bx, bz), [sl.x, .5], [sl.x, sl.z]], () => { p.st = 'wait'; }); } else walk(p, [...fromDoor(room, bx, bz), [0, ENTRY_Z]], () => leaveGone(p)); return; }
    if (room.busy) { p.st = 'queue'; return; } startTreat(p, room);
  };
  const startTreat = (p, room) => { room.busy = p; if (room.q === p) room.q = null; p.st = 'treat'; room.prog = 0; walk(p, [[room.x, room.z + .4]], () => { p.g.rotation.y = Math.PI; }); room.bar.visible = true; sfx.pop && sfx.pop(); };
  const finishTreat = (p, room) => {
    room.busy = null; room.bar.visible = false; cured++; streak++; firstDone = true; buzz(25); sfx.coin && sfx.coin();
    p.lab.userData.set('✔ ' + (streak > 1 ? 'x' + streak : T_('Sembuh')), '#4ADE80'); p.happy = 1.4; p.st = 'out'; walk(p, [[room.x, room.door.z], ...fromDoor(room, room.x, room.door.z), [EXIT_X, .5], [EXIT_X, ENTRY_Z]], () => leaveGone(p)); const nx = pts.find(q => q.st === 'queue' && q.room === room); if (nx) startTreat(nx, room);
    if (cured >= GOAL) done(true);
  };
  const leaveAngry = p => { free(p); if (p.room && p.room.q === p) p.room.q = null; angry++; streak = 0; buzz([70, 40, 90]); sfx.bad && sfx.bad(); p.lab.userData.set('😠', '#F0504A'); p.happy = 1.2; p.st = 'out'; if (p.room) { const room = p.room; walk(p, [...fromDoor(room, p.g.position.x, p.g.position.z), [-EXIT_X, .5], [-EXIT_X, ENTRY_Z]], () => leaveGone(p)); } else walk(p, [[p.g.position.x, .5], [-EXIT_X, .5], [-EXIT_X, ENTRY_Z]], () => leaveGone(p)); if (sel === p) { sel = null; ring.visible = false; } if (angry >= 3) done(false); };
  const leaveGone = p => { const i = pts.indexOf(p); if (i >= 0) { scene.remove(p.g); scene.remove(p.lab); pts.splice(i, 1); } };
  const done = ok => { if (ended) return; ended = true; dead = true; if (ok) { sfx.ok && sfx.ok(); const bonus = angry === 0 ? 40 : angry === 1 ? 20 : 0; setTimeout(() => win(bonus, `<h2>${T_('Syif tamat, hebat!')}</h2><p>${T_('Kau rawat')} ${cured} ${T_('pesakit. Hospital kembali tenang.')}</p>`), 700); } else setTimeout(() => lose(T_('Terlalu ramai pesakit marah dan pergi. Cuba lagi!')), 600); };

  // ---- HUD + input ----
  const top = document.createElement('div'); top.className = 'h3-top';
  top.innerHTML = `<div class="h3-row"><span class="h3-pill" data-t></span><span class="h3-pill" data-c></span><span class="h3-pill red" data-a></span></div><div class="h3-bar"><b data-p></b></div>`; root.append(top);
  const msg = document.createElement('div'); msg.className = 'h3-msg'; root.append(msg); let msgT = 0;
  const leg = document.createElement('div'); leg.className = 'h3-leg'; leg.innerHTML = ROOMS.map(r => `<span style="--c:${r.col}">${T_(r.n)}</span>`).join(''); root.append(leg);
  const q = s => top.querySelector(s), paint = () => { q('[data-t]').textContent = Math.ceil(Math.max(0, left)) + 's'; q('[data-c]').textContent = '✔ ' + cured + '/' + GOAL; q('[data-a]').textContent = '😠 ' + angry + '/3'; q('[data-p]').style.width = Math.min(100, cured / GOAL * 100) + '%'; };
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  root.addEventListener('pointerdown', e => {
    if (dead) return; const r = root.getBoundingClientRect(); v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v2, cam);
    const ph = ray.intersectObjects(pts.filter(p => p.st === 'wait' || p.st === 'in').map(p => p.hit), false)[0];
    if (ph) { select(ph.object.userData.pt); return; }
    const rh = ray.intersectObjects(ROOMS.map(r => r.hit), false)[0];
    if (rh && sel) send(sel, rh.object.userData.room);
  });
  toast(T_('Ketik pesakit, kemudian ketik bilik yang betul'), 3.2);

  const loop = dt => {
    if (!dead) {
      left -= dt; spawnT -= dt; const p0 = 1 - left / TIME;
      if (spawnT <= 0) { if (spawn()) spawnT = clamp(5 - p0 * 2.6, 2.2, 5) + rnd(-.4, .8); else spawnT = .6; }
      if (left <= 0) done(false);
    }
    const t = performance.now() / 1000;
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i], g = p.g, tg = p.path && p.path[0];
      if (tg) { const dx = tg[0] - g.position.x, dz = tg[1] - g.position.z, dd = Math.hypot(dx, dz), sp = (p.st === 'go' ? 8 : p.st === 'out' ? 6 : 5) * dt; if (dd <= sp) { g.position.x = tg[0]; g.position.z = tg[1]; p.path.shift(); if (!p.path.length) { const cb = p.cb; p.cb = null; swing(g, 0, 0); g.position.y = 0; cb && cb(); if (!pts.includes(p)) continue; } } else { g.position.x += dx / dd * sp; g.position.z += dz / dd * sp; g.rotation.y = Math.atan2(dx, dz); swing(g, t * 10 + p.ph, .7); g.position.y = Math.abs(Math.sin(t * 10 + p.ph)) * .06; } }
      // patience (waiting in a seat or in a room queue)
      if (!dead && (p.st === 'wait' || p.st === 'in' || p.st === 'queue')) { p.pat -= dt * (p.st === 'queue' ? .6 : 1); if (p.pat <= 0) { leaveAngry(p); } }
      // label
      const lx = g.position.x, lz = g.position.z; p.lab.position.set(lx, 3.2, lz);
      if (p.st === 'out') { p.lab.visible = (p.happy -= dt) > 0 || p.lab.visible; if (p.happy <= 0) p.lab.visible = false; }
      else p.lab.userData.set(T_(p.c.s), p.c.urgent ? '#E03E36' : '#2F8FA8', clamp(p.pat / p.max, 0, 1));
    }
    ROOMS.forEach(r => { if (r.busy) { r.prog += dt / r.t; r.bar.userData.set(T_(r.n), r.col, clamp(1 - r.prog, 0, 1)); r.bar.userData.set(T_(r.n) + ' …', r.col, clamp(r.prog, 0, 1)); if (r.prog >= 1) finishTreat(r.busy, r); } if (r.siren) r.siren.scale.setScalar(r.busy ? 1 + Math.sin(t * 12) * .3 : 1); });
    if (sel && pts.includes(sel)) { ring.position.set(sel.g.position.x, .06, sel.g.position.z); ring.scale.setScalar(1 + Math.sin(t * 6) * .08); } else if (ring.visible) { ring.visible = false; sel = null; }
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) msg.style.opacity = 0; }
    paint(); renderer.render(scene, cam);
  };
  const api = { loop, stop() { dead = true; R.dispose(); root.remove(); } };
  if (import.meta.env.DEV) window.__hrpz = { st: () => ({ cured, angry, left, pts: pts.map(p => ({ id: p.id, st: p.st, r: p.c.r, pat: Math.round(p.pat), x: p.g.position.x })), sel: sel && sel.id }), select: id => select(pts.find(p => p.id === id)), send: (id, k) => send(pts.find(p => p.id === id), ROOMS.find(r => r.k === k)), ROOMS, setLeft: v => { left = v; } };
  return api;
}

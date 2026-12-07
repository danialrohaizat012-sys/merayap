// Mos Kart racing minigame. It races on the circuit that already sits in the city scene (same centreline as the visible track).
// A procedural go-kart is built here (no external model needed); the driver is the player's own chibi look.
// Steering: tilt the phone like a wheel (the angle of gravity inside the screen plane, calibrated when the race starts);
// fallbacks are holding the left/right side of the screen, or A/D and arrow keys. Throttle is automatic; there is a brake button.
// Power-ups (Mario-Kart style, Kelantan themed): Sambal Pedas (boost), Kulit Pisang (banana), Wau Pemburu (homing kite).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { sfx } from './sfx.js';

const LAPS = 3, VMAX = 20, ITEMS = { boost: ['Sambal Pedas', '#E03E36', 'Pecut!'], banana: ['Kulit Pisang', '#FFC93C', 'Letak di belakang'], wau: ['Wau Pemburu', '#8E5BD6', 'Hentam kart depan'] };
function formatTime(seconds) {
  const tenths = Math.round(seconds * 10);
  return Math.floor(tenths / 600) + ':' + ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
}
const BOTS = [{ n: 'Awang', c: '#1FA5A0', skill: .97 }, { n: 'Mek Yah', c: '#8E5BD6', skill: .93 }, { n: 'Pak Din', c: '#FFC93C', skill: .89 }];
const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .6, metalness: .1, flatShading: true }, o));

const smooth = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .45, metalness: .15 }, o));
const TRACK_Y = .31; // the asphalt ribbon in the city scene sits at y = .3, so karts ride on that, not on y = 0
// tyre: rounded rubber profile (lathe around Y, then laid on its side by the caller)
const tyreGeo = (r, w) => { const hw = w / 2, rr = Math.min(.09, w * .36), pts = [new THREE.Vector2(r * .52, -hw), new THREE.Vector2(r - rr, -hw)]; for (let i = 0; i <= 5; i++) { const t = -Math.PI / 2 + i * Math.PI / 10; pts.push(new THREE.Vector2(r - rr + Math.cos(t) * rr, -hw + rr + Math.sin(t) * rr)); } for (let i = 0; i <= 5; i++) { const t = i * Math.PI / 10; pts.push(new THREE.Vector2(r - rr + Math.cos(t) * rr, hw - rr + Math.sin(t) * rr)); } pts.push(new THREE.Vector2(r - rr, hw), new THREE.Vector2(r * .52, hw)); return new THREE.LatheGeometry(pts, 22); };

export function buildKart(color, number = 7) { // faces +X, about 2.6 long; wheels sit on y = 0 (the caller lifts the group onto the track)
  const g = new THREE.Group(), add = (geo, m, x, y, z, rot) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rot) o.rotation.set(...rot); o.castShadow = true; g.add(o); return o; };
  const rb = (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, 3, r);
  const dark = smooth('#2A2B33', { roughness: .7 }), body = smooth(color, { roughness: .32, metalness: .25 }), steel = smooth('#C9C2B6', { metalness: .85, roughness: .28 }), black = smooth('#15151B', { roughness: .85, metalness: 0 }), white = smooth('#F4F1E8', { roughness: .4 }), seatM = smooth('#1D1E26', { roughness: .8 });
  // chassis: floor pan, rails, bumpers
  add(rb(2.3, .08, 1.25, .03), dark, 0, .27, 0);
  [-.6, .6].forEach(z => add(new THREE.CylinderGeometry(.05, .05, 2.2, 8), steel, 0, .34, z, [0, 0, Math.PI / 2]));
  add(new THREE.CylinderGeometry(.045, .045, 1.55, 8), steel, 1.35, .3, 0, [Math.PI / 2, 0, 0]);       // front bumper tube
  add(new THREE.CylinderGeometry(.06, .06, 1.8, 8), steel, -1.28, .36, 0, [Math.PI / 2, 0, 0]);        // rear bumper tube
  // bodywork: nose cone with number panel, front spoiler, side pods with intake, rear bumper cover
  const nose = add(rb(1.0, .3, .95, .14), body, 1.0, .5, 0); nose.rotation.z = -.14;
  add(rb(.55, .06, 1.7, .03), body, 1.38, .27, 0);                                                      // front spoiler
  add(rb(.2, .2, .5, .05), white, 1.12, .66, 0).rotation.z = -.14;                                      // nose stripe
  [-1, 1].forEach(sd => {
    add(rb(1.15, .3, .34, .12), body, .05, .46, sd * .74);                                              // side pod
    add(rb(.34, .2, .2, .06), dark, .62, .46, sd * .74);                                                // intake
    add(rb(.9, .05, .3, .02), white, .05, .63, sd * .74);                                               // pod stripe
  });
  add(rb(.2, .28, 1.6, .06), body, -1.4, .45, 0);                                                      // rear bumper cover
  // seat + driver position
  add(rb(.75, .1, .86, .05), seatM, -.1, .42, 0);
  const back = add(rb(.16, .8, .95, .07), seatM, -.48, .82, 0); back.rotation.z = .2;
  add(rb(.12, .16, .98, .05), body, -.53, 1.24, 0);
  // engine, chain guard, exhaust
  add(rb(.5, .42, .5, .06), steel, -.95, .58, .24);
  add(new THREE.CylinderGeometry(.2, .2, .22, 14), dark, -.95, .58, .52, [Math.PI / 2, 0, 0]);
  add(new THREE.CylinderGeometry(.055, .045, .9, 8), steel, -1.2, .64, .24, [0, 0, Math.PI / 2]);
  // steering column + wheel (spins in the loop)
  add(new THREE.CylinderGeometry(.035, .035, .8, 8), steel, .45, .7, 0, [0, 0, .5]);
  const wheel = add(new THREE.TorusGeometry(.25, .04, 8, 20), black, .26, 1.08, 0, [0, Math.PI / 2 - .3, 0]); wheel.name = 'wheel';
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#FFF7E6'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#1A1B3A'; x.font = '800 38px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(number), 32, 35); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const plate = add(new THREE.CircleGeometry(.3, 20), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }), 1.43, .86, 0, [0, Math.PI / 2, 0]); plate.rotation.set(-.2, Math.PI / 2, 0);
  const wheels = [], rim = smooth('#B9BCC4', { metalness: .9, roughness: .25 });
  [[.98, .28, .9, .28, .26], [.98, .28, -.9, .28, .26], [-.88, .33, .94, .33, .38], [-.88, .33, -.94, .33, .38]].forEach(([x, y, z, r, w], i) => {
    const grp = new THREE.Group(); grp.position.set(x, y, z);
    const tire = new THREE.Mesh(tyreGeo(r, w), black); tire.rotation.x = Math.PI / 2; tire.castShadow = true; grp.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * .56, r * .56, w + .015, 8), rim); hub.rotation.x = Math.PI / 2; grp.add(hub);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .16, r * .16, w + .05, 6), dark); cap.rotation.x = Math.PI / 2; hub.add(cap); cap.rotation.set(0, 0, 0);
    g.add(grp); wheels.push({ grp, tire, hub, front: i < 2, r });
  });
  g.userData.wheels = wheels; g.userData.wheel = wheel; return g;
}
function bananaMesh() { const g = new THREE.Group(); const m = mat('#FFD93C'); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.9, .22, .3), m); s.position.set(Math.cos(i - 1) * .2, .2 + i * .02, (i - 1) * .35); s.rotation.y = (i - 1) * .5; g.add(s); } const tip = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), mat('#6B4A2E')); tip.position.set(-.4, .3, 0); g.add(tip); return g; }
function wauMesh() { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.OctahedronGeometry(.8, 0), mat('#E03E36', { emissive: '#E03E36', emissiveIntensity: .35 })); k.scale.set(1, 1.5, .25); k.position.y = 1.4; g.add(k); const k2 = new THREE.Mesh(new THREE.OctahedronGeometry(.45, 0), mat('#FFC93C')); k2.scale.set(1, 1.4, .3); k2.position.y = 1.4; g.add(k2); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.5, .08, .2), mat(i % 2 ? '#7AE2FF' : '#FF7AD9')); t.position.set(-.8 - i * .5, 1.1 - i * .08, 0); g.add(t); } return g; }
function boxMesh() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#7AE2FF'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#FFF7E6'; x.lineWidth = 8; x.strokeRect(4, 4, 120, 120); x.fillStyle = '#1A1B3A'; x.font = '800 96px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .92 })); }

// Open Race: the player's own car or scooter replaces the kart; scaled to the circuit, no spinning wheels (empty list keeps the frame loop happy)
function vehicleRacer(v) { const g = new THREE.Group(), m = v.make(); m.scale.setScalar(v.scale || .8); g.add(m); const rd = m.children[0] && m.children[0].userData.rider; if (rd) rd.visible = true; g.userData.wheels = []; return g; }
/** env: { scene, path:{pts,tan,N,ds,W2}, look, buildDriver(look, isPlayer)->Promise<{root,rig}|null>, botLooks[], onFrame(pos), onExit(result) } */
export function startRace(env) {
  const { scene, path } = env, N = path.N, pts = path.pts, tan = path.tan, W2 = path.W2;
  const cam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, .5, 600), group = new THREE.Group(); scene.add(group);
  const ang = i => Math.atan2(tan[((i % N) + N) % N].z, tan[((i % N) + N) % N].x);
  const curv = pts.map((_, i) => { let d = ang(i + 4) - ang(i); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) / (4 * path.ds); });
  const at = (idx, lat = 0) => { const i = ((Math.floor(idx) % N) + N) % N, j = (i + 1) % N, f = idx - Math.floor(idx), p = pts[i], q = pts[j], t = tan[i]; return { x: p.x + (q.x - p.x) * f - t.z * lat, z: p.z + (q.z - p.z) * f + t.x * lat, h: ang(i) }; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---- racers: index 0 is the player
  const lapMarks = [], lapsMs = []; let lapSeen = -1; let countdown = -1, raceT = 0, shake = 0, fovT = 60, done = false, wrongT = 0; const finishOrder = [];
  const net = env.net || null, myId = net ? net.id : 'me', racers = []; let me = null;
  const mk = (spec, gridIdx, gridLat) => {
    const k = spec.isPlayer && env.vehicle ? vehicleRacer(env.vehicle) : buildKart(spec.color, spec.num || 7), a = at(gridIdx, gridLat); k.position.set(a.x, TRACK_Y, a.z); group.add(k);
    const r = { id: spec.id, name: spec.name, k, isPlayer: !!spec.isPlayer, remote: !!spec.remote, skill: spec.skill || .9, x: a.x, z: a.z, h: a.h, v: 0, idx: gridIdx, lat: gridLat, prog: gridIdx - N, lap: -1, last: gridIdx, spin: 0, boost: 0, item: null, itemT: 5 + Math.random() * 8, lapT: [], finished: false, finT: 0, rig: null, rival: !!spec.rival, wrong: 0, lt: gridLat, tx: a.x, tz: a.z, th: a.h, tv: 0, tprog: gridIdx - N, look: spec.look };
    racers.push(r); return r;
  };
  const gridStart = N - 7, slots = [[gridStart, -1.8], [gridStart + 5, 1.8], [gridStart - 5, -1.8], [gridStart, 1.8]];
  if (net) net.players.forEach((pl, i) => { const mine = pl.id === net.id, r = mk({ id: pl.id, name: mine ? 'Kau' : pl.nick, color: pl.color, num: 7 + i * 4, isPlayer: mine, remote: !mine && (!pl.bot || !net.isHost), skill: BOTS[i % 3].skill, look: pl.look }, slots[i][0], slots[i][1]); if (mine) me = r; });
  else { me = mk({ id: 'me', name: 'Kau', color: env.kartColor || '#E03E36', num: env.kartNum || 7, isPlayer: true, look: env.look }, slots[0][0], slots[0][1]); (env.timeAttack ? [] : BOTS).forEach((b0, i) => { const b = i === 0 && env.rival ? env.rival : b0; mk({ id: 'bot' + (i + 1), name: b.n, color: b.c, num: i === 0 && env.rival ? 1 : 11 + i * 4, skill: b.skill, rival: i === 0 && !!env.rival, look: env.botLooks[i % env.botLooks.length] }, slots[i + 1][0], slots[i + 1][1]); }); }
  Promise.all(racers.map((r, i) => r.isPlayer && env.vehicle ? Promise.resolve() : env.buildDriver(r.look || env.botLooks[i % env.botLooks.length], r.isPlayer, r.rival).then(d => { if (!d) return; d.root.position.set(-.3, -.1, 0); d.root.rotation.y = Math.PI / 2; d.root.scale.multiplyScalar(1.1); r.k.add(d.root); r.rig = d.rig; }).catch(() => {})));

  // ---- item boxes, hazards, missiles
  const boxes = []; (env.timeAttack ? [] : [N * .08, N * .3, N * .55, N * .8]).forEach(i0 => [-2.4, 0, 2.4].forEach(l => { const m = boxMesh(), a = at(i0, l); m.position.set(a.x, 1.2, a.z); group.add(m); boxes.push({ m, i: i0, lat: l, t: 0 }); }));
  const hazards = [], missiles = [];

  // ---- network (optional): everyone simulates their own kart and shares its state about eight times a second; the host also drives the robots
  let sendT = 0, goAt = null; const hzId = () => Math.random().toString(36).slice(2, 8), byId = id => racers.find(r => r.id === id), local = r => !r.remote;
  const stateOf = r => ({ i: r.id, x: +r.x.toFixed(2), z: +r.z.toFixed(2), h: +r.h.toFixed(3), v: +r.v.toFixed(1), p: +r.prog.toFixed(2), a: +r.lat.toFixed(2), s: r.spin > 0 ? 1 : 0, b: r.boost > 0 ? 1 : 0, f: r.finished ? 1 : 0, t: r.finished ? r.finT : undefined });
  function recordRemoteFinish(r, time) {
    if (!r?.remote || !Number.isFinite(time) || time < 0) return;
    const changed = !r.finished || r.finT !== time;
    if (!r.finished) finishOrder.push(r);
    r.finished = true;
    r.finT = time;
    if (changed && !closed && !$('rRes').hidden) showResult();
  }
  if (net) {
    goAt = Number.isFinite(net.startAt) ? net.startAt : Date.now() + 12000;
    net.handlers.msg = (ev, pl) => {
      if (ev === 'st') (pl.s || []).forEach(q => { const r = byId(q.i); if (!r || !r.remote) return; r.tx = q.x; r.tz = q.z; r.th = q.h; r.tv = q.v; r.tprog = q.p; r.lat = q.a; r.tspin = q.s; r.boost = q.b ? 1 : 0; if (q.f) recordRemoteFinish(r, q.t); });
      else if (ev === 'banana') { const m = bananaMesh(); m.position.set(pl.x, .3, pl.z); group.add(m); hazards.push({ m, x: pl.x, z: pl.z, owner: null, life: 40, nid: pl.id }); }
      else if (ev === 'hz') { const i = hazards.findIndex(h => h.nid === pl.id); if (i >= 0) { group.remove(hazards[i].m); hazards.splice(i, 1); } }
      else if (ev === 'hit') { const r = byId(pl.to); if (r && local(r)) spinOut(r, 'Kena Wau Pemburu!'); }
      else if (ev === 'fin') recordRemoteFinish(byId(pl.id), pl.t);
    };
    net.handlers.left = id => { const r = byId(id); if (!r) return; group.remove(r.k); racers.splice(racers.indexOf(r), 1); say(r.name + ' keluar'); };
  }
  // ---- UI
  const ui = document.createElement('div'); ui.id = 'race';
  ui.innerHTML = `<div class="rtop"><div class="rpos" id="rPos">4/4</div><div class="rlap" id="rLap">Pusingan 1/${LAPS}</div><div class="rtime" id="rTime">0:00.0</div><button class="rx" id="rQuit" aria-label="Keluar">&times;</button></div>
    <div class="ritem" id="rItem"><b id="rItemN">Tiada item</b><small id="rItemH">Langgar kotak ?</small></div>
    <div class="rmsg" id="rMsg"></div><div class="rcount" id="rCount"></div><div class="rsp"><i id="rSp"></i></div>
    <div class="rbtns"><button id="rBrake">BREK</button><button id="rUse">GUNA</button></div>
    <div class="rstart" id="rStart"><div class="eyebrow">Mos Kart · ${LAPS} pusingan</div><div class="tag" style="font-size:34px">${env.timeAttack ? 'Time Attack: cari pusingan terpantas' : 'Lumba lawan 3 kart'}</div><div class="small" id="rWait"></div><div class="small" style="max-width:420px">Sentuh sisi kiri atau kanan skrin untuk pusing. Kart pecut sendiri; tekan BREK untuk perlahan. ${env.timeAttack ? 'Tiada kuasa tambahan di Time Attack. Hanya masa pusingan yang dikira.' : 'Langgar kotak ? untuk dapat kuasa, tekan GUNA untuk lepaskan.'}</div>
      <button class="btn" id="rTouch">Mula lumba</button></div>
    <div class="rres" id="rRes" hidden></div><div class="rside l" id="rL"></div><div class="rside r" id="rR"></div>`;
  document.body.appendChild(ui);
  const $ = id => ui.querySelector('#' + id);
  const say = (t, ms = 1400) => { $('rMsg').textContent = t; $('rMsg').style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => { $('rMsg').style.opacity = 0; }, ms); };
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  // ---- input
  let phiS = 0, steerIn = 0, useMotion = false, brake = false, touchL = false, touchR = false, phi0 = null, phi = 0, started = false, keys = {}, closed = false, lastRes = null;
  const onMotion = e => {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const mag = Math.hypot(a.x, a.y, a.z);
    const p = Math.atan2(-a.x, a.y); if (phi0 === null) phi0 = p; phi = wrap(p - phi0); // rotation of gravity inside the screen plane = how far the "wheel" is turned
    if (Math.abs(mag - 9.8) > 17 && started && performance.now() - (onMotion.last || 0) > 900) { onMotion.last = performance.now(); useItem(me); } // shake to use the item
  };
  const askMotion = async () => { try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') return false; } if (typeof DeviceMotionEvent === 'undefined') return false; window.addEventListener('devicemotion', onMotion); return true; } catch (e) { return false; } };
  const begin = async mot => { useMotion = mot ? await askMotion() : false; if (mot && !useMotion) say('Gerakan tak dibenarkan. Guna sentuhan.', 2500); $('rStart').hidden = true; phi0 = null; if (!net) countdown = 3.2; sfx.engineStart(); (env.onStart || (() => {}))(); if (!useMotion) { $('rL').style.display = 'block'; $('rR').style.display = 'block'; } };
  $('rTouch').onclick = () => begin(false);
  const hold = (el, f) => { el.addEventListener('pointerdown', e => { e.preventDefault(); f(true); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, () => f(false))); };
  hold($('rBrake'), v => brake = v); hold($('rL'), v => touchL = v); hold($('rR'), v => touchR = v); $('rUse').onclick = () => useItem(me);
  const onKey = (e, d) => { keys[e.key.toLowerCase()] = d; if (d && (e.key === ' ' || e.key === 'Enter')) useItem(me); };
  const kd = e => onKey(e, true), ku = e => onKey(e, false); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);

  // ---- items
  const rankOf = r => racers.slice().sort((a, b) => b.prog - a.prog).indexOf(r) + 1;
  function giveItem(r) {
    if (r.item) return; const rk = rankOf(r), roll = Math.random() * 100;
    r.item = rk >= 3 ? (roll < 45 ? 'wau' : roll < 80 ? 'boost' : 'banana') : rk === 2 ? (roll < 35 ? 'wau' : roll < 65 ? 'boost' : 'banana') : (roll < 50 ? 'banana' : roll < 80 ? 'boost' : 'wau');
    if (r.isPlayer) { sfx.coin(); buzz(30); refreshItem(); }
  }
  function refreshItem() { const it = me.item, el = $('rItem'); el.classList.toggle('has', !!it); $('rItemN').textContent = it ? ITEMS[it][0] : 'Tiada item'; $('rItemH').textContent = it ? ITEMS[it][2] : 'Langgar kotak ?'; el.style.borderColor = it ? ITEMS[it][1] : ''; }
  function spinOut(r, why) { if (r.spin > 0 || r.shield) return; r.spin = 1.1; r.v *= .25; if (r.isPlayer) { sfx.slip(); buzz([120, 50, 160]); say(why || 'Tergelincir!'); } }
  function useItem(r) {
    if (!r.item || !started) return; const it = r.item; r.item = null; if (r.isPlayer) refreshItem();
    if (it === 'boost') { r.boost = 1.8; if (r.isPlayer) { sfx.boost(); buzz(80); say('Pecut!'); } }
    else if (it === 'banana') { const o = at(r.idx - 3, 0), m = bananaMesh(); m.position.set(o.x, .3, o.z); group.add(m); const nid = hzId(); hazards.push({ m, x: o.x, z: o.z, owner: r, life: 40, nid }); if (net) net.send('banana', { id: nid, x: o.x, z: o.z }); }
    else if (it === 'wau') { const m = wauMesh(), o = at(r.idx + 2, r.lat); m.position.set(o.x, TRACK_Y, o.z); group.add(m); missiles.push({ m, p: r.prog + 3, owner: r, life: 4, lat: r.lat }); if (r.isPlayer) say('Wau Pemburu!'); sfx.cast(); }
  }

  // ---- loop
  
  const cpos = new THREE.Vector3(), clook = new THREE.Vector3(); let camH = me.h, camInit = false;
  function stepPlayer(r, dt) {
    let s = 0;
    if (useMotion) { phiS += (phi - phiS) * Math.min(1, dt * 12); const dz = .07, full = .42, x = Math.abs(phiS) < dz ? 0 : Math.min(1, (Math.abs(phiS) - dz) / (full - dz)); s = Math.sign(phiS) * Math.pow(x, 1.3); } // 4 to 24 degrees of tilt, eased, with a smoothed signal
    if (touchL || keys['a'] || keys['arrowleft']) s -= 1; if (touchR || keys['d'] || keys['arrowright']) s += 1; s = Math.max(-1, Math.min(1, s));
    steerIn += (s - steerIn) * Math.min(1, dt * 9);
    const onTrack = Math.abs(r.lat) < W2 + .75, pm = env.vehicle ? env.vehicle.mul : 1, vmax = (onTrack ? VMAX * pm : 8) + (r.boost > 0 ? 9 : 0);
    if (r.spin > 0) { r.spin -= dt; r.h += dt * 6; r.v *= 1 - dt * 1.4; }
    else {
      if (started) { if (brake) r.v -= 26 * dt; else r.v += (r.v < vmax ? (11 * (env.vehicle ? env.vehicle.acc : 1)) + (r.boost > 0 ? 16 : 0) : -9) * dt; }
      r.v = Math.max(0, r.v); if (!onTrack && r.v > vmax) r.v -= 14 * dt;
      { const ix = ((r.idx % N) + N) % N, kk = Math.max(curv[ix], curv[(ix + 8) % N], curv[(ix + 16) % N]), cap = (VMAX * pm + 1) / (1 + kk * 5.2); if (r.boost <= 0 && r.v > cap) r.v -= Math.min(r.v - cap, 12 * dt); } // gentle auto-brake before tight corners
      const turn = 3.1 * (env.vehicle ? env.vehicle.turn : 1) * steerIn * Math.min(1, r.v / 6) * Math.max(.45, 1.15 - r.v / 40); r.h += turn * dt; r.v -= Math.abs(steerIn) * r.v * .18 * dt;
    }
    r.x += Math.cos(r.h) * r.v * dt; r.z += Math.sin(r.h) * r.v * dt;
  }
  const stepRemoteVis = dt => r => { if (!r.remote) return; r.tx += Math.cos(r.th) * r.tv * dt; r.tz += Math.sin(r.th) * r.tv * dt; r.tprog += r.tv / path.ds * dt; const k = Math.min(1, dt * 9); r.x += (r.tx - r.x) * k; r.z += (r.tz - r.z) * k; r.h += wrap(r.th - r.h) * k + (r.tspin ? dt * 6 : 0); r.v = r.tv; r.prog += (r.tprog - r.prog) * k; r.lap = Math.floor(r.prog / N); r.spin = r.tspin ? .2 : 0; r.idx = ((Math.round(r.prog) % N) + N) % N; };
  function track(r) { // find the nearest centreline sample near the last one and unwrap the lap counter
    let best = 1e9, bi = r.last; for (let d = -25; d <= 60; d++) { const i = (((Math.round(r.last) + d) % N) + N) % N, p = pts[i], dd = (p.x - r.x) ** 2 + (p.z - r.z) ** 2; if (dd < best) { best = dd; bi = i; } }
    let di = bi - (((Math.round(r.last)) % N) + N) % N; if (di < -N / 2) di += N; else if (di > N / 2) di -= N; r.prog += di; r.last = bi; r.idx = bi;
    const p = pts[bi], t = tan[bi]; r.lat = (r.x - p.x) * -t.z + (r.z - p.z) * t.x; r.lap = Math.floor(r.prog / N);
  }
  let wallT = 0;
  function constrain(r, dt) { // soft walls just outside the kerbs, plus lane assist so small tilts don't drift the kart off the track
    const i = ((r.idx % N) + N) % N, t = tan[i], ta = Math.atan2(t.z, t.x), LIM = W2 + 1.15; wallT -= dt;
    if (Math.abs(r.lat) > LIM) { const ex = r.lat - Math.sign(r.lat) * LIM, nx = -t.z, nz = t.x; r.x -= nx * ex; r.z -= nz * ex; r.lat = Math.sign(r.lat) * LIM; const rel = Math.abs(wrap(ta - r.h)); if (rel > .12 && r.v > 3) { r.v *= Math.pow(.2, dt * 3); if (wallT <= 0) { wallT = .5; shake = .15; buzz(25); sfx.hit(); } } r.h += wrap(ta - r.h) * Math.min(1, dt * 5); }
    const dev = wrap(ta - r.h); if (started && r.spin <= 0 && r.v > 4 && Math.abs(dev) < 1.1) r.h += dev * Math.min(.5, dt * (Math.abs(steerIn) < .15 ? 1.4 : .3));
  }
  function stepBot(r, dt) {
    const i = Math.round(r.prog), k = Math.max(curv[((i % N) + N) % N], curv[(((i + 6) % N) + N) % N]);
    let vt = VMAX * r.skill / (1 + k * 7.5); const diff = r.prog - me.prog; vt *= r.rival ? (diff > N * .14 ? .96 : diff < -N * .03 ? 1.1 : 1) : diff > N * .06 ? .93 : diff < -N * .05 ? 1.07 : 1; if (r.boost > 0) vt += 8;
    if (r.spin > 0) { r.spin -= dt; r.v *= 1 - dt * 1.4; r.h += dt * 6; } else r.v += Math.max(-18 * dt, Math.min(10 * dt, vt - r.v));
    if (!started) r.v = 0; r.prog += r.v / path.ds * dt * (r.spin > 0 ? 0 : 1); r.lt += (Math.sin(raceT * .4 + r.skill * 9) * 2.4 - r.lt) * dt * .8; r.lat += (r.lt - r.lat) * Math.min(1, dt * 2);
    const a = at(r.prog, r.lat); r.x = a.x; r.z = a.z; if (r.spin <= 0) r.h = a.h; r.idx = ((Math.round(r.prog) % N) + N) % N; r.lap = Math.floor(r.prog / N);
    r.itemT -= dt; if (r.itemT <= 0) { r.itemT = 8 + Math.random() * 8; if (!r.item) giveItem(r); else { const it = r.item; if (it !== 'boost' || Math.random() < .8) useItem(r); } }
  }
  function finishCheck(r) { if (r.remote) return; if (!r.finished && r.lap >= LAPS) { r.finished = true; r.finT = raceT; finishOrder.push(r); if (net) net.send('fin', { id: r.id, t: raceT }); if (r.isPlayer) { sfx.fish(); say('Tamat!', 2500); } } }
  function update(dt) {
    if (closed) return; dt = Math.min(dt, .05);
    if (net && !started) { const left = (goAt - Date.now()) / 1000; if (!$('rStart').hidden) $('rWait').textContent = 'Lumba bermula dalam ' + Math.max(0, Math.ceil(left)) + ' saat. Pilih kawalan.'; if (left <= 3.2 && countdown < 0) { if (!$('rStart').hidden) { useMotion = false; $('rStart').hidden = true; $('rL').style.display = 'block'; $('rR').style.display = 'block'; sfx.engineStart(); } countdown = Math.max(.05, left); } }
    if (countdown > 0) { const prev = Math.ceil(countdown); countdown = net ? (goAt - Date.now()) / 1000 : countdown - dt; const cur = Math.ceil(Math.max(0, countdown)); const c = $('rCount'); if (cur !== prev || c.textContent === '') { if (cur > 0) { c.textContent = cur; sfx.beep(false); } } if (countdown <= 0) { started = true; c.textContent = 'GO!'; sfx.beep(true); setTimeout(() => { c.textContent = ''; }, 900); } }
    if (started) raceT = net ? Math.max(0, (Date.now() - goAt) / 1000) : raceT + dt;
    racers.forEach(r => { if (r.remote) return; if (r.boost > 0) r.boost -= dt; if (r.isPlayer) { stepPlayer(r, dt); track(r); constrain(r, dt); } else stepBot(r, dt); });
    // kart-to-kart bumping
    for (let a = 0; a < racers.length; a++) for (let b = a + 1; b < racers.length; b++) { const A = racers[a], B = racers[b], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d < 2.1 && d > .01) { const push = (2.1 - d) / 2; if (A.isPlayer || A.spin <= 0) { A.x -= dx / d * push; A.z -= dz / d * push; } if (B.isPlayer) { B.x += dx / d * push; B.z += dz / d * push; B.v *= .97; } if (A.isPlayer) A.v *= .97; if (A.isPlayer || B.isPlayer) { shake = .15; buzz(15); } } }
    // item boxes
    boxes.forEach(b => { b.m.rotation.y += dt * 2; b.m.position.y = 1.2 + Math.sin(raceT * 3 + b.i) * .15; if (b.t > 0) { b.t -= dt; b.m.visible = b.t <= 0; return; } const a = at(b.i, b.lat); for (const r of racers) if ((r.x - a.x) ** 2 + (r.z - a.z) ** 2 < 2.4) { b.t = 4; b.m.visible = false; giveItem(r); break; } });
    // hazards and missiles
    for (let i = hazards.length - 1; i >= 0; i--) { const h = hazards[i]; h.life -= dt; let hit = false; for (const r of racers) if (local(r) && !(r === h.owner && h.life > 38) && (r.x - h.x) ** 2 + (r.z - h.z) ** 2 < 1.6) { spinOut(r, 'Terpijak kulit pisang!'); hit = true; if (net && h.nid) net.send('hz', { id: h.nid }); break; } if (hit || h.life <= 0) { group.remove(h.m); hazards.splice(i, 1); } }
    for (let i = missiles.length - 1; i >= 0; i--) { const q = missiles[i]; q.life -= dt; q.p += 110 * dt; const tgt = racers.filter(r => r !== q.owner && r.prog + 0 > q.owner.prog - 4).sort((a, b) => a.prog - b.prog).find(r => r.prog > q.p - 20) || null; if (tgt) q.lat += (tgt.lat - q.lat) * Math.min(1, dt * 4); const a = at(q.p, q.lat); q.m.position.set(a.x, TRACK_Y, a.z); q.m.rotation.y = -a.h; q.m.children[0].rotation.z = Math.sin(raceT * 12) * .2;
      let hit = null; for (const r of racers) if (r !== q.owner && Math.abs(r.prog - q.p) < 3.2 && Math.abs(r.lat - q.lat) < 2.2) { hit = r; break; } if (hit) { if (hit.remote) net && net.send('hit', { to: hit.id }); else spinOut(hit, 'Kena Wau Pemburu!'); if (hit.isPlayer) { sfx.hit(); } else if (q.owner.isPlayer) { sfx.hit(); say('Kena!'); } }
      if (hit || q.life <= 0) { group.remove(q.m); missiles.splice(i, 1); } }
    racers.forEach(finishCheck);
    if (env.timeAttack && started && me.lap > lapSeen) { // time attack: lap times from the moments the start line is crossed
      for (let l = lapSeen + 1; l <= me.lap; l++) lapMarks[l] = raceT; lapSeen = me.lap;
      if (me.lap >= 1 && me.lap <= LAPS) { const ms = Math.round((lapMarks[me.lap] - lapMarks[me.lap - 1]) * 1000), prev = lapsMs.length ? Math.min(...lapsMs) : 1e9; lapsMs.push(ms); say(ms < prev ? 'Pusingan terpantas! ' + formatTime(ms / 1000) : 'Pusingan ' + me.lap + ': ' + formatTime(ms / 1000), 2400); if (ms < prev) sfx.fish(); }
    }
    if (net) { sendT -= dt; if (sendT <= 0) { sendT = .125; net.send('st', { s: racers.filter(r => local(r) && (r.isPlayer || net.isHost)).map(stateOf) }); } racers.forEach(stepRemoteVis(dt)); }
    // visuals
    racers.forEach(r => { const k = r.k; k.position.set(r.x, TRACK_Y, r.z); k.rotation.y = -r.h; const roll = r.isPlayer ? -steerIn * Math.min(1, r.v / 20) * .1 : 0; k.rotation.x = roll; k.userData.wheels.forEach(w => { w.tire.rotation.y += r.v * dt / w.r; w.hub.rotation.y = w.tire.rotation.y; if (w.front) w.grp.rotation.y = -(r.isPlayer ? steerIn : 0) * .45; }); if (k.userData.wheel) k.userData.wheel.rotation.z = (r.isPlayer ? steerIn : 0) * .9; if (r.spin > 0) k.rotation.y = -r.h; if (r.rig) r.rig.mixer.update(dt); });
    // camera
    const f = new THREE.Vector3(Math.cos(me.h), 0, Math.sin(me.h)); camH += wrap(me.h - camH) * Math.min(1, dt * 5); const cf = new THREE.Vector3(Math.cos(camH), 0, Math.sin(camH));
    const want = new THREE.Vector3(me.x - cf.x * 10.5, 5.2, me.z - cf.z * 10.5); if (!camInit) { cpos.copy(want); camInit = true; } cpos.lerp(want, Math.min(1, dt * 6)); cam.position.copy(cpos); if (shake > 0) { shake -= dt; cam.position.y += Math.sin(raceT * 90) * .12; }
    clook.set(me.x + cf.x * 6, 1.4, me.z + cf.z * 6); cam.lookAt(clook); fovT = me.boost > 0 ? 74 : 58 + me.v * .12; cam.fov += (fovT - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
    env.onFrame && env.onFrame(me);
    // hud
    const rk = rankOf(me); $('rPos').textContent = env.timeAttack ? 'TA' : rk + '/' + racers.length; $('rLap').textContent = 'Pusingan ' + Math.min(LAPS, Math.max(1, me.lap + 1)) + '/' + LAPS + (env.timeAttack && lapsMs.length ? ' · Terbaik ' + formatTime(Math.min(...lapsMs) / 1000) : ''); $('rTime').textContent = formatTime(me.finished ? me.finT : raceT); $('rSp').style.width = Math.min(100, me.v / (VMAX * (env.vehicle ? env.vehicle.mul : 1) + 9) * 100) + '%'; $('rSp').style.background = me.boost > 0 ? '#FF7AD9' : '#FFC93C';
    sfx.engineSet(me.v, me.boost > 0);
    // wrong way
    const tt = tan[me.idx || 0]; const dotp = Math.cos(me.h) * tt.x + Math.sin(me.h) * tt.z; if (started && dotp < -.3 && me.v > 4) { wrongT += dt; if (wrongT > 1.2) say('ARAH SALAH! Pusing balik', 600); if (wrongT > 1.8) { const ta = Math.atan2(tt.z, tt.x); me.h += wrap(ta - me.h) * Math.min(1, dt * 2.5); } } else wrongT = 0;
    if (me.finished && !done) { done = true; setTimeout(showResult, 1800); }
  }
  function showResult() {
    if (closed) return;
    if (env.timeAttack) { // solo time attack: laps and the best lap; the board submission happens in the caller
      const best = lapsMs.length ? Math.min(...lapsMs) : 0, res = { ta: true, bestMs: best, lapsMs: lapsMs.slice() }; lastRes = res; const el = $('rRes'); el.hidden = false; $('rL').style.display = 'none'; $('rR').style.display = 'none';
      el.innerHTML = `<div class="eyebrow">Time Attack</div><div class="tag" style="font-size:40px">Terpantas ${formatTime(best / 1000)}</div><ol class="rlist">${lapsMs.map((m, i) => `<li class="${m === best ? 'me' : ''}"><b>${i + 1}</b>Pusingan ${i + 1}<span>${formatTime(m / 1000)}</span></li>`).join('')}</ol><div class="small" id="rBoard">Menghantar masa ke papan skor…</div><div class="col"><button class="btn" id="rAgain">Cuba lagi</button><button class="btn line" id="rDone">Selesai</button></div>`;
      el.querySelector('#rDone').onclick = () => stop(res); el.querySelector('#rAgain').onclick = () => stop(Object.assign({ again: true }, res));
      if (env.onTaResult) env.onTaResult(res, msg => { const b = el.querySelector('#rBoard'); if (b) b.textContent = msg; });
      return;
    }
    const rest = racers.filter(r => !r.finished).sort((a, b) => b.prog - a.prog);
    const finishers = [...finishOrder].sort((a, b) => a.finT - b.finT || a.id.localeCompare(b.id));
    const order = finishers.concat(rest), place = order.indexOf(me) + 1, rv = order.find(r => r.rival), beat = rv ? order.indexOf(me) < order.indexOf(rv) : place === 1, reward = env.vehicle ? 0 : [0, 150, 100, 60, 30][place] || 30;
    lastRes = { place, reward, beat }; const el = $('rRes'); el.hidden = false; $('rL').style.display = 'none'; $('rR').style.display = 'none';
    el.innerHTML = `<div class="eyebrow">Keputusan</div><div class="tag" style="font-size:44px">${place === 1 ? 'Juara!' : place === 2 ? 'Tempat kedua' : place === 3 ? 'Tempat ketiga' : 'Tempat keempat'}</div><ol class="rlist">${order.map((r, i) => `<li class="${r === me ? 'me' : ''}"><b>${i + 1}</b>${r.name}<span>${r.finished ? formatTime(r.finT) : 'belum tamat'}</span></li>`).join('')}</ol><div class="pill" style="font-size:22px"><span class="coin">P</span>+${reward} pitis</div><div class="col">${net || env.noAgain ? '' : '<button class="btn" id="rAgain">Lumba lagi</button>'}<button class="btn ghost" id="rDone">Keluar</button></div>`;
    el.querySelector('#rDone').onclick = () => stop({ place, reward, beat }); const ag = el.querySelector('#rAgain'); if (ag) ag.onclick = () => stop({ place, reward, beat, again: true });
  }
  function stop(result) { if (closed) return; closed = true; if (net) { try { net.leave(); } catch (e) {} } sfx.engineStop(); window.removeEventListener('devicemotion', onMotion); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); scene.remove(group); ui.remove(); env.onExit && env.onExit(result || null); }
  $('rQuit').onclick = () => stop(lastRes);
  refreshItem(); if (env.timeAttack) $('rItem').style.display = 'none'; // no power-ups in time attack
  return { racers, camera: cam, update, stop, resize: (w, h) => { cam.aspect = w / h; cam.updateProjectionMatrix(); } };
}

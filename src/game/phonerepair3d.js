// "Repair Telefon" at Fix Mobile: a 3D phone-repair bench in the order a real technician works (see iFixit-style guides):
// power off -> warm the screen adhesive -> suction cup -> cut the seam with a pick (never on the hinge side) -> open like a book -> shield screws ->
// unplug the BATTERY first, then the display cables -> swap the screen (or the battery, pulling its stretch-release tabs slowly) ->
// plug back (display first, battery last) -> bracket + screws (right lengths) -> close and press the edges -> power on and touch-test.
// A generic phone: no brand marks. Light for cheap phones: a few Standard/Lambert materials, no shadow maps, one canvas for the screen.
import * as THREE from 'three';
import { sfx } from './sfx.js';
import { t as T_ } from '../lib/i18n';

const W = 7.2, L = 15.2, R = 1.15, RIM = .8; // phone: width (x), length (z, top is -z), corner radius, rim height
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };

const CSS = `
.pr-top{position:absolute;left:10px;right:10px;top:4px;z-index:5;pointer-events:none}
.pr-step{background:rgba(20,22,40,.9);color:#FFF7E6;border:2px solid #FFC93C;border-radius:14px;padding:7px 12px;font:800 15px/1.25 "Baloo 2",sans-serif;box-shadow:0 3px 0 rgba(0,0,0,.35)}
.pr-step small{display:block;font:700 12px/1.3 "Baloo 2",sans-serif;opacity:.8;margin-top:1px}
.pr-bar{height:6px;border-radius:4px;background:rgba(255,255,255,.18);margin-top:5px;overflow:hidden}.pr-bar i{display:block;height:100%;background:#4ADE80;width:0;transition:width .3s}
.pr-msg{position:absolute;left:14px;right:14px;top:92px;z-index:6;text-align:center;pointer-events:none;opacity:0;transition:opacity .2s;font:800 16px/1.3 "Baloo 2",sans-serif;color:#fff;background:#E03E36;border-radius:14px;padding:7px 10px}.pr-msg.on{opacity:1}.pr-msg.ok{background:#2E9D5B}
.pr-gauge{position:absolute;right:10px;top:150px;z-index:5;width:34px;pointer-events:none;display:none;text-align:center;color:#FFF7E6;font:800 12px "Baloo 2",sans-serif}.pr-gauge.on{display:block}
.pr-g{position:relative;width:20px;height:150px;margin:0 auto 3px;border-radius:10px;background:#10202E;border:2px solid #FFF7E6;overflow:hidden}.pr-g i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#FF6A2B,#FFC93C);height:0}.pr-g u{position:absolute;left:0;right:0;background:rgba(74,222,128,.45);border-top:2px solid #4ADE80;border-bottom:2px solid #4ADE80}
.pr-hold{position:absolute;left:50%;top:44%;width:74px;height:74px;margin:-37px 0 0 -37px;z-index:6;pointer-events:none;display:none;border-radius:50%;background:conic-gradient(#FFC93C var(--p,0%),rgba(255,255,255,.2) 0)}.pr-hold::after{content:"";position:absolute;inset:9px;border-radius:50%;background:rgba(20,22,40,.9)}.pr-hold.on{display:block}
.pr-tools{position:absolute;left:6px;right:6px;bottom:6px;z-index:6;display:flex;gap:4px;justify-content:center}
.pr-tools button{flex:1;min-width:0;height:54px;border-radius:12px;border:2px solid rgba(255,247,230,.55);background:rgba(20,22,40,.88);color:#FFF7E6;font:800 11px/1.1 "Baloo 2",sans-serif;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
.pr-tools button svg{width:26px;height:20px}.pr-tools button.on{background:#FFC93C;color:#1A1B3A;border-color:#fff}.pr-tools button.hint{animation:prHint 1s ease-in-out infinite}
@keyframes prHint{50%{box-shadow:0 0 0 4px rgba(255,201,60,.9)}}
.pr-card{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;background:rgba(10,12,24,.6);padding:18px}.pr-card>div{width:min(340px,100%);background:#FFF7E6;color:#1A1B3A;border-radius:18px;padding:16px;font:700 15px/1.4 "Baloo 2",sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.3)}
.pr-card h3{margin:0 0 4px;font:800 22px "Baloo 2",sans-serif}@media (orientation:landscape) and (max-height:520px){.pr-card{align-items:flex-start;overflow-y:auto;padding:8px 14px}.pr-card>div{margin:auto;padding:10px 14px;font-size:13px;line-height:1.3}.pr-card h3{font-size:18px}.pr-card p{margin:4px 0}}.pr-card .k{display:flex;justify-content:space-between;gap:8px;border-top:1px dashed rgba(26,27,58,.25);padding:5px 0}.pr-card .k b{color:#C2410C}
@media (orientation:landscape) and (max-height:520px){.pr-msg{top:70px}.pr-gauge{top:90px}.pr-g{height:90px}.pr-tools button{height:44px}.pr-tools button svg{display:none}}
`;

// -------- small helpers --------
function rrShape(w, l, r, hole) { // rounded rectangle in the XY plane (rotated flat later)
  const s = new THREE.Shape(), x = -w / 2, y = -l / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + l - r); s.quadraticCurveTo(x + w, y + l, x + w - r, y + l);
  s.lineTo(x + r, y + l); s.quadraticCurveTo(x, y + l, x, y + l - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function flatExtrude(shape, depth, bevel = 0) { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return g; }
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .55, metalness: o.m ?? .1, flatShading: !!o.f, transparent: !!o.t, opacity: o.o ?? 1 });
function box(parent, w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; }
function cyl(parent, rt, rb, h, mat, x, y, z, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); parent.add(m); return m; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g, t }; }

const JOBS = {
  skrin: { n: 'Ganti skrin', pay: 220, ask: 'Skrin retak dan sentuhan tak jalan. Boleh tukar skrin baharu?', diag: 'Skrin retak. Sentuhan tak jalan. Ganti skrin.' },
  bateri: { n: 'Ganti bateri', pay: 170, ask: 'Telefon cepat habis bateri dan belakangnya macam kembung. Boleh tukar bateri?', diag: 'Bateri cepat habis dan kembung. Ganti bateri.' },
};
const CUSTOMERS = ['Abang Ayie', 'Kak Mah', 'Pak Su Jusoh', 'Nur Aina', 'Wan Hafiz', 'Cik Yah', 'Fendi'];

export function startPhoneRepair3D(ctx) {
  const { stage, hud, win, lose } = ctx; const opts = ctx.opts || {};
  if (!document.getElementById('prCss')) { const s = document.createElement('style'); s.id = 'prCss'; s.textContent = CSS; document.head.appendChild(s); }
  const jobKey = opts.job || pick(['skrin', 'bateri']), JOB = JOBS[jobKey], who = pick(CUSTOMERS);
  const base = opts.pay ?? JOB.pay;

  // ---------------- renderer, camera, lights ----------------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setClearColor('#14161F');
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block'; stage.appendChild(cv);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 200);
  scene.add(new THREE.HemisphereLight('#EAF2FF', '#4A3E30', 1.15));
  const key = new THREE.DirectionalLight('#FFF1D6', 1.9); key.position.set(-8, 22, 10); scene.add(key);
  const lamp = new THREE.PointLight('#FFD9A0', 1.3, 40); lamp.position.set(6, 9, -4); scene.add(lamp);
  const fit = () => {
    const w = stage.clientWidth || 390, h = stage.clientHeight || 700, a = w / h; renderer.setSize(w, h, false); cam.aspect = a;
    const needH = 22.5, needW = 10.8, D = Math.max(needH, needW / a) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))), tilt = a > 1.1 ? 74 : 66, tr = THREE.MathUtils.degToRad(tilt);
    const cz = a > 1.1 ? 3.2 : 3.6; cam.position.set(0, Math.sin(tr) * D, cz + Math.cos(tr) * D); cam.lookAt(0, 0, cz); cam.updateProjectionMatrix();
  };
  // ---------------- bench: wooden desk, anti-static mat, parts tray ----------------
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M('#6B4A2B', { r: .8 })); desk.rotation.x = -Math.PI / 2; desk.position.y = -.05; scene.add(desk);
  { const mt = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#1E5B43'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '800 26px sans-serif'; g.fillText('ANTI-STATIK', 20, 500); });
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(19, 26), new THREE.MeshStandardMaterial({ map: mt.t, roughness: .9 })); mat.rotation.x = -Math.PI / 2; mat.position.set(0, -.02, 3.2); scene.add(mat); }
  { const sh = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(W + 4.5, L + 4.5), new THREE.MeshBasicMaterial({ map: sh.t, transparent: true, depthWrite: false })); sp.rotation.x = -Math.PI / 2; sp.position.y = .0; scene.add(sp); }

  // ---------------- the phone ----------------
  const phone = new THREE.Group(); scene.add(phone);
  const pick3 = []; // meshes the pointer can hit (each has userData.id)
  const hit = (parent, id, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(x, y, z); m.userData.id = id; parent.add(m); pick3.push(m); return m; };
  const chassis = new THREE.Mesh(flatExtrude(rrShape(W, L, R), .5, 0), M('#2C3340', { m: .7, r: .35 })); phone.add(chassis);
  { const rs = rrShape(W, L, R); const hs = rrShape(W - .5, L - .5, R - .2); rs.holes.push(new THREE.Path(hs.getPoints(10).reverse())); const rim = new THREE.Mesh(flatExtrude(rs, RIM - .5, 0), M('#566072', { m: .8, r: .3 })); rim.position.y = .5; phone.add(rim); }
  // components (y: board surface = .5)
  const comps = new THREE.Group(); phone.add(comps);
  const pcb = box(comps, 6.4, .08, 7.4, M('#1E7A4A', { r: .6 }), 0, .54, -3.35);
  for (const [x, z, w, d, c] of [[1.4, -5.6, 1.6, 1.6, '#222'], [-1.0, -4.0, 1.2, 1.0, '#2A2A2E'], [2.0, -2.6, 1.0, 1.0, '#B8B8B8'], [-2.2, -6.0, .9, .9, '#222']]) box(comps, w, .12, d, M(c, { m: .4 }), x, .62, z);
  for (const [x, z] of [[-2.0, -6.4], [-0.5, -6.4]]) { cyl(comps, .55, .6, .22, M('#15171B'), x, .66, z, 14); cyl(comps, .3, .3, .08, M('#2A4F7A', { m: .6, r: .2 }), x, .78, z, 14); }
  box(comps, 2.8, .06, .5, M('#D4B36A', { m: .7 }), 2.0, .59, -.3); // board edge contacts
  const batt = new THREE.Group(); batt.position.set(0, .5, 3.85); phone.add(batt); // 5.8 x 5.8 pouch cell
  box(batt, 5.8, .26, 5.8, M('#C9CED6', { m: .6, r: .35 }), 0, .13, 0); box(batt, 4.6, .02, 3.0, M('#F2F2F2'), 0, .27, .4);
  { const lb = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#F2F2F2'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = '800 15px sans-serif'; g.fillText('Li-Ion 3.85V', 8, 22); g.font = '700 11px sans-serif'; g.fillText('4200 mAh  16.2 Wh', 8, 40); g.fillText('JANGAN BUKA', 8, 56); });
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshBasicMaterial({ map: lb.t })); lm.rotation.x = -Math.PI / 2; lm.position.set(0, .285, .4); batt.add(lm); }
  const swell = new THREE.Mesh(new THREE.BoxGeometry(5.7, .16, 5.7), M('#B9BEC6', { m: .5 })); swell.position.set(0, .31, 0); swell.visible = false; batt.add(swell);
  hit(batt, 'battery', 5.8, .6, 5.8, 0, .2, 0);
  const tabs = []; for (const [i, x] of [[1, -1.5], [2, 1.5]]) { const g = new THREE.Group(); g.position.set(x, .08, 2.9); const m = box(g, .6, .05, 4.2, M('#E8872B', { r: .5 }), 0, 0, 2.1); batt.add(g); g.userData = { prog: 0, done: false, mesh: m }; g.visible = false; hit(g, 'tab' + i, 1.4, .5, 4.4, 0, 0, 2.2); tabs.push(g); } // stretch-release tabs (hidden unless the job is a battery swap)
  const mkConn = (id, x, z, col) => { const g = new THREE.Group(); g.position.set(x, .6, z); phone.add(g); const base = box(g, 1.0, .1, .55, M('#171A1F'), 0, 0, 0), pins = box(g, .86, .05, .3, M(col, { m: .8, r: .3 }), 0, .07, 0), latch = box(g, .94, .08, .2, M('#2A2D34'), 0, .1, -.22); g.userData = { up: 0, latch, pins }; hit(g, id, 1.7, .5, 1.5, 0, .1, 0); return g; };
  const cB = mkConn('bconn', 1.9, .62, '#D4B36A'), cD1 = mkConn('dconn1', -1.9, -.85, '#D4B36A'), cD2 = mkConn('dconn2', -.5, -.85, '#D4B36A');
  { const bf = box(phone, .5, .03, .6, M('#D98C2B'), 1.9, .56, .78); } // battery flex
  const bracket = new THREE.Group(); phone.add(bracket); box(bracket, 4.9, .07, 1.9, M('#A9B0BA', { m: .85, r: .3 }), -.1, .72, -.75); box(bracket, 4.7, .02, 1.7, M('#8F96A1', { m: .8 }), -.1, .76, -.75);
  const HOLES = [{ id: 'h1', x: -1.7, z: -1.3, size: 'pendek' }, { id: 'h2', x: 1.5, z: -1.3, size: 'pendek' }, { id: 'h3', x: -1.7, z: -.2, size: 'panjang' }, { id: 'h4', x: 1.5, z: -.2, size: 'panjang' }];
  const SC = { pendek: '#D9B050', panjang: '#C7CCD4' };
  const mkScrew = (size, scale = 1) => { const g = new THREE.Group(); const h = cyl(g, .24 * scale, .24 * scale, .09, M(SC[size], { m: .9, r: .25 }), 0, 0, 0, 12); box(g, .4 * scale, .1, .06, M('#222'), 0, .04, 0); box(g, .06, .1, .4 * scale, M('#222'), 0, .04, 0); if (size === 'panjang') cyl(g, .1, .1, .3, M(SC[size], { m: .9 }), 0, -.18, 0, 8); return g; };
  const screws = HOLES.map(h => { const g = mkScrew(h.size); g.position.set(h.x, .82, h.z); phone.add(g); g.userData = { hole: h, state: 'in', prog: 0 }; hit(g, 'scr' + h.id, .9, .5, .9, 0, 0, 0); return g; });
  const ghosts = HOLES.map(h => { const m = new THREE.Mesh(new THREE.RingGeometry(.26, .38, 20), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .0, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(h.x, .8, h.z); phone.add(m); m.userData.hole = h; return m; });
  const holeHit = HOLES.map(h => hit(phone, h.id, 1.1, .5, 1.1, h.x, .8, h.z)); holeHit.forEach(m => { m.visible = false; });
  const brHit = hit(phone, 'bracket', 5.0, .5, 2.0, -.1, .75, -.75); brHit.visible = false;
  // adhesive ring along the seam: small blocks that go from grey (uncut) to dark (cut)
  const SEG = []; { const a = W / 2 - .28, b = L / 2 - .28, r = R - .3, pts = [];
    const arc = (cx, cz, a0) => { for (let i = 0; i <= 4; i++) { const t = a0 + i * Math.PI / 8; pts.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } };
    for (let x = -a + r; x < a - r; x += .8) pts.push([x, b]); arc(a - r, b - r, 0); for (let z = b - r; z > -b + r; z -= .8) pts.push([a, z]); arc(a - r, -b + r, -Math.PI / 2 + 0 - 0); // right side, top-right corner (approx)
    for (let x = a - r; x > -a + r; x -= .8) pts.push([x, -b]); arc(-a + r, -b + r, Math.PI); for (let z = -b + r; z < b - r; z += .8) pts.push([-a, z]); arc(-a + r, b - r, Math.PI / 2 + Math.PI / 2);
    pts.forEach(([x, z], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.7, .06, .5), new THREE.MeshBasicMaterial({ color: '#E8E4D8' })); m.position.set(x, .83, z); m.userData = { x, z, dwell: 0, cut: false, hinge: x < -a + .9 }; phone.add(m); SEG.push(m); }); }
  const power = box(phone, .16, .5, 1.3, M('#7C8594', { m: .8 }), W / 2 + .06, .38, -2.2); hit(phone, 'power', .9, .9, 2.0, W / 2 + .1, .4, -2.2);

  // screen assembly: pivot on the left edge so it opens like a book
  const scr = new THREE.Group(); scr.position.set(-W / 2 + .05, RIM + .05, 0); phone.add(scr);
  const gl = new THREE.Group(); gl.position.set(W / 2 - .05, .1, 0); scr.add(gl);
  const tex = canvasTex(256, 540, () => {}); tex.t.anisotropy = 4;
  const glass = new THREE.Mesh(flatExtrude(rrShape(W - .1, L - .1, R - .05), .16, 0), M('#0D0F14', { m: .2, r: .12 })); gl.add(glass);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - .5, L - .6), new THREE.MeshBasicMaterial({ map: tex.t })); face.rotation.x = -Math.PI / 2; face.position.set(0, .175, 0); gl.add(face);
  const backMetal = box(gl, W - .5, .03, L - .6, M('#9CA3AE', { m: .9, r: .35 }), 0, -.02, 0);
  hit(gl, 'screen', W - .3, .4, L - .4, 0, .1, 0);
  const heat = new THREE.Mesh(new THREE.PlaneGeometry(W - .3, L - .3), new THREE.MeshBasicMaterial({ color: '#FF7A2B', transparent: true, opacity: 0, depthWrite: false })); heat.rotation.x = -Math.PI / 2; heat.position.set(0, .2, 0); gl.add(heat);
  const rib = []; for (const [c, az] of [[cD1, -.5], [cD2, -1.1]]) { const N = 10, geo = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 6), idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#D98C2B', side: THREE.DoubleSide })); mesh.frustumCulled = false; scene.add(mesh); rib.push({ mesh, N, conn: c, anchor: new THREE.Vector3(1.0, -.02, az) }); }
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), pc = new THREE.Vector3(), pt = new THREE.Vector3();
  const updRibbons = () => rib.forEach(r => { r.mesh.visible = scr.visible && (S.open > .02); if (!r.mesh.visible) return; scr.updateWorldMatrix(true, false); p0.copy(r.anchor); gl.localToWorld(p0); r.conn.getWorldPosition(p1); const plugged = S.plug[r.conn.userData.id] !== false;
    if (!plugged) { p1.lerp(p0, .5); p1.y += .5 + r.conn.userData.up * .4; } pc.copy(p0).lerp(p1, .5); pc.y += .9; const pos = r.mesh.geometry.attributes.position;
    for (let i = 0; i <= r.N; i++) { const t = i / r.N, u = 1 - t; pt.set(u * u * p0.x + 2 * u * t * pc.x + t * t * p1.x, u * u * p0.y + 2 * u * t * pc.y + t * t * p1.y + .02, u * u * p0.z + 2 * u * t * pc.z + t * t * p1.z); pos.setXYZ(i * 2, pt.x, pt.y, pt.z - .22); pos.setXYZ(i * 2 + 1, pt.x, pt.y, pt.z + .22); } pos.needsUpdate = true; });
  [cB, cD1, cD2].forEach((c, i) => { c.userData.id = ['bconn', 'dconn1', 'dconn2'][i]; });

  // ---------------- tray + spare parts ----------------
  const tray = new THREE.Group(); tray.position.set(-3.1, 0, 11.7); scene.add(tray); box(tray, 4.8, .25, 3.2, M('#3A404C', { m: .6 }), 0, .1, 0); box(tray, 4.4, .1, 2.8, M('#1A1E26'), 0, .22, 0);
  const slots = [[-1.7, -.8], [-.6, -.8], [.5, -.8], [1.6, -.8]].map(([x, z]) => ({ x, z: z + .1, used: null })); const slots2 = [[-1.7, .75], [-.6, .75], [.5, .75], [1.6, .75]].map(([x, z]) => ({ x, z, used: null })); const slotList = slots.concat(slots2);
  const spare = new THREE.Group(); spare.position.set(2.7, 0, 11.7); scene.add(spare);
  const newScr = new THREE.Group(); newScr.position.set(0, .15, 0); newScr.scale.set(.42, .42, .42); spare.add(newScr); box(newScr, W - .2, .25, L - .2, M('#0D0F14', { m: .3, r: .2 }), 0, .1, 0); { const ns = new THREE.Mesh(new THREE.PlaneGeometry(W - .6, L - .8), new THREE.MeshBasicMaterial({ color: '#10131A' })); ns.rotation.x = -Math.PI / 2; ns.position.y = .24; newScr.add(ns); } newScr.visible = false;
  const newBat = new THREE.Group(); newBat.position.set(0, .15, 0); newBat.scale.set(.55, .55, .55); spare.add(newBat); box(newBat, 5.8, .26, 5.8, M('#DADFE6', { m: .6, r: .3 }), 0, .13, 0); box(newBat, 4.6, .02, 3.0, M('#FFFFFF'), 0, .27, .4); newBat.visible = false;
  hit(newScr, 'newscreen', W, 1, L, 0, .3, 0); hit(newBat, 'newbat', 5.8, 1, 5.8, 0, .3, 0);
  const trayHits = []; // tray screws can be tapped to select

  // ---------------- tools (low poly) ----------------
  const tools = {}; const TOOLH = 2.2;
  const addTool = (id, build) => { const g = new THREE.Group(); build(g); g.visible = false; scene.add(g); tools[id] = g; };
  addTool('heat', g => { const b = cyl(g, .7, .8, 2.6, M('#2B2F38', { m: .5 }), 0, 0, 0); b.rotation.x = Math.PI / 2; const n = cyl(g, .5, .8, .9, M('#E8872B', { m: .6 }), 0, 0, -1.7); n.rotation.x = Math.PI / 2; const h = box(g, .6, 1.8, .7, M('#1F2229'), 0, -1.2, .6); h.rotation.x = .25; g.userData.glow = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.6, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#FF8A3B', transparent: true, opacity: .0, side: THREE.DoubleSide, depthWrite: false })); g.userData.glow.rotation.x = -Math.PI / 2; g.userData.glow.position.set(0, -1.3, -3.2); g.add(g.userData.glow); g.rotation.set(.55, 0, 0); });
  addTool('sedut', g => { const lp = new THREE.LatheGeometry([[0, 0], [1.3, 0], [1.2, .5], [.5, 1.0], [.12, 1.1], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x, y)), 18); const m = new THREE.Mesh(lp, M('#1E1E22', { r: .4 })); g.add(m); const h = new THREE.Mesh(new THREE.TorusGeometry(.45, .12, 8, 16), M('#1E1E22')); h.position.y = 1.5; g.add(h); g.userData.cup = m; });
  addTool('pick', g => { const s = new THREE.Shape(); s.moveTo(-.55, 0); s.lineTo(.55, 0); s.lineTo(.5, .9); s.quadraticCurveTo(0, 1.8, -.5, .9); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }), M('#E8E4D8', { r: .5 })); m.rotation.x = -Math.PI / 2; m.position.z = .9; g.add(m); g.userData.tip = m; g.rotation.set(0, 0, 0); });
  addTool('pengumpil', g => { const b = box(g, .45, .1, 3.2, M('#1B1B1F', { r: .5 }), 0, 0, .9); const t = box(g, .45, .12, .8, M('#2A2A30'), 0, 0, -.9); t.rotation.x = .0; const e = cyl(g, .22, .22, .12, M('#2A2A30'), 0, 0, 2.5, 10); e.rotation.x = Math.PI / 2; g.rotation.set(0, 0, 0); });
  addTool('skru', g => { const h = cyl(g, .38, .34, 1.6, M('#E8B13A', { r: .5 }), 0, 1.5, 0, 12); const sh = cyl(g, .09, .09, 1.7, M('#B8BDC4', { m: .9, r: .25 }), 0, -.1, 0, 8); g.userData.spin = h; g.userData.shaft = sh; });
  addTool('penyepit', g => { for (const s of [-1, 1]) { const b = box(g, .08, .12, 3.6, M('#B8BDC4', { m: .9, r: .25 }), s * .14, 0, .8); b.rotation.y = -s * .05; } box(g, .5, .2, .6, M('#B8BDC4', { m: .8 }), 0, 0, 2.7); });
  const ICON = {
    jari: '<svg viewBox="0 0 26 20"><path d="M9 18V8a2 2 0 014 0v4h1V7a2 2 0 014 0v5h1V9a2 2 0 014 0v6c0 3-2 5-5 5h-4c-3 0-5-2-5-5z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    heat: '<svg viewBox="0 0 26 20"><rect x="2" y="4" width="14" height="8" rx="3" fill="currentColor"/><path d="M16 6h7l-2 4h-5zM6 12l2 7h3l-1-7" fill="currentColor"/></svg>',
    sedut: '<svg viewBox="0 0 26 20"><path d="M4 16c0-6 4-9 9-9s9 3 9 9z" fill="currentColor"/><rect x="11" y="1" width="4" height="6" rx="2" fill="currentColor"/></svg>',
    pick: '<svg viewBox="0 0 26 20"><path d="M4 4h18c0 8-5 14-9 14S4 12 4 4z" fill="currentColor"/></svg>',
    pengumpil: '<svg viewBox="0 0 26 20"><path d="M2 14L20 3l3 3L8 18z" fill="currentColor"/></svg>',
    skru: '<svg viewBox="0 0 26 20"><rect x="2" y="7" width="10" height="6" rx="3" fill="currentColor"/><rect x="12" y="9" width="12" height="2" fill="currentColor"/></svg>',
    penyepit: '<svg viewBox="0 0 26 20"><path d="M3 2l9 8 9-8M12 10v8" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
  };
  const TOOL_NAMES = { jari: 'Jari', heat: 'Pemanas', sedut: 'Sedut', pick: 'Pick', pengumpil: 'Pengumpil', skru: 'Pemutar', penyepit: 'Penyepit' };

  // ---------------- UI ----------------
  const ui = document.createElement('div'); ui.style.cssText = 'position:absolute;inset:0;pointer-events:none'; stage.appendChild(ui);
  ui.innerHTML = `<div class="pr-top"><div class="pr-step"></div><div class="pr-bar"><i></i></div></div><div class="pr-msg"></div><div class="pr-gauge"><div class="pr-g"><i></i><u></u></div><b></b></div><div class="pr-hold"></div><div class="pr-tools" style="pointer-events:auto"></div>`;
  const $step = ui.querySelector('.pr-step'), $bar = ui.querySelector('.pr-bar i'), $msg = ui.querySelector('.pr-msg'), $gauge = ui.querySelector('.pr-gauge'), $hold = ui.querySelector('.pr-hold'), $tools = ui.querySelector('.pr-tools');
  $tools.innerHTML = Object.keys(TOOL_NAMES).map(k => `<button data-t="${k}">${ICON[k]}<span>${T_(TOOL_NAMES[k])}</span></button>`).join('');
  let msgT = 0; const say = (txt, ok, secs = 2.4) => { $msg.textContent = T_(txt); $msg.className = 'pr-msg on' + (ok ? ' ok' : ''); msgT = secs; };
  let tool = 'jari'; const setTool = k => { tool = k; $tools.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === k)); Object.entries(tools).forEach(([id, g]) => { g.visible = id === k && !!ptr.on; }); };
  $tools.onclick = e => { const b = e.target.closest('button'); if (!b) return; setTool(b.dataset.t); sfx.click(); };

  // ---------------- state ----------------
  const S = { open: 0, T: 24, dmg: 0, t: 0, heating: false, gap: 0, plug: { bconn: true, dconn1: true, dconn2: true }, screwSel: null, placed: 0, bracketOn: true, dead: false, started: false, steps: 0 };
  const anims = []; const anim = (dur, fn, cb) => anims.push({ t: 0, dur, fn, cb });
  const ease = u => u * u * (3 - 2 * u);
  const ptr = { on: false, x: 0, z: 0, sx: 0, sy: 0, vx: 0, vz: 0, speed: 0, id: null, over: null };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.4), tmp = new THREE.Vector3();
  const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const setNdc = e => { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); };
  const pickAt = e => { setNdc(e); const hs = ray.intersectObjects(pick3.filter(visible), false); return hs.length ? hs[0] : null; };
  const deskAt = (e, y = 0) => { setNdc(e); plane.constant = -y; return ray.ray.intersectPlane(plane, tmp) ? tmp.clone() : null; };
  const worldToPhone = v => phone.worldToLocal(v.clone());
  const flash = () => { cv.style.filter = 'brightness(1.6) saturate(1.4)'; setTimeout(() => { cv.style.filter = ''; }, 120); };
  const sparks = (pos) => { for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.07, 5, 4), new THREE.MeshBasicMaterial({ color: pick(['#FFE066', '#FF8A3B', '#FFFFFF']) })); m.position.copy(pos); scene.add(m); const v = new THREE.Vector3(rnd(-3, 3), rnd(2, 6), rnd(-3, 3)); anim(.6, u => { m.position.addScaledVector(v, .016); v.y -= .3; m.scale.setScalar(1 - u); }, () => { scene.remove(m); }); } };
  const damage = (why, pos) => { if (S.dead) return; S.dmg++; flash(); buzz([60, 40, 60]); try { sfx.hit(); } catch (e) {} say(why, false, 3); if (pos) sparks(pos); hud.textContent = '✖ ' + S.dmg + '/3'; if (S.dmg >= 3) { S.dead = true; setTimeout(() => lose(T_('Telefon pelanggan rosak teruk. Pelanggan marah! Cuba lagi.')), 900); } };
  const toast = (txt, secs) => say(txt, true, secs);

  // screen texture states
  const drawScreen = state => {
    const g = tex.g, w = 256, h = 540; g.clearRect(0, 0, w, h);
    if (state === 'off') { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#12141A'); gr.addColorStop(.5, '#1B1E27'); gr.addColorStop(1, '#0C0E12'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    else if (state === 'crack' || state === 'home' || state === 'low') {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1F6E8C'); gr.addColorStop(1, '#0E2C5A'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '800 46px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.fillText('9:41', 128, 92); g.font = '700 14px sans-serif'; g.fillText('Isnin, 8 Disember', 128, 116);
      const cols = ['#E8872B', '#2E9D5B', '#E03E36', '#5B8FE0', '#FFC93C', '#B85CE0', '#2FB3A8', '#F06292']; for (let i = 0; i < 8; i++) { g.fillStyle = cols[i]; g.beginPath(); g.roundRect ? g.roundRect(24 + (i % 4) * 54, 170 + ((i / 4) | 0) * 62, 42, 42, 10) : g.rect(24 + (i % 4) * 54, 170 + ((i / 4) | 0) * 62, 42, 42); g.fill(); }
      if (state === 'low') { g.fillStyle = '#E03E36'; g.fillRect(190, 14, 52, 22); g.fillStyle = '#fff'; g.font = '800 13px sans-serif'; g.fillText('2%', 216, 31); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(30, 300, 196, 70); g.fillStyle = '#FFC93C'; g.font = '800 20px "Baloo 2",sans-serif'; g.fillText(T_('Bateri lemah'), 128, 343); }
      if (state === 'crack') { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; const cx = 150, cy = 330; for (let i = 0; i < 14; i++) { let x = cx, y = cy, a = i / 14 * Math.PI * 2 + rnd(-.2, .2); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += rnd(-.35, .35); x += Math.cos(a) * rnd(18, 42); y += Math.sin(a) * rnd(18, 42); g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.4)'; for (let r = 24; r < 120; r += 28) { g.beginPath(); g.arc(cx, cy, r, 0, 6.3, false); g.stroke(); } g.fillStyle = 'rgba(255,60,60,.25)'; g.fillRect(0, 0, 40, h); }
    } else if (state === 'boot') { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(128, 250, 34, 0, 6.3); g.stroke(); }
    else if (state === 'test') { g.fillStyle = '#0E1A2B'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 20px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.fillText(T_('Ujian sentuh'), 128, 60); }
    tex.t.needsUpdate = true;
  };
  drawScreen('off');

  // ---------------- the steps ----------------
  const needTool = (k, say2) => { if (tool === k) return true; toast(say2 || ('Guna ' + TOOL_NAMES[k] + ' untuk langkah ini.'), 2); return false; };
  const hintFor = k => { $tools.querySelectorAll('button').forEach(b => b.classList.toggle('hint', b.dataset.t === k && tool !== k)); };
  let stepI = -1, cur = null, holdId = null, holdT = 0, holdNeed = 1, holdDone = null;
  const setHold = (id, need, done) => { holdId = id; holdT = 0; holdNeed = need; holdDone = done; };
  const steps = [];
  const mk = (id, text, sub, tl, o) => steps.push(Object.assign({ id, text, sub, tool: tl }, o));
  const finish = () => { if (!cur) return; const c = cur; cur = null; sfx.coin(); buzz(30); setTimeout(() => { if (!S.dead) next(); }, 450); return c; };

  mk('diag', 'Periksa telefon', 'Ketik skrin telefon untuk hidupkan dan lihat masalahnya.', 'jari', {
    down(h) { if (h && h.object.userData.id === 'screen') { drawScreen(jobKey === 'skrin' ? 'crack' : 'low'); if (jobKey === 'bateri') swell.visible = true; toast(JOB.diag, true, 3); finish(); } } });
  mk('off', 'Matikan telefon', 'Tekan dan tahan butang kuasa di sisi kanan. Selalu matikan sebelum buka.', 'jari', {
    down(h) { if (h && h.object.userData.id === 'power') setHold('power', 1, () => { drawScreen('off'); finish(); }); }, up() { holdId = null; } });
  mk('heat', 'Panaskan tepi skrin', 'Pilih Pemanas, tekan dan gerakkan di atas telefon. Kekalkan suhu dalam kawasan hijau. Jangan terlalu panas.', 'heat', {
    init() { S.heatTime = 0; $gauge.classList.add('on'); S.over = 0; },
    update(dt) { if (S.heating && tool === 'heat') { S.T += (S.T > 68 ? 8 : 13) * dt; S.heatTime += (S.T >= 68 && S.T <= 92) ? dt : 0; if (S.T > 100) { S.over += dt; if (S.over > .8) { S.over = 0; S.T = 82; damage('Terlalu panas! Skrin dan bateri boleh rosak.'); } } } if (S.heatTime >= 2.6) { finish(); } },
    down() { if (!needTool('heat')) return; S.heating = true; }, up() { S.heating = false; } });
  mk('suction', 'Sedut dan angkat sedikit', 'Pilih Sedut. Ketik bahagian bawah skrin, kemudian seret jari ke atas dengan perlahan untuk angkat.', 'sedut', {
    init() { S.cup = null; S.pull = 0; },
    down(h, e) { if (!needTool('sedut')) return; if (h && h.object.userData.id === 'screen') { if (S.T < 50) { toast('Pelekat masih keras. Panaskan lagi dengan Pemanas.', 2.6); return; } S.cup = { y0: e.clientY }; sfx.click(); } },
    move(e) { if (!S.cup) return; S.pull = clamp((S.cup.y0 - e.clientY) / 70, 0, 1.2); scr.position.y = RIM + .05 + S.pull * .12; scr.rotation.x = -S.pull * .02; if (S.pull >= 1) { S.gap = 1; S.cup = null; sfx.splash && sfx.splash(false); toast('Celah terbuka. Sekarang potong pelekat dengan Pick.', true); finish(); } },
    up() { if (S.cup) { S.cup = null; S.pull = 0; scr.position.y = RIM + .05; scr.rotation.x = 0; } } });
  mk('cut', 'Potong pelekat dengan Pick', 'Pilih Pick, seret perlahan di sepanjang tepi skrin. Jangan potong sebelah KIRI (engsel).', 'pick', {
    init() { S.warn = 0; S.hingeT = 0; S.told = false; },
    down() { needTool('pick'); },
    update(dt) { if (tool !== 'pick' || !ptr.on) { return; }
      const f = clamp((S.T - 38) / 30, .25, 1); let hingeNear = false;
      for (const m of SEG) { const d = Math.hypot(ptr.lx - m.userData.x, ptr.lz - m.userData.z); if (d < .8) { if (m.userData.hinge) { if (d < .55) hingeNear = true; } else if (!m.userData.cut) { m.userData.dwell += dt * f; if (m.userData.dwell > .13) { m.userData.cut = true; m.material.color.set('#3B3E46'); sfx.tick(0); } } } }
      if (S.T < 45 && !S.told) { S.told = true; toast('Pelekat makin sejuk. Pilih Pemanas dan panaskan semula.', 2.8); }
      if (hingeNear) { S.hingeT += dt; if (S.hingeT > .5) { S.hingeT = 0; damage('Jangan potong sebelah engsel! Kabel skrin boleh putus.'); } } else S.hingeT = Math.max(0, S.hingeT - dt);
      if (ptr.speed > 15) { S.warn += dt; if (S.warn > .4) { S.warn = 0; damage('Terlalu laju! Pelan-pelan, kabel boleh koyak.'); } } else S.warn = Math.max(0, S.warn - dt);
      const tot = SEG.filter(m => !m.userData.hinge), cutN = tot.filter(m => m.userData.cut).length; S.cutP = cutN / tot.length; if (S.cutP >= .93) { SEG.forEach(m => { if (!m.userData.hinge) { m.userData.cut = true; m.material.color.set('#3B3E46'); } }); toast('Pelekat terpotong. Buka skrin.', true); finish(); } } });
  mk('open', 'Buka skrin macam buku', 'Pilih Jari dan ketik skrin. Jangan buka lebih 90 darjah supaya kabel tak koyak.', 'jari', {
    down(h) { if (h && h.object.userData.id === 'screen' && S.open === 0) { sfx.click(); anim(1.1, u => { S.open = ease(u); scr.rotation.z = S.open * 1.3; scr.position.y = RIM + .05 + (1 - S.open) * .0; scr.rotation.x = 0; }, () => { SEG.forEach(m => { m.visible = false; }); finish(); }); } } });
  mk('screws', 'Buka skru braket', 'Pilih Pemutar. Tekan dan tahan setiap skru sehingga terkeluar. Letakkan dalam dulang ikut saiz.', 'skru', {
    init() { screws.forEach(g => { g.userData.state = 'in'; }); },
    down(h) { if (!needTool('skru')) return; const id = h && h.object.userData.id; if (id && id.startsWith('scr')) { const g = h.object.parent; if (g.userData.state === 'in') setHold(g, .8, () => unscrew(g)); } }, up() { if (holdId && holdId.isObject3D) { holdId.position.y = .82; holdId = null; } },
    update() { if (screws.every(g => g.userData.state === 'tray')) { anim(.7, u => { bracket.position.y = u * 2.2; bracket.position.x = -u * 3; bracket.rotation.z = u * .5; }, () => { bracket.visible = false; S.bracketOn = false; }); finish(); } } });
  mk('disc', 'Cabut penyambung', 'Pilih Pengumpil. KESELAMATAN: cabut BATERI dahulu, kemudian dua kabel skrin. Ketik setiap penyambung.', 'pengumpil', {
    down(h) { if (!needTool('pengumpil')) return; const id = h && h.object.userData.id; if (!id || !S.plug.hasOwnProperty(id) || S.plug[id] === false) return; const c = h.object.parent;
      if (id !== 'bconn' && S.plug.bconn) { damage('Pintas! Cabut bateri dahulu sebelum kabel lain.', c.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .6, 0))); return; }
      S.plug[id] = false; sfx.tick(1); anim(.25, u => { c.userData.up = u; c.userData.latch.position.y = .1 + u * .25; c.userData.latch.rotation.x = -u * 1.1; }); if (!S.plug.bconn && !S.plug.dconn1 && !S.plug.dconn2) { toast('Semua penyambung dicabut. Selamat.', true); finish(); } } });
  if (jobKey === 'skrin') {
    mk('rmScr', 'Angkat skrin lama', 'Ketik skrin dengan Jari untuk angkat dan letak ke tepi.', 'jari', {
      down(h) { if (h && h.object.userData.id === 'screen') { sfx.click(); anim(.9, u => { scr.position.y = RIM + .05 + u * 3; scr.position.x = -W / 2 + .05 - u * 6; scr.rotation.z = 1.3 + u * .4; }, () => { scr.visible = false; newScr.visible = true; finish(); }); } } });
    mk('newScr', 'Pasang skrin baharu', 'Ketik skrin baharu di dulang, kemudian ketik telefon untuk meletakkannya.', 'jari', {
      init() { S.sel = null; }, down(h) { const id = h && h.object.userData.id; if (id === 'newscreen') { S.sel = 'scr'; newScr.position.y = .6; toast('Dipilih. Sekarang ketik telefon.', true, 1.6); } else if (S.sel === 'scr' && (id === 'power' || ptr.overPhone)) { newScr.visible = false; drawScreen('off'); scr.visible = true; scr.position.set(-W / 2 + .05, RIM + 2.8, 0); scr.rotation.set(0, 0, 1.7); sfx.click(); anim(.7, u => { scr.position.y = RIM + .05 + (1 - u) * 2.7; scr.rotation.z = 1.7 - u * .4; }, () => { finish(); }); } } });
  } else {
    mk('tabs', 'Tarik pita pelekat bateri', 'Pilih Penyepit. Tekan hujung pita oren, tarik PERLAHAN ke bawah. Kalau terlalu laju, ia putus.', 'penyepit', {
      init() { tabs.forEach(t => { t.visible = true; t.userData.prog = 0; t.userData.done = false; }); S.tabDrag = null; },
      down(h, e) { if (!needTool('penyepit')) return; const id = h && h.object.userData.id; if (id && id.startsWith('tab')) { const t = h.object.parent; if (!t.userData.done) S.tabDrag = { t, z0: ptr.lz, p0: t.userData.prog }; } },
      update(dt) { if (!S.tabDrag || !ptr.on) return; const d = S.tabDrag, t = d.t; t.userData.prog = clamp(d.p0 + (ptr.lz - d.z0) / 4.4, 0, 1); t.userData.mesh.scale.z = 1 + t.userData.prog * 1.8; t.userData.mesh.position.z = 2.1 + t.userData.prog * 1.9;
        if (ptr.speed > 8) { S.tabW = (S.tabW || 0) + dt; if (S.tabW > .25) { S.tabW = 0; t.userData.prog = Math.max(.2, t.userData.prog - .3); S.tabDrag = null; damage('Pita putus! Tarik lebih perlahan.'); } } else S.tabW = 0;
        if (t.userData.prog >= 1) { t.userData.done = true; t.visible = false; S.tabDrag = null; sfx.tick(1); if (tabs.every(x => x.userData.done)) { toast('Bateri dah longgar.', true); finish(); } } },
      up() { S.tabDrag = null; } });
    mk('rmBat', 'Keluarkan bateri lama', 'Ketik bateri dengan Jari untuk angkat keluar.', 'jari', {
      down(h) { if (h && h.object.userData.id === 'battery') { sfx.click(); anim(.9, u => { batt.position.y = .5 + u * 3; batt.position.x = u * 6; batt.rotation.z = -u * .5; }, () => { batt.visible = false; newBat.visible = true; finish(); }); } } });
    mk('newBat', 'Pasang bateri baharu', 'Ketik bateri baharu di dulang, kemudian ketik tempat bateri.', 'jari', {
      init() { S.sel = null; }, down(h) { const id = h && h.object.userData.id; if (id === 'newbat') { S.sel = 'bat'; newBat.position.y = .6; toast('Dipilih. Sekarang ketik telefon.', true, 1.6); } else if (S.sel === 'bat' && (ptr.overPhone)) { newBat.visible = false; swell.visible = false; batt.visible = true; batt.position.set(0, 3.4, 3.85); batt.rotation.z = 0; batt.children.forEach(c => { if (c.material && c.material.color && c.geometry && c.geometry.type === 'BoxGeometry' && c.position.y < .2) c.material.color.set('#DADFE6'); }); sfx.click(); anim(.7, u => { batt.position.y = .5 + (1 - u) * 2.9; }, () => { finish(); }); } } });
  }
  mk('plug', 'Sambung semula penyambung', 'Pilih Pengumpil. Sambung kabel skrin DAHULU, bateri paling AKHIR. Ketik setiap penyambung.', 'pengumpil', {
    down(h) { if (!needTool('pengumpil')) return; const id = h && h.object.userData.id; if (!id || S.plug[id] !== false) return; const c = h.object.parent;
      if (id === 'bconn' && (S.plug.dconn1 === false || S.plug.dconn2 === false)) { toast('Sambung kabel skrin dahulu. Bateri paling akhir.', 2.6); return; }
      S.plug[id] = true; sfx.tick(2); anim(.25, u => { c.userData.up = 1 - u; c.userData.latch.position.y = .35 - u * .25; c.userData.latch.rotation.x = -(1 - u) * 1.1; }); if (S.plug.bconn && S.plug.dconn1 && S.plug.dconn2) { toast('Semua sambung.', true); finish(); } } });
  mk('bracket', 'Pasang braket dan skru', 'Ketik braket untuk letak semula. Kemudian pilih skru di dulang (emas = pendek, perak = panjang) dan ketik lubang yang betul.', 'jari', {
    init() { S.sel = null; S.placed = 0; brHit.visible = !S.bracketOn; },
    down(h) { const id = h && h.object.userData.id; if (!S.bracketOn) { if (id === 'bracket' || ptr.overPhone) { bracket.visible = true; bracket.position.set(0, 0, 0); bracket.rotation.z = 0; S.bracketOn = true; brHit.visible = false; ghosts.forEach(g => { g.material.opacity = .9; }); holeHit.forEach(m => { m.visible = true; }); sfx.click(); setTool('skru'); toast('Pilih skru dalam dulang, kemudian ketik lubang.', true, 2.8); } return; }
      if (id && id.startsWith('tray')) { S.sel = h.object.parent; screws.forEach(g => { g.scale.setScalar(g === S.sel ? 1.5 : 1); }); sfx.click(); return; }
      if (id && /^h\d$/.test(id) && S.sel) { const hole = HOLES.find(q => q.id === id), g = S.sel; if (g.userData.state !== 'tray' || ghosts.find(q => q.userData.hole === hole).userData.filled) return;
        if (g.userData.hole.size !== hole.size) { damage('Skru salah saiz! Boleh rosakkan papan litar.', new THREE.Vector3(hole.x, 1.2, hole.z)); g.scale.setScalar(1); S.sel = null; return; }
        g.userData.state = 'in2'; ghosts.find(q => q.userData.hole === hole).userData.filled = true; ghosts.find(q => q.userData.hole === hole).material.opacity = 0; g.scale.setScalar(1); const from = g.position.clone(); scene.attach(g); const to = phone.localToWorld(new THREE.Vector3(hole.x, .82, hole.z)); anim(.35, u => { g.position.lerpVectors(from, to, ease(u)); }, () => { phone.attach(g); g.position.set(hole.x, .82, hole.z); }); sfx.tick(1); S.placed++; S.sel = null; if (S.placed >= 4) { holeHit.forEach(m => { m.visible = false; }); finish(); } } } });
  mk('close', 'Tutup skrin', 'Pilih Jari. Ketik skrin untuk tutup perlahan.', 'jari', {
    down(h) { if (h && h.object.userData.id === 'screen' && S.open > .5) { sfx.click(); anim(1, u => { S.open = 1 - ease(u); scr.rotation.z = S.open * 1.3; }, () => { S.open = 0; scr.rotation.z = 0; scr.position.y = RIM + .05; finish(); }); } } });
  mk('press', 'Tekan keempat-empat penjuru', 'Ketik setiap penanda untuk tekan skrin dan lekatkan semula.', 'jari', {
    init() { S.pressed = 0; S.cornerMarks = [[-2.9, -6.4], [2.9, -6.4], [-2.9, 6.4], [2.9, 6.4]].map(([x, z], i) => { const m = new THREE.Mesh(new THREE.RingGeometry(.3, .5, 20), new THREE.MeshBasicMaterial({ color: '#FFC93C', side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 1.06, z); phone.add(m); hit(phone, 'cn' + i, 1.6, .5, 1.6, x, 1.5, z); return m; }); },
    down(h) { const id = h && h.object.userData.id; if (id && id.startsWith('cn')) { const i = +id.slice(2), m = S.cornerMarks[i]; if (m.userData.done) return; m.userData.done = true; m.material.color.set('#4ADE80'); sfx.tick(2); anim(.2, u => { phone.position.y = -Math.sin(u * Math.PI) * .08; }); S.pressed++; if (S.pressed >= 4) { S.cornerMarks.forEach(c => { c.visible = false; }); finish(); } } } });
  mk('test', 'Hidupkan dan uji', 'Tekan dan tahan butang kuasa. Kemudian ketik tiga titik kuning pada skrin.', 'jari', {
    init() { S.dots = 0; }, down(h) { const id = h && h.object.userData.id; if (!S.booted) { if (id === 'power') setHold('power', 1, () => { S.booted = true; drawScreen('boot'); setTimeout(() => { drawScreen('test'); startTouchTest(); }, 1300); }); return; } },
    up() { holdId = null; } });
  const dotsMesh = []; function startTouchTest() { const pos = [[-1.6, -3.5], [1.4, 0], [-1.0, 4.0]]; pos.forEach(([x, z], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.55, 20), new THREE.MeshBasicMaterial({ color: '#FFC93C' })); m.rotation.x = -Math.PI / 2; m.position.set(x, 1.1, z); phone.add(m); dotsMesh.push(m); const hb = hit(phone, 'dot' + i, 1.5, .4, 1.5, x, 1.5, z); m.userData.hb = hb; hb.visible = i === 0; m.visible = i === 0; }); const t0 = cur; cur.down = (h) => { const id = h && h.object.userData.id; if (id && id.startsWith('dot')) { const i = +id.slice(3); if (i !== S.dots) return; dotsMesh[i].material.color.set('#4ADE80'); sfx.coin(); dotsMesh[i].userData.hb.visible = false; S.dots++; const n = dotsMesh[S.dots]; if (n) { n.visible = true; n.userData.hb.visible = true; } else { complete(); } } }; }

  // tray screw bookkeeping (a screw unscrewed goes to its tray slot and stays tappable there)
  function unscrew(g) { g.userData.state = 'tray'; sfx.tick(0); const from = g.position.clone(); const slot = slotList.find(s => !s.used); slot.used = g; const toW = tray.localToWorld(new THREE.Vector3(slot.x, .38, slot.z)); phone.remove(g); phone.localToWorld(from); scene.add(g); g.position.copy(from); g.userData.hitMesh = g.children.find(c => c.userData.id); g.userData.hitMesh.userData.id = 'tray' + g.userData.hole.id; anim(.5, u => { g.position.lerpVectors(from, toW, ease(u)); g.position.y += Math.sin(u * Math.PI) * 1.8; }, () => { g.position.copy(toW); }); }

  // ---------------- flow ----------------
  const next = () => { stepI++; if (stepI >= steps.length) return; cur = steps[stepI]; $step.innerHTML = `${stepI + 1}/${steps.length} · ${T_(cur.text)}<small>${T_(cur.sub)}</small>`; $bar.style.width = (stepI / steps.length * 100) + '%'; hintFor(cur.tool); setTool(cur.tool === 'jari' && tool !== 'jari' ? 'jari' : tool); if (cur.tool !== tool) { /* nudge via pulsing */ } if (cur.init) cur.init(); if (cur.id !== 'heat') { /* gauge stays while the adhesive is warm */ } if (stepI > 4 && S.T < 30) $gauge.classList.remove('on'); };
  function complete() {
    S.dead = true; const t = Math.round(S.t), clean = S.dmg === 0, fast = t < 330; const day = (typeof opts.dayPaid === 'function') ? opts.dayPaid() : true; let pay = base + (clean ? 60 : 0) + (fast ? 40 : 0); if (!day) pay = 0;
    const msg = `<h2>${T_('Repair siap!')}</h2><p>${who}: ${T_('Wah, telefon aku dah elok! Terima kasih.')}</p><p>${T_('Kerja')}: ${T_(JOB.n)} · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}${clean ? ' · ' + T_('Tiada kerosakan') : ''}</p>${day ? '' : `<p>${T_('Had bayaran hari ini dicapai. Kerja berikut tiada bayaran.')}</p>`}`;
    const score = Math.max(50, Math.round(1000 - t * 2 - S.dmg * 100)); setTimeout(() => win(pay, msg, score), 500);
  }

  // ---------------- input ----------------
  let capId = null;
  const toLocal = e => { const p = deskAt(e, 1.0); if (p) { ptr.x = p.x; ptr.z = p.z; const l = phone.worldToLocal(p.clone()); ptr.lx = l.x; ptr.lz = l.z; ptr.overPhone = Math.abs(l.x) < W / 2 + .8 && Math.abs(l.z) < L / 2 + .8; } };
  cv.addEventListener('pointerdown', e => {
    if (S.dead || !S.started) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); capId = e.pointerId; ptr.on = true; ptr.sx = e.clientX; ptr.sy = e.clientY; toLocal(e); ptr.speed = 0; if (tools[tool]) tools[tool].visible = true;
    const h = pickAt(e); if (!cur) return; if (h) { ptr.over = h.object.userData.id; } cur.down && cur.down(h, e); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== capId && ptr.on) return; const ox = ptr.x, oz = ptr.z, ot = performance.now(); toLocal(e); const dt = Math.max(.008, (ot - (ptr.t || ot)) / 1000 || .016); ptr.t = ot; if (ptr.on) { const sp = Math.hypot(ptr.x - ox, ptr.z - oz) / dt; ptr.speed = ptr.speed * .7 + sp * .3; } cur && cur.move && cur.move(e); });
  const end = e => { if (e.pointerId !== capId) return; capId = null; ptr.on = false; ptr.speed = 0; S.heating = false; cur && cur.up && cur.up(e); if (!holdDoneActive) {} holdId = null; $hold.classList.remove('on'); if (tools[tool]) tools[tool].visible = false; };
  let holdDoneActive = false;
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

  // ---------------- loop ----------------
  const heatGlow = () => { const g = tools.heat.userData.glow; g.material.opacity = (S.heating && tool === 'heat') ? .35 : 0; };
  let dead = false, last = 0;
  function loop(dt) {
    if (dead) return; if (!S.started) { renderer.render(scene, cam); return; }
    if (!S.dead) S.t += dt;
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) $msg.className = 'pr-msg'; }
    // thermal model: always cooling, heating handled by the step
    if (!S.heating) S.T = Math.max(24, S.T - (stepI >= 4 ? 2.6 : 3.4) * dt);
    heat.material.opacity = clamp((S.T - 36) / 80, 0, .32) * (S.open > .1 ? .3 : 1);
    { const hi = ui.querySelector('.pr-g i'), hu = ui.querySelector('.pr-g u'), gb = ui.querySelector('.pr-gauge b'); const pct = clamp((S.T - 20) / 100, 0, 1) * 100; hi.style.height = pct + '%'; hu.style.bottom = ((68 - 20) / 100 * 100) + '%'; hu.style.height = ((92 - 68) / 100 * 100) + '%'; gb.textContent = Math.round(S.T) + '°C'; if (S.T < 28 && stepI > 4) $gauge.classList.remove('on'); }
    // tool follows the pointer
    const tl = tools[tool]; if (tl) { tl.visible = !!ptr.on || tl.visible && ptr.on; if (ptr.on) { let y = TOOLH + (tool === 'pick' || tool === 'pengumpil' ? -.3 : 0); tl.position.set(ptr.x, y, ptr.z + (tool === 'heat' ? 2.2 : tool === 'skru' ? 0 : 1.0)); if (tool === 'skru' && holdId && holdId.isObject3D) tl.userData.spin.rotation.y += dt * 14; } }
    heatGlow(); sfx.loop('hot', S.heating && tool === 'heat' && !S.dead, .6);
    // press-and-hold ring (power button, screws)
    if (holdId && ptr.on) { holdT += dt; const p = clamp(holdT / holdNeed, 0, 1); $hold.classList.add('on'); $hold.style.setProperty('--p', (p * 100) + '%'); if (holdId.isObject3D) { holdId.rotation.y += dt * 10; holdId.position.y = .82 + p * .25; } if (p >= 1) { const f = holdDone; holdId = null; $hold.classList.remove('on'); f && f(); } } else if (!holdId) $hold.classList.remove('on');
    cur && cur.update && cur.update(dt);
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; const u = clamp(a.t / a.dur, 0, 1); a.fn(u); if (u >= 1) { anims.splice(i, 1); a.cb && a.cb(); } }
    updRibbons();
    ghosts.forEach(g => { if (g.material.opacity > 0) g.material.opacity = .45 + Math.sin(performance.now() / 160) * .35; });
    if (cur && S.cornerMarks) S.cornerMarks.forEach(m => { if (m.visible && !m.userData.done) m.scale.setScalar(1 + Math.sin(performance.now() / 180) * .15); });
    $bar.style.width = (clamp(stepI, 0, steps.length) / steps.length * 100) + '%';
    renderer.render(scene, cam);
  }
  // ---------------- intro ticket, then start ----------------
  fit(); const onResize = () => fit(); window.addEventListener('resize', onResize); const ro = new ResizeObserver(fit); ro.observe(stage);
  hud.textContent = '✖ 0/3';
  const card = document.createElement('div'); card.className = 'pr-card'; card.innerHTML = `<div><h3>${T_('Tiket Repair')}</h3><div class="k"><span>${T_('Pelanggan')}</span><b>${who}</b></div><div class="k"><span>${T_('Kerja')}</span><b>${T_(JOB.n)}</b></div><p>"${T_(JOB.ask)}"</p><div class="k"><span>${T_('Bayaran')}</span><b>${base} Pitis</b></div><p style="font-size:13px;opacity:.8">${T_('Ikut turutan kerja sebenar. Kalau salah langkah, telefon pelanggan boleh rosak. Tiga kerosakan, kerja gagal.')}</p><button class="btn red" style="width:100%;margin-top:6px">${T_('Mula Repair')}</button></div>`;
  stage.appendChild(card); card.querySelector('button').onclick = () => { card.remove(); S.started = true; setTool('jari'); next(); };
  setTool('jari');
  const api = { loop, stop() { dead = true; sfx.stopLoops(); ro.disconnect(); window.removeEventListener('resize', onResize); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} ui.remove(); card.remove(); cv.remove(); },
    _dbg: { S, steps, get cur() { return cur; }, get stepI() { return stepI; }, scene, cam, phone, pick3, screws, tabs, setTool, project: id => { const m = pick3.find(q => q.userData.id === id && visible(q)); if (!m) return null; const v = m.getWorldPosition(new THREE.Vector3()).project(cam), r = cv.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, projectLocal: (x, z, y = 1.0) => { const v = phone.localToWorld(new THREE.Vector3(x, y, z)).project(cam), r = cv.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, jump(i) { stepI = i - 1; next(); }, rayIds(x, y) { setNdc({ clientX: x, clientY: y }); return ray.intersectObjects(pick3.filter(visible), false).map(h => h.object.userData.id + ':' + h.distance.toFixed(1)); } } };
  return api;
}

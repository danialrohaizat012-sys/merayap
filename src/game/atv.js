// ATV at Min House Camp: a 3D time trial over a red-earth jungle trail with hills, mud pits, logs, ramps and boost pads.
// Phone controls (two thumbs, transparent pads): left thumb steers, right thumb gas + brake. Mud and grass drag you down, logs cost 2 s, ramps give air time.
// References: Offroad Outlaws / MX Offroad Master style trail racing, Trials-style balance. Banners "Dianjurkan oleh Projek Paseto" at start, finish and along the trail.
// playAtv({ hour, best, auto }) -> Promise<{ quit, time, hits, boosts, finalTime, medal }>. Rewards are small Pitis only (granted by main.js).
import * as THREE from 'three';
import { pasetoBannerTex, drawPaseto } from './minhouse.js';
import { skyTex, glowTex, cumulusTex, mulberry } from './kayak.js';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

export const ATV_MEDALS = { emas: 52, perak: 62, gangsa: 76 };
const L = 520, CPS = [130, 260, 390], HW = 7;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const tcx = z => { const d = -z; return 14 * Math.sin(d / 62) + 6 * Math.sin(d / 24 + 1) * cl(d / 50, 0, 1); };
const RAMPS = [-175, -330];
const tth = z => { const d = -z; let h = (2.4 * Math.sin(d / 46) + 1.1 * Math.sin(d / 17 + 2)) * cl(d / 40, 0, 1); for (const r of RAMPS) h += 1.5 * Math.exp(-(((z - r) / 3.2) ** 2)) * (z > r ? 1 : .35); return h; };
const ground = (x, z) => { const off = Math.abs(x - tcx(z)), k = cl((off - HW) / 6, 0, 1); return tth(z) + .1 * Math.sin(z * 1.9 + x * .7) * (1 - k * .5) + (off > HW ? Math.min((off - HW) * .32, 9) + k * 1.4 * Math.sin(x * .17 + z * .09) * Math.sin(z * .14 - x * .06) : 0); };

export function playAtv(opts = {}) {
  return new Promise(resolve => {
    const hour = opts.hour == null ? 12 : opts.hour, night = hour >= 19.5 || hour < 6.5, dusk = !night && (hour >= 17.5 || hour < 7.5);
    const rnd = mulberry(1207), R = (a, b) => a + rnd() * (b - a);
    const root = document.createElement('div'); root.id = 'atv'; root.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0A1230;touch-action:none;user-select:none;-webkit-user-select:none;font-family:var(--body,system-ui)';
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; root.appendChild(cv);
    const hud = document.createElement('div'); hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35)';
    hud.innerHTML = `<style>#atv .kb{pointer-events:auto;position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));border-radius:28px;border:2px solid rgba(255,255,255,.45);background:rgba(255,255,255,.10);color:rgba(255,255,255,.9);font:900 26px var(--display,system-ui);text-shadow:0 1px 3px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;flex-direction:column;touch-action:none}#atv .kb.on{background:rgba(255,255,255,.28)}#atv .kb small{opacity:.8;font:700 11px var(--body,system-ui)}#atv .pill{background:rgba(10,18,48,.72);border:2px solid rgba(255,255,255,.7);border-radius:999px;padding:6px 14px;font:800 15px var(--body,system-ui)}#atv .card{pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,380px);background:#FFF7E6;color:#1A1B3A;border:4px solid #1A1B3A;border-radius:24px;padding:18px;text-align:center;text-shadow:none;box-shadow:0 10px 0 rgba(0,0,0,.3)}#atv .card h2{margin:0 0 6px;font:900 28px var(--display,system-ui)}#atv .card p{margin:6px 0;font:700 14px/1.35 var(--body,system-ui)}#atv .card button{pointer-events:auto;margin-top:10px;min-height:48px;padding:0 22px;border-radius:16px;border:3px solid #1A1B3A;background:#FFC93C;font:900 18px var(--display,system-ui);color:#1A1B3A}#atv .card button.line{background:#fff}#atv .big{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 88px var(--display,system-ui)}#atv .tip{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 30px var(--display,system-ui);opacity:0;transition:opacity .25s}</style>
      <div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:8px;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill" id="aT">0.0 s</span><span class="pill" id="aV">0 km/j</span><span class="pill" id="aH">0</span></div><button id="aX" style="pointer-events:auto;width:44px;height:44px;border-radius:50%;border:3px solid #fff;background:rgba(10,18,48,.72);color:#fff;font:900 20px system-ui">&#10005;</button></div>
      <div style="position:absolute;left:14px;right:14px;top:calc(62px + env(safe-area-inset-top))"><div style="height:10px;border-radius:6px;background:rgba(0,0,0,.35);overflow:hidden"><i id="aP" style="display:block;height:100%;width:0;background:#FFC93C"></i></div></div>
      <div id="aSp" style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 55%,rgba(255,255,255,0) 50%,rgba(255,255,255,.3) 100%)"></div><div id="aBig" class="big"></div><div id="aTip" class="tip"></div>
      <button class="kb" id="aL" style="left:12px;width:min(22vw,92px);height:min(30vw,120px);max-height:16vh">&#8592;</button><button class="kb" id="aR" style="left:calc(12px + min(22vw,92px) + 10px);width:min(22vw,92px);height:min(30vw,120px);max-height:16vh">&#8594;</button>
      <button class="kb" id="aB" style="right:12px;bottom:calc(min(30vw,120px) + 28px);width:min(26vw,110px);height:52px;font-size:15px">${T_('Brek')}</button><button class="kb" id="aG" style="right:12px;width:min(40vw,160px);height:min(30vw,120px);max-height:16vh;font-size:22px">${T_('Gas')}</button><div id="aCard"></div>`;
    root.appendChild(hud); document.body.appendChild(root); const $ = id => hud.querySelector('#' + id);

    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 400);
    const skyC = night ? ['#070C26', '#26335E'] : dusk ? ['#4F78C8', '#FFB07A'] : ['#1F6FE0', '#CFEAF8'];
    scene.background = skyTex(skyC[0], skyC[1]); scene.fog = new THREE.Fog(new THREE.Color(skyC[1]).getHex(), 50, 170);
    scene.add(new THREE.HemisphereLight(night ? '#8FA4E0' : '#FFFFFF', night ? '#1E2A44' : '#7B8A6A', night ? .8 : 1.5));
    const sun = new THREE.DirectionalLight(night ? '#9DB4FF' : dusk ? '#FFC890' : '#FFF3D8', night ? .8 : 2.2); sun.position.set(-30, 50, -40); scene.add(sun);
    const size = () => { const W = window.innerWidth, H = window.innerHeight; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W / H < .75 ? 68 : 54; camera.updateProjectionMatrix(); };
    size(); window.addEventListener('resize', size);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, o));
    const world = new THREE.Group(); scene.add(world);

    // ---------- terrain strip: rocky dry hillside (like a real off-road hunting trail), dirt track in the middle
    const LO = [-90, -60, -40, -28, -20, -15, -11, -8.5, -HW, -5.5, -4, -2, 0, 2, 4, 5.5, HW, 8.5, 11, 15, 20, 28, 40, 60, 90], ST = 2.5, NS = Math.ceil((L + 80) / ST), pos = [], col = [], idx = [];
    const dirt = new THREE.Color('#A8805A'), dirt2 = new THREE.Color('#8A6644'), rock = new THREE.Color('#8D867B'), rock2 = new THREE.Color('#6F6A60'), gr1 = new THREE.Color('#8E9A4A'), gr2 = new THREE.Color('#6F8040'), dry = new THREE.Color('#B3A862'), nt = night ? .38 : 1;
    const nz = (x, z) => .5 + .25 * Math.sin(x * .31 + z * .23) + .25 * Math.sin(x * .83 - z * .61 + 1.7) * Math.sin(z * .37);
    for (let i = 0; i <= NS; i++) { const z = 40 - i * ST, c = tcx(z); LO.forEach(o => { const x = c + o; pos.push(x, ground(x, z), z); const n = nz(x, z), n2 = nz(x * 2.3, z * 2.1), on = Math.abs(o) <= HW; let q;
      if (on) q = dirt.clone().lerp(dirt2, n * .7).lerp(rock, n2 > .72 ? .6 : 0); else { q = gr1.clone().lerp(gr2, n).lerp(dry, n2 * .5); if (n2 > .62 || n > .8) q.lerp(rock2.clone().lerp(rock, n), .8); }
      q.multiplyScalar(nt * (.88 + .24 * n2)); if (night) q.b += .05; col.push(q.r, q.g, q.b); }); }
    const NL = LO.length; for (let i = 0; i < NS; i++) for (let k = 0; k < NL - 1; k++) { const a = i * NL + k, b = a + NL; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.setIndex(idx); tg.computeVertexNormals();
    world.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })));

    // mud pits (dark wet discs), logs, rocks, boost pads
    const mud = [], obst = [], pads = [];
    const mudM = new THREE.MeshStandardMaterial({ color: '#4A3020', roughness: .25, metalness: .1 }), logG = new THREE.CylinderGeometry(.4, .4, 4, 8), rockG = new THREE.DodecahedronGeometry(.9, 0), padG = new THREE.PlaneGeometry(2.4, 3.6);
    const padT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#FFC93C'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#1A1B3A'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(10, 30 + k * 26); g.lineTo(32, 6 + k * 26); g.lineTo(54, 30 + k * 26); g.lineTo(54, 42 + k * 26); g.lineTo(32, 18 + k * 26); g.lineTo(10, 42 + k * 26); g.fill(); } return new THREE.CanvasTexture(c); })();
    for (let d = 40; d < L - 20; d += R(16, 26)) { const z = -d, c = tcx(z), k = rnd(); if (CPS.some(q => Math.abs(q - d) < 8) || RAMPS.some(q => Math.abs(q + d) < 12)) continue; const lane = R(-4.2, 4.2), x = c + lane, y = ground(x, z);
      if (k < .3) { const r = R(2.6, 3.6), m = new THREE.Mesh(new THREE.CircleGeometry(r, 16), mudM); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .06, z); world.add(m); mud.push({ x, z, r }); }
      else if (k < .55) { const m = new THREE.Mesh(logG, M('#6A4A2E')); m.rotation.z = Math.PI / 2; m.rotation.y = R(-.5, .5); m.position.set(x, y + .35, z); world.add(m); obst.push({ x, z, r: 1.5, m }); }
      else if (k < .75) { const m = new THREE.Mesh(rockG, M(night ? '#4A4E58' : '#8A8078')); m.scale.set(R(.9, 1.4), R(.7, 1.1), R(.9, 1.3)); m.position.set(x, y + .3, z); world.add(m); obst.push({ x, z, r: 1.1, m }); }
      else { const m = new THREE.Mesh(padG, new THREE.MeshBasicMaterial({ map: padT })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .08, z); world.add(m); pads.push({ x, z, m, used: false }); } }

    // hillside scenery: scrub bushes, boulders, dry grass, a few acacia-like trees, far ridges
    { const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc3 = (x, y, z) => new THREE.Vector3(x, y, z), at = n => { const z = R(30, -L - 50), side = rnd() < .5 ? -1 : 1, x = tcx(z) + side * (HW + R(n, 55)); return [x, z, ground(x, z)]; };
      const BN = 1100, bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), M(night ? '#2A3A22' : '#6E8A3A', { roughness: 1 }), BN);
      for (let i = 0; i < BN; i++) { const [x, z, y] = at(1.5), s0 = R(.5, 1.5); e.set(0, R(0, 6), 0); q.setFromEuler(e); mx.compose(sc3(x, y + s0 * .35, z), q, sc3(s0 * R(.9, 1.5), s0 * R(.5, .8), s0 * R(.9, 1.4))); bush.setMatrixAt(i, mx); bush.setColorAt(i, new THREE.Color().setHSL(R(.18, .27), R(.35, .55), R(.22, .38) * (night ? .5 : 1))); }
      const RN = 420, rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), M(night ? '#4A4E58' : '#8D867B', { roughness: 1 }), RN);
      for (let i = 0; i < RN; i++) { const [x, z, y] = at(HW < 8 ? .6 : 3), s0 = rnd() < .12 ? R(1.8, 3.4) : R(.3, 1.1); e.set(R(0, 3), R(0, 6), R(0, 3)); q.setFromEuler(e); mx.compose(sc3(x, y + s0 * .3, z), q, sc3(s0 * R(1, 1.6), s0 * R(.6, 1), s0 * R(1, 1.5))); rk.setMatrixAt(i, mx); }
      const GN = 2200, tuft = new THREE.BufferGeometry(), gp = [], gc = [], dk = new THREE.Color('#6A7A34'), lt = new THREE.Color('#C8C06A');
      for (let k = 0; k < 7; k++) { const ox = R(-.3, .3), oz = R(-.3, .3), a = R(0, 6.28), hh = R(.4, .9), lx = Math.cos(a) * R(.1, .4), lz = Math.sin(a) * R(.1, .4); gp.push(ox - .05, 0, oz, ox + .05, 0, oz, ox + lx, hh, oz + lz); gc.push(dk.r, dk.g, dk.b, dk.r, dk.g, dk.b, lt.r, lt.g, lt.b); }
      tuft.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); tuft.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); const gm = new THREE.InstancedMesh(tuft, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: night ? '#556' : '#fff' }), GN);
      for (let i = 0; i < GN; i++) { const [x, z, y] = at(-HW + .6), s0 = R(.8, 2); e.set(0, R(0, 6), 0); q.setFromEuler(e); mx.compose(sc3(x, y, z), q, sc3(s0, s0 * R(.8, 1.6), s0)); gm.setMatrixAt(i, mx); }
      const TN = 150, tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .3, 4, 6), M('#6B4A2E'), TN), cr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.2, 1), M(night ? '#2A4A2A' : '#5E8A38', { roughness: 1 }), TN);
      for (let i = 0; i < TN; i++) { const [x, z, y] = at(6), s0 = R(.9, 1.7); e.set(0, 0, 0); q.setFromEuler(e); mx.compose(sc3(x, y + 2 * s0, z), q, sc3(s0, s0, s0)); tr.setMatrixAt(i, mx); mx.compose(sc3(x, y + 4.4 * s0, z), q, sc3(s0 * 1.3, s0 * .6, s0 * 1.3)); cr.setMatrixAt(i, mx); }
      for (const m of [bush, rk, gm, tr, cr]) { m.frustumCulled = false; world.add(m); }
      for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, hm = new THREE.Mesh(new THREE.ConeGeometry(R(60, 110), R(35, 70), 8), new THREE.MeshBasicMaterial({ color: night ? '#10182E' : i % 3 ? '#7C98A0' : '#8FA8B0' })); hm.position.set(side * R(150, 260), R(8, 18), -R(0, L + 120)); world.add(hm); } }

    // Projek Paseto: start/finish arches, checkpoint gates, flags along the trail
    const banner = (x, y, z, w, h, line, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: pasetoBannerTex({ line }), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; world.add(m); return m; };
    const post = (x, z, h = 6.4) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, h, 6), M('#3A3A44')); p.position.set(x, ground(x, z) + h / 2, z); world.add(p); };
    const arch = (z, line) => { const c = tcx(z), y = ground(c, z); post(c - HW - 1.5, z); post(c + HW + 1.5, z); const bar = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 3.4, .25, .25), M('#3A3A44')); bar.position.set(c, y + 6.4, z); world.add(bar); banner(c, y + 4.6, z, 8.6, 2.7, line); };
    arch(-6, 'ATV · MIN HOUSE CAMP'); arch(-L, 'TAHNIAH · GARISAN TAMAT');
    const gates = CPS.map(d => { const z = -d, c = tcx(z), y = ground(c, z), ring = new THREE.Mesh(new THREE.TorusGeometry(HW - .6, .1, 6, 28), new THREE.MeshBasicMaterial({ color: '#FFE27A', transparent: true, opacity: .75 })); ring.position.set(c, y + 3.6, z); ring.scale.y = .55; world.add(ring); banner(c + HW + 4, y + 3.4, z, 5.2, 1.7, 'KAYAK · ATV · IKAN GUPPY', -Math.PI / 2 * .6); return { z, ring, done: false }; });
    const flagTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#14253B'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#1C7E8C'; g.fillRect(8, 8, 496, 304); drawPaseto(g, 256, 130, 440); g.fillStyle = '#FFE9A8'; g.font = '800 40px "Baloo 2",Arial,sans-serif'; g.textAlign = 'center'; g.fillText('ATV MIN HOUSE CAMP', 256, 262); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const flagM = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }), flagG = new THREE.PlaneGeometry(2.4, 1.5);
    for (let d = 18; d < L; d += 30) for (const s of [-1, 1]) { const z = -d, x = tcx(z) + s * (HW + 2.4), y = ground(x, z), p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 5, 6), M('#E8E8EE')); p.position.set(x, y + 2.5, z); world.add(p); const f = new THREE.Mesh(flagG, flagM); f.position.set(x - s * 1.2, y + 4, z); f.rotation.y = Math.PI / 2; world.add(f); }
    if (night) { const mn = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 244, 210), fog: false, depthWrite: false, transparent: true })); mn.scale.set(34, 34, 1); mn.position.set(-40, 60, -150); scene.add(mn); }
    else { const sn = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 245, 215), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); sn.scale.set(120, 120, 1); sn.position.set(-80, 85, -200); scene.add(sn); const ct = cumulusTex(); for (let i = 0; i < 12; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .96, fog: false, depthWrite: false })); const cw = R(40, 90); c.scale.set(cw, cw * .5, 1); c.position.set(R(-120, 120), R(45, 70), -R(100, 260)); scene.add(c); } }

    // ---------- the quad: black frame, red plastic body, knobby tyres, coil shocks, racks; rider in hunter green
    const quad = new THREE.Group(); world.add(quad); const body = new THREE.Group(); quad.add(body);
    const red = M('#C92A22', { roughness: .45 }), blk = M('#17181C', { roughness: .85 }), gry = M('#9AA0AA', { roughness: .4, metalness: .6 }), rub = M('#1B1B1E', { roughness: 1 });
    const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); body.add(o); return o; }, sp = (rx, ry, rz, m, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), m); o.scale.set(rx, ry, rz); o.position.set(x, y, z); body.add(o); return o; };
    bx(.7, .16, 2.1, blk, 0, .52, 0.05); bx(1.3, .06, .1, blk, 0, .42, -.95); bx(1.3, .06, .1, blk, 0, .42, .85); // chassis + axle arms
    sp(.5, .2, .82, red, 0, .86, -.82); for (const sd of [-1, 1]) { sp(.24, .1, .56, red, sd * .62, .84, -.95); sp(.24, .1, .6, red, sd * .62, .84, .88); sp(.16, .09, .5, red, sd * .5, .62, .05); } // cowl, fenders, side pods
    sp(.36, .2, .36, red, 0, 1.02, -.3); sp(.3, .12, .66, blk, 0, .98, .5); sp(.46, .1, .7, red, 0, .9, 1.05); // tank, seat, tail
    bx(.78, .04, .56, blk, 0, 1.1, -.98); for (const sd of [-1, 1]) bx(.03, .1, .56, blk, sd * .39, 1.14, -.98); bx(.84, .04, .7, blk, 0, 1.0, 1.12); for (const sd of [-1, 1]) bx(.03, .12, .7, blk, sd * .42, 1.07, 1.12); // racks
    for (const sd of [-1, 1]) { const lh = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .06), new THREE.MeshBasicMaterial({ color: '#FFF6C8' })); lh.position.set(sd * .22, .9, -1.58); body.add(lh); const ex = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .7, 8), gry); ex.rotation.x = Math.PI / 2; ex.position.set(sd * .5, .62, 1.0); if (sd > 0) body.add(ex); }
    const bars = new THREE.Group(); bars.position.set(0, 1.28, -.32); body.add(bars); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.04, 8), blk); b.rotation.z = Math.PI / 2; bars.add(b); for (const sd of [-1, 1]) { const gp2 = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .16, 8), rub); gp2.rotation.z = Math.PI / 2; gp2.position.x = sd * .5; bars.add(gp2); const mr = new THREE.Mesh(new THREE.BoxGeometry(.12, .08, .02), blk); mr.position.set(sd * .42, .16, .02); bars.add(mr); } const st = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .42, 8), blk); st.position.set(0, -.2, .1); bars.add(st); const sp0 = new THREE.Mesh(new THREE.BoxGeometry(.3, .1, .18), red); sp0.position.set(0, .06, .04); bars.add(sp0); }
    const wheels = [], fronts = []; for (const [x, z, fr] of [[-.66, -.95, 1], [.66, -.95, 1], [-.66, .85, 0], [.66, .85, 0]]) {
      const piv = new THREE.Group(), w = new THREE.Group(); piv.position.set(x, .43, z); piv.add(w); body.add(piv); if (fr) fronts.push(piv);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(.41, .41, .36, 28), rub); tyre.rotation.z = Math.PI / 2; w.add(tyre);
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, kn = new THREE.Mesh(new THREE.BoxGeometry(.3, .045, .07), rub); kn.position.set(0, Math.cos(a) * .43, Math.sin(a) * .43); kn.rotation.x = a; w.add(kn); }
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .38, 14), gry); rim.rotation.z = Math.PI / 2; w.add(rim); for (let k = 0; k < 5; k++) { const spk = new THREE.Mesh(new THREE.BoxGeometry(.4, .05, .22), blk); spk.rotation.x = k / 5 * Math.PI * 2; spk.position.x = Math.sign(x) * .01; w.add(spk); }
      const shock = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .55, 8), M('#E0A020', { roughness: .4 })); shock.position.set(Math.sign(x) * -.18, .3, 0); shock.rotation.z = Math.sign(x) * .25; piv.add(shock); wheels.push(w); }
    const rider = new THREE.Group(); body.add(rider); rider.position.set(0, 1.08, .42);
    const skin = M('#E2AE80', { roughness: .8 }), jk = M('#55663A', { roughness: .95 }), pants = M('#4A4036', { roughness: .95 });
    const tors = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .32, 4, 10), jk); tors.position.set(0, .38, -.04); tors.rotation.x = -.35; rider.add(tors);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(.28, .28, .14), M('#3A3F2A', { roughness: 1 })); pack.position.set(0, .4, .2); pack.rotation.x = -.2; rider.add(pack);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.19, 14, 10), skin); hd.position.set(0, .86, -.2); rider.add(hd); const hel = new THREE.Mesh(new THREE.SphereGeometry(.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), M('#2A2D30', { roughness: .35 })); hel.position.set(0, .89, -.2); rider.add(hel);
    const vis = new THREE.Mesh(new THREE.BoxGeometry(.3, .09, .12), M('#0E1013', { roughness: .15 })); vis.position.set(0, .86, -.4); rider.add(vis);
    for (const sd of [-1, 1]) { const th = new THREE.Mesh(new THREE.CylinderGeometry(.1, .09, .6, 8), pants); th.position.set(sd * .22, .08, -.2); th.rotation.x = Math.PI / 2 - .3; rider.add(th); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 8), pants); sh.position.set(sd * .4, -.25, -.45); sh.rotation.set(.1, 0, 0); rider.add(sh); const bt = new THREE.Mesh(new THREE.BoxGeometry(.16, .12, .3), blk); bt.position.set(sd * .4, -.55, -.5); rider.add(bt);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(.06, .055, .8, 8), jk); arm.position.set(sd * .3, .52, -.5); arm.rotation.set(1.15, 0, -sd * .12); rider.add(arm); const hand = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), blk); hand.position.set(sd * .46, .2, -.86); rider.add(hand); }
    const hlight = night ? new THREE.SpotLight('#FFF1C0', 90, 40, .6, .5, 1.2) : null; if (hlight) { hlight.position.set(0, 1.2, -1.5); hlight.target.position.set(0, .5, -14); body.add(hlight, hlight.target); }

    // dust / mud spray
    const SPN = 160, spg = new THREE.BufferGeometry(), spp = new Float32Array(SPN * 3), spv = new Float32Array(SPN * 3), spl = new Float32Array(SPN); for (let i = 0; i < SPN; i++) spp[i * 3 + 1] = -99;
    spg.setAttribute('position', new THREE.BufferAttribute(spp, 3)); const dust = new THREE.Points(spg, new THREE.PointsMaterial({ map: glowTex(210, 170, 120), color: night ? '#8A7050' : '#FFFFFF', size: 2.4, transparent: true, opacity: .5, depthWrite: false })); dust.frustumCulled = false; scene.add(dust); let spi = 0;
    const puff = (x, y, z, n, up = 1) => { for (let k = 0; k < n; k++) { const i = spi++ % SPN; spp[i * 3] = x + (Math.random() - .5) * .6; spp[i * 3 + 1] = y; spp[i * 3 + 2] = z + (Math.random() - .5) * .6; spv[i * 3] = (Math.random() - .5) * 2; spv[i * 3 + 1] = (1 + Math.random() * 2) * up; spv[i * 3 + 2] = (Math.random() - .5) * 2; spl[i] = 1; } };

    // ---------- state + controls
    const S = { x: tcx(0), z: 4, h: 0, v: 0, y: ground(tcx(0), 4), vy: 0, t: 0, hits: 0, boosts: 0, phase: 'intro', cd: 0, cp: 0, boost: 0, shake: 0, air: false, gas: false, brk: false, steer: 0, yawv: 0 };
    let raf = 0, last = performance.now(), killed = false, gh0 = S.y;
    const done = r => { if (killed) return; killed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); renderer.dispose(); scene.traverse(o => { o.geometry?.dispose?.(); }); root.remove(); resolve(r); };
    const quit = () => done({ quit: true });
    const tip = (txt, c = '#fff') => { const e = $('aTip'); e.textContent = txt; e.style.color = c; e.style.opacity = '1'; clearTimeout(tip.t); tip.t = setTimeout(() => { e.style.opacity = '0'; }, 900); };
    const hold = (id, on, off) => { const b = $(id), dn = e => { e.preventDefault(); b.classList.add('on'); on(); }, up = () => { b.classList.remove('on'); off(); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); };
    const keys = {}; const kd = e => { keys[e.key] = true; if (e.key === 'Escape') quit(); }, ku = e => { keys[e.key] = false; }; window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    let sl = 0, sr = 0; hold('aL', () => sl = 1, () => sl = 0); hold('aR', () => sr = 1, () => sr = 0); hold('aG', () => S.gas = true, () => S.gas = false); hold('aB', () => S.brk = true, () => S.brk = false);
    const card = html => { $('aCard').innerHTML = `<div class="card">${html}</div>`; };
    $('aX').onclick = () => { if (S.phase === 'go') { S.phase = 'pause'; card(`<h2>${T_('Jeda')}</h2><p>${T_('Keluar dari trek ATV?')}</p><button id="cRes">${T_('Sambung')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`); $('cRes').onclick = () => { $('aCard').innerHTML = ''; S.phase = 'go'; }; $('cQ').onclick = quit; } else quit(); };
    const best = opts.best || 0;
    card(`<h2>${T_('ATV Redah Lumpur')}</h2><p>${T_('Tahan Gas untuk memecut, kiri dan kanan untuk pusing, Brek untuk perlahan.')}</p><p>${T_('Lopak lumpur dan rumput melambatkan kau. Kayu dan batu +2 s. Anak panah kuning beri pecutan. Landasan melompat!')}</p>${best ? `<p><b>${T_('Terbaik')}: ${best.toFixed(1)} s</b></p>` : ''}<p style="font-size:12px;opacity:.7">${T_('Dianjurkan oleh')} Projek Paseto</p><button id="cGo">${T_('Mula')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`);
    $('cGo').onclick = () => { $('aCard').innerHTML = ''; S.phase = 'count'; S.cd = 3.2; }; $('cQ').onclick = quit;
    function finish() {
      S.phase = 'end'; const ft = S.t + S.hits * 2, medal = ft <= ATV_MEDALS.emas ? 'emas' : ft <= ATV_MEDALS.perak ? 'perak' : ft <= ATV_MEDALS.gangsa ? 'gangsa' : '', res = { quit: false, time: S.t, hits: S.hits, boosts: S.boosts, finalTime: ft, medal };
      const col = { emas: '#FFC93C', perak: '#C9D3DE', gangsa: '#D08A4A' }[medal] || '#9AA3B5';
      card(`<h2>${medal ? T_('Pingat') + ' ' + T_(medal[0].toUpperCase() + medal.slice(1)) : T_('Tamat!')}</h2><div style="width:64px;height:64px;border-radius:50%;margin:6px auto;background:${col};border:4px solid #1A1B3A"></div><p><b>${ft.toFixed(1)} s</b> · ${T_('masa')} ${S.t.toFixed(1)} + ${S.hits} ${T_('perlanggaran')} × 2 s</p>${best && ft < best ? `<p><b>${T_('Rekod baru!')}</b></p>` : ''}<p style="font-size:12px;opacity:.7">${T_('Dianjurkan oleh')} Projek Paseto</p><button id="cOk">${T_('Teruskan')}</button>`);
      $('cOk').onclick = () => done(res);
    }

    // ---------- loop
    const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), init: false };
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
      const auto = opts.auto || (import.meta.env && import.meta.env.DEV && window.__atvAuto);
      if (auto && S.phase === 'go') { S.gas = true; const ahead = tcx(S.z - 14), want = Math.atan2(ahead - S.x, 14), err = want - S.h; sl = err < -.04 ? 1 : 0; sr = err > .04 ? 1 : 0; }
      if (S.phase === 'count') { S.cd -= dt; const n = Math.ceil(S.cd); $('aBig').textContent = S.cd > 0 ? (n > 0 ? String(n) : '') : T_('Pecut!'); if (S.cd <= 0) { S.phase = 'go'; setTimeout(() => { if ($('aBig')) $('aBig').textContent = ''; }, 700); } }
      const gas = S.gas || keys.w || keys.ArrowUp, brk = S.brk || keys.s || keys.ArrowDown, steer = (sl || keys.a || keys.ArrowLeft ? -1 : 0) + (sr || keys.d || keys.ArrowRight ? 1 : 0);
      let inMud = false, offTrack = false;
      if (S.phase === 'go' || S.phase === 'end') {
        if (S.phase === 'go') S.t += dt;
        const go = S.phase === 'go', maxV = (S.boost > 0 ? 24 : 16); let acc = gas && go ? 9 : 0; if (brk) acc = -16;
        const fx = Math.sin(S.h), fz = -Math.cos(S.h), gF = ground(S.x + fx * 1.5, S.z + fz * 1.5), gB = ground(S.x - fx * 1.5, S.z - fz * 1.5), slope = (gF - gB) / 3;
        for (const m of mud) { const dx = S.x - m.x, dz = S.z - m.z; if (dx * dx + dz * dz < m.r * m.r) inMud = true; }
        const off = S.x - tcx(S.z); offTrack = Math.abs(off) > HW + .4;
        if (!S.air) { S.v += (acc - slope * 14 - S.v * .06) * dt; if (inMud) { S.v *= Math.exp(-1.6 * dt); if (S.v > 6) S.v -= (S.v - 6) * dt * 2; } if (offTrack) S.v *= Math.exp(-.6 * dt); }
        S.v = cl(S.v + (go ? 0 : -S.v * dt * 1.5), -3, maxV); S.boost -= dt;
        const turn = steer * 1.55 * cl(Math.abs(S.v) / 6, .15, 1) * (S.air ? .3 : 1) * (inMud ? .7 : 1); S.yawv += (turn - S.yawv) * Math.min(1, dt * 7); S.h += S.yawv * dt * (S.v >= 0 ? 1 : -1);
        S.x += Math.sin(S.h) * S.v * dt; S.z -= Math.cos(S.h) * S.v * dt;
        const c = tcx(S.z), lim = HW + 9; if (Math.abs(S.x - c) > lim) { S.x = c + Math.sign(S.x - c) * lim; S.v *= .5; S.h -= Math.sign(S.x - c) * .25; S.shake = .3; }
        // vertical: stick to the ground, leave it over crests
        const gh = ground(S.x, S.z), ny = S.y + S.vy * dt; S.vy -= 24 * dt;
        if (ny <= gh + .02) { if (S.air && S.vy < -5) { S.shake = .35; puff(S.x, gh + .2, S.z, 18); sfx.click && sfx.click(); } S.air = false; S.y = gh; S.vy = cl((gh - gh0) / Math.max(dt, .001), -9, 9); } else { S.y = ny; S.air = true; } gh0 = gh;
        if (go) {
          for (const o of obst) { if (o.hit) continue; const dx = S.x - o.x, dz = S.z - o.z; if (!S.air && dx * dx + dz * dz < o.r * o.r) { o.hit = true; S.hits++; S.v *= .3; S.shake = .45; tip(T_('Aduh! +2 s'), '#FF8A80'); sfx.error && sfx.error(); puff(S.x, S.y + .3, S.z, 14); try { navigator.vibrate && navigator.vibrate(40); } catch (e) { /* no haptics */ } } }
          for (const p of pads) if (!p.used) { const dx = S.x - p.x, dz = S.z - p.z; if (dx * dx + dz * dz < 4) { p.used = true; p.m.visible = false; S.boost = 1.6; S.v = Math.min(24, S.v + 6); S.boosts++; tip(T_('Pecutan!'), '#FFE27A'); sfx.coin && sfx.coin(); } }
          for (const g of gates) if (!g.done && S.z < g.z) { g.done = true; g.ring.material.color.set('#7CFFB0'); S.cp++; tip(`${T_('Pos')} ${S.cp}/${gates.length} · ${S.t.toFixed(1)} s`, '#7CFFB0'); sfx.coin && sfx.coin(); }
          if (S.z < -L) finish();
        }
        if ((inMud || (Math.abs(S.v) > 4 && !S.air)) && Math.random() < dt * (inMud ? 60 : 40)) puff(S.x - Math.sin(S.h) * 1.3, S.y + .25, S.z + Math.cos(S.h) * 1.3, 2, inMud ? 1.4 : .9);
      }
      for (let i = 0; i < SPN; i++) if (spl[i] > 0) { spl[i] -= dt * .7; spv[i * 3 + 1] -= 7 * dt; spp[i * 3] += spv[i * 3] * dt; spp[i * 3 + 1] += spv[i * 3 + 1] * dt; spp[i * 3 + 2] += spv[i * 3 + 2] * dt; if (spl[i] <= 0) { spp[i * 3 + 1] = -99; spl[i] = 0; } } spg.attributes.position.needsUpdate = true;
      // visuals
      const fx = Math.sin(S.h), fz = -Math.cos(S.h), pitch = Math.atan2(ground(S.x + fx * 1.2, S.z + fz * 1.2) - ground(S.x - fx * 1.2, S.z - fz * 1.2), 2.4);
      quad.position.set(S.x, S.y, S.z); quad.rotation.order = 'YXZ'; quad.rotation.y = -S.h; quad.rotation.x = S.air ? cl(S.vy * .03, -.4, .4) : pitch * .9; quad.rotation.z = -S.yawv * .12; body.position.y = inMud ? Math.sin(now * .03) * .03 : 0;
      for (const w of wheels) w.rotation.x -= S.v * dt * 2.3; fronts.forEach(pv => { pv.rotation.y = -S.yawv * .3; }); bars.rotation.y = -S.yawv * .3; rider.rotation.x = -cl(S.v / 40, 0, .25) + (S.air ? -.1 : 0);
      camera.fov += ((camera.aspect < .75 ? 68 : 54) + cl(S.v - 8, 0, 16) * .5 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
      const tp = new THREE.Vector3(S.x - fx * 7.2, S.y + 4.0 + cl(S.v / 24, 0, 1) * .5, S.z - fz * 7.2), tl = new THREE.Vector3(S.x + fx * 7, S.y + .6, S.z + fz * 7);
      const gc = ground(tp.x, tp.z) + 1.3; if (tp.y < gc) tp.y = gc;
      if (!cam.init) { cam.p.copy(tp); cam.l.copy(tl); cam.init = true; } cam.p.lerp(tp, 1 - Math.exp(-6 * dt)); cam.l.lerp(tl, 1 - Math.exp(-9 * dt));
      camera.position.copy(cam.p); if (S.shake > 0) { S.shake -= dt; camera.position.x += (Math.random() - .5) * S.shake * .5; camera.position.y += (Math.random() - .5) * S.shake * .4; } camera.lookAt(cam.l); if (import.meta.env && import.meta.env.DEV && window.__acam) { camera.position.set(S.x + window.__acam[0], S.y + window.__acam[1], S.z + window.__acam[2]); camera.lookAt(S.x, S.y + .8, S.z); }
      $('aT').textContent = S.t.toFixed(1) + ' s'; $('aV').textContent = Math.max(0, Math.round(S.v * 3.6)) + ' km/j'; $('aH').textContent = '⚠ ' + S.hits; $('aP').style.width = cl(-S.z / L * 100, 0, 100) + '%'; $('aSp').style.opacity = cl((S.v - 10) / 12, 0, .8);
      pads.forEach(p => { if (!p.used) p.m.material.opacity = 1; });
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);
    if (import.meta.env && import.meta.env.DEV) window.__atv = { S, finish, skipTo: z => { S.z = z; S.x = tcx(z); S.y = ground(S.x, z); S.vy = 0; gh0 = S.y; } };
  });
}

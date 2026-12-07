// "Halaman Masjid Muhammadi": a small 3D yard-sweeping sim. The player walks a chibi sweeper around the mosque forecourt with a finger
// (touch/drag = walk there, broom pushes leaves ahead of it), sorts LEAVES into the green bin and drags LITTER to the grey bin.
// Three rounds, telegraphed wind gusts and a "Tiup" blower power-up. Mosque backdrop follows the town model (cream walls, brown trim,
// red hip roof, tall minaret with white dome on the right, shorter gold-domed tower on the left). Light on phones: Lambert materials,
// no shadows, one instanced mesh for all leaves.
import * as THREE from 'three';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} try { Array.isArray(p) ? (p.length > 2 ? sfx.stamp() : sfx.slip()) : (p >= 20 ? sfx.coin() : sfx.tick(p)); } catch (e) {} };

// yard bounds (metres) and the two bins, front edge of the screen
const X0 = -8.2, X1 = 8.2, Z0 = -2.2, Z1 = 15.2;
const LEAF_BIN = { x: 5.6, z: 12.9, w: 3.2, d: 2.6 }, TRASH_BIN = { x: -5.6, z: 12.9, w: 2.8, d: 2.6 };
const ROUNDS = [{ lv: 20, lt: 2, gap: 8 }, { lv: 28, lt: 3, gap: 6.5 }, { lv: 36, lt: 4, gap: 5.2 }];
const LEAF_COLS = ['#C98A2B', '#E0A63A', '#8A5A1E', '#6FA33A', '#D8642E'];
const LITTER = [['can', '#C9CED6'], ['bag', '#F2F2F2'], ['bottle', '#5FB4E0'], ['box', '#B98B57'], ['can', '#E24B3B']];
const inRect = (b, x, z, pad = 0) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad;

function bx(parent, w, h, d, color, x, y, z, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {})));
  m.position.set(x, y, z); parent.add(m); return m;
}
function labelSprite(text, bg, fg, w = 3.2) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 248, 72, 18) : g.rect(4, 4, 248, 72); g.fill();
  g.fillStyle = fg; g.font = '800 40px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 44, 230);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); s.scale.set(w, w * 80 / 256, 1); s.renderOrder = 9; return s;
}

function buildMosque(scene) {
  const CREAM = '#F3EAD6', BROWN = '#6B3A24', TERRA = '#B5482C', WHITEH = '#F2EFE6', GOLD = '#D9A92E';
  const g = new THREE.Group(); g.scale.setScalar(.66); g.position.set(0, 0, -3.6); scene.add(g);
  const archShape = (w, h, sh) => { const s2 = new THREE.Shape(); s2.moveTo(-w / 2, 0); s2.lineTo(-w / 2, sh); s2.absarc(0, sh, w / 2, Math.PI, 0, true); s2.lineTo(w / 2, 0); s2.lineTo(-w / 2, 0); return s2; };
  const decal = (shape, color, px, py, pz, lift) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color })); m.position.set(px, py, pz + lift); g.add(m); };
  const arch = (cx, cy, cz, w, h, glass) => { const sh = h - w / 2; decal(archShape(w + .5, h + .25, sh), BROWN, cx, cy, cz, .03); decal(archShape(w, h, sh), glass || '#2B1F1A', cx, cy, cz, .06); };
  const dome = (r, color, px, py, pz, sy) => { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color })); d.scale.y = sy; d.position.set(px, py, pz); g.add(d); };
  // plinth, hall, cornice, balustrade, hip roof (front faces +z; the forecourt starts at z = zf)
  const zf = 8;
  bx(g, 27, 1.1, 16.4, BROWN, 0, .55, 0); bx(g, 26, 5.6, 16, CREAM, 0, 3.9, 0); bx(g, 26.6, .5, 16.6, BROWN, 0, 6.9, 0); bx(g, 26.8, .35, 16.8, '#E8DCC0', 0, 7.3, 0);
  for (let i = -12; i <= 12; i++) bx(g, .22, .5, .22, WHITEH, i * 1.04, 7.75, zf + .3); bx(g, 26.2, .12, .3, WHITEH, 0, 8.05, zf + .3);
  { const hg = new THREE.ConeGeometry(1, 1, 4, 1); hg.rotateY(Math.PI / 4); hg.scale(21 / 1.4142, 3.4, 12 / 1.4142); const hm = new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ color: TERRA })); hm.position.set(0, 7.5 + 1.7, -1.5); g.add(hm); }
  // openings: porch arch, stained-glass arch with gold bars, two tall windows, row of small arches
  arch(-5.2, 1.3, zf, 3.8, 4.2); arch(.6, 1.7, zf, 4.2, 4.6, '#4FA66A');
  for (let k = 0; k < 4; k++) bx(g, .1, 4.4, .06, '#F1D36B', .6 + (k - 1.5) * 1.05, 3.8, zf + .08);
  [4.8, 7.5].forEach(wx => { bx(g, 2, 3.6, .15, BROWN, wx, 3.5, zf + .02); bx(g, 1.7, 3.3, .18, '#F4F8FA', wx, 3.5, zf + .06); });
  for (let k = 0; k < 5; k++) arch(-9 + k * 4.4, 1.2, zf + .02, 1.9, 2.6);
  // towers: right tall with white dome, left shorter with gold bulb
  const tower = (cx, cz, tall) => {
    const T1 = 4.4; bx(g, T1 + .6, 1.1, T1 + .6, BROWN, cx, .6, cz); bx(g, T1, 7.7, T1, CREAM, cx, 4.4, cz); bx(g, T1 + 1, .4, T1 + 1, BROWN, cx, 8.4, cz);
    const l2 = tall ? 3.6 : 3.2; bx(g, l2, 3.2, l2, CREAM, cx, 10.2, cz); bx(g, l2 + .7, .3, l2 + .7, BROWN, cx, 12, cz);
    if (tall) { bx(g, 3, 3, 3, CREAM, cx, 13.6, cz); bx(g, 3.6, .3, 3.6, BROWN, cx, 15.2, cz); dome(1.55, WHITEH, cx, 15.35, cz, .95); const f = new THREE.Mesh(new THREE.CylinderGeometry(.04, .09, .9, 6), new THREE.MeshLambertMaterial({ color: GOLD })); f.position.set(cx, 17.2, cz); g.add(f); }
    else { bx(g, 2.6, 2.3, 2.6, CREAM, cx, 13.5, cz); bx(g, 3.2, .3, 3.2, BROWN, cx, 14.8, cz); dome(1.45, GOLD, cx, 15, cz, 1.15); dome(.55, GOLD, cx, 17.1, cz, 1.2); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; if (!(Math.abs(Math.sin(a)) < .5)) continue; for (const o of [-.8, .8]) arch(cx + o, 8.6, cz + (k ? -1 : 1) * l2 / 2, .8, 2.3); }
  };
  tower(10.5, zf - 2, true); tower(-10.5, zf - 2, false);
  return g;
}

function buildChar() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mt = (c) => new THREE.MeshLambertMaterial({ color: c });
  const fb = []; const torso = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, 1, 10), mt('#2E9D5B')); fb.push(torso); torso.position.y = .85; body.add(torso); // baju melayu
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(.34, .36, .5, 10), mt('#2F3A56')); legs.position.y = .25; body.add(legs); fb.push(legs);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.42, 14, 10), mt('#E3B48A')); head.position.y = 1.7; body.add(head); fb.push(head);
  const songkok = new THREE.Mesh(new THREE.CylinderGeometry(.34, .38, .32, 12), mt('#1F1F24')); songkok.position.y = 2.02; body.add(songkok); fb.push(songkok);
  for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 6), mt('#1B1B22')); eye.position.set(sx * .15, 1.72, .38); body.add(eye); fb.push(eye); }
  // arms reach forward to hold the broom; the broom swings from the shoulder pivot
  const pivot = new THREE.Group(); pivot.position.set(0, 1.15, .35); body.add(pivot);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.2, 6), mt('#8A5A1E')); handle.position.set(0, -.5, .7); handle.rotation.x = Math.PI / 2 - .85; pivot.add(handle);
  const head2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, .12, .5), mt('#D9B24A')); head2.position.set(0, -1.18, 1.45); head2.rotation.x = .12; pivot.add(head2);
  for (const sx of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .8, 6), mt('#2E9D5B')); arm.position.set(sx * .36, 0, .3); arm.rotation.x = Math.PI / 2 - .5; pivot.add(arm); fb.push(arm); }
  root.userData = { body, pivot, fb }; return root;
}

function leafBinMesh(parent) {
  const g = new THREE.Group(); g.position.set(LEAF_BIN.x, 0, LEAF_BIN.z); parent.add(g);
  bx(g, LEAF_BIN.w, 1.5, LEAF_BIN.d, '#2F7D4F', 0, .75, 0); bx(g, LEAF_BIN.w + .3, .25, LEAF_BIN.d + .3, '#4FA574', 0, 1.55, 0); bx(g, LEAF_BIN.w - .8, .1, LEAF_BIN.d - .8, '#1B3B2A', 0, 1.69, 0);
  return g;
}
function trashBinMesh(parent) {
  const g = new THREE.Group(); g.position.set(TRASH_BIN.x, 0, TRASH_BIN.z); parent.add(g);
  bx(g, TRASH_BIN.w, 1.5, TRASH_BIN.d, '#4F5B74', 0, .75, 0); bx(g, TRASH_BIN.w + .3, .25, TRASH_BIN.d + .3, '#7C89A6', 0, 1.55, 0); bx(g, TRASH_BIN.w - .8, .1, TRASH_BIN.d - .8, '#20242F', 0, 1.69, 0);
  return g;
}
function litterMesh(kind, color) {
  const m = new THREE.MeshLambertMaterial({ color }); let o;
  if (kind === 'can') o = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .5, 10), m);
  else if (kind === 'bottle') { o = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .8, 10), m); }
  else if (kind === 'bag') o = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .55), m);
  else o = new THREE.Mesh(new THREE.BoxGeometry(.6, .5, .6), m);
  const g = new THREE.Group(); const h = (o.geometry.parameters.height || .5); o.position.y = h / 2; g.add(o); g.userData.h = h; return g;
}
function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#D9C9A6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#CDBB95'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.strokeStyle = 'rgba(90,70,40,.35)'; g.lineWidth = 3; g.strokeRect(1, 1, 126, 126); g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(9, 9); tex.anisotropy = 4; return tex;
}

export function startSapu3D(ctx) {
  const { stage, hud, win, lose } = ctx;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor('#9FD3F0');
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; stage.append(cv);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#9FD3F0', 60, 140);
  const cam = new THREE.PerspectiveCamera(38, 1, .5, 220);
  scene.add(new THREE.HemisphereLight('#FFF4DC', '#7A8A5A', 1.05)); const sun = new THREE.DirectionalLight('#FFE7B8', 1.2); sun.position.set(-14, 26, 18); scene.add(sun);

  // ground: grass all round, tiled forecourt, a low front wall behind the bins
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({ color: '#6FB24F' })); grass.rotation.x = -Math.PI / 2; grass.position.y = -.03; scene.add(grass);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + 1.6, Z1 - Z0 + .6), new THREE.MeshLambertMaterial({ map: tileTexture() })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (Z0 + Z1) / 2); scene.add(floor);
  bx(scene, X1 - X0 + 2.4, .25, .5, '#6B3A24', 0, .12, Z1 + .5); bx(scene, .5, .25, Z1 - Z0 + 1, '#6B3A24', X0 - .9, .12, (Z0 + Z1) / 2); bx(scene, .5, .25, Z1 - Z0 + 1, '#6B3A24', X1 + .9, .12, (Z0 + Z1) / 2);
  buildMosque(scene);
  const leafBin = leafBinMesh(scene), trashBin = trashBinMesh(scene);
  const lbl1 = labelSprite(T_('TONG DAUN'), '#2F7D4F', '#FFF7E6'); lbl1.position.set(LEAF_BIN.x, 3.2, LEAF_BIN.z); scene.add(lbl1);
  const lbl2 = labelSprite(T_('SAMPAH'), '#4F5B74', '#FFF7E6', 2.8); lbl2.position.set(TRASH_BIN.x, 3.2, TRASH_BIN.z); scene.add(lbl2);
  // two trees at the sides that the leaves "come from", and planters under the mosque
  const trees = [-1, 1].map(sd => { const g = new THREE.Group(); g.position.set(sd * 9.6, 0, 5.5); scene.add(g); bx(g, .55, 3.4, .55, '#7A5030', 0, 1.7, 0); const cn = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), new THREE.MeshLambertMaterial({ color: '#4E9A3F', flatShading: true })); cn.position.y = 4.4; cn.scale.y = .8; g.add(cn); return { g, cn, sd }; });
  [-6, -2, 2, 6].forEach(px => bx(scene, 2.2, .5, .8, '#4C9A52', px, .25, 4.6));

  // player
  const me = buildChar(); scene.add(me);
  // the player's own avatar replaces the plain placeholder once its model has loaded; the placeholder stays if that fails
  let rig = null, rigAct = '';
  const lookOpt = ctx.opts && ctx.opts.look;
  if (lookOpt) import('./chibi.js').then(async CB => {
    const c = await (ctx.opts.danial ? CB.buildDanial() : CB.buildChibi(lookOpt)); if (dead) return;
    const mg = new THREE.Group(); c.root.rotation.y = 0; mg.add(c.root); mg.scale.setScalar(CB.CHIBI_SCALE[ctx.opts.danial ? 'kk' : lookOpt.style] * .78);
    me.userData.body.add(mg); me.userData.fb.forEach(o => { o.visible = false; }); rig = c.rig; try { rig.play('Idle', .1); rigAct = 'Idle'; } catch (e) { rig = null; }
  }).catch(e => console.warn('[merayap] sapu avatar failed, keeping the placeholder', e)); const P = { x: 0, z: 8.5, a: Math.PI, tx: null, tz: null, walk: 0, vx: 0, vz: 0, fx: 0, fz: 1 }; me.position.set(P.x, 0, P.z);

  // leaves: one instanced mesh
  const MAXL = 80, lg = new THREE.PlaneGeometry(.78, .42); lg.rotateX(-Math.PI / 2);
  const im = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), MAXL); im.frustumCulled = false; im.count = 0; scene.add(im);
  const leaves = [], litter = [], dummy = new THREE.Object3D(), col = new THREE.Color();
  const mkLeaf = (x, z) => leaves.push({ x, z, vx: 0, vz: 0, a: rnd(0, 6.28), y: .04 + Math.random() * .02, c: pick(LEAF_COLS), in: false, pop: 0 });
  const mkLitter = (x, z) => { const [kind, color] = pick(LITTER), m = litterMesh(kind, color); m.position.set(x, 0, z); m.rotation.y = rnd(0, 6.28); scene.add(m); litter.push({ m, x, z, in: false, pop: 0, drag: false }); };

  // overlay (DOM) for banner / wind warning / blower meter
  const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3;font-family:"Baloo 2",system-ui,sans-serif;color:#FFF7E6;font-weight:800';
  ov.innerHTML = '<div class="sp3-bn" style="position:absolute;left:0;right:0;top:36%;text-align:center;font-size:36px;background:rgba(10,16,48,.7);padding:10px 0;opacity:0"></div><div class="sp3-wind" style="position:absolute;left:0;right:0;top:12px;text-align:center;font-size:28px;color:#FF6A5E;text-shadow:0 2px 0 rgba(0,0,0,.35);opacity:0"><b>ANGIN</b> <i style="font-style:normal"></i></div><div style="position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;font-size:13px"><div style="width:120px;height:12px;background:rgba(0,0,0,.35);border-radius:6px;overflow:hidden"><i class="sp3-m" style="display:block;height:100%;width:0;background:#7AE2FF"></i></div><span>TIUP</span></div><div class="sp3-hint" style="position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:15px;opacity:.9;text-shadow:0 1px 0 rgba(0,0,0,.5)">Seret jari di halaman untuk berjalan dan menyapu</div>';
  stage.append(ov); const bn = ov.querySelector('.sp3-bn'), wdEl = ov.querySelector('.sp3-wind'), wdArrow = wdEl.querySelector('i'), meterEl = ov.querySelector('.sp3-m'), hintEl = ov.querySelector('.sp3-hint');
  const bt = document.createElement('button'); bt.className = 'sp-tiup'; bt.hidden = true; bt.textContent = '💨 Tiup!'; stage.append(bt);

  let dead = false, left = 95, round = 0, wind = 6, gust = 0, gustDir = 1, banner = 0, extra = 0, meter = 0, comboT = 0, tiup = 0, time = 0, W = 0, H = 0, hintT = 7;
  const startRound = () => {
    const R = ROUNDS[round]; extra = 0; leaves.length = 0; litter.forEach(t => scene.remove(t.m)); litter.length = 0;
    for (let i = 0; i < R.lv; i++) mkLeaf(rnd(X0 + 1, X1 - 1), rnd(Z0 + 1, 10.5));
    for (let i = 0; i < R.lt; i++) { let x, z; do { x = rnd(X0 + 2, X1 - 2); z = rnd(Z0 + 2, 10); } while (Math.hypot(x - P.x, z - P.z) < 2.5); mkLitter(x, z); }
    wind = R.gap; banner = 1.5; bn.textContent = 'Pusingan ' + (round + 1) + '/3';
  };
  startRound();
  bt.onclick = () => { if (meter < 5 || dead) return; meter = 0; tiup = .9; buzz([20, 30, 40]); };

  // camera fit: the whole forecourt (and the mosque front) must fit the portrait width; wider screens get closer
  const fit = () => {
    const w = stage.clientWidth || 360, h = stage.clientHeight || 600; if (w === W && h === H) return; W = w; H = h;
    renderer.setSize(W, H, false); cam.aspect = W / H;
    const tanH = Math.tan(cam.fov * Math.PI / 360), need = Math.max(18.6, 22 * (W / H)), dW = need / (2 * tanH * cam.aspect);
    const dH = 23 / (2 * tanH); const d = Math.max(dW, Math.min(dH, dW * 1.6));
    const tgt = new THREE.Vector3(0, 2.2, 5.2), el = 42 * Math.PI / 180; cam.position.set(0, tgt.y + Math.sin(el) * d, tgt.z + Math.cos(el) * d); cam.lookAt(tgt); cam.updateProjectionMatrix();
  };

  // pointer -> ground
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const ground = e => { const r = cv.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null; };
  let grab = null, down = false;
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId); const g = ground(e); if (!g) return; down = true; hintT = 0; hintEl.style.opacity = 0; grab = null;
    let best = 1.6; for (const t of litter) { if (t.in) continue; const d = Math.hypot(t.x - g.x, t.z - g.z); if (d < best) { best = d; grab = t; } }
    if (grab) { grab.drag = true; buzz(10); } else { P.tx = g.x; P.tz = g.z; }
  };
  cv.onpointermove = e => { if (!down) return; const g = ground(e); if (!g) return; if (grab) { grab.x = Math.max(X0, Math.min(X1, g.x)); grab.z = Math.max(Z0, Math.min(Z1 + .5, g.z)); } else { P.tx = g.x; P.tz = g.z; } };
  const up = () => { down = false; if (grab) { grab.drag = false; if (inRect(TRASH_BIN, grab.x, grab.z, .5)) { grab.in = true; buzz(20); } grab = null; } P.tx = null; P.tz = null; };
  cv.onpointerup = cv.onpointercancel = up;

  const loop = dt => {
    if (dead) return; left -= dt; time += dt; fit(); if (banner > 0) banner -= dt; comboT -= dt; if (comboT <= 0 && meter > 0) meter = Math.max(0, meter - dt * .6);
    const R = ROUNDS[round];
    // wind: telegraphed 1.4 s before it hits
    wind -= dt; if (wind <= 1.4 && gust <= 0) { gust = 1.4; gustDir = Math.random() < .5 ? -1 : 1; }
    if (gust > 0) {
      gust -= dt; trees.forEach(tr => { tr.cn.rotation.z = Math.sin(time * 18) * .12 * (1 - gust / 1.4 + .3); });
      if (gust <= 0) { wind = R.gap; leaves.forEach(l => { if (!l.in) { l.vx += gustDir * rnd(5, 9); l.vz += rnd(-2.5, 2.5); } }); if (extra < 6) for (let i = 0; i < 2 && leaves.length < MAXL; i++) { mkLeaf(gustDir > 0 ? -9 + rnd(0, 1.5) : 9 - rnd(0, 1.5), rnd(Z0 + 1, 9)); extra++; } trees.forEach(tr => { tr.cn.rotation.z = 0; }); }
    }
    // player walks toward the finger; the broom zone sits ahead of the body
    let moving = false, sp = 0;
    if (P.tx != null) { const dx = P.tx - P.x, dz = P.tz - P.z, d = Math.hypot(dx, dz); if (d > .35) { sp = Math.min(8.5, d * 6); P.fx = dx / d; P.fz = dz / d; P.vx = P.fx * sp; P.vz = P.fz * sp; moving = true; } }
    if (!moving) { P.vx *= .6; P.vz *= .6; } else { P.x += P.vx * dt; P.z += P.vz * dt; }
    P.x = Math.max(X0 + .4, Math.min(X1 - .4, P.x)); P.z = Math.max(Z0 + .4, Math.min(Z1 - .4, P.z));
    for (const b of [LEAF_BIN, TRASH_BIN]) if (inRect(b, P.x, P.z, .6)) { P.z = b.z - b.d / 2 - .6; } // bins are solid
    const ta = Math.atan2(P.fx, P.fz); let da = ta - P.a; da = Math.atan2(Math.sin(da), Math.cos(da)); P.a += da * Math.min(1, dt * 12);
    me.position.set(P.x, Math.abs(Math.sin(P.walk)) * (moving ? .08 : 0), P.z); me.rotation.y = P.a; P.walk += dt * (moving ? 14 : 0);
    if (rig) { const want = moving ? 'Walk' : 'Idle'; if (want !== rigAct) { try { rig.play(want, .12); rigAct = want; } catch (e) {} } rig.mixer.update(dt); }
    me.userData.pivot.rotation.z = moving ? Math.sin(P.walk) * .35 : 0; me.userData.body.rotation.z = moving ? Math.sin(P.walk) * .04 : 0;
    const bcx = P.x + Math.sin(P.a) * 1.75, bcz = P.z + Math.cos(P.a) * 1.75, BR = 1.55;
    // blower: leaves fly to the green bin
    if (tiup > 0) { tiup -= dt; for (const l of leaves) if (!l.in) { const dx = LEAF_BIN.x - l.x, dz = LEAF_BIN.z - l.z, d = Math.hypot(dx, dz) || 1; l.vx += dx / d * 28 * dt; l.vz += dz / d * 28 * dt; } }
    for (const l of leaves) {
      if (l.in) { l.pop += dt; continue; }
      if (moving) { const dx = l.x - bcx, dz = l.z - bcz, d = Math.hypot(dx, dz); if (d < BR) { const f = 1 - d / BR, k = Math.min(1, dt * 14 * (.4 + f)); l.vx += (P.fx * sp * 1.15 + dx / (d || 1) * 1.5 - l.vx) * k; l.vz += (P.fz * sp * 1.15 + dz / (d || 1) * 1.5 - l.vz) * k; l.a += f * dt * 8; } }
      l.x += l.vx * dt; l.z += l.vz * dt; const fr = Math.pow(.04, dt); l.vx *= fr; l.vz *= fr;
      if (l.x < X0) { l.x = X0; l.vx = Math.abs(l.vx) * .5; } if (l.x > X1) { l.x = X1; l.vx = -Math.abs(l.vx) * .5; } if (l.z < Z0) { l.z = Z0; l.vz = Math.abs(l.vz) * .5; } if (l.z > Z1) { l.z = Z1; l.vz = -Math.abs(l.vz) * .5; }
      if (inRect(TRASH_BIN, l.x, l.z)) { l.z = TRASH_BIN.z - TRASH_BIN.d / 2 - .05; l.vz = -Math.abs(l.vz) * .6 - 1; } // the litter bin does not take leaves
      if (inRect(LEAF_BIN, l.x, l.z)) { l.in = true; buzz(12); if (comboT > 0) meter = Math.min(5, meter + 1); else meter = Math.max(meter, 1); comboT = 1.6; }
    }
    for (const t of litter) { if (t.in) { t.pop += dt; t.m.position.y = 1.6 - t.pop * 4; t.m.scale.setScalar(Math.max(0, 1 - t.pop * 2.4)); if (t.pop > .5) t.m.visible = false; } else { t.m.position.set(t.x, t.drag ? .9 : 0, t.z); } }
    const leavesLeft = leaves.filter(l => !l.in).length, litterLeft = litter.filter(t => !t.in).length;
    if (!leavesLeft && !litterLeft && banner <= 0) { round++; if (round >= ROUNDS.length) { dead = true; win(left > 25 ? 30 : 0); return; } startRound(); }
    bt.hidden = meter < 5;
    // draw
    im.count = leaves.length;
    leaves.forEach((l, i) => { const s = l.in ? Math.max(0, 1 - l.pop * 2.4) : 1; dummy.position.set(l.x, l.in ? 1.7 - l.pop * 3 : l.y, l.z); dummy.rotation.set(0, l.a, 0); dummy.scale.set(s, s, s); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, col.set(l.c)); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    meterEl.style.width = (meter / 5 * 100) + '%'; meterEl.style.background = meter >= 5 ? '#FFC93C' : '#7AE2FF';
    bn.style.opacity = banner > 0 ? Math.min(1, banner * 2) : 0; wdEl.style.opacity = gust > 0 ? .55 + .4 * Math.sin(gust * 16) : 0; if (gust > 0) wdArrow.textContent = gustDir > 0 ? '➡➡' : '⬅⬅';
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) hintEl.style.opacity = 0; }
    hud.textContent = '🍂 ' + (leavesLeft + litterLeft) + ' · ' + (round + 1) + '/3 · ' + Math.ceil(Math.max(0, left)) + 's';
    renderer.render(scene, cam);
    if (left <= 0) { dead = true; lose('Masa habis. Halaman masih kotor!'); }
  };
  return {
    loop, stop() { dead = true; try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} cv.remove(); ov.remove(); bt.remove(); },
    // test hook
    _dbg: { P, leaves, litter, get round() { return round; }, scene, cam, renderer },
  };
}

// "Halaman Masjid Muhammadi": a small 3D yard-sweeping sim. The player walks a chibi sweeper around the mosque forecourt with a finger
// (touch/drag = walk there, broom pushes leaves ahead of it), sorts LEAVES into the green bin and drags LITTER to the grey bin.
// Three rounds, telegraphed wind gusts and a "Tiup" blower power-up. Mosque backdrop follows the town model (cream walls, brown trim,
// red hip roof, tall minaret with white dome on the right, shorter gold-domed tower on the left). Light on phones: Lambert materials,
// no shadows, one instanced mesh for all leaves.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} try { Array.isArray(p) ? (p.length > 2 ? sfx.stamp() : sfx.slip()) : (p >= 20 ? sfx.coin() : sfx.tick(p)); } catch (e) {} };

// yard bounds (metres) and the two bins, front edge of the screen
const X0 = -8.2, X1 = 8.2, Z0 = 4.4, Z1 = 15.2; // Z0 is the north limit of everything that moves: the mosque plinth ends at z 3.1 and the planters sit against it
const LM = .9, LX0 = X0 + LM, LX1 = X1 - LM, LZ0 = Z0 + LM, LZ1 = Z1 - LM; // leaves stop this far from the walls so the broom can always get behind them: a leaf pinned in a corner could never be swept out
const FZ0 = 2.8; // the tiled forecourt itself starts at the plinth
const LEAF_ZMAX = 11.4; // leaves stay in front of the bins (the player cannot walk behind them)
const LEAF_BIN = { x: 5.6, z: 12.5, w: 3.2, d: 1.8 }, TRASH_BIN = { x: -5.6, z: 12.5, w: 2.8, d: 1.8 }; // front (north) edge of both stays at z 11.6
const ROUNDS = [{ lv: 20, lt: 5, gap: 8 }, { lv: 28, lt: 7, gap: 6.5 }, { lv: 36, lt: 9, gap: 5.2 }];
const LEAF_COLS = ['#FFFFFF', '#FFE0A6', '#E9BE7C', '#E2EBA6', '#FFB594']; // light tints: they multiply the maple-leaf texture
const LITTER = [['tin1', '#A8714C'], ['soda1', '#2E63B8'], ['soda2', '#43A85F'], ['soda3', '#B9C0CA'], ['bag', '#F2F2F2'], ['bottle', '#5FB4E0'], ['box', '#B98B57']]; // tin/soda kinds use cans.glb (colours baked in); the colour here is only for the fallback shape
const BASE = () => (import.meta.env && import.meta.env.BASE_URL) || '/';
let leafGeoP = null, cansP = null; const canWait = [];
const loadLeafGeo = () => (leafGeoP ||= new GLTFLoader().loadAsync(`${BASE()}models/props/leaf.glb`).then(g => { let out = null; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh && !out) { out = { geo: o.geometry.clone().applyMatrix4(o.matrixWorld), map: o.material.map }; } }); return out; }));
let cans = null; // name -> mesh once cans.glb has loaded
const loadCans = () => (cansP ||= new GLTFLoader().loadAsync(`${BASE()}models/props/cans.glb`).then(g => { cans = {}; g.scene.traverse(o => { if (o.isMesh) cans[o.name] = o; }); canWait.splice(0).forEach(fn => fn()); }).catch(e => console.warn('[merayap] cans model failed, keeping simple shapes', e)));
function canMesh(kind) { const src = cans[kind]; const m = new THREE.Mesh(src.geometry, new THREE.MeshLambertMaterial({ vertexColors: true })); m.material.side = THREE.DoubleSide; m.scale.setScalar(1.4); return m; }
let litterLearned = false; try { litterLearned = localStorage.getItem('sapu_lit') === '1'; } catch (e) {} // once a player has binned litter, the finger-drag tutorial stays away
const learnLitter = () => { litterLearned = true; try { localStorage.setItem('sapu_lit', '1'); } catch (e) {} };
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
  const CREAM = '#F3EAD6', BROWN = '#6B3A24', TERRA = '#B5482C', TERRA2 = '#9A3A22', WHITEH = '#F2EFE6', GOLD = '#D9A92E', DARK = '#2B1F1A', STONE = '#D8CDB4';
  const g = new THREE.Group(); g.scale.setScalar(.56); g.position.set(0, 0, -2.8); scene.add(g);
  const L = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})), B = (c) => new THREE.MeshBasicMaterial({ color: c });
  const arc = (p, cx, y0, w, h) => { const r = w / 2; p.moveTo(cx - r, y0); p.lineTo(cx - r, y0 + h - r); p.absarc(cx, y0 + h - r, r, Math.PI, 0, true); p.lineTo(cx + r, y0); p.lineTo(cx - r, y0); return p; };
  const mesh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const zf = 8; // front face of the hall (the forecourt starts here)
  // openings in the hall front: x centre, bottom (above the wall base), width, height, pane colour
  const OPEN = [[-5.2, .25, 3.8, 4.2, DARK], [.6, .6, 4.2, 4.6, '#4FA66A'], [4.8, 1.0, 1.8, 3.4, '#BFD9E6'], [7.5, 1.0, 1.8, 3.4, '#BFD9E6'], ...[-11.4, -9.2, 9.9, 11.7].map(x => [x, .25, 1.6, 2.6, DARK])];
  // plinth and steps
  mesh(new THREE.BoxGeometry(27.6, 1.1, 17), L(BROWN), 0, .55, .2); mesh(new THREE.BoxGeometry(28.4, .4, 18.2), L(STONE), 0, .2, .6); mesh(new THREE.BoxGeometry(29.2, .22, 19.2), L('#BFB398'), 0, .11, 1);
  // front wall with real arched openings cut through it, so shadows and depth read from the camera
  const wall = new THREE.Shape(); wall.moveTo(-13, 0); wall.lineTo(13, 0); wall.lineTo(13, 5.6); wall.lineTo(-13, 5.6); wall.lineTo(-13, 0);
  OPEN.forEach(([cx, y0, w, h]) => wall.holes.push(arc(new THREE.Path(), cx, y0, w, h)));
  const wg = new THREE.ExtrudeGeometry(wall, { depth: .7, bevelEnabled: false }); const fw = mesh(wg, L(CREAM), 0, 1.1, zf - .7);
  mesh(new THREE.BoxGeometry(26, 5.6, 15.3), L(CREAM), 0, 3.9, zf - .7 - 7.65); // rest of the hall behind the front wall
  mesh(new THREE.BoxGeometry(25.6, 5.4, .1), B(DARK), 0, 3.9, zf - .62); // dark interior seen through the openings
  OPEN.forEach(([cx, y0, w, h, pane], i) => {
    const sh = new THREE.Shape(); arc(sh, cx, y0, w, h); mesh(new THREE.ShapeGeometry(sh), B(pane), 0, 1.1, zf - .55);
    const fr = arc(new THREE.Shape(), cx, y0 - .05, w + .55, h + .3); fr.holes.push(arc(new THREE.Path(), cx, y0, w, h)); // brown frame around each opening
    mesh(new THREE.ExtrudeGeometry(fr, { depth: .16, bevelEnabled: false }), L(BROWN), 0, 1.1, zf + .0);
    if (pane === '#4FA66A') for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(.1, h - .4, .06), B('#F1D36B'), cx + (k - 1.5) * 1.05, 1.1 + y0 + (h - .4) / 2, zf - .45);
    if (pane === '#BFD9E6') { mesh(new THREE.BoxGeometry(.09, h - w / 2, .08), L(BROWN), cx, 1.1 + y0 + (h - w / 2) / 2, zf - .4); mesh(new THREE.BoxGeometry(w, .09, .08), L(BROWN), cx, 1.1 + y0 + h * .45, zf - .4); }
  });
  // cornice, dentils, balustrade
  mesh(new THREE.BoxGeometry(26.8, .5, 16.8), L(BROWN), 0, 7.0, 0); mesh(new THREE.BoxGeometry(27.2, .35, 17.2), L('#E8DCC0'), 0, 7.4, 0);
  for (let i = -12; i <= 12; i++) mesh(new THREE.BoxGeometry(.2, .55, .2), L(WHITEH), i * 1.04, 7.85, zf + .35); mesh(new THREE.BoxGeometry(26.4, .12, .3), L(WHITEH), 0, 8.15, zf + .35);
  // two-tier hip roof with a clerestory band, built with real ridges
  const hip = (w, d, h, rl, color, y, z) => { const x0 = w / 2, z0 = d / 2, r = rl / 2, v = [[-x0, 0, z0], [x0, 0, z0], [x0, 0, -z0], [-x0, 0, -z0], [-r, h, 0], [r, h, 0]], f = [[0, 1, 5], [0, 5, 4], [1, 2, 5], [2, 3, 4], [2, 4, 5], [3, 0, 4]], pos = []; f.forEach(t => t.forEach(i => pos.push(...v[i])));
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); return mesh(ge, L(color, { flatShading: true }), 0, y, z); };
  mesh(new THREE.BoxGeometry(27.8, .3, 17.8), L(BROWN), 0, 7.7, 0); hip(27.4, 17.4, 3.1, 14, TERRA, 7.85, 0);
  mesh(new THREE.BoxGeometry(15, 2.2, 7.6), L(CREAM), 0, 11.4, 0); mesh(new THREE.BoxGeometry(15.6, .3, 8.2), L(BROWN), 0, 12.6, 0); mesh(new THREE.BoxGeometry(15.6, .3, 8.2), L(BROWN), 0, 10.3, 0);
  for (let k = -3; k <= 3; k++) { const sh = new THREE.Shape(); arc(sh, 0, 0, 1.2, 1.5); mesh(new THREE.ShapeGeometry(sh), B(DARK), k * 2, 10.8, 3.83); }
  hip(15.2, 8.0, 2.8, 7.4, TERRA2, 12.7, 0);
  { const f = mesh(new THREE.CylinderGeometry(.05, .09, 1.1, 6), L(GOLD), 0, 16.1, 0); f.userData.k = 'finial'; }
  // entrance porch over the left arch: two pillars, flat slab, little hip roof, steps
  [-7.3, -3.1].forEach(px => { mesh(new THREE.BoxGeometry(.6, 4.6, .6), L(CREAM), px, 3.4, zf + 2.3); mesh(new THREE.BoxGeometry(.8, .3, .8), L(BROWN), px, 1.25, zf + 2.3); mesh(new THREE.BoxGeometry(.8, .3, .8), L(BROWN), px, 5.85, zf + 2.3); });
  mesh(new THREE.BoxGeometry(5.6, .4, 3), L(BROWN), -5.2, 6.15, zf + 1.4); hip(5.4, 2.8, .8, 2, TERRA, 6.35, zf + 1.4);
  for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(5.2 + k * .5, .22, .7), L(STONE), -5.2, .45 - k * .1, zf + 1.7 + k * .6 - .3);
  // minarets: octagonal shafts with balconies, arched slits, white onion dome (right) and gold bulb (left)
  const tower = (cx, cz, tall) => {
    const T = new THREE.Group(); T.position.set(cx, 0, cz); g.add(T); const t = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; T.add(m); return m; };
    t(new THREE.BoxGeometry(4.2, 1.1, 4.2), L(BROWN), .55); const sh = t(new THREE.CylinderGeometry(1.55, 1.8, 7.4, 8), L(CREAM), 4.8); sh.rotation.y = Math.PI / 8;
    t(new THREE.CylinderGeometry(1.95, 1.95, .35, 8), L(BROWN), 8.7).rotation.y = Math.PI / 8; t(new THREE.CylinderGeometry(2.35, 2.1, .3, 8), L(BROWN), 9.05).rotation.y = Math.PI / 8;
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const p = t(new THREE.BoxGeometry(.18, .6, .18), L(WHITEH), 9.5); p.position.x = Math.sin(a) * 2.2; p.position.z = Math.cos(a) * 2.2; }
    const apo = 1.8 * Math.cos(Math.PI / 8); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; for (const yy of [2.6, 5.6]) { const s2 = new THREE.Shape(); arc(s2, 0, 0, .8, 1.9); const m = new THREE.Mesh(new THREE.ShapeGeometry(s2), B(DARK)); m.position.set(Math.sin(a) * (apo - (yy > 4 ? .1 : 0) + .03), yy - .5, Math.cos(a) * (apo - (yy > 4 ? .1 : 0) + .03)); m.rotation.y = a; T.add(m); } }
    const l2 = t(new THREE.CylinderGeometry(1.3, 1.3, 3, 8), L(CREAM), 11.1); l2.rotation.y = Math.PI / 8;
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, s2 = new THREE.Shape(); arc(s2, 0, 0, .7, 1.5); const m = new THREE.Mesh(new THREE.ShapeGeometry(s2), B(DARK)); m.position.set(Math.sin(a) * 1.22, 10.3, Math.cos(a) * 1.22); m.rotation.y = a; T.add(m); }
    t(new THREE.CylinderGeometry(1.7, 1.5, .3, 8), L(BROWN), 12.75).rotation.y = Math.PI / 8;
    if (tall) { t(new THREE.CylinderGeometry(1.0, 1.1, 1.6, 8), L(CREAM), 13.7); const d = t(new THREE.SphereGeometry(1.45, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), L(WHITEH), 14.5); d.scale.y = 1.15; t(new THREE.ConeGeometry(.22, .9, 8), L(GOLD), 17); t(new THREE.SphereGeometry(.2, 8, 6), L(GOLD), 16.3); }
    else { t(new THREE.CylinderGeometry(.9, 1.0, 1.2, 8), L(CREAM), 13.5); const d = t(new THREE.SphereGeometry(1.35, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), L(GOLD, { emissive: '#3A2A08' }), 14.1); d.scale.y = 1.3; t(new THREE.SphereGeometry(.5, 10, 8), L(GOLD), 16); t(new THREE.ConeGeometry(.16, .8, 6), L(GOLD), 16.8); }
  };
  tower(13.4, zf - .6, true); tower(-13.4, zf - .6, false);
  // corner pinnacles on the roof edge
  [[-12.2, zf - .4], [12.2, zf - .4], [-12.2, -zf + .4], [12.2, -zf + .4]].forEach(([px, pz]) => { mesh(new THREE.CylinderGeometry(.5, .6, 1.1, 8), L(CREAM), px, 8.4, pz); const d = mesh(new THREE.SphereGeometry(.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), L(WHITEH), px, 8.95, pz); d.scale.y = 1.2; });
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
  // the real broom model (public/models/props/broom.glb, origin at the bristle tip, +y along the handle) replaces the two primitives once loaded
  loadBroom().then(src => { const b = src.clone(true); b.position.set(0, -1.25, 1.55); b.rotation.x = -.698; b.scale.set(1.9, .82, 1.9); b.traverse(o => { if (o.isMesh) o.material = new THREE.MeshLambertMaterial({ vertexColors: true }); }); pivot.remove(handle, head2); pivot.add(b); }).catch(e => console.warn('[merayap] broom model failed, keeping the primitive broom', e));
  for (const sx of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .8, 6), mt('#2E9D5B')); arm.position.set(sx * .36, 0, .3); arm.rotation.x = Math.PI / 2 - .5; pivot.add(arm); fb.push(arm); }
  root.userData = { body, pivot, fb }; return root;
}

// Bins: a simple box version shows at once; the real dumpster model (public/models/props/dumpster.glb, 2 m long) replaces it when it has loaded.
let broomP = null;
const loadBroom = () => (broomP ||= new GLTFLoader().loadAsync(`${(import.meta.env && import.meta.env.BASE_URL) || '/'}models/props/broom.glb`).then(g => g.scene));
let dumpsterP = null;
const loadDumpster = () => (dumpsterP ||= new GLTFLoader().loadAsync(`${(import.meta.env && import.meta.env.BASE_URL) || '/'}models/props/dumpster.glb`).then(g => g.scene));
function binMesh(parent, B, body, lid, rim) {
  const g = new THREE.Group(); g.position.set(B.x, 0, B.z); parent.add(g);
  bx(g, B.w, 1.5, B.d, body, 0, .75, 0); bx(g, B.w + .3, .25, B.d + .3, lid, 0, 1.55, 0); bx(g, B.w - .8, .1, B.d - .8, rim, 0, 1.69, 0);
  loadDumpster().then(src => {
    const m = src.clone(true), k = B.w / 2; // model is 2 m long (x), 1.14 m high
    m.scale.setScalar(k); m.position.set(0, 0, 0);
    const mats = {}; m.traverse(o => { if (!o.isMesh) return; const kind = o.name; o.material = (mats[kind] ||= new THREE.MeshLambertMaterial({ color: kind === 'wheel' ? '#1B1B1F' : kind === 'lid' ? lid : body })); });
    [...g.children].forEach(c => g.remove(c)); g.add(m);
  }).catch(e => console.warn('[merayap] dumpster model failed, keeping the box bin', e));
  return g;
}
const leafBinMesh = parent => binMesh(parent, LEAF_BIN, '#2F7D4F', '#4FA574', '#1B3B2A');
const trashBinMesh = parent => binMesh(parent, TRASH_BIN, '#4F5B74', '#7C89A6', '#20242F');
function litterMesh(kind, color) {
  const m = new THREE.MeshLambertMaterial({ color }); let o;
  if (/^(tin|soda)/.test(kind)) { // real can model; a plain cylinder stands in until it has loaded
    const g = new THREE.Group(); g.userData.h = .5; const put = () => { [...g.children].forEach(c => g.remove(c)); if (cans && cans[kind]) g.add(canMesh(kind)); }; 
    if (cans) put(); else { const f = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .5, 10), m); f.position.y = .25; g.add(f); canWait.push(put); }
    return g;
  }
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
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + 1.6, Z1 - FZ0 + .6), new THREE.MeshLambertMaterial({ map: tileTexture() })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (FZ0 + Z1) / 2); scene.add(floor);
  bx(scene, X1 - X0 + 2.4, .25, .5, '#6B3A24', 0, .12, Z1 + .5); bx(scene, .5, .25, Z1 - FZ0 + 1, '#6B3A24', X0 - .9, .12, (FZ0 + Z1) / 2); bx(scene, .5, .25, Z1 - FZ0 + 1, '#6B3A24', X1 + .9, .12, (FZ0 + Z1) / 2);
  buildMosque(scene);
  const leafBin = leafBinMesh(scene), trashBin = trashBinMesh(scene);
  const lbl1 = labelSprite(T_('TONG DAUN'), '#2F7D4F', '#FFF7E6'); lbl1.position.set(LEAF_BIN.x, 3.2, LEAF_BIN.z); scene.add(lbl1);
  const lbl2 = labelSprite(T_('SAMPAH'), '#4F5B74', '#FFF7E6', 2.8); lbl2.position.set(TRASH_BIN.x, 3.2, TRASH_BIN.z); scene.add(lbl2);
  // two trees at the sides that the leaves "come from", and planters under the mosque
  const trees = [-1, 1].map(sd => { const g = new THREE.Group(); g.position.set(sd * 9.6, 0, 5.5); scene.add(g); bx(g, .55, 3.4, .55, '#7A5030', 0, 1.7, 0); const cn = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), new THREE.MeshLambertMaterial({ color: '#4E9A3F', flatShading: true })); cn.position.y = 4.4; cn.scale.y = .8; g.add(cn); return { g, cn, sd }; });
  [-6, -2, 2, 6].forEach(px => bx(scene, 2.2, .5, .8, '#4C9A52', px, .25, 3.75));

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
  loadCans(); loadLeafGeo().then(L => { if (dead || !L) return; L.geo.scale(1.15, 1.15, 1.15); im.geometry = L.geo; im.material = new THREE.MeshLambertMaterial({ map: L.map, alphaTest: .5, side: THREE.DoubleSide }); }).catch(e => console.warn('[merayap] leaf model failed, keeping flat leaves', e));
  const leaves = [], litter = [], dummy = new THREE.Object3D(), col = new THREE.Color();
  const mkLeaf = (x, z) => leaves.push({ x, z, vx: 0, vz: 0, a: rnd(0, 6.28), y: .04 + Math.random() * .02, c: pick(LEAF_COLS), in: false, pop: 0 });
  const mkLitter = (x, z) => { const [kind, color] = pick(LITTER), m = litterMesh(kind, color); m.position.set(x, 0, z); m.rotation.y = rnd(0, 6.28); scene.add(m); const ring = new THREE.Mesh(new THREE.RingGeometry(.6, .82, 24), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; m.add(ring);
    litter.push({ m, x, z, vx: 0, vz: 0, ring, in: false, pop: 0, drag: false }); };

  // overlay (DOM) for banner / wind warning / blower meter
  const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3;font-family:"Baloo 2",system-ui,sans-serif;color:#FFF7E6;font-weight:800';
  ov.innerHTML = '<div class="sp3-bn" style="position:absolute;left:0;right:0;top:36%;text-align:center;font-size:36px;background:rgba(10,16,48,.7);padding:10px 0;opacity:0"></div><div class="sp3-wind" style="position:absolute;left:0;right:0;top:12px;text-align:center;font-size:28px;color:#FF6A5E;text-shadow:0 2px 0 rgba(0,0,0,.35);opacity:0"><b>ANGIN</b> <i style="font-style:normal"></i></div><div style="position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;font-size:13px"><div style="width:120px;height:12px;background:rgba(0,0,0,.35);border-radius:6px;overflow:hidden"><i class="sp3-m" style="display:block;height:100%;width:0;background:#7AE2FF"></i></div><span>TIUP</span></div><style>.sp3-hint{position:absolute;left:12px;right:12px;bottom:170px;text-align:center;font-size:15px;line-height:1.3;background:rgba(10,16,48,.78);border-radius:14px;padding:8px 12px;pointer-events:none}@media (orientation:landscape) and (max-height:520px){.sp3-hint{left:150px;right:12px;bottom:10px;font-size:12.5px;text-align:left;padding:6px 10px}.sp3-bn{top:22%!important;font-size:28px!important}}</style><div class="sp3-hint">Butang bulat: jalan dan sapu daun ke TONG DAUN.<br>Tin dan sampah (bulatan kuning): <u>tekan dan tarik dengan jari</u> ke TONG SAMPAH, atau tolak dengan penyapu.</div><div class="sp3-hand" style="position:absolute;left:0;top:0;font-size:46px;line-height:1;opacity:0;filter:drop-shadow(0 3px 0 rgba(0,0,0,.45));will-change:transform">👆</div>';
  stage.append(ov); const bn = ov.querySelector('.sp3-bn'), wdEl = ov.querySelector('.sp3-wind'), wdArrow = wdEl.querySelector('i'), meterEl = ov.querySelector('.sp3-m'), hintEl = ov.querySelector('.sp3-hint'), handEl = ov.querySelector('.sp3-hand');
  const bt = document.createElement('button'); bt.className = 'sp-tiup'; bt.hidden = true; bt.textContent = '💨 Tiup!'; stage.append(bt);

  let dead = false, left = 143, // 95 s x 1.5, one shared clock for the three rounds
     round = 0, wind = 6, gust = 0, gustDir = 1, banner = 0, extra = 0, meter = 0, comboT = 0, tiup = 0, time = 0, W = 0, H = 0, hintT = 12;
  const startRound = () => {
    const R = ROUNDS[round]; extra = 0; leaves.length = 0; litter.forEach(t => scene.remove(t.m)); litter.length = 0;
    for (let i = 0; i < R.lv; i++) mkLeaf(rnd(LX0, LX1), rnd(LZ0, 10.5));
    for (let i = 0; i < R.lt; i++) { let x, z; do { x = rnd(X0 + 2, X1 - 2); z = rnd(Z0 + 2, 10); } while (Math.hypot(x - P.x, z - P.z) < 2.5); mkLitter(x, z); }
    wind = R.gap; banner = 1.5; bn.textContent = 'Pusingan ' + (round + 1) + '/3';
  };
  startRound();
  // fixed-position walking stick (bottom-left, sized for portrait or landscape by CSS): it never follows the thumb, so it stays where the thumb expects it
  const stickEl = document.createElement('div'); stickEl.className = 'sp-stick'; stickEl.innerHTML = '<div class="sp-knob"></div>'; stage.append(stickEl);
  const knobEl = stickEl.firstChild, SV = { x: 0, y: 0 }; let stickId = null; const KEYS = {};
  const stickMove = e => { const r = stickEl.getBoundingClientRect(), R = r.width / 2 - 6; let dx = (e.clientX - (r.left + r.width / 2)) / R, dy = (e.clientY - (r.top + r.height / 2)) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } SV.x = dx; SV.y = dy; knobEl.style.transform = `translate(${dx * R}px,${dy * R}px)`; };
  const stickEnd = e => { if (e.pointerId !== stickId) return; stickId = null; SV.x = SV.y = 0; knobEl.style.transform = ''; };
  stickEl.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); stickId = e.pointerId; try { stickEl.setPointerCapture(e.pointerId); } catch (er) {} hintT = 0; hintEl.style.opacity = 0; stickMove(e); };
  stickEl.onpointermove = e => { if (e.pointerId === stickId) stickMove(e); };
  stickEl.onpointerup = stickEl.onpointercancel = stickEnd;
  const keyDn = e => { KEYS[e.key.toLowerCase()] = true; }, keyUp = e => { KEYS[e.key.toLowerCase()] = false; };
  window.addEventListener('keydown', keyDn); window.addEventListener('keyup', keyUp);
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
    if (grab) { grab.drag = true; buzz(10); }
  };
  cv.onpointermove = e => { if (!down || !grab) return; const g = ground(e); if (!g) return; grab.x = Math.max(X0, Math.min(X1, g.x)); grab.z = Math.max(Z0, Math.min(Z1 + .5, g.z)); };
  const up = () => { down = false; if (grab) { grab.drag = false; if (inRect(TRASH_BIN, grab.x, grab.z, .5)) { grab.in = true; buzz(20); learnLitter(); } else grab.z = Math.min(grab.z, 11); grab = null; } P.tx = null; P.tz = null; };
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
    { let vx = SV.x, vy = SV.y; if (KEYS.arrowleft || KEYS.a) vx -= 1; if (KEYS.arrowright || KEYS.d) vx += 1; if (KEYS.arrowup || KEYS.w) vy -= 1; if (KEYS.arrowdown || KEYS.s) vy += 1; // screen right = +x, screen up = -z
      const mag = Math.min(1, Math.hypot(vx, vy)); if (mag > .15) { const n = Math.hypot(vx, vy); sp = 8.5 * mag; P.fx = vx / n; P.fz = vy / n; P.vx = P.fx * sp; P.vz = P.fz * sp; moving = true; } }
    if (!moving) { P.vx *= .6; P.vz *= .6; } else { P.x += P.vx * dt; P.z += P.vz * dt; }
    P.x = Math.max(X0 + .4, Math.min(X1 - .4, P.x)); P.z = Math.max(Z0 + .4, Math.min(Z1 - .4, P.z));
    for (const b of [LEAF_BIN, TRASH_BIN]) if (inRect(b, P.x, P.z, .6)) { P.z = b.z - b.d / 2 - .6; } // bins are solid
    const ta = Math.atan2(P.fx, P.fz); let da = ta - P.a; da = Math.atan2(Math.sin(da), Math.cos(da)); P.a += da * Math.min(1, dt * 12);
    me.position.set(P.x, Math.abs(Math.sin(P.walk)) * (moving ? .08 : 0), P.z); me.rotation.y = P.a; P.walk += dt * (moving ? 14 : 0);
    if (rig) { const want = moving ? 'Walk' : 'Idle'; if (want !== rigAct) { try { rig.play(want, .12); rigAct = want; } catch (e) {} } rig.mixer.update(dt); }
    me.userData.pivot.rotation.z = moving ? Math.sin(P.walk) * .35 : 0; me.userData.body.rotation.z = moving ? Math.sin(P.walk) * .04 : 0;
    const bcx = P.x + Math.sin(P.a) * 1.75, bcz = P.z + Math.cos(P.a) * 1.75, BR = 1.8;
    // blower: leaves fly to the green bin
    if (tiup > 0) { tiup -= dt; for (const l of leaves) if (!l.in) { const dx = LEAF_BIN.x - l.x, dz = LEAF_BIN.z - l.z, d = Math.hypot(dx, dz) || 1; l.vx += dx / d * 28 * dt; l.vz += dz / d * 28 * dt; } }
    for (const l of leaves) {
      if (l.in) { l.pop += dt; continue; }
      if (moving) { const dx = l.x - bcx, dz = l.z - bcz, d = Math.hypot(dx, dz); if (d < BR) { const f = 1 - d / BR, k = Math.min(1, dt * 14 * (.4 + f)); l.vx += (P.fx * sp * 1.15 + dx / (d || 1) * 1.5 - l.vx) * k; l.vz += (P.fz * sp * 1.15 + dz / (d || 1) * 1.5 - l.vz) * k; l.a += f * dt * 8; } }
      l.x += l.vx * dt; l.z += l.vz * dt; const fr = Math.pow(.04, dt); l.vx *= fr; l.vz *= fr;
      if (l.x < LX0) { l.x = LX0; l.vx = Math.abs(l.vx) * .5; } if (l.x > LX1) { l.x = LX1; l.vx = -Math.abs(l.vx) * .5; } if (l.z < LZ0) { l.z = LZ0; l.vz = Math.abs(l.vz) * .5; } if (l.z > LZ1) { l.z = LZ1; l.vz = -Math.abs(l.vz) * .5; }
      if (inRect(TRASH_BIN, l.x, l.z)) { l.z = TRASH_BIN.z - TRASH_BIN.d / 2 - .05; l.vz = -Math.abs(l.vz) * .6 - 1; } // the litter bin does not take leaves
      if (inRect(LEAF_BIN, l.x, l.z)) { l.in = true; buzz(12); if (comboT > 0) meter = Math.min(5, meter + 1); else meter = Math.max(meter, 1); comboT = 1.6; }
      if (!l.in && l.z > LEAF_ZMAX && Math.abs(l.x - LEAF_BIN.x) > LEAF_BIN.w / 2 - .15) { l.z = LEAF_ZMAX; l.vz = -Math.abs(l.vz) * .5; } // the strip behind and beside the bins cannot be reached with the broom: never let a leaf stay there
    }
    for (const t of litter) { // tins and litter are heavier than leaves, but the broom can still shove them into the litter bin
      if (t.in || t.drag) continue;
      if (moving) { const dx = t.x - bcx, dz = t.z - bcz, d = Math.hypot(dx, dz); if (d < BR + .3) { const f = 1 - d / (BR + .3), k = Math.min(1, dt * 9 * (.4 + f)); t.vx += (P.fx * sp * .9 + dx / (d || 1) - t.vx) * k; t.vz += (P.fz * sp * .9 + dz / (d || 1) - t.vz) * k; } }
      t.x += t.vx * dt; t.z += t.vz * dt; const fr = Math.pow(.02, dt); t.vx *= fr; t.vz *= fr;
      if (t.x < LX0) { t.x = LX0; t.vx = Math.abs(t.vx) * .4; } if (t.x > LX1) { t.x = LX1; t.vx = -Math.abs(t.vx) * .4; } if (t.z < LZ0) { t.z = LZ0; t.vz = Math.abs(t.vz) * .4; }
      if (inRect(LEAF_BIN, t.x, t.z)) { t.z = LEAF_BIN.z - LEAF_BIN.d / 2 - .05; t.vz = -Math.abs(t.vz) * .5; }
      if (t.z > LEAF_ZMAX && Math.abs(t.x - TRASH_BIN.x) > TRASH_BIN.w / 2 - .15) { t.z = LEAF_ZMAX; t.vz = -Math.abs(t.vz) * .4; }
      if (inRect(TRASH_BIN, t.x, t.z)) { t.in = true; buzz(20); learnLitter(); }
    }
    for (const t of litter) { t.ring.visible = !t.in && !t.drag; t.ring.scale.setScalar(1 + .15 * Math.sin(time * 5)); }
    { // finger-drag lesson: a hand slides from the nearest tin to the litter bin until the player has binned one
      const tg = !litterLearned && !grab ? litter.find(t => !t.in) : null;
      if (tg) { const ph = (time % 2.8) / 2.8, k = ph < .2 ? 0 : ph > .8 ? 1 : (ph - .2) / .6, e = k * k * (3 - 2 * k), v = new THREE.Vector3(tg.x + (TRASH_BIN.x - tg.x) * e, .3, tg.z + (TRASH_BIN.z - .6 - tg.z) * e).project(cam);
        handEl.style.transform = `translate(${(v.x * .5 + .5) * W - 18}px,${(-v.y * .5 + .5) * H - 6}px) scale(${ph > .2 && ph < .8 ? .88 : 1})`; handEl.style.opacity = ph < .1 ? ph * 10 : ph > .9 ? (1 - ph) * 10 : 1; } else handEl.style.opacity = 0;
      const pu = grab ? 1 + .12 * Math.sin(time * 12) : 1; lbl2.scale.set(2.8 * pu, 2.8 * pu * 80 / 256, 1);
    }
    for (const t of litter) { if (t.in) { t.pop += dt; t.m.position.y = 1.6 - t.pop * 4; t.m.scale.setScalar(Math.max(0, 1 - t.pop * 2.4)); if (t.pop > .5) t.m.visible = false; } else { t.m.position.set(t.x, t.drag ? .9 : 0, t.z); } }
    const leavesLeft = leaves.filter(l => !l.in).length, litterLeft = litter.filter(t => !t.in).length;
    if (!leavesLeft && !litterLeft && banner <= 0) { round++; if (round >= ROUNDS.length) { dead = true; win(left > 38 ? 30 : 0); return; } startRound(); }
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
    loop, stop() { dead = true; window.removeEventListener('keydown', keyDn); window.removeEventListener('keyup', keyUp); stickEl.remove(); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} cv.remove(); ov.remove(); bt.remove(); },
    // test hook
    _dbg: { P, leaves, litter, get round() { return round; }, scene, cam, renderer },
  };
}

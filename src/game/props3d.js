// Hand-built 3D props for the town: Kelantan-style shophouses (rumah kedai with kaki lima), Rumah Kelantan (limas roof,
// tebar layar gable) and tropical trees (coconut palm, rain tree, mango). Everything is merged into one vertex-coloured
// geometry per building or tree kind, so a whole building costs one draw call (good for cheap phones).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- tiny builder: bake position, rotation and colour into one geometry
class B {
  constructor() { this.g = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m);
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.g.push(g); return this;
  }
  box(w, h, d, color, x, y, z, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, 0, ry); }
  done() { this.g.forEach(x => { x.deleteAttribute('normal'); x.deleteAttribute('uv'); }); const g = mergeGeometries(this.g, false); g.computeVertexNormals(); return g; }
}
const tri = (w, h, d) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
const cyl = (r0, r1, h, s = 8) => new THREE.CylinderGeometry(r0, r1, h, s);
const lerpC = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
// one vertex-coloured material shared by every building and tree
export const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, flatShading: true, side: THREE.DoubleSide });

// ---------- Kelantan shophouse: two or three storeys, kaki lima (five-foot way) with columns, arched shuttered windows,
// decorative parapet with a pediment and finial, roll-up shutter, sign board, AC units and a roof water tank.
const FACADE = [['#FFF0C8', '#1F8F83'], ['#FFB8AA', '#7A1F2B'], ['#9FE0CF', '#C8553D'], ['#FFD84A', '#2B5A8A'], ['#9DBDF0', '#B5543A'], ['#FFC98A', '#1F7A6D'], ['#D9B3F0', '#6B3A7A']];
const SIGN = ['#E03E36', '#1FA5A0', '#FFC93C', '#2B3A8A', '#2E9D5B'];
export function shophouseGeo(w, d, rnd) {
  const b = new B(), [wall, trim] = FACADE[Math.floor(rnd() * FACADE.length)], floors = rnd() < .3 ? 3 : 2, fh = 3.3, H = floors * fh + .5, hw = w / 2, fz = d / 2;
  const dark = lerpC(wall, '#3A2A20', .55), paleTrim = lerpC(wall, '#FFFFFF', .5);
  // body: recessed ground floor (the kaki lima), upper floors flush with the front
  b.box(w - .3, fh, d - 2.6, lerpC(wall, '#FFFFFF', .12), 0, fh / 2, -1.3);
  b.box(w - .3, H - fh, d, wall, 0, fh + (H - fh) / 2, 0);
  b.box(w, .12, 2.7, '#B9B2A6', 0, .06, fz - 1.35);                    // five-foot-way floor
  // columns and the beam over the walkway
  for (const sx of [-1, 1]) { b.box(.5, fh, .5, paleTrim, sx * (hw - .4), fh / 2, fz - .35); b.box(.7, .25, .7, trim, sx * (hw - .4), .12, fz - .35); b.box(.7, .22, .7, trim, sx * (hw - .4), fh - .11, fz - .35); }
  b.add(new THREE.CylinderGeometry(.5, .5, w - 1.4, 10, 1, false, 0, Math.PI), paleTrim, 0, fh - .5, fz - .35, 0, 0, Math.PI / 2, 1, 1, .5); // shallow arch between the columns
  b.box(w - .3, .3, .7, trim, 0, fh + .02, fz - .35);
  // shopfront: roll-up shutter on one side, glass window and door on the other
  const sg = rnd() < .5 ? 1 : -1, zf = fz - 2.55;
  b.box(w * .42, fh - .8, .12, '#9AA3AD', sg * w * .24, (fh - .8) / 2 + .1, zf);
  for (let i = 0; i < 7; i++) b.box(w * .42, .05, .14, '#7C858F', sg * w * .24, .4 + i * .38, zf);
  b.box(w * .26, fh - 1.2, .1, '#9FD6E2', -sg * w * .3, 1.9, zf); b.box(w * .26, .12, .14, dark, -sg * w * .3, 1.2, zf);
  b.box(.9, 2.3, .1, '#7A4A2E', -sg * .05, 1.25, zf);
  // hanging sign board over the walkway
  b.box(w * .75, .75, .12, SIGN[Math.floor(rnd() * SIGN.length)], 0, fh + .75, fz + .1); b.box(w * .6, .12, .14, '#FFF7E6', 0, fh + .75, fz + .12);
  // each upper floor: two arched windows with louvred shutters and a small balcony rail
  for (let f = 1; f < floors; f++) {
    const y = f * fh + fh / 2 + .25;
    for (const sx of [-1, 1]) {
      const x = sx * w * .24;
      b.box(1.2, 1.7, .14, dark, x, y, fz + .02); b.add(cyl(.6, .6, .14, 10), dark, x, y + .85, fz + .02, Math.PI / 2, 0, 0, 1, 1, 1);
      b.box(.52, 1.55, .12, '#6FA6A0', x - .27, y - .02, fz + .1); b.box(.52, 1.55, .12, '#6FA6A0', x + .27, y - .02, fz + .1);
      for (let k = 0; k < 5; k++) { b.box(.5, .04, .14, '#4E8480', x - .27, y - .65 + k * .3, fz + .17); b.box(.5, .04, .14, '#4E8480', x + .27, y - .65 + k * .3, fz + .17); }
      b.box(1.4, .12, .5, trim, x, y - .95, fz + .24);
    }
    b.box(w - .3, .16, .3, trim, 0, f * fh + .12, fz + .12);       // string course
  }
  // parapet with pediment and finial, plus a hint of tiled roof behind it
  b.box(w, .55, .55, wall, 0, H + .27, fz - .15); b.box(w + .15, .16, .65, trim, 0, H + .6, fz - .15);
  const ped = rnd();
  if (ped < .45) { b.add(tri(3.2, 1.4, .5), wall, 0, H + .55, fz - .15); b.add(tri(2.2, .9, .56), trim, 0, H + .75, fz - .15); }
  else if (ped < .8) { b.box(2.6, .8, .5, wall, 0, H + 1, fz - .15); b.box(1.6, .7, .5, wall, 0, H + 1.7, fz - .15); b.box(2.8, .14, .6, trim, 0, H + 1.4, fz - .15); }
  else { b.add(cyl(1.4, 1.4, .5, 12, 1), wall, 0, H + .55, fz - .15, Math.PI / 2, 0, 0, 1, 1, 1); }
  b.add(cyl(.0, .22, .8, 6), trim, 0, H + (ped < .45 ? 1.95 : ped < .8 ? 2.1 : 1.55), fz - .15);
  b.add(tri(w - .4, 1.1, d - 1.2), '#A6492F', 0, H + .3, -.9, 0, Math.PI / 2, 0); // low roof behind the parapet
  // services
  if (rnd() < .7) b.box(.9, .55, .6, '#E8ECEF', 0, fh + 1.5, fz + .3);   // air-con unit
  if (rnd() < .5) { b.add(cyl(.55, .55, .9, 10), '#3C6E8F', hw - 1.2, H + 1.1, -d / 4); b.box(.1, .5, .1, '#555', hw - 1.2, H + .3, -d / 4); }
  return b.done();
}

// ---------- Rumah Kelantan: raised on posts, wooden walls, tiered limas (pyramid) roof, tebar layar gable ornament, veranda with steps
const WOOD = ['#B8864F', '#A5734A', '#C79A63', '#9A6A3F'], ROOF = ['#B5543A', '#8E3A28', '#7A5A4A', '#5E6E78'];
export function houseGeo(rnd) {
  const b = new B(), wood = WOOD[Math.floor(rnd() * WOOD.length)], roof = ROOF[Math.floor(rnd() * ROOF.length)], dk = lerpC(wood, '#2A1A10', .5), lt = lerpC(wood, '#FFFFFF', .25);
  const W = 5.2, D = 5.6, up = 1.5;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) b.add(cyl(.2, .26, up, 6), '#7A5A3A', x * (W / 2 - .3), up / 2, z * (D / 2 - .3));
  b.box(W + .3, .22, D + .3, dk, 0, up + .1, 0);                       // floor
  b.box(W, 2.6, D, wood, 0, up + 1.4, 0);                              // walls
  for (let i = 0; i < 9; i++) b.box(.04, 2.55, .06, dk, -W / 2 + .3 + i * (W - .6) / 8, up + 1.4, D / 2 + .02);   // plank lines
  // windows with shutters (tingkap) on the side walls, door and carved panel at the front
  for (const sx of [-1, 1]) for (const z of [-1.2, 1.2]) { b.box(.1, 1.2, .8, dk, sx * (W / 2 + .02), up + 1.7, z); b.box(.12, 1, .32, lt, sx * (W / 2 + .06), up + 1.7, z - .21); b.box(.12, 1, .32, lt, sx * (W / 2 + .06), up + 1.7, z + .21); }
  b.box(1, 1.9, .1, dk, 0, up + 1.25, D / 2 + .02); b.box(.8, .12, .12, '#E0B24A', 0, up + 2.3, D / 2 + .1);
  b.box(.9, .7, .1, lt, -1.5, up + 1.9, D / 2 + .03); b.box(.9, .7, .1, lt, 1.5, up + 1.9, D / 2 + .03);
  // front veranda (serambi) with railing and steps
  b.box(W, .18, 1.8, lt, 0, up + .08, D / 2 + 1.1); b.box(W, .16, .1, dk, 0, up + .9, D / 2 + 1.95);
  for (let i = 0; i <= 8; i++) b.box(.07, .7, .07, dk, -W / 2 + i * W / 8, up + .6, D / 2 + 1.95);
  for (const sx of [-1, 1]) b.add(cyl(.12, .14, 2.6, 6), '#7A5A3A', sx * (W / 2 - .1), up + 1.3, D / 2 + 1.9);
  for (let i = 0; i < 4; i++) b.box(1.3, .22, .45, '#8A8A86', 0, .22 + i * .32, D / 2 + 2.3 + (3 - i) * .45);
  // two-tier hip roof: lower skirt over the veranda, upper limas roof with a gable fin (tebar layar) on each end
  b.add(new THREE.ConeGeometry(Math.hypot(W / 2 + .7, D / 2 + 1.7) * .98, 1.4, 4), roof, 0, up + 3.1, .8, 0, Math.PI / 4, 0, 1, 1, (D + 3.4) / (W + 1.4) * .93);
  b.add(new THREE.ConeGeometry(W * .88, 2.5, 4), roof, 0, up + 4.5, 0, 0, Math.PI / 4, 0, 1, 1, D / W * .95);
  for (const sz of [-1, 1]) { b.add(cyl(.0, .9, 1.1, 3), lt, 0, up + 4.8, sz * (D * .22), Math.PI / 2 * 0, 0, 0, 1, 1, .2); b.box(.06, 1.2, .5, dk, 0, up + 5.3, sz * D * .2); }
  b.add(cyl(.0, .16, .8, 6), '#E0B24A', 0, up + 6.1, 0);
  return b.done();
}

// ---------- trees
// Coconut palm: leaning, ringed trunk, ten drooping serrated fronds, a cluster of nuts.
export function palmGeo() {
  const b = new B(), N = 9, lean = .55, H = 7.2;
  let px = 0, py = 0;
  for (let i = 0; i < N; i++) { const t = i / N, t2 = (i + 1) / N, x0 = lean * t * t * 2, x1 = lean * t2 * t2 * 2, y0 = H * t, y1 = H * t2, len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(x1 - x0, y1 - y0);
    b.add(cyl(.3 - t2 * .12, .3 - t * .12 + .02, len + .02, 7), i % 2 ? '#8A6C4C' : '#9B7B58', (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, -a); px = x1; py = y1; }
  b.add(new THREE.SphereGeometry(.34, 7, 5), '#6E5A3A', px, py, 0);
  for (let f = 0; f < 11; f++) {
    const ang = f / 11 * Math.PI * 2 + (f % 2) * .2, len = 3.1 + (f % 3) * .35, up = f % 2 ? .5 : .15, S = 7, pos = [], cols = [];
    const spine = i => { const t = i / S, r = t * len, y = Math.sin(t * Math.PI * (.7 + up)) * 1.1 * (1 - t * .4) - t * t * 1.7; return [r, y]; };
    for (let i = 0; i < S; i++) {
      const [r0, y0] = spine(i), [r1, y1] = spine(i + 1), w0 = (i === 0 ? .12 : .8) * (1 - i / S * .8), w1 = .7 * (1 - (i + 1) / S * .8) * (i % 2 ? .6 : 1) + .06;
      const col = lerpC('#2F7D32', '#5BAA3C', (i % 3) / 3 + (f % 2) * .12);
      pos.push(r0, y0, -w0, r1, y1, -w1, r1, y1, w1, r0, y0, -w0, r1, y1, w1, r0, y0, w0);
      for (let k = 0; k < 6; k++) cols.push(...new THREE.Color(col).toArray());
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(px, py - .1, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang, 0)), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); b.g.push(g);
  }
  for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(.2, 6, 4), '#7A9A3A', px + Math.cos(k * 1.6) * .3, py - .35, Math.sin(k * 1.6) * .3);
  return b.done();
}
// Rain tree (pokok hujan): thick trunk forking into limbs, a wide flat-topped umbrella crown from many leaf clusters (darker below, lighter on top).
export function rainTreeGeo(rnd, big = true) {
  const b = new B(), S = big ? 1 : .72, bark = '#6E4C34';
  b.add(cyl(.42 * S, .66 * S, 3.4 * S, 7), bark, 0, 1.7 * S, 0);
  const limbs = big ? 4 : 3;
  for (let i = 0; i < limbs; i++) { const a = i / limbs * Math.PI * 2 + rnd(), tilt = .62; b.add(cyl(.17 * S, .3 * S, 2.7 * S, 6), bark, Math.cos(a) * 1.0 * S, 4.1 * S, Math.sin(a) * 1.0 * S, Math.sin(a) * tilt, 0, -Math.cos(a) * tilt); }
  const ico = new THREE.IcosahedronGeometry(1, 1), n = big ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rnd() * .5, r = (i === 0 ? 0 : (2.2 + rnd() * 1.3)) * S, h = (5.4 + rnd() * .9 - (r > 0 ? r * .12 : -.4)) * S, sz = (1.9 + rnd() * .8) * S * (i === 0 ? 1.15 : 1);
    const dkc = lerpC('#2F6B2E', '#3E7C32', rnd()), ltc = lerpC('#5CA03C', '#79B84A', rnd());
    b.add(ico, dkc, Math.cos(a) * r, h - sz * .2, Math.sin(a) * r, 0, rnd() * 6, 0, sz, sz * .55, sz).add(ico, ltc, Math.cos(a) * r, h + sz * .08, Math.sin(a) * r, 0, rnd() * 6, 0, sz * .84, sz * .42, sz * .84);
  }
  return b.done();
}
// Mango / ornamental tree: short trunk and a rounded three-cluster crown.
export function mangoGeo(rnd) {
  const b = new B(); b.add(cyl(.28, .42, 2.6, 6), '#7A5238', 0, 1.3, 0);
  const ico = new THREE.IcosahedronGeometry(1, 1);
  [[0, 3.8, 0, 2.0], [1.2, 3.3, .6, 1.4], [-1.1, 3.4, -.5, 1.5], [.1, 4.9, .2, 1.3]].forEach(([x, y, z, s], i) => b.add(ico, lerpC('#2E6E34', '#68A845', (i + rnd()) / 5), x, y, z, 0, rnd() * 6, 0, s, s * .86, s));
  return b.done();
}

// ---------- Airport (Pengkalan Chepa): glazed terminal with canopy + boarding bridge, control tower, regional airliner,
// and apron ground equipment. Each is one merged geometry (one draw call).
const WHITE = '#F4F2EA', TEAL = '#1FA5A0', GLASS = '#3F6A80';
function wingShape(pts, sgn, thick) { // pts = [x along fuselage, span]; extruded, laid flat (span -> z)
  const sh = new THREE.Shape(); pts.forEach(([x, s], i) => (i ? sh.lineTo(x, s * sgn) : sh.moveTo(x, s * sgn))); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, thick / 2, 0); return g;
}
function finShape(pts, thick) { // pts = [x, y]; extruded across z
  const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2); return g;
}
// Narrow-body airliner, nose toward +x, fuselage axis at the origin (ground is y = -3.3), port side = -z. ~20 m long.
export function airlinerGeo() {
  const b = new B();
  b.add(cyl(1.5, 1.5, 15, 16), WHITE, -.5, 0, 0, 0, 0, Math.PI / 2);                       // fuselage
  b.add(new THREE.SphereGeometry(1.5, 16, 10), WHITE, 7, 0, 0, 0, 0, 0, 1.7, 1, 1);          // nose
  b.add(cyl(.45, 1.5, 5.6, 16), WHITE, -10.75, .33, 0, 0, 0, Math.PI / 2 - .12);              // tail cone
  b.add(new THREE.BoxGeometry(15, .16, 3.08), TEAL, -.5, -.4, 0);                             // cheat line
  b.add(new THREE.BoxGeometry(15, .08, 3.1), '#FFC93C', -.5, -.6, 0);
  b.add(new THREE.BoxGeometry(11.5, .3, 2.9), '#CFCBC0', -.3, -1.3, 0);                       // belly fairing
  for (let x = -6.4; x <= 4.4; x += .6) b.add(new THREE.BoxGeometry(.3, .34, 3.06), GLASS, x, .45, 0); // cabin windows
  b.add(new THREE.BoxGeometry(.5, .5, .9), '#22303F', 8.35, .65, .6, 0, -.55, 0);            // cockpit windscreen
  b.add(new THREE.BoxGeometry(.5, .5, .9), '#22303F', 8.35, .65, -.6, 0, .55, 0);
  b.add(new THREE.BoxGeometry(1.0, 2.0, .1), '#8A8F96', 5.5, .1, -1.52);                      // forward port door (boarding bridge)
  b.add(new THREE.BoxGeometry(.8, 1.8, .12), '#5C6168', 5.5, .1, -1.53);
  b.add(new THREE.BoxGeometry(.8, 1.7, .1), '#8A8F96', -5.5, .1, -1.52);                      // rear port door
  const W = [[1.6, 1.3], [-1.8, 1.3], [-3.7, 8.2], [-2.8, 8.2]];                              // swept wing (half)
  for (const s of [-1, 1]) {
    b.add(wingShape(W, s, .22), '#E7E4DA', 0, -.95, 0);
    b.add(new THREE.BoxGeometry(1.4, 1.5, .1), TEAL, -3.3, -.6 + .55, s * 8.25, 0, 0, 0);     // winglet
    const H = [[-9.9, .6], [-12.7, 3.7], [-13.5, 3.7], [-12.3, .6]];                           // horizontal stabiliser
    b.add(wingShape(H, s, .16), '#E7E4DA', 0, .45, 0);
    // engine nacelle under the wing
    const ez = s * 3.7;
    b.add(cyl(.8, .8, 2.8, 14), '#D9D6CC', .5, -1.85, ez, 0, 0, Math.PI / 2);
    b.add(cyl(.62, .62, .12, 14), '#2A2D33', 1.95, -1.85, ez, 0, 0, Math.PI / 2);
    b.add(cyl(.65, .3, 1.0, 12), '#8A8F96', -1.4, -1.85, ez, 0, 0, Math.PI / 2);
    b.add(new THREE.BoxGeometry(1.8, .7, .22), '#CFCBC0', .5, -1.35, ez);
    // main landing gear
    b.add(new THREE.BoxGeometry(.16, 1.3, .16), '#6A6E75', -.8, -2.1, s * 2.0);
    for (const dz of [-.22, .22]) b.add(cyl(.55, .55, .3, 10), '#1E1F24', -.8, -2.75, s * 2.0 + dz, Math.PI / 2, 0, 0);
  }
  b.add(finShape([[-7.8, 1.2], [-10.6, 6.3], [-12.1, 6.3], [-11.9, 1.0]], .25), TEAL, 0, 0, 0);   // vertical fin
  b.add(cyl(.95, .95, .29, 16), '#FFC93C', -10.2, 3.7, 0, Math.PI / 2, 0, 0);                        // tail logo disc
  b.add(cyl(.5, .5, .31, 16), TEAL, -10.2, 3.7, 0, Math.PI / 2, 0, 0);
  b.add(new THREE.BoxGeometry(.16, 1.3, .16), '#6A6E75', 6, -2.1, 0);                         // nose gear
  b.add(cyl(.45, .45, .3, 10), '#1E1F24', 6, -2.85, 0, Math.PI / 2, 0, 0);
  return b.done();
}
// Terminal: local origin = centre of the footprint (28 x 8), front (+z) faces the town road, boarding bridge toward -z.
// Airport terminal (Sultan Ismail Petra, Pengkalan Chepa), modelled on photos: pale white/lilac facade, open upper-level arcade between tall pilasters with finials,
// ornate lattice (jaali) frames at both ends, a pointed-arch pediment in the middle, white railing along the front. Front is +z; jet bridge runs back (-z).
export function terminalGeo() {
  const b = new B(), W = 28, bx = -5.5, LIL = '#A9A5C8', LIL2 = '#DCD9EA', DARK = '#2E3340', PAL = '#ECEAF2';
  const arch = (w, h, sh) => { const s2 = new THREE.Shape(); s2.moveTo(-w / 2, 0); s2.lineTo(-w / 2, sh); s2.quadraticCurveTo(-w / 2, sh + (h - sh) * .6, 0, h); s2.quadraticCurveTo(w / 2, sh + (h - sh) * .6, w / 2, sh); s2.lineTo(w / 2, 0); s2.lineTo(-w / 2, 0); return s2; };
  const extArch = (w, h, sh, d, color, x, y, z) => b.add(new THREE.ExtrudeGeometry(arch(w, h, sh), { depth: d, bevelEnabled: false }), color, x, y, z);
  const ball = (r, color, x, y, z) => b.add(new THREE.SphereGeometry(r, 8, 6), color, x, y, z);
  b.box(W + 1, .3, 11.6, '#D8D4CC', 0, .15, .6);                                              // plinth / forecourt
  b.box(W, 3.5, 8.2, PAL, 0, 2.05, .1);                                                       // ground floor volume
  b.box(W - 2, 2.2, .12, GLASS, 0, 1.95, 4.25); for (let x = -13; x <= 13; x += 2) b.box(.1, 2.2, .14, WHITE, x, 1.95, 4.27);
  b.box(W + .8, .5, 8.8, WHITE, 0, 4.05, .1);                                                 // first-floor slab
  b.box(W - 1, 5.6, 6.4, DARK, 0, 6.85, -.4);                                                 // dark open arcade behind the pilasters
  for (let x = -13.4; x <= 13.4; x += .9) b.box(.1, .9, .1, LIL2, x, 4.75, 4.4); b.box(W + .5, .12, .22, WHITE, 0, 5.25, 4.4); // balustrade
  // pilasters with finials across the middle, spandrel panels between them
  for (let i = -3; i <= 3; i++) { const x = i * 2.7; b.box(.6, 5.8, .7, WHITE, x, 7.3, 4.2); ball(.3, WHITE, x, 10.45, 4.2); if (i < 3) b.box(2.0, 1.1, .3, LIL, x + 1.35, 9.5, 4.0); }
  b.box(W + 1, .6, 8.8, WHITE, 0, 10.35, .1); b.box(W + 1, 1.2, .45, WHITE, 0, 11.0, 4.3);     // roof slab and front parapet
  // central pediment: pointed arch panel with lattice and finials
  extArch(6.4, 5.2, 2.2, .6, LIL, 0, 10.65, 3.9); extArch(5.2, 4.3, 1.9, .65, LIL2, 0, 10.7, 3.95); for (let x = -2; x <= 2; x += .8) b.box(.1, 2.6, .1, LIL, x, 12.4, 4.6);
  ball(.35, WHITE, 0, 16.0, 4.2); for (const sd of [-1, 1]) { ball(.28, WHITE, sd * 3.5, 14.4, 4.2); b.box(.5, 3.6, .6, WHITE, sd * 3.5, 12.5, 4.2); }
  // ornate end frames (lilac border, lattice inside, pointed white arch) like the side elevation
  for (const sd of [-1, 1]) { const ex = sd * 11.6; b.box(5.6, 9.6, .55, LIL, ex, 5.15, 4.35); b.box(4.4, 8.4, .6, LIL2, ex, 5.25, 4.4); for (let k = -3; k <= 3; k++) b.box(.1, 6.2, .1, LIL, ex + k * .55, 6.6, 4.72); for (let k = 0; k < 5; k++) b.box(4.2, .1, .1, LIL, ex, 4.0 + k * 1.4, 4.72); extArch(2.8, 4.6, 1.8, .5, WHITE, ex, 1.0, 4.65); ball(.3, WHITE, ex, 10.2, 4.35); }
  b.box(3.4, .1, 2, '#2A2D33', 0, .34, 5.2, 0);                                               // drop-off kerb bay
  b.box(3, 1.1, 2.4, '#CFCBC0', 9, 11.2, -2.2); b.box(2.4, .9, 2, '#CFCBC0', -9, 11.1, -2.4);  // rooftop plant
  for (let x = -13.6; x <= 13.6; x += .85) b.box(.1, 1.4, .1, '#FFFFFF', x, 1.0, 5.6);         // white forecourt railing
  b.box(W + .6, .1, .12, '#FFFFFF', 0, 1.65, 5.6); b.box(W + .6, .1, .12, '#FFFFFF', 0, .4, 5.6);
  // boarding bridge (jet bridge) running back to the aircraft door
  b.box(3.2, 2.6, 8.6, WHITE, bx, 3.5, -8.3);
  for (const s of [-1, 1]) b.box(.1, .9, 7.2, GLASS, bx + s * 1.62, 3.7, -8.3);
  b.box(3.8, 2.8, 1.4, '#E8E4DA', bx, 3.5, -13.0); b.box(.6, 3.2, .6, '#6A6E75', bx, 1.6, -12.8); b.box(1.4, .3, 1.0, '#2A2D33', bx, .15, -12.8);
  b.box(3.2, 2.4, .2, '#2A2D33', bx, 3.5, -13.7);
  return b.done();
}
export function towerGeo() {
  const b = new B();
  b.box(5.5, 3, 5.5, WHITE, 0, 1.5, 0); b.box(5.7, .3, 5.7, TEAL, 0, 3.1, 0);
  b.add(cyl(1.25, 1.55, 17, 12), '#EDE9DF', 0, 11.5, 0);
  for (let y = 6; y < 19; y += 4) b.add(cyl(1.6, 1.6, .22, 12), '#E03E36', 0, y, 0);          // aviation red bands
  b.add(cyl(3.5, 3.5, .6, 14), '#D8D4CC', 0, 20.3, 0);
  b.add(cyl(3.9, 3.0, 2.7, 14), '#22303F', 0, 22, 0);                                         // glazed control cab
  b.add(cyl(4.1, 4.1, .4, 14), WHITE, 0, 23.5, 0);
  b.add(cyl(.2, 3.2, 1.0, 14), '#E8E4DA', 0, 24.2, 0);
  b.add(cyl(.12, .12, 5, 6), '#E03E36', 0, 26.7, 0); b.add(cyl(.13, .13, 1.6, 6), WHITE, 0, 26.3, 0);
  b.add(new THREE.SphereGeometry(.3, 8, 6), '#FF3030', 0, 29.3, 0);
  return b.done();
}
// baggage tractor + two carts, fuel truck, stair truck (all small, one geometry per kind placed by the caller)
export function groundVehicleGeo(kind) {
  const b = new B();
  if (kind === 'fuel') {
    b.add(cyl(1, 1, 4.6, 12), WHITE, -.4, 1.7, 0, 0, 0, Math.PI / 2); b.add(cyl(1.02, 1.02, .5, 12), '#E03E36', -.4, 1.7, 0, 0, 0, Math.PI / 2);
    b.box(1.6, 1.8, 2, '#E03E36', 2.6, 1.4, 0); b.box(.1, .8, 1.6, '#22303F', 3.45, 1.9, 0); b.box(5.8, .35, 1.9, '#3A3A48', .3, .65, 0);
    for (const x of [-2, 0, 2.6]) for (const s of [-1, 1]) b.add(cyl(.5, .5, .4, 10), '#1E1F24', x, .5, s * 1.0, Math.PI / 2, 0, 0);
  } else if (kind === 'tug') {
    b.box(2, 1.2, 1.3, '#FFC93C', 0, 1.0, 0); b.box(.9, .9, 1.2, '#22303F', -.2, 1.9, 0); for (const s of [-1, 1]) for (const x of [-.7, .7]) b.add(cyl(.38, .38, .3, 8), '#1E1F24', x, .38, s * .7, Math.PI / 2, 0, 0);
    for (const cx of [-2.6, -5.0]) { b.box(2, .3, 1.6, '#6A6E75', cx, .75, 0); b.box(1.8, 1.1, 1.4, '#CFCBC0', cx, 1.45, 0); for (const s of [-1, 1]) b.add(cyl(.3, .3, .2, 8), '#1E1F24', cx, .3, s * .8, Math.PI / 2, 0, 0); }
  }
  return b.done();
}

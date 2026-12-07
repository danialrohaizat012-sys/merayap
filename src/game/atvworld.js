// Terrain, sky, vegetation and the quad model for the ATV game (all procedural, no downloaded assets).
// Terrain = fBm heightfield around a winding trail with steep climbs, cut banks and drop-offs; shaded by slope (rock on steep, dry grass on flat, rutted dirt on the track).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const L = 520, HW = 7, RAMPS = [-175, -335];
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x, z) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, z, o = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= .5; } return s; };

export const tcx = z => { const d = -z; return 18 * Math.sin(d / 68) + 8 * Math.sin(d / 27 + 1) * cl(d / 50, 0, 1); };
/** trail height along the course: rolling hills, one big climb + descent, two kicker ramps */
export const th = z => { const d = -z, r = cl(d / 45, 0, 1); let h = (5 * Math.sin(d / 63) + 2.4 * Math.sin(d / 29 + 1) + .8 * Math.sin(d / 11)) * r + 12 * sm((d - 200) / 75) - 12 * sm((d - 345) / 60);
  for (const q of RAMPS) h += 1.6 * Math.exp(-(((z - q) / 3.2) ** 2)) * (z > q ? 1 : .35); return h; };
/** ground height anywhere */
export function H(x, z) {
  const d = -z, c = tcx(z), off = x - c, ao = Math.abs(off), k = sm((ao - HW) / 8), side = off > 0 ? 1 : -1;
  let h = th(z) + .03 * off * Math.sin(d / 40) * (1 - k) + (fbm(x * .9, z * .9, 2) - .5) * .22 * (1 - k * .6);
  if (k > 0) { h += k * 7.5 * Math.sin(z / 85 + (side > 0 ? 0 : 2.4)); h += sm((ao - HW - 5) / 25) * Math.min(ao - HW, 70) * .32; h += k * (fbm(x * .05, z * .05, 4) - .45) * 16 + k * (fbm(x * .22, z * .22, 3) - .5) * 1.6; h += sm((ao - 45) / 80) * fbm(x * .012, z * .012, 3) * 85; }
  return h;
}
export const slopeAt = (x, z) => Math.hypot(H(x + 1, z) - H(x - 1, z), H(x, z + 1) - H(x, z - 1)) / 2;

// ---------------------------------------------------------------- textures
export function detailTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = (fbm(x / 16, y / 16, 4) * .6 + fbm(x / 3, y / 3, 2) * .4), crack = Math.abs(vnoise(x / 9, y / 9) - .5) < .015 ? .8 : 1, q = Math.round((.62 + v * .5) * 255 * crack); const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.min(255, q); im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------- terrain mesh
export function buildTerrain(night, tex) {
  const LO = []; for (let o = -220; o < -40; o += 36) LO.push(o); for (let o = -40; o < -14; o += 6) LO.push(o); for (let o = -14; o <= 14; o += 1.4) LO.push(+o.toFixed(2)); for (let o = 20; o <= 40; o += 6) LO.push(o); for (let o = 76; o <= 220; o += 36) LO.push(o);
  const ST = 1.6, NS = Math.ceil((L + 120) / ST), pos = [], col = [], uv = [], idx = [], NL = LO.length;
  const dirt = new THREE.Color('#A98660'), dirt2 = new THREE.Color('#8B6A48'), rut = new THREE.Color('#5E4630'), rock = new THREE.Color('#8E877C'), rock2 = new THREE.Color('#5F5A52'), gr1 = new THREE.Color('#8C9A4C'), gr2 = new THREE.Color('#677C3C'), dry = new THREE.Color('#B8AC66'), nt = night ? .36 : 1;
  for (let i = 0; i <= NS; i++) { const z = 50 - i * ST, c = tcx(z); for (const o of LO) { const x = c + o, h = H(x, z); pos.push(x, h, z); uv.push(x * .3, z * .3);
    const sl = Math.hypot(H(x + 1.2, z) - H(x - 1.2, z), H(x, z + 1.2) - H(x, z - 1.2)) / 2.4, n1 = fbm(x * .12, z * .12, 3), n2 = fbm(x * .8, z * .8, 2), ao = Math.abs(o), onTrack = ao <= HW - .6;
    let q; if (onTrack) { q = dirt.clone().lerp(dirt2, n1); const ruts = Math.exp(-(((ao - 1.4) / .35) ** 2)) * .6; q.lerp(rut, ruts * n2 + (n2 > .7 ? .25 : 0)); if (sl > .45) q.lerp(rock, .5); }
    else { const t = sm((ao - HW + .6) / 2); q = gr1.clone().lerp(gr2, n1).lerp(dry, n2 * .55); q.lerp(dirt2, 1 - t); const rk = sm((sl - .38) / .3); q.lerp(rock2.clone().lerp(rock, n2), rk * .92); if (n2 > .78 && sl > .2) q.lerp(rock, .4); }
    q.multiplyScalar(nt * (.86 + .26 * n2)); if (night) q.b += .045; col.push(q.r, q.g, q.b); } }
  for (let i = 0; i < NS; i++) for (let k = 0; k < NL - 1; k++) { const a = i * NL + k, b = a + NL; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex, bumpMap: tex, bumpScale: 1.3, roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = true; m.frustumCulled = false; return m;
}

// ---------------------------------------------------------------- sky dome (gradient, sun, fbm clouds, stars)
export function buildSky(night, dusk) {
  const U = night ? { top: '#050A1E', hor: '#1B2748', sun: [-.3, .5, -.8], sc: [.35, .4, .55], cl: .5 } : dusk ? { top: '#3B5CA8', hor: '#FFB98A', sun: [-.4, .12, -.9], sc: [1, .6, .3], cl: .6 } : { top: '#2563C9', hor: '#BBD9F0', sun: [-.35, .55, -.75], sc: [1, .93, .78], cl: .55 };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false, uniforms: { uTop: { value: new THREE.Color(U.top) }, uHor: { value: new THREE.Color(U.hor) }, uSun: { value: new THREE.Vector3(...U.sun).normalize() }, uSunCol: { value: new THREE.Vector3(...U.sc) }, uTime: { value: 0 }, uNight: { value: night ? 1 : 0 }, uCloud: { value: U.cl } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uHor,uSun,uSunCol; uniform float uTime,uNight,uCloud;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 col=mix(uHor,uTop,pow(y,.5)); float sd=max(dot(d,uSun),0.);
 col+=uSunCol*(pow(sd,900.)*4.+pow(sd,14.)*.28+pow(sd,3.)*.1);
 if(d.y>0.){ vec2 p=d.xz/(d.y+.14)*1.5+vec2(uTime*.012,0.); float c=fbm(p); float cov=smoothstep(.52-.2*uCloud,.8,c); float lit=fbm(p+uSun.xz*.22); float sh=clamp((c-lit)*3.+.55,0.,1.);
  vec3 cc=mix(vec3(.58,.64,.76),vec3(1.),sh); cc=mix(cc,uHor,.15); cc*=mix(1.,.2,uNight); col=mix(col,cc,cov*smoothstep(0.,.16,d.y)); }
 if(uNight>0.&&d.y>0.){ vec2 sp=floor(d.xz/(d.y+.3)*150.); col+=vec3(step(.9975,h(sp)))*uNight*smoothstep(0.,.25,d.y); }
 col=mix(col,uHor,smoothstep(.12,0.,d.y)*.7); gl_FragColor=vec4(col,1.); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat); m.frustumCulled = false; m.renderOrder = -10; m.scale.setScalar(300); return { mesh: m, hor: new THREE.Color(U.hor), sunDir: mat.uniforms.uSun.value, mat };
}

// ---------------------------------------------------------------- vegetation geometry
function blob(r, detail, sx, sy, sz, ox, oy, oz, cTop, cBot, seed) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, c = []; const top = new THREE.Color(cTop), bot = new THREE.Color(cBot);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (vnoise(x * 2.1 + seed, z * 2.1 + y * 1.7) - .5) * .5; p.setXYZ(i, x * k * sx + ox, y * k * sy + oy, z * k * sz + oz); const t = cl((y / r + 1) / 2, 0, 1) * .8 + (vnoise(x * 3 + seed, y * 3) - .5) * .35, q = bot.clone().lerp(top, cl(t, 0, 1)); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g.toNonIndexed();
}
function colorize(g, hex) { const c = new THREE.Color(hex), n = g.attributes.position.count, a = []; for (let i = 0; i < n; i++) a.push(c.r, c.g, c.b); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }
const treeRound = () => { const tr = colorize(new THREE.CylinderGeometry(.16, .3, 4.2, 7, 3).translate(0, 2.1, 0), '#5B4330'), s = 1, parts = [tr]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; parts.push(blob(1.5, 1, 1, .85, 1, Math.cos(a) * 1.5, 4.6 + (i % 2) * .7, Math.sin(a) * 1.5, '#7FB04A', '#2F5A25', i * 3.1 + s)); } parts.push(blob(1.8, 1, 1, .8, 1, 0, 6, 0, '#8CBF52', '#3A6A2A', 9)); return mergeGeometries(parts); };
const treeAcacia = () => { const parts = [colorize(new THREE.CylinderGeometry(.14, .26, 3.6, 7, 3).translate(0, 1.8, 0), '#6A5036')]; for (const [dx, dz, ry] of [[1.4, 0, .6], [-1.3, .5, -.5], [.2, -1.4, .3]]) { const b = new THREE.CylinderGeometry(.07, .12, 1.8, 5); b.rotateZ(dx > 0 ? -1 : 1); b.translate(dx * .5, 3.8, dz * .5); parts.push(colorize(b, '#6A5036')); parts.push(blob(1.7, 1, 1.5, .34, 1.4, dx * 1.2, 4.5 + ry, dz * 1.2, '#9DB85A', '#4A6E2E', dx * 7)); } parts.push(blob(2.2, 1, 1.5, .32, 1.5, 0, 4.9, 0, '#A5C060', '#4F7430', 5)); return mergeGeometries(parts); };
const treePalm = () => { const parts = [colorize(new THREE.CylinderGeometry(.16, .26, 6.5, 7, 4).translate(0, 3.2, 0), '#7A6A52')]; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, f = new THREE.PlaneGeometry(.5, 3.2, 1, 4); const p = f.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 1.6; p.setZ(i, -y * y * .09); p.setX(i, p.getX(i) * (1 - y / 3.6)); } f.rotateX(Math.PI / 2 - .3); f.translate(0, 0, 1.6); f.rotateY(a); f.translate(0, 6.5, 0); const q = colorize(f, k % 2 ? '#4E8A3A' : '#5E9A44'); parts.push(q); } return mergeGeometries(parts); };
const rockGeo = seed => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (vnoise(x * 1.7 + seed, z * 1.7 + y) - .5) * .7; p.setXYZ(i, x * k, y * k * .75, z * k); const v = .6 + vnoise(x * 4, z * 4 + seed) * .5; c.push(.55 * v, .52 * v, .48 * v); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
const bushGeo = () => mergeGeometries([blob(1, 1, 1.2, .65, 1.1, 0, .35, 0, '#8FB04E', '#3C5C26', 2), blob(.7, 1, 1, .6, 1, .7, .3, .3, '#9CB85A', '#456A2A', 7)]);

export function buildVegetation(world, R, rnd, night) {
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), V = (x, y, z) => new THREE.Vector3(x, y, z), nt = night ? .35 : 1;
  const spot = (minOff, maxOff, maxSlope) => { for (let t = 0; t < 12; t++) { const z = R(50, -L - 80), side = rnd() < .5 ? -1 : 1, x = tcx(z) + side * (HW + R(minOff, maxOff)); if (slopeAt(x, z) <= maxSlope) return [x, z, H(x, z)]; } return null; };
  const inst = (geo, mat, n, minOff, maxOff, maxSlope, sc0, sc1, tilt = 0) => { const im = new THREE.InstancedMesh(geo, mat, n); let k = 0; for (let i = 0; i < n; i++) { const s = spot(minOff, maxOff, maxSlope); if (!s) continue; const sc = R(sc0, sc1); e.set(R(-tilt, tilt), R(0, 6.28), R(-tilt, tilt)); q.setFromEuler(e); mx.compose(V(s[0], s[2] - .15, s[1]), q, V(sc * R(.9, 1.15), sc * R(.85, 1.3), sc * R(.9, 1.15))); im.setMatrixAt(k++, mx); } im.count = k; im.frustumCulled = false; world.add(im); return im; };
  const vm = (extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, color: new THREE.Color(nt, nt, nt + (night ? .12 : 0)) }, extra));
  inst(treeRound(), vm(), 44, 9, 90, .55, .9, 1.7, .05); inst(treeAcacia(), vm(), 50, 8, 110, .6, .9, 1.6, .06); inst(treePalm(), vm({ side: THREE.DoubleSide }), 26, 10, 80, .5, .9, 1.4, .08);
  inst(bushGeo(), vm(), 450, 1.2, 60, .8, .6, 1.5); inst(rockGeo(1.3), vm(), 200, .8, 70, 2, .3, 1.2, .4); inst(rockGeo(7.7), vm(), 40, 2, 90, 2, 1.6, 3.4, .3);
  // dry grass tufts
  { const gp = [], gc = [], dk = new THREE.Color('#6A7A34'), lt = new THREE.Color('#D2C878'); for (let k = 0; k < 9; k++) { const ox = R(-.3, .3), oz = R(-.3, .3), a = R(0, 6.28), hh = R(.4, 1), lx = Math.cos(a) * R(.1, .4), lz = Math.sin(a) * R(.1, .4); gp.push(ox - .05, 0, oz, ox + .05, 0, oz, ox + lx, hh, oz + lz); gc.push(dk.r, dk.g, dk.b, dk.r, dk.g, dk.b, lt.r, lt.g, lt.b); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); inst(tg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: night ? '#556' : '#fff' }), 2400, -HW + .8, 50, .7, .8, 2.1); }
}

// ---------------------------------------------------------------- the quad bike + rider
// Real quad model (scripts/build-atv.cjs): loaded before a run; the procedural quad below stays as the fallback and still supplies the rider and headlight.
let atvGlb = null, atvP = null;
export function loadAtvModel() { if (!atvP) atvP = new GLTFLoader().loadAsync(`${(import.meta.env && import.meta.env.BASE_URL) || '/'}models/props/atv.glb`).then(g => { atvGlb = g.scene; }).catch(() => {}); return atvP; }
export function buildQuad(night) {
  const q = buildQuadProc(night); if (!atvGlb) return q;
  const keep = new Set([q.rider, q.hlight, q.hlight && q.hlight.target]); [...q.body.children].forEach(c => { if (!keep.has(c)) q.body.remove(c); });
  const model = atvGlb.clone(true), wheels = [], fronts = []; model.traverse(o => { if (o.isMesh) o.castShadow = true; });
  for (const n of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) { const sp = model.getObjectByName(n); if (!sp) continue; const st = new THREE.Group(); st.position.copy(sp.position); sp.position.set(0, 0, 0); model.add(st); st.add(sp); wheels.push(sp); if (n[6] === 'f') fronts.push(st); }
  q.body.add(model); q.rider.position.set(0, -.2, -.12); // sit the rider on the new seat, hands on the new bars
  return { ...q, wheels, fronts, bars: new THREE.Group() };
}
function buildQuadProc(night) {
  const quad = new THREE.Group(), body = new THREE.Group(); quad.add(body); const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const red = new THREE.MeshPhysicalMaterial({ color: '#C4261F', roughness: .38, clearcoat: .7, clearcoatRoughness: .25 }), blk = new THREE.MeshStandardMaterial({ color: '#16171B', roughness: .85 }), gry = new THREE.MeshStandardMaterial({ color: '#A4AAB4', roughness: .35, metalness: .7 }), rub = new THREE.MeshStandardMaterial({ color: '#1B1A19', roughness: 1 }), yel = new THREE.MeshStandardMaterial({ color: '#E8A81C', roughness: .4, metalness: .3 });
  const add = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; body.add(o); return o; };
  const limb = (a, b, r1, r2, m, parent = body) => { const d = b.clone().sub(a), l = d.length(), o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, l, 8), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.castShadow = true; parent.add(o); const s = new THREE.Mesh(new THREE.SphereGeometry(r1, 8, 6), m); s.position.copy(a); parent.add(s); return o; };
  const ex = (pts, depth, mat, bev = .06) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 8 }); g.rotateY(Math.PI / 2); g.translate(-depth / 2, 0, 0); return g; };
  // main plastics: side profile (x = forward, y = up) extruded across the width with rounded bevels
  const prof = [[-1.0, .62], [-1.02, .86], [-.9, .98], [-.5, 1.02], [-.15, 1.1], [.2, 1.16], [.5, 1.1], [.82, .98], [1.04, .86], [1.1, .7], [1.0, .58], [.4, .5], [-.4, .5]];
  add(ex(prof, .5, red, .07), red);
  // grille/bumper + front nose details
  add(new THREE.TorusGeometry(.42, .03, 6, 16, Math.PI), blk, 0, .7, -1.2).rotation.x = Math.PI / 2; add(new THREE.BoxGeometry(.5, .09, .04), blk, 0, .72, -1.17);
  for (const sd of [-1, 1]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(.24, .14, .08), new THREE.MeshStandardMaterial({ color: '#FFF4C8', emissive: '#FFF0B0', emissiveIntensity: night ? 2.2 : .5, roughness: .1 })); hl.position.set(sd * .27, .96, -1.1); hl.rotation.x = .25; body.add(hl); const rim = new THREE.Mesh(new THREE.BoxGeometry(.28, .18, .05), blk); rim.position.set(sd * .27, .96, -1.07); body.add(rim); }
  // fenders: arch over each wheel
  const arch = (r0, r1, w) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1, .25, Math.PI - .25, false); sh.absarc(0, 0, r0, Math.PI - .25, .25, true); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }); g.translate(0, 0, -w / 2); return g; };
  for (const [x, z] of [[-.72, -.92], [.72, -.92], [-.72, .88], [.72, .88]]) { const m = add(arch(.5, .56, .34), red, x, .43, z); m.rotation.y = Math.PI / 2; add(new THREE.BoxGeometry(.3, .03, .55), red, x * 1.05, .55 + .26, z).rotation.z = 0; }
  // seat, tank cover, racks
  add(ex([[-.72, 1.0], [-.6, 1.12], [-.1, 1.16], [.3, 1.14], [.34, 1.02], [-.5, .96]], .42, blk, .05), blk, 0, 0, 0.35).position.set(0, .04, .35);
  add(new THREE.BoxGeometry(.8, .035, .55), blk, 0, 1.2, -.95); for (const sd of [-1, 1]) add(new THREE.BoxGeometry(.03, .1, .55), blk, sd * .4, 1.22, -.95);
  add(new THREE.BoxGeometry(.86, .035, .75), blk, 0, 1.05, 1.1); for (const sd of [-1, 1]) { add(new THREE.BoxGeometry(.03, .14, .75), blk, sd * .43, 1.12, 1.1); add(new THREE.BoxGeometry(.86, .03, .03), blk, 0, 1.08, 1.45 - sd * .02); }
  // frame tubes, A-arms, springs
  for (const sd of [-1, 1]) { limb(V(sd * .3, .55, -.95), V(sd * .3, .55, .88), .035, .035, blk); limb(V(sd * .3, .55, -.2), V(sd * .35, .95, -.2), .03, .03, blk); for (const z of [-.92, .88]) { limb(V(sd * .25, .52, z * .7), V(sd * .66, .43, z), .03, .03, blk); limb(V(sd * .25, .72, z * .7), V(sd * .66, .52, z), .03, .03, blk);
      const a = V(sd * .42, .86, z * .9), b = V(sd * .6, .5, z); limb(a, b, .04, .04, blk); const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, p = a.clone().lerp(b, .15 + t * .6); const ang = t * Math.PI * 2 * 6; pts.push(p.add(V(Math.cos(ang) * .07, 0, Math.sin(ang) * .07))); } const sp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .012, 4), yel); body.add(sp); } }
  // exhaust + rear light
  { const mf = new THREE.Mesh(new THREE.CylinderGeometry(.07, .06, .6, 10), gry); mf.rotation.x = Math.PI / 2; mf.position.set(.52, .62, .95); body.add(mf); const tl = new THREE.Mesh(new THREE.BoxGeometry(.3, .07, .04), new THREE.MeshStandardMaterial({ color: '#FF2A20', emissive: '#FF2A20', emissiveIntensity: night ? 2 : .6 })); tl.position.set(0, .96, 1.24); body.add(tl); }
  // handlebar group (steers)
  const bars = new THREE.Group(); bars.position.set(0, 1.3, -.4); body.add(bars); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1.0, 8), blk); b.rotation.z = Math.PI / 2; bars.add(b); for (const sd of [-1, 1]) { const gp = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .15, 8), rub); gp.rotation.z = Math.PI / 2; gp.position.x = sd * .46; bars.add(gp); const lv = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .17), gry); lv.position.set(sd * .38, 0, -.09); bars.add(lv); const mr = new THREE.Mesh(new THREE.BoxGeometry(.13, .09, .015), blk); mr.position.set(sd * .4, .2, .02); bars.add(mr); limb(V(sd * .4, 0, 0), V(sd * .4, .17, .02), .012, .012, blk, bars); } limb(V(0, 0, 0), V(0, -.32, .1), .035, .035, blk, bars); const cl2 = new THREE.Mesh(new THREE.BoxGeometry(.2, .06, .12), blk); cl2.position.set(0, .04, .02); bars.add(cl2); }
  // wheels: lathe tyre with rounded shoulders, tread blocks, alloy rim, brake disc
  const tyreG = new THREE.LatheGeometry([[.24, -.18], [.3, -.2], [.38, -.18], [.42, -.11], [.435, 0], [.42, .11], [.38, .18], [.3, .2], [.24, .18]].map(p => new THREE.Vector2(p[0], p[1])), 32); tyreG.rotateZ(Math.PI / 2);
  const wheels = [], fronts = []; for (const [x, z, fr] of [[-.72, -.92, 1], [.72, -.92, 1], [-.72, .88, 0], [.72, .88, 0]]) {
    const piv = new THREE.Group(), w = new THREE.Group(); piv.position.set(x, .43, z); piv.add(w); body.add(piv); if (fr) fronts.push(piv); const sd = Math.sign(x);
    const t = new THREE.Mesh(tyreG, rub); t.castShadow = true; w.add(t);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, kn = new THREE.Mesh(new THREE.BoxGeometry(.3, .055, .075), rub); kn.position.set(0, Math.cos(a) * .44, Math.sin(a) * .44); kn.rotation.x = a; kn.rotation.y = (k % 2 ? 1 : -1) * .35; w.add(kn); }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.235, .235, .3, 18), gry); rim.rotation.z = Math.PI / 2; w.add(rim); const dish = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .02, 14), blk); dish.rotation.z = Math.PI / 2; dish.position.x = sd * .155; w.add(dish);
    for (let k = 0; k < 6; k++) { const spk = new THREE.Mesh(new THREE.BoxGeometry(.03, .04, .2), gry); spk.position.x = sd * .16; spk.rotation.x = k / 6 * Math.PI * 2; spk.position.y = Math.sin(k / 6 * Math.PI * 2) * 0; w.add(spk); const sp2 = new THREE.Group(); sp2.rotation.x = k / 6 * Math.PI * 2; const s3 = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .21), gry); s3.position.set(sd * .165, 0, .11); sp2.add(s3); w.add(sp2); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .08, 8), blk); hub.rotation.z = Math.PI / 2; hub.position.x = sd * .17; w.add(hub); wheels.push(w); }
  // rider: hunter jacket, helmet + goggles, gloves, boots; arms on the bars, boots on the footboards
  const rider = new THREE.Group(); body.add(rider); const jk = new THREE.MeshStandardMaterial({ color: '#566A3A', roughness: .95 }), jk2 = new THREE.MeshStandardMaterial({ color: '#3F4F2B', roughness: 1 }), pants = new THREE.MeshStandardMaterial({ color: '#4B4034', roughness: .95 }), skin = new THREE.MeshStandardMaterial({ color: '#D9A47A', roughness: .8 }), hm = new THREE.MeshPhysicalMaterial({ color: '#2B3A2A', roughness: .4, clearcoat: .6 });
  const hip = V(0, 1.12, .42), sho = V(0, 1.78, .08), neck = V(0, 1.86, .0);
  limb(hip, sho, .19, .22, jk, rider); const bellyPack = new THREE.Mesh(new THREE.BoxGeometry(.34, .3, .14), jk2); bellyPack.position.set(0, 1.55, .3); bellyPack.rotation.x = .25; rider.add(bellyPack);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), skin); hd.position.set(0, 1.98, -.06); rider.add(hd); const hl = new THREE.Mesh(new THREE.SphereGeometry(.23, 16, 12, 0, Math.PI * 2, 0, Math.PI * .68), hm); hl.position.set(0, 2.02, -.05); hl.castShadow = true; rider.add(hl); const peak = new THREE.Mesh(new THREE.BoxGeometry(.3, .02, .18), hm); peak.position.set(0, 2.1, -.28); peak.rotation.x = -.25; rider.add(peak);
  const gg = new THREE.Mesh(new THREE.BoxGeometry(.32, .1, .08), new THREE.MeshStandardMaterial({ color: '#10161A', roughness: .15, metalness: .4 })); gg.position.set(0, 2.0, -.25); rider.add(gg);
  for (const sd of [-1, 1]) { const sh = V(sd * .26, 1.72, .08), el = V(sd * .42, 1.5, -.2), hand = V(sd * .46, 1.32, -.42); limb(sh, el, .075, .065, jk, rider); limb(el, hand, .065, .055, jk, rider); const gl = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), rub); gl.position.copy(hand); rider.add(gl);
    const hp = V(sd * .17, 1.1, .42), kn = V(sd * .36, 1.18, -.08), ft = V(sd * .38, .66, -.18); limb(hp, kn, .11, .09, pants, rider); limb(kn, ft, .09, .075, pants, rider); const bt = new THREE.Mesh(new THREE.BoxGeometry(.14, .12, .3), blk); bt.position.set(sd * .38, .58, -.22); bt.castShadow = true; rider.add(bt); const fb = new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .5), blk); fb.position.set(sd * .46, .5, -.1); body.add(fb); }
  const hlight = night ? new THREE.SpotLight('#FFF1C0', 220, 60, .55, .5, 1.2) : null; if (hlight) { hlight.position.set(0, 1.1, -1.4); hlight.target.position.set(0, .3, -16); body.add(hlight, hlight.target); }
  return { quad, body, wheels, fronts, bars, rider, hlight };
}

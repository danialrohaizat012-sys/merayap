// Builds public/models/cars/rare_cars.glb from a 37 MB open-wheel race car GLB (2k PBR textures, 329k triangles).
// The original livery carries real sponsor and tobacco logos, so every texture is dropped: the body is recoloured per vertex
// from the livery's white/red/black regions (sampled from a 512 px raw RGB copy, box-blurred 7 px so logo lettering vanishes), with our own palettes. Wheels, cockpit and glass get flat colours.
// Usage: node scripts/build-f1-car.mjs <source.glb> <body512.raw> [out.glb]
// Output faces +x, stands on y = 0, scaled to ~4.5 m. One mesh per palette (named by key), each carries userData len/wid/h like the other pack cars.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };

const [src, rawPath, out = 'public/models/cars/rare_cars.glb'] = process.argv.slice(2);
const buf = readFileSync(src), jl = buf.readUInt32LE(12), J = JSON.parse(buf.slice(20, 20 + jl).toString()), BIN = buf.slice(20 + jl + 8);
const tex = readFileSync(rawPath), TS = 512;

const CT = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array, 5120: Int8Array, 5122: Int16Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function read(ai) {
  const a = J.accessors[ai], bv = J.bufferViews[a.bufferView], n = NC[a.type], C = CT[a.componentType], off = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * C.BYTES_PER_ELEMENT;
  const res = new C(a.count * n), dv = new DataView(BIN.buffer, BIN.byteOffset);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) { const p = off + i * stride + k * C.BYTES_PER_ELEMENT; res[i * n + k] = C === Float32Array ? dv.getFloat32(p, true) : C === Uint16Array ? dv.getUint16(p, true) : C === Uint32Array ? dv.getUint32(p, true) : C === Uint8Array ? dv.getUint8(p) : 0; }
  return res;
}
// world matrices (the scene root is node 8, the rest are its children)
const world = new Array(J.nodes.length);
(function walk(i, parent) {
  const n = J.nodes[i], m = new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1])));
  world[i] = parent ? parent.clone().multiply(m) : m; (n.children || []).forEach(c => walk(c, world[i]));
})(J.scenes[0].nodes[0], null);

// livery sampler: classify the body texture at a uv into white / red / dark / other
function livery(u, v) {
  const x = Math.min(TS - 1, Math.max(0, Math.floor((u % 1 + 1) % 1 * TS))), y = Math.min(TS - 1, Math.max(0, Math.floor((v % 1 + 1) % 1 * TS))), o = (y * TS + x) * 3, r = tex[o], g = tex[o + 1], b = tex[o + 2];
  if (r > 150 && g < 130 && b < 120 && r - g > 50) return 'r'; // blurred copy: only large colour regions survive, logo lettering averages out
  if (r < 85 && g < 85 && b < 85) return 'd';
  return 'w';
}
const C = h => new THREE.Color(h);
const PALETTES = {
  f1_hitam: { w: C('#EAD9A0'), r: C('#C8962A'), d: C('#16161A'), o: C('#EAD9A0'), tyre: C('#17171A'), rim: C('#B8942E'), dark: C('#1B1B1F'), seat: C('#26262B'), glass: C('#0B0F14') },
  f1_biru: { w: C('#F2F2EE'), r: C('#2D5FA8'), d: C('#1A1D24'), o: C('#F2F2EE'), tyre: C('#17171A'), rim: C('#C9CCD0'), dark: C('#1B1B1F'), seat: C('#26262B'), glass: C('#0B0F14') },
};

// vertex-cluster decimation: cell size in metres per material class
const CELL = { body_mat: 0.03, wheels_mat: 0.05, bottom_details_mat: 0.09, interior_mat: 0.05, glass_details_mat: 0.05 };
const parts = []; // {pos[], tri[], cls, uv-class[]}
J.nodes.forEach((n, ni) => {
  if (n.mesh == null) return;
  const M = world[ni], nm = new THREE.Matrix3().getNormalMatrix(M);
  for (const p of J.meshes[n.mesh].primitives) {
    const mat = J.materials[p.material].name, P = read(p.attributes.POSITION), UV = p.attributes.TEXCOORD_0 != null ? read(p.attributes.TEXCOORD_0) : null, I = p.indices != null ? read(p.indices) : null;
    const cs = CELL[mat], cell = new Map(), remap = new Int32Array(P.length / 3), pos = [], acc = [], cnt = [], cls = [];
    const v = new THREE.Vector3();
    for (let i = 0; i < P.length / 3; i++) {
      v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(M);
      const key = Math.floor(v.x / cs) + ',' + Math.floor(v.y / cs) + ',' + Math.floor(v.z / cs);
      let id = cell.get(key);
      if (id === undefined) { id = pos.length; cell.set(key, id); pos.push([0, 0, 0]); cnt.push(0); cls.push({ w: 0, r: 0, d: 0, o: 0 }); }
      pos[id][0] += v.x; pos[id][1] += v.y; pos[id][2] += v.z; cnt[id]++;
      if (mat === 'body_mat' && UV) cls[id][livery(UV[i * 2], UV[i * 2 + 1])]++;
      remap[i] = id;
    }
    const tri = [], seen = new Set();
    for (let t = 0; t < (I ? I.length : P.length / 3); t += 3) {
      const a = remap[I ? I[t] : t], b = remap[I ? I[t + 1] : t + 1], c = remap[I ? I[t + 2] : t + 2];
      if (a === b || b === c || a === c) continue;
      const k = [a, b, c].sort((x, y) => x - y).join('_'); if (seen.has(k)) continue; seen.add(k); tri.push(a, b, c);
    }
    parts.push({ mat, pos: pos.map((q, i) => q.map(x => x / cnt[i])), cls, tri });
  }
});
// majority-vote smoothing of the body colour class over mesh neighbours: removes the speckle where UV islands of different colours meet
for (const p of parts) if (p.mat === 'body_mat') for (let pass = 0; pass < 4; pass++) {
  const nb = p.pos.map(() => ({ w: 0, r: 0, d: 0, o: 0 }));
  for (let t = 0; t < p.tri.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) { const ca = p.cls[p.tri[t + b]], best = Object.entries(ca).sort((x, y) => y[1] - x[1])[0][0]; nb[p.tri[t + a]][best]++; }
  p.cls = p.cls.map((c, i) => { const best = Object.entries(c).sort((x, y) => y[1] - x[1])[0][0], o = { w: 0, r: 0, d: 0, o: 0 }; o[best] = 1.5; for (const k in o) o[k] += nb[i][k]; return o; });
}
console.log('after decimation:', parts.map(p => p.mat + ':' + p.tri.length / 3).join(' '), 'total tris', parts.reduce((s, p) => s + p.tri.length / 3, 0));

// bounds -> turn so the nose (front wheels at +z) points +x, centre on x/z, wheels on y = 0, scale to 4.5 m
const bb = new THREE.Box3(); parts.forEach(p => p.pos.forEach(q => bb.expandByPoint(new THREE.Vector3(...q))));
const size = bb.getSize(new THREE.Vector3()), k = 4.5 / size.z, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
console.log('source size', size.toArray().map(x => +x.toFixed(2)), 'scale', k.toFixed(3));

const root = new THREE.Group(); root.name = 'Cars';
for (const [key, pal] of Object.entries(PALETTES)) {
  const posA = [], colA = [], idx = []; let base = 0;
  for (const p of parts) {
    // flat colour per vertex; split-by-class so one shared vertex can't smear body colours across wheel/cockpit
    for (let i = 0; i < p.pos.length; i++) {
      const [x, y, z] = p.pos[i]; posA.push((z - cz) * k, y * k - bb.min.y * k, -(x - cx) * k); // z -> x (forward), x -> -z
      let col;
      if (p.mat === 'body_mat') { const c = p.cls[i], best = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; col = best === 'd' && y * k - bb.min.y * k > 0.2 ? pal.w : pal[best]; } // dark texture regions (big black lettering) only stay dark low down, on the floor
      else if (p.mat === 'wheels_mat') col = /* tyre vs rim vs suspension by height off the ground and radius */ pal.tyre;
      else if (p.mat === 'interior_mat') col = pal.seat;
      else if (p.mat === 'glass_details_mat') col = pal.glass;
      else col = pal.dark;
      colA.push(col.r, col.g, col.b);
    }
    for (const t of p.tri) idx.push(t + base); base += p.pos.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); g.setIndex(idx);
  // x forward rotation flips handedness check: z->x, x->-z is a proper rotation (+90 deg about y), winding is preserved
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .15, side: THREE.DoubleSide })); m.name = key;
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3());
  m.userData = { len: +s.x.toFixed(2), wid: +s.z.toFixed(2), h: +s.y.toFixed(2) };
  root.add(m);
}
const scene = new THREE.Scene(); scene.add(root);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
writeFileSync(out, Buffer.from(glb)); console.log('wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB');

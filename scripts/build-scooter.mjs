// Builds public/models/props/scooter.glb from "es.obj" (a retro electric scooter, 155k verts / ~300k tris, flat-colour textures).
// The textures are plain colour patches, so they are sampled per triangle and baked into vertex colours (no textures shipped).
// The body-paint colour (dark green patch) goes to its own mesh "paint" so the game can recolour it; everything else is mesh "trim".
// Output faces +x, wheels on y = 0, real size (~2.1 m). Usage: node scripts/build-scooter.mjs <es.obj> <body.raw 512> <wheel.raw 512> [out.glb]
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, bodyRaw, wheelRaw, out = 'public/models/props/scooter.glb'] = process.argv.slice(2);
const TEX = { es_body: readFileSync(bodyRaw), es_wheel: readFileSync(wheelRaw) }, TS = 512;
const CELL = +process.env.CELL || 0.012;
const V = [], VT = [], tris = []; let mtl = '';
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
  else if (l.startsWith('vt ')) { const a = l.split(/\s+/); VT.push([+a[1], +a[2]]); }
  else if (l.startsWith('usemtl ')) mtl = l.slice(7).trim();
  else if (l.startsWith('f ')) { const ix = l.trim().split(/\s+/).slice(1).map(t => t.split('/').map(n => +n - 1)); for (let i = 1; i < ix.length - 1; i++) tris.push({ mtl, c: [ix[0], ix[i], ix[i + 1]] }); }
}
const PAINT = [0x37, 0x43, 0x3e]; // body paint patch in the body texture
const GLASS = [0xa8, 0xc6, 0xd4];
function colourOf(t) {
  if (t.mtl === 'es_glass') return { rgb: GLASS, paint: false };
  const tex = TEX[t.mtl]; let u = 0, v = 0; for (const c of t.c) { u += VT[c[1]][0] / 3; v += VT[c[1]][1] / 3; }
  const x = Math.min(TS - 1, Math.max(0, Math.floor(((u % 1) + 1) % 1 * TS))), y = Math.min(TS - 1, Math.max(0, Math.floor((1 - ((v % 1) + 1) % 1) * TS))), o = (y * TS + x) * 3, rgb = [tex[o], tex[o + 1], tex[o + 2]];
  const paint = t.mtl === 'es_body' && Math.hypot(rgb[0] - PAINT[0], rgb[1] - PAINT[1], rgb[2] - PAINT[2]) < 24;
  return { rgb, paint };
}
// world: +z (front) -> +x, wheels at y=0, centred on x
const bb = new THREE.Box3(); V.forEach(v => bb.expandByPoint(new THREE.Vector3(...v)));
const cx = (bb.min.z + bb.max.z) / 2, tf = v => new THREE.Vector3(v[2] - cx, v[1] - bb.min.y, -v[0]);
function emit(name, list, tint) {
  // cluster by position only (paint and trim are already separate lists); a cluster's colour is the mean colour of the triangles that touch it
  const cell = new Map(), pos = [], acc = [], idx = [], seen = new Set();
  for (const t of list) {
    const lin = t.col.rgb.map(c => Math.pow(c / 255, 2.2)), ids = t.c.map(c => { const p = tf(V[c[0]]), key = Math.round(p.x / CELL) + ',' + Math.round(p.y / CELL) + ',' + Math.round(p.z / CELL); let id = cell.get(key); if (id === undefined) { id = pos.length; cell.set(key, id); pos.push(p); acc.push([0, 0, 0, 0]); } const a = acc[id]; a[0] += lin[0]; a[1] += lin[1]; a[2] += lin[2]; a[3]++; return id; });
    if (ids[0] === ids[1] || ids[1] === ids[2] || ids[0] === ids[2]) continue; const k = [...ids].sort((a, b) => a - b).join('_'); if (seen.has(k)) continue; seen.add(k); idx.push(...ids);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap(p => p.toArray()), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(acc.flatMap(a => tint ? [1, 1, 1] : [a[0] / a[3], a[1] / a[3], a[2] / a[3]]), 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: tint ? .35 : .6, metalness: tint ? .1 : .2, color: tint ? new THREE.Color(tint) : 0xffffff, side: THREE.DoubleSide })); m.name = name; console.log(name, 'tris', idx.length / 3); return m;
}
const col = tris.map(colourOf); tris.forEach((t, i) => { t.col = col[i]; });
const root = new THREE.Group(); root.name = 'Scooter';
root.add(emit('paint', tris.filter(t => t.col.paint), '#37433E')); root.add(emit('trim', tris.filter(t => !t.col.paint)));
const sz = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()); root.userData = { len: +sz.x.toFixed(2), wid: +sz.z.toFixed(2), h: +sz.y.toFixed(2) };
const sc = new THREE.Scene(); sc.add(root);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(sc, res, rej, { binary: true }));
writeFileSync(out, Buffer.from(glb)); console.log('size', sz.toArray().map(x => +x.toFixed(2)), 'wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB');

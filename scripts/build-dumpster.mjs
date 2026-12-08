// Builds public/models/props/dumpster.glb from a dumpster OBJ (objects: Dumpster body, two Covers (lids), four Wheels; ~4k tris, no usable materials).
// Output: height 1 (y 0..1 for the body incl. lids), centred on x/z. Meshes: 'body' and 'lid' (white, the game tints them) and 'wheel' (dark).
// Usage: node scripts/build-dumpster.mjs <source.obj> [out.glb]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, out = 'public/models/props/dumpster.glb'] = process.argv.slice(2);
const V = [], G = {}; let cur = null;
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
  else if (l.startsWith('o ')) { cur = l.slice(2).trim(); G[cur] = []; }
  else if (l.startsWith('f ') && cur) { const ix = l.trim().split(/\s+/).slice(1).map(t => +t.split('/')[0] - 1); for (let i = 1; i < ix.length - 1; i++) G[cur].push([ix[0], ix[i], ix[i + 1]]); }
}
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; V.forEach(v => v.forEach((c, i) => { mn[i] = Math.min(mn[i], c); mx[i] = Math.max(mx[i], c); }));
console.log('bounds', mn.map(x => +x.toFixed(2)), mx.map(x => +x.toFixed(2)), Object.entries(G).map(([n, f]) => n + ':' + f.length));
const k = 1 / (mx[1] - mn[1]), T = v => [(v[0] - (mn[0] + mx[0]) / 2) * k, (v[1] - mn[1]) * k, (v[2] - (mn[2] + mx[2]) / 2) * k];
const kind = n => /wheel/i.test(n) ? 'wheel' : /cover/i.test(n) ? 'lid' : 'body';
const parts = {};
for (const [name, faces] of Object.entries(G)) { const kd = kind(name); (parts[kd] ||= []).push(...faces); }
const root = new THREE.Group(); root.name = 'Dumpster';
for (const [kd, faces] of Object.entries(parts)) {
  const remap = new Map(), pos = [], idx = [];
  for (const f of faces) for (const v of f) if (!remap.has(v)) { remap.set(v, pos.length / 3); pos.push(...T(V[v]).map(c => +c.toFixed(4))); }
  for (const f of faces) idx.push(...f.map(v => remap.get(v)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: kd === 'wheel' ? '#1B1B1F' : '#FFFFFF', roughness: .65, metalness: kd === 'wheel' ? 0 : .15, side: THREE.DoubleSide })); m.name = kd; root.add(m); console.log(kd, 'tris', idx.length / 3);
}
const scene = new THREE.Scene(); scene.add(root);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
mkdirSync(out.replace(/[^/]+$/, ''), { recursive: true }); writeFileSync(out, Buffer.from(glb)); console.log('wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB', 'size m', mx.map((m, i) => +(m - mn[i]).toFixed(2)));

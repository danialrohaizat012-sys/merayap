// Builds public/models/props/backpack.glb from a backpack OBJ (2 groups: backpack, backpack_strap; ~9.8k verts, no materials).
// Output: height 1 (y 0..1), centred on x/z, front (the side that faces away from the wearer's back) toward +z, one mesh 'bag' (white; the game tints it). The model's own shoulder straps are dropped: the avatar keeps its fitted straps.
// The bag is vertex-cluster decimated (cell CELL of its height).
// Usage: node scripts/build-backpack.mjs <source.obj> [out.glb]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, out = 'public/models/props/backpack.glb'] = process.argv.slice(2), FLIP = process.env.FLIP === '1';
const V = [], G = {}; let cur = null;
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
  else if (l.startsWith('g ')) { cur = l.slice(2).trim(); G[cur] = []; }
  else if (l.startsWith('f ') && cur) { const ix = l.trim().split(/\s+/).slice(1).map(t => +t.split('/')[0] - 1); for (let i = 1; i < ix.length - 1; i++) G[cur].push([ix[0], ix[i], ix[i + 1]]); }
}
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; V.forEach(v => v.forEach((c, i) => { mn[i] = Math.min(mn[i], c); mx[i] = Math.max(mx[i], c); }));
const k = 1 / (mx[1] - mn[1]), s = FLIP ? -1 : 1, T = v => [(v[0] - (mn[0] + mx[0]) / 2) * k * s, (v[1] - mn[1]) * k, (v[2] - (mn[2] + mx[2]) / 2) * k * s];
const root = new THREE.Group(); root.name = 'Backpack';
const CELL = +process.env.CELL || .006;
for (const [name, faces] of Object.entries(G)) {
  if (name !== 'backpack') continue;
  const cellMap = new Map(), acc = [], cnt = [], remap = new Map();
  for (const f of faces) for (const v of f) if (!remap.has(v)) { const p = T(V[v]), key = p.map(c => Math.floor(c / CELL)).join(','); let id = cellMap.get(key); if (id === undefined) { id = acc.length; cellMap.set(key, id); acc.push([0, 0, 0]); cnt.push(0); } acc[id][0] += p[0]; acc[id][1] += p[1]; acc[id][2] += p[2]; cnt[id]++; remap.set(v, id); }
  const pos = acc.flatMap((a, i) => a.map(c => c / cnt[i])), idx = [], seen = new Set();
  for (const f of faces) { const t = f.map(v => remap.get(v)); if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const key = [...t].sort((x, y) => x - y).join('_'); if (seen.has(key)) continue; seen.add(key); idx.push(...t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .7, side: THREE.DoubleSide })); m.name = 'bag'; root.add(m); console.log(m.name, 'tris', idx.length / 3);
}
const scene = new THREE.Scene(); scene.add(root);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
mkdirSync(out.replace(/[^/]+$/, ''), { recursive: true }); writeFileSync(out, Buffer.from(glb)); console.log('wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB', 'size', mx.map((m, i) => +(m - mn[i]).toFixed(1)));

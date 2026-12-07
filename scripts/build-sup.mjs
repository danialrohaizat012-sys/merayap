// Builds a light GLB from a stand-up paddle board OBJ (203k tris, one untextured mesh, mm units).
// Vertex-cluster decimation, then recolour by height/position (deck pad vs hull). Output: nose +x, length 3.2 m, deck top at y ~ .12, centred.
// Usage: node scripts/build-sup.mjs <source.obj> [out.glb]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, out = 'public/models/props/sup.glb'] = process.argv.slice(2), CELL = +process.env.CELL || .012, LEN = +process.env.LEN || 3.2;
const V = [], F = [];
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
  else if (l.startsWith('f ')) { const ix = l.trim().split(/\s+/).slice(1).map(t => +t.split('/')[0] - 1); for (let i = 1; i < ix.length - 1; i++) F.push([ix[0], ix[i], ix[i + 1]]); }
}
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; V.forEach(v => v.forEach((c, i) => { mn[i] = Math.min(mn[i], c); mx[i] = Math.max(mx[i], c); }));
const k = LEN / (mx[0] - mn[0]), T = v => [(v[0] - (mn[0] + mx[0]) / 2) * k, (v[1] - mn[1]) * k, (v[2] - (mn[2] + mx[2]) / 2) * k];
console.log('size mm', mx.map((m, i) => +(m - mn[i]).toFixed(0)), 'scale', k);
const cell = new Map(), pos = [], cnt = [], remap = new Int32Array(V.length);
V.forEach((v, i) => { const p = T(v), key = Math.floor(p[0] / CELL) + ',' + Math.floor(p[1] / CELL) + ',' + Math.floor(p[2] / CELL); let id = cell.get(key); if (id === undefined) { id = pos.length; cell.set(key, id); pos.push([0, 0, 0]); cnt.push(0); } pos[id][0] += p[0]; pos[id][1] += p[1]; pos[id][2] += p[2]; cnt[id]++; remap[i] = id; });
const P = pos.map((p, i) => p.map(x => x / cnt[i])), idx = [], seen = new Set();
for (const f of F) { const a = remap[f[0]], b = remap[f[1]], c = remap[f[2]]; if (a === b || b === c || a === c) continue; const key = [a, b, c].sort((x, y) => x - y).join('_'); if (seen.has(key)) continue; seen.add(key); idx.push(a, b, c); }
const H = Math.max(...P.map(p => p[1])), cols = P.map(p => { const top = p[1] > H * .92, edge = Math.abs(p[2]) > .3 * .85; return top ? (edge ? new THREE.Color('#F2EEE4') : new THREE.Color('#2FA4B8')) : new THREE.Color('#F2EEE4'); });
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols.flatMap(c => [c.r, c.g, c.b]), 3)); g.setIndex(idx); g.computeVertexNormals();
const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide })); m.name = 'sup';
const scene = new THREE.Scene(); scene.add(m); console.log('verts', P.length, 'tris', idx.length / 3, 'height', H.toFixed(3));
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
mkdirSync(out.replace(/[^/]+$/, ''), { recursive: true }); writeFileSync(out, Buffer.from(glb)); console.log('wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB');

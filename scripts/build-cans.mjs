// Builds public/models/props/cans.glb from Waste_Tins_and_Cans.obj (7 cans: 4 rusty tins, a Pepsi-style can, a crushed Sprite-style can, a crushed plain can).
// No .mtl was supplied, so colours are baked per vertex by material name. Each can is its own named mesh, centred on x/z, standing on y 0, normalised to height 0.5.
// Pepsi / Sprite are real brands: the OBJ has no textures so only colour hints are used, no logos. Usage: node scripts/build-cans.mjs <source.obj> [out.glb]
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, out = 'public/models/props/cans.glb'] = process.argv.slice(2);
const COL = { Tin: '#A8714C', Top: '#CBD0D8', Bottom: '#CBD0D8', Pepsi: '#2E63B8', Sprite: '#43A85F', Body: '#B9C0CA' };
const NAME = { Rusty_CAn_Cylinder: 'tin1', 'Rusty_CAn.001_Cylinder.001': 'tin2', 'Rusty_CAn.002_Cylinder.002': 'tin3', 'Rusty_CAn.003_Cylinder.003': 'tin4', 'Cylinder_Cylinder.004': 'soda1', 'Soda_can_crushed_Cylinder.005': 'soda2', 'Soda_Can_slightly_crushed_Cylinder.006': 'soda3' };
const V = [], G = {}; let cur = null, mat = 'Tin';
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
  else if (l.startsWith('o ')) { cur = l.slice(2).trim(); G[cur] = []; }
  else if (l.startsWith('usemtl ')) mat = l.slice(7).trim();
  else if (l.startsWith('f ') && cur) { const ix = l.trim().split(/\s+/).slice(1).map(t => +t.split('/')[0] - 1); for (let i = 1; i < ix.length - 1; i++) G[cur].push([mat, ix[0], ix[i], ix[i + 1]]); }
}
const KEEP = new Set(['tin1', 'soda1', 'soda2', 'soda3']); // one rusty tin is enough (the other three are copies)
const root = new THREE.Group(); root.name = 'Cans';
for (const [name, faces] of Object.entries(G)) {
  if (!KEEP.has(NAME[name])) continue;
  const pts = faces.flatMap(f => f.slice(1).map(i => V[i])); const mn = [0, 1, 2].map(a => Math.min(...pts.map(p => p[a]))), mx = [0, 1, 2].map(a => Math.max(...pts.map(p => p[a])));
  const k = .5 / (mx[1] - mn[1]), pos = [], col = [], c = new THREE.Color();
  for (const [m, ...ix] of faces) for (const i of ix) { const v = V[i]; pos.push((v[0] - (mn[0] + mx[0]) / 2) * k, (v[1] - mn[1]) * k, (v[2] - (mn[2] + mx[2]) / 2) * k); c.set(COL[m] || '#999999'); col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 })); m.name = NAME[name] || name; root.add(m); console.log(m.name, 'tris', pos.length / 9);
}
const scene = new THREE.Scene(); scene.add(root);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
writeFileSync(out, Buffer.from(glb)); console.log('wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB');

// Builds public/models/props/broom.glb from a broom OBJ (one object, ~200 verts, bristles at y 0..0.7 and a 2.4 m handle above).
// Colours are baked per vertex (bristles straw yellow, handle brown); no texture. Origin = the bristle tip, +y = along the handle.
// Usage: node scripts/build-broom.mjs <source.obj> [out.glb]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, out = 'public/models/props/broom.glb'] = process.argv.slice(2);
const V = [], F = [];
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
  else if (l.startsWith('f ')) { const ix = l.trim().split(/\s+/).slice(1).map(t => +t.split('/')[0] - 1); for (let i = 1; i < ix.length - 1; i++) F.push([ix[0], ix[i], ix[i + 1]]); }
}
const miny = Math.min(...V.map(v => v[1])), cx = (Math.min(...V.map(v => v[0])) + Math.max(...V.map(v => v[0]))) / 2, cz = (Math.min(...V.map(v => v[2])) + Math.max(...V.map(v => v[2]))) / 2;
const BRISTLE = new THREE.Color('#D2A94A'), BAND = new THREE.Color('#5A3A1C'), HANDLE = new THREE.Color('#8A5A1E');
const pos = [], col = [];
V.forEach(v => { const y = v[1] - miny; pos.push(v[0] - cx, y, v[2] - cz); const c = y < .62 ? BRISTLE : y < .78 ? BAND : HANDLE; col.push(c.r, c.g, c.b); });
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(F.flat()); g.computeVertexNormals();
const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })); m.name = 'broom';
const scene = new THREE.Scene(); scene.add(m);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
mkdirSync(out.replace(/[^/]+$/, ''), { recursive: true }); writeFileSync(out, Buffer.from(glb)); console.log('wrote', out, (glb.byteLength / 1024).toFixed(1) + ' KB', 'tris', F.length);

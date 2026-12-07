// Builds public/models/props/trawler.glb from "fishing boat 2.obj" (a trawler + a 284-unit ocean plane; the .tga texture was not in the zip).
// The ocean plane is dropped, normals are rebuilt, and the boat is painted per vertex by face direction and height (deck tan, lower hull red,
// upper hull blue, cabin white, masts/booms wood). Output: bow +x, waterline y = 0, ~12 m long.
// Usage: node scripts/build-boat.mjs <fishing boat 2.obj> [out.glb]
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, out = 'public/models/props/trawler.glb'] = process.argv.slice(2);
const V = [], F = []; let cur = '', keep = true;
const vObj = [];
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('o ')) { cur = l.slice(2).trim(); keep = !cur.startsWith('Plane'); }
  else if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push(new THREE.Vector3(+a[1], +a[2], +a[3])); vObj.push(keep); }
  else if (l.startsWith('f ') && keep) { const ix = l.trim().split(/\s+/).slice(1).map(t => +t.split('/')[0] - 1); for (let i = 1; i < ix.length - 1; i++) F.push([ix[0], ix[i], ix[i + 1]]); }
}
const used = [...new Set(F.flat())].sort((a, b) => a - b), map = new Map(used.map((v, i) => [v, i]));
const P = used.map(i => V[i]), T = F.map(f => f.map(v => map.get(v)));
const bb = new THREE.Box3().setFromPoints(P), k = 12 / (bb.max.x - bb.min.x), cx = (bb.max.x + bb.min.x) / 2;
// split triangles on the colour-band planes (hull y = 0.8 and 3.2) so the colour boundaries are straight lines, then classify per piece
function clip(tri, y0) { // -> array of triangles (each [Vector3 x3]) fully below or above y0
  const d = tri.map(v => v.y - y0); if (d.every(x => x >= 0) || d.every(x => x <= 0)) return [tri];
  const lone = d[0] * d[1] > 0 ? 2 : d[1] * d[2] > 0 ? 0 : 1, a = tri[lone], b = tri[(lone + 1) % 3], c = tri[(lone + 2) % 3], da = d[lone], db = d[(lone + 1) % 3], dc = d[(lone + 2) % 3];
  const ab = a.clone().lerp(b, da / (da - db)), ac = a.clone().lerp(c, da / (da - dc));
  return [[a, ab, ac], [ab, b, c], [ab, c, ac]];
}
let tris = T.map(t => t.map(i => P[i]));
for (const y0 of [0.8, 3.2]) tris = tris.flatMap(t => clip(t, y0));
const pos = [], col = [];
const DECK = new THREE.Color('#B8966A'), RED = new THREE.Color('#8A2A22'), BLUE = new THREE.Color('#2D5FA8'), WHITE = new THREE.Color('#EEEAE0'), WOOD = new THREE.Color('#7A5A3A');
for (const [a, b, c] of tris) {
  const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(), y = (a.y + b.y + c.y) / 3;
  let C;
  if (y > 12) C = WOOD;                        // masts, booms, rigging
  else if (Math.abs(n.y) > .7) C = y > 6.5 ? WHITE : DECK; // decks tan, cabin roofs white
  else if (y < 0.8) C = RED;                   // lower hull
  else if (y < 3.2) C = BLUE;                  // upper hull
  else C = WHITE;                              // bulwark and cabin walls
  for (const p of [a, b, c]) { pos.push((p.x - cx) * k, p.y * k, p.z * k); col.push(C.r, C.g, C.b); }
}
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, flatShading: true, side: THREE.DoubleSide })); m.name = 'trawler';
g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); m.userData = { len: +s.x.toFixed(2), wid: +s.z.toFixed(2), h: +s.y.toFixed(2) };
const sc = new THREE.Scene(); sc.add(m);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(sc, res, rej, { binary: true }));
writeFileSync(out, Buffer.from(glb)); console.log('tris', tris.length, 'size', s.toArray().map(x => +x.toFixed(2)), 'wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB');

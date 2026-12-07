// Builds public/models/fish/jenggo.glb from a scanned langoustine OBJ (Nephrops norvegicus, 92k verts, cm units, no textures).
// The OBJ is 85 loose parts (body, 2 big claws, 8 walking legs, 2 antennae, swimmerets...). We keep the body, legs and antennae, then re-style the claws
// as the giant freshwater prawn's: the two big claws are stretched along their own axis and slimmed, then coloured electric blue.
// Usage: node scripts/build-jenggo.mjs <source.obj> [out.glb]
// Output: nose +x, body ~1.05 long (matches the procedural creature models), meshes: body, claw_a, claw_b, ant_a, ant_b (pivots at their roots, so the game can sway them).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend(); }); } };
const [src, out = 'public/models/fish/jenggo.glb'] = process.argv.slice(2);
const CLAW_LEN = +process.env.CLAW_LEN || 1.4, CLAW_THIN = +process.env.CLAW_THIN || .85;

const V = [], F = [];
for (const l of readFileSync(src, 'utf8').split('\n')) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
  else if (l.startsWith('f ')) { const ix = l.trim().split(/\s+/).slice(1).map(t => +t.split('/')[0] - 1); for (let i = 1; i < ix.length - 1; i++) F.push([ix[0], ix[i], ix[i + 1]]); }
}
// connected components over shared vertex indices
const par = V.map((_, i) => i), find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
for (const f of F) { const a = find(f[0]); for (const b of [f[1], f[2]]) { const r = find(b); if (r !== a) par[r] = find(a); } }
const comps = new Map(); V.forEach((v, i) => { const r = find(i); if (!comps.has(r)) comps.set(r, { verts: [], bb: new THREE.Box3() }); const c = comps.get(r); c.verts.push(i); c.bb.expandByPoint(new THREE.Vector3(...v)); });
comps.forEach(c => { c.n = c.verts.length; c.ctr = c.bb.getCenter(new THREE.Vector3()); c.set = new Set(c.verts); });
const list = [...comps.values()].sort((a, b) => b.n - a.n);
const body = list[0];
// roles by geometry: big 3k-vertex parts reaching far forward (z > 10) are the claws; tall thin parts above the head are antennae
const claws = list.filter(c => c.n > 3000 && c !== body), ants = list.filter(c => c.bb.max.y > 10 && c.n < 1000);
const legs = list.filter(c => c.n > 2000 && c.n < 2500);
console.log('body', body.n, 'claws', claws.length, 'legs', legs.length, 'antennae', ants.length);
const role = new Map(); list.forEach(c => role.set(c, c === body ? 'body' : claws.includes(c) ? 'claw' : ants.includes(c) ? 'ant' : legs.includes(c) ? 'leg' : (c.ctr.z < -10 ? 'fan' : c.ctr.z < -2.5 ? 'swim' : 'head')));
const compOf = new Int32Array(V.length), compList = list; list.forEach((c, ci) => c.verts.forEach(v => { compOf[v] = ci; }));

// 1. claws: stretch along base->tip, slim across
const P = V.map(v => new THREE.Vector3(...v));
for (const c of claws) {
  let base = null, tip = null; for (const i of c.verts) { if (!base || P[i].z < base.z) base = P[i]; if (!tip || P[i].z > tip.z) tip = P[i]; }
  base = base.clone(); const ax = tip.clone().sub(base).normalize();
  for (const i of c.verts) { const d = P[i].clone().sub(base), al = d.dot(ax), pe = d.sub(ax.clone().multiplyScalar(al)); P[i].copy(base).addScaledVector(ax, al * CLAW_LEN).addScaledVector(pe, CLAW_THIN); }
  c.base = base;
}
// 2. world transform: z (nose) -> x, body length 1.05, centred; y centred on the body
const bb = new THREE.Box3(); body.verts.forEach(i => bb.expandByPoint(P[i]));
const k = 1.05 / (bb.max.z - bb.min.z), cz = (bb.max.z + bb.min.z) / 2, cy = (bb.max.y + bb.min.y) / 2;
const tf = p => new THREE.Vector3((p.z - cz) * k, (p.y - cy) * k, -p.x * k);

// 3. per-role cluster decimation + colour
const CELL = { body: .32, claw: .14, leg: .16, ant: 0, fan: .16, swim: .16, head: .12 };
const COL = { claw: '#1745C8', leg: '#D3E2F2', ant: '#CDAE78', fan: '#1745C8', swim: '#CDB67C', head: '#8A7A4E' };
const TAN = new THREE.Color('#C9B98A'), BAND = new THREE.Color('#2A5E86'), BLUE = new THREE.Color('#1745C8');
function bodyColour(p) { // carapace tan, abdomen fading to banded blue toward the tail
  if (p.z > -1.5) return TAN.clone();
  const t = Math.min(1, (-1.5 - p.z) / 9), seg = Math.floor((-1.5 - p.z) / 1.5), c = TAN.clone().lerp(BLUE, t * .75);
  return seg % 2 ? c.lerp(BAND, .35) : c;
}
// triangles are per component too: collect by remap
const tris = new Map(); list.forEach(c => tris.set(c, []));
for (const f of F) tris.get(list[compOf[f[0]]]).push(f);

function emit(group, name, pivot) { // group: components; geometry in tf space, shifted by pivot
  const pos = [], col = [], idx = [];
  for (const c of group) {
    const r = role.get(c), cs = CELL[r], cell = new Map(), remap = new Map();
    for (const i of c.verts) {
      let id;
      if (cs) { const p = P[i], key = Math.floor(p.x / cs) + ',' + Math.floor(p.y / cs) + ',' + Math.floor(p.z / cs); id = cell.get(key); if (id === undefined) { id = pos.length; cell.set(key, id); pos.push(tf(P[i])); col.push(r === 'body' ? bodyColour(P[i]) : new THREE.Color(COL[r])); } }
      else { id = pos.length; pos.push(tf(P[i])); col.push(r === 'body' ? bodyColour(P[i]) : new THREE.Color(COL[r])); }
      remap.set(i, id);
    }
    const seen = new Set();
    for (const f of tris.get(c)) { const a = remap.get(f[0]), b = remap.get(f[1]), d = remap.get(f[2]); if (a === b || b === d || a === d) continue; const key = [a, b, d].sort((x, y) => x - y).join('_'); if (seen.has(key)) continue; seen.add(key); idx.push(a, b, d); }
  }
  const g = new THREE.BufferGeometry(); const pv = pivot || new THREE.Vector3();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap(p => [p.x - pv.x, p.y - pv.y, p.z - pv.z]), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col.flatMap(c => [c.r, c.g, c.b]), 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .05, side: THREE.DoubleSide })); m.name = name; m.position.copy(pv);
  console.log(name, 'tris', idx.length / 3); return m;
}
const root = new THREE.Group(); root.name = 'Jenggo';
const side = c => (c.ctr.x < 0 ? 0 : 1);
const rest = list.filter(c => !claws.includes(c) && !ants.includes(c));
root.add(emit(rest, 'body'));
claws.sort((a, b) => side(a) - side(b)).forEach((c, i) => root.add(emit([c], 'claw_' + 'ab'[i], tf(c.base))));
ants.sort((a, b) => side(a) - side(b)).forEach((c, i) => { let low = null; for (const j of c.verts) if (!low || P[j].y < low.y) low = P[j]; root.add(emit([c], 'ant_' + 'ab'[i], tf(low))); });
const scene = new THREE.Scene(); scene.add(root);
const glb = await new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
mkdirSync(out.replace(/[^/]+$/, ''), { recursive: true }); writeFileSync(out, Buffer.from(glb)); console.log('wrote', out, (glb.byteLength / 1024).toFixed(0) + ' KB');

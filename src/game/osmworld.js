import * as THREE from 'three';

// Real Kota Bharu road network from OpenStreetMap (c) OpenStreetMap contributors, ODbL. Data: osm-kb.json, made by tools/osm-prep.py.
// 1 km = 250 game units, origin (0,0) = HRPZ, x east, z south. One merged mesh per road class, so the whole town is a handful of draw calls.
const WIDTH = [16, 14, 12, 10, 6.5, 4];
const COLOR = ['#3C3C44', '#3F3F47', '#43434B', '#47474F', '#4D4D55', '#57575E'];
export const OSM_BOUNDS = { x0: -560, x1: 560, z0: -560, z1: 560 };

function ribbonGeo(ways, w) {
  const pos = [], idx = []; let n = 0;
  const disc = (x, z, r) => { const c = n; pos.push(x, 0, z); n++; const S = 10; for (let i = 0; i < S; i++) { const a = i / S * Math.PI * 2; pos.push(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); n++; } for (let i = 0; i < S; i++) idx.push(c, c + 1 + i, c + 1 + (i + 1) % S); };
  for (const way of ways) {
    const p = way.p; if (p.length < 2) continue;
    for (let i = 0; i < p.length - 1; i++) {
      const [x0, z0] = p[i], [x1, z1] = p[i + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, nx = -dz / L * w / 2, nz = dx / L * w / 2;
      pos.push(x0 + nx, 0, z0 + nz, x0 - nx, 0, z0 - nz, x1 + nx, 0, z1 + nz, x1 - nx, 0, z1 - nz);
      idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4;
      if (i === 0) disc(x0, z0, w / 2); disc(x1, z1, w / 2); // round joins and caps: smooth bends and clean junctions
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function dashGeo(ways, w) {
  const pos = [], idx = []; let n = 0; const hw = .12, len = 2.6, gap = 4.4;
  for (const way of ways) {
    let carry = 0;
    for (let i = 0; i < way.p.length - 1; i++) {
      const [x0, z0] = way.p[i], [x1, z1] = way.p[i + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < .01) continue;
      const ux = dx / L, uz = dz / L, nx = -uz * hw, nz = ux * hw;
      for (let s = carry; s + len <= L; s += len + gap) {
        const ax = x0 + ux * s, az = z0 + uz * s, bx = ax + ux * len, bz = az + uz * len;
        pos.push(ax + nx, 0, az + nz, ax - nx, 0, az - nz, bx + nx, 0, bz + nz, bx - nx, 0, bz - nz); idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); n += 4; carry = s + len + gap - L;
      }
      carry = Math.max(0, carry);
    }
  }
  void w; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Builds the whole OSM road layer. Returns { group, ways, nearestRoad(x,z) }. */
export function buildOsmWorld(data) {
  const group = new THREE.Group(); group.name = 'osm';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.MeshStandardMaterial({ color: '#9CCB6B', roughness: 1, flatShading: true })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; group.add(ground);
  const byClass = [[], [], [], [], [], []]; data.ways.forEach(w => byClass[w.c].push(w));
  for (let c = 5; c >= 0; c--) {
    if (!byClass[c].length) continue;
    const m = new THREE.Mesh(ribbonGeo(byClass[c], WIDTH[c]), new THREE.MeshStandardMaterial({ color: COLOR[c], roughness: .95, flatShading: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -(6 - c), polygonOffsetUnits: -(6 - c) })); m.position.y = .04 + (5 - c) * .004; m.receiveShadow = true; group.add(m);
    if (c <= 3) { const d = new THREE.Mesh(dashGeo(byClass[c]), new THREE.MeshBasicMaterial({ color: '#F4F1E8', polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); d.position.y = .06; group.add(d); }
  }
  // spatial hash of segments for "am I on a road" queries (traffic, spawn, walkability helpers)
  const CELL = 40, grid = new Map(), segs = [];
  data.ways.forEach(w => { for (let i = 0; i < w.p.length - 1; i++) { const s = { x0: w.p[i][0], z0: w.p[i][1], x1: w.p[i + 1][0], z1: w.p[i + 1][1], c: w.c, w }; segs.push(s); const lo = [Math.floor(Math.min(s.x0, s.x1) / CELL), Math.floor(Math.min(s.z0, s.z1) / CELL)], hi = [Math.floor(Math.max(s.x0, s.x1) / CELL), Math.floor(Math.max(s.z0, s.z1) / CELL)]; for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) { const k = a + ',' + b; (grid.get(k) || grid.set(k, []).get(k)).push(s); } } });
  function nearestRoad(x, z, maxD = 40) {
    let best = null, bd = maxD; const r = Math.ceil(maxD / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let a = cx - r; a <= cx + r; a++) for (let b = cz - r; b <= cz + r; b++) for (const s of grid.get(a + ',' + b) || []) {
      const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (z - s.z0) * dz) / L2)), px = s.x0 + dx * t, pz = s.z0 + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; best = { x: px, z: pz, d, c: s.c, tx: dx / Math.sqrt(L2), tz: dz / Math.sqrt(L2), way: s.w }; }
    }
    return best;
  }
  return { group, ways: data.ways, nearestRoad, width: c => WIDTH[c] };
}

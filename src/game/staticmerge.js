// Static batching for the city: thousands of separate scenery meshes become a few hundred chunks
// (same material + same 14 m map cell), so a phone issues far fewer draw calls per frame.
// Only plain opaque meshes with no runtime behaviour are merged: anything with userData up its parent chain,
// anything in `skip`, skinned/instanced/transparent/hidden meshes and very large meshes stay untouched.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const CELL = 14, MAXSIZE = 40, STATIC_UD = new Set(['gridRoad', 'rigid', 'fin']); // userData flags that only mark build-time info, not runtime behaviour
const key = (m, o) => [m.type, m.map ? (m.color && m.color.getHexString()) : 'vc', m.roughness, m.metalness, m.flatShading ? 1 : 0, m.emissive ? m.emissive.getHexString() : '', m.emissiveIntensity, m.side, m.map ? m.map.uuid : '', m.vertexColors ? 1 : 0, m.alphaTest, m.depthWrite ? 1 : 0, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0].join('|');

export function mergeStatic(root, skip = new Set()) {
  root.updateMatrixWorld(true);
  const groups = new Map(), removed = [];
  const blocked = o => { for (let p = o; p && p !== root; p = p.parent) { if (skip.has(p) || (p.userData && Object.keys(p.userData).some(k => !STATIC_UD.has(k))) || p.isLight || p.isCamera || p.visible === false) return true; } return false; };
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.renderOrder !== 0 || !o.frustumCulled || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    const m = o.material, g = o.geometry; if (!m || Array.isArray(m) || !g || !g.attributes.position || g.morphAttributes?.position) return;
    if (m.transparent || m.opacity < 1 || m.isShaderMaterial || m.isMeshBasicMaterial === undefined && !m.color) return;
    if (m.map && !g.attributes.uv) return;
    if (blocked(o)) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = new THREE.Box3().copy(g.boundingBox).applyMatrix4(o.matrixWorld), sz = bb.getSize(new THREE.Vector3());
    if (sz.x > MAXSIZE || sz.z > MAXSIZE) return;
    const c = bb.getCenter(new THREE.Vector3()), k = key(m, o) + '|' + Math.floor(c.x / CELL) + '|' + Math.floor(c.z / CELL);
    let e = groups.get(k); if (!e) groups.set(k, e = { m, cast: o.castShadow, recv: o.receiveShadow, list: [] }); e.list.push(o);
  });
  let merged = 0, made = 0; const geos = new Set(), keep = new Set();
  for (const e of groups.values()) {
    if (e.list.length < 2) continue;
    const parts = [];
    for (const o of e.list) {
      const src = o.geometry, g = new THREE.BufferGeometry();
      g.setAttribute('position', src.attributes.position.clone());
      if (src.attributes.normal) g.setAttribute('normal', src.attributes.normal.clone());
      if (e.m.map && src.attributes.uv) g.setAttribute('uv', src.attributes.uv.clone());
      const n = src.attributes.position.count;
      let idx = src.index ? Array.from(src.index.array) : Array.from({ length: n }, (_, i) => i);
      g.applyMatrix4(o.matrixWorld);
      if (o.matrixWorld.determinant() < 0) for (let i = 0; i + 2 < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
      if (!e.m.map) { const cc = o.material.color || new THREE.Color(1, 1, 1), arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = cc.r; arr[i * 3 + 1] = cc.g; arr[i * 3 + 2] = cc.b; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }
      g.setIndex(idx); parts.push(g);
    }
    // all parts need the same attribute set
    const hasN = parts.every(g => g.attributes.normal), hasUV = parts.every(g => g.attributes.uv);
    parts.forEach(g => { if (!hasN) g.deleteAttribute('normal'); if (!hasUV) g.deleteAttribute('uv'); });
    const mg = mergeGeometries(parts, false); parts.forEach(g => g.dispose());
    if (!mg) { continue; }
    if (!hasN) mg.computeVertexNormals();
    mg.computeBoundingSphere();
    let mat = e.m; if (!e.m.map) { mat = e.vm || (e.vm = e.m.clone()); if (mat.color) mat.color.set(1, 1, 1); mat.vertexColors = true; }
    const mesh = new THREE.Mesh(mg, mat); mesh.castShadow = e.cast; mesh.receiveShadow = e.recv; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    root.add(mesh); made++;
    for (const o of e.list) { removed.push(o); geos.add(o.geometry); merged++; }
  }
  const gone = new Set(removed);
  removed.forEach(o => o.parent && o.parent.remove(o));
  // free geometries nobody uses any more
  root.traverse(o => { if (o.isMesh && o.geometry) geos.delete(o.geometry); });
  geos.forEach(g => g.dispose());
  return { merged, chunks: made, left: 0 && gone.size };
}

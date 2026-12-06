// Mos Kart venue dressed with Kenney "Racing Kit" models (CC0, public/models/kart, see LICENSE-Kenney-Racing-Kit.txt).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader(), cache = {};
const load = n => (cache[n] ||= loader.loadAsync(`/models/kart/${n}.glb`).then(g => g.scene));
const graded = new Map(); // Kenney colours are pastel; deepen them a little so they sit with the rest of the town
const grade = mat => { if (!graded.has(mat)) { const m = mat.clone(); if (m.color) m.color.offsetHSL(0, .14, -.09); m.roughness = .85; graded.set(mat, m); } return graded.get(mat); };
const shade = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = Array.isArray(m.material) ? m.material.map(grade) : grade(m.material); } });

// one model, scaled (Kenney tiles are 1 unit wide, a kart track here is 5 wide, so most props use scale ~5)
// Kenney models are not centred on their origin; CENTRE lists where the middle of each footprint is (model units), so x and z mean "the middle of the prop"
const CENTRE = { overheadRoundColored: [.585, -.815], bannerTowerRed: [-.155, -.845], grandStandAwning: [.15, -1.15], grandStandCovered: [.15, -1.14], pitsOffice: [.15, -1.13], pitsOfficeRoof: [.15, -1.13], tentLong: [.65, -1.15], lightPostModern: [-.35, -.579], pylon: [-.35, -.65], flagCheckers: [-.144, -.343], flagRed: [-.144, -.343], flagGreen: [-.144, -.343] };
export async function put(parent, name, { x = 0, y = 0, z = 0, s = 5, ry = 0 } = {}) {
  const o = (await load(name)).clone(true), c = CENTRE[name];
  if (c) { const cx = c[0] * s, cz = c[1] * s, co = Math.cos(ry), si = Math.sin(ry); x -= cx * co + cz * si; z -= -cx * si + cz * co; }
  o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = ry; shade(o); parent.add(o); return o;
}
// many copies of a one-mesh model as a single draw call; items = [{x,y,z,ry,s}]
export async function scatter(parent, name, items) {
  const src = await load(name); let mesh = null; src.updateMatrixWorld(true); src.traverse(m => { if (m.isMesh && !mesh) mesh = m; });
  if (!mesh || !items.length) return null;
  const im = new THREE.InstancedMesh(mesh.geometry, Array.isArray(mesh.material) ? mesh.material.map(grade) : grade(mesh.material), items.length), o = new THREE.Object3D(), base = mesh.matrixWorld.clone();
  items.forEach((it, i) => { o.position.set(it.x, it.y || 0, it.z); o.rotation.set(0, it.ry || 0, 0); o.scale.setScalar(it.s || 5); o.updateMatrix(); im.setMatrixAt(i, o.matrix.clone().multiply(base)); });
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im;
}
export const kartModel = load;

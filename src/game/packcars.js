// Low-poly car pack (CGTrader "low poly cars vol 01" by ilkhom23, Royalty Free): a few cars for NPC traffic, the rest sold at Abe Din Auto.
// Built by scripts/build-pack-cars.cjs into two GLBs (each car is one mesh sharing a colour-palette texture). Cars face +x, stand on y = 0.
import { Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const TRAFFIC_KEYS = ['sedan_maroon', 'sedan_navy', 'sedan_black', 'pickup_yellow', 'pickup_green'];
const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
const loader = new GLTFLoader(), sets = {}, models = {};
/** Loads 'traffic' or 'shop' once; resolves when the cars can be made with packCar(). Never rejects the game: callers keep the procedural cars on failure. */
export function loadPack(set) {
  if (!sets[set]) sets[set] = loader.loadAsync(`${base}models/cars/${set}_cars.glb`).then(g => {
    const root = g.scene.children[0] || g.scene;
    [...root.children].forEach(m => { m.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.material.map) { o.material.map.generateMipmaps = false; o.material.map.minFilter = 1006; o.material.map.needsUpdate = true; } } }); models[m.name] = m; });
  });
  return sets[set];
}
export const hasPackCar = key => !!models[key];
/** A fresh car group, or null while its pack is not loaded. userData.len is the body length, used to place number plates. */
export function packCar(key) {
  const m = models[key]; if (!m) return null;
  const g = new Group(), c = m.clone(); g.add(c); g.userData.len = c.userData.len || 4.5; g.userData.packKey = key; return g;
}

// Low-poly car pack (CGTrader "low poly cars vol 01" by ilkhom23, Royalty Free): a few cars for NPC traffic, the rest sold at Abe Din Auto.
// Built by scripts/build-pack-cars.cjs into two GLBs (each car is one mesh sharing a colour-palette texture). Cars face +x, stand on y = 0.
import { Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, Vector3, MeshStandardMaterial } from 'three';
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

// Retro electric scooter (scripts/build-scooter.mjs): meshes "paint" (recolourable) and "trim". Faces +x, wheels on y = 0. Sold at Kedai Motor.
let scooterP = null, scooterM = null;
export function loadScooter() {
  if (!scooterP) scooterP = loader.loadAsync(`${base}models/props/scooter.glb`).then(g => { scooterM = g.scene.children[0] || g.scene; scooterM.traverse(o => { if (o.isMesh) o.castShadow = true; }); });
  return scooterP;
}
export const hasScooter = () => !!scooterM;
/** A fresh scooter group in the given paint colour (null until loadScooter() has resolved). userData.rider is a seated figure, hidden until someone rides. */
export function scooterCar(color, riderColor = '#2D5FA8') {
  if (!scooterM) return null;
  const g = new Group(), m = scooterM.clone(true); g.add(m);
  m.traverse(o => { if (o.isMesh && o.name === 'paint') { o.material = o.material.clone(); o.material.color.set(color); } });
  g.userData.len = 2.08; g.userData.bike = true;
  const B = (w, h, d, c, x, y, z) => { const b = new Mesh(new BoxGeometry(w, h, d), new MeshStandardMaterial({ color: c, roughness: .8 })); b.position.set(x, y, z); b.castShadow = true; return b; };
  const rider = new Group(); // hips on the seat (x -.42, y .72); torso leans to the bars (x +.2)
  rider.add(B(.28, .5, .36, riderColor, -.36, 1.08, 0)); // torso
  const head = new Mesh(new SphereGeometry(.2, 10, 8), new MeshStandardMaterial({ color: '#F4F4F2', roughness: .4 })); head.position.set(-.26, 1.5, 0); rider.add(head); // helmet
  for (const z of [-1, 1]) { rider.add(B(.62, .14, .16, '#2A2D3A', -.15, .78, z * .17)); rider.add(B(.14, .56, .15, '#2A2D3A', .13, .48, z * .2)); rider.add(B(.5, .12, .12, riderColor, -.05, 1.1, z * .32)); } // thighs, shins, arms
  rider.visible = false; g.add(rider); g.userData.rider = rider;
  // first-person hands: forearms from the shoulders to the grips (x +.5, y 1.1, z +-.33), shown instead of the whole rider
  const hands = new Group(), skin = new MeshStandardMaterial({ color: '#C98F66', roughness: .8 }), sleeve = new MeshStandardMaterial({ color: riderColor, roughness: .85 }), glove = new MeshStandardMaterial({ color: '#1B1D24', roughness: .7 });
  for (const z of [-1, 1]) { const sh = new Vector3(-.12, 1.28, z * .22), hd = new Vector3(.5, 1.1, z * .33), d = hd.clone().sub(sh), l = d.length(); const arm = new Mesh(new CylinderGeometry(.045, .05, l, 8), sleeve); arm.position.copy(sh).addScaledVector(d, .5); arm.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()); const gl = new Mesh(new SphereGeometry(.07, 10, 8), glove); gl.position.copy(hd); gl.scale.set(1.2, .9, 1); hands.add(arm, gl); }
  void skin; hands.visible = false; g.add(hands); g.userData.hands = hands; return g;
}

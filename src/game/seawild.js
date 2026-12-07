// Sea wildlife you can only look at and photograph from the boat (never caught): dolphin, green turtle, dugong.
// Procedural low-poly models, shared by the sea trip (seatrip.js) and the "Dilihat" tab of the Fish Book (fishdex.js).
import * as THREE from 'three';

const mat = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true });
const ell = (g, m, sx, sy, sz, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); g.add(o); return o; };
const cone = (g, m, r, h, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };

function dolphin() {
  const g = new THREE.Group(), back = mat('#5F7383', .45), belly = mat('#D9E0E4', .5), dark = mat('#2A3640', .5);
  ell(g, back, .62, .6, 2.0, 0, 0, 0); ell(g, belly, .5, .34, 1.8, 0, -.22, .05); // body, pale belly
  ell(g, back, .3, .3, .55, 0, .02, 2.2); const beak = ell(g, belly, .13, .12, .5, 0, -.1, 2.7); beak.rotation.x = .08; // melon and beak
  cone(g, back, .16, .55, 0, .85, -.2, -.35); // dorsal fin
  const tail = new THREE.Group(); tail.position.z = -2.0; g.add(tail); ell(tail, back, .26, .26, .7, 0, 0, -.5);
  for (const s of [-1, 1]) { const f = ell(tail, back, .55, .05, .26, s * .5, 0, -1.2); f.rotation.y = s * -.3; }
  for (const s of [-1, 1]) { const p = ell(g, dark, .4, .05, .2, s * .6, -.4, 1.2); p.rotation.set(0, s * .4, s * -.5); }
  for (const s of [-1, 1]) ell(g, dark, .05, .05, .05, s * .2, .12, 2.5);
  g.userData.tail = tail; return g;
}
function turtle() {
  const g = new THREE.Group(), shell = mat('#5B6B3A', .6), skin = mat('#9DAA6A', .8), plate = mat('#76874A', .55);
  const sh = ell(g, shell, 1.1, .45, 1.35, 0, .1, 0); ell(g, skin, 1.0, .18, 1.25, 0, -.12, 0);
  for (let i = 0; i < 5; i++) ell(g, plate, .16, .08, .2, (i - 2) * .32, .52 - Math.abs(i - 2) * .05, .1); // scutes
  ell(g, skin, .28, .24, .34, 0, .08, 1.55); // head
  for (const s of [-1, 1]) { const f = ell(g, skin, .95, .07, .34, s * 1.35, -.02, .6); f.rotation.set(0, s * .5, s * .22); g.userData['f' + s] = f; }
  for (const s of [-1, 1]) { const f = ell(g, skin, .4, .06, .26, s * .8, -.04, -1.0); f.rotation.set(0, s * -.4, s * .15); }
  g.userData.shell = sh; return g;
}
function dugong() {
  const g = new THREE.Group(), body = mat('#8C8479', .8), belly = mat('#B9B2A5', .8), dark = mat('#5E574E', .8);
  ell(g, body, .95, .85, 2.3, 0, 0, 0); ell(g, belly, .8, .5, 2.0, 0, -.3, .1);
  const head = ell(g, body, .6, .55, .8, 0, -.18, 2.3); head.rotation.x = .3; ell(g, dark, .45, .3, .35, 0, -.55, 2.75); // snout bends down
  for (const s of [-1, 1]) ell(g, dark, .04, .04, .04, s * .26, -.1, 2.7);
  for (const s of [-1, 1]) { const f = ell(g, body, .55, .06, .25, s * .95, -.5, 1.3); f.rotation.set(0, s * .5, s * -.5); }
  const tail = new THREE.Group(); tail.position.z = -2.3; g.add(tail); ell(tail, body, .4, .4, .8, 0, 0, -.5);
  for (const s of [-1, 1]) { const f = ell(tail, body, .85, .06, .38, s * .65, 0, -1.2); f.rotation.y = s * -.45; }
  g.userData.tail = tail; return g;
}

/** Species you can photograph. w = how often it turns up on a trip (relative), day = only seen in daylight. */
export const WILD = [
  { n: 'Lumba-lumba Hidung Botol', en: 'Bottlenose Dolphin', w: 5, day: true, size: '2.5–3.5 m', where: 'Laut terbuka',
    desc: 'Lumba-lumba yang suka mengikut bot dan melompat di atas ombak. Ia berburu ikan kecil secara berkumpulan dan berkomunikasi dengan bunyi siulan.', build: dolphin },
  { n: 'Penyu Hijau', en: 'Green Turtle', w: 4, day: true, size: '1–1.2 m', where: 'Dekat karang dan pantai',
    desc: 'Penyu yang naik ke permukaan untuk bernafas. Betina naik ke pantai bertelur pada waktu malam. Ia dilindungi, jangan ganggu dan jangan beli telurnya.', build: turtle },
  { n: 'Duyung', en: 'Dugong', w: 1, day: true, size: '2.5–3 m', where: 'Dekat tukun dan padang rumput laut',
    desc: 'Mamalia laut pemakan rumput laut. Sangat jarang dan dilindungi. Dikatakan asal cerita orang laut tentang puteri duyung.', build: dugong },
];
export const WILD_BY = Object.fromEntries(WILD.map(w => [w.n, w]));
export const WILD_EN = Object.fromEntries([
  ...WILD.map(w => [w.n, w.en]),
  ['Laut terbuka', 'Open sea'], ['Dekat karang dan pantai', 'Near reefs and the shore'], ['Dekat tukun dan padang rumput laut', 'Near tukun and seagrass beds'],
  ...WILD.map(w => [w.desc, {
    'Lumba-lumba Hidung Botol': 'Dolphins that like to follow boats and leap over the waves. They hunt small fish in groups and talk with whistles.',
    'Penyu Hijau': 'Turtles that rise to the surface to breathe. Females come ashore at night to lay eggs. Protected: do not disturb them and never buy the eggs.',
    'Duyung': 'A sea mammal that grazes on seagrass. Very rare and protected. Said to be where the sailors’ mermaid tales come from.'
  }[w.n]]),
]);

export function pickWild(rng = Math.random) { let r = rng() * WILD.reduce((a, w) => a + w.w, 0); for (const w of WILD) if ((r -= w.w) < 0) return w; return WILD[0]; }

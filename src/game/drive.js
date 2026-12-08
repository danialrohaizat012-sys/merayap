import * as THREE from 'three';
import { nationalCar } from './traffic.js';
import { packCar, scooterCar } from './packcars.js';
import { decorate } from './garaj.js';

// Cars sold at Abe Din Auto. Pitis only (no cash value). Generic body shapes, no badges.
export const CARS = {
  axia: { n: 'Hatchback Kecil', note: 'Murah dan lincah, senang masuk lorong sempit.', price: 400, max: 26, acc: 15, turn: 2.2, colors: ['#F5F5F2', '#2B8FD0', '#C8262C', '#A8ADB4'] },
  myvi: { n: 'Hatchback Selesa', note: 'Seimbang. Sesuai untuk merayap satu bandar.', price: 700, max: 29, acc: 16, turn: 2.05, colors: ['#F5F5F2', '#C8262C', '#A8ADB4', '#2D5FA8', '#E8782A'] },
  saga: { n: 'Sedan Keluarga', note: 'Laju di jalan lurus, stereng lebih berat.', price: 1100, max: 33, acc: 17, turn: 1.85, colors: ['#F5F5F2', '#A8ADB4', '#1E2530', '#C8262C'] },
  x50: { n: 'SUV Kompak', note: 'Paling laju dan paling gah. Tinggi, nampak jauh.', price: 1800, max: 37, acc: 19, turn: 1.7, colors: ['#2D5FA8', '#F5F5F2', '#1E2530', '#C8262C', '#7A8791'] },
};
// Low-poly pack cars (see packcars.js). glb: colour -> model; the colour swatches pick the model. Generic names, no brands.
const pack = (id, o) => { CARS[id] = Object.assign({ colors: Object.keys(o.glb) }, o); };
pack('klasik', { n: 'Sedan Klasik', note: 'Sedan lama yang bergaya. Santai dan stabil.', price: 900, max: 30, acc: 16, turn: 1.95, glb: { '#2E7D4F': 'klasik_hijau' } });
pack('jip_lama', { n: 'Jip Lama', note: 'Tinggi dan tegap. Sesuai jalan kampung.', price: 1400, max: 31, acc: 16.5, turn: 1.8, glb: { '#A8ADB4': 'jip_lama_kelabu', '#1F3A52': 'jip_lama_biru' } });
pack('pik4', { n: 'Pikap 4x4', note: 'Kasar dan bertenaga. Enam warna.', price: 2300, max: 33, acc: 18, turn: 1.7, glb: { '#2D5FA8': 'pik4_biru', '#E8782A': 'pik4_oren', '#E8B13A': 'pik4_kuning', '#4A4D52': 'pik4_kelabu', '#2FB34A': 'pik4_hijau', '#2A9AA0': 'pik4_teal' } });
pack('coupe', { n: 'Coupe Sport', note: 'Rendah dan laju. Stereng tajam.', price: 2400, max: 38, acc: 19, turn: 2.1, glb: { '#E8782A': 'coupe_oren', '#E8C22A': 'coupe_baji' } });
pack('jip4', { n: 'Jip 4x4 Gagah', note: 'Besar, berat dan gah. Susah dibawa masuk lorong sempit.', price: 2500, max: 34, acc: 18.5, turn: 1.65, glb: { '#C8262C': 'jip4_merah', '#F5F5F2': 'jip4_putih' } });
pack('muscle', { n: 'Muscle Klasik', note: 'Pecutan ganas, paling laju. Perlu tangan yang mantap.', price: 3400, max: 41, acc: 20, turn: 2.0, glb: { '#2A9AA0': 'muscle_teal', '#2E8B57': 'muscle_hijau', '#24425F': 'muscle_biru', '#8E1F3F': 'muscle_merah' } });
// Not for sale: the HRPZ rescue ambulance (heavier, a little slower than a hatchback, steadier)
CARS.ambulance = { n: 'Ambulans', note: '', price: 0, max: 30, acc: 14, turn: 1.9, colors: ['#F7F7F4'] };
// Super rare: Abe Din only sells it to the Mos Kart monthly Time Attack champion (checked on the server, see kart_champion). Open-wheel race car, own livery (no sponsors).
pack('formula', { n: 'Formula Langka', note: 'Kereta lumba roda terbuka. Paling laju dan paling mahal di Kota Bharu. Abe Din hanya jual kepada juara Time Attack Mos Kart.', price: 30000, max: 52, acc: 25, turn: 2.3, rare: true, pack: 'rare', glb: { '#C8962A': 'f1_hitam', '#2D5FA8': 'f1_biru' } });
// Motorbikes (sold at Kedai Motor, not at Abe Din Auto). Ridden with the same arcade model; bike: true shows a rider and uses the behind-view only.
CARS.skuter = { n: 'Skuter Retro', note: 'Kecil, lincah dan senang menyelit. Cat boleh pilih warna.', price: 650, max: 31, acc: 21, turn: 2.75, bike: true, colors: ['#37433E', '#C8262C', '#E9DFC6', '#2D5FA8', '#E8B13A'] };
export const BIKE_ORDER = ['skuter'];
export const CAR_ORDER = ['axia', 'myvi', 'klasik', 'saga', 'jip_lama', 'x50', 'pik4', 'coupe', 'jip4', 'muscle', 'formula'];
export const TRADE_IN = .5; // old car returns half its price in Pitis when you swap

const buildBase = (type, color) => {
  const T = CARS[type]; if (T && T.bike) return scooterCar(color) || nationalCar('axia', '#A8ADB4'); // a small hatchback until the scooter file has loaded
  if (T && T.glb) { const c = packCar(T.glb[color] || Object.values(T.glb)[0]); if (c) return c; return nationalCar('myvi', '#A8ADB4'); } // grey hatchback until the pack has loaded
  return nationalCar(type, color);
};

export const buildCar = (type, color, deco) => { const c = buildBase(type, color); return deco && (deco.stripe || deco.neon) && !(CARS[type] && CARS[type].bike) ? decorate(THREE, c, deco) : c; };

// Arcade driving. d = { x, z, a, v } with heading a: forward = (cos a, sin a) on (x, z); the model's front is +x, so group.rotation.y = -a.
// input = { thr: -1..1, steer: -1..1 (positive = right) }. blocked(x, z, a) tells whether the car would overlap something there.
export function stepCar(d, T, input, dt, blocked) {
  const { thr, steer, hb } = input;
  if (d.va === undefined) d.va = d.a;
  if (thr > .05) d.v += thr * T.acc * (1 - Math.max(0, d.v) / (T.max * 1.08)) * dt;
  else if (thr < -.05) d.v += (d.v > .5 ? -26 : -T.acc * .55) * Math.abs(thr) * dt;
  else d.v -= Math.sign(d.v) * Math.min(Math.abs(d.v), 6.5 * dt);
  const sp = Math.abs(d.v), spN = Math.min(1, sp / T.max);
  // handbrake: rear grip drops, the nose swings round faster, and the car keeps sliding along its old direction
  if (hb && d.v > 4) d.v -= 5.5 * dt;
  d.v = Math.max(-9, Math.min(T.max, d.v));
  const grip = Math.min(1, sp / 5), fast = 1 - .4 * spN;
  const na = d.a + steer * T.turn * (hb && d.v > 4 ? 1.55 : 1) * grip * fast * (d.v >= 0 ? 1 : -1) * dt;
  // velocity direction chases the heading. Normal grip is high; hard cornering at speed or the handbrake loosens it, which makes a slide
  let gripRate = 9;
  if (d.v > 0) { if (hb && d.v > 4) gripRate = 1.5; else if (Math.abs(steer) > .75 && spN > .72) gripRate = 3.4; }
  if (d.v <= 0) d.va = na;
  let slip = d.v > 0 ? Math.atan2(Math.sin(na - d.va), Math.cos(na - d.va)) : 0;
  d.va += slip * Math.min(1, gripRate * dt);
  if (d.v > 0) d.v *= 1 - Math.min(.5, Math.abs(slip) * .45) * dt; // sliding scrubs speed
  d.slip = slip;
  let hit = false, graze = false;
  const step = d.v * dt, nx = d.x + Math.cos(d.va) * step, nz = d.z + Math.sin(d.va) * step;
  if (!blocked(nx, nz, na)) { d.x = nx; d.z = nz; d.a = na; }
  else {
    hit = true; const imp = Math.abs(d.v), ox = d.x, oz = d.z;
    // glancing blow: try to carry on along the obstacle at a slight angle instead of stopping dead, so scraping a wall feels like scraping, not like hitting it
    if (!d.inHit) d.aHit0 = d.a; d.inHit = 2; // contact started: remember the heading so a wall can only turn the car a little (it must never spin the car round while the gas is held)
    for (const k of Math.abs(d.a - d.aHit0) < .5 ? [.3, -.3, .6, -.6] : []) {
      const a2 = d.va + k, sx = d.x + Math.cos(a2) * step, sz = d.z + Math.sin(a2) * step;
      if (!blocked(sx, sz, d.a + k * .25)) { d.x = sx; d.z = sz; d.a += k * .25; d.va = d.a; graze = true; break; }
    }
    if (!graze) {
      if (!blocked(nx, d.z, d.a)) { d.x = nx; d.va = d.a; graze = true; }
      else if (!blocked(d.x, nz, d.a)) { d.z = nz; d.va = d.a; graze = true; }
      else if (!blocked(d.x, d.z, na)) { d.a = na; d.va = na; }
      else d.va = d.a;
    }
    if (graze && Math.hypot(d.x - ox, d.z - oz) < Math.abs(step) * .35) graze = false; // it only 'slid' on the spot: that is a head-on hit
    if (graze) d.v *= .8; // scraping costs some speed
    else { // head-on: stop with a small recoil instead of a big bounce, then ease back out of the contact
      d.v *= -.12; const bx = d.x - Math.cos(d.a) * .12, bz = d.z - Math.sin(d.a) * .12;
      if (imp > 3 && !blocked(bx, bz, d.a)) { d.x = bx; d.z = bz; }
    }
    d.hit = { imp, graze };
    return graze ? imp * .6 : imp;
  }
  if (d.inHit && --d.inHit <= 0) d.inHit = 0;
  return 0;
}

// Small still image of a car for the showroom, drawn with the game's own renderer into an off-screen target.
let pv = null;
export function carPreview(renderer, canvas, type, color, yaw = -.55, deco = null) {
  try {
    const W = 480, H = 270;
    if (!pv) {
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight('#FFF4DD', '#7C8AA0', 1.6)); const sun = new THREE.DirectionalLight('#FFFFFF', 2.2); sun.position.set(-6, 9, 8); scene.add(sun);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .28 })); disc.rotation.x = -Math.PI / 2; disc.position.y = .01; scene.add(disc);
      const cam = new THREE.PerspectiveCamera(26, W / H, .1, 60); cam.position.set(-3.2, 3.6, 9.4); cam.lookAt(0, .9, 0);
      const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
      pv = { scene, cam, rt, car: null, buf: new Uint8Array(W * H * 4), W, H };
    }
    if (pv.car) pv.scene.remove(pv.car);
    pv.car = buildCar(type, color, deco); if (CARS[type] && CARS[type].bike) pv.car.scale.setScalar(1.7); pv.car.rotation.y = yaw; pv.scene.add(pv.car);
    const prev = new THREE.Color(); renderer.getClearColor(prev); const pa = renderer.getClearAlpha(), prt = renderer.getRenderTarget();
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(pv.rt); renderer.clear(); renderer.render(pv.scene, pv.cam);
    renderer.readRenderTargetPixels(pv.rt, 0, 0, pv.W, pv.H, pv.buf);
    renderer.setRenderTarget(prt); renderer.setClearColor(prev, pa);
    canvas.width = pv.W; canvas.height = pv.H; const g = canvas.getContext('2d'), img = g.createImageData(pv.W, pv.H), row = pv.W * 4;
    for (let y = 0; y < pv.H; y++) img.data.set(pv.buf.subarray((pv.H - 1 - y) * row, (pv.H - y) * row), y * row);
    g.putImageData(img, 0, 0); return true;
  } catch (e) { console.warn('car preview', e); return false; }
}

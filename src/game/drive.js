import * as THREE from 'three';
import { nationalCar } from './traffic.js';

// Cars sold at Abe Din Auto. Pitis only (no cash value). Generic body shapes, no badges.
export const CARS = {
  axia: { n: 'Hatchback Kecil', note: 'Murah dan lincah, senang masuk lorong sempit.', price: 400, max: 26, acc: 15, turn: 2.2, colors: ['#F5F5F2', '#2B8FD0', '#C8262C', '#A8ADB4'] },
  myvi: { n: 'Hatchback Selesa', note: 'Seimbang. Sesuai untuk merayap satu bandar.', price: 700, max: 29, acc: 16, turn: 2.05, colors: ['#F5F5F2', '#C8262C', '#A8ADB4', '#2D5FA8', '#E8782A'] },
  saga: { n: 'Sedan Keluarga', note: 'Laju di jalan lurus, stereng lebih berat.', price: 1100, max: 33, acc: 17, turn: 1.85, colors: ['#F5F5F2', '#A8ADB4', '#1E2530', '#C8262C'] },
  x50: { n: 'SUV Kompak', note: 'Paling laju dan paling gah. Tinggi, nampak jauh.', price: 1800, max: 37, acc: 19, turn: 1.7, colors: ['#2D5FA8', '#F5F5F2', '#1E2530', '#C8262C', '#7A8791'] },
};
// Not for sale: the HRPZ rescue ambulance (heavier, a little slower than a hatchback, steadier)
CARS.ambulance = { n: 'Ambulans', note: '', price: 0, max: 30, acc: 14, turn: 1.9, colors: ['#F7F7F4'] };
export const CAR_ORDER = ['axia', 'myvi', 'saga', 'x50'];
export const TRADE_IN = .5; // old car returns half its price in Pitis when you swap

export const buildCar = (type, color) => nationalCar(type, color);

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
  let hit = false;
  const step = d.v * dt, nx = d.x + Math.cos(d.va) * step, nz = d.z + Math.sin(d.va) * step;
  if (!blocked(nx, nz, na)) { d.x = nx; d.z = nz; d.a = na; }
  else if (!blocked(d.x, d.z, na)) { d.a = na; d.va = na; hit = true; }
  else if (!blocked(nx, d.z, d.a)) { d.x = nx; d.va = d.a; hit = true; }
  else if (!blocked(d.x, nz, d.a)) { d.z = nz; d.va = d.a; hit = true; }
  else { d.va = d.a; hit = true; }
  if (hit) { const imp = Math.abs(d.v); d.v *= -.2; d.va = d.a; return imp; }
  return 0;
}

// Small still image of a car for the showroom, drawn with the game's own renderer into an off-screen target.
let pv = null;
export function carPreview(renderer, canvas, type, color, yaw = -.55) {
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
    pv.car = buildCar(type, color); pv.car.rotation.y = yaw; pv.scene.add(pv.car);
    const prev = new THREE.Color(); renderer.getClearColor(prev); const pa = renderer.getClearAlpha(), prt = renderer.getRenderTarget();
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(pv.rt); renderer.clear(); renderer.render(pv.scene, pv.cam);
    renderer.readRenderTargetPixels(pv.rt, 0, 0, pv.W, pv.H, pv.buf);
    renderer.setRenderTarget(prt); renderer.setClearColor(prev, pa);
    canvas.width = pv.W; canvas.height = pv.H; const g = canvas.getContext('2d'), img = g.createImageData(pv.W, pv.H), row = pv.W * 4;
    for (let y = 0; y < pv.H; y++) img.data.set(pv.buf.subarray((pv.H - 1 - y) * row, (pv.H - y) * row), y * row);
    g.putImageData(img, 0, 0); return true;
  } catch (e) { console.warn('car preview', e); return false; }
}

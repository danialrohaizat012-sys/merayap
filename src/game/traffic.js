import { packCar } from './packcars.js';
import { BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, SRGBColorSpace, Vector3 } from 'three';

// Malaysian national-car look-alikes (hatchback, sedan, compact SUV) built from side-profile extrusions. Generic shapes, no badges or logos. Front of the car is +x, length 4.4.
const PROFILES = {
  myvi: { w: 1.85, body: [[-2.2, .4], [2.2, .4], [2.2, .95], [1.5, 1.05], [.75, 1.1], [.1, 1.75], [-1.7, 1.8], [-2.05, 1.15], [-2.2, 1.05]], glass: [[.6, 1.14], [.04, 1.69], [-1.65, 1.73], [-1.97, 1.16]], k: 1 },
  axia: { w: 1.7, body: [[-2.2, .4], [2.2, .4], [2.2, .92], [1.45, 1.02], [.7, 1.07], [.1, 1.68], [-1.75, 1.72], [-2.1, 1.1], [-2.2, 1.02]], glass: [[.58, 1.1], [.05, 1.62], [-1.7, 1.66], [-2, 1.12]], k: .93 },
  saga: { w: 1.82, body: [[-2.2, .4], [2.2, .4], [2.2, .92], [1.4, 1.02], [.7, 1.08], [.1, 1.65], [-1, 1.68], [-1.55, 1.12], [-2.2, 1.1]], glass: [[.55, 1.1], [.08, 1.6], [-.95, 1.63], [-1.35, 1.12]], k: 1 },
  x50: { w: 1.95, body: [[-2.2, .5], [2.2, .5], [2.2, 1.15], [1.4, 1.25], [.7, 1.3], [.05, 1.95], [-1.8, 1.95], [-2.2, 1.35]], glass: [[.6, 1.32], [.0, 1.88], [-1.7, 1.88], [-1.95, 1.34]], k: 1.02 },
};
const SHADES = { myvi: ['#F5F5F2', '#C8262C', '#A8ADB4', '#2D5FA8', '#E8782A'], axia: ['#F5F5F2', '#2B8FD0', '#C8262C', '#A8ADB4'], saga: ['#F5F5F2', '#A8ADB4', '#1E2530', '#C8262C'], x50: ['#2D5FA8', '#F5F5F2', '#1E2530', '#C8262C', '#7A8791'] };
export function nationalCar(type = 'myvi', color) {
  const P = PROFILES[type] || PROFILES.myvi, col = color || SHADES[type][0], g = new Group();
  const m = (c, o = {}) => new MeshStandardMaterial({ color: c, roughness: o.r ?? .6, metalness: o.m ?? .1, flatShading: true });
  const ext = (pts, depth, mat) => { const sh = new Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath(); const me = new Mesh(new ExtrudeGeometry(sh, { depth, bevelEnabled: false }), mat); me.position.z = -depth / 2; me.castShadow = true; g.add(me); return me; };
  ext(P.body, P.w, m(col));
  ext(P.glass, P.w + .04, m('#35505F', { r: .2, m: .3 }));
  const add = (geo, mat, x, y, z) => { const me = new Mesh(geo, mat); me.position.set(x, y, z); g.add(me); return me; };
  const dark = m('#1B1D22'), plastic = m('#2A2D33');
  add(new BoxGeometry(4.5, .2, P.w + .06), dark, 0, .48, 0); // bumper/sill band
  add(new BoxGeometry(.12, .3, P.w * .7), plastic, 2.2, .78, 0); // grille
  for (const sd of [-1, 1]) { add(new BoxGeometry(.1, .2, .38), m('#FFF8DC', { r: .2 }), 2.2, .98, sd * (P.w / 2 - .25)); add(new BoxGeometry(.1, .18, .34), m('#D4222A', { r: .3 }), -2.2, .95, sd * (P.w / 2 - .22)); }
  const wh = new CylinderGeometry(.37 * P.k, .37 * P.k, .26, 14), hub = new CylinderGeometry(.2, .2, .28, 8);
  for (const ax of [1.38, -1.3]) for (const sd of [-1, 1]) { const w = add(wh, dark, ax, .37, sd * (P.w / 2 - .06)); w.rotation.x = Math.PI / 2; const h = add(hub, m('#B8BDC4', { m: .5 }), ax, .37, sd * (P.w / 2 - .05)); h.rotation.x = Math.PI / 2; }
  for (const sd of [-1, 1]) add(new BoxGeometry(.22, .14, .12), P.body ? m(col) : dark, .55, 1.15, sd * (P.w / 2 + .08)); // door mirrors
  if (type === 'x50') add(new BoxGeometry(3.6, .06, .14), plastic, -.1, 1.99, 0); // roof rails
  g.userData.shades = SHADES[type];
  return g;
}

// Ambulance (van type): white box body, orange-red stripe, blue/red light bar that flashes (g.userData.lights(t) updates it). Front is +x, length 5.6. No Red Cross/Crescent emblem, only a generic green medical plus and the word AMBULANS.
let ambTex = null;
function ambSideTex() {
  if (ambTex) return ambTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.clearRect(0, 0, 512, 128); x.fillStyle = '#1F8A4C'; x.fillRect(22, 40, 48, 16); x.fillRect(38, 24, 16, 48);
  x.fillStyle = '#C62828'; x.font = '800 66px "Baloo 2", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('AMBULANS', 92, 52);
  ambTex = new CanvasTexture(c); ambTex.colorSpace = SRGBColorSpace; ambTex.anisotropy = 4; return ambTex;
}
export function buildAmbulance() {
  const g = new Group(), W = 2.1;
  const m = (c, o = {}) => new MeshStandardMaterial({ color: c, roughness: o.r ?? .55, metalness: o.m ?? .08, flatShading: true });
  const body = [[-2.8, .45], [2.8, .45], [2.8, 1.12], [2.2, 1.3], [1.6, 1.44], [1.05, 2.3], [.78, 2.42], [.7, 2.78], [-2.72, 2.78], [-2.8, 2.6]];
  const ext = (pts, depth, mt) => { const sh = new Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath(); const me = new Mesh(new ExtrudeGeometry(sh, { depth, bevelEnabled: false }), mt); me.position.z = -depth / 2; me.castShadow = true; g.add(me); return me; };
  ext(body, W, m('#F7F7F4'));
  ext([[1.55, 1.48], [1.04, 2.26], [.82, 2.36], [.82, 1.48]], W + .04, m('#2F4A5C', { r: .15, m: .3 })); // cab glass
  const add = (geo, mt, x, y, z) => { const me = new Mesh(geo, mt); me.position.set(x, y, z); g.add(me); return me; };
  const dark = m('#1B1D22'), stripe = m('#E4572E'), plastic = m('#2A2D33');
  for (const sd of [-1, 1]) {
    add(new BoxGeometry(5.6, .26, .06), stripe, 0, 1.15, sd * (W / 2 + .02)); add(new BoxGeometry(5.6, .1, .06), m('#1F8A4C'), 0, .95, sd * (W / 2 + .02)); // stripes
    const lab = add(new PlaneGeometry(2.7, .68), new MeshBasicMaterial({ map: ambSideTex(), transparent: true }), -1.2, 1.95, sd * (W / 2 + .035)); lab.rotation.y = sd > 0 ? 0 : Math.PI;
    add(new BoxGeometry(.9, .72, .05), m('#2F4A5C', { r: .15, m: .3 }), 1.05, 1.9, sd * (W / 2 + .02)); // cab side window
    add(new BoxGeometry(.2, .14, .12), m('#F7F7F4'), 1.2, 1.78, sd * (W / 2 + .1)); // mirror
    add(new BoxGeometry(.1, .2, .4), m('#FFF8DC', { r: .2 }), 2.8, .98, sd * (W / 2 - .3)); // headlamp
    add(new BoxGeometry(.1, .2, .3), m('#D4222A', { r: .3 }), -2.8, 1.0, sd * (W / 2 - .2)); // tail lamp
  }
  add(new BoxGeometry(.06, 1.9, .03), m('#D9DDE0'), -2.82, 1.7, 0); add(new BoxGeometry(.04, 1.6, 1.9), m('#EDEFF0'), -2.8, 1.65, 0); // rear doors
  add(new BoxGeometry(.12, .3, W * .7), plastic, 2.8, .78, 0); // grille
  add(new BoxGeometry(5.7, .2, W + .08), dark, 0, .5, 0); // bumper band
  const wh = new CylinderGeometry(.4, .4, .28, 14), hub = new CylinderGeometry(.22, .22, .3, 8);
  for (const ax of [1.75, -1.7]) for (const sd of [-1, 1]) { const w = add(wh, dark, ax, .4, sd * (W / 2 - .06)); w.rotation.x = Math.PI / 2; const h = add(hub, m('#B8BDC4', { m: .5 }), ax, .4, sd * (W / 2 - .06)); h.rotation.x = Math.PI / 2; }
  // roof light bar: red + blue lamps, plus small grille lamps. Lights are unlit materials so they glow at night.
  const bar = add(new BoxGeometry(.5, .12, 1.7), dark, .5, 2.85, 0);
  const lamps = [];
  for (const [sd, col] of [[-1, '#2F6BFF'], [1, '#FF2B2B']]) { const l = add(new BoxGeometry(.42, .2, .78), new MeshBasicMaterial({ color: col }), .5, 2.98, sd * .42); lamps.push({ l, col }); }
  const front = [-1, 1].map(sd => { const l = add(new BoxGeometry(.06, .12, .3), new MeshBasicMaterial({ color: '#2F6BFF' }), 2.82, 1.3, sd * .5); return l; });
  void bar;
  g.userData.lights = t => { const ph = Math.floor(t * 6) % 2; lamps.forEach((o, i) => o.l.material.color.set((i === ph) ? o.col : '#2A2F3A')); front.forEach((l, i) => l.material.color.set(i === ph ? '#FF2B2B' : '#2F6BFF')); };
  g.userData.lights(0);
  return g;
}
const MIX = ['sedan_maroon', 'myvi', 'pickup_yellow', 'saga', 'sedan_navy', 'x50', 'sedan_black', 'axia', 'pickup_green', 'myvi']; // names that are not national-car types come from the low-poly pack
export function loadSedans(cars) {
  cars.forEach((car, i) => { const t = MIX[i % MIX.length], sh = SHADES[t] || SHADES.myvi; car.clear(); car.add((!SHADES[t] && packCar(t)) || nationalCar(SHADES[t] ? t : 'myvi', sh[(i * 3 + 1) % sh.length])); });
}

// Left-hand approaches connect to clockwise arcs, with return turns away from the island.
export function roundaboutRoute({ x, z, radius }) {
  // Lane centres sit 3.5 from the road axis (14 m road); the loop radius follows the island
  const kx = radius / 7.8, lane = 3.5, bend = lane + 2.5;
  const point = (dx, dz) => new Vector3(x + dx * kx, 0, z + dz);
  const arc = angles => angles.map(angle => new Vector3(x + radius * Math.cos(angle), 0, z + radius * Math.sin(angle)));
  const route = new CatmullRomCurve3([
    point(-24, -lane), point(-14, -lane), point(-10, -bend),
    ...arc([-2.4, -2, -1.6, -1.2, -.8]),
    point(10, -bend), point(14, -lane), point(24, -lane), point(26, 0), point(24, lane),
    point(14, lane), point(10, bend),
    ...arc([.74, 1.14, 1.54, 1.94, 2.34]),
    point(-10, bend), point(-14, lane), point(-24, lane), point(-26, 0),
  ], true);
  route.arcLengthDivisions = 300;
  return route;
}

// Lane limits (x for east-west roads, z for north-south roads). main.js updates them once the map is laid out.
export const LANES = { xMin: -48, xMinBridge: -34, xMax: 92, zMin: -71, zMax: 95, bridgeLine: -8 };
// Lanes crossing the broken bridge (z=-8) start east of its ramp, so cars never climb or get stuck on it.
// the street at x=-30 now ends at the main street (Terminal Bas apron beyond it)
const laneMin = u => u.horiz ? (Math.abs(u.line - LANES.bridgeLine) < 6 ? LANES.xMinBridge : LANES.xMin) : (Math.abs(u.line + 30) < 5 ? -46 : LANES.zMin);

function footprint(actor) {
  const { vehicle, horiz, route } = actor.userData;
  if (route) return carFootprint(actor.rotation.y);
  return vehicle ? (horiz ? [2.2, 1.05] : [1.05, 2.2]) : [.8, .8];
}

function carFootprint(yaw) {
  const x = Math.abs(Math.cos(yaw)), z = Math.abs(Math.sin(yaw));
  return [2.2 * x + 1.05 * z, 2.2 * z + 1.05 * x];
}

function overlaps(x, z, rx, rz, other) {
  const [ox, oz] = footprint(other);
  return Math.abs(other.position.x - x) < rx + ox && Math.abs(other.position.z - z) < rz + oz;
}

export function setupTraffic(cars, walkers, blocked) {
  const actors = [...cars, ...walkers];
  const placed = []; let quiet = null; // rect [x0,x1,z0,z1] kept free of traffic (driving test)
  const inBox = (a, q) => a.position.x > q[0] && a.position.x < q[1] && a.position.z > q[2] && a.position.z < q[3];
  const quietAt = a => quiet && (Array.isArray(quiet[0]) ? quiet.some(q => inBox(a, q)) : inBox(a, quiet)); // one box, or a list of boxes
  for (const actor of actors) {
    const u = actor.userData, [rx, rz] = footprint(actor);
    if (u.route) {
      actor.position.copy(u.route.getPointAt(u.progress));
      const tangent = u.route.getTangentAt(u.progress);
      actor.rotation.y = Math.atan2(-tangent.z, tangent.x);
      placed.push(actor);
      continue;
    }
    const min = laneMin(u), max = u.horiz ? LANES.xMax : LANES.zMax;
    const length = max - min;
    const start = Math.floor(Math.random() * length);
    for (let i = 0; i < length; i++) {
      const a = min + (start + i) % length;
      const x = u.horiz ? a : u.line, z = u.horiz ? u.line : a;
      if (blocked(x, z, rx, rz) || placed.some(p => overlaps(x, z, rx, rz, p))) continue;
      actor.position.set(x, 0, z); placed.push(actor); break;
    }
    if (!placed.includes(actor)) actor.visible = false;
  }
  return {
    hitsCar(x, z) { return placed.some(a => a.userData.vehicle && !quietAt(a) && overlaps(x, z, 1.1, 1.1, a)); },
    setQuiet(r) { quiet = r; if (!r) placed.forEach(a => { if (a.userData.vehicle) a.visible = true; }); },
    update(dt, player, surfaceHeight) {
      for (const actor of placed) {
        const u = actor.userData, [rx, rz] = footprint(actor);
        if (quiet && u.vehicle) actor.visible = !quietAt(actor);
        if (u.route) {
          const next = (u.progress + dt * u.sp / u.route.getLength()) % 1;
          const { x, z } = u.route.getPointAt(next);
          const tangent = u.route.getTangentAt(next);
          const yaw = Math.atan2(-tangent.z, tangent.x);
          const [width, depth] = carFootprint(yaw);
          const clearPlayer = Math.abs(x - player.x) >= width + 1.1 || Math.abs(z - player.z) >= depth + 1.1;
          if (clearPlayer && !placed.some(other => other !== actor && overlaps(x, z, width, depth, other))) {
            actor.position.set(x, surfaceHeight(x, z), z);
            actor.rotation.y = yaw;
            u.progress = next;
          }
          continue;
        }
        const step = dt * u.sp * u.dir;
        const x = actor.position.x + (u.horiz ? step : 0), z = actor.position.z + (u.horiz ? 0 : step);
        const lo = laneMin(u), hi = u.horiz ? LANES.xMax : LANES.zMax, a = u.horiz ? x : z;
        if (u.vehicle) {
          // cars keep their lane and direction: no reversing. At the end of the road they re-enter at the other end.
          u.wait = u.wait || 0;
          const far = Math.hypot(actor.position.x - player.x, actor.position.z - player.z) > 45;
          if (a < lo || a > hi) {
            const nx = u.horiz ? (u.dir > 0 ? lo + 1 : hi - 1) : actor.position.x, nz = u.horiz ? actor.position.z : (u.dir > 0 ? lo + 1 : hi - 1);
            if (Math.hypot(nx - player.x, nz - player.z) > 30 && !blocked(nx, nz, rx, rz) && !placed.some(o => o !== actor && overlaps(nx, nz, rx, rz, o))) actor.position.set(nx, 0, nz), actor.visible = true; else actor.visible = false;
            continue;
          }
          const nearPlayer = Math.abs(x - player.x) < rx + 1.1 && Math.abs(z - player.z) < rz + 1.1;
          const hitStatic = blocked(x, z, rx, rz);
          const hitCar = !nearPlayer && !hitStatic && u.wait < 4 && placed.some(o => o !== actor && overlaps(x, z, rx, rz, o));
          if (!hitStatic && !nearPlayer && !hitCar) { actor.position.set(x, 0, z); u.wait = Math.max(0, u.wait - dt); }
          else { u.wait += dt; if (hitStatic && far && u.wait > 3) { u.wait = 0; const nx = u.horiz ? (u.dir > 0 ? lo + 1 : hi - 1) : actor.position.x, nz = u.horiz ? actor.position.z : (u.dir > 0 ? lo + 1 : hi - 1); if (!blocked(nx, nz, rx, rz) && !placed.some(o => o !== actor && overlaps(nx, nz, rx, rz, o))) actor.position.set(nx, 0, nz); } if (u.wait > 8) u.wait = 0; }
        } else {
          if (blocked(x, z, rx, rz)) u.dir *= -1;
          else if (Math.abs(x - player.x) >= rx + 1.1 || Math.abs(z - player.z) >= rz + 1.1) {
            if (!placed.some(other => other !== actor && overlaps(x, z, rx, rz, other))) actor.position.set(x, 0, z);
            else u.dir *= -1;
          }
        }
        actor.position.y = surfaceHeight(actor.position.x, actor.position.z);
        actor.rotation.y = u.vehicle ? (u.horiz ? (u.dir > 0 ? 0 : Math.PI) : -u.dir * Math.PI / 2)
          : (u.horiz ? -u.dir * Math.PI / 2 : (u.dir > 0 ? Math.PI : 0));
        if (u.rig) {
          actor.visible = actor.position.distanceToSquared(player) < 8100;
          if (actor.visible) u.rig.mixer.update(dt);
        }
      }
    }
  };
}

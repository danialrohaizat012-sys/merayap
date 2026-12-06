import { Box3, CatmullRomCurve3, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function loadSedans(cars) {
  new GLTFLoader().load('/models/traffic/sedan.glb', ({ scene }) => {
    scene.rotation.y = Math.PI / 2;
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3()), center = box.getCenter(new Vector3());
    scene.scale.set(2.1 / size.z, 4.4 / size.x, 4.4 / size.x);
    const scaled = new Box3().setFromObject(scene);
    scaled.getCenter(center);
    scene.position.set(-center.x, -scaled.min.y, -center.z);
    scene.traverse(o => { if (o.isMesh) o.castShadow = true; });
    for (const car of cars) { car.clear(); car.add(scene.clone()); }
  });
}

// Left-hand approaches connect to clockwise arcs, with return turns away from the island.
export function roundaboutRoute({ x, z, radius }) {
  const point = (dx, dz) => new Vector3(x + dx, 0, z + dz);
  const arc = angles => angles.map(angle => point(radius * Math.cos(angle), radius * Math.sin(angle)));
  const route = new CatmullRomCurve3([
    point(-24, -2), point(-14, -2), point(-10, -4),
    ...arc([-2.4, -2, -1.6, -1.2, -.8]),
    point(10, -4), point(14, -2), point(24, -2), point(26, 0), point(24, 2),
    point(14, 2), point(10, 4),
    ...arc([.74, 1.14, 1.54, 1.94, 2.34]),
    point(-10, 4), point(-14, 2), point(-24, 2), point(-26, 0),
  ], true);
  route.arcLengthDivisions = 300;
  return route;
}

// Lanes crossing the broken bridge (z=-8) start east of its ramp, so cars never climb or get stuck on it.
const laneMin = u => u.horiz ? (Math.abs(u.line + 8) < 6 ? -34 : -48) : -71;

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
  const placed = [];
  for (const actor of actors) {
    const u = actor.userData, [rx, rz] = footprint(actor);
    if (u.route) {
      actor.position.copy(u.route.getPointAt(u.progress));
      const tangent = u.route.getTangentAt(u.progress);
      actor.rotation.y = Math.atan2(-tangent.z, tangent.x);
      placed.push(actor);
      continue;
    }
    const min = laneMin(u), max = u.horiz ? 92 : 95;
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
    hitsCar(x, z) { return placed.some(a => a.userData.vehicle && overlaps(x, z, 1.1, 1.1, a)); },
    update(dt, player, surfaceHeight) {
      for (const actor of placed) {
        const u = actor.userData, [rx, rz] = footprint(actor);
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
        const lo = laneMin(u), hi = u.horiz ? 92 : 95, a = u.horiz ? x : z;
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

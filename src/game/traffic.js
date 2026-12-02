import { Box3, Vector3 } from 'three';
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

function circlePoint(circle, angle) {
  return [circle.x + circle.radius * Math.cos(angle), circle.z + circle.radius * Math.sin(angle)];
}

function footprint(actor) {
  const { vehicle, horiz, circle, angle } = actor.userData;
  if (circle) return [2.2 * Math.abs(Math.sin(angle)) + 1.05 * Math.abs(Math.cos(angle)), 2.2 * Math.abs(Math.cos(angle)) + 1.05 * Math.abs(Math.sin(angle))];
  return vehicle ? (horiz ? [2.2, 1.05] : [1.05, 2.2]) : [.8, .8];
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
    if (u.circle) {
      const [x, z] = circlePoint(u.circle, u.angle);
      actor.position.set(x, 0, z);
      placed.push(actor);
      continue;
    }
    const min = u.horiz ? -48 : -71, max = u.horiz ? 92 : 95;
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
        if (u.circle) {
          const next = (u.angle + dt * u.sp / u.circle.radius) % (2 * Math.PI);
          const [x, z] = circlePoint(u.circle, next);
          const clearPlayer = Math.abs(x - player.x) >= rx + 1.1 || Math.abs(z - player.z) >= rz + 1.1;
          if (clearPlayer && !placed.some(other => other !== actor && overlaps(x, z, rx, rz, other))) {
            actor.position.set(x, 0, z);
            u.angle = next;
          }
          actor.rotation.y = -u.angle - Math.PI / 2;
          continue;
        }
        const step = dt * u.sp * u.dir;
        const x = actor.position.x + (u.horiz ? step : 0), z = actor.position.z + (u.horiz ? 0 : step);
        if (blocked(x, z, rx, rz)) u.dir *= -1;
        else if (Math.abs(x - player.x) >= rx + 1.1 || Math.abs(z - player.z) >= rz + 1.1) {
          if (!placed.some(other => other !== actor && overlaps(x, z, rx, rz, other))) actor.position.set(x, 0, z);
          else if (!u.vehicle) u.dir *= -1;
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

import { writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// GLTFExporter uses FileReader for binary output.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(buffer => {
      this.result = buffer;
      this.onloadend();
    });
  }
};

const root = new THREE.Group();
const skin = '#BD8456', hair = '#211C1C', hoodie = '#25252B';
const pants = '#35343A', lime = '#A7EF28', cream = '#F2E9D9';
const materials = new Map();
function mesh(parent, geometry, color, x, y, z) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .85, flatShading: true }));
  const part = new THREE.Mesh(geometry, materials.get(color));
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}
function oval(parent, color, x, y, z, w, h, d) {
  const part = mesh(parent, new THREE.SphereGeometry(1, 10, 7), color, x, y, z);
  part.scale.set(w, h, d);
  return part;
}
function box(parent, color, x, y, z, w, h, d) {
  return mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
}
function bar(parent, color, x1, y1, x2, y2, z, width) {
  const part = box(parent, color, (x1 + x2) / 2, (y1 + y2) / 2, z, width, Math.hypot(x2 - x1, y2 - y1), .007);
  part.rotation.z = Math.atan2(x1 - x2, y2 - y1);
}
function joint(name, x, y, z) {
  const part = new THREE.Group();
  part.name = name;
  part.position.set(x, y, z);
  root.add(part);
  return part;
}

const body = joint('Body', 0, .70, 0);
oval(body, hoodie, 0, .005, 0, .265, .255, .164);
oval(body, '#1B1B20', 0, .174, -.067, .231, .128, .143);
oval(body, '#303039', 0, -.085, .144, .155, .073, .037);
for (const side of [-1, 1]) {
  bar(body, '#A7A1A0', side * .051, .143, side * .066, .058, .161, .012);
  box(body, lime, side * .066, .054, .163, .014, .026, .01);
}
bar(body, cream, -.171, .063, -.171, .132, .158, .013);
bar(body, cream, -.171, .132, -.131, .092, .158, .013);
bar(body, cream, -.131, .092, -.091, .132, .158, .013);
bar(body, lime, -.091, .132, -.091, .063, .158, .013);

const head = joint('Head', 0, 1.13, .005);
oval(head, skin, 0, 0, 0, .296, .247, .236);
oval(head, hair, 0, .147, -.044, .298, .172, .229);
for (const [x, y, z, angle] of [[-.172,.144,.138,-.52],[-.079,.168,.171,-.48],[.026,.183,.17,-.55],[.138,.175,.142,-.63]]) {
  oval(head, hair, x, y, z, .092, .113, .076).rotation.z = angle;
}
for (const side of [-1, 1]) {
  oval(head, skin, side * .283, -.007, .008, .057, .066, .045);
  oval(head, '#F5E7D6', side * .105, .022, .216, .056, .033, .018);
  oval(head, '#362622', side * .096, .022, .232, .032, .031, .009);
  bar(head, hair, side * .053, .076, side * .153, .089, .214, .019);
  bar(head, '#634736', side * .017, -.071, side * .065, -.083, .222, .012);
}
oval(head, '#B67B51', 0, -.032, .233, .051, .041, .039);
bar(head, '#704337', -.050, -.101, .050, -.101, .223, .009);
oval(head, '#765140', 0, -.189, .143, .083, .023, .019);

for (const [side, name] of [[-1, 'Left'], [1, 'Right']]) {
  const arm = joint('Arm' + name, side * .216, .845, 0);
  oval(arm, hoodie, side * .043, -.105, 0, .093, .192, .102).rotation.z = side * .23;
  oval(arm, skin, side * .077, -.272, .004, .062, .068, .065);
  const leg = joint('Leg' + name, side * .106, .478, 0);
  oval(leg, pants, 0, -.184, 0, .116, .254, .102);
  box(leg, '#3D3C43', side * .060, -.12, .060, .081, .094, .078);
  oval(leg, '#5C5959', 0, -.396, .066, .114, .070, .164);
  box(leg, cream, 0, -.451, .070, .204, .047, .242);
  box(leg, cream, 0, -.355, .124, .122, .016, .034);
}

const track = (name, axis, times, values) => {
  const quaternion = new THREE.Quaternion();
  const euler = new THREE.Euler();
  return new THREE.QuaternionKeyframeTrack(name + '.quaternion', times, values.flatMap(value => {
    euler.set(0, 0, 0);
    euler[axis] = value;
    return quaternion.setFromEuler(euler).toArray();
  }));
};
const idle = new THREE.AnimationClip('Idle', 2.4, [
  track('Head', 'z', [0, 1.2, 2.4], [-.025, .025, -.025]),
  track('Body', 'x', [0, 1.2, 2.4], [-.018, .018, -.018]),
]);
const run = new THREE.AnimationClip('Run', .66, [
  ...[['ArmLeft', .43], ['ArmRight', -.43], ['LegLeft', -.52], ['LegRight', .52]]
    .map(([name, angle]) => track(name, 'x', [0, .33, .66], [angle, -angle, angle])),
  track('Body', 'x', [0, .33, .66], [.09, .12, .09]),
]);

const buffer = await new GLTFExporter().parseAsync(root, { binary: true, animations: [idle, run] });
await writeFile(new URL('../public/models/chibi/danial.glb', import.meta.url), Buffer.from(buffer));

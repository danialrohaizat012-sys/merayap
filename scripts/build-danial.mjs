import { writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
const skin = '#D59965', hair = '#231F20', hoodie = '#252428';
const pants = '#302D2D', lime = '#A7EF28', cream = '#F1E7D4';
const materials = new Map();

function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  if (!materials.has(color)) {
    materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .91, flatShading: true }));
  }
  const part = new THREE.Mesh(geometry, materials.get(color));
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function oval(parent, color, x, y, z, w, h, d) {
  const part = mesh(parent, new THREE.SphereGeometry(1, 10, 6), color, x, y, z);
  part.scale.set(w, h, d);
  return part;
}

function box(parent, color, x, y, z, w, h, d) {
  return mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
}

function bar(parent, color, x1, y1, x2, y2, z, width) {
  const part = box(parent, color, (x1 + x2) / 2, (y1 + y2) / 2, z, width, Math.hypot(x2 - x1, y2 - y1), .008);
  part.rotation.z = Math.atan2(x1 - x2, y2 - y1);
  return part;
}

function joint(name, x, y, z) {
  const part = new THREE.Group();
  part.name = name;
  part.position.set(x, y, z);
  root.add(part);
  return part;
}

// Each ring specifies height, half width, half depth and optional centre offsets.
function loft(parent, color, rings, { sides = 12, exponent = 1 } = {}) {
  const positions = [], indices = [];
  const shape = value => Math.sign(value) * Math.abs(value) ** exponent;
  for (const [y, rx, rz, x = 0, z = 0] of rings) {
    for (let i = 0; i < sides; i++) {
      const angle = i * 2 * Math.PI / sides;
      positions.push(x + rx * shape(Math.cos(angle)), y, z + rz * shape(Math.sin(angle)));
    }
  }
  const top = (rings.length - 1) * sides;
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    for (let ring = 0; ring < top; ring += sides) {
      indices.push(ring + i, ring + i + sides, ring + next, ring + next, ring + i + sides, ring + next + sides);
    }
    if (i > 0 && i < sides - 1) indices.push(0, i, i + 1, top, top + i + 1, top + i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return mesh(parent, geometry, color);
}

function patch(parent, color, points, project) {
  const geometry = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))));
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, project(pos.getX(i), pos.getY(i)));
  geometry.computeVertexNormals();
  return mesh(parent, geometry, color);
}

function facet(parent, color, points) {
  return mesh(parent, new ConvexGeometry(points.map(point => new THREE.Vector3(...point))), color);
}

const body = joint('Body', 0, .70, 0);
loft(body, hoodie, [[-.207,.202,.136],[-.184,.242,.162],[-.089,.259,.173],[.068,.261,.175],[.155,.236,.155],[.205,.160,.115]], { exponent: .62 });
loft(body, '#1C1B1E', [[-.222,.205,.133],[-.184,.236,.161]], { exponent: .64 });
// Folded hood leaves a V-neck from the front and a hood silhouette from the side.
facet(body, '#1A191C', [[-.228,.136,-.129],[.203,.137,-.129],[-.176,.228,-.179],[.176,.228,-.179],[-.171,.266,-.065],[.171,.266,-.065],[0,.152,.11],[0,.269,-.103]]);
facet(body, '#343237', [[-.169,.209,-.035],[-.137,.257,-.011],[-.109,.214,.117],[-.020,.160,.164],[-.100,.162,.139],[-.142,.186,.091]]);
facet(body, '#343237', [[.169,.209,-.035],[.137,.257,-.011],[.109,.214,.117],[.020,.160,.164],[.100,.162,.139],[.142,.186,.091]]);
facet(body, '#2D2B30', [[-.172,-.148,.135],[.172,-.148,.135],[-.151,-.140,.181],[.151,-.140,.181],[-.118,-.042,.184],[.118,-.042,.184],[-.122,-.035,.151],[.122,-.035,.151]]);
for (const side of [-1, 1]) {
  bar(body, '#9C9A94', side * .050, .155, side * .060, .034, .173, .013);
  box(body, lime, side * .060, .022, .175, .014, .027, .015);
}
// Small Meney chest mark, opposite the wearer's right shoulder.
for (const [x1, y1, x2, y2, color] of [
  [.117,.052,.117,.113,cream], [.117,.113,.147,.083,cream],
  [.147,.083,.179,.113,cream], [.179,.113,.179,.052,lime],
]) bar(body, color, x1, y1, x2, y2, .170, .011);
const chestLetters = [
  [[0,0],[0,1],[.5,.55],[1,1],[1,0]],
  [[1,0],[0,0],[0,1],[1,1]], [[0,.51],[.8,.51]],
  [[0,0],[0,1],[1,0],[1,1]],
  [[1,0],[0,0],[0,1],[1,1]], [[0,.51],[.8,.51]],
  [[0,1],[.5,.52],[1,1]], [[.5,.52],[.5,0]],
];
for (const [i, points] of chestLetters.entries()) {
  const column = [0, 1, 1, 2, 3, 3, 4, 4][i];
  for (let j = 1; j < points.length; j++) {
    const [ax, ay] = points[j - 1], [bx, by] = points[j];
    const x = .109 + column * .016;
    bar(body, cream, x + ax*.011, .022 + ay*.013, x + bx*.011, .022 + by*.013, .168, .003);
  }
}

const head = joint('Head', 0, 1.148, .012);
const faceRings = [
  [-.226,.061,.065,0,.070],[-.209,.143,.130,0,.056],[-.164,.223,.183,0,.043],
  [-.101,.270,.212,0,.026],[-.022,.288,.223,0,.014],[.052,.282,.229,0,.006],
  [.131,.252,.218,0,-.005],[.191,.211,.184,0,-.019],[.221,.131,.106,0,-.034],
];
loft(head, skin, faceRings, { sides: 20, exponent: .80 });

function faceZ(x, y) {
  const top = faceRings.findIndex(ring => ring[0] >= y);
  const a = faceRings[Math.max(0, top - 1)];
  const b = faceRings[top];
  const t = (y - a[0]) / (b[0] - a[0]);
  const [rx, rz, , z] = a.slice(1).map((value, i) => THREE.MathUtils.lerp(value, b[i + 1], t));
  return z + rz * Math.max(0, 1 - (Math.abs(x) / rx) ** 2.5) ** .4;
}
const facial = (color, points, offset = .004) => patch(head, color, points, (x, y) => faceZ(x, y) + offset);

// The crop is built from angular clumps so it still reads at city-camera distance.
loft(head, hair, [[.004,.234,.184,0,-.053],[.089,.288,.211,0,-.054],[.185,.302,.234,-.015,-.033],
  [.259,.259,.213,-.029,-.034],[.300,.164,.130,-.036,-.034],[.318,.061,.050,-.064,-.047]],
  { sides: 12, exponent: .87 });
facet(head, '#2D2829', [[-.273,.190,.040],[-.220,.272,-.044],[-.141,.314,-.015],
  [-.181,.297,.090],[-.247,.238,.134],[-.284,.176,.138]]);
facet(head, '#282425', [[-.192,.257,-.092],[-.101,.313,-.108],[-.067,.325,-.019],
  [.020,.316,.011],[-.063,.285,.145],[-.145,.285,.120]]);
facet(head, '#292526', [[-.024,.277,-.152],[.072,.292,-.080],[.118,.284,-.033],
  [.218,.236,.030],[.151,.227,.132],[.045,.270,.124]]);
const locks = [
  { root:[-.218,.248,.127], tip:[-.284,.079,.172], w:.108, color:'#242021' },
  { root:[-.159,.282,.156], tip:[-.205,.075,.210], w:.112, color:'#2D2828' },
  { root:[-.091,.295,.167], tip:[-.101,.079,.238], w:.113, color:'#262223' },
  { root:[-.014,.274,.180], tip:[-.032,.119,.240], w:.108, color:'#2E2929' },
  { root:[.064,.262,.164], tip:[.047,.141,.233], w:.101, color:'#242021' },
  { root:[.134,.229,.147], tip:[.131,.134,.219], w:.093, color:'#2A2525' },
  { root:[.208,.197,.105], tip:[.251,.061,.145], w:.087, color:'#231F20' },
];
for (const {root: [x,y,z], tip: [tx,ty,tz], w, color} of locks) {
  facet(head, color, [[x-w/2,y-.022,z-.061],[x+w/2,y-.035,z-.053],[x+w/2,y-.069,z+.019],
    [x-.009,y+.016,z+.005],[x-.057,y-.066,z+.044],[(x+tx-.032)/2,y-.102,z+.078],[tx-.032,ty,tz]]);
}
for (const side of [-1, 1]) {
  oval(head, skin, side * .280, -.058, .001, .057, .072, .049);
  oval(head, '#AD724F', side * .301, -.060, .036, .027, .043, .012);
  const mirror = points => points.map(([x, y]) => [x * side, y]);
  facial(hair, mirror([[.056,.049],[.084,.081],[.121,.092],[.164,.082],[.189,.061],[.169,.049],[.128,.062],[.085,.054]]), .006);
  const eye = points => mirror(points).map(([x,y]) => [x, y - .007]);
  facial('#F5EAD7', eye([[.057,.014],[.081,.029],[.119,.034],[.155,.028],[.184,.016],
    [.176,-.003],[.157,-.023],[.122,-.032],[.090,-.029],[.069,-.016]]), .008);
  facial('#392821', eye([[.084,.026],[.116,.033],[.151,.025],[.162,.012],
    [.159,-.009],[.144,-.026],[.119,-.032],[.096,-.026],[.084,-.012],[.079,.007]]), .011);
  facial('#4A362E', eye([[.087,.024],[.118,.028],[.148,.022],[.151,.012],[.086,.011]]), .013);
  facial('#EDE4D4', eye([[.097,.016],[.107,.017],[.109,.007],[.098,.007]]), .015);
  // Bold upper lash and an open lower edge give the mockup its relaxed expression.
  facial('#292022', eye([[.048,.010],[.071,.028],[.105,.041],[.139,.041],[.168,.034],
    [.195,.018],[.180,.015],[.156,.024],[.124,.029],[.096,.026],[.073,.019]]), .017);
  for (const [x,y] of [[.018,-.107],[.034,-.111],[.052,-.115],[.027,-.207],[.044,-.203],[.058,-.196]]) {
    facial('#815643', mirror([[x,y],[x+.007,y+.012],[x+.011,y+.008],[x+.007,y-.003]]));
  }
}
// Shape the bridge into the forehead and cheeks, with a shallow tip.
const nose = [[-.034,-.074,.008],[-.021,-.049,.019],[-.012,-.018,.005],
  [.012,-.018,.005],[.021,-.049,.019],[.034,-.074,.008],[.017,-.086,.016],
  [0,-.089,.012],[-.017,-.086,.016],[0,-.069,.033],[0,-.040,.020]];
const noseGeometry = new THREE.BufferGeometry();
noseGeometry.setAttribute('position', new THREE.Float32BufferAttribute(nose.flatMap(([x,y,z]) => [x,y,faceZ(x,y)+z]), 3));
noseGeometry.setIndex([0,9,1,1,10,2,1,9,10,2,10,3,3,10,4,4,10,9,4,9,5,5,9,6,6,9,7,7,9,8,8,9,0]);
noseGeometry.computeVertexNormals();
mesh(head,noseGeometry,'#D09464');
facial('#785248', [[-.060,-.126],[-.034,-.130],[0,-.135],[.032,-.131],[.062,-.117],
  [.056,-.129],[.030,-.140],[0,-.144],[-.032,-.141],[-.055,-.133]], .006);

for (const [side, name] of [[-1, 'Left'], [1, 'Right']]) {
  const arm = joint('Arm' + name, side * .219, .838, 0);
  loft(arm, hoodie, [[-.257,.078,.084,side*.097],[-.211,.091,.101,side*.080],
    [-.114,.104,.107,side*.053],[-.035,.100,.097,side*.019],[.025,.077,.075]], { sides: 10, exponent: .69 });
  loft(arm, '#1C1B1F', [[-.270,.073,.076,side*.100],[-.227,.083,.090,side*.090]], { sides: 10 });
  oval(arm, skin, side * .106, -.299, .006, .067, .061, .066);
  oval(arm, '#CD8E5F', side * .057, -.290, .031, .030, .035, .035);

  const leg = joint('Leg' + name, side * .113, .504, 0);
  loft(leg, pants, [[-.369,.090,.086,side*.020],[-.329,.105,.106,side*.031],
    [-.198,.110,.107,side*.018],[-.090,.122,.117,side*.008],[.001,.116,.119]], { exponent: .62 });
  facet(leg, '#393639', [[side*.028,-.097,.100],[side*.110,-.094,.064],[side*.128,-.116,.093],
    [side*.123,-.211,.083],[side*.030,-.210,.127],[side*.022,-.116,.138]]);
  facet(leg, '#454144', [[side*.021,-.104,.145],[side*.128,-.110,.104],
    [side*.119,-.144,.103],[side*.032,-.141,.144],[side*.075,-.118,.155]]);
  loft(leg, cream, [[-.503,.090,.154,side*.019,.062],[-.488,.104,.169,side*.019,.062],
    [-.454,.104,.169,side*.019,.062]], { exponent: .65 });
  loft(leg, '#49474A', [[-.454,.103,.166,side*.019,.063],[-.412,.099,.149,side*.019,.059],
    [-.365,.083,.094,side*.017,.013],[-.338,.066,.074,side*.015,-.015]], { exponent: .68 });
  const lace = box(leg, cream, side*.018, -.401, .191, .115, .012, .032);
  lace.rotation.x = .53;
  const lace2 = box(leg, cream, side*.018, -.385, .160, .110, .012, .029);
  lace2.rotation.x = .58;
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

// Keep each animation joint independent while batching parts of the same material.
for (const joint of root.children) {
  const parts = new Map();
  for (const part of joint.children) {
    part.updateMatrix();
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.deleteAttribute('uv');
    geometry.applyMatrix4(part.matrix);
    if (!parts.has(part.material)) parts.set(part.material, []);
    parts.get(part.material).push(geometry);
  }
  joint.clear();
  for (const [material, geometries] of parts) {
    joint.add(new THREE.Mesh(mergeVertices(mergeGeometries(geometries)), material));
  }
}

const buffer = await new GLTFExporter().parseAsync(root, { binary: true, animations: [idle, run] });
await writeFile(new URL('../public/models/chibi/danial.glb', import.meta.url), Buffer.from(buffer));

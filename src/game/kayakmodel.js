// Procedural sit-on-top recreational kayak + paddler (no downloaded assets).
// Modelled on a real touring kayak: lofted hull (pointed bow, rocker, raised bow/stern sheer), black gunwale tube, cockpit coaming,
// bungee deck lacing with pad-eyes, carry toggles, and a two-blade feathered paddle held by a chibi paddler in an orange life vest.
// buildKayak({ mat, skin, hair, vest, shirt, cap, blade }) -> { root, hull, paddle, setHull(mat), sync() }
import * as THREE from 'three';

const HL = 3.7, HW = .37, N = 30, AR = 20; // length, half beam, stations, points around the section
const sgn = v => v < 0 ? -1 : 1;
const deckY = t => .27 + .24 * Math.pow(Math.abs(2 * t - 1), 2.3);   // deck height along the hull (rises at bow and stern)
const keelY = t => .03 + .2 * Math.pow(Math.abs(2 * t - 1), 2.6);    // keel rocker
const halfW = t => HW * Math.pow(Math.sin(Math.PI * Math.min(.995, Math.max(.005, t))), .5);
const zAt = t => -HL / 2 + HL * t;
// point on the hull surface at station t, angle a (0 = starboard side, pi/2 = deck centre, pi = port, 3pi/2 = keel)
function pt(t, a, lift = 0) {
  const w = halfW(t), top = deckY(t), bot = keelY(t), mid = (top + bot) / 2, hh = (top - bot) / 2, c = Math.cos(a), s = Math.sin(a);
  const sy = s >= 0 ? Math.pow(s, .85) : Math.pow(-s, .7) * -1;
  return new THREE.Vector3(sgn(c) * w * Math.pow(Math.abs(c), .62), mid + hh * sy + lift, zAt(t));
}

function hullGeo() {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= AR; j++) { const v = pt(i / N, (j / AR) * Math.PI * 2); pos.push(v.x, v.y, v.z); uv.push(i / N * 1.0, j / AR); }
  for (let i = 0; i < N; i++) for (let j = 0; j < AR; j++) { const a = i * (AR + 1) + j, b = a + AR + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buildKayak(o = {}) {
  const M = (c, p = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: 0 }, p));
  const black = M('#16171C', { roughness: .8 }), skinM = M(o.skin || '#E2AE80', { roughness: .8 }), shirtM = M(o.shirt || '#2F6FD0', { roughness: .9 }), vestM = M(o.vest || '#FF6A1A', { roughness: .7 });
  const root = new THREE.Group(), boat = new THREE.Group(); root.add(boat);
  const hull = new THREE.Mesh(hullGeo(), o.mat || M('#E83E9A')); boat.add(hull);

  // black gunwale tube along both sheer lines
  for (const s of [1, -1]) { const pts = []; for (let i = 1; i < N; i += 1) { const v = pt(i / N, s > 0 ? .33 : Math.PI - .33, .012); pts.push(v); } const c = new THREE.CatmullRomCurve3(pts); const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 40, .022, 6, false), black); boat.add(tube); }
  // cockpit coaming: oval ring + dark well + seat back
  const cz = .12, ca = .3, cb = .52, cy = deckY((cz + HL / 2) / HL) + .012;
  const ring = []; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; ring.push(new THREE.Vector3(Math.cos(a) * ca, cy + .02 + Math.max(0, -Math.sin(a)) * 0, cz + Math.sin(a) * cb)); }
  const coam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 56, .035, 6, true), black); boat.add(coam);
  const wg = new THREE.CircleGeometry(1, 24); wg.scale(ca - .02, cb - .02, 1); const well = new THREE.Mesh(wg, M('#0B0C10', { roughness: 1 })); well.rotation.x = -Math.PI / 2; well.position.set(0, cy + .002, cz); boat.add(well);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.4, .06, .34), M('#2A2D36', { roughness: .9 })); seat.position.set(0, cy - .12, cz + .12); boat.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(.4, .3, .05), M('#2A2D36', { roughness: .9 })); back.position.set(0, cy + .04, cz + .36); back.rotation.x = -.25; boat.add(back);

  // bow deck: pad-eyes + bungee X lacing (the detail that sells it in the reference photos)
  const cyl = (a, b, r, m) => { const d = b.clone().sub(a), l = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 5), m); c.position.copy(a).addScaledVector(d, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return c; };
  const eyes = [.1, .16, .22, .28, .34], A = 1.12; // angles near the deck edge
  const L1 = eyes.map(t => pt(t, A, .006)), R1 = eyes.map(t => pt(t, Math.PI - A, .006));
  for (const v of [...L1, ...R1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.026, 6, 5), M('#C9CED8', { metalness: .5, roughness: .4 })); e.position.copy(v); boat.add(e); }
  for (let i = 0; i < eyes.length - 1; i++) { boat.add(cyl(L1[i], R1[i + 1], .011, black)); boat.add(cyl(R1[i], L1[i + 1], .011, black)); }
  // stern: hatch plate + carry toggles at both ends
  const hz = .78, hy = deckY((hz + HL / 2) / HL) + .006, hatch = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .025, 20), M('#1E2026', { roughness: .6 })); hatch.position.set(0, hy, hz); boat.add(hatch);
  const hrim = new THREE.Mesh(new THREE.TorusGeometry(.19, .014, 6, 20), M('#C9CED8', { metalness: .4 })); hrim.rotation.x = Math.PI / 2; hrim.position.set(0, hy + .014, hz); boat.add(hrim);
  for (const e of [-1, 1]) { const z = e * (HL / 2 - .08), y = e < 0 ? deckY(.02) + .02 : deckY(.98) + .02; const h = new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 6, 12, Math.PI), black); h.position.set(0, y, z); boat.add(h); }

  // paddler (chibi, facing -z): blue shirt, orange vest, brown hair; arms follow the paddle each frame
  const P = new THREE.Group(); boat.add(P); P.position.set(0, cy - .02, cz + .08);
  const tors = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .3, 4, 12), shirtM); tors.position.y = .36; P.add(tors);
  const vest = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .2, 4, 12), vestM); vest.position.set(0, .36, 0); vest.scale.set(1.08, 1, 1.02); P.add(vest);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(.05, .46, .02), M('#FFD34A')); strap.position.set(.07, .38, -.2); strap.rotation.z = .05; P.add(strap); const strap2 = strap.clone(); strap2.position.x = -.07; P.add(strap2);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), skinM); head.position.set(0, .82, -.02); P.add(head);
  const hairM = M(o.hair || '#5A3A22', { roughness: .9 }); const hair = new THREE.Mesh(new THREE.SphereGeometry(.215, 16, 10, 0, Math.PI * 2, 0, Math.PI * .55), hairM); hair.position.set(0, .83, .015); hair.rotation.x = -.15; P.add(hair);
  const bangs = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * .28), hairM); bangs.position.set(0, .86, -.05); bangs.rotation.x = -.55; P.add(bangs);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.026, 8, 6), M('#16171C')); e.position.set(s * .075, .83, -.19); P.add(e); const c = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), M('#E58C7E', { roughness: 1 })); c.position.set(s * .12, .78, -.17); c.scale.z = .4; P.add(c); }
  if (o.cap) { const cap = new THREE.Mesh(new THREE.SphereGeometry(.225, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(o.cap, { roughness: .8 })); cap.position.set(0, .86, 0); P.add(cap); const br = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .02, 14, 1, false, -Math.PI / 2 - .9, 1.8), M(o.cap, { roughness: .8 })); br.position.set(0, .87, -.2); br.scale.z = .8; P.add(br); }
  // paddle: dark shaft, grip rings, two spoon blades feathered ~80 deg
  const paddle = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 2.3, 8), M('#23252C', { roughness: .5 })); shaft.rotation.z = Math.PI / 2; paddle.add(shaft);
  const bl = new THREE.Shape(); bl.absellipse(0, 0, .3, .11, 0, Math.PI * 2, false, 0);
  const bg = new THREE.ExtrudeGeometry(bl, { depth: .014, bevelEnabled: false, curveSegments: 14 }); const bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) bp.setZ(i, bp.getZ(i) + 1.6 * bp.getY(i) * bp.getY(i)); bg.computeVertexNormals();
  const bladeM = M(o.blade || '#F2C21B', { roughness: .45 });
  [[-1, 0], [1, 1.4]].forEach(([s, tw]) => { const b = new THREE.Mesh(bg, bladeM); b.position.set(s * 1.08, 0, 0); b.rotation.x = tw; paddle.add(b); const col = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .06, 8), black); col.rotation.z = Math.PI / 2; col.position.set(s * .86, 0, 0); paddle.add(col); });
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .1, 8), M('#8A8E99', { roughness: .9 })); g.rotation.z = Math.PI / 2; g.position.set(s * .4, 0, 0); paddle.add(g); }
  paddle.position.set(0, cy + .6, cz - .8); boat.add(paddle); // held up and forward so the hands are in view from the first-person camera

  // arms: upper limb capsule from shoulder to the hand on the paddle; hands are skin spheres
  const arm = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.055, .05, 1, 8), shirtM); const h = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), skinM); boat.add(m, h); return { m, h }; };
  const arms = [arm(), arm()], up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), dir = new THREE.Vector3();
  const sync = () => {
    paddle.updateMatrix();
    [-1, 1].forEach((s, i) => {
      const hand = tmp.set(s * .2, 0, 0).applyMatrix4(paddle.matrix).clone();
      const sh = new THREE.Vector3(s * .24, cy - .02 + .56, cz + .08 + .02);
      dir.copy(hand).sub(sh); const l = dir.length(); const a = arms[i];
      a.m.position.copy(sh).addScaledVector(dir, .5); a.m.scale.set(1, l, 1); a.m.quaternion.setFromUnitVectors(up, dir.normalize()); a.h.position.copy(hand);
    });
  };
  sync();
  const setHull = m => { hull.material = m; };
  const setFirstPerson = on => { P.visible = !on; }; // first person hides the paddler's body but keeps the arms and hands on the paddle in view
  return { root, hull, paddle, setHull, sync, P, setFirstPerson, arms };
}

// Paya Kampung fishing scene dressing: a proper kampung swamp pond instead of bare pine trees. Pond edge of mud and reed belts, lily pads with
// lotus flowers, water hyacinth, a sunken log, coconut palms, bananas and bamboo on the far bank, a stilt pondok with a tin roof and lamp, a
// sampan tied to a post, ducks swimming, egrets on the bank, dragonflies near the float, mist, fireflies at night.
// build() adds everything to `scene` and returns update(dt, t). Pond water lies in front of z = -13; everything beyond is land.
import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, flatShading: true }, o));
function soft(draw, w = 128, h = 128) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function buildPayaScene(scene, { night = false } = {}) {
  const g = new THREE.Group(); scene.add(g); const anim = [];
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const FAR = -13;

  // ----- land beyond the pond + muddy banks left and right (hides the infinite water plane)
  add(new THREE.PlaneGeometry(220, 70).rotateX(-Math.PI / 2), M('#5A7A3A'), 0, .12, FAR - 35);
  add(new THREE.PlaneGeometry(220, 3).rotateX(-Math.PI / 2), M('#6B5A3C'), 0, .13, FAR + .6); // mud rim
  for (const sd of [-1, 1]) { const bank = add(new THREE.BoxGeometry(14, 1.2, 16), M('#5E7A3A'), sd * 17.5, .1, -5); bank.rotation.y = sd * .12; add(new THREE.BoxGeometry(1.6, .8, 15), M('#6B5A3C'), sd * 10.4, -.1, -5); }

  // ----- reeds and cattails: a belt along the far edge and clumps on the sides
  const reedM = M('#6F9A3A', { side: THREE.DoubleSide }), headM = M('#6B4A2A'), reedG = new THREE.PlaneGeometry(.1, 1).translate(0, .5, 0), headG = new THREE.CylinderGeometry(.05, .05, .4, 6).translate(0, .2, 0);
  const reeds = new THREE.InstancedMesh(reedG, reedM, 360), heads = new THREE.InstancedMesh(headG, headM, 90), D = new THREE.Object3D(); let ri = 0, hi = 0;
  const clump = (cx, cz, n, sp) => { for (let i = 0; i < n && ri < 360; i++) { const h = rnd(1.1, 2.4); D.position.set(cx + rnd(-sp, sp), .05, cz + rnd(-sp * .6, sp * .6)); D.rotation.set(rnd(-.15, .15), rnd(0, 6.28), rnd(-.12, .12)); D.scale.set(1, h, 1); D.updateMatrix(); reeds.setMatrixAt(ri++, D.matrix); if (i % 4 === 0 && hi < 90) { D.position.y = h * .7; D.scale.set(1, 1, 1); D.updateMatrix(); heads.setMatrixAt(hi++, D.matrix); } } };
  for (let x = -12; x <= 12; x += 1.6) clump(x, FAR + rnd(-.5, .5), 6, .9);
  for (const sd of [-1, 1]) for (let z = -2; z >= -12; z -= 2.2) clump(sd * (9.4 + rnd(0, .6)), z, 5, .7);
  reeds.count = ri; heads.count = hi; g.add(reeds, heads);

  // ----- lily pads + lotus + hyacinth, floating just above the water
  const padG = new THREE.CircleGeometry(.5, 14, .35, 5.6).rotateX(-Math.PI / 2), pads = new THREE.InstancedMesh(padG, M('#4F8A3C', { side: THREE.DoubleSide, flatShading: false }), 90);
  for (let i = 0; i < 90; i++) { const x = rnd(-9, 9), z = rnd(-12.2, -1), s = rnd(.5, 1.3); D.position.set(x, .09, z); D.rotation.set(0, rnd(0, 6.28), 0); D.scale.set(s, 1, s); D.updateMatrix(); pads.setMatrixAt(i, D.matrix); pads.setColorAt(i, new THREE.Color().setHSL(.27 + rnd(-.03, .03), .45, rnd(.26, .38))); }
  g.add(pads);
  const lotus = new THREE.Group(); g.add(lotus); const petM = M('#F29BB8', { flatShading: false, side: THREE.DoubleSide }), petM2 = M('#FFFFFF', { flatShading: false, side: THREE.DoubleSide }), petG = new THREE.SphereGeometry(.2, 8, 6, 0, Math.PI, 0, Math.PI / 2).scale(.55, 1.1, .3).translate(0, .18, 0);
  for (let i = 0; i < 14; i++) { const f = new THREE.Group(); f.position.set(rnd(-8, 8), .1, rnd(-12, -2.4)); lotus.add(f); const n = 9, white = i % 4 === 0; for (let k = 0; k < n; k++) { const p = new THREE.Mesh(petG, white ? petM2 : petM), ring = k < 5 ? 0 : 1; p.rotation.set(-.55 + ring * .5, k / (k < 5 ? 5 : 4) * Math.PI * 2 + ring * .6, 0, 'YXZ'); p.scale.setScalar(1 - ring * .3); f.add(p); }
    add(new THREE.SphereGeometry(.07, 8, 6), M('#FFC93C'), 0, .2, 0, f); const st = add(new THREE.CylinderGeometry(.015, .02, .35, 5), M('#4F8A3C'), 0, .0, 0, f); st.position.y = -.04; f.userData.ph = rnd(0, 6); anim.push((dt, t) => { f.position.y = .1 + Math.sin(t * .8 + f.userData.ph) * .015; }); }
  const hyaG = new THREE.SphereGeometry(.28, 8, 6).scale(1, .55, 1), hyaM = M('#6FB04A', { flatShading: false });
  for (let i = 0; i < 12; i++) add(hyaG, hyaM, rnd(-8, 8), .13, rnd(-12, -2.5)).scale.multiplyScalar(rnd(.8, 1.6));
  // a half-sunken log
  { const lg = add(new THREE.CylinderGeometry(.22, .28, 4.2, 8), M('#5A4128'), 5.4, .02, -8.2); lg.rotation.set(0, 0, Math.PI / 2); lg.rotation.y = .5; add(new THREE.CylinderGeometry(.06, .08, .6, 5), M('#5A4128'), 6.6, .25, -7.6).rotation.z = .5; }

  // ----- far bank: coconut palms, bananas, bamboo, shrubs
  const trunkM = M('#8A6A44'), frondM = M('#3F8A3C', { side: THREE.DoubleSide, flatShading: false }), frondG = new THREE.PlaneGeometry(.55, 3.4, 1, 6); { const pa = frondG.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setZ(i, -Math.pow(Math.max(0, y + 1.7) / 3.4, 2) * 1.1); } frondG.translate(0, 1.7, 0); frondG.computeVertexNormals(); }
  const palm = (x, z, h0, lean) => { const h = h0 * .68; const p = new THREE.Group(); p.position.set(x, .1, z); g.add(p); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, h, 7).translate(0, h / 2, 0), trunkM); tr.rotation.z = lean; p.add(tr); const top = new THREE.Group(); top.position.set(-Math.sin(lean) * h, Math.cos(lean) * h, 0); p.add(top);
    for (let k = 0; k < 9; k++) { const fr = new THREE.Mesh(frondG, frondM); fr.rotation.set(-.9 - rnd(0, .25), k / 9 * Math.PI * 2, 0, 'YXZ'); fr.scale.setScalar(rnd(.9, 1.3)); top.add(fr); } for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(.17, 7, 6), M('#6A8A2A'), rnd(-.2, .2), -.2, rnd(-.2, .2), top);
    anim.push((dt, t) => { top.rotation.z = Math.sin(t * .7 + x) * .03; }); };
  [[-16, -17, 7.5, .12], [-9, -19, 8.5, -.08], [3, -21, 9, .1], [12, -17, 7, -.12], [19, -20, 8.2, .06], [-3, -16.6, 6.2, -.14], [25, -16, 7.4, .1], [-23, -18, 7.8, -.06]].forEach(a => palm(...a));
  const leafM = M('#5FA43C', { side: THREE.DoubleSide, flatShading: false }), leafG = new THREE.PlaneGeometry(.9, 2.6, 1, 4).translate(0, 1.3, 0);
  const banana = (x, z) => { const b = new THREE.Group(); b.position.set(x, .1, z); g.add(b); for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(leafG, leafM); lf.rotation.set(-.55 - rnd(0, .4), k / 7 * Math.PI * 2, 0, 'YXZ'); lf.scale.setScalar(rnd(.8, 1.2)); b.add(lf); } add(new THREE.CylinderGeometry(.12, .16, 1.4, 6), M('#7FA050'), 0, .7, 0, b); };
  [[-12, -15.6], [-5, -17], [8, -16], [15.5, -15], [22, -18], [-19.5, -16]].forEach(a => banana(...a));
  const bam = (x, z) => { for (let i = 0; i < 7; i++) { const h = rnd(5, 8), c = add(new THREE.CylinderGeometry(.06, .08, h, 5), M('#9DB55A'), x + rnd(-.7, .7), h / 2, z + rnd(-.5, .5)); c.rotation.set(rnd(-.08, .08), 0, rnd(-.1, .1)); for (let n = 1; n < 5; n++) add(new THREE.TorusGeometry(.085, .015, 4, 8), M('#6A8A3A'), c.position.x, n * h / 5, c.position.z).rotation.x = Math.PI / 2; const tuft = add(new THREE.ConeGeometry(.5, 1.4, 5), M('#7FA040', { flatShading: false }), c.position.x, h, c.position.z); tuft.rotation.z = rnd(-.3, .3); } };
  bam(-21, -15); bam(17.5, -14.5); bam(-1, -22);
  for (let i = 0; i < 16; i++) add(new THREE.IcosahedronGeometry(rnd(.5, 1.1), 0), M(['#4F7A2F', '#5E8A3A', '#3E6A2A'][i % 3]), rnd(-26, 26), .4, rnd(-15, -20)).scale.y = .7;

  // ----- pondok on stilts with a tin roof, lamp, hanging fishing net and a rod rack
  { const pk = new THREE.Group(); pk.position.set(-6.5, 0, -15.2); g.add(pk); const wood = M('#8A6038'), dark = M('#5A3E24');
    for (const [x, z] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) add(new THREE.CylinderGeometry(.1, .12, 1.8, 6), dark, x, .8, z, pk);
    add(new THREE.BoxGeometry(4, .16, 3, 1, 1, 1), wood, 0, 1.75, 0, pk); for (const [x, z, w, d] of [[0, -1.5, 4, .1], [-2, 0, .1, 3], [2, 0, .1, 3]]) add(new THREE.BoxGeometry(w, 1.5, d), M('#B48A56'), x, 2.6, z, pk);
    for (const x of [-1.9, 1.9]) add(new THREE.CylinderGeometry(.07, .07, 2.6, 5), dark, x, 2.9, 1.4, pk); const roof = add(new THREE.BoxGeometry(5, .08, 3.8), M('#B7C0C6', { metalness: .5, roughness: .45 }), 0, 4.3, .1, pk); roof.rotation.x = .12; for (let i = 0; i < 8; i++) add(new THREE.BoxGeometry(.04, .1, 3.8), M('#9AA3AA', { metalness: .5 }), -2.2 + i * .62, 4.36, .1, pk).rotation.x = .12;
    const lamp = add(new THREE.SphereGeometry(.14, 10, 8), new THREE.MeshBasicMaterial({ color: night ? '#FFE9A8' : '#E8D9A0' }), 1.2, 3.9, 1.2, pk); if (night) { const pl = new THREE.PointLight('#FFD27A', 14, 12, 1.6); pl.position.set(-6.5 + 1.2, 3.9, -15.2 + 1.5); g.add(pl); }
    const net = add(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshStandardMaterial({ map: soft((c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.strokeStyle = '#D8D0B0'; c.lineWidth = 2; for (let i = 0; i <= 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 12); c.lineTo(w, i * h / 12); c.stroke(); } }, 128, 128), transparent: true, side: THREE.DoubleSide, roughness: 1 }), 0, 3.0, -1.3, pk);
    add(new THREE.BoxGeometry(1.6, .12, .5), wood, -3, .06, 1.2, pk).rotation.y = .2; for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(.9, .06, .35), wood, -2.8 + i * .55, .06 - i * .005, 2.2 - i * .8, pk).rotation.y = .1; // boardwalk
  }
  // sampan tied up at the bank
  { const sp = new THREE.Group(); sp.position.set(8.4, .02, -10.6); sp.rotation.y = -.5; g.add(sp); const hull = new THREE.Shape(); hull.moveTo(-1.8, 0); hull.quadraticCurveTo(0, -.7, 1.8, 0); hull.lineTo(1.8, .5); hull.lineTo(-1.8, .5); hull.closePath();
    const hm = add(new THREE.ExtrudeGeometry(hull, { depth: .9, bevelEnabled: false }).translate(0, 0, -.45), M('#2F6F86'), 0, .1, 0, sp); add(new THREE.BoxGeometry(3.4, .06, .15), M('#E9DFC6'), 0, .6, .45, sp); add(new THREE.BoxGeometry(3.4, .06, .15), M('#E9DFC6'), 0, .6, -.45, sp); add(new THREE.BoxGeometry(.9, .06, .8), M('#8A6038'), .2, .32, 0, sp); add(new THREE.CylinderGeometry(.03, .03, 2.8, 5), M('#6B4A2E'), -.9, .55, 0, sp).rotation.z = 1.2;
    anim.push((dt, t) => { sp.position.y = .02 + Math.sin(t * 1.1) * .02; sp.rotation.z = Math.sin(t * .9) * .025; }); }

  // ----- ducks swimming, egrets on the bank
  const duck = (x, z, dir) => { const d = new THREE.Group(); g.add(d); add(new THREE.SphereGeometry(.2, 10, 8).scale(1.5, .8, 1), M('#8A6A3A', { flatShading: false }), 0, .15, 0, d); add(new THREE.SphereGeometry(.1, 8, 6), M('#2F7A4A', { flatShading: false }), .27, .35, 0, d); add(new THREE.ConeGeometry(.04, .12, 5), M('#F2A33A'), .4, .33, 0, d).rotation.z = -Math.PI / 2; add(new THREE.ConeGeometry(.08, .22, 5), M('#6B4A2A'), -.3, .2, 0, d).rotation.z = Math.PI / 2 + .5;
    const o = { x, z, v: rnd(.12, .22) * dir, ph: rnd(0, 6) }; anim.push((dt, t) => { o.x += o.v * dt; if (o.x > 8.5) o.v = -Math.abs(o.v); else if (o.x < -8.5) o.v = Math.abs(o.v); d.position.set(o.x, .06 + Math.sin(t * 2 + o.ph) * .012, o.z + Math.sin(t * .5 + o.ph) * .4); d.rotation.y = o.v > 0 ? 0 : Math.PI; }); };
  duck(-3, -9.6, 1); duck(-2.2, -9.9, 1); duck(4.5, -11, -1);
  const egret = (x, z, ry) => { const e = new THREE.Group(); e.position.set(x, .1, z); e.rotation.y = ry; g.add(e); const W = M('#F7F7F2', { flatShading: false }); add(new THREE.SphereGeometry(.2, 8, 6).scale(1.6, .9, .9), W, 0, .85, 0, e); const neck = add(new THREE.CylinderGeometry(.04, .06, .6, 5), W, .28, 1.15, 0, e); neck.rotation.z = -.5; add(new THREE.SphereGeometry(.07, 7, 6), W, .45, 1.42, 0, e); add(new THREE.ConeGeometry(.025, .28, 4), M('#F2C23A'), .64, 1.42, 0, e).rotation.z = -Math.PI / 2; for (const dz of [-.06, .06]) add(new THREE.CylinderGeometry(.015, .015, .8, 4), M('#2A2A2A'), 0, .4, dz, e);
    anim.push((dt, t) => { neck.rotation.z = -.5 + Math.sin(t * .6 + x) * .12; }); };
  egret(-9.3, -11.4, .4); egret(9.6, -9, 2.6); egret(-10, -4.6, -.2);

  // ----- dragonflies near the angler (day) / fireflies (night)
  const wingT = soft((c, w, h) => { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(w / 2, h / 2, w * .45, h * .16, 0, 0, 7); c.fill(); }, 64, 32), wingM = new THREE.MeshBasicMaterial({ map: wingT, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  if (!night) for (let i = 0; i < 4; i++) { const f = new THREE.Group(); g.add(f); add(new THREE.CylinderGeometry(.012, .008, .26, 4).rotateZ(Math.PI / 2), M(['#D63C3C', '#2F8AD6', '#2FBF7A', '#E8A100'][i], { flatShading: false }), 0, 0, 0, f); const w1 = add(new THREE.PlaneGeometry(.2, .1), wingM, .03, .01, .06, f), w2 = add(new THREE.PlaneGeometry(.2, .1), wingM, .03, .01, -.06, f); w1.rotation.x = w2.rotation.x = Math.PI / 2; const ph = rnd(0, 6), cx = rnd(-3, 3), cz = rnd(-8, -3), cy = rnd(.9, 1.5);
    anim.push((dt, t) => { const a = t * (.5 + i * .09) + ph; f.position.set(cx + Math.sin(a * 1.3) * 1.8, cy + Math.sin(a * 2.1) * .25, cz + Math.cos(a) * 1.4); f.rotation.y = -a * 1.3 + Math.PI / 2 * (Math.cos(a * 1.3) > 0 ? 1 : -1); w1.rotation.z = Math.sin(t * 60) * .5; w2.rotation.z = -w1.rotation.z; }); }
  else { const glow = soft((c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(220,255,120,1)'); gr.addColorStop(1, 'rgba(220,255,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 32, 32); for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(.3); g.add(s); const ph = rnd(0, 6), cx = rnd(-9, 9), cz = rnd(-12, -2), cy = rnd(.4, 2.2); anim.push((dt, t) => { s.position.set(cx + Math.sin(t * .3 + ph) * 1.2, cy + Math.sin(t * .5 + ph * 2) * .4, cz + Math.cos(t * .27 + ph) * 1); s.material.opacity = Math.max(0, Math.sin(t * 1.6 + ph * 3)); }); } }

  // ----- drifting mist over the water
  const mistT = soft((c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(235,245,225,.55)'); gr.addColorStop(1, 'rgba(235,245,225,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 128, 128);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(10, 16), rnd(2.5, 4)), new THREE.MeshBasicMaterial({ map: mistT, transparent: true, depthWrite: false, opacity: night ? .3 : .45, fog: false })); m.position.set(rnd(-10, 10), .45 + i * .08, rnd(-12, -5)); m.userData = { v: rnd(.05, .15) * (i % 2 ? 1 : -1) }; g.add(m); anim.push((dt, t) => { m.position.x += m.userData.v * dt; if (m.position.x > 14) m.position.x = -14; else if (m.position.x < -14) m.position.x = 14; }); }

  return { group: g, update(dt, t) { for (const f of anim) f(dt, t); } };
}

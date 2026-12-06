// Danial (the founder): built in code from the reference artwork, on the same skeleton pivots as the old model
// (Body, Head, ArmLeft/ArmRight, LegLeft/LegRight), so the Idle and Run clips and the intro gestures still drive him.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .85, metalness: 0, flatShading: true }, o));
const SKIN = '#D9A271', SKIN_D = '#C98C5E', HOOD = '#1C1C20', HOOD_L = '#2A2A30', PANTS = '#2B2428', HAIR = '#18181C', STUBBLE = '#5E4838';

function logoTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  x.fillStyle = '#F4F1E8'; x.beginPath(); // stylised "M" with a green tail
  x.moveTo(14, 78); x.lineTo(34, 18); x.lineTo(64, 48); x.lineTo(94, 18); x.lineTo(114, 78); x.lineTo(98, 78); x.lineTo(92, 50); x.lineTo(64, 78); x.lineTo(36, 50); x.lineTo(30, 78); x.closePath(); x.fill();
  x.fillStyle = '#8DD13B'; x.fillRect(100, 24, 14, 54);
  x.fillStyle = '#F4F1E8'; x.font = '800 20px sans-serif'; x.textAlign = 'center'; x.fillText('MENEY', 64, 102);
  x.fillStyle = '#8DD13B'; x.font = '700 11px sans-serif'; x.fillText('GAMING', 64, 118);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function dressDanial(root) {
  // drop the old meshes, keep the pivots (and their animation tracks)
  const old = []; root.traverse(o => { if (o.isMesh) old.push(o); });
  old.forEach(m => { m.removeFromParent(); m.geometry.dispose(); });
  const P = n => root.getObjectByName(n);
  const add = (parent, geo, color, x, y, z, o = {}) => {
    const m = new THREE.Mesh(geo, o.material || mat(color, o.mat)); m.position.set(x, y, z); if (o.rot) m.rotation.set(...o.rot); if (o.scale) m.scale.set(...o.scale);
    m.castShadow = true; parent.add(m); return m;
  };
  const RB = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 2, r);
  const skin = mat(SKIN), hood = mat(HOOD), pants = mat(PANTS), hair = mat(HAIR);

  // ---- head: wide rounded skull, ears, nose, eyes, brows, moustache, stubble, spiky hair
  const head = P('Head');
  add(head, RB(.64, .46, .5, .13), 0, 0, -.005, 0, { material: skin });
  [-1, 1].forEach(s => {
    add(head, new THREE.SphereGeometry(.065, 6, 5), 0, s * .33, -.02, -.01, { material: skin, scale: [.7, 1.15, 1] });
    add(head, new THREE.CircleGeometry(.048, 14), '#F4EFE6', s * .13, .02, .255, { scale: [1.1, .8, 1], mat: { flatShading: false } });
    add(head, new THREE.CircleGeometry(.036, 14), '#2A1B14', s * .13 - s * .006, .02, .2575, { scale: [1, 1.05, 1], mat: { flatShading: false } });
    add(head, new THREE.CircleGeometry(.011, 8), '#FFFFFF', s * .13 + s * .006, .034, .259, { mat: { flatShading: false, emissive: '#FFFFFF', emissiveIntensity: .5 } });
    add(head, new THREE.BoxGeometry(.11, .02, .015), '#14100E', s * .13, .052, .259, { rot: [0, 0, -s * .06] }); // upper lid line
    add(head, new THREE.BoxGeometry(.17, .036, .02), '#14100E', s * .13, .105, .258, { rot: [0, 0, -s * .07] });
  });
  add(head, new THREE.SphereGeometry(.045, 7, 6), 0, 0, -.04, .262, { material: mat(SKIN_D), scale: [1.1, .9, .8] });
  add(head, new THREE.BoxGeometry(.17, .026, .02), STUBBLE, 0, -.095, .253, { rot: [0, 0, 0] }); // moustache
  add(head, new THREE.TorusGeometry(.065, .008, 4, 12, Math.PI), '#9E5B3F', 0, -.115, .256, { rot: [0, 0, Math.PI], mat: { flatShading: false } }); // smile
  add(head, new THREE.BoxGeometry(.15, .045, .02), STUBBLE, 0, -.185, .225, { rot: [-.25, 0, 0] }); // chin stubble
  // hair: cap, fringe spikes, sides
  add(head, RB(.68, .2, .54, .08), 0, 0, .19, -.005, { material: hair });
  add(head, RB(.68, .34, .16, .06), 0, 0, .02, -.2, { material: hair });
  [-1, 1].forEach(s => add(head, RB(.08, .2, .36, .03), 0, s * .32, .08, -.04, { material: hair }));
  const spike = (x, y, z, rx, rz, h = .17, r = .075) => add(head, new THREE.ConeGeometry(r, h, 4), 0, x, y, z, { material: hair, rot: [rx, 0, rz] });
  [[-.26, .26, .12, .5, .35], [-.15, .3, .17, .6, .15], [-.02, .31, .2, .7, 0], [.12, .3, .17, .6, -.15], [.24, .26, .12, .5, -.35]].forEach(a => spike(a[0], a[1], a[2], a[3], a[4]));
  [[-.2, .17, .245, 2.3, .25], [-.07, .18, .25, 2.2, .08], [.07, .18, .25, 2.2, -.1], [.2, .17, .245, 2.3, -.3]].forEach(a => spike(a[0], a[1], a[2], a[3], a[4], .12, .06));
  [[-.3, .2, 0, .1, .8], [.3, .2, 0, .1, -.8], [-.1, .34, -.05, -.3, .1], [.1, .35, -.08, -.4, -.1]].forEach(a => spike(a[0], a[1], a[2], a[3], a[4], .15, .07));

  // ---- body: black hoodie with hood collar, drawstrings, pocket and the Meney logo
  const body = P('Body');
  add(body, RB(.5, .49, .34, .1), 0, 0, .025, 0, { material: hood });
  add(body, RB(.54, .07, .37, .03), 0, 0, -.21, 0, { material: mat('#141417') });
  add(body, RB(.42, .13, .3, .06), 0, 0, .25, -.045, { material: hood });
  add(body, RB(.3, .13, .05, .02), 0, 0, -.07, .175, { material: mat(HOOD_L) });
  [-1, 1].forEach(s => {
    add(body, new THREE.BoxGeometry(.022, .17, .012), '#9AA0A6', s * .075, .13, .178);
    add(body, new THREE.BoxGeometry(.03, .04, .016), '#8DD13B', s * .075, .035, .18);
  });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(.12, .12), new THREE.MeshBasicMaterial({ map: logoTexture(), transparent: true })); logo.position.set(.11, .125, .183); body.add(logo);

  // ---- arms: sleeve, cuff, fist
  [['ArmLeft', -1], ['ArmRight', 1]].forEach(([n, s]) => {
    const arm = P(n), ax = s * .035;
    add(arm, RB(.17, .27, .17, .06), 0, ax, -.14, 0, { material: hood });
    add(arm, RB(.18, .05, .18, .02), 0, ax, -.28, 0, { material: mat('#121215') });
    add(arm, RB(.135, .12, .135, .05), 0, ax, -.34, .01, { material: skin });
  });

  // ---- legs: cargo pants with a side pocket, chunky grey sneakers
  [['LegLeft', -1], ['LegRight', 1]].forEach(([n, s]) => {
    const leg = P(n);
    add(leg, RB(.21, .36, .23, .05), 0, 0, -.21, 0, { material: pants });
    add(leg, RB(.06, .13, .13, .02), 0, s * .115, -.2, .02, { material: mat('#231D20') });
    add(leg, RB(.23, .09, .3, .04), 0, 0, -.45, .045, { material: mat('#4B4E54') });
    add(leg, new THREE.BoxGeometry(.235, .04, .31), '#DAD6CA', 0, -.485, .045);
    add(leg, new THREE.BoxGeometry(.13, .018, .05), '#ECE8DC', 0, -.402, .115);
    add(leg, new THREE.BoxGeometry(.13, .018, .05), '#ECE8DC', 0, -.402, .06);
  });
}

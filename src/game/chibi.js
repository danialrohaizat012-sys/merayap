// Chibi character styles (both CC0): Kenney "Mini Characters" (blocky, 12 people) and KayKit "Adventurers"
// (rounder, 5 people, weapons removed). Models are whole characters with one palette texture, so the look is
// "pick a person" plus the same procedural extras as the realistic style (headwear, tunic, kain, accessories).
// Models live in public/models/chibi (see scripts/build-chibi.mjs). Returns the same shape as buildChar().
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CLOTH, TUNICS, KAIN } from './chars.js';

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
const load = f => { if (!cache.has(f)) cache.set(f, loader.loadAsync(`${base}models/chibi/${f}.glb`)); return cache.get(f); };

export const STYLES = { kn: 'Chibi Kenney', kk: 'Chibi KayKit' };
export const VARIANTS = {
  kn: [['fa', 'Ayu', 'p'], ['fb', 'Bunga', 'p'], ['fc', 'Cahaya', 'p'], ['fd', 'Dara', 'p'], ['fe', 'Elin', 'p'], ['ff', 'Farah', 'p'],
    ['ma', 'Amir', 'l'], ['mb', 'Borhan', 'l'], ['mc', 'Che Mat', 'l'], ['md', 'Danish', 'l'], ['me', 'Esa', 'l'], ['mf', 'Fendi', 'l']],
  kk: [['Rogue', 'Pengembara'], ['Rogue_Hooded', 'Berhud'], ['Knight', 'Pahlawan'], ['Barbarian', 'Pendekar'], ['Mage', 'Penyihir']],
};
export const CHIBI_SCALE = { kn: 3.6, kk: 3.4 }; // model height is normalised to ~1.45 m first, then x this
export const defaultVariant = (style, sex) => style === 'kn' ? (sex === 'p' ? 'fa' : 'ma') : 'Rogue';

const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .8, metalness: 0, flatShading: true }, o));
const TARGET_H = 1.45;

export async function buildChibi(look) {
  const style = look.style, list = VARIANTS[style];
  const cv = list.some(v => v[0] === look.cv) ? look.cv : defaultVariant(style, look.sex);
  const g = await load((style === 'kn' ? 'kn_' : 'kk_') + cv);
  const m = SkeletonUtils.clone(g.scene); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(m), actions = {};
  for (const c of g.animations) actions[c.name] = mixer.clipAction(c);
  if (actions.Idle) actions.Idle.play();
  mixer.update(0); m.updateMatrixWorld(true);
  // measure in model units, in the rest pose
  const box = o => new THREE.Box3().setFromObject(o);
  let headMesh = null, bodyMesh = null, skel = null;
  m.traverse(o => { if (o.isSkinnedMesh) { skel = skel || o.skeleton; if (/head/i.test(o.name)) headMesh = o; else if (/body/i.test(o.name)) bodyMesh = o; } });
  const all = box(m), top = all.max.y, bot = all.min.y, Hm = top - bot;
  const hb = headMesh ? box(headMesh) : new THREE.Box3(new THREE.Vector3(-.2, top - .4, -.2), new THREE.Vector3(.2, top, .2));
  const bb = bodyMesh ? box(bodyMesh) : new THREE.Box3(new THREE.Vector3(-.2, bot + Hm * .3, -.1), new THREE.Vector3(.2, bot + Hm * .65, .1));
  const hs = hb.getSize(new THREE.Vector3()), hc = hb.getCenter(new THREE.Vector3()), bs = bb.getSize(new THREE.Vector3()), bc = bb.getCenter(new THREE.Vector3());
  const r = Math.max(hs.x, hs.z) / 2, headTop = hb.max.y, faceZ = hb.max.z;
  const bone = re => skel && skel.bones.find(b => re.test(b.name));
  const headBone = bone(/^head$/i), torsoBone = bone(/^(torso|chest)$/i) || bone(/spine/i) || bone(/hips|root/i);
  const put = (mesh, b) => { mesh.castShadow = true; m.add(mesh); mesh.updateMatrixWorld(true); (b || m).attach(mesh); return mesh; };
  const mk = (geo, color, x, y, z, rot, mat) => { const x1 = new THREE.Mesh(geo, mat || M(color)); x1.position.set(x, y, z); if (rot) x1.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); return x1; };
  const cyl = (rt, rb, h, seg = 18, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const hx = hc.x, hz = hc.z, hy = hc.y;
  // headwear (sizes follow the head so it fits every character)
  const hw = look.head;
  if (hw === 'tudung') {
    const col = CLOTH[look.hj >= 0 ? look.hj : 4], mt = M(col, { side: THREE.DoubleSide, flatShading: false }), open = .85, rr = style === 'kn' ? r * 1.25 : r * 1.1; // the face stays open at the front
    const shell = new THREE.Mesh(new THREE.SphereGeometry(rr, 26, 18, Math.PI / 2 + open, Math.PI * 2 - open * 2, 0, Math.PI * .78), mt); shell.position.set(hx, hy, hz - r * .02); shell.scale.set(1, 1.04, 1); put(shell, headBone);
    const top2 = new THREE.Mesh(new THREE.SphereGeometry(rr * 1.01, 26, 10, 0, Math.PI * 2, 0, Math.PI * .22), mt); top2.position.copy(shell.position); top2.scale.copy(shell.scale); put(top2, headBone);
  } else if (hw === 'topi_polis') { put(mk(cyl(r * .98, r * 1.05, r * .55), '#26427A', hx, headTop - r * .1, hz), headBone); put(mk(new THREE.BoxGeometry(r * 1.4, r * .08, r * .75), '#16161E', hx, headTop - r * .32, faceZ + r * .2), headBone); put(mk(new THREE.BoxGeometry(r * .3, r * .3, r * .06), '#FFC93C', hx, headTop - r * .08, faceZ + r * .06), headBone); }
  else if (hw === 'kopiah') put(mk(cyl(r * .8, r * .86, r * .4), '#F4F1E8', hx, headTop - r * .12, hz), headBone);
  else if (hw === 'songkok' || hw === 'songkok_wau') {
    put(mk(cyl(r * .8, r * .88, r * .5), '#16161E', hx, headTop - r * .12, hz), headBone);
    if (hw === 'songkok_wau') { put(mk(cyl(r * .9, r * .9, r * .1), '#E8B13A', hx, headTop - r * .3, hz), headBone); put(mk(new THREE.BoxGeometry(r * .26, r * .26, r * .06), '#E03E36', hx, headTop - r * .12, hz + r * .86, [0, 0, Math.PI / 4]), headBone); }
  } else if (hw === 'topi') { put(mk(new THREE.SphereGeometry(r * 1.02, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#E03E36', hx, headTop - r * .62, hz), headBone); put(mk(new THREE.BoxGeometry(r * 1.2, r * .08, r * .8), '#B5251E', hx, headTop - r * .6, faceZ + r * .25), headBone); }
  else if (hw === 'jerami') { put(mk(cyl(r * 1.7, r * 1.7, r * .07, 28), '#F3C24E', hx, headTop - r * .25, hz), headBone); put(mk(cyl(r * .85, r * .95, r * .5), '#F3C24E', hx, headTop - r * .02, hz), headBone); put(mk(cyl(r * .97, r * .97, r * .12), '#E03E36', hx, headTop - r * .2, hz), headBone); }
  else if (hw === 'beanie') put(mk(new THREE.SphereGeometry(r * 1.04, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#5A5F7A', hx, headTop - r * .7, hz), headBone);
  else if (hw === 'graduasi') { put(mk(cyl(r * .85, r * .9, r * .4), '#1A1B3A', hx, headTop - r * .1, hz), headBone); put(mk(new THREE.BoxGeometry(r * 2.1, r * .08, r * 2.1), '#1A1B3A', hx, headTop + r * .15, hz), headBone); put(mk(new THREE.BoxGeometry(r * .08, r * .7, r * .08), '#FFC93C', hx + r * .95, headTop - r * .2, hz), headBone); }
  else if (hw === 'mahkota') { put(mk(cyl(r * .88, r * .95, r * .4), '#FFC93C', hx, headTop + r * .05, hz), headBone); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; put(mk(new THREE.ConeGeometry(r * .16, r * .42, 5), '#FFC93C', hx + Math.cos(a) * r * .8, headTop + r * .4, hz + Math.sin(a) * r * .8), headBone); } }
  // body metrics for clothes
  const shoulder = bb.max.y, waist = bb.min.y, bw = style === 'kn' ? bs.x * .3 : Math.max(bs.x, bs.z) / 2, tcx = bc.x, tcz = bc.z;
  if (look.vest) { put(mk(cyl(bw * 1.08, bw * 1.1, (shoulder - waist) * .8), '#D8F23C', tcx, (shoulder + waist) / 2, tcz), torsoBone); put(mk(cyl(bw * 1.12, bw * 1.12, (shoulder - waist) * .12), '#F4F1E8', tcx, (shoulder + waist) / 2, tcz), torsoBone); }
  const tun = look.tunic && TUNICS[look.tunic] ? TUNICS[look.tunic] : null;
  if (tun) {
    const col = look.tc >= 0 && !tun.fixed ? CLOTH[look.tc] : tun.color, f = Math.min(tun.len, 1.1) / 1.1, bh = shoulder - waist, lowY = waist - bh * .9 * f, h = shoulder + bh * .04 - lowY, w0 = bw * 1.12, w1 = bw * (1.1 + .25 * f);
    put(mk(cyl(w0, w1, h, 20), col, tcx, lowY + h / 2, tcz), torsoBone);
    if (tun.trim && tun.len > 0) put(mk(cyl(w1 + .005, w1 + .005, Hm * .02, 20), tun.trim, tcx, lowY + Hm * .01, tcz), torsoBone);
    if (tun.stripe && tun.trim) put(mk(new THREE.BoxGeometry(bw * .3, h * .85, bw * 2.4), tun.trim, tcx, lowY + h * .5, tcz), torsoBone);
  }
  const kn = look.skirt && KAIN[look.skirt];
  if (kn) {
    const hi = waist + Hm * .03, lo = bot + Hm * .12, h = hi - lo; put(mk(cyl(bw * 1.1, bw * 1.55, h, 20), kn.color, tcx, lo + h / 2, tcz), torsoBone);
    if (kn.trim) put(mk(cyl(bw * 1.56, bw * 1.56, Hm * .02, 20), kn.trim, tcx, lo + Hm * .01, tcz), torsoBone);
  }
  const ac = look.acc, ym = (shoulder + waist) / 2;
  if (ac === 'cermin') { [-.36, .36].forEach(x => put(mk(new THREE.BoxGeometry(r * .5, r * .34, r * .06), '#1A1B3A', hx + x * r, hy + r * .05, faceZ + r * .02), headBone)); put(mk(new THREE.BoxGeometry(r * .22, r * .06, r * .06), '#1A1B3A', hx, hy + r * .12, faceZ + r * .02), headBone); }
  else if (ac === 'beg') put(mk(new THREE.BoxGeometry(bw * 1.7, (shoulder - waist) * .95, bw * .7), '#B5543A', tcx, ym, bb.min.z - bw * .25), torsoBone);
  else if (ac === 'beg_merayap') { put(mk(new THREE.BoxGeometry(bw * 1.8, (shoulder - waist) * 1.0, bw * .75), '#FFC93C', tcx, ym, bb.min.z - bw * .25), torsoBone); put(mk(new THREE.BoxGeometry(bw * 1.85, (shoulder - waist) * .3, bw * .8), '#E03E36', tcx, ym + (shoulder - waist) * .3, bb.min.z - bw * .25), torsoBone); }
  else if (ac === 'kamera') { put(mk(new THREE.BoxGeometry(bw * .8, bw * .55, bw * .45), '#26272E', tcx + bw * .5, ym - (shoulder - waist) * .25, bb.max.z + bw * .15), torsoBone); put(mk(new THREE.BoxGeometry(bw * .1, (shoulder - waist) * 1.3, bw * .1), '#26272E', tcx + bw * .1, ym, bb.max.z + bw * .1, [0, 0, -.4]), torsoBone); }
  else if (ac === 'selempang') put(mk(new THREE.BoxGeometry(bw * .22, (shoulder - waist) * 1.4, bw * 2.3), '#E03E36', tcx, ym, tcz, [0, 0, .7]), torsoBone);
  else if (ac === 'lencana_lesen') put(mk(new THREE.BoxGeometry(bw * .3, bw * .3, bw * .1), '#FFC93C', tcx + bw * .5, shoulder - (shoulder - waist) * .25, bb.max.z + bw * .06), torsoBone);
  // normalise the size; the wrapper carries the scale so every overlay shrinks with the model
  const root = new THREE.Group(); root.add(m); root.scale.setScalar(TARGET_H / Hm);
  const rig = { mixer, actions, cur: 'Idle', root };
  rig.play = (name, fade = .2) => { if (rig.cur === name || !actions[name]) return; const n = actions[name], o = actions[rig.cur]; n.reset().play(); if (o) o.crossFadeTo(n, fade, false); rig.cur = name; };
  return { root, rig, skel, look, chibi: true };
}

export function disposeChar(c) { /* models and materials are shared through the loader cache, so there is nothing to free per instance */ void c; }

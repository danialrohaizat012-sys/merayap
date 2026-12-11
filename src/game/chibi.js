// Chibi character styles (both CC0): Kenney "Mini Characters" (blocky, 12 people) and KayKit "Adventurers"
// (rounder, 5 people, weapons removed). Models are whole characters with one palette texture, so the look is
// "pick a person" plus the same procedural extras as the realistic style (headwear, tunic, kain, accessories).
// Models live in public/models/chibi (see scripts/build-chibi.mjs). Returns the same shape as buildChar().
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CLOTH, TUNICS, KAIN, SKINS, HAIRC } from './chars.js';
// Real backpack model (scripts/build-backpack.mjs): loaded once; until it arrives the avatar wears the primitive bag below.
let bagGeo = null;
new GLTFLoader().loadAsync(`${(import.meta.env && import.meta.env.BASE_URL) || '/'}models/props/backpack.glb`).then(g => { g.scene.traverse(o => { if (o.isMesh && !bagGeo) bagGeo = o.geometry; }); }).catch(() => {});

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
const load = f => { if (!cache.has(f)) cache.set(f, loader.loadAsync(`${base}models/chibi/${f}.glb${f === 'danial' ? '?v=18' : ''}`)); return cache.get(f); };

export const STYLES = { kn: 'Gaya petak', kk: 'Gaya bulat', sp: 'Watak Khas' }; // 'sp' is an unlockable special character (see spUnlocked in main.js)
 // two art styles; the player's own look comes from the colour choices below
export const VARIANTS = { // [id, label, sex]: numbered looks, not named people
  kn: [['fa', 'Rupa 1', 'p'], ['fb', 'Rupa 2', 'p'], ['fc', 'Rupa 3', 'p'], ['fd', 'Rupa 4', 'p'], ['fe', 'Rupa 5', 'p'], ['ff', 'Rupa 6', 'p'],
    ['ma', 'Rupa 1', 'l'], ['mb', 'Rupa 2', 'l'], ['mc', 'Rupa 3', 'l'], ['md', 'Rupa 4', 'l'], ['me', 'Rupa 5', 'l'], ['mf', 'Rupa 6', 'l']],
  kk: [['Rogue', 'Rupa 1', 'p'], ['Mage', 'Rupa 2'], ['Rogue_Hooded', 'Rupa 3'], ['Knight', 'Rupa 4', 'l'], ['Barbarian', 'Rupa 5', 'l']],
  sp: [['girl', 'Watak Khas']], // special_girl.glb: Free3D "GIRL TOON" by dudehtm, Personal Use licence. REMOVE before any commercial release.
};
export const CHAR_K = .7; // people were taller than the cars; this brings them to a believable size against roads, doors and cars
export const CHIBI_SCALE = { kn: 3.6 * CHAR_K, kk: 3.4 * CHAR_K, sp: 3.4 * CHAR_K }; // model height is normalised to ~1.45 m first, then x this
export const defaultVariant = (style, sex) => style === 'sp' ? 'girl' : style === 'kn' ? (sex === 'p' ? 'fa' : 'ma') : (sex === 'p' ? 'Rogue' : 'Knight');

const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .8, metalness: 0, flatShading: true }, o));
const TARGET_H = 1.45;


// ---- personal colours: the models use one palette texture, so colours are baked to vertex colours and swapped by body region
const palCache = new WeakMap();
function palette(img) { if (!palCache.has(img)) { const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); palCache.set(img, { d: x.getImageData(0, 0, cv.width, cv.height), w: cv.width, h: cv.height }); } return palCache.get(img); }
const _a = new THREE.Color(), _h = { h: 0, s: 0, l: 0 }, _t = { h: 0, s: 0, l: 0 };
function groupOf(name) { return /head/i.test(name) ? 'head' : /arm|hand|wrist|shoulder/i.test(name) ? 'arm' : /leg|foot|toe|knee/i.test(name) ? 'leg' : 'torso'; }
function recolor(root, look) {
  const want = { skin: look.skin >= 0 ? SKINS[look.skin] : null, hair: look.hc >= 0 ? HAIRC[look.hc] : null, shirt: look.tc >= 0 ? CLOTH[look.tc] : null, pants: look.lc >= 0 ? CLOTH[look.lc] : null };
  if (!want.skin && !want.hair && !want.shirt && !want.pants) return;
  const meshes = []; root.traverse(o => { if (o.isSkinnedMesh && o.material && o.material.map && o.material.map.image) meshes.push(o); });
  const verts = []; let top = -1e9, bot = 1e9;
  for (const o of meshes) { // sample the palette for every vertex and note its body region
    o.geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); const g = o.geometry, uv = g.attributes.uv, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pal = palette(o.material.map.image), bones = o.skeleton.bones;
    const col = new Float32Array(pos.count * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (let i = 0; i < pos.count; i++) {
      const px = Math.min(pal.w - 1, Math.max(0, Math.floor(uv.getX(i) * pal.w))), py = Math.min(pal.h - 1, Math.max(0, Math.floor(uv.getY(i) * pal.h))), k = (py * pal.w + px) * 4;
      let bi = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > bw) { bw = w; bi = si.getComponent(i, j); } }
      const y = pos.getY(i); top = Math.max(top, y); bot = Math.min(bot, y);
      verts.push({ g, i, tk: py * pal.w + px, y, z: pos.getZ(i), r: pal.d.data[k] / 255, gr: pal.d.data[k + 1] / 255, b: pal.d.data[k + 2] / 255, grp: groupOf(bones[bi] ? bones[bi].name : 'torso') });
    }
    // flat shading per triangle: every corner takes the first corner's colour and region, and the triangle's centre height, so big faces never blend two regions
    const base = verts.length - pos.count; for (let t = base; t + 2 < verts.length; t += 3) { const v0 = verts[t], v1 = verts[t + 1], v2 = verts[t + 2], cy = (v0.y + v1.y + v2.y) / 3, cz = (v0.z + v1.z + v2.z) / 3; [v0, v1, v2].forEach(v => { v.y = cy; v.z = cz; v.r = v0.r; v.gr = v0.gr; v.b = v0.b; v.grp = v0.grp; v.tk = v0.tk; }); }
  }
  const H = top - bot, head = verts.filter(v => v.grp === 'head'); if (!head.length) return;
  let hTop = -1e9, hBot = 1e9, zMin = 1e9, zMax = -1e9; head.forEach(v => { hTop = Math.max(hTop, v.y); hBot = Math.min(hBot, v.y); zMin = Math.min(zMin, v.z); zMax = Math.max(zMax, v.z); });
  const lum = v => .3 * v.r + .59 * v.gr + .11 * v.b, hh = hTop - hBot, zMid = (zMin + zMax) / 2;
  // classify whole palette cells (not single triangles) so a face never speckles: skin = cells on the front/middle of the face
  const skinTex = new Set(), hairTop = new Set(); let faceV = [];
  head.forEach(v => { if (v.z > zMid && v.y > hBot + hh * .12 && v.y < hTop - hh * .3 && lum(v) > .16) { skinTex.add(v.tk); faceV.push(v); } if (v.y > hTop - hh * .3) hairTop.add(v.tk); });
  if (!faceV.length) return;
  const cnt = new Map(); faceV.forEach(v => cnt.set(v.tk, (cnt.get(v.tk) || 0) + 1)); let best = faceV[0], bn = 0; cnt.forEach((n, k) => { if (n > bn) { bn = n; best = faceV.find(v => v.tk === k); } });
  const hsl = v => { _a.setRGB(v.r, v.gr, v.b, THREE.SRGBColorSpace).getHSL(_h, THREE.SRGBColorSpace); return { h: _h.h, s: _h.s, l: _h.l }; }, sk = hsl(best);
  const family = v => { const q = hsl(v), dh = Math.min(Math.abs(q.h - sk.h), 1 - Math.abs(q.h - sk.h)); return dh < .045 && Math.abs(q.s - sk.s) < .3 && q.l > .12; };
  const isSkin = v => v.grp === 'head' ? skinTex.has(v.tk) : family(v);
  const isHairV = v => v.grp === 'head' && !skinTex.has(v.tk) && (lum(v) >= .16 || hairTop.has(v.tk));
  const refL = list => list.length ? list.reduce((s, v) => s + lum(v), 0) / list.length : .5;
  const hairV = head.filter(isHairV), shirtV = verts.filter(v => (v.grp === 'torso' || v.grp === 'arm') && !isSkin(v)), pantsV = verts.filter(v => v.grp === 'leg' && !isSkin(v) && v.y > bot + H * .14);
  const L = { hair: refL(hairV), shirt: refL(shirtV), pants: refL(pantsV), skin: lum(best) };
  const tone = (v, hex, ref, keep = .85) => { _a.set(hex).getHSL(_t, THREE.SRGBColorSpace); const l = Math.max(.04, Math.min(.96, _t.l + (lum(v) - ref) * keep)); _a.setHSL(_t.h, _t.s, l, THREE.SRGBColorSpace); return _a; };
  const dark = v => lum(v) < .16;
  for (const v of verts) {
    let out = null;
    if (isSkin(v)) { if (want.skin) out = tone(v, want.skin, L.skin, 1); }
    else if (v.grp === 'head') { if (want.hair && isHairV(v)) out = tone(v, want.hair, L.hair); }
    else if ((v.grp === 'torso' || v.grp === 'arm') && want.shirt) out = tone(v, want.shirt, L.shirt);
    else if (v.grp === 'leg' && want.pants && v.y > bot + H * .14) out = tone(v, want.pants, L.pants);
    if (!out) out = _a.setRGB(v.r, v.gr, v.b, THREE.SRGBColorSpace);
    v.g.attributes.color.setXYZ(v.i, out.r, out.g, out.b);
  }
  for (const o of meshes) { const m = o.material.clone(); m.map = null; m.vertexColors = true; m.color.set(0xffffff); m.needsUpdate = true; o.material = m; o.geometry.attributes.color.needsUpdate = true; }
}

export async function buildChibi(look) {
  const style = look.style, list = VARIANTS[style];
  const cv = list.some(v => v[0] === look.cv) ? look.cv : defaultVariant(style, look.sex);
  const g = await load((style === 'kn' ? 'kn_' : style === 'sp' ? 'special_' : 'kk_') + cv);
  const m = SkeletonUtils.clone(g.scene); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  if (style !== 'sp') recolor(m, look); // the special character keeps its own textures
  const rig = animate(m, g.animations);
  const { mixer } = rig;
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
    const col = CLOTH[look.hj >= 0 ? look.hj : 4], mt = M(col, { side: THREE.DoubleSide, flatShading: false }), open = .85, rr = style === 'kn' ? r * 1.12 : r * 1.06; // the face stays open at the front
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
    const col = look.tc >= 0 && !tun.fixed ? CLOTH[look.tc] : tun.color, f = Math.min(tun.len, 1.1) / 1.1, bh = shoulder - waist, lowY = waist - bh * .5 * f, h = shoulder - bh * .06 - lowY, w0 = bw * .98, w1 = bw * (1 + .22 * f);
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
  else if (ac === 'beg' || ac === 'beg_merayap') { // rounded school-style backpack: ellipsoid body, lid, front pocket, buckle, shoulder straps, top handle
    const bh = shoulder - waist, gold = ac === 'beg_merayap', main = gold ? '#FFC93C' : '#B5543A', lid = gold ? '#E03E36' : '#8A3A28', pock = gold ? '#FFE27A' : '#D9805F', strap = gold ? '#C8341F' : '#6B2A1E';
    const bz = bb.min.z - bw * .3, ell = (w, h, d, col, x, y, z) => { const e = mk(new THREE.SphereGeometry(1, 16, 12), col, x, y, z); e.scale.set(w, h, d); return e; };
    if (bagGeo) { // real model: height ~ torso height, width and depth from its proportions, pocket side outward (-z), back resting on the torso
      const H = Math.min(bh * 1.08, bw * 1.9 / .71); const mesh = mk(bagGeo, main, tcx, ym - H * .5 + bh * .16, tcz - bw * .2 - H * .335); mesh.scale.setScalar(H); mesh.material.side = THREE.DoubleSide; put(mesh, torsoBone);
    } else {
    put(ell(bw * .82, bh * .5, bw * .4, main, tcx, ym + bh * .02, bz), torsoBone);
    put(ell(bw * .85, bh * .22, bw * .44, lid, tcx, ym + bh * .27, bz - bw * .01), torsoBone);
    put(ell(bw * .5, bh * .2, bw * .26, pock, tcx, ym - bh * .08, bz - bw * .3), torsoBone);
    put(mk(new THREE.BoxGeometry(bw * .2, bw * .14, bw * .08), '#FFD34A', tcx, ym + bh * .08, bz - bw * .47), torsoBone);
    put(mk(new THREE.TorusGeometry(bw * .17, bw * .035, 6, 12, Math.PI), strap, tcx, ym + bh * .62, bz, [0, 0, 0]), torsoBone);
    if (gold) put(mk(new THREE.CylinderGeometry(bw * .13, bw * .13, bw * .06, 10), '#E03E36', tcx, ym - bh * .17, bz - bw * .62, [Math.PI / 2, 0, 0]), torsoBone);
    }
    for (const sx of [-1, 1]) { // straps: over the shoulder, then down the chest
      put(mk(new THREE.BoxGeometry(bw * .17, bw * .07, bb.max.z - bb.min.z + bw * .5), strap, tcx + sx * bw * .55, shoulder - bh * .04, (bb.max.z + bb.min.z) / 2 - bw * .1), torsoBone);
      put(mk(new THREE.BoxGeometry(bw * .17, bh * .5, bw * .07), strap, tcx + sx * bw * .55, shoulder - bh * .3, bb.max.z + bw * .05), torsoBone);
    }
    put(mk(new THREE.BoxGeometry(bw * 1.1, bw * .07, bw * .06), strap, tcx, shoulder - bh * .4, bb.max.z + bw * .09), torsoBone);
  }
  else if (ac === 'kamera') { const bh = shoulder - waist; put(mk(new THREE.BoxGeometry(bw * .08, bh * .95, bw * 2.05), '#26272E', tcx, ym, tcz, [0, 0, .55]), torsoBone); put(mk(new THREE.BoxGeometry(bw * .75, bw * .5, bw * .4), '#26272E', tcx + bw * .55, waist + bh * .12, bb.max.z + bw * .12), torsoBone); put(mk(new THREE.CylinderGeometry(bw * .17, bw * .17, bw * .12, 10), '#9AA0AF', tcx + bw * .55, waist + bh * .12, bb.max.z + bw * .36, [Math.PI / 2, 0, 0]), torsoBone); }
  else if (ac === 'selempang') put(mk(new THREE.BoxGeometry(bw * .22, (shoulder - waist) * 1.4, bw * 2.3), '#E03E36', tcx, ym, tcz, [0, 0, .7]), torsoBone);
  else if (ac === 'lencana_lesen') put(mk(new THREE.BoxGeometry(bw * .3, bw * .3, bw * .1), '#FFC93C', tcx + bw * .5, shoulder - (shoulder - waist) * .25, bb.max.z + bw * .06), torsoBone);
  // normalise the size; the wrapper carries the scale so every overlay shrinks with the model
  const root = new THREE.Group(); root.add(m); root.scale.setScalar(TARGET_H / Hm);
  rig.root = root;
  return { root, rig, skel, look, chibi: true };
}

function animate(root, clips) {
  const mixer = new THREE.AnimationMixer(root);
  const actions = Object.fromEntries(clips.map(clip => [clip.name, mixer.clipAction(clip)]));
  actions.Idle?.play();
  return {
    mixer,
    actions,
    root,
    cur: 'Idle',
    play(name, fade = .2) {
      const next = actions[name];
      if (!next || this.cur === name) return;
      next.reset().play();
      actions[this.cur]?.crossFadeTo(next, fade, false);
      this.cur = name;
    },
  };
}

// Textured police patrol model supplied by the project owner. Share one asset across all patrols.
export async function buildPolice() {
  const model = await load('police');
  const m = SkeletonUtils.clone(model.scene);
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  m.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(m);
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height <= 0) throw new Error('Invalid police model bounds');
  m.position.y -= bounds.min.y;
  const root = new THREE.Group();
  root.add(m);
  root.scale.setScalar(TARGET_H / height);
  const rig = animate(m, model.animations);
  rig.root = root;
  return { root, rig, chibi: true };
}

export async function buildDanial() {
  const model = await load('danial');
  const root = SkeletonUtils.clone(model.scene);
  root.traverse(part => { if (part.isMesh) { part.castShadow = true; part.frustumCulled = false; } });
  return { root, rig: animate(root, model.animations), chibi: true };
}

export function disposeChar(c) { /* models and materials are shared through the loader cache, so there is nothing to free per instance */ void c; }

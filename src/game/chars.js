// Character builder: mixes the head / body / legs / feet of Quaternius "Ultimate Modular" outfits (CC0)
// on one shared skeleton, tints skin, hair and clothes, and adds small procedural pieces (songkok, tudung,
// kain...) attached to bones. Models live in public/models/chars (see scripts/build-chars.mjs).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
const load = f => { if (!cache.has(f)) cache.set(f, loader.loadAsync(`${base}models/chars/${f}.glb`)); return cache.get(f); };
export const SCALE = 3.3; // model metres -> game units (the old box hero was ~5 tall; a touch bigger reads better from the street camera)

export const SKINS = ['#F2D0B0', '#E8B48A', '#C99A6E', '#A9744F', '#7A4A2E', '#4E2F1E'];
export const HAIRC = ['#1A1B3A', '#3B2417', '#6B4A2E', '#B5543A', '#C9B06B', '#8A8FA3', '#E03E36', '#1FA5A0', '#FFF3DC', '#8E5BD6'];
export const CLOTH = ['#E03E36', '#3A6FD8', '#2E9D5B', '#F3C24E', '#F4F1E8', '#26272E', '#1FA5A0', '#8E5BD6', '#FF7AD9', '#B5543A', '#1F6E8C', '#5A5F7A'];

// Free options are available from the start; rare ones need a requirement (set by main.js via REQ).
export const PARTS = {
  F: {
    head: [['Casual', 'Paras bahu'], ['Adventurer', 'Pixie'], ['Formal', 'Ekor kuda merah'], ['Suit', 'Bob pirang'], ['Punk', 'Mohawk ungu', 0], ['Worker', 'Topi keledar'], ['Medieval', 'Berhud', 1], ['SciFi', 'Biru bergaya', 1], ['Witch', 'Topi ahli sihir', 1]],
    body: [['Casual', 'Blaus putih'], ['Adventurer', 'Jaket pengembara'], ['Formal', 'Gaun hijau'], ['Suit', 'Blazer'], ['Punk', 'Crop top'], ['Worker', 'Vest kerja'], ['Medieval', 'Zirah kulit', 1], ['SciFi', 'Baju angkasa', 1], ['Witch', 'Jubah ahli sihir', 1]],
    legs: [['Casual', 'Seluar panjang'], ['Adventurer', 'Seluar pendek'], ['Formal', 'Skirt gaun'], ['Suit', 'Seluar hitam'], ['Punk', 'Seluar koyak'], ['Worker', 'Seluar kerja'], ['Medieval', 'Seluar medieval', 1], ['SciFi', 'Seluar angkasa', 1], ['Witch', 'Skirt ahli sihir', 1]],
    feet: [['Casual', 'Kasut kanvas'], ['Adventurer', 'But coklat'], ['Formal', 'Kasut merah'], ['Suit', 'Kasut formal'], ['Punk', 'But hitam'], ['Worker', 'Kasut kerja'], ['Medieval', 'But kulit', 1], ['SciFi', 'But angkasa', 1], ['Witch', 'But ahli sihir', 1]],
  },
  M: {
    head: [['Casual_2', 'Pendek belah tepi'], ['Casual_Hoodie', 'Pendek rapi'], ['Beach', 'Spike pendek'], ['Suit', 'Rapi'], ['Adventurer', 'Panjang berjanggut'], ['Farmer', 'Topi koboi'], ['Worker', 'Topi keledar'], ['Punk', 'Mohawk merah'], ['King', 'Mahkota raja', 1], ['Spacesuit', 'Topi angkasawan', 1]],
    body: [['Casual_2', 'T-shirt'], ['Casual_Hoodie', 'Hoodie'], ['Beach', 'Singlet'], ['Suit', 'Sut'], ['Adventurer', 'Baju pengembara'], ['Farmer', 'Baju petani'], ['Worker', 'Vest kerja'], ['Punk', 'Singlet berlapis'], ['King', 'Zirah raja', 1], ['Spacesuit', 'Baju angkasa', 1]],
    legs: [['Casual_2', 'Jeans'], ['Casual_Hoodie', 'Seluar pendek'], ['Beach', 'Seluar pantai'], ['Suit', 'Seluar sut'], ['Adventurer', 'Seluar kargo'], ['Farmer', 'Seluar petani'], ['Worker', 'Seluar kerja'], ['Punk', 'Jeans koyak'], ['King', 'Seluar raja', 1], ['Spacesuit', 'Seluar angkasa', 1]],
    feet: [['Casual_2', 'Kasut merah'], ['Casual_Hoodie', 'Kasut ungu'], ['Beach', 'Selipar'], ['Suit', 'Kasut formal'], ['Adventurer', 'Kasut sukan'], ['Farmer', 'But kulit'], ['Worker', 'But kerja'], ['Punk', 'Kasut hitam'], ['King', 'But besi', 1], ['Spacesuit', 'But angkasa', 1]],
  },
};
// Traditional / special tops sit on a Quaternius body (tinted) plus a tunic overlay. len = hem height (m), 0 = no overlay.
export const TUNICS = {
  melayu: { n: 'Baju Melayu', body: { M: 'Casual_2', F: 'Casual' }, color: '#1FA5A0', trim: '#E8B13A', len: .96, collar: true },
  kurung: { n: 'Baju Kurung', body: { M: 'Casual_2', F: 'Casual' }, color: '#8E5BD6', trim: '#FFE6A3', len: .55, collar: false },
  batik: { n: 'Kemeja batik', body: { M: 'Casual_2', F: 'Casual' }, color: '#1F6E8C', trim: '#FFC93C', len: 1.1, collar: true },
  jersi: { n: 'Jersi bola', body: { M: 'Casual_2', F: 'Casual' }, color: '#E03E36', trim: '#FFF7E6', len: 0, stripe: true },
  kot_putih: { n: 'Kot sukarelawan', body: { M: 'Suit', F: 'Suit' }, color: '#F4F1E8', trim: '#1FA5A0', len: .6, collar: true, rare: true, hint: 'Hadiah Main quest 6 (HRPZ)', item: 'Kot sukarelawan' },
  jaket_perintis: { n: 'Jaket Perintis', body: { M: 'Casual_Hoodie', F: 'Suit' }, color: '#101711', trim: '#FFC93C', len: 0, collar: true, rare: true, hint: 'Untuk Perintis #001 hingga #050', perintis: true },
  jersi_stadium: { n: 'Jersi Emas Stadium', body: { M: 'Casual_2', F: 'Casual' }, color: '#E8B13A', trim: '#7A1F2B', len: 0, stripe: true, rare: true, hint: 'Hadiah acara Stadium (akan datang)', item: 'Jersi Emas Stadium' },
  baju_wau: { n: 'Baju Wau Hologram', body: { M: 'Casual_2', F: 'Casual' }, color: '#FF7AD9', trim: '#7AE2FF', len: 0, stripe: true, rare: true, hint: 'Hadiah Musim Wau (akan datang)', item: 'Baju Wau Hologram' },
};
export const KAIN = {
  pelikat: { n: 'Kain pelikat', color: '#1FA5A0', trim: '#1A1B3A' },
  batik_kain: { n: 'Kain batik', color: '#B5543A', trim: '#FFC93C' },
  skirt: { n: 'Skirt panjang', color: '#8E5BD6', trim: null },
  pelikat_bazar: { n: 'Kain pelikat Bazar', color: '#7A1F2B', trim: '#FFC93C', rare: true, hint: 'Hadiah Main quest 3 (Bazar Tok Guru)', item: 'Kain pelikat Bazar' },
  songket: { n: 'Kain songket', color: '#E8B13A', trim: '#7A1F2B', rare: true, hint: 'Hadiah acara (akan datang)', item: 'Kain songket' },
};
export const HEADWEAR = {
  none: { n: 'Tiada' }, tudung: { n: 'Tudung bawal' }, kopiah: { n: 'Kopiah putih' }, songkok: { n: 'Songkok hitam' }, topi: { n: 'Topi besbol' }, jerami: { n: 'Topi jerami' }, beanie: { n: 'Beanie' },
  songkok_wau: { n: 'Songkok corak wau', rare: true, hint: 'Hadiah Main quest 2 (Masjid Muhammadi)', item: 'Songkok corak wau' },
  graduasi: { n: 'Topi graduasi', rare: true, hint: 'Hadiah Main quest 5 (UMK Pengkalan Chepa)', item: 'Topi graduasi' },
  mahkota: { n: 'Mahkota Wau Emas', rare: true, hint: 'Hadiah Pesta Wau (akan datang)', item: 'Mahkota Wau Emas' },
};
export const ACCESSORIES = {
  none: { n: 'Tiada' }, cermin: { n: 'Cermin mata' }, beg: { n: 'Beg galas' }, kamera: { n: 'Kamera' }, selempang: { n: 'Selempang' },
  beg_merayap: { n: 'Beg Merayap', rare: true, hint: 'Hadiah Main quest 1 (Pasar Siti Khadijah)', bag: true },
  lencana_lesen: { n: 'Lencana Lesen', rare: true, hint: 'Lulus ujian lesen di JPJ', licence: true },
};

const partNode = { head: 'Head', body: 'Body', legs: 'Legs', feet: 'Feet' };
const FIELD = { head: 'hs', body: 'bs', legs: 'ls', feet: 'fs' }; // look fields that hold the outfit each part comes from

export function defaults(sex) { const k = sex === 'p' ? 'F' : 'M'; return { hs: PARTS[k].head[0][0], bs: PARTS[k].body[0][0], ls: PARTS[k].legs[0][0], fs: PARTS[k].feet[0][0] }; }

const tmpC = new THREE.Color();
function tint(mat, name, look, isBody, isLegs) {
  const n = mat.name || '';
  if (n === 'Skin') mat.color.set(SKINS[look.skin] || SKINS[2]);
  else if (n === 'Skin_Darker') mat.color.set(SKINS[look.skin] || SKINS[2]).multiplyScalar(.78);
  else if (/^Hair/.test(n) && look.hc >= 0) mat.color.set(HAIRC[look.hc]);
  else if (n === 'Eyebrows' && look.hc >= 0) mat.color.set(HAIRC[look.hc]).multiplyScalar(.7);
}

// Builds one character. Resolves to { root, rig, ...} where root faces +Z (rotate by PI to face the game's -Z).
export async function buildChar(look) {
  const k = look.sex === 'p' ? 'F' : 'M', d = defaults(look.sex);
  const pick = s => look[FIELD[s]] && PARTS[k][s].some(p => p[0] === look[FIELD[s]]) ? look[FIELD[s]] : d[FIELD[s]];
  const tun = look.tunic && TUNICS[look.tunic] ? TUNICS[look.tunic] : null;
  const sel = { head: pick('head'), body: tun ? tun.body[k] : pick('body'), legs: pick('legs'), feet: pick('feet') };
  const files = [...new Set(Object.values(sel))];
  const [rigG, ...gl] = await Promise.all([load(`${k}_rig`), ...files.map(o => load(`${k}_${o}`))]);
  const byOutfit = Object.fromEntries(files.map((o, i) => [o, gl[i]]));
  // base skeleton comes from the body outfit; every part is re-bound to it
  const baseG = byOutfit[sel.body], root = SkeletonUtils.clone(baseG.scene);
  let skel = null; root.traverse(o => { if (o.isSkinnedMesh && !skel) skel = o.skeleton; });
  const holder = new THREE.Group(); root.add(holder);
  root.traverse(o => { if (o.isSkinnedMesh) o.visible = false; });
  const mainMat = {};
  for (const slot of ['head', 'body', 'legs', 'feet']) {
    const src = byOutfit[sel[slot]].scene; let node = null;
    src.traverse(o => { if (node || !o.name) return; if (o.name.endsWith('_' + partNode[slot]) || (slot === 'legs' && o.name.endsWith('_Pants'))) node = o; });
    if (!node) continue;
    let biggest = null, bc = -1;
    node.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const mats = (Array.isArray(o.material) ? o.material : [o.material]).map(m => { const c = m.clone(); tint(c, o.name, look); return c; });
      const sm = new THREE.SkinnedMesh(o.geometry, mats.length === 1 ? mats[0] : mats);
      sm.bind(skel, o.bindMatrix); sm.frustumCulled = false; sm.castShadow = true; sm.name = slot; holder.add(sm);
      const cnt = o.geometry.index ? o.geometry.index.count : 0, isSkin = mats[0].name === 'Skin' || mats[0].name === 'Skin_Darker' || /^Hair|Eye|Eyebrow/.test(mats[0].name);
      if (!isSkin && cnt > bc) { bc = cnt; biggest = sm; }
      sm.userData.mats = mats;
    });
    mainMat[slot] = biggest;
  }
  // clothes colour: tint the largest non-skin material of the body and the legs
  if (tun && mainMat.body) mainMat.body.material.color.set(look.tc >= 0 && !tun.fixed ? CLOTH[look.tc] : tun.color);
  else if (look.tcHex && mainMat.body) mainMat.body.material.color.set(look.tcHex);
  else if (look.tc >= 0 && mainMat.body) mainMat.body.material.color.set(CLOTH[look.tc]);
  if (look.lcHex && mainMat.legs) mainMat.legs.material.color.set(look.lcHex);
  else if (look.lc >= 0 && mainMat.legs) mainMat.legs.material.color.set(CLOTH[look.lc]);
  const mixer = new THREE.AnimationMixer(root), actions = {};
  const pending = () => addOverlays(root, skel, look, tun, k);
  for (const c of rigG.animations) { const a = mixer.clipAction(c); actions[c.name] = a; }
  if (actions.Idle) actions.Idle.play();
  mixer.update(0);
  root.updateMatrixWorld(true);
  pending();
  const rig = { mixer, actions, cur: 'Idle', root };
  rig.play = (name, fade = .2) => { if (rig.cur === name || !actions[name]) return; const n = actions[name], o = actions[rig.cur]; n.reset().play(); if (o) o.crossFadeTo(n, fade, false); rig.cur = name; };
  return { root, rig, skel, look, sel };
}

export function disposeChar(c) { if (!c) return; c.root.traverse(o => { if (o.isSkinnedMesh) { [].concat(o.material).forEach(m => m.dispose && m.dispose()); } }); }


// ---- procedural pieces, placed in model space (metres, +Y up, face toward +Z) then attached to a bone
const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .8, metalness: 0, flatShading: true }, o));
function addOverlays(root, skel, look, tun, k) {
  const bone = n => skel.bones.find(b => b.name === n), put = (mesh, boneName) => { mesh.castShadow = true; root.add(mesh); mesh.updateMatrixWorld(true); (bone(boneName) || root).attach(mesh); return mesh; };
  const mk = (geo, color, x, y, z, rot, mat) => { const m = new THREE.Mesh(geo, mat || M(color)); m.position.set(x, y, z); if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); return m; };
  const cyl = (rt, rb, h, seg = 16, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const HC = { x: 0, y: 1.69, z: .015 };
  // headwear
  const hw = look.head;
  if (hw === 'tudung') {
    const col = CLOTH[look.hj >= 0 ? look.hj : 4], mt = M(col, { side: THREE.DoubleSide });
    const dome = mk(new THREE.SphereGeometry(.152, 18, 14), col, 0, 1.69, -.012, null, mt); dome.scale.set(1, .96, 1.02); put(dome, 'Head');
    put(mk(cyl(.15, .215, .3, 18, true), col, 0, 1.46, -.01, null, mt), 'Neck');
    put(mk(new THREE.TorusGeometry(.128, .012, 8, 20), col, 0, 1.725, .1, [Math.PI / 2.4, 0, 0], M('#F4F1E8')), 'Head');
  } else if (hw === 'topi_polis') { put(mk(cyl(.105, .112, .06), '#F4F1E8', 0, 1.775, HC.z), 'Head'); put(mk(new THREE.BoxGeometry(.15, .01, .1), '#16161E', 0, 1.755, .17), 'Head'); }
  else if (hw === 'kopiah') put(mk(cyl(.1, .108, .075), '#F4F1E8', 0, 1.775, HC.z), 'Head');
  else if (hw === 'songkok' || hw === 'songkok_wau') {
    put(mk(cyl(.098, .108, .105), '#16161E', 0, 1.795, HC.z), 'Head');
    if (hw === 'songkok_wau') { put(mk(cyl(.11, .11, .03), '#E8B13A', 0, 1.765, HC.z), 'Head'); put(mk(new THREE.BoxGeometry(.04, .04, .01), '#E03E36', 0, 1.8, .117, [0, 0, Math.PI / 4]), 'Head'); }
  } else if (hw === 'topi') { put(mk(new THREE.SphereGeometry(.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#E03E36', 0, 1.735, HC.z), 'Head'); put(mk(new THREE.BoxGeometry(.15, .012, .11), '#B5251E', 0, 1.755, .175), 'Head'); }
  else if (hw === 'jerami') { put(mk(cyl(.25, .25, .012, 24), '#F3C24E', 0, 1.755, HC.z), 'Head'); put(mk(cyl(.105, .12, .1), '#F3C24E', 0, 1.8, HC.z), 'Head'); put(mk(cyl(.122, .122, .025), '#E03E36', 0, 1.775, HC.z), 'Head'); }
  else if (hw === 'beanie') put(mk(new THREE.SphereGeometry(.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#5A5F7A', 0, 1.73, HC.z), 'Head');
  else if (hw === 'graduasi') { put(mk(cyl(.1, .105, .07), '#1A1B3A', 0, 1.78, HC.z), 'Head'); put(mk(new THREE.BoxGeometry(.32, .014, .32), '#1A1B3A', 0, 1.825, HC.z), 'Head'); put(mk(new THREE.BoxGeometry(.012, .1, .012), '#FFC93C', .13, 1.78, HC.z), 'Head'); }
  else if (hw === 'mahkota') { put(mk(cyl(.105, .11, .07), '#FFC93C', 0, 1.815, HC.z), 'Head'); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; put(mk(new THREE.ConeGeometry(.02, .07, 5), '#FFC93C', Math.cos(a) * .1, 1.89, HC.z + Math.sin(a) * .1), 'Head'); } }
  if (look.vest) { put(mk(cyl(.17, .175, .26, 16), '#D8F23C', 0, 1.2, .005), 'Chest'); put(mk(cyl(.176, .176, .03, 16), '#F4F1E8', 0, 1.2, .005), 'Chest'); }
  // tunic over the body (baju Melayu, kurung, kot...)
  if (tun) {
    const col = look.tc >= 0 && !tun.fixed ? CLOTH[look.tc] : tun.color;
    if (tun.len > 0) { const top = 1.4, h = top - tun.len; put(mk(cyl(.165, tun.len < .8 ? .26 : .2, h, 18), col, 0, top - h / 2, .005), 'Hips'); if (tun.trim) put(mk(cyl(tun.len < .8 ? .262 : .202, tun.len < .8 ? .262 : .202, .02, 18), tun.trim, 0, tun.len + .01, .005), 'Hips'); }
    if (tun.collar && tun.trim) put(mk(cyl(.075, .09, .04, 14), tun.trim, 0, 1.485, .01), 'Neck');
    if (tun.stripe && tun.trim) put(mk(new THREE.BoxGeometry(.05, .4, .21), tun.trim, 0, 1.25, .005), 'Chest');
  }
  // kain / skirt over the legs
  const kn = look.skirt && KAIN[look.skirt];
  if (kn) {
    root.traverse(o => { if (o.isSkinnedMesh && o.name === 'legs') o.visible = false; }); // bare calves instead of trousers under the kain
    const skin = SKINS[look.skin] || SKINS[2];
    [['LowerLeg.L', -.09], ['LowerLeg.R', .09]].forEach(([bn, x]) => put(mk(cyl(.05, .036, .52, 10), skin, x, .26, .01), bn));
    put(mk(cyl(.2, .27, .6, 20), kn.color, 0, .74, .005), 'Hips'); if (kn.trim) put(mk(cyl(.272, .272, .03, 20), kn.trim, 0, .46, .005), 'Hips');
  }
  // accessories
  const ac = look.acc;
  if (ac === 'cermin') { [-.04, .04].forEach(x => put(mk(new THREE.BoxGeometry(.05, .032, .01), '#1A1B3A', x, 1.7, .174), 'Head')); put(mk(new THREE.BoxGeometry(.02, .008, .008), '#1A1B3A', 0, 1.708, .174), 'Head'); }
  else if (ac === 'beg') put(mk(new THREE.BoxGeometry(.3, .34, .12), '#B5543A', 0, 1.28, -.15), 'Chest');
  else if (ac === 'beg_merayap') { put(mk(new THREE.BoxGeometry(.32, .36, .13), '#FFC93C', 0, 1.28, -.15), 'Chest'); put(mk(new THREE.BoxGeometry(.33, .12, .14), '#E03E36', 0, 1.4, -.15), 'Chest'); }
  else if (ac === 'kamera') { put(mk(new THREE.BoxGeometry(.11, .075, .06), '#26272E', .09, 1.12, .13), 'Chest'); put(mk(new THREE.BoxGeometry(.012, .5, .01), '#26272E', .02, 1.3, .12, [0, 0, -.35]), 'Chest'); }
  else if (ac === 'selempang') put(mk(new THREE.BoxGeometry(.03, .46, .25), '#E03E36', 0, 1.22, 0, [0, 0, .62]), 'Chest');
  else if (ac === 'lencana_lesen') put(mk(new THREE.BoxGeometry(.045, .045, .012), '#FFC93C', .075, 1.34, .118), 'Chest');
}

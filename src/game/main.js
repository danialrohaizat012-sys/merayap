// @ts-nocheck
// MerayapKB game (prototype port). Plain JS module; typed modules live in src/lib.
import * as THREE from 'three';
import KEL from '../data/kelantan.json';
import { queueSync, loadProgress } from '../lib/sync';
import { supabase, signInWithGoogle, accountInfo, signOut } from '../lib/supabase';
import { getMyPlayer, claimPerintis, fmtNo } from '../lib/player';

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');

/* ---------------- save ---------------- */
const SAVE_KEY = 'merayapkb-v1';
let S = { kupang: 1250, stamps: [], watak: null, arrival: null, mission: 0, bag: false, items: [], wp: null };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} queueSync(S); };
if (S.watak) $('contBtn').hidden = false;
// Google login: play as guest first, then save progress to a Google account (identity linking keeps progress).
let PLAYER = null; // { player_no, title } once signed in with Google
function showPlayer(p) {
  PLAYER = p; const b = $('playerBadge');
  if (!p) { b.hidden = true; return; }
  b.textContent = (p.title === 'Pemain' ? 'Pemain ' : p.title + ' ') + fmtNo(p.player_no); b.hidden = false;
  $('perintisLink').hidden = p.title !== 'Pemain';
  if (p.title !== 'Pemain') $('perintisForm').hidden = true;
}
if (supabase) {
  // The session lives in this browser's storage, so players stay signed in until they press Log keluar.
  async function refreshAccount() {
    const a = await accountInfo();
    const google = a && a.kind === 'google';
    $('googleBtn').hidden = !!google;
    $('acct').hidden = !google;
    if (google) {
      $('acctName').textContent = a.name || 'akaun Google';
      showPlayer(await getMyPlayer());
      // continue on a new device/browser: take the server copy when it is further along
      const srv = await loadProgress();
      if (srv && (srv.stamps?.length || 0) + (srv.mission || 0) > S.stamps.length + S.mission) {
        Object.assign(S, srv); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
        if (S.watak) $('contBtn').hidden = false;
      }
    } else showPlayer(null);
  }
  refreshAccount();
  supabase.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED') refreshAccount(); });
  $('googleBtn').onclick = () => signInWithGoogle();
  $('logoutBtn').onclick = async () => { await signOut(); toast('Dah log keluar. Progres masih ada dalam akaun Google kau.'); };
  $('perintisLink').onclick = () => { $('perintisForm').hidden = !$('perintisForm').hidden; };
  $('perintisForm').onsubmit = async e => {
    e.preventDefault(); const msg = $('perintisMsg'); msg.textContent = 'Menyemak kod…';
    const r = await claimPerintis($('perintisCode').value);
    if (r.ok) { showPlayer(r.player); msg.textContent = ''; toast('Selamat datang, ' + r.player.title + ' ' + fmtNo(r.player.player_no) + '!'); }
    else msg.textContent = r.error;
  };
}

/* ---------------- renderer ---------------- */
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const C = (h) => new THREE.Color(h);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0, flatShading: true }, o));

let W = 1, H = 1;
const camOffL = new THREE.Vector3(), camOffP = new THREE.Vector3();
function resize() {
  W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
  renderer.setSize(W, H, false);
  if (cityCam) cityCam.fov = W > H * 1.2 ? 48 : 40;
  [stateCam, cityCam].forEach(c => { if (c) { c.aspect = W / H; c.updateProjectionMatrix(); } });
}

/* ---------------- labels ---------------- */
const labelsEl = $('labels');
function makeLabel(html, cls, sub) {
  const d = document.createElement('div'); d.className = 'lbl';
  d.innerHTML = `<div class="b ${cls}">${html}</div><div class="t"></div>` + (sub ? `<div class="sub">${sub}</div>` : '');
  labelsEl.appendChild(d); return d;
}
const v3 = new THREE.Vector3();
function placeLabel(el, pos, cam, maxDist) {
  v3.copy(pos).project(cam);
  const dist = cam.position.distanceTo(pos);
  if (v3.z > 1 || v3.x < -1.2 || v3.x > 1.2 || v3.y < -1.2 || v3.y > 1.3 || (maxDist && dist > maxDist)) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  el.style.left = ((v3.x + 1) / 2 * W) + 'px'; el.style.top = ((1 - v3.y) / 2 * H) + 'px';
}

/* ================= STATE MAP (Kelantan) ================= */
const stateScene = new THREE.Scene();
stateScene.background = C('#0E2242');
stateScene.fog = new THREE.Fog('#0E2242', 22, 55);
const stateCam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
const SK = 0.06; // km -> units
stateScene.add(new THREE.HemisphereLight('#BFD8FF', '#1A1B3A', .75 * Math.PI));
const sSun = new THREE.DirectionalLight('#FFE2B0', 1.0 * Math.PI); sSun.position.set(-8, 14, 6); stateScene.add(sSun);

const seaGeo = new THREE.PlaneGeometry(80, 80, 60, 60); seaGeo.rotateX(-Math.PI / 2);
const seaBase = seaGeo.attributes.position.array.slice();
const sea = new THREE.Mesh(seaGeo, mat('#123F66', { roughness: .5, flatShading: true }));
sea.position.y = -0.05; stateScene.add(sea);

function shapeFrom(pts, s, shrink) {
  let cx = 0, cz = 0; pts.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= pts.length; cz /= pts.length;
  const sh = new THREE.Shape();
  pts.forEach((p, i) => {
    const x = (cx + (p[0] - cx) * shrink) * s, z = (cz + (p[1] - cz) * shrink) * s;
    i ? sh.lineTo(x, -z) : sh.moveTo(x, -z);
  });
  return { sh, cx: cx * s, cz: cz * s };
}
function extrude(pts, s, depth, m, shrink = 1) {
  const { sh, cx, cz } = shapeFrom(pts, s, shrink);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 1 });
  g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.userData.c = new THREE.Vector3(cx, depth, cz); return mesh;
}
['Terengganu', 'Pahang', 'Perak'].forEach(n => stateScene.add(extrude(KEL[n], SK, .1, mat('#141D36'))));
const districtMeshes = {};
Object.entries(KEL.cells).forEach(([name, pts]) => {
  const isKB = name === 'Kota Bharu';
  const m = extrude(pts, SK, isKB ? .7 : .3, isKB ? mat('#7DBB4A') : mat('#3A4A78'), .975);
  m.userData.name = name; stateScene.add(m); districtMeshes[name] = m;
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), new THREE.LineBasicMaterial({ color: isKB ? '#FFC93C' : '#7F8DB0' }));
  stateScene.add(e);
});
const kbPos = new THREE.Vector3(KEL.towns['Kota Bharu'][0] * SK, .75, KEL.towns['Kota Bharu'][1] * SK);
// tiny town on KB tile
(function () {
  const g = new THREE.BoxGeometry(.09, .1, .09), im = new THREE.InstancedMesh(g, mat('#FFF3DC'), 26), o = new THREE.Object3D();
  const cols = ['#FFF3DC', '#E9A96B', '#9FD3C7', '#E03E36', '#FFC93C'];
  for (let i = 0; i < 26; i++) {
    o.position.set(kbPos.x + (Math.random() - .5) * .5, .8, kbPos.z + (Math.random() - .5) * .45);
    o.scale.set(1, .6 + Math.random() * 1.6, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(cols[i % 5]));
  }
  stateScene.add(im);
})();
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }));
beam.position.set(kbPos.x, 3.4, kbPos.z); stateScene.add(beam);
const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .04, 8, 40), new THREE.MeshBasicMaterial({ color: '#FFC93C' }));
ring.rotation.x = Math.PI / 2; ring.position.set(kbPos.x, .8, kbPos.z); stateScene.add(ring);
// clouds over the unexplored districts
const clouds = [];
(function () {
  const cm = new THREE.MeshStandardMaterial({ color: '#C9D2EA', roughness: 1, flatShading: true, transparent: true, opacity: .38 });
  Object.entries(KEL.cells).forEach(([name, pts]) => {
    if (name === 'Kota Bharu') return;
    const c = districtMeshes[name].userData.c, n = Math.max(1, Math.round(pts.length / 12));
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.25 + Math.random() * .25, 0), cm); s.position.set(j * .3 - .45, Math.random() * .12, Math.random() * .2); g.add(s); }
      g.position.set(c.x + (Math.random() - .5) * 2.2, .9 + Math.random() * .4, c.z + (Math.random() - .5) * 2.2); g.scale.setScalar(.8);
      g.userData.ph = Math.random() * 6; stateScene.add(g); clouds.push(g);
    }
  });
})();
const stateLabels = [];
// the real district shapes are small in the north, so spread their labels to avoid overlap (world units)
const LABEL_OFF = { Tumpat: [-1.5, -.2], 'Pasir Mas': [-1.8, .1], Bachok: [.5, -.5], 'Pasir Puteh': [.7, .6], Machang: [.3, 1.0], 'Tanah Merah': [-1.9, .8], Jeli: [-1.5, 1.3], 'Kuala Krai': [.7, 1.5] };
Object.entries(KEL.towns).forEach(([name, p]) => {
  const isKB = name === 'Kota Bharu';
  const el = isKB ? makeLabel('Kota Bharu · Masuk', 'kb') : makeLabel('&#128274; ' + name, 'x');
  if (isKB) el.querySelector('.b').addEventListener('click', () => enterCity());
  const lo = LABEL_OFF[name] || [0, 0];
  stateLabels.push({ el, pos: new THREE.Vector3(p[0] * SK + (isKB ? .4 : lo[0]), isKB ? 2.6 : .45, p[1] * SK - (isKB ? .6 : -lo[1])) });
});
stateLabels.push({ el: makeLabel('&#128274; Terengganu', 'x'), pos: new THREE.Vector3(5.6, .4, -1.2) });
let stateOrbit = 0;
const stateTarget = new THREE.Vector3(0.3, 0, -0.2);
let stateZoomT = 0, stateZooming = false;

/* ================= CITY (Kota Bharu) ================= */
const city = new THREE.Scene();
const cityCam = new THREE.PerspectiveCamera(40, 1, 0.5, 600);
const hour = new Date().getHours() + new Date().getMinutes() / 60;
const isNight = hour < 6.5 || hour >= 19.5, isDusk = (hour >= 17.5 && hour < 19.5) || (hour >= 6.5 && hour < 7.5);
city.background = C(isNight ? '#1B2550' : isDusk ? '#E9946A' : '#7EC3E3');
city.fog = new THREE.Fog(city.background.getHex(), 120, 260);
city.add(new THREE.HemisphereLight(isNight ? '#6C7BC2' : '#FFFFFF', '#7A8A50', (isNight ? .55 : .8) * Math.PI));
const sun = new THREE.DirectionalLight(isNight ? '#9FB0FF' : isDusk ? '#FFC79A' : '#FFF1D6', (isNight ? .45 : 1.05) * Math.PI);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 220 }); sun.shadow.bias = -0.0008;
city.add(sun); city.add(sun.target);

const colliders = []; // [x0,x1,z0,z1]
const addCol = (x, z, w, d) => colliders.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
function box(w, h, d, color, x, y, z, opt = {}) {
  const mo = Object.assign({}, opt); delete mo.cast; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color, mo) : color);
  m.position.set(x, y, z); m.castShadow = opt.cast !== false; m.receiveShadow = true; city.add(m); return m;
}
// ground, coast, sea
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 240), mat('#A9CF72')); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 10); ground.receiveShadow = true; city.add(ground);
box(260, .3, 14, '#F3E2B6', 0, .02, -80, { cast: false });
const cSeaGeo = new THREE.PlaneGeometry(300, 120, 50, 20); cSeaGeo.rotateX(-Math.PI / 2);
const cSeaBase = cSeaGeo.attributes.position.array.slice();
const citySea = new THREE.Mesh(cSeaGeo, mat('#3FA9C4', { roughness: .35 })); citySea.position.set(0, -.2, -147); city.add(citySea);
// river (Sungai Kelantan) along the west, flowing north into the sea
const riverX = z => -58 + 4 * Math.sin(z * .045);
(function () {
  const sh = new THREE.Shape(), L = [], R = [];
  for (let z = -95; z <= 130; z += 5) { L.push([riverX(z) - 9, z]); R.push([riverX(z) + 9, z]); }
  L.forEach((p, i) => i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])); R.reverse().forEach(p => sh.lineTo(p[0], -p[1]));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat('#3FA9C4', { roughness: .3 })); m.position.y = .06; m.receiveShadow = true; city.add(m);
})();
// roads
const roadM = mat('#6E6A7C'), lineM = new THREE.MeshBasicMaterial({ color: '#FFF3DC' });
function road(x0, z0, x1, z1, w = 8) {
  const len = Math.hypot(x1 - x0, z1 - z0), r = box(x1 === x0 ? w : len, .12, x1 === x0 ? len : w, roadM, (x0 + x1) / 2, .07, (z0 + z1) / 2, { cast: false });
  r.castShadow = false;
  const n = Math.floor(len / 7);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, d = new THREE.Mesh(new THREE.BoxGeometry(x1 === x0 ? .35 : 3, .02, x1 === x0 ? 3 : .35), lineM);
    d.position.set(x0 + (x1 - x0) * t, .14, z0 + (z1 - z0) * t); city.add(d);
  }
}
const HZ = [-48, -8, 32, 70], VX = [-30, 10, 50];
HZ.forEach(z => road(-48, z, 92, z)); VX.forEach(x => road(x, -72, x, 96));
road(-92, -8, -48, -8); // bridge approach + west bank
// bridge deck & rails
box(26, 1.2, 10, '#C9C2B6', riverX(-8), .6, -8); box(26, .9, .5, '#E03E36', riverX(-8), 1.6, -12.8); box(26, .9, .5, '#E03E36', riverX(-8), 1.6, -3.2);
// roundabout + Jam Besar clock tower
(function () {
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, .4, 24), mat('#8FBF5A')); isl.position.set(10, .2, -48); isl.receiveShadow = true; city.add(isl);
  box(2.6, 12, 2.6, '#FFF3DC', 10, 6.2, -48); box(3.2, 3, 3.2, '#E8B13A', 10, 11, -48);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3, 4), mat('#E03E36')); cap.position.set(10, 14, -48); cap.rotation.y = Math.PI / 4; cap.castShadow = true; city.add(cap);
  [[0, 1.62], [0, -1.62], [1.62, 0], [-1.62, 0]].forEach(([dx, dz]) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .1, 16), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); f.rotation.x = dz ? Math.PI / 2 : 0; f.rotation.z = dx ? Math.PI / 2 : 0; f.position.set(10 + dx, 11, -48 + dz); city.add(f); });
  addCol(10, -48, 4, 4);
})();

// sign texture
function signTex(text, bg, fg, w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); if (x.roundRect) x.roundRect(4, 4, w - 8, h - 8, 26); else x.rect(4, 4, w - 8, h - 8); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#1A1B3A'; x.stroke();
  x.fillStyle = fg; x.font = '800 ' + Math.round(h * .5) + 'px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function sign(text, bg, fg, x, y, z, w, rotY = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg), transparent: true }));
  m.position.set(x, y, z); m.rotation.y = rotY; city.add(m); return m;
}

// shophouse row (rumah kedai)
const facades = ['#F7F1E3', '#E9A96B', '#9FD3C7', '#F2C14E', '#F4B7B0', '#C9D8EF', '#FFE6A3'];
function shophouse(x, z, faceDir, w = 6, d = 9) { // faceDir: +1 faces +z (south), -1 faces -z (north)
  const h = 5 + Math.floor(Math.random() * 3) * 2;
  box(w - .3, h, d, facades[Math.floor(Math.random() * facades.length)], x, h / 2, z);
  box(w - .1, .5, d + .6, '#B5543A', x, h + .25, z);
  const aw = box(w - .6, .25, 1.8, ['#E03E36', '#1FA5A0', '#FFC93C', '#7A1F2B'][Math.floor(Math.random() * 4)], x, 3.2, z + faceDir * (d / 2 + .8), { cast: true });
  aw.rotation.x = faceDir * .25;
  for (let i = 0; i < 2; i++) box(1.2, 1.3, .1, '#BFE7EE', x - 1.4 + i * 2.8, h - 1.6, z + faceDir * (d / 2 + .05), { cast: false });
  addCol(x, z, w, d);
}
function house(x, z) {
  const c = facades[Math.floor(Math.random() * facades.length)];
  box(7, 1.2, 7, '#7A4A2E', x, .6, z); box(6.4, 3.4, 6.4, c, x, 2.9, z);
  const r = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.2, 4), mat(['#B5543A', '#7A1F2B', '#8E3A28'][Math.floor(Math.random() * 3)]));
  r.position.set(x, 6.2, z); r.rotation.y = Math.PI / 4; r.castShadow = true; city.add(r); addCol(x, z, 7, 7);
}
// trees (instanced)
const treePts = [], palmPts = [];
function tree(x, z) { treePts.push([x, z]); addCol(x, z, 1.4, 1.4); }
function palm(x, z) { palmPts.push([x, z]); }

const excl = []; const ex = (x0, x1, z0, z1) => excl.push([x0, x1, z0, z1]);
const isEx = (x, z) => excl.some(e => x > e[0] - 4 && x < e[1] + 4 && z > e[2] - 4 && z < e[3] + 4);
function fillBlock(x0, x1, z0, z1) {
  for (let x = x0 + 3; x <= x1 - 3; x += 6.2) {
    if (!isEx(x, z0 + 4.5)) shophouse(x, z0 + 4.5, -1);
    if (z1 - z0 > 22 && !isEx(x, z1 - 4.5)) shophouse(x, z1 - 4.5, 1);
  }
  for (let i = 0; i < 3; i++) { const x = x0 + 4 + Math.random() * (x1 - x0 - 8), z = (z0 + z1) / 2 + (Math.random() - .5) * 4; if (!isEx(x, z) && z1 - z0 > 22) tree(x, z); }
}

/* ----- landmarks & vendors ----- */
const POIS = []; // {name, kind:'v'|'l'|'a', pos, r, label, sub, game, stamp}
function poi(o) { POIS.push(o); return o; }

// Pasar Siti Khadijah (octagonal market)
(function () {
  const x = -10, z = -28; ex(-26, 6, -44, -12);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(11, 12, 7, 8), mat('#F2C14E')); base.position.set(x, 3.5, z); base.castShadow = base.receiveShadow = true; city.add(base);
  const r1 = new THREE.Mesh(new THREE.CylinderGeometry(8, 12.8, 2.6, 8), mat('#1FA5A0')); r1.position.set(x, 8.3, z); r1.castShadow = true; city.add(r1);
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.5, 3, 8), mat('#E03E36')); mid.position.set(x, 11, z); city.add(mid);
  const top = new THREE.Mesh(new THREE.ConeGeometry(7.8, 4, 8), mat('#1FA5A0')); top.position.set(x, 14.4, z); top.castShadow = true; city.add(top);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; box(2.4, 3, .3, '#7A1F2B', x + Math.cos(a) * 11.6, 1.6, z + Math.sin(a) * 11.6, { cast: false }).rotation.y = -a + Math.PI / 2; }
  addCol(x, z, 22, 22);
  poi({ name: 'Pasar Siti Khadijah', kind: 'l', pos: new THREE.Vector3(x, 19, z), r: 16, stamp: 'Pasar', sub: 'Main quest', at: [x, z + 15] });
})();
// Masjid
(function () {
  const x = 30, z = -28; ex(14, 46, -44, -12);
  box(18, 7, 16, '#FFFDF5', x, 3.5, z); box(19, .8, 17, '#E8B13A', x, 7.4, z);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#E8B13A', { metalness: .3, roughness: .5 }));
  dome.position.set(x, 7.8, z); dome.castShadow = true; city.add(dome);
  [[-9, -8], [9, -8]].forEach(([dx, dz]) => { box(1.8, 16, 1.8, '#FFFDF5', x + dx, 8, z + dz); const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3, 8), mat('#E8B13A')); c.position.set(x + dx, 17.5, z + dz); c.castShadow = true; city.add(c); });
  addCol(x, z, 20, 18);
  poi({ name: 'Masjid Muhammadi', kind: 'l', pos: new THREE.Vector3(x, 22, z), r: 14, stamp: 'Masjid', sub: 'Main quest', at: [x, z + 12] });
})();
// Terminal Bas Lembah Sireh
(function () {
  const x = -10, z = -60; ex(-26, 6, -68, -52);
  box(26, .6, 10, '#C9C2B6', x, 5.5, z); for (let i = 0; i < 4; i++) box(.6, 5.2, .6, '#7A1F2B', x - 11 + i * 7.3, 2.6, z + 4);
  [-6, 2].forEach(dx => { box(10, 3.2, 3.2, '#1FA5A0', x + dx, 1.9, z - 1); box(9.6, 1, 3.3, '#BFE7EE', x + dx, 2.7, z - 1, { cast: false }); });
  addCol(x, z, 26, 10);
  poi({ name: 'Terminal Bas', kind: 'a', pos: new THREE.Vector3(x, 10, z), r: 13, stamp: 'Terminal Bas', sub: 'Lembah Sireh', at: [x, z + 7], spawn: 'bas' });
})();
// Stesen ECRL Tunjong (south)
(function () {
  const x = 10, z = 84; ex(-26, 46, 74, 96);
  box(50, .8, 9, '#E9DCB7', x, .4, z); box(52, .5, 10, '#E03E36', x, 6.5, z); for (let i = 0; i < 6; i++) box(.6, 6, .6, '#FFF3DC', x - 24 + i * 9.6, 3.3, z - 3.5);
  for (let i = 0; i < 3; i++) { box(13.5, 3.6, 3.4, i ? '#FFFDF5' : '#1A1B3A', x - 15 + i * 14, 2.4, z + 6.5); box(13, 1, 3.5, '#1FA5A0', x - 15 + i * 14, 3, z + 6.5, { cast: false }); }
  addCol(x, z + 2, 52, 14);
  sign('ECRL TUNJONG', '#FFF7E6', '#1A1B3A', x, 9, z - 5.2, 14);
  poi({ name: 'Stesen ECRL Tunjong', kind: 'a', pos: new THREE.Vector3(x, 12, z), r: 14, stamp: 'Tunjong', sub: 'Ketibaan', at: [x, z - 10], spawn: 'ecrl' });
})();
// Airport (Pengkalan Chepa)
(function () {
  const x = 72, z = -30; ex(54, 92, -44, -12);
  box(24, 6, 10, '#FFFDF5', x, 3, z); box(25, .7, 11, '#1FA5A0', x, 6.3, z); box(22, 2.4, .2, '#BFE7EE', x, 3.4, z + 5.05, { cast: false });
  const tw = box(3, 10, 3, '#FFFDF5', x + 14, 5, z - 3); box(4.4, 2.2, 4.4, '#BFE7EE', x + 14, 11, z - 3);
  box(30, .1, 6, '#6E6A7C', x, .1, z - 11, { cast: false });
  const pl = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 14, 10), mat('#FFFFFF')); body.rotation.z = Math.PI / 2; pl.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3, .25, 14), mat('#E03E36')); pl.add(wing); const tail = new THREE.Mesh(new THREE.BoxGeometry(2, 3, .3), mat('#E03E36')); tail.position.set(-6.4, 1.6, 0); pl.add(tail);
  pl.position.set(x - 4, 2, z - 11); pl.traverse(o => { o.castShadow = true; }); city.add(pl);
  addCol(x, z, 26, 12); addCol(x + 14, z - 3, 4, 4);
  poi({ name: 'Lapangan Terbang', kind: 'a', pos: new THREE.Vector3(x, 12, z), r: 14, stamp: 'Lapangan Terbang', sub: 'Pengkalan Chepa', at: [x, z + 10], spawn: 'udara' });
})();
// vendor shop helper
function vendorShop(o) {
  const { x, z, w, d, h, color, sgn, sgnBg, sgnFg, face } = o;
  box(w, h, d, color, x, h / 2, z); box(w + .4, .6, d + .4, '#1A1B3A', x, h + .3, z);
  box(w - 1, 3.2, .15, '#BFE7EE', x, 2.2, z + face * (d / 2 + .05), { cast: false });
  const aw = box(w - .4, .3, 2.4, o.awning || '#E03E36', x, 4.1, z + face * (d / 2 + 1.1)); aw.rotation.x = face * .22;
  sign(sgn, sgnBg, sgnFg, x, h - 1.4, z + face * (d / 2 + .12), Math.min(w - .5, 10), face > 0 ? 0 : Math.PI);
  addCol(x, z, w, d); ex(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
}
// KST Ikan Bakar — riverside stall
(function () {
  const x = -41, z = 16; ex(-48, -34, 4, 28);
  box(12, .8, 16, '#8E5A2A', x, .4, z);
  for (let i = 0; i < 3; i++) { const tz = z - 5 + i * 5; box(3, 1, 2, '#FFF3DC', x - 2, 1.4, tz); const u = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 8), mat(i % 2 ? '#E03E36' : '#FFC93C')); u.position.set(x - 2, 4.2, tz); u.castShadow = true; city.add(u); box(.2, 3, .2, '#5B2B1E', x - 2, 2.6, tz); }
  box(3, 1.4, 6, '#3A3A48', x + 3.5, 1.5, z); // grill
  box(10, 4.5, .3, '#7A1F2B', x, 2.6, z + 8.2);
  sign('KST IKAN BAKAR', '#E03E36', '#FFF7E6', x, 5.8, z + 8.4, 10);
  addCol(x + 3.5, z, 3, 6);
  poi({ name: 'KST Ikan Bakar', kind: 'v', pos: new THREE.Vector3(x, 10, z), r: 12, stamp: 'Ikan Bakar', sub: 'Kedai sebenar · konsep', game: 'grill', mg: 'Panggang Kilat', desc: 'Panggang ikan tepat pada masa, hidang sebelum hangus.', at: [x + 6, z] });
})();
vendorShop({ x: -16, z: 0, w: 10, d: 9, h: 7, color: '#6B4A3A', sgn: 'NASKEN COFFEE', sgnBg: '#FFF7E6', sgnFg: '#6B4A3A', face: -1, awning: '#6B4A3A' });
poi({ name: 'Nasken Coffee', kind: 'v', pos: new THREE.Vector3(-16, 12, 0), r: 11, stamp: 'Nasken', sub: 'Kedai sebenar · konsep', game: 'soon', mg: 'Barista Sibuk', desc: 'Ambil pesanan, bancuh, hidang sebelum pelanggan merajuk.', at: [-16, -7] });
// Meney Gaming: first confirmed partner, real brand (lime M mark on ink), used with the owner's permission
(function () {
  const x = 22, z = 0, w = 10, d = 9, h = 8, fz = z - d / 2; const INK = '#101711', LIME = '#A7FF1B';
  box(w - .3, h, d, INK, x, h / 2, z); box(w, .5, d + .4, LIME, x, h + .25, z, { cast: false });
  box(w - 1.2, 3.6, .12, '#1D3A2A', x, 2, fz - .05, { cast: false }); // glass front
  box(w - .4, .18, .2, LIME, x, 4.05, fz - .12, { cast: false }); // neon strip
  // logo signboard (canvas): lime square with M, then MENEY GAMING
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = INK; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = LIME; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 246);
  const rr = (x0, y0, ww, hh, r) => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, r); g.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, r); g.arcTo(x0, y0 + hh, x0, y0, r); g.arcTo(x0, y0, x0 + ww, y0, r); g.closePath(); };
  g.shadowColor = LIME; g.shadowBlur = 28; g.fillStyle = LIME; rr(40, 48, 160, 160, 26); g.fill(); g.shadowBlur = 0;
  g.fillStyle = INK; g.font = '900 140px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 120, 134);
  g.textAlign = 'left'; g.fillStyle = '#F4F2EA'; g.shadowColor = LIME; g.shadowBlur = 14; g.font = '900 118px "Arial Black", Impact, sans-serif'; g.fillText('MENEY', 232, 108);
  g.fillStyle = LIME; g.font = '900 64px "Arial Black", Impact, sans-serif'; g.fillText('GAMING', 236, 196); g.shadowBlur = 0;
  g.fillStyle = 'rgba(244,242,234,.75)'; g.font = '800 30px Arial, sans-serif'; g.fillText('SELL · BUY · REPAIR', 560, 196);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(w - .6, (w - .6) / 4), new THREE.MeshBasicMaterial({ map: t }));
  sg.position.set(x, 6.1, fz - .2); sg.rotation.y = Math.PI; city.add(sg);
  // rooftop billboard facing the game camera (south), so the logo reads from the default view
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(w + .4, (w + .4) / 4), new THREE.MeshBasicMaterial({ map: t }));
  roof.position.set(x, h + 2.4, z + 1.5); roof.rotation.x = -.42; city.add(roof);
  box(w + .8, .3, .3, INK, x, h + .9, z + 1.9, { cast: false }); [-w / 2 + .5, w / 2 - .5].forEach(dx => box(.3, 2.4, .3, INK, x + dx, h + 1.4, z + 2.1, { cast: false }));
  // blade sign with the M mark
  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 384; const bg2 = bc.getContext('2d');
  bg2.fillStyle = INK; bg2.fillRect(0, 0, 128, 384); bg2.fillStyle = LIME; bg2.fillRect(14, 14, 100, 100);
  bg2.fillStyle = INK; bg2.font = '900 86px "Arial Black", Impact, sans-serif'; bg2.textAlign = 'center'; bg2.textBaseline = 'middle'; bg2.fillText('M', 64, 68);
  bg2.save(); bg2.translate(64, 252); bg2.rotate(Math.PI / 2); bg2.fillStyle = '#F4F2EA'; bg2.font = '900 56px "Arial Black", Impact, sans-serif'; bg2.fillText('MENEY', 0, 4); bg2.restore();
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.2, 3.3, 1.1), [mat(INK), mat(INK), mat(INK), mat(INK), new THREE.MeshBasicMaterial({ map: bt }), new THREE.MeshBasicMaterial({ map: bt })]);
  blade.position.set(x + w / 2 + .1, 5.2, fz - .7); blade.rotation.y = Math.PI / 2; city.add(blade);
  const glow = new THREE.PointLight(LIME, 18, 14); glow.position.set(x, 4, fz - 2); city.add(glow);
  addCol(x, z, w, d);
})();
poi({ name: 'Meney Gaming', kind: 'v', pos: new THREE.Vector3(22, 13, 0), r: 11, stamp: 'Meney Gaming', sub: 'Rakan rasmi', game: 'soon', mg: 'Repair Konsol Kilat', desc: 'Game, konsol, aksesori, trade-in dan repair. Buka setiap hari, 12 tengah hari hingga 9 malam. Minigame: baiki 5 konsol sebelum kedai tutup.', url: 'https://meney.my', at: [22, -7] });
vendorShop({ x: 38, z: 0, w: 9, d: 9, h: 7, color: '#1F6E8C', sgn: 'FIX MOBILE', sgnBg: '#FFF7E6', sgnFg: '#1F6E8C', face: -1, awning: '#1FA5A0' });
poi({ name: 'Fix Mobile', kind: 'v', pos: new THREE.Vector3(38, 12, 0), r: 10, stamp: 'Fix Mobile', sub: 'Kedai sebenar · konsep', game: 'soon', mg: 'Repair Telefon', desc: 'Buka skru, tukar skrin dan bateri, sebelum masa tamat.', at: [38, -7] });
// Nasrom showroom
(function () {
  const x = 72, z = 12; ex(54, 92, -4, 28);
  box(28, 8, 16, '#BFE7EE', x, 4, z, { roughness: .2, metalness: .2 }); box(29, .7, 17, '#1A1B3A', x, 8.3, z);
  sign('NASROM', '#E03E36', '#FFF7E6', x, 6.6, z - 8.15, 10, Math.PI);
  [[-7, '#E03E36'], [0, '#FFFFFF'], [7, '#1A1B3A']].forEach(([dx, c]) => { box(4.4, 1.4, 2.2, c, x + dx, 1.1, z - 12); box(2.6, 1, 2, '#BFE7EE', x + dx, 2.1, z - 12, { cast: false }); });
  addCol(x, z, 28, 16);
  poi({ name: 'Nasrom', kind: 'v', pos: new THREE.Vector3(x, 13, z), r: 15, stamp: 'Nasrom', sub: 'Kedai sebenar · konsep', game: 'soon', mg: 'Pandu Uji KB', desc: 'Pandu kereta di jalan sebenar Kota Bharu dan parkir dengan kemas.', at: [x, z - 14] });
})();
// Stadium
(function () {
  const x = 30, z = 51; ex(14, 46, 36, 66);
  const field = box(22, .2, 14, '#2E8B4A', x, .15, z, { cast: false });
  const st = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 4.5, 24, 1, true), mat('#E9DCB7', { side: THREE.DoubleSide })); st.scale.z = .78; st.position.set(x, 2.25, z); st.castShadow = st.receiveShadow = true; city.add(st);
  const st2 = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.5, 1, 24, 1, true), mat('#E03E36', { side: THREE.DoubleSide })); st2.scale.z = .78; st2.position.set(x, 4.8, z); city.add(st2);
  [[-14, -10], [14, -10], [-14, 10], [14, 10]].forEach(([dx, dz]) => { box(.6, 14, .6, '#C9C2B6', x + dx, 7, z + dz); box(2.4, 1.2, .4, '#FFFDF5', x + dx, 14, z + dz); });
  addCol(x, z, 32, 26);
  poi({ name: 'Stadium', kind: 'l', pos: new THREE.Vector3(x, 18, z), r: 18, stamp: 'Stadium', sub: 'Acara minggu ini', game: 'soon', mg: 'Sepakan Penalti', desc: 'Acara minggu ini. Minggu depan: lari 100m.', at: [x, z - 16], isEvent: true });
})();
// Mos Kart track
const karts = [];
(function () {
  const x = 72, z = 51; ex(54, 92, 36, 66);
  const tr = new THREE.Mesh(new THREE.RingGeometry(8, 13, 40), mat('#4E4A5A')); tr.rotation.x = -Math.PI / 2; tr.scale.set(1.25, 1, 1); tr.position.set(x, .13, z); tr.receiveShadow = true; city.add(tr);
  const kerb = new THREE.Mesh(new THREE.RingGeometry(12.8, 13.6, 40), mat('#E03E36')); kerb.rotation.x = -Math.PI / 2; kerb.scale.set(1.25, 1, 1); kerb.position.set(x, .14, z); city.add(kerb);
  box(8, 3.6, 4, '#FFC93C', x, 1.8, z); sign('MOS KART', '#1A1B3A', '#FFC93C', x, 4.6, z + 2.1, 8);
  ['#E03E36', '#1FA5A0', '#8E5BD6', '#FFC93C'].forEach((c, i) => { const k = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, .7, 1.3), mat(c)); b.position.y = .55; k.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(.7, .7, .7), mat('#1A1B3A')); s.position.set(-.2, 1.1, 0); k.add(s); k.traverse(o => o.castShadow = true); k.userData = { t: i * 1.6, sp: .55 + i * .07, x, z }; city.add(k); karts.push(k); });
  addCol(x, z, 8, 4);
  poi({ name: 'Mos Kart', kind: 'v', pos: new THREE.Vector3(x, 9, z), r: 18, stamp: 'Mos Kart', sub: 'Kedai sebenar · konsep', game: 'soon', mg: 'Lumba Kart', desc: 'Lumba lawan robot, kumpul item tempatan: kerepok lekor, sambal, wau.', at: [x, z - 17] });
})();
// Bazar Tok Guru: open-air stalls under coloured awnings
(function () {
  const x = -10, z = 51; ex(-26, 6, 36, 66);
  box(30, .3, 24, '#E9DCB7', x, .15, z, { cast: false });
  const aw = ['#E03E36', '#1FA5A0', '#FFC93C', '#7A3E7E'];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const sx = x - 10.5 + c * 7, sz = z - 6 + r * 7;
    box(4.6, 1.1, 2.2, '#C98B4E', sx, .7, sz); // counter
    [[-2.2, -1.4], [2.2, -1.4], [-2.2, 1.4], [2.2, 1.4]].forEach(([dx, dz]) => box(.25, 3.2, .25, '#5A3A1E', sx + dx, 1.6, sz + dz, { cast: false }));
    box(5.4, .35, 3.6, aw[(r + c) % 4], sx, 3.3, sz);
  }
  box(.8, 7, .8, '#7A1F2B', x - 9, 3.5, z - 12.5); box(.8, 7, .8, '#7A1F2B', x + 9, 3.5, z - 12.5); box(19.6, 1.4, .8, '#7A1F2B', x, 7.4, z - 12.5);
  sign('BAZAR TOK GURU', '#FFC93C', '#1A1B3A', x, 7.4, z - 13, 16);
  addCol(x, z, 28, 22);
  poi({ name: 'Bazar Tok Guru', kind: 'l', pos: new THREE.Vector3(x, 12, z), r: 16, stamp: 'Bazar Tok Guru', sub: 'Main quest', at: [x, z - 16] });
})();

// fill blocks
fillBlock(-26, 6, -4, 28); fillBlock(14, 46, -4, 28); fillBlock(14, 46, -68, -52);
for (let x = 58; x <= 90; x += 11) [-62, 80, 90].forEach(z => { if (!isEx(x, z)) house(x, z); });
for (let x = 58; x <= 90; x += 11) if (!isEx(x, -58)) house(x, -58);
// west bank kampung (Tumpat direction) + riverbank palms
for (let i = 0; i < 7; i++) house(-82 + (i % 2) * 12, -60 + i * 22);
for (let z = -70; z < 100; z += 9) { palm(riverX(z) + 12 + Math.random() * 2, z + Math.random() * 3); palm(riverX(z) - 12 - Math.random() * 2, z + Math.random() * 3); }
for (let x = -90; x < 95; x += 8) palm(x + Math.random() * 3, -74 - Math.random() * 3);
for (let i = 0; i < 26; i++) { const x = -44 + Math.random() * 8, z = -66 + Math.random() * 160; if (!isEx(x, z)) tree(x, z); }
// instanced trees & palms
(function () {
  const tg = new THREE.CylinderGeometry(.35, .5, 3, 6), cg = new THREE.IcosahedronGeometry(2.6, 0);
  const ti = new THREE.InstancedMesh(tg, mat('#7A4A2E'), treePts.length), ci = new THREE.InstancedMesh(cg, mat('#5E9E3C'), treePts.length), o = new THREE.Object3D();
  treePts.forEach(([x, z], i) => { o.position.set(x, 1.5, z); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); ti.setMatrixAt(i, o.matrix); o.position.y = 4.2; o.rotation.y = i; const s = .8 + (i % 4) * .15; o.scale.set(s, s * .85, s); o.updateMatrix(); ci.setMatrixAt(i, o.matrix); ci.setColorAt(i, C(['#5E9E3C', '#6FA33F', '#4E8B34'][i % 3])); });
  ti.castShadow = ci.castShadow = true; city.add(ti, ci);
  const pt = new THREE.CylinderGeometry(.22, .32, 7, 5), pf = new THREE.ConeGeometry(2.8, 1.3, 6);
  const pti = new THREE.InstancedMesh(pt, mat('#8A6A4A'), palmPts.length), pfi = new THREE.InstancedMesh(pf, mat('#3E8A3A'), palmPts.length);
  palmPts.forEach(([x, z], i) => { o.position.set(x, 3.5, z); o.rotation.set(.12 * Math.sin(i), 0, .12 * Math.cos(i)); o.scale.set(1, 1, 1); o.updateMatrix(); pti.setMatrixAt(i, o.matrix); o.position.set(x + Math.cos(i) * .4, 7.1, z + Math.sin(i) * .4); o.rotation.set(0, i, 0); o.updateMatrix(); pfi.setMatrixAt(i, o.matrix); });
  pti.castShadow = pfi.castShadow = true; city.add(pti, pfi);
})();
// boats on the river
const boats = [];
for (let i = 0; i < 4; i++) {
  const b = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 7), mat(['#B5543A', '#1FA5A0', '#FFC93C', '#7A1F2B'][i])); b.add(hull);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2, .2, 3), mat('#FFF3DC')); roof.position.y = 1.6; b.add(roof);
  b.userData = { z: -60 + i * 40, sp: 2 + i * .5, dir: i % 2 ? 1 : -1, off: (i % 2 ? 3 : -3) }; b.traverse(o => o.castShadow = true); city.add(b); boats.push(b);
}
// cars
const cars = [];
for (let i = 0; i < 10; i++) {
  const c = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(4, 1.3, 2.1), mat(['#E03E36', '#FFFFFF', '#1A1B3A', '#1FA5A0', '#FFC93C'][i % 5])); body.position.y = .95; c.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 1.9), mat('#BFE7EE')); cab.position.set(-.2, 2, 0); c.add(cab); c.traverse(o => o.castShadow = true);
  const horiz = i % 2 === 0, lane = horiz ? HZ[i % HZ.length] : VX[i % VX.length];
  c.userData = { horiz, lane: lane + (i % 4 < 2 ? 2 : -2), t: Math.random(), sp: 8 + Math.random() * 6, dir: i % 4 < 2 ? 1 : -1 };
  city.add(c); cars.push(c);
}
// NPC walkers
const npcs = [];
for (let i = 0; i < 14; i++) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.55, .65, 1.9, 8), mat(['#E03E36', '#1FA5A0', '#FFC93C', '#8E5BD6', '#F7F1E3'][i % 5])); b.position.y = 1.4; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat(['#7A4A2E', '#C99A6E', '#E8B48A'][i % 3])); h.position.y = 2.75; g.add(h);
  if (i % 3 === 0) { const t = new THREE.Mesh(new THREE.ConeGeometry(.62, .9, 10), mat('#FFF3DC')); t.position.y = 3.25; g.add(t); }
  g.traverse(o => o.castShadow = true);
  const horiz = Math.random() < .5, line = horiz ? HZ[i % 4] + (i % 2 ? 6 : -6) : VX[i % 3] + (i % 2 ? 6 : -6);
  g.userData = { horiz, line, a: -40 + Math.random() * 120, sp: 1.6 + Math.random(), dir: Math.random() < .5 ? 1 : -1, ph: Math.random() * 6 };
  city.add(g); npcs.push(g);
}
// grill smoke at KST
const smoke = [];
for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), new THREE.MeshStandardMaterial({ color: '#E3E1E8', transparent: true, opacity: .5, flatShading: true })); s.userData.t = i / 10; city.add(s); smoke.push(s); }
// mission target marker
const marker = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.6, 4), new THREE.MeshBasicMaterial({ color: '#FFC93C' })); marker.rotation.x = Math.PI; city.add(marker);

/* ----- player ----- */
const player = new THREE.Group();
function buildPlayer() {
  while (player.children.length) player.remove(player.children[0]);
  const pel = S.watak === 'pelancong';
  const shirt = pel ? '#1FA5A0' : '#E03E36', skin = pel ? '#E8B48A' : '#7A4A2E';
  const legM = mat('#1A1B3A'); const lL = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.6, .6), legM), lR = lL.clone();
  lL.position.set(-.35, .8, 0); lR.position.set(.35, .8, 0); player.add(lL, lR); player.userData.legs = [lL, lR];
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.9, 1), mat(shirt)); body.position.y = 2.5; player.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.68, 14, 10), mat(skin)); head.position.y = 3.95; player.add(head);
  if (pel) { const hat = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .12, 16), mat('#F3C24E')); hat.position.y = 4.45; player.add(hat); const top = new THREE.Mesh(new THREE.CylinderGeometry(.6, .66, .5, 16), mat('#F3C24E')); top.position.y = 4.7; player.add(top); const bag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, .6), mat('#E8B13A')); bag.position.set(0, 2.6, .8); player.add(bag); }
  else { const hair = new THREE.Mesh(new THREE.SphereGeometry(.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), mat('#1A1B3A')); hair.position.y = 4.02; player.add(hair); const bag = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1, .9), mat('#1F6E8C')); bag.position.set(1.3, 1.2, 0); player.add(bag); }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .3), mat(skin)); nose.position.set(0, 3.95, -.7); player.add(nose);
  player.traverse(o => { o.castShadow = true; });
}
city.add(player);
const playerRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 28), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .8 }));
playerRing.rotation.x = -Math.PI / 2; city.add(playerRing);

const cityLabels = POIS.map(p => ({ p, el: makeLabel(p.name, p.kind, p.sub) }));
cityLabels.forEach(l => l.el.style.display = 'none');
stateLabels.forEach(l => l.el.style.display = 'none');

/* ================= game flow ================= */
let mode = 'title'; // title | state | city | ui
let zoom = 1;
const MISSIONS = [
  { k: 'Misi pertama', t: 'Cari KST Ikan Bakar di tepi sungai', target: 'KST Ikan Bakar' },
  { k: 'Main quest 1', t: 'Tolong Mek Nab di Pasar Siti Khadijah', target: 'Pasar Siti Khadijah', reward: { bag: true, item: 'Peta lipat KB', kupang: 150 } },
  { k: 'Main quest 2', t: 'Gotong-royong di Masjid Muhammadi', target: 'Masjid Muhammadi', reward: { item: 'Songkok corak wau', kupang: 150 } },
  { k: 'Main quest 3', t: 'Hidupkan Bazar Tok Guru', target: 'Bazar Tok Guru', reward: { item: 'Kain pelikat Bazar', kupang: 200 } },
  { k: 'Acara', t: 'Tengok acara di Stadium', target: 'Stadium' },
  { k: 'Teroka', t: 'Lawat Mos Kart', target: 'Mos Kart' },
  { k: 'Bebas', t: 'Kumpul semua cop di Kota Bharu', target: null },
];
function updateHUD() {
  $('kupang').textContent = fmt(S.kupang); $('ppN').textContent = S.stamps.length + '/' + POIS.length;
  const m = MISSIONS[Math.min(S.mission, MISSIONS.length - 1)]; $('mK').textContent = S.wp ? 'Navigasi' : m.k; $('mT').textContent = S.wp ? 'Ke ' + S.wp : m.t;
}
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; toastT = 3.2; }
function fade(cb) { const f = $('fade'); f.style.opacity = 1; setTimeout(() => { cb(); f.style.opacity = 0; }, 470); }

/* ---------------- landscape play ---------------- */
const touch = matchMedia('(pointer: coarse)').matches;
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
if (isIOS && !installed) { $('iosTip').hidden = false; $('rotIos').hidden = false; }
let rotSkipped = false;
function wantLandscape() {
  if (!touch) return;
  const el = document.documentElement;
  const lock = () => screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape').catch(() => {}) : null;
  if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(lock); else lock();
}
function checkRotate() {
  const playing = mode === 'city' || mode === 'state';
  const portrait = matchMedia('(orientation: portrait)').matches;
  $('rotate').hidden = !(touch && playing && portrait && !rotSkipped);
}
$('rotSkip').onclick = () => { rotSkipped = true; checkRotate(); };
matchMedia('(orientation: portrait)').addEventListener('change', checkRotate);

$('startBtn').onclick = () => { wantLandscape(); $('title').hidden = true; $('pick').hidden = false; };
$('contBtn').onclick = () => { wantLandscape(); $('title').hidden = true; buildPlayer(); spawn(S.arrival); fade(() => goCity()); };
document.querySelectorAll('#pick .card').forEach(c => c.onclick = () => { S.watak = c.dataset.w; save(); $('pick').hidden = true; showArrival(); });
const ARR = [
  { id: 'ecrl', m: 'ECRL', n: 'Stesen Tunjong', ic: '<path d="M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 11h16M7 21l2-3M17 21l-2-3"/>' },
  { id: 'bas', m: 'Bas ekspres', n: 'Terminal Bas Lembah Sireh', ic: '<path d="M5 4h14a1 1 0 0 1 1 1v12H4V5a1 1 0 0 1 1-1zM4 11h16M7 17v3M17 17v3"/>' },
  { id: 'udara', m: 'Kapal terbang', n: 'Lapangan Terbang Pengkalan Chepa', ic: '<path d="M2 13l8 2 3 7h2l-1-7 5-1c2 0 3-1 3-2s-1-2-3-2l-5 1-4-7H8l2 7-5 1-2-2H2l1 3z"/>' },
];
function showArrival() {
  $('arrive').hidden = false; const box = $('tickets');
  box.innerHTML = ARR.map(a => `<div class="ticket" data-id="${a.id}"><div class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFF7E6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a.ic}</svg></div><div><div class="m">${a.m}</div><div class="n">${a.n}</div></div></div>`).join('');
  const els = [...box.children]; const pick = Math.floor(Math.random() * 3); let i = 0, steps = 9 + pick;
  const tick = () => { els.forEach(e => e.classList.remove('hot')); els[i % 3].classList.add('hot'); if (i < steps) { i++; setTimeout(tick, 90 + i * 22); } else { els.forEach((e, j) => { if (j !== pick) e.classList.add('dim'); }); S.arrival = ARR[pick].id; save(); $('arriveBtn').textContent = 'Turun di ' + ARR[pick].n.split(' ').slice(-1)[0]; $('arriveBtn').hidden = false; } };
  tick();
}
$('arriveBtn').onclick = () => { wantLandscape(); $('arrive').hidden = true; buildPlayer(); spawn(S.arrival); goState(); toast('Kelantan masih dalam kabus. Mula di Kota Bharu.'); };

function goState() {
  mode = 'state'; stateZooming = false; stateZoomT = 0; checkRotate(); $('mini').hidden = true;
  $('hud').hidden = true; $('nav').hidden = false; $('prompt').hidden = true; $('hint').hidden = true;
  $('nKel').classList.add('on'); $('nKB').classList.remove('on');
  cityLabels.forEach(l => l.el.style.display = 'none');
}
function goCity() {
  mode = 'city'; checkRotate(); $('mini').hidden = !miniOpen; $('hud').hidden = false; $('nav').hidden = false; $('nKB').classList.add('on'); $('nKel').classList.remove('on');
  stateLabels.forEach(l => l.el.style.display = 'none'); updateHUD();
  if (!S.seenHint) { $('hint').hidden = false; S.seenHint = true; save(); setTimeout(() => $('hint').hidden = true, 6000); }
}
function enterCity() { if (mode !== 'state' || stateZooming) return; stateZooming = true; stateZoomT = 0; }
$('nKel').onclick = () => { if (mode === 'city') fade(goState); };
$('nKB').onclick = () => { if (mode === 'state') enterCity(); };
$('nPP').onclick = openPassport; $('ppBtn').onclick = openPassport;
$('nZoom').onclick = () => { zoom = zoom > 1.2 ? .7 : zoom < .9 ? 1 : 1.5; };

function spawn(id) {
  const p = POIS.find(q => q.spawn === id) || POIS.find(q => q.spawn === 'ecrl');
  player.position.set(p.at[0], 0, p.at[1]); player.rotation.y = 0;
}

/* ----- input ----- */
const keys = {}; window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; }); window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
const joy = $('joy'), knob = joy.querySelector('i'); let joyId = null, jx = 0, jy = 0, jdx = 0, jdy = 0;
canvas.addEventListener('pointerdown', e => {
  if (mode === 'state') { stateClick(e); return; }
  if (mode !== 'city') return;
  joyId = e.pointerId; jx = e.clientX; jy = e.clientY; jdx = jdy = 0; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.hidden = false; knob.style.transform = '';
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { if (e.pointerId !== joyId) return; let dx = e.clientX - jx, dy = e.clientY - jy; const l = Math.hypot(dx, dy), m = 48; if (l > m) { dx *= m / l; dy *= m / l; } jdx = dx / m; jdy = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
const endJoy = e => { if (e.pointerId !== joyId) return; joyId = null; jdx = jdy = 0; joy.hidden = true; };
canvas.addEventListener('pointerup', endJoy); canvas.addEventListener('pointercancel', endJoy);
canvas.addEventListener('wheel', e => { if (mode === 'city') zoom = Math.max(.6, Math.min(1.7, zoom + e.deltaY * .001)); }, { passive: true });
const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
function stateClick(e) {
  const r = canvas.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mv, stateCam); const hit = ray.intersectObjects(Object.values(districtMeshes))[0];
  if (!hit) return; const n = hit.object.userData.name;
  if (n === 'Kota Bharu') enterCity(); else toast(n + ' belum diterokai. Terokai Kota Bharu dulu.');
}

/* ----- vendor sheet ----- */
let nearPOI = null;
$('enterBtn').onclick = () => { if (nearPOI) openSheet(nearPOI); };
window.addEventListener('keydown', e => { if ((e.key === 'e' || e.key === 'Enter') && mode === 'city' && nearPOI && $('sheet').hidden) openSheet(nearPOI); if (e.key === 'Escape') closeAll(); });
function openSheet(p) {
  mode = 'ui'; $('prompt').hidden = true; joy.hidden = true; joyId = null;
  const vendor = p.kind === 'v', has = S.stamps.includes(p.stamp);
  $('sheetIn').innerHTML = `<div class="grab"></div>
    ${vendor ? '<span class="ok">&#10003; Kedai sebenar</span>' : `<span class="ok" style="background:#FFE6A3;color:#7A4A0E">${p.sub}</span>`}
    <div style="font:800 28px/1.05 var(--display)">${p.name}</div>
    ${p.mg ? `<div class="mg"><div class="coin" style="width:46px;height:46px;font-size:18px;border-radius:14px">&#9654;</div><div><div style="font:800 11px/1 var(--body);letter-spacing:.12em;text-transform:uppercase;color:var(--gold)">${p.isEvent ? 'Acara' : 'Minigame'}</div><div style="font:800 19px/1.15 var(--display)">${p.mg}</div><div style="font:700 13px/1.35 var(--body);color:var(--muted)">${p.desc}</div></div></div>` : `<div style="font:700 15px/1.45 var(--body);color:#5A4E6E">Mercu tanda Kota Bharu. Singgah untuk dapat cop dalam Pasport Merayap.</div>`}
    <div style="font:700 13.5px/1.3 var(--body);color:#5A4E6E">Cop pasport: <b style="color:var(--ink)">${has ? 'Dah dapat' : 'Belum dapat'}</b></div>
    ${p.mg ? `<button class="btn red" id="playBtn">${p.game === 'grill' ? 'Main sekarang' : 'Main (akan datang)'}</button>` : ''}
    ${vendor ? `<div class="grid2"><button class="btn line" id="shopBtn">Lihat Kedai</button><button class="btn line" id="dirBtn">Arah ke Kedai</button></div><div style="font:700 11.5px/1.3 var(--body);color:#7A6E8E">Kedudukan dalam game anggaran, dalam daerah yang betul. Butang Arah guna alamat kedai sebenar.</div>` : ''}
    <button class="btn line" id="closeBtn">Sambung merayap</button>`;
  $('sheet').hidden = false;
  if ($('playBtn')) $('playBtn').onclick = () => { if (p.game === 'grill') { closeSheet(); startGrill(p); } else toast(p.mg + ' akan dibuka dalam beta.'); };
  if ($('shopBtn')) $('shopBtn').onclick = () => { if (p.url) window.open(p.url, '_blank', 'noopener'); else toast('Laman kedai (Connect Card / Bina Menu) dibuka di sini.'); };
  if ($('dirBtn')) $('dirBtn').onclick = () => toast('Arah ke kedai sebenar dibuka di Google Maps / Waze bila alamat disahkan.');
  $('closeBtn').onclick = closeAll;
}
function closeSheet() { $('sheet').hidden = true; }
function closeAll() { closeSheet(); $('pport').hidden = true; if (mode === 'ui') mode = 'city'; }
function giveStamp(p) {
  if (S.stamps.includes(p.stamp)) return;
  S.stamps.push(p.stamp); S.kupang += 20; save(); updateHUD(); toast('Cop baru: ' + p.stamp + '  ·  +20 Kupang');
}
function openPassport() {
  const was = mode; if (was === 'title') return; mode = 'ui';
  $('pport').innerHTML = `<div class="eyebrow">Merayap Malaysia</div><div class="tag" style="font-size:34px">Pasport Merayap</div>
   ${PLAYER ? `<div class="pbadge">${PLAYER.title === 'Pemain' ? 'Pemain' : PLAYER.title} ${fmtNo(PLAYER.player_no)}</div>` : ''}
   <div class="small">${S.watak === 'pelancong' ? 'Pelancong' : 'Perantau'} · tiba melalui ${(ARR.find(a => a.id === S.arrival) || ARR[0]).n}</div>
   <div class="pp">${POIS.map(p => `<div class="stamp ${S.stamps.includes(p.stamp) ? '' : 'off'}">${S.stamps.includes(p.stamp) ? p.stamp.toUpperCase() : '?'}</div>`).join('')}</div>
   <div class="small">Kota Bharu ${S.stamps.length}/${POIS.length} · Jajahan lain dan negeri lain masih berkunci</div>
   <button class="btn" id="ppClose">Tutup</button>`;
  $('pport').hidden = false; $('ppClose').onclick = () => { $('pport').hidden = true; mode = was === 'ui' ? 'city' : was; };
}

/* ----- grill minigame (KST Ikan Bakar) ----- */
let G = null;
const FISH = ['Kembung', 'Pari', 'Siakap', 'Tongkol'];
const CUST = [['PL', '#E8B48A'], ['MN', '#7A4A2E'], ['AY', '#C99A6E'], ['TK', '#E8B48A'], ['RZ', '#7A4A2E']];
function startGrill(p) {
  mode = 'ui'; G = { p, t: 45, served: 0, burnt: 0, slots: [null, null, null, null], orders: [], next: 0, last: performance.now() };
  for (let i = 0; i < 3; i++) newOrder();
  $('grill').hidden = false; renderGrill(); requestAnimationFrame(grillLoop);
  $('grill').onpointerdown = e => { if (!G) return; const sl = e.target.closest('.slot'); if (sl) { e.preventDefault(); tapSlot(+sl.dataset.i); } else if (e.target.closest('#gQuit')) endGrill(true); };
}
function newOrder() { G.orders.push({ fish: FISH[Math.floor(Math.random() * 4)], c: CUST[G.next++ % CUST.length], pat: 1 }); }
function fishColor(v) { // 0 raw -> 1 cooked -> 1.4 burnt
  const a = [[201, 194, 182], [217, 161, 90], [181, 116, 46], [74, 46, 34]]; const k = v < .5 ? 0 : v < 1 ? 1 : v < 1.3 ? 2 : 3; const t = k === 0 ? v / .5 : k === 1 ? (v - .5) / .5 : k === 2 ? (v - 1) / .3 : 1;
  const A = a[k], B = a[Math.min(3, k + 1)]; return `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * Math.min(1, t))).join(',')})`;
}
function state(f) { const lo = Math.min(f.a, f.b), hi = Math.max(f.a, f.b); if (hi > 1.3) return ['Hangus! Buang', '#E03E36', '#FFF7E6']; if (lo >= .72) return ['Siap · hidang', '#6EE7A0', '#0E3B24']; if (f.down === 'a' ? f.a > .9 && f.b < .5 : f.b > .9 && f.a < .5) return ['Terbalikkan!', '#FFC93C', '#1A1B3A']; return ['Memanggang…', '#FFF7E6', '#1A1B3A']; }
function renderGrill() {
  const el = $('grill');
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;width:min(420px,100%)"><div><div class="eyebrow">KST Ikan Bakar · konsep</div><div class="tag" style="font-size:24px">Panggang Kilat</div></div><div class="row"><div class="pill" style="padding:6px 12px"><span class="coin" style="width:24px;height:24px;font-size:12px">&#10003;</span>${G.served}</div><div class="pill p2" style="background:var(--red)">${Math.ceil(G.t)}s</div></div></div>
  <div class="orders">${G.orders.slice(0, 3).map(o => `<div class="ord"><div style="width:36px;height:36px;border-radius:50%;background:${o.c[1]};color:#fff;display:flex;align-items:center;justify-content:center;font:800 14px/1 var(--display)">${o.c[0]}</div>${o.fish}<div class="pb"><i style="width:${o.pat * 100}%;background:${o.pat > .5 ? '#1FA5A0' : o.pat > .25 ? '#FFC93C' : '#E03E36'}"></i></div></div>`).join('')}</div>
  <div class="grillbox"><div class="slots">${G.slots.map((f, i) => f ? (() => { const s = state(f), top = f.down === 'a' ? f.b : f.a, bot = f.down === 'a' ? f.a : f.b; return `<button class="slot" data-i="${i}" style="border-style:solid;border-color:#5A5A6E"><svg width="120" height="52" viewBox="0 0 120 52" aria-hidden="true"><path d="M8 26 C30 2 80 2 100 26 C80 50 30 50 8 26 Z" fill="${fishColor(top)}" stroke="${fishColor(bot)}" stroke-width="4"/><path d="M100 26 L118 10 L118 42 Z" fill="${fishColor(top)}"/><circle cx="24" cy="22" r="4" fill="#1A1B3A"/>${top > .6 ? '<path d="M34 12 L42 40 M54 9 L62 43 M74 12 L82 40" stroke="rgba(60,30,10,.6)" stroke-width="3"/>' : ''}</svg><span class="st" style="background:${s[1]};color:${s[2]}">${f.name} · ${s[0]}</span></button>`; })() : `<button class="slot" data-i="${i}">+ Ikan baru</button>`).join('')}</div></div>
  <div class="small" style="text-align:center;max-width:420px">Ketik ikan untuk terbalik. Bila dua-dua belah siap, ketik untuk hidang. Jangan sampai hangus!</div>
  <button class="btn ghost" id="gQuit">Keluar</button>`;
}
function tapSlot(i) {
  const f = G.slots[i];
  if (!f) { const o = G.orders.find(o => !G.slots.some(s => s && s.name === o.fish && s.for === o)) || G.orders[0]; G.slots[i] = { name: o ? o.fish : FISH[0], a: 0, b: 0, down: 'a', for: o }; renderGrill(); return; }
  const s = state(f)[0];
  if (s.startsWith('Hangus')) { G.slots[i] = null; G.burnt++; }
  else if (s.startsWith('Siap')) {
    const oi = G.orders.findIndex(o => o.fish === f.name); const idx = oi >= 0 ? oi : 0;
    G.orders.splice(idx, 1); G.served++; G.slots[i] = null; newOrder();
  } else f.down = f.down === 'a' ? 'b' : 'a';
  renderGrill();
}
function grillLoop(now) {
  if (!G) return; const dt = Math.min(.1, (now - G.last) / 1000); G.last = now; G.t -= dt;
  G.slots.forEach(f => { if (f) f[f.down] += dt * .32; });
  G.orders.forEach(o => o.pat -= dt / 28); const before = G.orders.length; G.orders = G.orders.filter(o => o.pat > 0); while (G.orders.length < 3) newOrder();
  G.acc = (G.acc || 0) + dt; if (G.acc > .12) { G.acc = 0; renderGrill(); }
  if (G.t <= 0) return endGrill(false);
  requestAnimationFrame(grillLoop);
}
function endGrill(quit) {
  const g = G; G = null; $('grill').hidden = true; if (!g) return;
  if (quit && g.served === 0) { mode = 'city'; return; }
  const stars = g.served >= 7 ? 3 : g.served >= 4 ? 2 : g.served >= 1 ? 1 : 0, reward = g.served * 15 + stars * 20;
  S.kupang += reward; giveStamp(g.p); if (S.mission === 0) S.mission = 1; save(); updateHUD();
  const star = on => `<svg width="${on ? 64 : 50}" height="${on ? 64 : 50}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" fill="${on ? '#FFC93C' : '#33356B'}" stroke="${on ? '#C8871B' : '#4A4C8A'}" stroke-width="1.2"/></svg>`;
  $('result').innerHTML = `<div class="stars">${star(stars >= 1)}${star(stars >= 2)}${star(stars >= 3)}</div>
    <div style="font:800 56px/1 var(--display);color:var(--gold);text-shadow:0 4px 0 var(--red-d)">${stars >= 2 ? 'Mantap!' : stars === 1 ? 'Boleh la!' : 'Cuba lagi!'}</div>
    <div class="small">Panggang Kilat · ${g.served} ikan dihidang · ${g.burnt} hangus</div>
    <div class="pill" style="font-size:24px;padding:8px 16px 8px 8px"><span class="coin">K</span>+${reward} Kupang</div>
    ${stars >= 2 ? `<div style="background:var(--sand);color:var(--ink);border-radius:20px;padding:12px 16px;display:flex;gap:12px;align-items:center;max-width:360px;text-align:left"><div style="width:52px;height:52px;border-radius:14px;background:var(--red);color:var(--cream);display:flex;align-items:center;justify-content:center;font:800 15px/1 var(--display);flex:none">BAUCAR</div><div><div style="font:800 16px/1.2 var(--display)">Baucar air percuma di KST Ikan Bakar</div><div style="font:700 12px/1.3 var(--body);color:#5A4E6E">Contoh baucar · tebus di kaunter sebenar</div></div></div>` : ''}
    <div class="col"><button class="btn" id="rCont">Sambung merayap</button><button class="btn ghost" id="rAgain">Main lagi</button></div>`;
  $('result').hidden = false;
  $('rCont').onclick = () => { $('result').hidden = true; mode = 'city'; };
  $('rAgain').onclick = () => { $('result').hidden = true; startGrill(g.p); };
}

/* ================= loop ================= */
const clock = new THREE.Clock(); let time = 0;
const tmpV = new THREE.Vector3();
function collide(x, z) {
  const r = 1.1;
  if (x < -95 || x > 95 || z < -72 || z > 96) return true;
  const onBridge = Math.abs(z + 8) < 4.5;
  if (!onBridge && Math.abs(x - riverX(z)) < 9.5) return true;
  for (const c of colliders) if (x > c[0] - r && x < c[1] + r && z > c[2] - r && z < c[3] + r) return true;
  return false;
}
function tick() {
  const dt = Math.min(.05, clock.getDelta()); time += dt;
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').hidden = true; }
  const d = new Date(); $('clock').textContent = d.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' });
  const inCity = mode === 'city' || (mode === 'ui' && !$('hud').hidden); if (inCity) renderCity(dt); else renderState(dt);
  requestAnimationFrame(tick);
}
function renderState(dt) {
  // waves
  const p = seaGeo.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = seaBase[i + 1] + Math.sin(seaBase[i] * .7 + time * 1.4) * .05 + Math.cos(seaBase[i + 2] * .6 + time) * .05;
  seaGeo.attributes.position.needsUpdate = true;
  clouds.forEach(c => { c.position.x += Math.sin(time * .2 + c.userData.ph) * .002; c.position.y = 1 + Math.sin(time + c.userData.ph) * .08; });
  ring.scale.setScalar(1 + Math.sin(time * 3) * .12); beam.material.opacity = .12 + Math.sin(time * 2) * .05;
  stateOrbit += dt * (mode === 'title' ? .12 : .04);
  const asp = W / H, dist = asp < 1 ? 17 / asp : 24;
  const base = new THREE.Vector3(Math.sin(stateOrbit * .5) * 1.5, dist * .9, dist * .44);
  if (stateZooming) {
    stateZoomT += dt / 1.6; const t = Math.min(1, stateZoomT), e = t * t * (3 - 2 * t);
    const to = new THREE.Vector3(kbPos.x, 2.2, kbPos.z + 2.4);
    stateCam.position.copy(base.add(stateTarget)).lerp(to, e);
    tmpV.copy(stateTarget).lerp(kbPos, e); stateCam.lookAt(tmpV);
    if (t >= 1 && stateZooming) { stateZooming = false; fade(goCity); }
  } else { stateCam.position.copy(base).add(stateTarget); stateCam.lookAt(stateTarget); }
  renderer.render(stateScene, stateCam);
  if (mode === 'state') stateLabels.forEach(l => placeLabel(l.el, l.pos, stateCam));
}
/* ---------------- quests: rewards & bag ---------------- */
function completeMission(m) {
  const r = m.reward || {};
  if (r.kupang) S.kupang += r.kupang;
  if (r.bag && !S.bag) S.bag = true;
  if (r.item && !S.items.includes(r.item)) S.items.push(r.item);
  S.mission++; save(); updateHUD();
  if (r.bag) { toast('Beg Merayap percuma! Inventori dibuka.'); setTimeout(openBag, 900); }
  else toast('Quest selesai' + (r.item && S.bag ? ' · ' + r.item + ' masuk beg' : '') + '. Seterusnya: ' + MISSIONS[S.mission].t);
}
const BAG_SLOTS = 8;
function openBag() {
  const was = mode; mode = 'ui';
  const cells = Array.from({ length: BAG_SLOTS }, (_, i) => S.items[i] ? `<div class="bslot on"><b>${S.items[i]}</b></div>` : `<div class="bslot"></div>`).join('');
  $('bag').innerHTML = S.bag
    ? `<div class="eyebrow">Inventori</div><div class="tag" style="font-size:32px">Beg Merayap</div><div class="bslots">${cells}</div><div class="small">Barang dalam game sahaja · tiada nilai tunai</div><button class="btn" id="bagClose">Tutup</button>`
    : `<div class="eyebrow">Inventori</div><div class="tag" style="font-size:30px">Beg berkunci</div><div class="small">Siapkan Main quest 1 di Pasar Siti Khadijah untuk dapat Beg Merayap percuma.</div><button class="btn" id="bagClose">OK</button>`;
  $('bag').hidden = false; $('bagClose').onclick = () => { $('bag').hidden = true; mode = was === 'ui' ? 'city' : was; };
}

/* ---------------- minimap ---------------- */
const mini = $('miniC'), mctx = mini.getContext('2d');
const MB = { x0: -96, x1: 96, z0: -80, z1: 100 };
let miniOpen = false, frameN = 0;
try { miniOpen = localStorage.getItem('merayap_mini') === '1'; } catch (e) {}
function setMini(open) {
  miniOpen = open; $('mini').hidden = !open; $('mapBtn').classList.toggle('on', open);
  try { localStorage.setItem('merayap_mini', open ? '1' : '0'); } catch (e) {}
  if (open) drawMini();
}
$('mapBtn').onclick = () => setMini(!miniOpen);
$('bagBtn').onclick = openBag;
$('miniX').onclick = () => setMini(false);
const mx2 = x => (x - MB.x0) / (MB.x1 - MB.x0) * mini.width, mz2 = z => (z - MB.z0) / (MB.z1 - MB.z0) * mini.height;
const KIND = { v: '#E03E36', l: '#FFC93C', a: '#1FA5A0' };
function drawMini() {
  const c = mctx, w = mini.width, h = mini.height;
  c.fillStyle = '#7FB069'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#3FA9C4'; c.lineWidth = w * .07; c.beginPath();
  for (let z = MB.z0; z <= MB.z1; z += 6) { const px = mx2(riverX(z)), pz = mz2(z); z === MB.z0 ? c.moveTo(px, pz) : c.lineTo(px, pz); } c.stroke();
  c.strokeStyle = '#E9E4F2'; c.lineWidth = w * .022;
  HZ.forEach(z => { c.beginPath(); c.moveTo(mx2(-48), mz2(z)); c.lineTo(mx2(92), mz2(z)); c.stroke(); });
  VX.forEach(x => { c.beginPath(); c.moveTo(mx2(x), mz2(-72)); c.lineTo(mx2(x), mz2(96)); c.stroke(); });
  const m = MISSIONS[Math.min(S.mission, MISSIONS.length - 1)], tgtName = S.wp || m.target;
  POIS.forEach(p => {
    const px = mx2(p.at[0]), pz = mz2(p.at[1]), got = S.stamps.includes(p.stamp);
    if (p.name === tgtName) { c.strokeStyle = '#FFF7E6'; c.lineWidth = 3; c.beginPath(); c.arc(px, pz, w * .055 + Math.sin(time * 5) * 2, 0, 7); c.stroke(); }
    c.fillStyle = KIND[p.kind] || '#FFF'; c.beginPath(); c.arc(px, pz, w * .03, 0, 7); c.fill();
    c.lineWidth = 2; c.strokeStyle = got ? '#FFF7E6' : '#1A1B3A'; c.stroke();
  });
  const px = mx2(player.position.x), pz = mz2(player.position.z), a = player.rotation.y;
  c.save(); c.translate(px, pz); c.rotate(-a); c.fillStyle = '#FFF7E6'; c.strokeStyle = '#1A1B3A'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -w * .05); c.lineTo(w * .035, w * .035); c.lineTo(-w * .035, w * .035); c.closePath(); c.fill(); c.stroke(); c.restore();
  const t = POIS.find(p => p.name === tgtName);
  $('miniT').textContent = t ? (S.wp ? 'Navigasi: ' : 'Misi: ') + t.name : 'Ketik tempat untuk navigasi';
}
mini.addEventListener('pointerdown', e => {
  e.stopPropagation();
  const r = mini.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
  const wx = MB.x0 + u * (MB.x1 - MB.x0), wz = MB.z0 + v * (MB.z1 - MB.z0);
  let best = null, bd = 18; POIS.forEach(p => { const d = Math.hypot(p.at[0] - wx, p.at[1] - wz); if (d < bd) { bd = d; best = p; } });
  if (!best) return;
  S.wp = S.wp === best.name ? null : best.name; save(); updateHUD();
  toast(S.wp ? 'Navigasi ke ' + best.name + ': ikut penanda kuning' : 'Navigasi dibatalkan, kembali ke misi');
  drawMini();
});

function renderCity(dt) {
  // movement
  if (mode === 'city') {
    let mx = jdx, mz = jdy;
    if (keys['w'] || keys['arrowup']) mz -= 1; if (keys['s'] || keys['arrowdown']) mz += 1; if (keys['a'] || keys['arrowleft']) mx -= 1; if (keys['d'] || keys['arrowright']) mx += 1;
    const l = Math.hypot(mx, mz);
    if (l > .1) {
      const sp = 16 * Math.min(1, l) * dt; mx /= Math.max(1, l); mz /= Math.max(1, l);
      const nx = player.position.x + mx * sp, nz = player.position.z + mz * sp;
      if (!collide(nx, player.position.z)) player.position.x = nx; if (!collide(player.position.x, nz)) player.position.z = nz;
      const target = Math.atan2(-mx, -mz); let dr = target - player.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); player.rotation.y += dr * Math.min(1, dt * 12);
      const s = Math.sin(time * 12) * .6; player.userData.legs[0].rotation.x = s; player.userData.legs[1].rotation.x = -s; player.children[2].position.y = 2.5 + Math.abs(Math.sin(time * 12)) * .12;
    } else if (player.userData.legs) { player.userData.legs[0].rotation.x *= .8; player.userData.legs[1].rotation.x *= .8; }
  }
  playerRing.position.set(player.position.x, .18, player.position.z); playerRing.material.opacity = .55 + Math.sin(time * 4) * .25;
  // camera
  // portrait: high and far so more of the street fits; landscape: lower and closer, looking ahead
  const land = W > H * 1.2;
  const off = land ? camOffL.set(0, 22, 27).multiplyScalar(zoom) : camOffP.set(0, 36, 30).multiplyScalar(zoom * (H > W ? 1.55 : 1));
  tmpV.copy(player.position).add(off); cityCam.position.lerp(tmpV, Math.min(1, dt * 5)); cityCam.lookAt(player.position.x, 2, player.position.z - (land ? 7 : 2));
  if (miniOpen && (frameN++ & 1) === 0) drawMini();
  sun.position.set(player.position.x - 40, 80, player.position.z + 30); sun.target.position.copy(player.position);
  // ambient life
  const sp = cSeaGeo.attributes.position.array; for (let i = 0; i < sp.length; i += 3) sp[i + 1] = cSeaBase[i + 1] + Math.sin(cSeaBase[i] * .08 + time * 1.3) * .35; cSeaGeo.attributes.position.needsUpdate = true;
  boats.forEach(b => { const u = b.userData; u.z += u.sp * u.dir * dt; if (u.z > 110) u.dir = -1; if (u.z < -70) u.dir = 1; b.position.set(riverX(u.z) + u.off, .5 + Math.sin(time * 2 + u.z) * .12, u.z); b.rotation.y = u.dir > 0 ? Math.PI : 0; });
  cars.forEach(c => { const u = c.userData; u.t += u.sp * u.dir * dt / 140; if (u.t > 1) u.t -= 1; if (u.t < 0) u.t += 1; const a = -48 + u.t * 140; if (u.horiz) { c.position.set(a, 0, u.lane); c.rotation.y = u.dir > 0 ? 0 : Math.PI; } else { c.position.set(u.lane, 0, -72 + u.t * 168); c.rotation.y = u.dir > 0 ? -Math.PI / 2 : Math.PI / 2; } });
  npcs.forEach(n => { const u = n.userData; u.a += u.sp * u.dir * dt; if (u.a > 90) u.dir = -1; if (u.a < -45) u.dir = 1; if (u.horiz) n.position.set(u.a, Math.abs(Math.sin(time * 8 + u.ph)) * .15, u.line); else n.position.set(u.line, Math.abs(Math.sin(time * 8 + u.ph)) * .15, u.a); n.rotation.y = u.horiz ? (u.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : (u.dir > 0 ? Math.PI : 0); });
  karts.forEach(k => { const u = k.userData; u.t += dt * u.sp; const a = u.t; k.position.set(u.x + Math.cos(a) * 13.1, 0, u.z + Math.sin(a) * 10.5); k.rotation.y = -a - Math.PI / 2; });
  smoke.forEach(s => { s.userData.t = (s.userData.t + dt * .35) % 1; const t = s.userData.t; s.position.set(-37.5 + Math.sin(t * 9) * .6, 2.4 + t * 7, 16 + Math.cos(t * 7) * .6); s.scale.setScalar(.5 + t * 1.4); s.material.opacity = .55 * (1 - t); });
  // POIs: proximity, stamps, labels
  let best = null, bd = 1e9;
  POIS.forEach(p => { const dx = player.position.x - p.at[0], dz = player.position.z - p.at[1], dd = Math.hypot(dx, dz); if (dd < p.r * .6 && dd < bd) { bd = dd; best = p; } if (dd < p.r * .6 && mode === 'city') giveStamp(p); });
  nearPOI = mode === 'city' ? best : null;
  $('prompt').hidden = !nearPOI; if (nearPOI) $('enterBtn').textContent = (nearPOI.kind === 'v' ? 'Masuk ' : 'Lihat ') + nearPOI.name;
  cityLabels.forEach(l => placeLabel(l.el, l.p.pos, cityCam, 150));
  // mission marker
  const m = MISSIONS[Math.min(S.mission, MISSIONS.length - 1)]; const mt = m.target && POIS.find(p => p.name === m.target);
  const wpP = S.wp && POIS.find(p => p.name === S.wp); const tgt = wpP || mt;
  if (wpP && Math.hypot(player.position.x - wpP.at[0], player.position.z - wpP.at[1]) < wpP.r * .6) { toast('Sampai: ' + wpP.name); S.wp = null; save(); updateHUD(); }
  if (tgt) {
    marker.visible = true; marker.position.set(tgt.pos.x, tgt.pos.y + 4 + Math.sin(time * 3) * .8, tgt.pos.z); marker.rotation.y = time * 2;
    const dist = Math.hypot(player.position.x - tgt.at[0], player.position.z - tgt.at[1]); $('mD').textContent = Math.round(dist * 4) + ' m';
    if (!wpP && dist < tgt.r * .6 && S.mission > 0 && S.mission < MISSIONS.length - 1 && m.target === tgt.name) completeMission(m);
  } else { marker.visible = false; $('mD').textContent = S.stamps.length + '/' + POIS.length; }
  renderer.render(city, cityCam);
}
window.addEventListener('resize', resize); resize();
cityCam.position.set(0, 60, 60);
updateHUD();
requestAnimationFrame(tick);
if (import.meta.env.DEV) window.__mk = { S, POIS, player, goCity, goState, enterCity, startGrill, openSheet, spawn, buildPlayer, get mode() { return mode; } };

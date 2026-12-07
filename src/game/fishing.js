// Fishing minigame, portrait only. First-person view from the bank: the camera looks out over the water, the fish swim
// under the surface as real 3D models and can be seen (clear in the tali air, murky in the sungai, deep in the sea).
// Loop (inspired by Fishing Clash and Zelda-style fishing, adapted to Merayap):
//  1. AIM: touch the water where you want the bait, release to cast. The wind pushes the cast and the float, so aim upwind.
//  2. WAIT: a fish you can see swims over, nibbles (float dips), then takes the bait. Strike too early and it bolts.
//  3. STRIKE: tap (or flick the phone) the moment the float plunges.
//  4. FIGHT: hold the screen to reel; the fish runs left or right, so slide your finger (or tilt the phone) the OPPOSITE
//     way to keep the line tension in the green. Wind gusts spike the tension.
// Bites buzz the phone where the browser allows it (Android); iOS has no vibration so the screen also flashes and shakes.
import { t as T_ } from '../lib/i18n';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { sfx } from './sfx.js';
import { buildPayaScene } from './payascene.js';
import { ZONES, RODS, speciesOf, pickFish as pickZoneFish, baitLikes, daypart, SEASONS } from './fishdata.js';
import { buildFish, preloadFish } from './fishmodels.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };

// ---- per zone look and difficulty
const ZC = {
  tali: { sky: ['#7EC8F0', '#EAF6E8'], tint: '#3F9E86', clear: .3, depth: 1.3, bed: '#8C7A52', fishN: 9, windMax: 2.2, current: 0, chop: 1, vis: 1, maxZ: -12, yRange: [-.3, -.95], label: 'Air jernih · angin lemah' },
  sungai: { sky: ['#FF9E5E', '#FFE3B0'], tint: '#6E8450', clear: .78, depth: 3.4, bed: '#4A4030', fishN: 8, windMax: 4.2, current: .28, chop: 1.6, vis: .8, maxZ: -14, yRange: [-.5, -2.6], label: 'Air keruh · arus dan angin' },
  paya: { sky: ['#9CC9A0', '#E6EBC8'], tint: '#4E6A3A', clear: .86, depth: 1.1, bed: '#4A4A2A', fishN: 9, windMax: 1.4, current: 0, chop: .5, vis: .55, maxZ: -11, yRange: [-.25, -.8], label: 'Air tenang berlumpur · rumpai' },
  laut: { sky: ['#F28E6A', '#FFE6B0'], tint: '#1F86B2', clear: .42, depth: 7, bed: '#2D6F7F', fishN: 8, windMax: 7, current: .18, chop: 3.2, vis: .9, maxZ: -16, yRange: [-1, -5], label: 'Air dalam · ombak dan angin kuat' },
  dalam: { sky: ['#5A7FA8', '#E8D2B0'], tint: '#124C78', clear: .4, depth: 11, bed: '#14405E', fishN: 8, windMax: 8.5, current: .22, chop: 4, vis: .85, maxZ: -17, yRange: [-1.5, -8], label: 'Laut dalam · ombak besar dari bot' },
};
const VIS = 1.35; // fish are drawn a little larger than life so they read on a phone
const WINDNAME = ['Tenang', 'Lemah', 'Sederhana', 'Kuat', 'Sangat kuat'];

function skyTexture(c0, c1) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, c0); gr.addColorStop(.55, c1); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function softTexture(draw, w = 128, h = 64) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function bedTexture(color) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${.03 + Math.random() * .09})`; const r = 2 + Math.random() * 9; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, r, r * .7, Math.random() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); return t;
}

// ---- water surface: see-through near the viewer, reflective far away (fresnel), ripple rings, sun glint, wave chop
const WATER_V = `uniform float uTime; uniform float uChop; varying vec3 vW;
void main(){ vec3 p = position; vec4 w = modelMatrix * vec4(p,1.0); w.y += (sin(w.x*.8+uTime*1.3)+sin(w.z*1.1+uTime*1.7))*.02*uChop; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const WATER_F = `uniform float uTime; uniform float uChop; uniform vec3 uTint; uniform vec3 uSky; uniform vec3 uFog; uniform float uClear; uniform vec3 uSun; uniform vec3 uRip[5]; varying vec3 vW;
void main(){
  vec3 V = normalize(cameraPosition - vW); vec2 p = vW.xz; float t = uTime;
  float nx = sin(p.x*2.1+t*1.2)+sin(p.y*1.3-t*.9)+sin((p.x+p.y)*3.7+t*1.9)*.5;
  float nz = sin(p.y*2.4+t*1.1)+sin(p.x*1.7+t*.8)+sin((p.x-p.y)*3.1-t*1.7)*.5;
  vec3 N = normalize(vec3(nx*.03*uChop, 1.0, nz*.03*uChop));
  float f = pow(1.0 - max(dot(N,V),0.0), 3.0);
  vec3 col = mix(uTint, uSky, f*.9);
  vec3 R = reflect(-V,N); col += pow(max(dot(R, normalize(uSun)),0.0), 120.0) * 1.4;
  float ring = 0.0;
  for(int i=0;i<5;i++){ float age = uRip[i].z; if(age>=0.0){ float d = length(p - uRip[i].xy); float rr = age*1.4 + .05; ring += smoothstep(.09,.0,abs(d-rr)) * max(0.0,1.0-age/1.6); } }
  col += ring*.5;
  float a = mix(uClear, 1.0, f) + ring*.25;
  float dist = length(cameraPosition - vW); float fg = smoothstep(26.0, 80.0, dist);
  col = mix(col, uFog, fg); a = mix(a, 1.0, fg);
  gl_FragColor = vec4(col, clamp(a,0.0,1.0));
}`;

// thin tube between points (fishing line), rebuilt each frame without allocating
function makeLine(n, r, color, opacity = 1) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 4 * 3), idx = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, c = (i + 1) * 4 + k, d = (i + 1) * 4 + (k + 1) % 4; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity })); m.frustumCulled = false;
  const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  m.setPoints = pts => {
    for (let i = 0; i <= n; i++) {
      const p = pts[i], q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)]; T.subVectors(q, o); if (T.lengthSq() < 1e-8) T.set(0, 0, -1); T.normalize();
      S.crossVectors(T, up); if (S.lengthSq() < 1e-6) S.set(1, 0, 0); S.normalize(); U.crossVectors(S, T);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, cx = Math.cos(a) * r, cy = Math.sin(a) * r; const o3 = (i * 4 + k) * 3; pos[o3] = p.x + S.x * cx + U.x * cy; pos[o3 + 1] = p.y + S.y * cx + U.y * cy; pos[o3 + 2] = p.z + S.z * cx + U.z * cy; }
    }
    g.attributes.position.needsUpdate = true;
  };
  return m;
}

/** opts: { need, have, firstCatch, onCatch(fish), onDone(), onClose(), title, storedCatch, zone, rod, bait(), onCast(baitId), cycleBait(), baitLabel() } */
export function startFishing(opts) {
  if (opts.need && opts.have >= opts.need) { opts.onDone?.(); return; }
  preloadFish();
  const zoneName = ZONES[opts.zone] ? opts.zone : 'Sungai Kelantan', rod = opts.rod || RODS.lama, ZID = ZONES[zoneName].id, ZCFG = { ...ZC[ZID], ...(opts.spot && opts.spot.look) }, SEA = ZID === 'laut' || ZID === 'dalam', ctxNow = () => (opts.ctx ? opts.ctx() : null);

  // ---------- DOM overlay
  const root = document.createElement('div'); root.id = 'fishing'; root.className = 'f3d';
  root.innerHTML = `<canvas class="friver"></canvas><div class="fh"><div class="fcount" id="fCount"></div><button class="fx" id="fClose" aria-label="Tutup">&times;</button></div>
    <div class="fwind" id="fWind"><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><g id="fWArrow"><path d="M20 4 L30 24 L22 21 L22 36 L18 36 L18 21 L10 24 Z" fill="#FFF7E6"/></g></svg><div><small>ANGIN</small><b id="fWTxt"></b></div></div>
    <div class="fsteer" id="fSteer" hidden><span id="fRun">◀ ▶</span><div class="fsb"><i id="fSteerDot"></i></div><small>Seret jari ke arah <b>lawan</b> ikan</small></div>
    <div class="fshade"></div><div class="fmsg" id="fMsg" aria-live="polite"></div><div class="fbtns"><button class="btn" id="fAct" style="height:56px;font-size:19px"></button><button class="linkbtn fmotion" id="fMotion" hidden>Guna gerakan telefon</button></div>
    <div class="frev" id="fRev" hidden></div><div class="fcard" id="fCard" hidden></div><div class="fland" id="fLand"><div><b>Pusing telefon tegak</b><span>Memancing hanya boleh dimainkan dalam posisi menegak.</span></div></div>`;
  document.body.appendChild(root);
  const $ = id => root.querySelector('#' + id), cv = root.querySelector('canvas');
  const msg = s => { $('fMsg').innerHTML = s; }, act = (label, fn) => { const b = $('fAct'); b.hidden = !label; b.textContent = label || ''; b.onclick = fn || null; };
  let have = opts.have || 0; const envLine = () => { const c = ctxNow(); return c ? `${daypart(c.hour)} · ${SEASONS[c.season].n}` : ''; };
  const count = () => { $('fCount').innerHTML = `${opts.title || 'Ikan'} ${have}/${opts.need || '∞'}${envLine() ? `<small style="display:block;font:700 11px/1.2 var(--body);opacity:.85">${envLine()}</small>` : ''}`; }; count();
  const first = () => opts.firstCatch && have === 0;

  // ---------- three.js
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 200);
  let W = 1, H = 1;
  const size = () => { W = window.innerWidth; H = window.innerHeight; const pr = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); cv.style.width = W + 'px'; cv.style.height = H + 'px'; camera.aspect = W / H; camera.fov = W / H < .75 ? 62 : 50; camera.updateProjectionMatrix(); $('fLand').style.display = W > H * 1.05 ? 'flex' : 'none'; };
  const CAM = new THREE.Vector3(0, 1.75, .8), PITCH = -.40; camera.position.copy(CAM); camera.rotation.set(PITCH, 0, 0, 'YXZ'); scene.add(camera);
  let nightFx = null;
  const _hr = ctxNow() ? ctxNow().hour : 12, NIGHTF = _hr >= 19.5 || _hr < 6.5; // real Malaysia time decides the sky
  if (NIGHTF) { ZCFG.sky = ['#070C26', '#26335E']; ZCFG.tint = '#' + new THREE.Color(ZCFG.tint).multiplyScalar(.55).getHexString(); }
  scene.background = skyTexture(ZCFG.sky[0], ZCFG.sky[1]); scene.fog = new THREE.Fog(new THREE.Color(ZCFG.sky[1]).getHex(), 40, 120);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#6B7A8A', 1.5)); const sun = new THREE.DirectionalLight('#FFF3D8', 2.2); sun.position.set(-6, 10, -8); scene.add(sun);
  const FOG = new THREE.Color(ZCFG.sky[1]);
  if (NIGHTF) { // night look: dim lights, stars, moon, floating lanterns
    scene.children.forEach(o => { if (o.isHemisphereLight) { o.intensity = .55; o.color.set('#8FA4E0'); } });
    sun.color.set('#9DB4FF'); sun.intensity = .7;
    const sg = new THREE.BufferGeometry(), N = 260, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, e = .12 + Math.random() * .9, r = 150; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r * .8 + 6; pos[i * 3 + 2] = -Math.abs(Math.sin(a)) * Math.cos(e) * r - 20; }
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#FFFFFF', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .85, depthWrite: false })); stars.renderOrder = -1; scene.add(stars);
    const glowT = softTexture((c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,248,214,1)'); gr.addColorStop(.18, 'rgba(255,240,190,.9)'); gr.addColorStop(.22, 'rgba(255,236,170,.35)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, 128, 128);
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, fog: false, depthWrite: false, transparent: true })); moon.scale.set(26, 26, 1); moon.position.set(-34, 46, -120); scene.add(moon);
    sun.position.set(-34, 46, -120); // moonlight comes from the same side as the moon
    // lanterns (pelita) floating on the water: glow sprites that bob; they are lit by their own emissive look, no extra lights (cheap on low-end phones)
    const lanterns = [];
    for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: i % 3 ? '#FFC060' : '#FF8A50', blending: THREE.AdditiveBlending, fog: false, depthWrite: false, transparent: true, opacity: .9 })); const x = rnd(-6, 6), z = -rnd(6, Math.min(16, Math.abs(ZCFG.maxZ) - 2)); sp.position.set(x, .22, z); sp.scale.setScalar(2.2 + z * -.06); sp.userData = { x, z, ph: Math.random() * 6.28 }; scene.add(sp); lanterns.push(sp); }
    if (opts.lamp) { // headlamp: warm spot on the water plus a vignette so only the lit circle reads clearly
      const sl = new THREE.SpotLight('#FFE9B8', 90, 40, .55, .6, 1.2); sl.position.set(0, 1.9, .8); sl.target.position.set(0, -.3, -9); scene.add(sl, sl.target);
      const lv = document.createElement('div'); lv.id = 'fLamp'; lv.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 62% 42% at 50% 40%,rgba(255,226,150,.16) 0%,rgba(255,226,150,.05) 45%,rgba(0,0,14,.62) 100%);mix-blend-mode:normal'; cv.after(lv);
    }
    nightFx = { update(t) { lanterns.forEach(l => { const u = l.userData; l.position.y = .2 + Math.sin(t * 1.4 + u.ph) * .05; l.position.x = u.x + Math.sin(t * .3 + u.ph) * .25; l.material.opacity = .75 + Math.sin(t * 3 + u.ph * 2) * .15; }); stars.material.opacity = .75 + Math.sin(t * .9) * .1; } };
  }

  // water, bed, bank, scenery
  const waterU = { uTime: { value: 0 }, uChop: { value: ZCFG.chop }, uTint: { value: new THREE.Color(ZCFG.tint) }, uSky: { value: new THREE.Color(ZCFG.sky[1]).lerp(new THREE.Color('#9CC8E8'), .4) }, uFog: { value: FOG }, uClear: { value: ZCFG.clear }, uSun: { value: new THREE.Vector3(-.4, .5, -.8) }, uRip: { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, -1)) } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(220, 220, 90, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: waterU, vertexShader: WATER_V, fragmentShader: WATER_F, transparent: true, depthWrite: false }));
  water.position.set(0, 0, -100); water.renderOrder = 5; scene.add(water);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bedTexture(ZCFG.bed), color: new THREE.Color('#ffffff').multiplyScalar(SEA ? .55 : .8) }));
  bed.position.set(0, -ZCFG.depth, -100); scene.add(bed);
  const clouds = []; let payaS = null;
  const stuff = new THREE.Group(); scene.add(stuff); // plants, stones, bank, trees
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, flatShading: true }, o));
  { // bank: grass slope in front of the angler, with reeds
    const bank = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 14), mat('#5E9A3E')); bank.position.set(0, -.5 + .12, 7.2 - .6); stuff.add(bank);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(60, ZCFG.depth + .4, .6), mat('#7A5A38')); soil.position.set(0, -ZCFG.depth / 2 - .1, -.5); stuff.add(soil);
    const reedM = mat('#4F8A3A', { side: THREE.DoubleSide });
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, x = side * (1.2 + Math.random() * 3.2), h = .9 + Math.random() * 1.1, r = new THREE.Mesh(new THREE.PlaneGeometry(.08, h), reedM); r.position.set(x, h / 2, -.1 + Math.random() * .6); r.rotation.set(rnd(-.12, .12), rnd(-.6, .6), rnd(-.12, .12)); stuff.add(r); }
  }
  { // underwater: stones and weeds, scaled to the depth
    const sm = mat(SEA ? '#3C7F8C' : '#6B6256'), wm = mat(ZID === 'sungai' ? '#6B7A3A' : ZID === 'paya' ? '#5C8A32' : '#3F8A4A', { side: THREE.DoubleSide });
    for (let i = 0; i < 40; i++) { const s = rnd(.12, .5), st = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), sm); st.position.set(rnd(-14, 14), -ZCFG.depth + s * .3, rnd(-2, ZCFG.maxZ - 2)); st.scale.y = rnd(.5, .9); stuff.add(st); }
    for (let i = 0; i < 70; i++) { const h = rnd(.4, Math.min(1.4, ZCFG.depth * .7)), x = rnd(-13, 13), z = rnd(-2, ZCFG.maxZ - 2), pl = new THREE.Mesh(new THREE.PlaneGeometry(.12, h), wm); pl.position.set(x, -ZCFG.depth + h / 2, z); pl.rotation.set(rnd(-.15, .15), rnd(0, 3), rnd(-.2, .2)); stuff.add(pl); }
  }
  { // far shore, scenery per zone
    const g = new THREE.Group(); stuff.add(g);
    const treeGeo = new THREE.ConeGeometry(2.2, 6, 6), trunkGeo = new THREE.CylinderGeometry(.25, .35, 2, 5), tm = mat('#2F6B3A'), tr = mat('#6B4A2E');
    const nearShore = ZID === 'sungai' ? -26 : -46, n = SEA || ZID === 'paya' ? 0 : 34;
    for (let i = 0; i < n; i++) { const x = rnd(-60, 60), z = nearShore - rnd(0, 10), s = rnd(.7, 1.5), t = new THREE.Mesh(treeGeo, tm), k = new THREE.Mesh(trunkGeo, tr); t.position.set(x, 4.2 * s, z); t.scale.setScalar(s); k.position.set(x, 1 * s, z); k.scale.setScalar(s); g.add(t, k); }
    if (ZID === 'paya') { const hr = ctxNow() ? ctxNow().hour : 12; payaS = buildPayaScene(scene, { night: hr >= 19.5 || hr < 6.5 }); }
    else if (!SEA) { const land = new THREE.Mesh(new THREE.BoxGeometry(160, 1, 40), mat(ZID === 'tali' ? '#9CCB5A' : '#4E7A3A')); land.position.set(0, -.2, nearShore - 20); g.add(land); const hill = new THREE.Mesh(new THREE.SphereGeometry(40, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#4E8A5C')); hill.scale.set(2.4, .55, 1); hill.position.set(-10, 0, nearShore - 50); g.add(hill);
      const hx = ZID === 'tali' ? 14 : -16, hz = nearShore + 2, wall = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 5), mat('#EDE3C8')), roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 4), mat('#B33A2A')); wall.position.set(hx, 2, hz); roof.position.set(hx, 4.9, hz); roof.rotation.y = Math.PI / 4; g.add(wall, roof); }
    else if (ZID === 'laut') { for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(5, 1.1, 1.6), mat(['#E03E36', '#FFC93C', '#2B5A8A'][i])); b.position.set(-20 + i * 22, .3, -48 - i * 8); g.add(b); const c = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.4), mat('#FFF7E6')); c.position.set(-20 + i * 22 - .8, 1.2, -48 - i * 8); g.add(c); } }
    const cloudT = softTexture((c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, transparent: true, opacity: .9, depthWrite: false, fog: false })); sp.scale.set(rnd(26, 44), rnd(8, 12), 1); sp.position.set(rnd(-60, 60), rnd(24, 40), -90); sp.userData.v = rnd(.1, .4); g.add(sp); clouds.push(sp); }
  }

  // rod (first person), line, float, hook
  const rodRoot = new THREE.Group(); camera.add(rodRoot); rodRoot.position.set(.3, -.6, -.4);
  const rodPivot = new THREE.Group(); rodRoot.add(rodPivot);
  { const rm = new THREE.MeshStandardMaterial({ color: '#2E2218', roughness: .5 }), seg = new THREE.Mesh(new THREE.CylinderGeometry(.007, .017, 2.3, 8).translate(0, 1.15, 0), rm), grip = new THREE.Mesh(new THREE.CylinderGeometry(.024, .022, .42, 10).translate(0, .08, 0), new THREE.MeshStandardMaterial({ color: '#B8332A', roughness: .8 })), reel = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .06, 14).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#C9C2B6', metalness: .5, roughness: .4 }));
    reel.position.set(.05, .3, 0); rodPivot.add(seg, grip, reel);
    if (rod.id === 'lama') { // the first rod uses the real model (scripts/slim-rod.py); the primitive one shows until it loads
      new GLTFLoader().loadAsync(`${(import.meta.env && import.meta.env.BASE_URL) || '/'}models/props/rod.glb`).then(g => { const m = g.scene; m.scale.setScalar(1.21); m.position.set(0, .2, 0); m.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); seg.visible = grip.visible = reel.visible = false; rodPivot.add(m); }).catch(() => {});
    } }
  const tipObj = new THREE.Object3D(); tipObj.position.set(0, 2.3, 0); rodPivot.add(tipObj);
  const floatG = new THREE.Group(); { const body = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .18, 10), new THREE.MeshStandardMaterial({ color: '#FFF7E6', roughness: .5 })), top = new THREE.Mesh(new THREE.CylinderGeometry(.045, .02, .1, 10).translate(0, .14, 0), new THREE.MeshStandardMaterial({ color: '#E03E36', roughness: .5 })), stick = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .12, 5).translate(0, .26, 0), new THREE.MeshBasicMaterial({ color: '#FFD84A' })); floatG.add(body, top, stick); floatG.position.set(0, 0, -6); floatG.visible = false; scene.add(floatG); }
  const hookM = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#C9C2B6', metalness: .6, roughness: .3 })); hookM.visible = false; scene.add(hookM);
  const lineA = makeLine(20, .0045, '#FFFFFF', .95), lineB = makeLine(2, .003, '#FFFFFF', .55); scene.add(lineA, lineB); lineA.visible = lineB.visible = false;
  const reticle = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .9, depthTest: false })); reticle.renderOrder = 9; reticle.visible = false; scene.add(reticle);
  const reticleArrow = new THREE.Mesh(new THREE.ConeGeometry(.16, .5, 3).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFFFFF', depthTest: false, transparent: true, opacity: .9 })); reticleArrow.renderOrder = 9; reticleArrow.visible = false; scene.add(reticleArrow);

  // ---------- wind
  const wind = { dir: rnd(0, Math.PI * 2), str: first() ? 0 : rnd(0, ZCFG.windMax * .6), tgt: 0, t: 0 }; wind.tgt = wind.str;
  const windVec = () => new THREE.Vector3(Math.cos(wind.dir) * wind.str, 0, Math.sin(wind.dir) * wind.str);
  const windLevel = () => clamp(Math.round(wind.str / (ZCFG.windMax / 4)), 0, 4);
  function updateWind(dt) {
    wind.t -= dt; if (wind.t <= 0) { wind.t = rnd(5, 11); wind.tgt = first() ? 0 : rnd(.05, 1) * ZCFG.windMax; wind.dir += rnd(-.9, .9); }
    wind.str += (wind.tgt - wind.str) * Math.min(1, dt * .25);
    $('fWArrow').setAttribute('transform', `rotate(${Math.round(Math.atan2(Math.cos(wind.dir) , -Math.sin(wind.dir)) * 180 / Math.PI + 0)} 20 20)`);
    const ms = (wind.str * .9).toFixed(0); $('fWTxt').textContent = `${WINDNAME[windLevel()]} · ${ms} m/s`;
  }
  // The arrow shows where the wind blows ON THE SCREEN: world +x is screen right, world -z (away) is screen up.
  const fixWindArrow = () => { const ang = Math.atan2(Math.cos(wind.dir), -Math.sin(wind.dir)); $('fWArrow').setAttribute('transform', `rotate(${(ang * 180 / Math.PI).toFixed(0)} 20 20)`); };

  // ---------- fish in the water
  let spin = 0, spinV = 0; const caughtLight = new THREE.PointLight('#BFE3FF', 9, 6, 1.6); caughtLight.visible = false; scene.add(caughtLight);
  const fishes = []; let visitor = null, ripples = [], baitNow = 'cacing', power = .5;
  const bounds = () => ({ x0: -7.5, x1: 7.5, z0: -2.6, z1: ZCFG.maxZ - 1 });
  function newFish(bait, near) {
    let f = pickZoneFish(zoneName, bait, .5, ctxNow(), opts.spot);
    if (first() && f.pull > .66) { const easy = speciesOf(zoneName).find(q => q.pull <= .66) || speciesOf(zoneName)[0]; f = { ...easy, cm: easy.min + 4, value: Math.round(easy.v * .7) }; }
    const m = buildFish(f.n), b = bounds(), len = Math.max(.24, f.cm / 100 * VIS);
    const o = { f, m, len, x: rnd(b.x0, b.x1), z: rnd(b.z0 - 1, near ? -6 : b.z1), y: rnd(ZCFG.yRange[0], ZCFG.yRange[1]), hdg: rnd(0, 6.28), sp: rnd(.25, .6), wp: null, wt: 0, state: 'wander', cool: rnd(0, 3), nib: 0, nibT: 0, t: 0 };
    m.root.scale.setScalar(len); scene.add(m.root); fishes.push(o); place(o); return o;
  }
  function place(o) { o.m.root.position.set(o.x, o.y, o.z); o.m.root.rotation.y = -o.hdg; }
  const flt = { x: 0, z: -7, dip: 0, tx: 0, tz: 0 }; let target = new THREE.Vector3(0, 0, -7), aimOk = false, aimPt = new THREE.Vector3(0, 0, -8);
  function ripple(x, z) { ripples.push({ x, z, age: 0 }); if (ripples.length > 5) ripples.shift(); }

  // ---------- state machine
  let state = 'idle', t = 0, st = 0, shake = 0, flash = 0, castT = 0, biteAt = 0, fight = null, caught = null, closed = false, raf = 0, last = performance.now(), motion = false;
  function toIdle(hint) {
    state = 'idle'; st = 0; fight = null; visitor = null; floatG.visible = false; hookM.visible = false; lineA.visible = lineB.visible = true; caught = null;
    fishes.forEach(o => { if (o.state !== 'wander') { o.state = 'wander'; o.cool = rnd(2, 5); } });
    $('fSteer').hidden = true; $('fMotion').hidden = motion || typeof DeviceMotionEvent === 'undefined'; showBait();
    msg(hint || (motion ? 'Sentuh air untuk pilih tempat, <b>hayun telefon</b> untuk lontar.' : '<b>Sentuh air</b> untuk pilih tempat, lepaskan untuk lontar.' + (first() ? '<br><small>Cari ikan di bawah air, lontar umpan dekat dengannya.</small>' : '<br><small>Angin menolak lontaran, ikut anak panah putih.</small>')));
    act('Lontar', () => { aimOk = aimOk || true; cast(aimPt); });
  }
  const baitBtn = document.createElement('button'); baitBtn.className = 'linkbtn'; baitBtn.style.cssText = 'color:#FFF7E6;font-size:15px;font-weight:800;background:rgba(10,20,40,.55);border-radius:999px;padding:6px 14px'; root.querySelector('.fbtns').prepend(baitBtn); baitBtn.hidden = true;
  function showBait() { baitBtn.hidden = !(opts.cycleBait && (state === 'idle')); if (!baitBtn.hidden) baitBtn.textContent = opts.baitLabel(); }
  baitBtn.onclick = e => { e.stopPropagation(); baitBtn.textContent = opts.cycleBait(); };

  function cast(pt) {
    if (state !== 'idle') return;
    state = 'cast'; castT = 0; const dist = Math.hypot(pt.x - CAM.x, pt.z - CAM.z); power = clamp((dist - 3) / 10, 0, 1);
    const wv = windVec(); target.set(pt.x + wv.x * dist * .045, 0, clamp(pt.z + wv.z * dist * .045, ZCFG.maxZ - 3, -2.2)); target.x = clamp(target.x, -11, 11);
    baitNow = opts.bait ? opts.bait() : 'cacing'; opts.onCast?.(baitNow);
    reticle.visible = false; reticleArrow.visible = false; $('fMotion').hidden = true; baitBtn.hidden = true; sfx.cast(); buzz(30); act(null); msg('Lontar…');
    floatG.visible = true; lineA.visible = true; lineB.visible = false; hookM.visible = false;
  }
  function land() {
    state = 'wait'; st = 0; flt.x = target.x; flt.z = target.z; flt.dip = 0; ripple(flt.x, flt.z); sfx.splash();
    biteAt = 0; visitor = null; hookM.visible = true; lineB.visible = true;
    msg('Tunggu ikan makan umpan.<br><small>Float hanyut ikut angin, lontar semula kalau dah jauh dari ikan.</small>');
    act('Tarik balik', () => { retrieve(); });
  }
  function retrieve() { if (state !== 'wait') return; sfx.reel(); toIdle(); }
  function spook(o) { o.state = 'flee'; o.cool = rnd(6, 10); o.fleeT = 1.4; visitor = null; }
  function jenggoBanner(big, small) {
    if (!document.getElementById('jgCss')) { const st2 = document.createElement('style'); st2.id = 'jgCss'; st2.textContent = '@keyframes jgIn{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}25%{transform:translate(-50%,-50%) scale(1.15);opacity:1}60%{transform:translate(-50%,-50%) scale(1)}100%{transform:translate(-50%,-62%) scale(1);opacity:0}}.jg{position:absolute;left:50%;top:34%;z-index:30;pointer-events:none;text-align:center;color:#FFE27A;font:800 54px/1 var(--display,system-ui);text-shadow:0 4px 0 #1F55D6,0 0 24px rgba(31,85,214,.9);animation:jgIn 1.9s ease-out forwards}.jg small{display:block;margin-top:8px;font:700 17px/1.2 var(--body,system-ui);color:#fff;text-shadow:0 2px 6px #000}'; document.head.append(st2); }
    const el = document.createElement('div'); el.className = 'jg'; el.innerHTML = T_(big) + '<small>' + T_(small) + '</small>'; root.append(el); setTimeout(() => el.remove(), 2000);
  }
  function bite() {
    state = 'bite'; st = 0; flt.dip = 1; shake = .5; flash = 1; sfx.bite(); buzz([140, 60, 140]); ripple(flt.x, flt.z);
    if (visitor && visitor.f.n === 'Jenggo') { // the big one: stronger shake, triple ripple, a banner and a long buzz
      shake = 1.3; flash = 1.8; setTimeout(() => { try { sfx.bite(); ripple(flt.x, flt.z); } catch (e) { /* closed */ } }, 260); setTimeout(() => { try { ripple(flt.x, flt.z); } catch (e) { /* closed */ } }, 520); buzz([200, 60, 200, 60, 320]); jenggoBanner('JENGGO!', 'Sepit biru timbul di air. Sentap sekarang!');
      msg('<b class="hot">JENGGO!</b> ' + (motion ? 'Sentap telefon atau ketik Sentap' : 'Ketik Sentap sekarang!')); act('Sentap!', strike); return;
    }
    msg('<b class="hot">SAMBAR!</b> ' + (motion ? 'Sentap telefon atau ketik Sentap' : 'Ketik Sentap sekarang!')); act('Sentap!', strike);
  }
  function strike() {
    if (state === 'wait' && visitor && visitor.state === 'nibble') { msg('<b>Terlalu awal!</b> Tunggu float tenggelam.'); spook(visitor); sfx.splash(); return; }
    if (state !== 'bite') return;
    state = 'fight'; st = 0; const f = visitor.f;
    fight = { o: visitor, p: (first() ? .38 : .66) + power * .2, ten: .25, run: 0, runT: rnd(.6, 1.2), tgtRun: 0, steer: 0, holding: false, rush: false, ph: rnd(0, 6), gust: 0, gustT: rnd(2, 4), warn: false };
    visitor.state = 'hooked'; sfx.splash(); buzz(80); act(null); if (f.n === 'Jenggo') { fight.ten = .4; fight.runT = rnd(.3, .6); fight.gustT = rnd(1, 2); fight.p -= .08; jenggoBanner('Jenggo melawan!', 'Tahan skrin dan ikut arah ia lari.'); }
    msg('<b>Tahan skrin untuk karau.</b><br><small>Seret jari ke arah lawan ikan lari.</small>'); $('fSteer').hidden = false; void f;
  }
  function lose(why) {
    state = 'lost'; st = 0; const o = (fight && fight.o) || visitor; fight = null; $('fSteer').hidden = true;
    if (o) { o.state = 'flee'; o.cool = rnd(8, 14); o.fleeT = 2; visitor = null; }
    if (why === 'snap') { sfx.snap(); buzz([60, 40, 200]); }
    msg(why === 'snap' ? '<b>Tali putus!</b> Lepaskan bila meter hampir merah.' : why === 'miss' ? '<b>Terlepas!</b> Sentap sebaik float tenggelam.' : '<b>Ikan lepas!</b> Cuba lagi.');
    act('Lontar semula', () => toIdle());
  }
  function win() {
    const o = fight.o, wasNew = !!(opts.isNew && opts.isNew(o.f)), prevBest = opts.prevBest ? (opts.prevBest(o.f) || 0) : 0, isRec = !wasNew && prevBest > 0 && o.f.cm > prevBest; state = 'caught'; spin = 0; spinV = 0; st = 0; have++; count(); sfx.fish(); buzz([80, 40, 80, 40, 160]); caught = o; opts.onCatch?.(o.f); fight = null; $('fSteer').hidden = true;
    const f = o.f, c = $('fCard'); c.hidden = false; const rv = $('fRev'); rv.hidden = false; rv.className = 'frev' + (f.rare ? ' rare' : '') + (wasNew || isRec ? ' hot' : ''); caughtLight.visible = true; caughtLight.color.set(f.rare ? '#FFD36A' : '#BFE3FF');
    const gp = clamp((f.cm - f.min) / Math.max(1, f.max - f.min), 0, 1), sz = gp > .85 ? 'Sangat besar' : gp > .6 ? 'Besar' : gp > .3 ? 'Sederhana' : 'Kecil';
    c.innerHTML = `${f.n === 'Jenggo' ? '<div class="frb rare">JENGGO RAKSASA DITANGKAP!</div>' : ''}${wasNew ? '<div class="frb new">BARU DALAM BUKU IKAN</div>' : isRec ? '<div class="frb rec">REKOD PERIBADI BARU</div>' : f.rare ? '<div class="frb rare">TANGKAPAN JARANG</div>' : ''}<div class="fn" style="color:#1A1B3A">${f.n}</div><div class="fs"><b>${f.cm} cm</b> · ${sz}${prevBest && !isRec ? ` · rekod ${prevBest} cm` : ''}</div><div class="fgauge" aria-hidden="true"><i style="left:${(gp * 100).toFixed(0)}%"></i><span>${f.min}</span><span>${f.max} cm</span></div><div class="fv">${opts.storedCatch ? 'Masuk beg · jual di Pok Su' : '+' + f.value + ' Pitis'}</div>`;
    caught.fromX = o.x; caught.fromZ = o.z; caught.fromY = o.y; lineA.visible = lineB.visible = false; floatG.visible = hookM.visible = false;
    msg(''); act(opts.need && have >= opts.need ? 'Selesai' : 'Pancing lagi', afterCatch);
  }
  function afterCatch() {
    const o = caught; if (o) { scene.remove(o.m.root); fishes.splice(fishes.indexOf(o), 1); newFish(baitNow); }
    if (opts.need && have >= opts.need) { finish(true); return; }
    $('fCard').hidden = true; $('fRev').hidden = true; caughtLight.visible = false; toIdle();
  }
  function finish(ok) { if (closed) return; closed = true; cleanup(); if (ok) opts.onDone && opts.onDone(); else opts.onClose && opts.onClose(); }
  function cleanup() {
    cancelAnimationFrame(raf); window.removeEventListener('devicemotion', onMotion); window.removeEventListener('deviceorientation', onOrient); window.removeEventListener('resize', size);
    scene.traverse(o => { if (o.geometry) o.geometry.dispose?.(); }); renderer.dispose(); renderer.forceContextLoss(); root.remove();
  }
  if (import.meta.env && import.meta.env.DEV) window.__fishForce = name => { const f = pickZoneFish(zoneName, 'cacing', .5, ctxNow(), opts.spot), sp = speciesOf(zoneName).concat(speciesOf('Laut Dalam')).find(q => q.n === name) || f; const fx = { ...sp, cm: Math.round((sp.min + sp.max) * .55), value: sp.v }, o = newFish('cacing'); scene.remove(o.m.root); o.f = fx; o.m = buildFish(fx.n); o.len = .5; o.m.root.scale.setScalar(.5); scene.add(o.m.root); o.state = 'fight'; fight = { o }; win(); };
  if (import.meta.env && import.meta.env.DEV) window.__fishDbg = () => caught && ({ p: caught.m.root.position.toArray(), s: caught.m.root.scale.x, v: caught.m.root.visible, rot: caught.m.root.rotation.toArray().slice(0,3), kids: caught.m.root.children.length, par: !!caught.m.root.parent, bb: new THREE.Box3().setFromObject(caught.m.root).getSize(new THREE.Vector3()).toArray(), cam: camera.position.toArray(), st, state });
  $('fClose').onclick = () => finish(state === 'caught' && !!opts.need && have >= opts.need);

  // ---------- input
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pick(x, y) { ndc.set(x / W * 2 - 1, -(y / H) * 2 + 1); ray.setFromCamera(ndc, camera); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; p.x = clamp(p.x, -9, 9); p.z = clamp(p.z, ZCFG.maxZ, -1.8); return p; }
  let aiming = false, dragX0 = 0, pid = null;
  cv.addEventListener('pointerdown', e => {
    if (!e.isPrimary || closed) return; cv.setPointerCapture(e.pointerId); pid = e.pointerId;
    if (state === 'idle') { const p = pick(e.clientX, e.clientY); if (p) { aimPt.copy(p); aimOk = true; aiming = true; } }
    else if (state === 'bite') strike();
    else if (state === 'wait') { if (visitor && visitor.state === 'nibble') { /* a tap during nibbles is a strike too early */ strike(); } }
    else if (state === 'fight' && fight) { fight.holding = true; dragX0 = e.clientX; }
    else if (state === 'caught') { dragX0 = e.clientX; spinV = 0; }
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    if (state === 'idle' && aiming) { const p = pick(e.clientX, e.clientY); if (p) aimPt.copy(p); }
    else if (state === 'caught') { const d = (e.clientX - dragX0) / W * 6; spin += d; spinV = d * 40; dragX0 = e.clientX; }
    else if (state === 'fight' && fight && !motion) fight.steer = clamp((e.clientX - dragX0) / (W * .2), -1, 1);
  });
  const up = e => { if (e.pointerId !== pid) return; pid = null; if (state === 'idle' && aiming) { aiming = false; cast(aimPt); } if (fight) { fight.holding = false; if (!motion) fight.steer = 0; } aiming = false; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', () => { aiming = false; if (fight) fight.holding = false; });

  // phone motion (optional): flick to cast at the aimed spot, flick to strike, tilt to steer during the fight
  let gestureEnd = 0, peak = 0, lastSpike = -Infinity, tilt = 0, motionPending = false;
  const onMotion = e => {
    const lin = e.acceleration && (e.acceleration.x != null) ? e.acceleration : null, a = lin || e.accelerationIncludingGravity; if (!a) return;
    const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0), spike = lin ? mag : Math.abs(mag - 9.8), nowT = performance.now();
    if (state === 'idle') { if (!gestureEnd && spike >= 9 && nowT - lastSpike > 450) gestureEnd = nowT + 120; if (gestureEnd) peak = Math.max(peak, spike); }
    else if (state === 'bite' && spike > 14 && nowT - lastSpike > 450) { lastSpike = nowT; strike(); }
  };
  const onOrient = e => { if (e.gamma != null) tilt = clamp(e.gamma / 25, -1, 1); };
  async function enableMotion() {
    if (typeof DeviceMotionEvent === 'undefined') return false;
    try { if (DeviceMotionEvent.requestPermission) { const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') return false; } if (window.DeviceOrientationEvent?.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch (e) { return false; }
    if (closed) return false; window.addEventListener('devicemotion', onMotion); window.addEventListener('deviceorientation', onOrient); return true;
  }
  $('fMotion').onclick = async () => {
    if (motionPending || state !== 'idle') return; motionPending = true; motion = await enableMotion(); motionPending = false;
    if (closed || state !== 'idle') return; toIdle(motion ? '' : 'Gerakan telefon tak tersedia. Sentuh air untuk lontar.');
  };

  // ---------- simulation
  const tip = new THREE.Vector3(), tmp = new THREE.Vector3(), pts = Array.from({ length: 21 }, () => new THREE.Vector3()), pts2 = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  function tipWorld() { scene.updateMatrixWorld(true); return tipObj.getWorldPosition(tip); }
  const b = bounds();
  function steerFish(o, dt, tx, tz, speed) { // turn toward a point at a limited rate, then swim
    let want = Math.atan2(tz - o.z, tx - o.x), d = want - o.hdg; d = Math.atan2(Math.sin(d), Math.cos(d)); o.hdg += clamp(d, -dt * 2.6, dt * 2.6); o.x += Math.cos(o.hdg) * speed * dt; o.z += Math.sin(o.hdg) * speed * dt; }
  function updateFish(dt) {
    const wv = windVec();
    for (const o of fishes) {
      o.t += dt; o.cool -= dt; let speed = o.sp;
      if (o.state === 'hooked') continue;
      if (o.state === 'flee') { o.fleeT -= dt; speed = 1.9; const away = Math.atan2(o.z - flt.z, o.x - flt.x); steerFish(o, dt, o.x + Math.cos(away) * 5, o.z + Math.sin(away) * 5, speed); if (o.fleeT <= 0) { o.state = 'wander'; } }
      else if (o.state === 'seek' && visitor === o) { const d = Math.hypot(flt.x - o.x, flt.z - o.z); speed = .5 + Math.min(.6, d * .22); steerFish(o, dt, flt.x, flt.z, speed); if (d < .55) { o.state = 'nibble'; o.nib = first() ? 1 : (Math.random() < .55 ? 2 : 3); o.nibT = rnd(.5, 1.0); } }
      else if (o.state === 'nibble' && visitor === o) { speed = .12; o.hdg += dt * .8; o.x += (flt.x - o.x) * dt * 1.5 - Math.cos(o.hdg) * .02 * dt; o.z += (flt.z - o.z) * dt * 1.5;
        o.nibT -= dt; if (o.nibT <= 0) { if (o.nib > 0) { o.nib--; flt.dip = .55; ripple(flt.x, flt.z); buzz(25); o.nibT = rnd(.7, 1.3) * (first() ? .8 : 1); if (o.nib === 0) { o.takeT = rnd(.5, .9); } } else if (o.takeT != null) { /* handled below */ } }
        if (o.nib === 0 && o.takeT != null) { o.takeT -= dt; if (o.takeT <= 0) { o.takeT = null; const rare = o.f.rare ? .78 : 1; if (Math.random() < (first() ? 1 : .8 * rare)) bite(); else { spook(o); msg('Ikan tak jadi makan. Tunggu lagi…'); } } } }
      else { // wander, with the occasional zigzag
        if (!o.wp || Math.hypot(o.wp[0] - o.x, o.wp[1] - o.z) < .6 || (o.wt -= dt) < 0) { o.wp = [rnd(b.x0, b.x1), rnd(b.z0 - 1, b.z1)]; o.wt = rnd(5, 9); o.y = lerp(o.y, rnd(ZCFG.yRange[0], ZCFG.yRange[1]), .6); }
        steerFish(o, dt, o.wp[0] + wv.x * .05, o.wp[1], speed);
        if (ZCFG.current) o.x += ZCFG.current * dt * .35;
        if (o.x > b.x1 + 3) o.x = b.x0 - 2; if (o.x < b.x0 - 3) o.x = b.x1 + 2;
      }
      o.y += Math.sin(o.t * 1.1 + o.sp * 9) * .0025;
      place(o); o.m.update(dt, o.state === 'flee' ? 1 : speed / .9);
      // water colour tint by depth and distance (murky rivers hide far fish)
      const dist = Math.hypot(o.x - CAM.x, o.z - CAM.z), k = clamp(-o.y / (ZCFG.depth * 1.15) * .55 + dist / (22 * ZCFG.vis) * .55, 0, .95), wc = tintCol.set(ZCFG.tint).lerp(white, .15);
      o.m.tint(fishTint.copy(white).lerp(wc, k));
    }
    // lure: with bait in the water, a fish that can see it swims over
    if (state === 'wait' && !visitor) {
      let best = null, bd = 1e9;
      for (const o of fishes) { if (o.state !== 'wander' || o.cool > 0) continue; const f = o.f; let R = 3.2 * ZCFG.vis * (1 - wind.str * .035); if (baitLikes(f, baitNow) || (baitNow === 'anak' && f.rare)) R *= 1.7; if (first()) R *= 2.2;
        const d = Math.hypot(o.x - flt.x, o.z - flt.z); if (d < R && d < bd) { bd = d; best = o; } }
      if (best && Math.random() < dtSafe * 1.2) { best.state = 'seek'; visitor = best; }
      else if (st > 7 && !best) { // nothing close: after a while the nearest fish drifts over anyway
        let n = null, nd = 1e9; for (const o of fishes) { if (o.state !== 'wander' || o.cool > 0) continue; const d = Math.hypot(o.x - flt.x, o.z - flt.z); if (d < nd) { nd = d; n = o; } }
        if (n && nd < 9 && Math.random() < dtSafe * .25) { n.state = 'seek'; visitor = n; } }
    }
  }
  const white = new THREE.Color('#ffffff'), tintCol = new THREE.Color(), fishTint = new THREE.Color(); let dtSafe = .016;

  function update(dt) {
    if (W > H * 1.05) return; // paused in landscape
    dtSafe = dt; t += dt; st += dt; shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * 2);
    waterU.uTime.value = t; updateWind(dt); fixWindArrow();
    if (payaS) payaS.update(dt, t);
    if (nightFx) nightFx.update(t);
    for (const c of clouds) { c.position.x += (wind.str * .05 + c.userData.v) * dt; if (c.position.x > 70) c.position.x = -70; }
    ripples.forEach(r => r.age += dt); ripples = ripples.filter(r => r.age < 1.7);
    waterU.uRip.value.forEach((v, i) => { const r = ripples[i]; if (r) v.set(r.x, r.z, r.age); else v.set(0, 0, -1); });
    if (gestureEnd && performance.now() >= gestureEnd) { lastSpike = performance.now(); gestureEnd = 0; peak = 0; if (state === 'idle') cast(aimPt); }
    updateFish(dt);
    tipWorld();
    // rod animation
    let swing = state === 'cast' ? Math.sin(clamp(castT * 1.5, 0, 1) * Math.PI) : 0, bend = 0;
    if (state === 'fight' && fight) bend = .08 + fight.ten * .12 + Math.sin(t * 25) * .01 * fight.ten;
    rodPivot.rotation.x = -1.12 + (state === 'cast' ? (castT < .35 ? -.45 * (castT / .35) : -.45 + 1.1 * Math.min(1, (castT - .35) / .3)) : 0) + bend * -.25; rodPivot.rotation.z = fight ? -fight.steer * .12 : 0; void swing;
    tipWorld();
    // state specifics
    if (state === 'idle') {
      const show = aimOk; reticle.visible = show; reticleArrow.visible = show && wind.str > .3; if (show) { reticle.position.set(aimPt.x, .03, aimPt.z); reticle.scale.setScalar(1 + Math.sin(t * 4) * .06); const wv = windVec(), L = Math.hypot(wv.x, wv.z); reticleArrow.position.set(aimPt.x + wv.x / (L || 1) * .9, .05, aimPt.z + wv.z / (L || 1) * .9); reticleArrow.rotation.y = Math.atan2(wv.x, wv.z) + Math.PI; reticleArrow.scale.set(.6 + wind.str * .12, 1, .6 + wind.str * .25); }
      floatG.visible = false; lineA.visible = false; lineB.visible = false; hookM.visible = false;
      if (!aimOk) { aimPt.set(0, 0, -8); }
    } else if (state === 'cast') {
      castT += dt / .95; const k = clamp(castT, 0, 1); lineA.visible = true;
      floatG.visible = castT > .3; const kk = clamp((castT - .3) / .7, 0, 1);
      floatG.position.set(lerp(tip.x, target.x, kk), lerp(tip.y, 0, kk) + Math.sin(kk * Math.PI) * 2.4 * (1 + power), lerp(tip.z, target.z, kk)); floatG.rotation.set(0, 0, 0);
      if (k >= 1) land();
    } else if (state === 'wait' || state === 'bite') {
      const wv = windVec(); flt.x += (wv.x * .045 + ZCFG.current * .25) * dt; flt.z += wv.z * .045 * dt * .6; flt.x = clamp(flt.x, -11, 11); flt.z = clamp(flt.z, ZCFG.maxZ - 3, -2);
      flt.dip = Math.max(0, flt.dip - dt * (state === 'bite' ? .15 : 2));
      const chop = Math.sin(t * 2.2) * .015 * (1 + wind.str * .35) + Math.sin(t * 5.3) * .006 * wind.str;
      const dip = state === 'bite' ? (.12 + (.5 + Math.sin(t * 22) * .08) * flt.dip) : flt.dip * .12;
      floatG.position.set(flt.x + (state === 'bite' ? Math.sin(t * 40) * .02 : 0), -dip + chop + .05, flt.z); hookM.position.set(flt.x, -(Math.min(ZCFG.depth * .55, 1.1 + power * .4)), flt.z);
      if (state === 'bite' && st > (first() ? 2.7 : 1.3)) lose('miss');
    } else if (state === 'fight' && fight) {
      const f = fight, o = f.o, fish = o.f, pull = fish.pull; f.runT -= dt; if (f.runT <= 0) { f.rush = !f.rush; f.runT = f.rush ? rnd(.8, 1.7) : rnd(.9, 2); f.tgtRun = f.rush ? (Math.random() < .5 ? -1 : 1) * rnd(.6, 1) : rnd(-.25, .25); if (f.rush) buzz(60); }
      f.run += (f.tgtRun - f.run) * Math.min(1, dt * 3.5); if (motion) f.steer += (tilt - f.steer) * Math.min(1, dt * 8);
      f.gustT -= dt; f.gust = Math.max(0, f.gust - dt * 2); if (f.gustT <= 0) { f.gustT = rnd(2.5, 5); if (wind.str > ZCFG.windMax * .35 && !first() && Math.random() < .8) { f.gust = rnd(.3, .6) * (wind.str / ZCFG.windMax + .4); msg('<b class="hot">Tiupan angin!</b> Tali tegang.'); buzz(40); } }
      const side = Math.abs(f.run + f.steer) * .5 * (f.rush ? 1 : .35); // pulling sideways while the rod points the wrong way
      const rt = rod.tension * (first() ? .68 : 1);
      if (f.holding) { f.ten += (.12 * pull + side * .45 * pull * 1.6 + (f.rush ? .1 * pull : 0)) * rt * dt; const safe = f.ten < .78; f.p -= (safe ? (first() ? .2 : .13) : .05) * (1 - side * .9) * (f.rush ? .55 : 1) * dt; if (Math.floor(t * 9) !== Math.floor((t - dt) * 9)) sfx.reel(); }
      else { f.ten -= .5 * dt; f.p += (f.rush ? .12 : .03) * pull * dt; f.ten += side * .12 * pull * rt * dt; }
      f.ten += f.gust * dt * 1.2; f.ten = clamp(f.ten, 0, 1.05); f.ph += dt * (f.rush ? 5 : 1.8);
      const warn = f.ten >= .78; if (warn !== f.warn) { f.warn = warn; msg(warn ? '<b class="hot">Lepaskan skrin!</b> Tali terlalu tegang.' : '<b>Tahan skrin untuk karau.</b><br><small>Seret jari ke arah lawan ikan lari.</small>'); }
      // the fish swims between its spot and the bank, and runs sideways
      const sx = target.x, sz = target.z, k = clamp(f.p, 0, 1.1);
      o.x = lerp(CAM.x + f.run * 2.6, sx + f.run * 5.5 * (f.rush ? 1 : .4) + Math.sin(f.ph) * (f.rush ? .8 : .25), clamp(k, 0, 1)) + f.run * 1.2; o.z = lerp(-3.2, sz, clamp(k, 0, 1)); o.y = lerp(-.35, -Math.min(ZCFG.depth * .7, 1.3 + fish.cm / 60), clamp(k, 0, 1)) + Math.cos(f.ph * 1.3) * (f.rush ? .15 : .04);
      o.hdg = Math.atan2(o.z - flt.z, o.x - flt.x) + Math.PI + Math.sin(f.ph * 2) * (f.rush ? .7 : .2); flt.x = o.x; flt.z = o.z; place(o); o.m.update(dt, f.rush ? 1.6 : .7);
      floatG.position.set(flt.x, .04 + (f.rush ? Math.sin(t * 30) * .02 : 0), flt.z); hookM.position.set(o.x, o.y, o.z);
      if (Math.floor(t * 6) !== Math.floor((t - dt) * 6) && f.rush && f.holding) buzz(30);
      if (f.ten >= 1) lose('snap'); else if (f.p >= 1) lose('escape'); else if (f.p <= .02) win();
      $('fSteerDot').style.left = (50 + f.steer * 46) + '%'; $('fRun').textContent = Math.abs(f.run) < .2 ? '◆' : f.run > 0 ? 'Ikan lari ▶' : '◀ Ikan lari';
      drawMeters();
    } else if (state === 'lost') { floatG.visible = false; hookM.visible = false; lineA.visible = lineB.visible = false; }
    else if (state === 'caught' && caught) {
      const k = clamp(st / 1.1, 0, 1), e = 1 - Math.pow(1 - k, 3), o = caught, r = o.m.root; scene.updateMatrixWorld(); camera.getWorldDirection(tmp);
      const up3 = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), D = 1.5, dst = tmp.clone().multiplyScalar(D).add(camera.position).add(up3.clone().multiplyScalar(.1));
      const vw = 2 * D * Math.tan(camera.fov * Math.PI / 360) * camera.aspect, tl = clamp(Math.min(vw * .62, 1.0), .3, 1.0) / (o.m.span || 1); // span: wide models (Jenggo with its long claws) shrink so nothing is cropped
      spin += spinV * dt; spinV *= Math.pow(.04, dt); caughtLight.position.copy(dst).add(up3.clone().multiplyScalar(.6)).addScaledVector(tmp, -.5);
      r.position.set(lerp(o.fromX, dst.x, e), lerp(o.fromY, dst.y, e) + Math.sin(k * Math.PI) * .8 + (k >= 1 ? Math.sin(st * 1.7) * .018 : 0), lerp(o.fromZ, dst.z, e));
      r.scale.setScalar(lerp(o.len, tl, e)); r.rotation.set(0, lerp(o.hdg, 0, e) + Math.sin(st * .9) * .3 + spin, Math.sin(st * 6) * .12 * (1 - e) + .1 * e); o.m.update(dt, 1.2 - e * .5);
    }
    // line from the rod tip
    if (lineA.visible) {
      const fx = state === 'cast' ? floatG.position.x : floatG.position.x, fy = floatG.position.y + .15, fz = floatG.position.z, sag = state === 'fight' ? .2 : state === 'cast' ? .8 : .6;
      for (let i = 0; i <= 20; i++) { const u = i / 20; pts[i].set(lerp(tip.x, fx, u), lerp(tip.y, fy, u) - Math.sin(u * Math.PI) * sag * (1 + (state === 'wait' ? Math.max(0, 1 - Math.hypot(fx - tip.x, fz - tip.z) / 12) * .4 : 0)), lerp(tip.z, fz, u)); }
      lineA.setPoints(pts);
    }
    if (lineB.visible) { pts2[0].set(floatG.position.x, floatG.position.y - .1, floatG.position.z); pts2[1].copy(pts2[0]).lerp(hookM.position, .5); pts2[2].copy(hookM.position); lineB.setPoints(pts2); }
    // camera
    camera.position.set(CAM.x + (shake > 0 ? Math.sin(t * 90) * shake * .05 : 0), CAM.y + (shake > 0 ? Math.cos(t * 77) * shake * .03 : 0), CAM.z); camera.rotation.set(PITCH, 0, 0, 'YXZ');
    renderer.render(scene, camera);
    root.classList.toggle('bite', state === 'bite'); root.style.setProperty('--flash', flash.toFixed(2));
  }
  // tension meter and progress bar (DOM, created once)
  let meters = null;
  function drawMeters() {
    if (!meters) { meters = document.createElement('div'); meters.className = 'fmeters'; meters.innerHTML = '<div class="ftens"><i id="fTenFill"></i></div><div class="fprog"><i id="fProgFill"></i></div><small>TALI</small>'; root.appendChild(meters); }
    if (!fight) { meters.hidden = true; return; }
    meters.hidden = false; const f = fight; root.querySelector('#fTenFill').style.height = Math.round(clamp(f.ten, 0, 1) * 100) + '%'; root.querySelector('#fTenFill').style.background = f.ten > .85 ? '#FF3B30' : f.ten > .7 ? '#FF9F1C' : '#4ADE80'; root.querySelector('#fProgFill').style.width = Math.round((1 - clamp(f.p, 0, 1)) * 100) + '%';
  }
  const origToIdle = toIdle;
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); if (meters && state !== 'fight') meters.hidden = true; if (!closed) raf = requestAnimationFrame(loop); }
  void origToIdle;

  size(); window.addEventListener('resize', size);
  // fish
  for (let i = 0; i < ZCFG.fishN; i++) newFish('cacing', i < 4);
  toIdle();
  raf = requestAnimationFrame(loop);
  try { screen.orientation?.lock?.('portrait').catch(() => {}); } catch (e) {}
  return { close: () => finish(false), get state() { return state; }, debug: { cast: p => cast(p || aimPt), strike, get fight() { return fight; }, fishes, camera, scene, set holding(v) { if (fight) fight.holding = v; }, aim: (x, z) => { aimPt.set(x, 0, z); aimOk = true; }, get wind() { return wind; } } };
}

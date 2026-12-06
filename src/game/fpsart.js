// Art and effects for Arena Meney FPS: textured arenas, fighters with a walk cycle, five weapon models, tracers, sparks, bullet holes.
// Everything is drawn from primitives and canvas textures (no downloads), with fake contact shadows instead of real shadow maps so it stays light on cheap phones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const LIME = '#A7FF1B';
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const rnd = (a, b) => a + Math.random() * (b - a);

function cvTex(w, h, draw, rep, aniso = 4) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep !== true) t.repeat.set(rep, rep); } return t;
}
const mix = (hex, k) => { const c = new THREE.Color(hex); return '#' + c.multiplyScalar(k).getHexString(); };

// ---------------------------------------------------------------- textures
function speckle(g, w, h, seed, n = 700) { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.07)'; const s = 1 + r() * 3; g.fillRect(r() * w, r() * h, s, s); } }
const floorTexture = (M, HALF) => cvTex(256, 256, (g, w, h) => {
  g.fillStyle = M.floor; g.fillRect(0, 0, w, h); speckle(g, w, h, 3, 1100);
  const r = rng(11); for (let i = 0; i < 4; i++) { const x = r() * w, y = r() * h, gr = g.createRadialGradient(x, y, 2, x, y, 40 + r() * 30); gr.addColorStop(0, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.strokeRect(6, 6, w - 12, h - 12);
  g.strokeStyle = M.accent; g.globalAlpha = .6; g.lineWidth = 5; [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(([x, y, sx, sy]) => { g.beginPath(); g.moveTo(x + sx * 26, y + sy * 3); g.lineTo(x + sx * 3, y + sy * 3); g.lineTo(x + sx * 3, y + sy * 26); g.stroke(); });
}, HALF * 2 / 6);
const crateTexture = base => cvTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)'; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * 64, w, 3); }
  const r = rng(5); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(r() * w, r() * h, 28 + r() * 40, 1); }
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 10; g.beginPath(); g.moveTo(14, 14); g.lineTo(w - 14, h - 14); g.moveTo(w - 14, 14); g.lineTo(14, h - 14); g.stroke();
  g.fillStyle = '#1A1B22'; [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });
}, true);
const containerTexture = (base, accent) => cvTex(256, 128, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 16) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(i, 0, 5, h); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(i + 5, 0, 3, h); }
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); g.fillStyle = accent; g.fillRect(0, h - 15, w, 4);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(150, 36, 80, 30); g.fillStyle = '#111'; g.font = '800 20px sans-serif'; g.fillText('MNY-07', 156, 58);
  speckle(g, w, h, 9, 500);
}, true);
const barrierTexture = (base, accent) => cvTex(256, 128, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 4, 800);
  g.save(); g.beginPath(); g.rect(0, h * .62, w, h * .3); g.clip(); g.fillStyle = '#FFC93C'; g.fillRect(0, h * .6, w, h * .35); g.fillStyle = '#17181F'; for (let i = -h; i < w + h; i += 36) { g.beginPath(); g.moveTo(i, h * .95); g.lineTo(i + 18, h * .95); g.lineTo(i + 48, h * .6); g.lineTo(i + 30, h * .6); g.fill(); } g.restore();
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, w, 7); g.fillStyle = accent; g.fillRect(0, 7, w, 3);
}, true);
const topTexture = (base, accent) => cvTex(128, 128, (g, w, h) => { g.fillStyle = mix(base, .78); g.fillRect(0, 0, w, h); speckle(g, w, h, 6, 300); g.strokeStyle = accent; g.globalAlpha = .7; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); }, true);
const wallTexture = M => cvTex(256, 128, (g, w, h) => {
  g.fillStyle = M.wall; g.fillRect(0, 0, w, h); speckle(g, w, h, 8, 600);
  g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < w; i += 64) g.fillRect(i, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < w; i += 64) g.fillRect(i + 3, 0, 2, h);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 22, w, 22); g.fillStyle = M.accent; g.fillRect(0, h - 26, w, 4); g.globalAlpha = .18; g.fillRect(0, h - 22, w, 22);
}, true);
const glowTexture = (inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') => cvTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, inner); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false, 1);
const starTexture = () => cvTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(.3, 'rgba(255,200,90,.85)'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,235,170,.95)'; for (let i = 0; i < 5; i++) { g.save(); g.translate(32, 32); g.rotate(i * Math.PI * 2 / 5); g.beginPath(); g.moveTo(-3, 0); g.lineTo(0, -31); g.lineTo(3, 0); g.fill(); g.restore(); } }, false, 1);
const blobTexture = () => cvTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false, 1);
const boxShadowTexture = () => cvTex(64, 64, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 14; g.fillStyle = '#000'; g.fillRect(16, 16, 32, 32); }, false, 1);
const skylineTexture = (sky1, sky2) => cvTex(1024, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sky1); gr.addColorStop(1, sky2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(21); for (let l = 0; l < 2; l++) { let x = 0; while (x < w) { const bw = 40 + r() * 70, bh = 50 + r() * (l ? 70 : 120); g.fillStyle = l ? '#3B3552' : '#2A2540'; g.fillRect(x, h - bh, bw, bh); g.fillStyle = l ? 'rgba(255,214,120,.45)' : 'rgba(255,214,120,.75)'; for (let wy = h - bh + 8; wy < h - 6; wy += 12) for (let wx = x + 6; wx < x + bw - 6; wx += 10) if (r() < .45) g.fillRect(wx, wy, 4, 6); x += bw + (l ? 4 : 10 + r() * 20); } }
}, false, 2);

// a box whose uv tiles with its size so textures never stretch
function texBox(w, h, d, tile = 2.2) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}

// ---------------------------------------------------------------- arena
export function buildArena(scene, MAP, BOXES, HALF) {
  const roof = MAP.id === 'bumbung', hall = !roof, H = hall ? 7.5 : 1.3;
  scene.background = new THREE.Color(MAP.bg); scene.fog = new THREE.Fog(MAP.bg, roof ? 34 : 26, roof ? 95 : 70);
  scene.add(new THREE.HemisphereLight(roof ? '#FFD9B8' : '#BFD2FF', roof ? '#5A4A6A' : '#6A6690', roof ? 1.9 : 2.2));
  const sun = new THREE.DirectionalLight(roof ? '#FFC38A' : '#FFFFFF', roof ? 1.3 : 1.5); sun.position.set(-8, 20, 6); scene.add(sun);
  // floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshLambertMaterial({ map: floorTexture(MAP, HALF) })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // walls (tall in halls, a low parapet on the roof) with pillars and a light strip
  const wt = wallTexture(MAP); wt.repeat.set(HALF * 2 / 8, H / 3.2);
  const wallMat = new THREE.MeshLambertMaterial({ map: wt });
  [[0, -HALF, 0], [0, HALF, Math.PI], [-HALF, 0, Math.PI / 2], [HALF, 0, -Math.PI / 2]].forEach(([x, z, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, H), wallMat); m.position.set(x, H / 2, z); m.rotation.y = ry; scene.add(m); });
  const trim = [], pil = new THREE.BoxGeometry(.9, H, .9); const pm = [];
  for (let i = -HALF; i <= HALF; i += HALF / 3) for (const [x, z] of [[i, -HALF + .45], [i, HALF - .45], [-HALF + .45, i], [HALF - .45, i]]) { const g = pil.clone(); g.translate(x, H / 2, z); pm.push(g); }
  scene.add(new THREE.Mesh(mergeGeometries(pm), new THREE.MeshLambertMaterial({ color: mix(MAP.wall, 1.5) })));
  if (hall) { // neon strip along the top of every wall + ceiling with beams and lights
    const strips = []; [[0, -HALF + .1, HALF * 2, .12], [0, HALF - .1, HALF * 2, .12], [-HALF + .1, 0, .12, HALF * 2], [HALF - .1, 0, .12, HALF * 2]].forEach(([x, z, w, d]) => { const g = new THREE.BoxGeometry(w, .14, d); g.translate(x, H - .6, z); strips.push(g); });
    scene.add(new THREE.Mesh(mergeGeometries(strips), new THREE.MeshBasicMaterial({ color: MAP.accent })));
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshLambertMaterial({ color: mix(MAP.wall, .75) })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; scene.add(ceil);
    const beams = [], lamps = []; for (let i = -HALF + 5; i < HALF; i += 10) { const g = new THREE.BoxGeometry(HALF * 2, .45, .6); g.translate(0, H - .22, i); beams.push(g); for (let j = -HALF + 6; j < HALF; j += 12) { const l = new THREE.BoxGeometry(2.6, .1, .5); l.translate(j, H - .5, i); lamps.push(l); } }
    scene.add(new THREE.Mesh(mergeGeometries(beams), new THREE.MeshLambertMaterial({ color: mix(MAP.wall, 1.15) })));
    scene.add(new THREE.Mesh(mergeGeometries(lamps), new THREE.MeshBasicMaterial({ color: MAP.id === 'gudang' ? '#FFE9B0' : '#CFF6FF' })));
  } else { // rooftop: sunset skyline all around, parapet cap, distant glow
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(HALF * 3.2, HALF * 3.2, 60, 32, 1, true), new THREE.MeshBasicMaterial({ map: skylineTexture('#F6A07A', '#5A3A66'), side: THREE.BackSide, fog: false })); sky.position.y = 22; sky.material.map.wrapS = THREE.RepeatWrapping; sky.material.map.repeat.set(2, 1); scene.add(sky);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(HALF * 3.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#F28E6A', side: THREE.BackSide, fog: false })); dome.position.y = 50; scene.add(dome);
    const caps = []; [[0, -HALF, HALF * 2 + 1.4, 1.2], [0, HALF, HALF * 2 + 1.4, 1.2], [-HALF, 0, 1.2, HALF * 2 + 1.4], [HALF, 0, 1.2, HALF * 2 + 1.4]].forEach(([x, z, w, d]) => { const g = new THREE.BoxGeometry(w, .25, d); g.translate(x, H, z); caps.push(g); });
    scene.add(new THREE.Mesh(mergeGeometries(caps), new THREE.MeshLambertMaterial({ color: '#6B6F8C' })));
    // string lights along two sides
    const bulbs = [], bg = new THREE.SphereGeometry(.12, 6, 5); for (let i = -HALF + 1; i < HALF; i += 2.2) for (const [x, z] of [[i, -HALF + .5], [i, HALF - .5]]) { const g = bg.clone(); g.translate(x, H + .7 + Math.sin(i) * .08, z); bulbs.push(g); }
    scene.add(new THREE.Mesh(mergeGeometries(bulbs), new THREE.MeshBasicMaterial({ color: '#FFE2A0' })));
  }
  // banner on two walls
  const banner = cvTex(512, 128, (g, w, h) => { g.fillStyle = '#14151F'; g.fillRect(0, 0, w, h); g.fillStyle = LIME; g.fillRect(14, 14, 100, 100); g.fillStyle = '#14151F'; g.font = '900 86px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('M', 64, 98); g.fillStyle = '#F4F2EA'; g.font = '900 64px "Arial Black",Impact,sans-serif'; g.textAlign = 'left'; g.fillText(MAP.sign, 134, 88); g.strokeStyle = LIME; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), new THREE.MeshBasicMaterial({ map: banner })); sg.position.set(0, roof ? 2.4 : 3.6, -HALF + .08); scene.add(sg); const sg2 = sg.clone(); sg2.position.z = HALF - .08; sg2.rotation.y = Math.PI; scene.add(sg2);
  // cover: crates, containers and barriers, each with a lit top and a coloured trim, plus a soft ground shadow
  const cols = MAP.cols, shadows = [], trims = [], bst = boxShadowTexture();
  const crateT = cols.map(c => crateTexture(c)), contT = cols.map(c => containerTexture(c, MAP.accent)), barT = cols.map(c => barrierTexture(mix(c, 1.25), MAP.accent)), topT = cols.map(c => topTexture(c, MAP.accent));
  BOXES.forEach((b, i) => {
    const [x, z, w, d, h] = b, k = i % cols.length, kind = h <= 1.45 ? 'bar' : (Math.max(w, d) >= 6 && h >= 2.4 ? 'con' : 'crate');
    const side = kind === 'bar' ? barT[k] : kind === 'con' ? contT[k] : crateT[k], sm = new THREE.MeshLambertMaterial({ map: side }), tm = new THREE.MeshLambertMaterial({ map: topT[k] });
    const m = new THREE.Mesh(texBox(w, h, d, kind === 'bar' ? 2.6 : 2.2), [sm, sm, tm, tm, sm, sm]); m.position.set(x, h / 2, z); scene.add(m);
    const e = new THREE.BoxGeometry(w + .06, .09, .09), pz = [[0, 1], [0, -1]].map(([, s]) => e.clone().translate(x, h + .01, z + s * d / 2)), ex2 = new THREE.BoxGeometry(.09, .09, d + .06), px = [1, -1].map(s => ex2.clone().translate(x + s * w / 2, h + .01, z)); trims.push(...pz, ...px);
    const sh = new THREE.PlaneGeometry(w + 2.2, d + 2.2); sh.rotateX(-Math.PI / 2); sh.translate(x, .015, z); shadows.push(sh);
  });
  if (trims.length) scene.add(new THREE.Mesh(mergeGeometries(trims), new THREE.MeshBasicMaterial({ color: MAP.accent })));
  if (shadows.length) { const sm = new THREE.Mesh(mergeGeometries(shadows), new THREE.MeshBasicMaterial({ map: bst, transparent: true, depthWrite: false, opacity: .8 })); sm.renderOrder = 1; scene.add(sm); }
  // props: barrels and lamp posts in the open corners
  const barrelM = [new THREE.MeshLambertMaterial({ color: '#C8402F' }), new THREE.MeshLambertMaterial({ color: '#2F6FB0' }), new THREE.MeshLambertMaterial({ color: '#E0B030' })], rb = rng(17);
  const spots = [[-HALF + 2, -HALF + 2], [HALF - 2, -HALF + 2], [-HALF + 2, HALF - 2], [HALF - 2, HALF - 2]];
  spots.forEach(([x, z], i) => { for (let j = 0; j < 3; j++) { const bm = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .95, 12), barrelM[(i + j) % 3]); bm.position.set(x + (j % 2) * .95 * Math.sign(-x), .475, z + (j > 0 ? .95 : 0) * Math.sign(-z)); scene.add(bm); const band = new THREE.Mesh(new THREE.TorusGeometry(.43, .035, 6, 14), new THREE.MeshLambertMaterial({ color: '#15161C' })); band.rotation.x = Math.PI / 2; band.position.set(bm.position.x, .55, bm.position.z); scene.add(band); } });
  // glow halos where the neon is
  const glow = glowTexture(); [[0, 6.6, -HALF + 1], [0, 6.6, HALF - 1], [-HALF + 1, 6.6, 0], [HALF - 1, 6.6, 0]].forEach(([x, y, z]) => { if (!hall) return; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: MAP.accent, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(x, y, z); s.scale.set(14, 3.2, 1); scene.add(s); });
}

// ---------------------------------------------------------------- weapons (barrel points -Z)
const GM = c => new THREE.MeshLambertMaterial({ color: c }), BM = c => new THREE.MeshBasicMaterial({ color: c });
function part(g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), CY = (r1, r2, l) => { const g = new THREE.CylinderGeometry(r1, r2, l, 10); g.rotateX(Math.PI / 2); return g; };
export function buildWeapon(kind, accent = LIME) {
  const g = new THREE.Group(), steel = GM('#2B2F3A'), dark = GM('#15171E'), poly = GM('#1F222C'), wood = GM('#8A5A30'), acc = BM(accent), skin = GM('#E8B48A');
  let muzzle = -.6;
  if (kind === 0) { // raifal
    part(g, BX(.055, .075, .34), steel, 0, 0, -.02); part(g, BX(.05, .055, .22), poly, 0, .005, -.3); part(g, BX(.052, .012, .16), acc, 0, .036, -.3);
    part(g, CY(.011, .011, .3), dark, 0, .012, -.56); part(g, CY(.018, .014, .07), dark, 0, .012, -.7); muzzle = -.74;
    part(g, BX(.032, .11, .055), dark, 0, -.085, .01, .16); part(g, BX(.03, .075, .045), poly, 0, -.07, .13, -.25); part(g, BX(.045, .075, .22), poly, 0, -.01, .3, .08);
    part(g, BX(.045, .02, .22), steel, 0, .052, -.02); part(g, BX(.012, .03, .012), dark, 0, .075, -.42); part(g, BX(.03, .035, .012), dark, 0, .07, .13);
  } else if (kind === 1) { // shotgun
    part(g, BX(.055, .07, .24), steel, 0, 0, 0); part(g, CY(.016, .016, .6), dark, 0, .012, -.42); part(g, CY(.014, .014, .48), steel, 0, -.03, -.36); part(g, BX(.06, .05, .16), wood, 0, -.035, -.28);
    part(g, BX(.04, .09, .26), wood, 0, -.025, .24, .1); part(g, BX(.02, .02, .02), acc, 0, .045, -.7); muzzle = -.73; part(g, BX(.03, .07, .04), dark, 0, -.06, .06, -.3);
  } else if (kind === 2) { // SMG
    part(g, BX(.05, .07, .26), poly, 0, 0, -.04); part(g, CY(.012, .012, .18), dark, 0, .012, -.3); part(g, CY(.02, .016, .1), dark, 0, .012, -.43); muzzle = -.49;
    part(g, BX(.03, .16, .045), steel, 0, -.12, -.02, .05); part(g, BX(.028, .07, .04), dark, 0, -.06, .08, -.25); part(g, BX(.03, .08, .04), poly, 0, -.07, -.2); part(g, BX(.05, .014, .2), acc, 0, .042, -.05);
    part(g, BX(.03, .04, .16), poly, 0, 0, .21, .05);
  } else if (kind === 3) { // pistol
    part(g, BX(.05, .06, .22), steel, 0, .03, -.06); part(g, BX(.046, .02, .2), acc, 0, .066, -.06); part(g, BX(.04, .1, .06), poly, 0, -.04, .02, .22); part(g, CY(.01, .01, .06), dark, 0, .03, -.2); muzzle = -.23;
    part(g, BX(.012, .02, .012), dark, 0, .075, -.15); part(g, BX(.02, .02, .012), dark, 0, .075, .04);
  } else { // sniper
    part(g, BX(.05, .07, .36), poly, 0, 0, 0); part(g, CY(.012, .012, .7), dark, 0, .01, -.52); part(g, CY(.024, .02, .22), dark, 0, .01, -.92); muzzle = -1.04;
    part(g, CY(.03, .03, .26), steel, 0, .085, -.06); part(g, CY(.036, .036, .03), GM('#0E1118'), 0, .085, -.2); part(g, CY(.03, .03, .01), BM('#5AB7FF'), 0, .085, -.218); part(g, BX(.014, .03, .02), dark, 0, .06, -.14); part(g, BX(.014, .03, .02), dark, 0, .06, .02);
    part(g, BX(.045, .09, .3), wood, 0, -.02, .32, .04); part(g, BX(.03, .08, .05), dark, 0, -.07, .06, -.2); part(g, BX(.03, .1, .045), steel, 0, -.085, -.05); part(g, BX(.04, .014, .03), acc, 0, .032, .12);
    part(g, CY(.006, .006, .12), dark, .04, .0, .02, 0, 0, Math.PI / 2);
  }
  // hands and forearms
  const hand = (x, y, z, rx = 0) => { part(g, BX(.05, .05, .07), skin, x, y, z, rx); part(g, BX(.06, .06, .22), GM('#2A2F44'), x * 1.4, y - .03, z + .17, .25); };
  hand(.0, kind === 3 ? -.06 : -.07, kind === 3 ? .05 : .1); if (kind !== 3) hand(-.02, -.04, kind === 4 ? -.12 : -.26, 0);
  g.userData.muzzle = new THREE.Vector3(0, .012, muzzle); return g;
}

// ---------------------------------------------------------------- fighters
const _blob = blobTexture();
export function buildFighter(color, nick, nameSprite) {
  const g = new THREE.Group(), body = GM(color), armor = GM(mix(color, .5)), skin = GM('#E8B48A'), pants = GM('#3A4068'), acc = BM(LIME);
  const mats = [body, armor, skin, pants];
  const root = new THREE.Group(); g.add(root); g.userData.root = root;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: _blob, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; g.add(sh);
  const hip = part(root, BX(.46, .22, .26), pants, 0, .88, 0);
  const torso = part(root, BX(.5, .56, .28), body, 0, 1.23, 0); part(root, BX(.54, .4, .32), armor, 0, 1.28, 0); part(root, BX(.52, .05, .3), acc, 0, 1.05, 0);
  part(root, BX(.3, .2, .12), armor, 0, 1.3, .2); // pack
  const neck = part(root, BX(.12, .1, .12), skin, 0, 1.55, 0);
  const head = part(root, new THREE.SphereGeometry(.2, 12, 10), skin, 0, 1.72, 0); head.scale.set(1, 1.08, 1);
  const helm = part(root, new THREE.SphereGeometry(.225, 12, 8, 0, Math.PI * 2, 0, Math.PI * .58), armor, 0, 1.76, 0);
  part(root, BX(.34, .08, .12), BM('#6CF0FF'), 0, 1.72, -.17); part(root, BX(.38, .05, .2), body, 0, 1.9, -.02); // visor and cap stripe
  const mkLeg = sx => { const l = new THREE.Group(); l.position.set(sx * .13, .82, 0); part(l, BX(.17, .46, .2), pants, 0, -.22, 0); part(l, BX(.19, .38, .22), armor, 0, -.62, 0, 0); part(l, BX(.2, .09, .32), GM('#15161C'), 0, -.78, -.05); root.add(l); return l; };
  const legL = mkLeg(-1), legR = mkLeg(1);
  const mkArm = sx => { const a = new THREE.Group(); a.position.set(sx * .33, 1.42, 0); part(a, BX(.14, .34, .16), body, 0, -.17, 0); part(a, BX(.12, .3, .13), armor, 0, -.46, 0); part(a, BX(.1, .1, .1), skin, 0, -.64, 0); root.add(a); return a; };
  const armL = mkArm(-1), armR = mkArm(1);
  // weapon held across the body, both arms forward
  const gun = buildWeapon(0, LIME); gun.scale.setScalar(.95); gun.position.set(.14, 1.2, -.34); root.add(gun);
  armR.rotation.x = -1.25; armR.rotation.z = -.15; armL.rotation.x = -1.35; armL.rotation.z = .4; armL.position.z = -.02;
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fl.scale.setScalar(.75); fl.position.set(.14, 1.2, -1.12); fl.visible = false; root.add(fl);
  const tag = nameSprite(nick, '#fff'); tag.position.y = 2.35; g.add(tag);
  const U = g.userData; U.phase = Math.random() * 6; U.flash = 0; U.hurt = 0; U.deathT = -1; U.mats = mats; U.fl = fl;
  U.anim = (dt, speed, firing) => {
    if (U.deathT >= 0) { U.deathT += dt; const k = Math.min(1, U.deathT / .55); root.rotation.x = -k * 1.45; root.position.y = -k * .55 + Math.sin(k * Math.PI) * .18; root.position.z = k * .5; fl.visible = false; sh.material.opacity = 1 - k * .8; return; }
    root.rotation.x = 0; root.position.set(0, 0, 0); sh.material.opacity = 1;
    const mv = Math.min(1, speed / 3.5); U.phase += speed * dt * 2.4; const s = Math.sin(U.phase);
    legL.rotation.x = s * .85 * mv; legR.rotation.x = -s * .85 * mv; root.position.y = Math.abs(Math.cos(U.phase)) * .06 * mv; torso.rotation.y = s * .06 * mv;
    armR.rotation.x = -1.25 + s * .05 * mv; armL.rotation.x = -1.35 - s * .05 * mv; head.rotation.y = Math.sin(U.phase * .3) * .08;
    if (firing) U.flash = .06; U.flash = Math.max(0, U.flash - dt); fl.visible = U.flash > 0; if (fl.visible) { fl.material.rotation = Math.random() * 6; fl.scale.setScalar(.5 + Math.random() * .35); }
    U.hurt = Math.max(0, U.hurt - dt * 5); const e = U.hurt; mats.forEach(m => { if (m.emissive) m.emissive.setRGB(e, e * .15, e * .15); });
  };
  U.die = () => { if (U.deathT < 0) U.deathT = 0; }; U.revive = () => { U.deathT = -1; };
  return g;
}

// ---------------------------------------------------------------- effects: tracers, sparks, bullet holes, rings, muzzle flash
export function createFX(scene, faceNormal) {
  const fx = {};
  // tracers: thin glowing bars (a 1px line is invisible on a phone)
  const tg = new THREE.BoxGeometry(1, 1, 1), tracers = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: '#FFE6A0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.visible = false; m.userData.t = 0; scene.add(m); tracers.push(m); } let ti = 0;
  const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  fx.tracer = (a, b, color = '#FFE6A0', width = .03) => { const m = tracers[ti++ % tracers.length]; m.material.color.set(color); v.subVectors(b, a); const L = v.length(); if (L < .05) return; m.position.copy(a).addScaledVector(v, .5); m.scale.set(width, width, L); m.lookAt(b); m.userData.t = .12; m.userData.w = width; m.visible = true; };
  // particles: one Points draw call
  const N = 360, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3), pv = new Float32Array(N * 3), pl = new Float32Array(N), pm = new Float32Array(N), pg = new Float32Array(N), base = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); geo.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .16, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })); pts.frustumCulled = false; scene.add(pts); let pi = 0; const col = new THREE.Color();
  fx.burst = (p, color, n = 8, speed = 3, upBias = 1, life = .45, grav = 9) => { col.set(color); for (let k = 0; k < n; k++) { const i = pi++ % N; pp[i * 3] = p.x; pp[i * 3 + 1] = p.y; pp[i * 3 + 2] = p.z; const a = Math.random() * 6.283, s = speed * (.35 + Math.random() * .8); pv[i * 3] = Math.cos(a) * s; pv[i * 3 + 1] = (Math.random() * .9 + .1) * s * upBias; pv[i * 3 + 2] = Math.sin(a) * s; pl[i] = pm[i] = life * (.6 + Math.random() * .6); pg[i] = grav; base[i * 3] = col.r; base[i * 3 + 1] = col.g; base[i * 3 + 2] = col.b; } };
  // bullet holes
  const dec = [], dg = new THREE.CircleGeometry(.09, 10), dm = new THREE.MeshBasicMaterial({ color: '#07080C', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(dg, dm.clone()); m.visible = false; m.userData.t = 0; scene.add(m); dec.push(m); } let di = 0; const nrm = new THREE.Vector3(), tgt = new THREE.Vector3();
  fx.impact = (p, color = '#FFD27A') => {
    const n = faceNormal(p); nrm.set(n[0], n[1], n[2]); const d = dec[di++ % dec.length]; d.position.copy(p).addScaledVector(nrm, .012); tgt.copy(p).add(nrm); d.lookAt(tgt); d.scale.setScalar(.7 + Math.random() * .6); d.userData.t = 12; d.material.opacity = .8; d.visible = true;
    v.copy(p).addScaledVector(nrm, .05); fx.burst(v, color, 7, 2.6, 1, .35, 9); fx.burst(v, '#FFFFFF', 2, 1.2, .6, .2, 4);
  };
  // expanding ring (kills)
  const rings = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 28), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.t = 0; scene.add(m); rings.push(m); } let ri = 0;
  fx.ring = (p, color) => { const m = rings[ri++ % rings.length]; m.position.set(p.x, .08, p.z); m.material.color.set(color); m.userData.t = .55; m.visible = true; };
  fx.update = dt => {
    for (const m of tracers) if (m.visible) { m.userData.t -= dt; const k = Math.max(0, m.userData.t / .12); m.material.opacity = k; const w = m.userData.w * (.4 + k * .6); m.scale.x = m.scale.y = w; if (m.userData.t <= 0) m.visible = false; }
    for (let i = 0; i < N; i++) { if (pl[i] <= 0) { pc[i * 3] = pc[i * 3 + 1] = pc[i * 3 + 2] = 0; continue; } pl[i] -= dt; pv[i * 3 + 1] -= pg[i] * dt; pp[i * 3] += pv[i * 3] * dt; pp[i * 3 + 1] = Math.max(.03, pp[i * 3 + 1] + pv[i * 3 + 1] * dt); pp[i * 3 + 2] += pv[i * 3 + 2] * dt; const k = Math.max(0, pl[i] / pm[i]); pc[i * 3] = base[i * 3] * k; pc[i * 3 + 1] = base[i * 3 + 1] * k; pc[i * 3 + 2] = base[i * 3 + 2] * k; }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    for (const d of dec) if (d.visible) { d.userData.t -= dt; if (d.userData.t < 2) d.material.opacity = Math.max(0, d.userData.t / 2 * .8); if (d.userData.t <= 0) d.visible = false; }
    for (const r of rings) if (r.visible) { r.userData.t -= dt; const k = 1 - Math.max(0, r.userData.t / .55); r.scale.setScalar(.6 + k * 4.2); r.material.opacity = (1 - k) * .9; if (r.userData.t <= 0) r.visible = false; }
  };
  return fx;
}

// which way does a surface face at point p? (used to orient bullet holes and spark bursts)
export function makeFaceNormal(BOXES, HALF) {
  return p => {
    const e = .09;
    if (p.y <= e) return [0, 1, 0];
    for (const [x, z, w, d, h] of BOXES) { if (p.y > h + e || p.x < x - w / 2 - e || p.x > x + w / 2 + e || p.z < z - d / 2 - e || p.z > z + d / 2 + e) continue; if (Math.abs(p.y - h) < e) return [0, 1, 0]; const dx = Math.min(Math.abs(p.x - (x - w / 2)), Math.abs(p.x - (x + w / 2))), dz = Math.min(Math.abs(p.z - (z - d / 2)), Math.abs(p.z - (z + d / 2))); if (dx < dz) return [p.x < x ? -1 : 1, 0, 0]; return [0, 0, p.z < z ? -1 : 1]; }
    if (Math.abs(p.x) > HALF - e) return [p.x > 0 ? -1 : 1, 0, 0]; if (Math.abs(p.z) > HALF - e) return [0, 0, p.z > 0 ? -1 : 1];
    return [0, 1, 0];
  };
}
export const muzzleStar = starTexture;

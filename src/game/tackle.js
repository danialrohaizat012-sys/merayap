// KB Tackle: a walk-in fishing shop interior. Its own three.js scene (floor, walls, counter with a glass case and till, rod rack,
// live-bait aquarium with swimming fish, lure pegboard, mounted trophy fish, ceiling fan) seen from the doorway; drag to look around.
// Four tappable corners open the existing shop panel (Joran / Umpan / Alat / Jual ikan). Everything is built from primitives and canvas
// textures; the mounted fish use the same models as the fishing game (Siakap is a real CC0 scan).
import * as THREE from 'three';
import { buildFish, preloadFish } from './fishmodels.js';
import { RODS } from './fishdata.js';
import { ic } from './icons.js';

const CSS = `
#tackle{position:fixed;inset:0;z-index:70;background:#120E0A;touch-action:none;font-family:var(--body,system-ui);color:#FFF7E6;overflow:hidden}
#tackle canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#tackle .tkx{position:absolute;right:14px;top:calc(env(safe-area-inset-top,0px) + 14px);width:44px;height:44px;border-radius:50%;border:3px solid #FFC93C;background:rgba(26,27,58,.9);color:#fff;font:800 24px/1 var(--body);cursor:pointer;z-index:3}
#tackle .tkt{position:absolute;left:14px;top:calc(env(safe-area-inset-top,0px) + 14px);background:rgba(26,27,58,.88);border:2px solid rgba(255,247,230,.35);border-radius:14px;padding:8px 14px;z-index:3;pointer-events:none}
#tackle .tkt b{display:block;font:800 18px/1.1 var(--display,inherit)}#tackle .tkt small{font:700 11px/1.3 var(--body);opacity:.8}
#tackle .tkh{position:absolute;transform:translate(-50%,-50%);z-index:2;border:3px solid #FFC93C;background:rgba(26,27,58,.92);color:#FFF7E6;border-radius:999px;padding:9px 16px 9px 12px;font:800 15px/1 var(--body);display:flex;gap:7px;align-items:center;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.45);white-space:nowrap;animation:tkp 2.2s ease-in-out infinite}
#tackle .tkh i{font-style:normal;display:flex}@keyframes tkp{50%{transform:translate(-50%,-56%)}}
#tackle .tkh[hidden]{display:none}
#tackle .tkb{position:absolute;left:0;right:0;bottom:0;padding:10px 16px calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;gap:8px;z-index:3;justify-content:center;background:linear-gradient(0deg,rgba(18,14,10,.85),transparent)}
#tackle .tkb button{flex:1;max-width:120px;border:2px solid #FFC93C;background:rgba(26,27,58,.92);color:#FFF7E6;border-radius:14px;padding:11px 4px;font:800 13px/1.1 var(--body);cursor:pointer}
#tackle .tkb button i{display:block;font-style:normal;margin-bottom:3px;line-height:0}
@media (orientation:landscape) and (max-height:520px){#tackle .tkb{left:auto;right:12px;bottom:12px;flex-direction:column;padding:0;background:none;width:96px}#tackle .tkb button{max-width:none;padding:7px 4px}#tackle .tkb button i{display:inline-block;margin:0 4px 0 0}}
`;

const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, o));
function planks() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const tones = ['#9C6B40', '#8A5B34', '#A87748', '#94653C'];
  for (let i = 0; i < 8; i++) { g.fillStyle = tones[i % 4]; g.fillRect(0, i * 64, 512, 64); g.strokeStyle = 'rgba(60,35,15,.5)'; g.lineWidth = 3; g.strokeRect(0, i * 64, 512, 64);
    for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(70,40,20,${.1 + Math.random() * .15})`; g.lineWidth = 1; const y = i * 64 + 6 + Math.random() * 52; g.beginPath(); g.moveTo(Math.random() * 512, y); g.bezierCurveTo(100, y + 3, 300, y - 3, 512, y + 2); g.stroke(); }
    const j = (i * 173) % 512; g.fillStyle = 'rgba(40,20,8,.6)'; g.fillRect(j, i * 64, 3, 64); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2.2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const signTex = () => tex(1024, 280, (g, w, h) => {
  g.fillStyle = '#0E2A44'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFC93C'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#FFC93C'; g.font = '900 150px "Baloo 2","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KB TACKLE', w / 2 + 40, h / 2 - 8);
  g.fillStyle = '#9CD3F0'; g.font = '700 34px sans-serif'; g.fillText('JORAN  ·  UMPAN  ·  PERALATAN  ·  SEJAK 1998', w / 2 + 40, h - 44);
  g.fillStyle = '#FFC93C'; g.beginPath(); g.ellipse(120, h / 2, 62, 34, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(176, h / 2); g.lineTo(226, h / 2 - 36); g.lineTo(226, h / 2 + 36); g.fill(); g.fillStyle = '#0E2A44'; g.beginPath(); g.arc(84, h / 2 - 6, 7, 0, 7); g.fill();
});
const boardTex = () => tex(512, 320, (g, w, h) => {
  g.fillStyle = '#23362F'; g.fillRect(0, 0, w, h); g.strokeStyle = '#B9966A'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#F4EEDC'; g.textAlign = 'left'; g.font = '800 34px "Baloo 2",sans-serif'; g.fillText('HARI INI', 28, 52);
  g.font = '700 26px "Baloo 2",sans-serif'; ['Cacing tanah segar', 'Udang hidup', 'Umpan anak ikan', 'Joran sungai · laut', 'Jala · Bubu'].forEach((t, i) => { g.fillText('· ' + t, 28, 100 + i * 40); }); g.fillStyle = '#FFC93C'; g.font = '800 22px sans-serif'; g.fillText('Tanya Pak Cik', 28, h - 22);
});

export function openTackle({ onClose, onHotspot, keeper, T = x => x, fish = ['Siakap', 'Tenggiri', 'Haruan'] }) {
  document.getElementById('tackle')?.remove();
  if (!document.getElementById('tackleCss')) { const st = document.createElement('style'); st.id = 'tackleCss'; st.textContent = CSS; document.head.appendChild(st); }
  preloadFish();
  const root = document.createElement('div'); root.id = 'tackle'; document.body.appendChild(root);
  root.innerHTML = `<canvas></canvas><div class="tkt"><b>KB Tackle</b><small>${T('Seret untuk melihat sekeliling. Ketik sudut kedai.')}</small></div><button class="tkx" aria-label="${T('Tutup')}">&times;</button>
    <div class="tkb"><button data-h="rod"><i>${ic('rod', 24)}</i>${T('Joran')}</button><button data-h="bait"><i>${ic('worm', 24)}</i>${T('Umpan')}</button><button data-h="tool"><i>${ic('basket', 24)}</i>${T('Alat')}</button><button data-h="sell"><i>${ic('fish', 24)}</i>${T('Jual ikan')}</button></div>`;
  const cv = root.querySelector('canvas'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#1B130C'); sc.fog = new THREE.Fog('#1B130C', 14, 26);
  const cam = new THREE.PerspectiveCamera(66, 1, .1, 60), g = new THREE.Group(); sc.add(g);
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const bx = (w, h, d, mat, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
  const live = []; // things that animate

  // ----- shell: floor, ceiling, walls
  const RW = 12, RD = 14, RH = 5.2, z0 = -5.5, z1 = z0 + RD;
  add(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: planks(), roughness: .7 }), 0, 0, (z0 + z1) / 2);
  add(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), M('#EDE3CC'), 0, RH, (z0 + z1) / 2);
  const paint = M('#E9DFC6'), wain = M('#1F5E73'), trim = M('#F4EEDC');
  for (const [w, x, z, ry] of [[RW, 0, z0, 0], [RD, -RW / 2, (z0 + z1) / 2, Math.PI / 2], [RD, RW / 2, (z0 + z1) / 2, -Math.PI / 2], [RW, 0, z1, Math.PI]]) {
    const wl = new THREE.Group(); wl.position.set(x, 0, z); wl.rotation.y = ry; g.add(wl);
    bx(w, RH, .2, paint, 0, RH / 2, -.1, wl); bx(w, 1.5, .26, wain, 0, .75, -.1, wl); bx(w, .12, .3, trim, 0, 1.52, -.1, wl); bx(w, .22, .3, trim, 0, .11, -.1, wl); bx(w, .2, .3, trim, 0, RH - .1, -.1, wl);
  }
  // door + window on the front wall (behind the camera) so looking back shows daylight
  { const fw = new THREE.Group(); fw.position.set(0, 0, z1 - .05); fw.rotation.y = Math.PI; g.add(fw);
    add(new THREE.PlaneGeometry(2.6, 3.8), new THREE.MeshBasicMaterial({ color: '#CFE9FF' }), 0, 1.9, .02, fw); bx(2.9, .2, .3, trim, 0, 3.85, 0, fw); bx(.2, 3.9, .3, trim, -1.4, 1.95, 0, fw); bx(.2, 3.9, .3, trim, 1.4, 1.95, 0, fw); bx(.12, 3.8, .1, M('#7A9AA8'), 0, 1.9, .05, fw);
    for (const sx of [-1, 1]) { add(new THREE.PlaneGeometry(3, 2.2), new THREE.MeshBasicMaterial({ color: '#D8EEFF' }), sx * 4.1, 2.9, .02, fw); bx(3.2, .14, .3, trim, sx * 4.1, 1.75, 0, fw); bx(3.2, .14, .3, trim, sx * 4.1, 4.05, 0, fw); bx(.14, 2.4, .3, trim, sx * 2.55, 2.9, 0, fw); bx(.14, 2.4, .3, trim, sx * 5.65, 2.9, 0, fw); } }

  // ----- counter with glass case + till
  const wood = M('#6B4524', { roughness: .6 }), top = M('#C39A66', { roughness: .45 }), CZ = -1.4;
  bx(7.4, 2.0, 1.3, wood, 0, 1.0, CZ); bx(7.8, .16, 1.7, top, 0, 2.04, CZ); bx(7.4, .12, 1.34, M('#3F2814'), 0, .06, CZ);
  for (let i = -3; i <= 3; i++) bx(.04, 1.7, .02, M('#4F3219'), i * .95, 1.0, CZ + .66); // panel grooves
  { // glass case (right half) with reels and lures
    const cs = new THREE.Group(); cs.position.set(2.0, 2.12, CZ); g.add(cs); const gl = new THREE.MeshPhysicalMaterial({ color: '#BFE6F5', transparent: true, opacity: .22, roughness: .05, metalness: 0, depthWrite: false });
    bx(3.3, .9, 1.2, gl, 0, .5, 0, cs); bx(3.3, .05, 1.2, M('#2C2218'), 0, .04, 0, cs); for (const sx of [-1.65, 1.65]) for (const sz of [-.6, .6]) bx(.06, .95, .06, M('#2B2B30'), sx, .5, sz, cs); bx(3.4, .05, 1.3, M('#2B2B30'), 0, .98, 0, cs);
    const cols = ['#C8341F', '#1F5FA8', '#2E9D5E', '#E8A100', '#7C2D8E', '#E03E36'];
    for (let i = 0; i < 6; i++) { const rg = new THREE.Group(); rg.position.set(-1.25 + i * .5, .08, -.2 + (i % 2) * .35); cs.add(rg); add(new THREE.CylinderGeometry(.19, .19, .1, 18), M('#2B2B30', { metalness: .6, roughness: .4 }), 0, .06, 0, rg); add(new THREE.CylinderGeometry(.14, .14, .13, 18), M(cols[i], { metalness: .5, roughness: .35 }), 0, .09, 0, rg); add(new THREE.CylinderGeometry(.04, .04, .22, 8), M('#CFCFD6', { metalness: .8, roughness: .3 }), .2, .08, 0, rg).rotation.z = 1.2; }
    for (let i = 0; i < 9; i++) { const l = add(new THREE.CapsuleGeometry(.05, .28, 4, 8), M(cols[i % 6], { roughness: .3, metalness: .2 }), -1.4 + i * .34, .1, .42, cs); l.rotation.z = Math.PI / 2; }
  }
  { // till, scale, bait cup on the left half
    const till = new THREE.Group(); till.position.set(-2.4, 2.12, CZ + .1); g.add(till);
    bx(.95, .38, .8, M('#2F3A46'), 0, .2, 0, till); const scr = bx(.5, .32, .05, M('#79E0B0', { emissive: '#2A8A60', emissiveIntensity: .7 }), 0, .62, -.1, till); scr.rotation.x = -.35; bx(.8, .1, .5, M('#3C4A58'), 0, .43, .1, till);
    bx(.7, .06, .5, M('#C9C9CF', { metalness: .6, roughness: .3 }), -1.1, .05, 0, till); add(new THREE.CylinderGeometry(.35, .32, .3, 16), M('#C9C9CF', { metalness: .6, roughness: .3 }), -1.1, .22, 0, till);
    add(new THREE.CylinderGeometry(.25, .22, .45, 12), M('#E03E36'), 1.2, .23, .1, till); }
  // hanging till-side lamp over the counter
  for (const x of [-2.2, 2.2]) { bx(.03, 1, .03, M('#222'), x, RH - .5, CZ); add(new THREE.ConeGeometry(.5, .4, 14, 1, true), M('#1F5E73', { side: THREE.DoubleSide }), x, RH - 1.15, CZ); add(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFF1C8' }), x, RH - 1.15, CZ); const pl = new THREE.PointLight('#FFE2A8', 6, 10, 1.7); pl.position.set(x, RH - 1.25, CZ + .3); g.add(pl); }

  bx(10.4, .6, 2.6, M('#5A3A1E'), -.4, .3, CZ - 1.7); // raised floor behind the counter so the keeper is seen above it
  // ----- back wall: rod rack, trophy fish, neon sign
  { const rk = new THREE.Group(); rk.position.set(-2.6, 0, z0 + .55); g.add(rk);
    bx(6.2, .22, .5, wood, 0, 1.2, 0, rk); bx(6.2, .22, .5, wood, 0, 3.6, 0, rk); bx(6.2, 2.6, .12, M('#3E2A18'), 0, 2.4, -.28, rk);
    const rc = ['#1B1B1F', '#C8341F', '#1F5FA8', '#2E9D5E', '#E8A100', '#7C2D8E', '#E9E2D0', '#0E7490']; const rodMat = rc.map(c => M(c, { roughness: .35, metalness: .25 })), cork = M('#C79A5F'), steel = M('#C9C9CF', { metalness: .8, roughness: .3 });
    for (let i = 0; i < 12; i++) { const x = -2.75 + i * .5, lean = (i - 5.5) * .012, rod = new THREE.Group(); rod.position.set(x, 1.3, .12); rod.rotation.z = lean; rk.add(rod);
      add(new THREE.CylinderGeometry(.018, .05, 2.7, 8), rodMat[i % 8], 0, 1.55, 0, rod); add(new THREE.CylinderGeometry(.065, .065, .68, 10), cork, 0, .45, 0, rod); add(new THREE.CylinderGeometry(.11, .11, .09, 14), steel, .1, .85, 0, rod).rotation.x = Math.PI / 2;
      for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(.03, .006, 5, 10), steel, 0, 1.2 + k * .5, .03, rod); }
    // price tags
    for (let i = 0; i < 3; i++) { const t = tex(128, 64, (c2, w, h) => { c2.fillStyle = '#FFF1B8'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#1A1B3A'; c2.font = '800 30px sans-serif'; c2.textAlign = 'center'; c2.fillText(['SUNGAI', 'LAUT', 'DALAM'][i], w / 2, 28); c2.fillText('P ' + RODS[['sungai', 'laut', 'dalam'][i]].price, w / 2, 56); }); add(new THREE.PlaneGeometry(.7, .35), new THREE.MeshBasicMaterial({ map: t }), -1.8 + i * 1.8, 1.0, .3, rk); } }
  { const sgn = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.26), new THREE.MeshBasicMaterial({ map: signTex() })); sgn.position.set(3.2, 4.0, z0 + .05); g.add(sgn); const gl = new THREE.PointLight('#7FC8FF', 6, 7, 1.8); gl.position.set(3.2, 3.8, z0 + 1.2); g.add(gl); }
  { const bd = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: boardTex() })); bd.position.set(3.4, 2.1, z0 + .07); g.add(bd); }
  { // trophy fish mounted on plaques over the rack
    const names = fish.slice(0, 3); names.forEach((n, i) => { const pl = new THREE.Group(); pl.position.set(-4.6 + i * 2.0, 4.35, z0 + .3); g.add(pl); bx(1.7, .75, .12, M('#4A2F18'), 0, 0, 0, pl);
      let m = null; try { m = buildFish(n); } catch (e) { m = null; } if (m) { m.root.scale.setScalar(1.45); m.root.position.set(0, 0, .22); m.root.rotation.set(0, (i % 2 ? Math.PI : 0) + (i % 2 ? .25 : -.25) * -1, 0); for (let k = 0; k < 6; k++) m.update(.05, 0); pl.add(m.root); } }); }
  // shelf with boxes and tins on the right back
  { const sh = new THREE.Group(); sh.position.set(.4, 0, z0 + .45); g.add(sh); for (const y of [1.3, 2.3]) bx(1.4, .1, .45, wood, 4.0, y, 0, sh);
    const cl = ['#C8341F', '#E8A100', '#2E9D5E', '#1F5FA8', '#7C2D8E']; for (let i = 0; i < 6; i++) bx(.28, .22, .3, M(cl[i % 5]), 3.55 + i * .22, 1.46, 0, sh); }

  // ----- left wall: live-bait aquarium
  { const aq = new THREE.Group(); aq.position.set(-RW / 2 + .75, 0, -1.6); g.add(aq);
    bx(1.5, 1.4, 4.2, wood, 0, .7, 0, aq); const tank = new THREE.Group(); tank.position.set(0, 2.45, 0); aq.add(tank);
    add(new THREE.BoxGeometry(1.25, 2.1, 3.8), new THREE.MeshPhysicalMaterial({ color: '#7FC8E8', transparent: true, opacity: .3, roughness: .05, depthWrite: false }), 0, 0, 0, tank);
    bx(1.2, .3, 3.7, M('#C4B08A'), 0, -.9, 0, tank); for (let i = 0; i < 9; i++) { const h = .5 + Math.random() * .8, p = add(new THREE.PlaneGeometry(.18, h), M('#3F9A4A', { side: THREE.DoubleSide }), (Math.random() - .5) * .8, -.75 + h / 2, -1.6 + i * .4, tank); p.rotation.y = Math.random() * 3; }
    bx(1.3, .12, 3.9, M('#2B2B30'), 0, 1.1, 0, tank); add(new THREE.BoxGeometry(.9, .06, 3.2), new THREE.MeshBasicMaterial({ color: '#E8F8FF' }), 0, 1.03, 0, tank);
    const al = new THREE.PointLight('#8FD8FF', 8, 6, 1.8); al.position.set(1.2, 2.6, 0); aq.add(al);
    ['Puyu', 'Sepat Siam', 'Puyu', 'Keli', 'Sepat Siam', 'Puyu'].forEach((n, i) => { let m = null; try { m = buildFish(n); } catch (e) {} if (!m) return; m.root.scale.setScalar(.42 + (i % 3) * .08); tank.add(m.root); live.push({ m, ph: i * 1.7, spd: .5 + (i % 3) * .18, y: -.4 + (i % 4) * .35, x: -.3 + (i % 3) * .3 }); });
    for (let i = 0; i < 14; i++) { const b = add(new THREE.SphereGeometry(.035, 6, 5), new THREE.MeshBasicMaterial({ color: '#EAFBFF', transparent: true, opacity: .8 }), .35, -.8, -1.5, tank); live.push({ bub: b, ph: i * .7, z: -1.6 + (i % 5) * .7 }); }
    const lab = tex(256, 80, (c2, w, h) => { c2.fillStyle = '#0E2A44'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#FFC93C'; c2.font = '800 40px "Baloo 2",sans-serif'; c2.textAlign = 'center'; c2.fillText('UMPAN HIDUP', w / 2, 54); }); add(new THREE.PlaneGeometry(1.8, .55), new THREE.MeshBasicMaterial({ map: lab }), .78, 1.05, 0, aq).rotation.y = Math.PI / 2; }

  // ----- right wall: lure pegboard, nets, buckets
  { const pg = new THREE.Group(); pg.position.set(RW / 2 - .15, 0, -1.2); pg.rotation.y = -Math.PI / 2; g.add(pg);
    add(new THREE.PlaneGeometry(5.6, 3.2), new THREE.MeshStandardMaterial({ map: tex(256, 150, (c2, w, h) => { c2.fillStyle = '#2C5A66'; c2.fillRect(0, 0, w, h); c2.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 6; x < w; x += 12) for (let y = 6; y < h; y += 12) { c2.beginPath(); c2.arc(x, y, 1.6, 0, 7); c2.fill(); } }), roughness: .9 }), 0, 2.9, .02, pg);
    bx(5.8, .12, .1, wood, 0, 4.55, .04, pg); bx(5.8, .12, .1, wood, 0, 1.3, .04, pg);
    const lc = ['#C8341F', '#E8A100', '#2E9D5E', '#1F5FA8', '#F4EEDC', '#7C2D8E', '#E03E36', '#22B8CF'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const x = -2.5 + c * .55, y = 1.8 + r * .75 + 1.0, col = lc[(r * 3 + c) % 8], t = (r + c) % 3;
      const l = new THREE.Group(); l.position.set(x, y, .12); pg.add(l); bx(.01, .24, .01, M('#B0B0B8', { metalness: .8 }), 0, .18, 0, l);
      if (t === 0) { const b = add(new THREE.CapsuleGeometry(.07, .3, 4, 8), M(col, { roughness: .25 }), 0, -.1, 0, l); } else if (t === 1) { add(new THREE.SphereGeometry(.12, 10, 8), M(col, { roughness: .3 }), 0, -.05, 0, l); add(new THREE.CylinderGeometry(.03, .03, .2, 6), M('#F4EEDC'), 0, .1, 0, l); } else { const b = add(new THREE.CapsuleGeometry(.05, .35, 4, 8), M(col, { roughness: .25 }), 0, -.12, 0, l); b.scale.set(1, 1, .6); } }
    // net + floats hanging, tackle bench
    add(new THREE.TorusGeometry(.55, .03, 6, 20), M('#7A5A36'), -1.2, .7, .5, pg); bx(2.4, .12, .8, wood, 1.6, 1.0, .5, pg); for (const lx of [.5, 2.7]) bx(.1, 1.0, .1, wood, lx, .5, .5, pg);
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(.26, .22, .5, 14), M(['#1F5FA8', '#C8341F', '#E8A100'][i]), 1.0 + i * .75, 1.31, .5, pg); }
  // tackle boxes + bait bucket on the floor in front of the counter
  [[-4.2, 1.6, '#C8341F'], [-3.6, 1.9, '#1F5FA8']].forEach(([x, z, c]) => { bx(.9, .5, .55, M(c, { roughness: .4 }), x, .25, z); bx(.5, .08, .1, M('#2B2B30'), x, .54, z); });
  add(new THREE.CylinderGeometry(.42, .34, .8, 16), M('#2E7F86'), 4.3, .4, 2.2); add(new THREE.CylinderGeometry(.34, .34, .05, 16), M('#1A3A42'), 4.3, .8, 2.2);
  // rug
  add(new THREE.PlaneGeometry(5, 2.6).rotateX(-Math.PI / 2), M('#8C2F2A'), 0, .02, 1.2); add(new THREE.PlaneGeometry(4.5, 2.1).rotateX(-Math.PI / 2), M('#C75B3A'), 0, .025, 1.2);

  // ----- ceiling: fan + tube lights
  const fan = new THREE.Group(); fan.position.set(0, RH - .5, 0); g.add(fan); bx(.04, .5, .04, M('#222'), 0, .25, 0, fan); add(new THREE.CylinderGeometry(.22, .22, .2, 14), M('#2B2B30'), 0, 0, 0, fan);
  for (let i = 0; i < 4; i++) { const pv = new THREE.Group(); pv.rotation.y = i * Math.PI / 2; fan.add(pv); bx(1.5, .03, .32, M('#6B4524'), .95, 0, 0, pv); }
  live.push({ fan });
  for (const z of [-3, 1.8]) { bx(3.2, .1, .22, new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), 0, RH - .08, z); const pl = new THREE.PointLight('#FFF6E0', 5, 11, 1.6); pl.position.set(0, RH - .5, z); g.add(pl); }
  sc.add(new THREE.HemisphereLight('#FFF4DC', '#6B4A2E', 1.15)); const win = new THREE.DirectionalLight('#FFF0CC', 1.1); win.position.set(0, 4, 8); sc.add(win);

  // ----- shopkeeper behind the till
  let kp = null; if (keeper) { keeper.scale.setScalar(1); keeper.position.set(.6, .6, CZ - 1.9); keeper.rotation.set(0, Math.PI, 0); keeper.visible = true; sc.add(keeper); kp = keeper; keeper.userData.rig?.play('Idle', .01); }

  // ----- camera, look-around, hotspots
  let yaw = 0, pitch = -.22, ty = 0, tp = -.22, W = 1, H = 1; const base = new THREE.Vector3(0, 3.9, 6.6);
  const size = () => { W = window.innerWidth; H = window.innerHeight; r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); r.setSize(W, H, false); cam.aspect = W / H; cam.fov = W / H < .8 ? 78 : 62; cam.updateProjectionMatrix(); };
  size(); window.addEventListener('resize', size);
  let pid = null, lx = 0, ly = 0; cv.addEventListener('pointerdown', e => { pid = e.pointerId; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(pid); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; ty = Math.max(-.85, Math.min(.85, ty + (e.clientX - lx) / W * 2.4)); tp = Math.max(-.5, Math.min(.05, tp - (e.clientY - ly) / H * .8)); lx = e.clientX; ly = e.clientY; });
  const upd = e => { if (e.pointerId === pid) pid = null; }; cv.addEventListener('pointerup', upd); cv.addEventListener('pointercancel', upd);
  const spots = [['rod', 'rod', 'Joran', new THREE.Vector3(-2.6, 3.0, z0 + .5)], ['bait', 'worm', 'Umpan', new THREE.Vector3(-RW / 2 + .8, 3.0, -1.6)], ['tool', 'basket', 'Alat', new THREE.Vector3(RW / 2 - .4, 3.4, -1.2)], ['sell', 'fish', 'Jual ikan', new THREE.Vector3(.6, 5.0, CZ - 1.9)]];
  const hs = spots.map(([id, icn, lb, p]) => { const b = document.createElement('button'); b.className = 'tkh'; b.innerHTML = `<i>${ic(icn, 20)}</i>${T(lb)}`; b.onclick = () => onHotspot && onHotspot(id); root.appendChild(b); return { b, p }; });
  root.querySelectorAll('.tkb button').forEach(b => { b.onclick = () => onHotspot && onHotspot(b.dataset.h); });
  let raf = 0, last = performance.now(), t = 0, closed = false; const v = new THREE.Vector3();
  const loop = now => {
    raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    yaw += (ty - yaw) * Math.min(1, dt * 8); pitch += (tp - pitch) * Math.min(1, dt * 8);
    cam.position.set(base.x + Math.sin(t * .6) * .05, base.y + Math.sin(t * .9) * .03, base.z); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    for (const o of live) {
      if (o.fan) o.fan.rotation.y += dt * 2.2;
      else if (o.bub) { o.b = (o.b || o.ph) + dt * .35; const k = o.b % 1; o.bub.position.set(.35, -.8 + k * 1.9, o.z); o.bub.material.opacity = .8 * (1 - k * .6); }
      else { const ph = o.ph + t * o.spd, zz = Math.sin(ph) * 1.5, dir = Math.cos(ph) >= 0 ? 1 : -1; o.m.root.position.set(o.x, o.y + Math.sin(ph * 2.1) * .06, zz); o.m.root.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; o.m.update(dt, 1.2); }
    }
    if (kp && kp.userData.rig) kp.userData.rig.mixer.update(dt);
    r.render(sc, cam);
    cam.updateMatrixWorld(); for (const h of hs) { v.copy(h.p).project(cam); const vis = v.z > 0 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; h.b.hidden = !vis; if (vis) { h.b.style.left = ((v.x + 1) / 2 * W) + 'px'; h.b.style.top = ((1 - v.y) / 2 * H) + 'px'; } }
  };
  raf = requestAnimationFrame(loop);
  if (import.meta.env && import.meta.env.DEV) window.__tkScene = { sc, cam };
  const close = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); if (kp) { sc.remove(kp); kp.visible = false; } sc.traverse(o => { if (o.geometry) o.geometry.dispose?.(); }); r.dispose(); r.forceContextLoss(); root.remove(); onClose && onClose(); };
  root.querySelector('.tkx').onclick = close;
  return { close, el: root };
}

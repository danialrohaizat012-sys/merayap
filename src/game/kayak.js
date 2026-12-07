// Kayak at Min House Camp (Kampung Pulau, Kubang Kerian): a 3D time trial down a winding river.
// References: Kayak VR: Mirage (water that sells the sport, paddle effort, ghost/leaderboard times), Let Me Paddle (paddle physics, unlimited retries)
// and stamina-based paddling games. Phone version: two big paddle buttons (tap left / right, alternate for rhythm), stamina, logs and rocks to dodge,
// stars to pick up, checkpoints, medals, fireflies at night. Camp banners hang over the start and finish and line the banks.
// playKayak({ hour, best, auto }) -> Promise<{ quit, time, hits, stars, finalTime, medal }>. No wall-clock cheating surface: rewards are small Pitis only.
import * as THREE from 'three';
import { buildFish } from './fishmodels.js';
import { campBannerTex, drawCampMark } from './minhouse.js';
import { buildKayak } from './kayakmodel.js';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

export const KAYAK_COLS = [['Merah jambu', '#E83E9A'], ['Pelangi', 'rainbow'], ['Kuning', '#F2B032'], ['Hijau', '#2FBF7A']];
const L = 420, CP = [90, 180, 270, 360]; // course length (m) and checkpoint distances
export const KAYAK_MEDALS = { emas: 108, perak: 128, gangsa: 155 }; // final time (s) thresholds
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cx = z => { const d = -z; return 9 * Math.sin(d / 52) + 5 * Math.sin(d / 21 + 1.3) * clamp(d / 40, 0, 1); }; // river centre line x at z
const hw = z => lerp(8.6, 6.2, clamp(-z / L, 0, 1)); // half width

const WATER_V = `varying vec3 vW; varying float vLat; varying float vHw; attribute float aLat; attribute float aHw; uniform float uTime; void main(){ vec4 w = modelMatrix * vec4(position,1.); w.y += sin(w.x*.7+uTime*1.3)*.035 + sin(w.z*.5+uTime*1.1)*.03; vW = w.xyz; vLat = aLat; vHw = aHw; gl_Position = projectionMatrix * viewMatrix * w; }`;
const WATER_F = `varying vec3 vW; varying float vLat; varying float vHw; uniform float uTime; uniform vec3 uTint; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uFog; uniform vec3 uSun; uniform vec2 uBoat; uniform float uNight;
float caus(vec2 p, float t){ vec2 i = p; float c = 1.; float inten = .006; for(int n=0;n<4;n++){ float tt = t*(1.-(3.5/float(n+1))); i = p + vec2(cos(tt-i.x)+sin(tt+i.y), sin(tt-i.y)+cos(tt+i.x)); c += 1./length(vec2(p.x/(sin(i.x+tt)/inten), p.y/(cos(i.y+tt)/inten))); } c /= 4.; c = 1.17-pow(c,1.4); return pow(abs(c),8.); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 V = normalize(cameraPosition - vW); vec2 p = vW.xz;
  vec3 N = normalize(vec3((vn(p*1.3+vec2(uTime*.5,0.))-.5)*.5 + cos(p.x*1.7+uTime*1.4)*.06, 1., (vn(p*1.1-vec2(0.,uTime*.45))-.5)*.5 + cos(p.y*1.3-uTime*1.1)*.06));
  float f = pow(1. - max(dot(V, N), 0.), 4.); float dist = length(vW - cameraPosition);
  float edge = smoothstep(vHw - 3.2, vHw, abs(vLat));
  vec3 col = mix(uTint, uShallow, clamp(edge*.9 + smoothstep(40., 2., dist)*.55, 0., 1.));
  float cs = clamp(caus(p*.42 + vec2(sin(uTime*.2)*.5, 0.), uTime*.55), 0., 1.); if (cs != cs) cs = 0.; col += vec3(.9,.8,.6) * cs * .05 * (1.-uNight*.7) * smoothstep(60., 6., dist);
  vec3 R = reflect(-V, N); float cl = vn(R.xz/(R.y+.35)*2.2 + uTime*.02)*.6 + vn(R.xz/(R.y+.35)*5.) *.3; vec3 sky = mix(uSky, vec3(1.), smoothstep(.55,.9,cl)*(1.-uNight*.85));
  col = mix(col, sky, clamp(f*.6 + .1, 0., 1.));
  col += pow(max(dot(R, normalize(uSun)), 0.), 140.) * .5 * (1.-uNight*.4) + pow(max(dot(R, normalize(uSun)), 0.), 18.) * .12;
  float fm = smoothstep(.62, .95, vn(p*2.2+vec2(0.,uTime*.3))) * smoothstep(vHw - 1.4, vHw, abs(vLat)); col = mix(col, vec3(.95), fm*.7);
  float bd = length(p - uBoat); col = mix(col, vec3(1.), smoothstep(2.6, 0., bd) * .12 * (.5+.5*sin(bd*4.-uTime*5.)));
  col = mix(col, uFog, smoothstep(50., 170., dist)); gl_FragColor = vec4(col, mix(.4, .93, clamp(smoothstep(4., 30., dist) * .85 + edge * .5, 0., 1.))); }`;

export function skyTex(a, b) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, a); gr.addColorStop(.6, b); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function cumulusTex() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); const r = mulberry(7);
  for (let i = 0; i < 16; i++) { const x = 40 + r() * 176, y = 70 - Math.sin(i / 15 * Math.PI) * 18 + r() * 8, rad = 20 + r() * 22; const gr = g.createRadialGradient(x, y - rad * .25, rad * .1, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.7, 'rgba(250,252,255,.95)'); gr.addColorStop(1, 'rgba(235,242,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, 60, 0, 112); sh.addColorStop(0, 'rgba(160,185,225,0)'); sh.addColorStop(1, 'rgba(150,175,215,.75)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function glowTex(r, g2, b) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, `rgba(${r},${g2},${b},1)`); gr.addColorStop(.3, `rgba(${r},${g2},${b},.5)`); gr.addColorStop(1, `rgba(${r},${g2},${b},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function playKayak(opts = {}) {
  return new Promise(resolve => {
    const hour = opts.hour == null ? 12 : opts.hour, night = hour >= 19.5 || hour < 6.5, dusk = !night && (hour >= 17.5 || hour < 7.5);
    const rnd = mulberry(20261207), R = (a, b) => a + rnd() * (b - a);
    const root = document.createElement('div'); root.id = 'kayak'; root.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0A1230;touch-action:none;user-select:none;-webkit-user-select:none;font-family:var(--body,system-ui)';
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; root.appendChild(cv);
    const hud = document.createElement('div'); hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35)';
    hud.innerHTML = `<style>#kayak .kb{pointer-events:auto;position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));width:min(44vw,180px);height:min(30vw,130px);max-height:16vh;border-radius:28px;border:2px solid rgba(255,255,255,.45);background:rgba(255,255,255,.10);color:rgba(255,255,255,.85);font:900 26px var(--display,system-ui);text-shadow:0 1px 3px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;flex-direction:column;box-shadow:none;touch-action:none}#kayak .kb:active,#kayak .kb.on{background:rgba(255,255,255,.28);transform:none;box-shadow:none}#kayak .kb small{opacity:.8;font:700 11px var(--body,system-ui)}#kayak .pill{background:rgba(10,18,48,.72);border:2px solid rgba(255,255,255,.7);border-radius:999px;padding:6px 14px;font:800 15px var(--body,system-ui)}#kayak .card{pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,380px);background:#FFF7E6;color:#1A1B3A;border:4px solid #1A1B3A;border-radius:24px;padding:18px;text-align:center;text-shadow:none;box-shadow:0 10px 0 rgba(0,0,0,.3)}#kayak .card h2{margin:0 0 6px;font:900 28px var(--display,system-ui)}#kayak .card p{margin:6px 0;font:700 14px/1.35 var(--body,system-ui)}#kayak .card button{pointer-events:auto;margin-top:10px;min-height:48px;padding:0 22px;border-radius:16px;border:3px solid #1A1B3A;background:#FFC93C;font:900 18px var(--display,system-ui);color:#1A1B3A}#kayak .card button.line{background:#fff}#kayak .big{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 88px var(--display,system-ui)}#kayak .tip{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 30px var(--display,system-ui);opacity:0;transition:opacity .25s}</style>
      <div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:8px;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill" id="kT">0.0 s</span><span class="pill" id="kS">0</span><span class="pill" id="kH">0</span><span class="pill" id="kRk">1/4</span></div><button id="kX" style="pointer-events:auto;width:44px;height:44px;border-radius:50%;border:3px solid #fff;background:rgba(10,18,48,.72);color:#fff;font:900 20px system-ui">&#10005;</button></div>
      <div style="position:absolute;left:14px;right:14px;top:calc(62px + env(safe-area-inset-top))"><div style="position:relative;height:10px"><div style="position:absolute;inset:0;border-radius:6px;background:rgba(0,0,0,.35);overflow:hidden"><i id="kP" style="display:block;height:100%;width:0;background:#FFC93C"></i></div>${[25, 50, 75].map(q => `<b style="position:absolute;top:0;left:${q}%;width:2px;height:10px;background:rgba(255,255,255,.55)"></b>`).join('')}${['#2FBF7A', '#F2B032', '#2F8FD8'].map((c, i) => `<b id="kD${i}" style="position:absolute;top:-2px;left:0;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:${c};border:2px solid #fff"></b>`).join('')}<b id="kD" style="position:absolute;top:-4px;left:0;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:#E83E9A;border:3px solid #fff"></b></div></div>
      <div style="position:absolute;left:18px;right:18px;bottom:calc(min(30vw,130px) + 30px);max-height:0"></div>
      <div id="kSp" style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 48%,rgba(255,255,255,0) 45%,rgba(255,255,255,.35) 100%)"></div><div id="kBig" class="big"></div><div id="kTip" class="tip"></div>
      <div style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(min(16vh,130px) + 28px + env(safe-area-inset-bottom));width:min(60vw,240px)"><div style="height:12px;border-radius:7px;background:rgba(0,0,0,.4);overflow:hidden;border:2px solid rgba(255,255,255,.6)"><i id="kSt" style="display:block;height:100%;width:100%;background:#4BE08A"></i></div></div>
      <button class="kb" id="kL" style="left:14px">&#8592;<small>${T_('Dayung kiri')}</small></button><button class="kb" id="kR" style="right:14px">&#8594;<small>${T_('Dayung kanan')}</small></button><button id="kV" aria-label="view" style="pointer-events:auto;position:absolute;right:12px;top:calc(78px + env(safe-area-inset-top));height:40px;padding:0 14px;border-radius:999px;border:3px solid #fff;background:rgba(10,18,48,.72);color:#fff;font:800 13px var(--body,system-ui)"></button><div id="kCard"></div>`;
    root.appendChild(hud); document.body.appendChild(root);
    const $ = id => hud.querySelector('#' + id);

    // ---------------- scene
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 400);
    const skyC = night ? ['#070C26', '#26335E'] : dusk ? ['#4F78C8', '#FFB07A'] : ['#1F6FE0', '#CFEAF8'];
    scene.background = skyTex(skyC[0], skyC[1]); scene.fog = new THREE.Fog(new THREE.Color(skyC[1]).getHex(), 60, 190);
    scene.add(new THREE.HemisphereLight(night ? '#8FA4E0' : '#FFFFFF', night ? '#1E2A44' : '#7B8A6A', night ? .75 : 1.5));
    const sun = new THREE.DirectionalLight(night ? '#9DB4FF' : dusk ? '#FFC890' : '#FFF3D8', night ? .8 : 2.2); sun.position.set(-30, 40, -60); scene.add(sun);
    const size = () => { const W = window.innerWidth, H = window.innerHeight; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W / H < .75 ? 66 : 52; camera.updateProjectionMatrix(); };
    size(); window.addEventListener('resize', size);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, flatShading: true }, o));
    const world = new THREE.Group(); scene.add(world); const buoys = [];

    // water ribbon + banks, built in 4 m segments along the centre line
    const STEP = 4, N = Math.ceil((L + 60) / STEP) + 12;
    const wl = [], wh = [], wp = [], wi = [], bp = [[], []], bc = [[], []], bi = [[], []];
    for (let i = 0; i <= N; i++) { const z = 30 - i * STEP, c = cx(z), w = hw(z) + 1.6; wp.push(c - w - 40, 0, z, c + w + 40, 0, z); wl.push(-w - 40, w + 40); wh.push(hw(z), hw(z)); }
    // (water is wide; banks cover its outer parts)
    for (let i = 0; i < N; i++) { const a = i * 2; wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('aLat', new THREE.Float32BufferAttribute(wl, 1)); wg.setAttribute('aHw', new THREE.Float32BufferAttribute(wh, 1)); wg.setIndex(wi);
    const wu = { uTime: { value: 0 }, uTint: { value: new THREE.Color(night ? '#2A2016' : dusk ? '#A07C56' : '#C7A672') }, uShallow: { value: new THREE.Color(night ? '#3A2E20' : dusk ? '#BC9A72' : '#E2C896') }, uNight: { value: night ? 1 : 0 }, uSky: { value: new THREE.Color(night ? '#26335E' : dusk ? '#C89A88' : '#C9D2D6') }, uFog: { value: new THREE.Color(skyC[1]) }, uSun: { value: new THREE.Vector3(-.3, .6, -.7) }, uBoat: { value: new THREE.Vector2(0, 0) } };
    const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: wu, vertexShader: WATER_V, fragmentShader: WATER_F, transparent: true, depthWrite: false })); water.userData.fishLayer = 1; { const bed = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: night ? '#2A2218' : '#9A7C54' })); bed.position.y = -1.3; bed.renderOrder = 1; bed.frustumCulled = false; scene.add(bed); } water.renderOrder = 3; water.frustumCulled = false; scene.add(water);
    // fish swimming under the surface (the same 3D fish as the fishing game); only those near the boat are shown
    const fishes = []; { const names = ['Sebarau', 'Lampam', 'Tilapia', 'Baung', 'Jelawat', 'Seluang', 'Betok', 'Kelah', 'Patin', 'Haruan'], rf = mulberry(91);
      for (let i = 0; i < 46; i++) { const nm = names[i % names.length]; let m; try { m = buildFish(nm); } catch (e) { continue; }
        const len = 1.1 + rf() * .8, z0 = 20 - i * (L + 40) / 46 - rf() * 8, f = { m, nm, len, z: z0, off: (rf() - .5) * 2 * Math.min(4, Math.max(1.2, hw(z0) - 2.2)), y: -.16 - rf() * .26, dir: rf() < .5 ? 1 : -1, sp: .5 + rf() * .7, ph: rf() * 9, flee: 0, fx: 0 };
        m.root.scale.setScalar(len); m.root.visible = false; world.add(m.root); fishes.push(f); } }
    // banks with a real drop: wet mud at the waterline, layered clay face, grass lip, then the flat kampung ground
    const PRF = [[-.7, -.6, '#4A3A28'], [-.1, .02, '#3E2F20'], [.05, .32, '#5B4630'], [.18, .6, '#8A5E3A'], [.38, .95, '#A6764A'], [.62, 1.12, '#7DB84A'], [3, 1.18, null], [70, 1.2, null]], PN = PRF.length;
    for (const s of [-1, 1]) {
      const pos = [], col = [], idx = []; const g1 = new THREE.Color('#6FBF3A'), g2 = new THREE.Color(night ? '#2E5A2E' : '#4FA83A');
      for (let i = 0; i <= N; i++) { const z = 30 - i * STEP, c = cx(z), w = hw(z), j = Math.sin(z * .9) * .06 + Math.sin(z * .37 + s) * .1;
        PRF.forEach(([dx, y, cc]) => { pos.push(c + s * (w + dx + (dx > 0 && dx < 1 ? j : 0)), y + (dx > 0 && dx < 1 ? j * .5 : 0), z); const t = .5 + .5 * Math.sin(z * .21 + s), q = cc ? new THREE.Color(cc).offsetHSL(0, 0, Math.sin(z * 1.7 + dx * 5) * .03) : g1.clone().lerp(g2, t); col.push(q.r, q.g, q.b); }); }
      for (let i = 0; i < N; i++) for (let k = 0; k < PN - 1; k++) { const a = i * PN + k, b2 = a + PN; if (s > 0) idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); else idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      world.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false, side: THREE.DoubleSide })));
    }
    // stones and roots along the waterline + hanging grass on the lip
    { const rg = new THREE.DodecahedronGeometry(.28, 0), rm = M(night ? '#3A3A40' : '#8A8478'), root = new THREE.CylinderGeometry(.04, .07, 1.1, 5), rtm = M('#5A3E26');
      for (let i = 0; i < 170; i++) { const z = R(28, -L - 30), s2 = rnd() < .5 ? -1 : 1, x = cx(z) + s2 * (hw(z) + R(-.5, .25)); const r = new THREE.Mesh(rg, rm); r.position.set(x, R(-.1, .15), z); r.scale.set(R(.6, 1.6), R(.5, 1), R(.6, 1.5)); r.rotation.set(R(0, 3), R(0, 3), 0); world.add(r); }
      for (let i = 0; i < 70; i++) { const z = R(28, -L - 30), s2 = rnd() < .5 ? -1 : 1, x = cx(z) + s2 * (hw(z) + .3); const r = new THREE.Mesh(root, rtm); r.position.set(x, .6, z); r.rotation.z = -s2 * R(.3, .8); r.rotation.y = R(-.5, .5); world.add(r); } }
    // trees, palms, kampung houses, reeds along both banks
    const trunk = new THREE.CylinderGeometry(.18, .26, 3.4, 6), crown = new THREE.IcosahedronGeometry(1.5, 0), frond = new THREE.ConeGeometry(1.5, .35, 5);
    const tm = M('#6B4A2E'), cm = M(night ? '#1F4A2A' : '#3E8A3E'), cm2 = M(night ? '#2A5A32' : '#5AA84A');
    for (let z = 20; z > -L - 50; z -= 5.5) for (const s of [-1, 1]) {
      if (rnd() < .25) continue; const off = hw(z) + R(3, 20), x = cx(z) + s * off, sc = R(.8, 1.5);
      if (rnd() < .45) { const t = new THREE.Mesh(trunk, tm), c = new THREE.Mesh(crown, rnd() < .5 ? cm : cm2); t.position.set(x, 1.7 * sc + 1, z); t.scale.setScalar(sc); c.position.set(x, 4.2 * sc + 1, z); c.scale.setScalar(sc * 1.1); world.add(t, c); }
      else { const t = new THREE.Mesh(trunk, tm); t.position.set(x, 1.7 * sc + 1, z); t.scale.set(sc, sc * 1.4, sc); t.rotation.z = s * .12; world.add(t); for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(frond, cm); f.position.set(x + Math.cos(k * 1.26) * 1.1 * sc, 4.6 * sc + 1, z + Math.sin(k * 1.26) * 1.1 * sc); f.rotation.set(Math.sin(k * 1.26) * .6, 0, -Math.cos(k * 1.26) * .6); f.scale.setScalar(sc); world.add(f); } }
    }
    for (let z = -20; z > -L; z -= 70) for (const s of [-1, 1]) { const x = cx(z) + s * (hw(z) + 16), hh = new THREE.Group(); const wl = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 5), M('#C7935A')), rf = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), M('#A25D44')); rf.scale.set(5.6, 1.8, 4.4); rf.position.y = 2.4; wl.position.y = 1.9; hh.add(wl, rf); for (const q of [-1, 1]) for (const r of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.3, 1.2, .3), tm); p.position.set(q * 2.6, .6, r * 2.1); hh.add(p); } hh.position.set(x, 1.1, z); hh.rotation.y = s * Math.PI / 2; world.add(hh); }
    const reedM = M(night ? '#3A6A2E' : '#6FA03A', { side: THREE.DoubleSide }), reedG = new THREE.PlaneGeometry(.12, 1.4);
    for (let i = 0; i < 260; i++) { const z = R(25, -L - 20), s = rnd() < .5 ? -1 : 1, r = new THREE.Mesh(reedG, reedM); r.position.set(cx(z) + s * (hw(z) - R(.6, 1.8)), .4, z); r.rotation.set(R(-.15, .15), R(0, 3), R(-.2, .2)); world.add(r); }

    const nipM = M(night ? '#2E6A36' : '#4E9A3E', { side: THREE.DoubleSide }), nipG = new THREE.PlaneGeometry(.45, 2.6, 1, 3);
    for (let z = 22; z > -L - 30; z -= 7) for (const s of [-1, 1]) { if (rnd() < .3) continue; const x = cx(z) + s * (hw(z) + R(-.2, 1.6)); for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(nipG, nipM); f.position.set(x, 1.0, z); f.rotation.set(R(-.9, -.3), k * .9, R(-.3, .3)); f.rotation.order = 'YXZ'; world.add(f); } }
    // tall grass tufts along the banks (instanced, like the reference photo) + distant hills
    { const blades = 7, gp = [], gc = [], dark = new THREE.Color(night ? '#1C3A1E' : '#3E8A2A'), light = new THREE.Color(night ? '#2F5A30' : '#9ADB4C');
      for (let k = 0; k < blades; k++) { const ox = R(-.25, .25), oz = R(-.25, .25), a = R(0, 6.28), hgt = R(.5, 1.1), lx = Math.cos(a) * R(.1, .4), lz = Math.sin(a) * R(.1, .4), wd = .05; gp.push(ox - wd, 0, oz, ox + wd, 0, oz, ox + lx, hgt, oz + lz); gc.push(dark.r, dark.g, dark.b, dark.r, dark.g, dark.b, light.r, light.g, light.b); }
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); tg.computeVertexNormals();
      const GN = 2600, im = new THREE.InstancedMesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), GN), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < GN; i++) { const z = R(28, -L - 40), s2 = rnd() < .5 ? -1 : 1, x = cx(z) + s2 * (hw(z) + R(.5, 9)), sc = R(.8, 2.2); e.set(0, R(0, 6.28), 0); q.setFromEuler(e); mx.compose(new THREE.Vector3(x, 1.0, z), q, new THREE.Vector3(sc, sc * R(.9, 1.6), sc)); im.setMatrixAt(i, mx); }
      im.frustumCulled = false; world.add(im);
      for (let i = 0; i < 9; i++) { const hm = new THREE.Mesh(new THREE.ConeGeometry(R(40, 70), R(14, 30), 7), new THREE.MeshBasicMaterial({ color: night ? '#10182E' : '#7FA8B8', fog: true })); hm.position.set(R(-200, 200), 4, -L - R(60, 140)); world.add(hm); } }
    // camp marks all around: flag poles on both banks, floating marker buoys, big signs on the banks
    const flagTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#14253B'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#1C7E8C'; g.fillRect(8, 8, 496, 304); drawCampMark(g, 256, 130, 440); g.fillStyle = '#FFE9A8'; g.font = '800 40px "Baloo 2",Arial,sans-serif'; g.textAlign = 'center'; g.fillText('KAYAK KAMPUNG PULAU', 256, 262); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
    const flagM = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }), flagG = new THREE.PlaneGeometry(2.6, 1.6), poleM = M('#E8E8EE', { roughness: .5 });
    for (let d = 14; d < L; d += 28) for (const s2 of [-1, 1]) { const z = -d, x = cx(z) + s2 * (hw(z) + 1.6), pl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 5.2, 6), poleM); pl.position.set(x, 2.6, z); world.add(pl); const f = new THREE.Mesh(flagG, flagM); f.position.set(x - s2 * 1.3, 4.2, z); f.rotation.y = Math.PI / 2 * 0; f.userData.fl = true; world.add(f); const a2 = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 5), M('#FFD34A')); a2.position.set(x, 5.3, z); world.add(a2); }
    const buoyTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 256, 128); drawCampMark(g, 128, 64, 236); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    for (let d = 40; d < L - 10; d += 46) for (const s2 of [-1, 1]) { const z = -d, x = cx(z) + s2 * (hw(z) - 1.1), b = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(.34, .42, .7, 12), M('#F4F4F8', { flatShading: false })); body.position.y = .15; const pl = new THREE.Mesh(new THREE.PlaneGeometry(.8, .4), new THREE.MeshBasicMaterial({ map: buoyTex })); pl.position.set(0, .62, 0); pl.rotation.y = s2 > 0 ? -Math.PI / 2 : Math.PI / 2; const top = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), M('#E03E36')); top.position.y = .55; b.add(body, top); b.position.set(x, .05, z); world.add(b); buoys.push(b); const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .7), new THREE.MeshBasicMaterial({ map: buoyTex })); sp.position.set(x, 1.0, z); sp.rotation.y = s2 > 0 ? -Math.PI / 2 : Math.PI / 2; world.add(sp); }
    for (const z of [-40, -120, -200, -280, -360]) { const s2 = (z / 40) % 2 ? 1 : -1, x = cx(z) + s2 * (hw(z) + 9), g2 = new THREE.Group(); for (const q of [-1, 1]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 3.4, 6), M('#3A3A44')); pp.position.set(q * 3.1, 1.7, 0); g2.add(pp); } const bd = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), new THREE.MeshBasicMaterial({ map: campBannerTex({ line: 'KAYAK · ATV · IKAN GUPPY' }), side: THREE.DoubleSide })); bd.position.y = 4.2; g2.add(bd); g2.position.set(x, 0, z); g2.rotation.y = -s2 * 1.1; world.add(g2); }
    // ---------------- banners
    const banner = (x, y, z, w, h, line, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: campBannerTex({ line }), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = rot; world.add(m); return m; };
    const post = (x, h, z) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, h, 6), M('#3A3A44')); p.position.set(x, h / 2, z); world.add(p); };
    const gate = (z, line, big) => { const c = cx(z), w = hw(z) + 2.4; post(c - w, 7, z); post(c + w, 7, z); const bw = w * 2 + .4, bh = Math.min(3.8, bw * .31), b = banner(c, 5.0, z, bh * 3.2, bh, line); const bar = new THREE.Mesh(new THREE.BoxGeometry(bw + .4, .25, .25), M('#3A3A44')); bar.position.set(c, 7, z); world.add(bar); if (big) { for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.3, .6, 3), new THREE.MeshBasicMaterial({ color: ['#E03E36', '#FFC93C', '#2F8FD8', '#2FBF7A'][i % 4] })); f.rotation.x = Math.PI; f.position.set(c - w + i * (w * 2 / 13), 6.6 - Math.sin(i / 13 * Math.PI) * .5, z + .1); world.add(f); } } return b; };
    const pavilion = z => { const c = cx(z), w = hw(z) + 2.4, bw = w * 2 + 3; // like the real camp: black posts, grey gable roof, blue trusses, yellow lettering, blue pontoon floats
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 6, 6), M('#1D1D22')); p.position.set(c + sx * w, 3, z + sz * 1.6); world.add(p); }
      for (const sz of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(bw + 2, .16, 2.4), M('#59636C')); r.position.set(c, 6.4, z + sz * 1.0); r.rotation.x = sz * .3; world.add(r); const f = new THREE.Mesh(new THREE.BoxGeometry(bw + 2.2, .3, .2), M('#CFC8A8')); f.position.set(c, 6.0, z + sz * 2.0); world.add(f); }
      for (let i = 0; i <= 6; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.14, .14, 3.2), M('#3B8FD8')); t.position.set(c - w + i * (w * 2 / 6), 5.9, z); world.add(t); }
      const lt = new THREE.Mesh(new THREE.PlaneGeometry(9, 9 / 5), new THREE.MeshBasicMaterial({ map: (() => { const cc = document.createElement('canvas'); cc.width = 1024; cc.height = 205; const g = cc.getContext('2d'); g.fillStyle = 'rgba(42,111,181,.0)'; g.fillRect(0, 0, 1024, 205); g.fillStyle = '#FFD43B'; g.strokeStyle = '#8A6A00'; g.lineWidth = 6; g.font = '900 150px "Baloo 2",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('MIN HOUSE CAMP', 512, 108); g.fillText('MIN HOUSE CAMP', 512, 108); const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, side: THREE.DoubleSide })); lt.position.set(c, 6.1, z + 1.7); world.add(lt);
      banner(c, 4.7, z + 1.65, 6.4, 2.0, 'KAYAK · ATV · IKAN GUPPY');
      for (let i = 0; i < 6; i++) { const pf = new THREE.Mesh(new THREE.BoxGeometry(2.4, .3, 2.4), M('#2F6FD0')); pf.position.set(c + (i % 2 ? 1 : -1) * (w - 1.2) + (i > 3 ? 0 : 0), .02, z - 4 - Math.floor(i / 2) * 2.6); world.add(pf); } };
    pavilion(-16); gate(-L, 'TAHNIAH · GARISAN TAMAT', true);
    for (const z of [-60, -150, -240, -330]) { const s = z % 2 ? 1 : -1, x = cx(z) + s * (hw(z) + 2.6); post(x - 4.1, 4.4, z); post(x + 4.1, 4.4, z); banner(x, 3.1, z - .1, 8.2, 2.6, 'KAYAK · ATV · IKAN GUPPY'); }

    // ---------------- course: checkpoints (buoy gates), logs, rocks, hyacinth patches, stars
    const obst = [], stars = [], gates = [];
    const buoyM = [M('#E03E36'), M('#FFFFFF')], logG = new THREE.CylinderGeometry(.35, .35, 3.6, 8), rockG = new THREE.DodecahedronGeometry(.9, 0), patchG = new THREE.CircleGeometry(1.6, 9);
    CP.forEach((d, i) => { const z = -d, c = cx(z), w = 4; for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), buoyM[i % 2]); b.position.set(c + s * w, .25, z); world.add(b); } const ring = new THREE.Mesh(new THREE.TorusGeometry(w, .08, 6, 24), new THREE.MeshBasicMaterial({ color: '#FFE27A', transparent: true, opacity: .75 })); ring.position.set(c, 1.3, z); world.add(ring); gates.push({ z, c, w, done: false, ring }); });
    for (let d = 28; d < L - 24; d += R(11, 19)) { const z = -d; if (CP.some(q => Math.abs(q - d) < 6)) continue; const c = cx(z), lane = R(-1, 1) * (hw(z) - 2.2), k = rnd();
      if (k < .4) { const m = new THREE.Mesh(logG, M('#6A4A2E')); m.rotation.z = Math.PI / 2; m.rotation.y = R(-.7, .7); m.position.set(c + lane, .0, z); if (night) m.material.emissive = new THREE.Color('#2A1A0E'); world.add(m); obst.push({ x: c + lane, z, r: 1.7, kind: 'log', m }); }
      else if (k < .72) { const m = new THREE.Mesh(rockG, M(night ? '#4A4E58' : '#7C8088')); m.scale.set(R(.9, 1.5), R(.8, 1.2), R(.9, 1.4)); m.position.set(c + lane, .1, z); world.add(m); obst.push({ x: c + lane, z, r: 1.15, kind: 'rock', m }); }
      else { const m = new THREE.Mesh(patchG, M('#4F9A3A', { side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(c + lane, .06, z); m.scale.setScalar(R(.9, 1.5)); world.add(m); obst.push({ x: c + lane, z, r: 1.9, kind: 'weed', m }); } }
    const starG = new THREE.OctahedronGeometry(.42, 0), starM = new THREE.MeshBasicMaterial({ color: '#FFD34A' });
    for (let d = 20; d < L - 15; d += 6.5) { const z = -d, c = cx(z) + Math.sin(d * .09) * (hw(z) - 3.4); const m = new THREE.Mesh(starG, starM); m.position.set(c, .85, z); world.add(m); stars.push({ x: c, z, m, got: false }); }

    // night: moon, stars, bank lanterns, fireflies
    let fireflies = null;
    if (night) {
      const sg = new THREE.BufferGeometry(), pos = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { const a = Math.random() * Math.PI * 2, e = .1 + Math.random() * .9, r = 180; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r * .8 + 8; pos[i * 3 + 2] = -Math.abs(Math.sin(a)) * Math.cos(e) * r - 30; }
      sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .85, depthWrite: false })));
      const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 244, 210), fog: false, depthWrite: false, transparent: true })); moon.scale.set(34, 34, 1); moon.position.set(-40, 60, -150); scene.add(moon);
      const lamp = new THREE.SpriteMaterial({ map: glowTex(255, 200, 100), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending });
      for (let z = -4; z > -L; z -= 18) for (const s of [-1, 1]) { const l = new THREE.Sprite(lamp); l.position.set(cx(z) + s * (hw(z) + 1.2), 1.4, z); l.scale.set(2.2, 2.2, 1); world.add(l); }
      const FN = 120, fg = new THREE.BufferGeometry(), fp = new Float32Array(FN * 3), fb = []; for (let i = 0; i < FN; i++) { const z = R(10, -L), s = rnd() < .5 ? -1 : 1; fb.push([cx(z) + s * (hw(z) + R(-.5, 6)), R(.5, 3), z, R(0, 6.28)]); fp[i * 3] = fb[i][0]; fp[i * 3 + 1] = fb[i][1]; fp[i * 3 + 2] = fb[i][2]; }
      fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
      fireflies = { pts: new THREE.Points(fg, new THREE.PointsMaterial({ map: glowTex(200, 255, 120), size: .9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), b: fb, fp };
      scene.add(fireflies.pts);
    } else { // sun glare + clouds
      const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 245, 215), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); sunS.scale.set(120, 120, 1); sunS.position.set(-80, 85, -200); scene.add(sunS);
      const ct = cumulusTex(); for (let i = 0; i < 14; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .96, fog: false, depthWrite: false })); const cw = R(40, 90); c.scale.set(cw, cw * .5, 1); c.position.set(R(-120, 120), R(45, 70), -R(100, 260)); scene.add(c); }
    }

    // ---------------- the kayak + paddler (cute, simple)
    const boat = new THREE.Group(); world.add(boat);
    const rainbowTex = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d'); ['#F2D030', '#9B4FD0', '#2F8FD8', '#2FBF7A'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 16, 0, 16, 8); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; };
    const hullMat = col => col === 'rainbow' ? new THREE.MeshStandardMaterial({ map: rainbowTex(), roughness: .45 }) : M(col, { flatShading: false, roughness: .45 });
    let kcol = KAYAK_COLS.find(k => k[0] === opts.col) || KAYAK_COLS[0];
    const kb = buildKayak({ mat: hullMat(kcol[1]), cap: '#FFC93C' }); boat.add(kb.root); const paddle = kb.paddle;
    const boatLamp = night ? new THREE.PointLight('#FFD98A', 14, 16, 1.6) : null; if (boatLamp) { boatLamp.position.set(0, 1.6, -1.2); boat.add(boatLamp); }

    // ---------------- rivals: three AI paddlers (so there is a race, a podium and someone to beat)
    const RV = [['Kak Min', '#2FBF7A', 'rainbow', 4.18, '#D9A074', '#2A1A12'], ['Abang Pe', '#F2B032', '#F2B032', 3.92, '#C48A60', '#111111'], ['Wan', '#2F8FD8', '#2F8FD8', 3.68, '#E8B58A', '#7A4A22']].map((d, i) => {
      const k = buildKayak({ mat: hullMat(d[2]), skin: d[4], hair: d[5], cap: d[1], shirt: d[1], blade: ['#E03E36', '#2F8FD8', '#2FBF7A'][i] }); const g = k.root;
      world.add(g); return { g, k, pd: k.paddle, name: d[0], spd: d[3], x: cx(4) + [-4.6, 3.2, -1.6][i], z: 4, v: 0, lane: [-4.6, 3.2, -1.6][i], laneT: [-4.6, 3.2, -1.6][i], ph: i * 2.1, finT: null, h: 0 };
    });
    // wake rings
    const wakes = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 4; m.visible = false; scene.add(m); wakes.push({ m, t: 9 }); }

    const SPN = 48, spg = new THREE.BufferGeometry(), spp = new Float32Array(SPN * 3), spv = new Float32Array(SPN * 3), spl = new Float32Array(SPN); for (let i = 0; i < SPN; i++) spp[i * 3 + 1] = -9;
    spg.setAttribute('position', new THREE.BufferAttribute(spp, 3)); const sprayPts = new THREE.Points(spg, new THREE.PointsMaterial({ color: '#FFFFFF', size: .16, transparent: true, opacity: .9, depthWrite: false })); sprayPts.frustumCulled = false; scene.add(sprayPts); let spi = 0;
    const drops = (x, y, z, n) => { for (let k = 0; k < n; k++) { const i = spi++ % SPN; spp[i * 3] = x; spp[i * 3 + 1] = y; spp[i * 3 + 2] = z; spv[i * 3] = (Math.random() - .5) * 2.4; spv[i * 3 + 1] = 1.6 + Math.random() * 2; spv[i * 3 + 2] = (Math.random() - .5) * 2.4; spl[i] = 1; } };
    let wk = 0; const splash = (x, z) => { const w = wakes[wk++ % wakes.length]; w.t = 0; w.m.position.set(x, .06, z); w.m.visible = true; };

    // ---------------- state
    const S = { x: cx(0), z: 4, h: 0, vF: 0, vL: 0, yaw: 0, stam: 1, t: 0, hits: 0, stars: 0, last: '', lastT: -9, phase: 'intro', cd: 0, bump: 0, cp: 0, side: 0, paddleA: 0, slow: 0, shake: 0, finT: 0 };
    S.h = Math.atan2(cx(-30) - cx(0), 30) * .5;
    let raf = 0, last = performance.now(), killed = false;
    const done = r => { if (killed) return; killed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); renderer.dispose(); scene.traverse(o => { o.geometry?.dispose?.(); }); root.remove(); resolve(r); };
    const tip = (txt, col = '#fff') => { const e = $('kTip'); e.textContent = txt; e.style.color = col; e.style.opacity = '1'; clearTimeout(tip.t); tip.t = setTimeout(() => { e.style.opacity = '0'; }, 900); };

    function stroke(side) { // side -1 left, +1 right
      if (S.phase !== 'go') return; const dt = S.t - S.lastT; let k = .45 + .55 * S.stam, note = '';
      if (S.last && S.last !== side && dt < .95) { k *= 1.28; note = T_('Irama!'); } else if (S.last === side && dt < .55) k *= .7;
      if (S.stam < .08) k *= .5;
      S.vF += 1.5 * k; S.yaw += -side * .7 * k; S.stam = Math.max(0, S.stam - .075); S.last = side; S.lastT = S.t; S.side = side; S.paddleA = 1;
      sfx.click && sfx.click(); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* no haptics */ } const f = [Math.sin(S.h), -Math.cos(S.h)]; splash(S.x + f[0] * .2 - side * Math.cos(S.h) * 1.2, S.z + f[1] * .2 - side * Math.sin(S.h) * 1.2);
      drops(S.x - side * Math.cos(S.h) * 1.3, .1, S.z - side * Math.sin(S.h) * 1.3, 9); if (note) tip(note, '#FFE27A');
    }
    // NOTE: a left stroke (side -1) turns the boat to the right; heading h>0 faces +x. yaw += side*? so left stroke -> h increases:
    const bindBtn = (id, side) => { const b = $(id); const dn = e => { e.preventDefault(); b.classList.add('on'); stroke(side); }, up = () => b.classList.remove('on'); b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); };
    bindBtn('kL', -1); bindBtn('kR', 1);
    cv.addEventListener('pointerdown', e => { if (S.phase === 'go') stroke(e.clientX < window.innerWidth / 2 ? -1 : 1); });
    const kd = e => { if (e.repeat) return; if (e.key === 'a' || e.key === 'ArrowLeft') stroke(-1); else if (e.key === 'd' || e.key === 'ArrowRight') stroke(1); else if (e.key === 'Escape') quit(); };
    const ku = () => {}; window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    const quit = () => done({ quit: true });
    $('kX').onclick = () => { if (S.phase === 'go') { S.phase = 'pause'; card(`<h2>${T_('Jeda')}</h2><p>${T_('Keluar dari trek kayak?')}</p><button id="cRes">${T_('Sambung')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`); $('cRes').onclick = () => { $('kCard').innerHTML = ''; S.phase = 'go'; }; $('cQ').onclick = quit; } else quit(); };
    function card(html) { $('kCard').innerHTML = `<div class="card">${html}</div>`; }
    let fpv = false; try { fpv = localStorage.getItem('kayakFpv') === '1'; } catch (e) { /* no storage */ }
    const setView = () => { kb.setFirstPerson(fpv); $('kV').textContent = fpv ? T_('Pandangan: Dalam') : T_('Pandangan: Luar'); cam.init = false; try { localStorage.setItem('kayakFpv', fpv ? '1' : '0'); } catch (e) { /* no storage */ } };
    $('kV').onclick = () => { fpv = !fpv; setView(); };
    const best = opts.best || 0, fmt = t => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
    const showIntro = () => { card(`<h2>${T_('Kayak Kampung Pulau')}</h2><p>${T_('Ketuk Kiri dan Kanan berselang-seli untuk dayung lurus. Dayung kiri pusing ke kanan.')}</p><p>${T_('Elak kayu dan batu, ambil bintang, lalui pintu pos. Stamina habis? Rehat sekejap.')}</p><p style="font-size:13px">${T_('Sasaran')}: ${T_('Emas')} ≤ ${fmt(KAYAK_MEDALS.emas)} · ${T_('Perak')} ≤ ${fmt(KAYAK_MEDALS.perak)} · ${T_('Gangsa')} ≤ ${fmt(KAYAK_MEDALS.gangsa)}</p>${best ? `<p><b>${T_('Terbaik')}: ${best.toFixed(1)} s</b></p>` : ''}<div style="display:flex;gap:8px;justify-content:center;margin:8px 0" id="cCols">${KAYAK_COLS.map(k => `<button data-k="${k[0]}" aria-label="${k[0]}" style="min-height:0;width:44px;height:44px;border-radius:50%;margin:0;padding:0;border:4px solid ${k[0] === kcol[0] ? '#1A1B3A' : '#fff'};background:${k[1] === 'rainbow' ? 'conic-gradient(#F2D030,#9B4FD0,#2F8FD8,#2FBF7A,#F2D030)' : k[1]}"></button>`).join('')}</div><button id="cGo">${T_('Mula')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`); bindIntro(); };
    const bindIntro = () => {
      $('cCols').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; kcol = KAYAK_COLS.find(q => q[0] === b.dataset.k); kb.setHull(hullMat(kcol[1])); showIntro(); };
      $('cGo').onclick = () => { $('kCard').innerHTML = ''; S.phase = 'count'; S.cd = 3.2; }; $('cQ').onclick = quit;
    };
    showIntro();

    function finish() {
      S.phase = 'end'; const finalT = S.t + S.hits * 2, medal = finalT <= KAYAK_MEDALS.emas ? 'emas' : finalT <= KAYAK_MEDALS.perak ? 'perak' : finalT <= KAYAK_MEDALS.gangsa ? 'gangsa' : '';
      const place = 1 + RV.filter(r => r.finT != null && r.finT < S.t).length; const res = { quit: false, time: S.t, hits: S.hits, stars: S.stars, finalTime: finalT, medal, place, col: kcol[0] };
      const col = { emas: '#FFC93C', perak: '#C9D3DE', gangsa: '#D08A4A' }[medal] || '#9AA3B5';
      card(`<h2>${medal ? T_('Pingat') + ' ' + T_(medal[0].toUpperCase() + medal.slice(1)) : T_('Tamat!')}</h2><div style="width:64px;height:64px;border-radius:50%;margin:6px auto;background:${col};border:4px solid #1A1B3A"></div><p><b>${finalT.toFixed(1)} s</b> · ${T_('masa')} ${S.t.toFixed(1)} + ${S.hits} ${T_('perlanggaran')} × 2 s</p><p style="font:900 20px var(--display)">${T_('Kedudukan')} ${place}/4</p><p>${T_('Bintang')}: ${S.stars}/${stars.length}${best && finalT < best ? ' · <b>' + T_('Rekod baru!') + '</b>' : ''}</p><button id="cOk">${T_('Teruskan')}</button>`);
      $('cOk').onclick = () => done(res);
    }

    // ---------------- loop
    const cam = { p: new THREE.Vector3(), l: new THREE.Vector3() }; setView();
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; wu.uTime.value += dt;
      if ((opts.auto || (import.meta.env && import.meta.env.DEV && window.__kayakAuto)) && S.phase === 'go') { // headless test pilot: alternate strokes, steer toward the centre line ahead
        S._a = (S._a || 0) - dt; if (S._a <= 0) { S._a = .42; const ahead = cx(S.z - 12), want = Math.atan2(ahead - S.x, 12), err = want - S.h; stroke(err > .02 ? -1 : err < -.02 ? 1 : (S._s = -(S._s || 1))); } }
      if (S.phase === 'count') { S.cd -= dt; const n = Math.ceil(S.cd); $('kBig').textContent = S.cd > 0 ? (n > 0 ? String(n) : '') : T_('Dayung!'); if (S.cd <= 0) { S.phase = 'go'; setTimeout(() => { if ($('kBig')) $('kBig').textContent = ''; }, 700); } }
      if (S.phase === 'go') {
        S.t += dt;
        // physics: forward speed + lateral slip + yaw
        S.h += S.yaw * dt; S.yaw *= Math.exp(-2.8 * dt); S.vF *= Math.exp(-.42 * dt); if (S.slow > 0) { S.slow -= dt; S.vF *= Math.exp(-2.2 * dt); }
        S.vL *= Math.exp(-5 * dt);
        const fx = Math.sin(S.h), fz = -Math.cos(S.h), cur = .5;
        let vx = fx * S.vF + Math.cos(S.h) * S.vL, vz = fz * S.vF + Math.sin(S.h) * S.vL; vz -= cur;
        S.x += vx * dt; S.z += vz * dt;
        // stamina regen when gliding
        if (S.t - S.lastT > .45) S.stam = Math.min(1, S.stam + (S.stam < .1 ? .12 : .2) * dt);
        // banks: bounce
        const c = cx(S.z), w = hw(S.z) - .7, off = S.x - c;
        if (Math.abs(off) > w) { S.x = c + Math.sign(off) * w; S.vF *= .55; S.yaw += -Math.sign(off) * .5; if (S.bump <= 0) { S.bump = .5; S.shake = .3; sfx.error && sfx.error(); tip(T_('Tebing!'), '#FFB38A'); } }
        S.bump -= dt;
        // obstacles
        for (const o of obst) { if (o.hit) continue; const dx = S.x - o.x, dz = S.z - o.z; if (dx * dx + dz * dz < o.r * o.r) { if (o.kind === 'weed') { S.slow = .6; } else { o.hit = true; S.hits++; S.vF *= .3; S.shake = .45; S.yaw += (dx > 0 ? -1 : 1) * .5; tip(T_('Aduh! +2 s'), '#FF8A80'); sfx.error && sfx.error(); drops(S.x, .3, S.z, 16); try { navigator.vibrate && navigator.vibrate(40); } catch (e) { /* no haptics */ } } } }
        for (const s of stars) if (!s.got) { const dx = S.x - s.x, dz = S.z - s.z; if (dx * dx + dz * dz < 1.7) { s.got = true; s.m.visible = false; S.stars++; sfx.coin && sfx.coin(); } }
        for (const g of gates) if (!g.done && S.z < g.z) { g.done = true; g.ring.material.color.set('#7CFFB0'); S.cp++; tip(`${T_('Pos')} ${S.cp}/${gates.length} · ${S.t.toFixed(1)} s`, '#7CFFB0'); sfx.coin && sfx.coin(); }
        if (S.z < -L) finish();
        // rivals
        RV.forEach(r => { if (r.finT == null) { r.v += (r.spd * (1 + .06 * Math.sin(S.t * .9 + r.ph)) - r.v) * Math.min(1, dt * 1.2); r.z -= r.v * dt; if (r.z < -L) { r.finT = S.t; } let dodge = 0; for (const o of obst) { if (o.z < r.z && o.z > r.z - 11 && o.kind !== 'weed' && Math.abs(cx(o.z) + r.laneT - o.x) < 2.3) dodge = (o.x - (cx(o.z) + r.laneT) > 0 ? -1 : 1) * 2.8; } r.laneT = clamp(r.lane + dodge + Math.sin(S.t * .4 + r.ph) * 1.2, -(hw(r.z) - 1.6), hw(r.z) - 1.6); } r.x += (cx(r.z) + r.laneT - r.x) * Math.min(1, dt * 2.5); r.h = Math.atan2(cx(r.z - 1) - cx(r.z), 1); });
      } else if (S.phase === 'end') {
        RV.forEach(r => { if (r.z > -L - 12) { r.v *= .995; r.z -= r.v * dt; r.x += (cx(r.z) - r.x) * Math.min(1, dt * 2); r.h = Math.atan2(cx(r.z - 1) - cx(r.z), 1); } }); S.vF *= Math.exp(-1.2 * dt); S.x += Math.sin(S.h) * S.vF * dt; S.z -= Math.cos(S.h) * S.vF * dt; }
      // visuals
      RV.forEach(r => { r.g.position.set(r.x, Math.sin(wu.uTime.value * 1.5 + r.ph) * .03, r.z); r.g.rotation.y = -r.h; r.pd.rotation.set(0, 0, Math.sin(wu.uTime.value * 3.2 + r.ph) * .5); r.k.sync(); });
      for (let i = 0; i < SPN; i++) if (spl[i] > 0) { spl[i] -= dt * 1.4; spv[i * 3 + 1] -= 9 * dt; spp[i * 3] += spv[i * 3] * dt; spp[i * 3 + 1] += spv[i * 3 + 1] * dt; spp[i * 3 + 2] += spv[i * 3 + 2] * dt; if (spp[i * 3 + 1] < 0 || spl[i] <= 0) { spp[i * 3 + 1] = -9; spl[i] = 0; } } spg.attributes.position.needsUpdate = true;
      { const rk = 1 + RV.filter(r => r.finT != null || r.z < S.z).length; if (S.phase === 'go') S.rank = rk; $('kRk').textContent = (S.rank || 4) + '/4'; $('kSp').style.opacity = clamp((S.vF - 3) / 5, 0, .8); camera.fov += ((camera.aspect < .75 ? 66 : 52) + (fpv ? 8 : 0) + clamp(S.vF - 2, 0, 5) * 1.6 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
      for (const f of fishes) { const dz = f.z - S.z; if (dz > 22 || dz < -48) { f.m.root.visible = false; continue; } f.m.root.visible = true;
        const near = Math.hypot(S.x - (cx(f.z) + f.off + f.fx), dz); if (near < 4.5) f.flee = 1; f.flee = Math.max(0, f.flee - dt * .5);
        const sp = f.sp + f.flee * 3.2; f.z -= f.dir * sp * dt; if (f.flee > 0) f.fx += Math.sign(cx(f.z) + f.off + f.fx - S.x || 1) * f.flee * 2.2 * dt; f.ph += dt;
        const wob = Math.sin(f.ph * 1.3) * .35, px = cx(f.z) + f.off + f.fx + wob, ahead = cx(f.z - f.dir) + f.off + f.fx + Math.sin((f.ph + .1) * 1.3) * .35;
        f.m.root.position.set(px, f.y + Math.sin(f.ph * 2) * .04, f.z); f.m.root.rotation.y = -Math.atan2(-f.dir, ahead - px); f.m.update(dt, .25 + sp * .3); }
      boat.position.set(S.x, Math.sin(wu.uTime.value * 1.6) * .03, S.z); boat.rotation.y = -S.h; boat.rotation.z = -S.yaw * .12; wu.uBoat.value.set(S.x, S.z);
      S.paddleA = Math.max(0, S.paddleA - dt * 2.4); paddle.rotation.set(0, S.side * S.paddleA * .35, S.side * (Math.sin(S.paddleA * Math.PI) * .6)); kb.sync();
      for (const w of wakes) if (w.m.visible) { w.t += dt; const k = w.t / 1.1; w.m.scale.setScalar(1 + k * 3.2); w.m.material.opacity = (1 - k) * .55; if (k >= 1) w.m.visible = false; }
      buoys.forEach((b, i) => { b.position.y = .05 + Math.sin(wu.uTime.value * 1.4 + i) * .04; b.rotation.z = Math.sin(wu.uTime.value * 1.1 + i * 2) * .06; });
      stars.forEach(s => { if (!s.got) { s.m.rotation.y += dt * 2; s.m.position.y = .85 + Math.sin(wu.uTime.value * 2 + s.z) * .1; } });
      if (fireflies) { const p = fireflies.pts.geometry.attributes.position; fireflies.b.forEach((f, i) => { f[3] += dt; p.array[i * 3] = f[0] + Math.sin(f[3] * .7 + i) * .8; p.array[i * 3 + 1] = f[1] + Math.sin(f[3] * 1.3 + i * 2) * .4; }); p.needsUpdate = true; fireflies.pts.material.opacity = .7 + Math.sin(wu.uTime.value * 3) * .25; }
      // camera: behind and above, looks ahead along the river
      const fx2 = Math.sin(S.h), fz2 = -Math.cos(S.h), sp = clamp(S.vF / 7, 0, 1);
      const tp = new THREE.Vector3(S.x - fx2 * (6.2 + sp * 1.2), 2.9 + sp * .3, S.z - fz2 * (6.2 + sp * 1.2)), tl = new THREE.Vector3(S.x + fx2 * 8, .6, S.z + fz2 * 8);
      if (fpv) { tp.set(S.x - fx2 * .15, 1.08 + Math.sin(wu.uTime.value * 1.6) * .02, S.z - fz2 * .15); tl.set(S.x + fx2 * 10, .55, S.z + fz2 * 10); cam.p.copy(tp); cam.l.copy(tl); cam.init = true; }
      if (!cam.init) { cam.p.copy(tp); cam.l.copy(tl); cam.init = true; } if (!fpv) { cam.p.lerp(tp, 1 - Math.exp(-5 * dt)); cam.l.lerp(tl, 1 - Math.exp(-8 * dt)); }
      camera.position.copy(cam.p); if (S.shake > 0) { S.shake -= dt; camera.position.x += (Math.random() - .5) * S.shake * .5; camera.position.y += (Math.random() - .5) * S.shake * .4; } camera.lookAt(cam.l); if (import.meta.env && import.meta.env.DEV && window.__kcam) { camera.position.set(S.x + window.__kcam[0], window.__kcam[1], S.z + window.__kcam[2]); camera.lookAt(S.x, .5, S.z); }
      // HUD
      $('kT').textContent = S.t.toFixed(1) + ' s'; $('kS').textContent = '★ ' + S.stars; $('kH').textContent = '⚠ ' + S.hits; $('kP').style.width = clamp(-S.z / L * 100, 0, 100) + '%'; $('kD').style.left = clamp(-S.z / L * 100, 0, 100) + '%'; RV.forEach((r, i) => { $('kD' + i).style.left = clamp(-r.z / L * 100, 0, 100) + '%'; });
      const st = $('kSt'); st.style.width = Math.round(S.stam * 100) + '%'; st.style.background = S.stam > .5 ? '#4BE08A' : S.stam > .2 ? '#FFC93C' : '#FF5A4A';
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);
    if (import.meta.env && import.meta.env.DEV) window.__kayak = { S, fishes, finish, skipTo: z => { S.z = z; S.x = cx(z); } };
  });
}

// Kayak at Min House Camp (Kampung Pulau, Kubang Kerian): a 3D canoe-slalom run down a winding river (gates, current, eddies, rapids).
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
export const KAYAK_MEDALS = { emas: 125, perak: 150, gangsa: 185 }; // final time (s) thresholds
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
    hud.innerHTML = `<style>#kayak .kz{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));width:min(40vw,170px);height:min(24vh,190px);border-radius:28px;border:2px dashed rgba(255,255,255,.4);background:rgba(255,255,255,.06);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:12px;gap:2px;font:800 13px var(--body,system-ui);color:rgba(255,255,255,.85);transition:opacity .4s,background .15s;pointer-events:none}#kayak .kz.on{background:rgba(255,255,255,.22)}#kayak .kz b{font-size:30px;line-height:1;animation:kzb 1.1s ease-in-out infinite}@keyframes kzb{50%{transform:translateY(8px)}}#kayak .kb{pointer-events:auto;position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));width:min(44vw,180px);height:min(30vw,130px);max-height:16vh;border-radius:28px;border:2px solid rgba(255,255,255,.45);background:rgba(255,255,255,.10);color:rgba(255,255,255,.85);font:900 26px var(--display,system-ui);text-shadow:0 1px 3px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;flex-direction:column;box-shadow:none;touch-action:none}#kayak .kb:active,#kayak .kb.on{background:rgba(255,255,255,.28);transform:none;box-shadow:none}#kayak .kb small{opacity:.8;font:700 11px var(--body,system-ui)}#kayak .pill{background:rgba(10,18,48,.72);border:2px solid rgba(255,255,255,.7);border-radius:999px;padding:6px 10px;font:800 14px var(--body,system-ui);white-space:nowrap}#kayak .card{pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,380px);background:#FFF7E6;color:#1A1B3A;border:4px solid #1A1B3A;border-radius:24px;padding:18px;text-align:center;text-shadow:none;box-shadow:0 10px 0 rgba(0,0,0,.3)}#kayak .card h2{margin:0 0 6px;font:900 28px var(--display,system-ui)}#kayak .card p{margin:6px 0;font:700 14px/1.35 var(--body,system-ui)}#kayak .card button{pointer-events:auto;margin-top:10px;min-height:48px;padding:0 22px;border-radius:16px;border:3px solid #1A1B3A;background:#FFC93C;font:900 18px var(--display,system-ui);color:#1A1B3A}#kayak .card button.line{background:#fff}#kayak .big{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 88px var(--display,system-ui)}#kayak .tip{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 30px var(--display,system-ui);opacity:0;transition:opacity .25s}</style>
      <div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:8px;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:5px"><span class="pill" id="kT">0.0 s</span><span class="pill" id="kPn">+0 s</span><span class="pill" id="kG">1/17</span></div><div style="display:flex;gap:6px"><button id="kV" aria-label="Pandangan" style="pointer-events:auto;width:44px;height:44px;border-radius:50%;border:3px solid #fff;background:rgba(10,18,48,.72);color:#fff;font:900 20px system-ui">&#128065;</button><button id="kX" style="pointer-events:auto;width:44px;height:44px;border-radius:50%;border:3px solid #fff;background:rgba(10,18,48,.72);color:#fff;font:900 20px system-ui">&#10005;</button></div></div>
      <div style="position:absolute;left:14px;right:14px;top:calc(62px + env(safe-area-inset-top))"><div style="position:relative;height:10px"><div style="position:absolute;inset:0;border-radius:6px;background:rgba(0,0,0,.35);overflow:hidden"><i id="kP" style="display:block;height:100%;width:0;background:#FFC93C"></i></div><b id="kD" style="position:absolute;top:-4px;left:0;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:#E83E9A;border:3px solid #fff"></b></div></div>
      <div id="kAr" style="position:absolute;left:50%;transform:translateX(-50%);top:calc(86px + env(safe-area-inset-top));display:flex;align-items:center;gap:8px;opacity:0;transition:opacity .3s"><div style="width:44px;height:44px;border-radius:50%;background:rgba(10,18,48,.6);border:2px solid rgba(255,255,255,.6);display:grid;place-items:center"><i id="kArI" style="width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:20px solid #4BE08A"></i></div><span class="pill" id="kArT">0 m</span></div>
      <div id="kSp" style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 48%,rgba(255,255,255,0) 45%,rgba(255,255,255,.35) 100%)"></div><div id="kBig" class="big"></div><div id="kTip" class="tip"></div>
      <div style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(min(24vh,190px) + 30px + env(safe-area-inset-bottom));width:min(50vw,200px)"><div style="height:10px;border-radius:7px;background:rgba(0,0,0,.4);overflow:hidden;border:2px solid rgba(255,255,255,.6)"><i id="kSt" style="display:block;height:100%;width:100%;background:#4BE08A"></i></div></div>
      <div class="kz" id="kzL" style="left:14px"><b>&#8595;</b>${T_('Seret: dayung kiri')}</div><div class="kz" id="kzR" style="right:14px"><b>&#8595;</b>${T_('Seret: dayung kanan')}</div><div id="kCard"></div>`;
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
    for (const z of [-40, -120, -200, -280, -360]) { const s2 = (z / 40) % 2 ? 1 : -1, x = cx(z) + s2 * (hw(z) + 9), g2 = new THREE.Group(); for (const q of [-1, 1]) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 3.4, 6), M('#3A3A44')); pp.position.set(q * 3.1, 1.7, 0); g2.add(pp); } const bd = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), new THREE.MeshBasicMaterial({ map: campBannerTex({ line: 'KAYAK · ATV' }), side: THREE.DoubleSide })); bd.position.y = 4.2; g2.add(bd); g2.position.set(x, 0, z); g2.rotation.y = -s2 * 1.1; world.add(g2); }
    // ---------------- banners
    const banner = (x, y, z, w, h, line, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: campBannerTex({ line }), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = rot; world.add(m); return m; };
    const post = (x, h, z) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, h, 6), M('#3A3A44')); p.position.set(x, h / 2, z); world.add(p); };
    const gate = (z, line, big) => { const c = cx(z), w = hw(z) + 2.4; post(c - w, 7, z); post(c + w, 7, z); const bw = w * 2 + .4, bh = Math.min(3.8, bw * .31), b = banner(c, 5.0, z, bh * 3.2, bh, line); const bar = new THREE.Mesh(new THREE.BoxGeometry(bw + .4, .25, .25), M('#3A3A44')); bar.position.set(c, 7, z); world.add(bar); if (big) { for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.3, .6, 3), new THREE.MeshBasicMaterial({ color: ['#E03E36', '#FFC93C', '#2F8FD8', '#2FBF7A'][i % 4] })); f.rotation.x = Math.PI; f.position.set(c - w + i * (w * 2 / 13), 6.6 - Math.sin(i / 13 * Math.PI) * .5, z + .1); world.add(f); } } return b; };
    const pavilion = z => { const c = cx(z), w = hw(z) + 2.4, bw = w * 2 + 3; // like the real camp: black posts, grey gable roof, blue trusses, yellow lettering, blue pontoon floats
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 6, 6), M('#1D1D22')); p.position.set(c + sx * w, 3, z + sz * 1.6); world.add(p); }
      for (const sz of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(bw + 2, .16, 2.4), M('#59636C')); r.position.set(c, 6.4, z + sz * 1.0); r.rotation.x = sz * .3; world.add(r); const f = new THREE.Mesh(new THREE.BoxGeometry(bw + 2.2, .3, .2), M('#CFC8A8')); f.position.set(c, 6.0, z + sz * 2.0); world.add(f); }
      for (let i = 0; i <= 6; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.14, .14, 3.2), M('#3B8FD8')); t.position.set(c - w + i * (w * 2 / 6), 5.9, z); world.add(t); }
      const lt = new THREE.Mesh(new THREE.PlaneGeometry(9, 9 / 5), new THREE.MeshBasicMaterial({ map: (() => { const cc = document.createElement('canvas'); cc.width = 1024; cc.height = 205; const g = cc.getContext('2d'); g.fillStyle = 'rgba(42,111,181,.0)'; g.fillRect(0, 0, 1024, 205); g.fillStyle = '#FFD43B'; g.strokeStyle = '#8A6A00'; g.lineWidth = 6; g.font = '900 150px "Baloo 2",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('MIN HOUSE CAMP', 512, 108); g.fillText('MIN HOUSE CAMP', 512, 108); const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, side: THREE.DoubleSide })); lt.position.set(c, 6.1, z + 1.7); world.add(lt);
      banner(c, 4.7, z + 1.65, 6.4, 2.0, 'KAYAK · ATV');
      for (let i = 0; i < 6; i++) { const pf = new THREE.Mesh(new THREE.BoxGeometry(2.4, .3, 2.4), M('#2F6FD0')); pf.position.set(c + (i % 2 ? 1 : -1) * (w - 1.2) + (i > 3 ? 0 : 0), .02, z - 4 - Math.floor(i / 2) * 2.6); world.add(pf); } };
    pavilion(-16); gate(-L, 'TAHNIAH · GARISAN TAMAT', true);
    for (const z of [-60, -150, -240, -330]) { const s = z % 2 ? 1 : -1, x = cx(z) + s * (hw(z) + 2.6); post(x - 4.1, 4.4, z); post(x + 4.1, 4.4, z); banner(x, 3.1, z - .1, 8.2, 2.6, 'KAYAK · ATV'); }

    // ---------------- slalom course. Rules follow real canoe slalom (gates hung on wires over the river; green = pass downstream, red = pass upstream from an eddy;
    // touching a pole costs a penalty, missing a gate a bigger one), shortened for phones. Current is faster mid-channel, a rapids stretch speeds it up, and eddies behind rocks flow upstream.
    const RAP = [250, 322]; // rapids zone, distance from the start (m)
    const obst = [], gates = [], eddies = [];
    const rockM = M(night ? '#4A4E58' : '#7C8088'), moss = M(night ? '#2A4A2A' : '#5E7A3A');
    const mkRock = (x, z, r, tall = 1) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), rockM); m.scale.set(1.15, .75 * tall, 1); m.position.set(x, r * .25, z); m.rotation.y = R(0, 6); world.add(m); const cap = new THREE.Mesh(new THREE.SphereGeometry(r * .55, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), moss); cap.position.set(x, r * .25 + r * .42, z); cap.scale.y = .5; world.add(cap);
      const foam = new THREE.Mesh(new THREE.RingGeometry(r * .95, r * 1.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .45, depthWrite: false })); foam.position.set(x, .07, z); foam.renderOrder = 3; world.add(foam); obst.push({ x, z, r: r * 1.12, kind: 'rock', m, foam }); };
    const strip = (h0, h1, n) => { const out = []; for (let i = 0; i < n; i++) out.push(h0 + (h1 - h0) * i / (n - 1)); return out; };
    const poleCol = { g: ['#1FA84A', '#FFFFFF'], r: ['#E03E36', '#FFFFFF'] };
    const numTex = (n, col) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = col; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '900 72px "Baloo 2",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const cableM = M('#2A2C34', { roughness: .6 }), GHW = 1.75; let gateNo = 0;
    const mkGate = (type, x, z) => {
      const n = ++gateNo, grp = new THREE.Group(); grp.position.set(x, 0, z); world.add(grp); const col = poleCol[type], poles = [];
      const wy = 4.9, cw = hw(z) + 2.2, cb = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 4), cableM); cb.rotation.z = Math.PI / 2; cb.scale.y = cw * 2; cb.position.set(cx(z) - x, wy, 0); grp.add(cb);
      for (const sx of [-1, 1]) { const px = cx(z) - x + sx * cw, pl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, wy + .3, 6), M('#3A3A44')); pl.position.set(px, wy / 2, 0); grp.add(pl); }
      for (const s of [-1, 1]) { const pg = new THREE.Group(); pg.position.set(s * GHW, wy, 0); grp.add(pg);
        const line = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, wy - 2.6, 4), cableM); line.position.y = -(wy - 2.6) / 2; pg.add(line);
        for (let k = 0; k < 6; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .44, 8), M(col[k % 2], { roughness: .5 })); seg.position.y = -(wy - 2.6) - .22 - k * .44; pg.add(seg); }
        poles.push({ g: pg, x: x + s * GHW, z, sw: 0, hit: 0 }); }
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(n, type === 'g' ? '#1FA84A' : '#E03E36'), depthWrite: false })); tag.scale.set(1.0, 1.0, 1); tag.position.set(0, 3.5, 0); grp.add(tag);
      if (type === 'r') { const ar = new THREE.Mesh(new THREE.ConeGeometry(.28, .6, 3), new THREE.MeshBasicMaterial({ color: '#E03E36' })); ar.position.set(0, 4.2, 0); grp.add(ar); }
      gates.push({ n, type, x, z, d: -z, done: false, state: '', poles, grp });
    };
    { const gd = [40, 62, 84, 106, 150, 172, 194, 236, 258, 280, 322, 344, 366, 390], rd = [128, 214, 300], specs = []; let sg = 1;
      gd.forEach(d => { const z = -d, w = hw(z) - 2.4; sg = -sg; specs.push({ d, type: 'g', x: cx(z) + sg * R(.18, .6) * w, z }); });
      rd.forEach((d, i) => { const z0 = -d, s = i % 2 ? 1 : -1, rx = cx(z0) + s * (hw(z0) - 3.2); mkRock(rx, z0, 1.35, 1.2); const ez = z0 - 3.4; eddies.push({ x: rx, z: ez, R: 3.8 }); specs.push({ d: -ez, type: 'r', x: rx - s * .3, z: ez }); });
      specs.sort((a, b) => a.d - b.d).forEach(q => mkGate(q.type, q.x, q.z)); }
    gates.sort((a, b) => a.d - b.d); gates.forEach((g, i) => { g.idx = i; });
    // rapids: a few rocks in the channel plus standing-wave foam bands
    [[262, -.55], [276, .5], [290, -.2], [310, .62], [318, -.6]].forEach(([d, f], i) => { const z = -d; if (gates.some(g => Math.abs(g.d - d) < 5 && Math.abs(g.x - (cx(z) + f * hw(z))) < 4)) return; mkRock(cx(z) + f * (hw(z) - 2.6), z, .95); eddies.push({ x: cx(z) + f * (hw(z) - 2.6), z: z - 2.4, R: 2.1 }); });
    const foamTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 46; i++) { const x = R(10, 246), y = R(12, 52), r = R(5, 15), gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const foams = []; for (let i = 0; i < 16; i++) { const d = RAP[0] + 4 + (i / 15) * (RAP[1] - RAP[0] - 8), z = -d, w = hw(z) * 1.5; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: .0, depthWrite: false })); m.position.set(cx(z) + R(-.4, .4) * hw(z), .08, z); m.rotation.y = R(-.3, .3); m.renderOrder = 3; world.add(m); foams.push({ m, z0: z, ph: R(0, 6), dz: R(-1, 1) }); }
    // logs and weed between the gates (kept clear of the gates themselves)
    { const logG = new THREE.CylinderGeometry(.34, .34, 3.4, 8), patchG = new THREE.CircleGeometry(1.6, 9);
      for (let d = 52; d < L - 30; d += R(18, 30)) { const z = -d; if (gates.some(g => Math.abs(g.d - d) < 9) || (d > RAP[0] - 6 && d < RAP[1] + 6)) continue; const c = cx(z), lane = R(-1, 1) * (hw(z) - 2.8), k = rnd();
        if (k < .5) { const m = new THREE.Mesh(logG, M('#6A4A2E')); m.rotation.z = Math.PI / 2; m.rotation.y = R(-.7, .7); m.position.set(c + lane, .0, z); world.add(m); obst.push({ x: c + lane, z, r: 1.6, kind: 'log', m }); }
        else { const m = new THREE.Mesh(patchG, M('#4F9A3A', { side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(c + lane, .06, z); m.scale.setScalar(R(.9, 1.5)); world.add(m); obst.push({ x: c + lane, z, r: 1.9, kind: 'weed', m }); } } }
    // egrets gliding along the river
    const birds = []; { const wm = M('#FFFFFF', { roughness: .9, side: THREE.DoubleSide }), bm = M('#F2B032'), wing = new THREE.PlaneGeometry(.8, .32);
      for (let i = 0; i < 5; i++) { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), wm); body.scale.set(.8, .7, 1.7); g.add(body); const nk = new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, .5, 5), wm); nk.position.set(0, .12, -.34); nk.rotation.x = -.9; g.add(nk); const bk = new THREE.Mesh(new THREE.ConeGeometry(.04, .24, 5), bm); bk.rotation.x = -Math.PI / 2; bk.position.set(0, .3, -.66); g.add(bk);
        const wl = new THREE.Mesh(wing, wm), wr = new THREE.Mesh(wing, wm); wl.position.x = -.46; wr.position.x = .46; const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr); g.add(pl, pr); g.rotation.order = 'YXZ'; world.add(g); birds.push({ g, pl, pr, off: R(-7, 7), z: -R(10, 160), y: R(5, 9), sp: R(3.5, 5.5), ph: R(0, 6) }); } }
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

    // wake rings
    const wakes = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 4; m.visible = false; scene.add(m); wakes.push({ m, t: 9 }); }

    const SPN = 48, spg = new THREE.BufferGeometry(), spp = new Float32Array(SPN * 3), spv = new Float32Array(SPN * 3), spl = new Float32Array(SPN); for (let i = 0; i < SPN; i++) spp[i * 3 + 1] = -9;
    spg.setAttribute('position', new THREE.BufferAttribute(spp, 3)); const sprayPts = new THREE.Points(spg, new THREE.PointsMaterial({ color: '#FFFFFF', size: .16, transparent: true, opacity: .9, depthWrite: false })); sprayPts.frustumCulled = false; scene.add(sprayPts); let spi = 0;
    const drops = (x, y, z, n) => { for (let k = 0; k < n; k++) { const i = spi++ % SPN; spp[i * 3] = x; spp[i * 3 + 1] = y; spp[i * 3 + 2] = z; spv[i * 3] = (Math.random() - .5) * 2.4; spv[i * 3 + 1] = 1.6 + Math.random() * 2; spv[i * 3 + 2] = (Math.random() - .5) * 2.4; spl[i] = 1; } };
    let wk = 0; const splash = (x, z) => { const w = wakes[wk++ % wakes.length]; w.t = 0; w.m.position.set(x, .06, z); w.m.visible = true; };

    // ---------------- water: current field (m/s). Faster mid-channel, faster in the rapids, reversed inside eddies behind rocks.
    const dcx = z => cx(z + .5) - cx(z - .5);
    const flowAt = (x, z, t) => {
      const c = cx(z), w = hw(z), off = clamp((x - c) / w, -1, 1), d = -z; let sp = .8 * (.55 + .6 * (1 - off * off)), rap = 0;
      if (d > RAP[0] && d < RAP[1]) { rap = Math.sin(Math.PI * (d - RAP[0]) / (RAP[1] - RAP[0])); sp *= 1 + 1.05 * rap; }
      const dc = dcx(z), n = Math.hypot(dc, 1); let ux = -dc / n * sp + Math.sin(z * .8 + t * 2.2) * .28 * rap, uz = -1 / n * sp;
      for (const e of eddies) { const dx = x - e.x, dz = z - e.z, r = Math.hypot(dx, dz); if (r < e.R) { const k = Math.pow(1 - r / e.R, .6); uz = uz * (1 - k) + 1.5 * k; ux = ux * (1 - k) - dx * .12 * k; } }
      return [ux, uz];
    };
    // ---------------- state
    const S = { x: cx(0), z: 4, h: 0, vx: 0, vz: -.8, w: 0, stam: 1, t: 0, pen: 0, touches: 0, clean: 0, missed: 0, hits: 0, phase: 'intro', cd: 0, bump: 0, shake: 0, side: 1, p: 0, act: 0, rec: 0, tw: 0, lastStroke: -9, auto: null, drag: null, view: 3, ng: 0 };
    S.h = Math.atan2(cx(-30) - cx(0), 30) * .5; S.camH = S.h;
    let raf = 0, last = performance.now(), killed = false;
    const done = r => { if (killed) return; killed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('keydown', kd); renderer.dispose(); scene.traverse(o => { o.geometry?.dispose?.(); }); root.remove(); resolve(r); };
    const tip = (txt, col = '#fff') => { const e = $('kTip'); e.textContent = txt; e.style.color = col; e.style.opacity = '1'; clearTimeout(tip.t); tip.t = setTimeout(() => { e.style.opacity = '0'; }, 1000); };
    const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* no haptics */ } };
    const bladeTip = s => { boat.updateMatrixWorld(true); paddle.updateMatrix(); return boat.localToWorld(new THREE.Vector3(s * 1.1, 0, 0).applyMatrix4(paddle.matrix)); };

    // ---------------- paddling. A stroke is a drag: down the screen on the left or right half pulls the blade from the bow to the hip on that side.
    // Longer and faster = more thrust; dragging wide of the hull (a sweep) turns the boat more and drives it less; dragging up is a back stroke (brakes, turns the other way).
    function applyStroke(s, dp, dt, reach) {
      if (!dp || S.phase !== 'go') return; const rate = Math.abs(dp) / Math.max(dt, .008), tired = S.stam < .12 ? .55 : .72 + .28 * S.stam;
      const eff = clamp(.35 + rate / 3.2, .35, 1.15) * tired, sweep = clamp(reach, 0, 1), th = dp * 1.55 * eff * (1 - .45 * sweep) * (dp > 0 ? 1 : .7);
      S.vx += Math.sin(S.h) * th; S.vz += -Math.cos(S.h) * th; S.w += -s * dp * (.5 + 1.25 * sweep) * eff; S.stam = Math.max(0, S.stam - Math.abs(dp) * .07); S.lastStroke = S.t; S.side = s; S.act = 1;
    }
    const startAuto = (s, reach = .3) => { if (S.phase !== 'go' || S.auto || S.drag) return; S.auto = { s, p: 0, reach }; S.side = s; sfx.click && sfx.click(); buzz(8); };
    cv.addEventListener('pointerdown', e => { if (S.phase !== 'go') return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ok */ } const side = e.clientX < window.innerWidth / 2 ? -1 : 1; S.drag = { id: e.pointerId, s: side, x0: e.clientX, y0: e.clientY, t0: performance.now(), p: 0, pp: 0, reach: 0, moved: 0, pend: 0 }; S.side = side; S.auto = null; document.getElementById('kz' + (side < 0 ? 'L' : 'R'))?.classList.add('on'); });
    cv.addEventListener('pointermove', e => { const d = S.drag; if (!d || d.id !== e.pointerId) return; const H = window.innerHeight, Wd = window.innerWidth; d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x0, e.clientY - d.y0)); const q = (e.clientY - d.y0) / (H * .24);
      if (!d.mode && d.moved > 10) d.mode = q < 0 ? 'back' : 'fwd'; if (d.mode === 'fwd') { const np = Math.max(d.p, Math.min(q, 1.02)); d.pend += np - d.p; d.p = np; } else if (d.mode === 'back') { const np = Math.min(d.p, Math.max(q, -1.02)); d.pend += np - d.p; d.p = np; } d.reach = clamp(((e.clientX - d.x0) * d.s) / (Wd * .16), 0, 1); });
    const endDrag = e => { const d = S.drag; if (!d || (e && d.id !== e.pointerId)) return; if (d.moved < 14 && performance.now() - d.t0 < 300) { S.drag = null; startAuto(d.s, .3); } else { S.drag = null; S.rec = .22; } document.getElementById('kzL')?.classList.remove('on'); document.getElementById('kzR')?.classList.remove('on'); };
    cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
    const kd = e => { if (e.repeat) return; if (e.key === 'a' || e.key === 'ArrowLeft') startAuto(-1, e.shiftKey ? 1 : .3); else if (e.key === 'd' || e.key === 'ArrowRight') startAuto(1, e.shiftKey ? 1 : .3); else if (e.key === 'v') toggleView(); else if (e.key === 'Escape') quit(); };
    window.addEventListener('keydown', kd);
    const quit = () => done({ quit: true });
    $('kX').onclick = () => { if (S.phase === 'go') { S.phase = 'pause'; card(`<h2>${T_('Jeda')}</h2><p>${T_('Keluar dari trek kayak?')}</p><button id="cRes">${T_('Sambung')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`); $('cRes').onclick = () => { $('kCard').innerHTML = ''; S.phase = 'go'; }; $('cQ').onclick = quit; } else quit(); };
    const toggleView = () => { S.view = S.view === 3 ? 1 : 3; kb.setFirstPerson(S.view === 1); $('kV').textContent = S.view === 3 ? '\u{1F441}' : '\u{1F6F6}'; };
    $('kV').onclick = toggleView;
    function card(html) { $('kCard').innerHTML = `<div class="card">${html}</div>`; }
    const best = opts.best || 0, fmt = t => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
    const showIntro = () => { card(`<h2>${T_('Slalom Kampung Pulau')}</h2><p>${T_('Seret jari ke bawah di kiri atau kanan skrin untuk mendayung. Dayung kiri pusing ke kanan. Ketuk untuk dayung pendek.')}</p><p>${T_('Lalui pintu hijau ke hilir. Pintu merah di belakang batu: masuk pusaran dan naik ke hulu. Kena tiang +2 s, terlepas pintu +10 s.')}</p><p style="font-size:13px">${T_('Sasaran')}: ${T_('Emas')} ≤ ${fmt(KAYAK_MEDALS.emas)} · ${T_('Perak')} ≤ ${fmt(KAYAK_MEDALS.perak)} · ${T_('Gangsa')} ≤ ${fmt(KAYAK_MEDALS.gangsa)}</p>${best ? `<p><b>${T_('Terbaik')}: ${best.toFixed(1)} s</b></p>` : ''}<div style="display:flex;gap:8px;justify-content:center;margin:8px 0" id="cCols">${KAYAK_COLS.map(k => `<button data-k="${k[0]}" aria-label="${k[0]}" style="min-height:0;width:44px;height:44px;border-radius:50%;margin:0;padding:0;border:4px solid ${k[0] === kcol[0] ? '#1A1B3A' : '#fff'};background:${k[1] === 'rainbow' ? 'conic-gradient(#F2D030,#9B4FD0,#2F8FD8,#2FBF7A,#F2D030)' : k[1]}"></button>`).join('')}</div><button id="cGo">${T_('Mula')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`);
      $('cCols').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; kcol = KAYAK_COLS.find(q => q[0] === b.dataset.k); kb.setHull(hullMat(kcol[1])); showIntro(); };
      $('cGo').onclick = () => { $('kCard').innerHTML = ''; S.phase = 'count'; S.cd = 3.2; }; $('cQ').onclick = quit; };
    showIntro();

    function finish() {
      S.phase = 'end'; const finalT = S.t + S.pen, medal = finalT <= KAYAK_MEDALS.emas ? 'emas' : finalT <= KAYAK_MEDALS.perak ? 'perak' : finalT <= KAYAK_MEDALS.gangsa ? 'gangsa' : '';
      const place = medal === 'emas' ? 1 : medal === 'perak' ? 2 : medal === 'gangsa' ? 3 : 4; const res = { quit: false, time: S.t, hits: S.hits, stars: S.clean, gates: gates.length, penalty: S.pen, finalTime: finalT, medal, place, col: kcol[0] };
      const col = { emas: '#FFC93C', perak: '#C9D3DE', gangsa: '#D08A4A' }[medal] || '#9AA3B5';
      card(`<h2>${medal ? T_('Pingat') + ' ' + T_(medal[0].toUpperCase() + medal.slice(1)) : T_('Tamat!')}</h2><div style="width:64px;height:64px;border-radius:50%;margin:6px auto;background:${col};border:4px solid #1A1B3A"></div><p><b>${finalT.toFixed(1)} s</b> · ${T_('masa')} ${S.t.toFixed(1)} + ${S.pen} s ${T_('penalti')}</p><p>${T_('Pintu bersih')}: ${S.clean}/${gates.length} · ${T_('Kena tiang')}: ${S.touches} · ${T_('Terlepas')}: ${S.missed}</p>${best && finalT < best ? `<p><b>${T_('Rekod baru!')}</b></p>` : ''}<button id="cOk">${T_('Teruskan')}</button>`);
      $('cOk').onclick = () => done(res);
    }
    const gateDone = (g, st, msg, col) => { g.done = true; g.state = st; S.ng++; tip(msg, col); if (st === 'clean') { S.clean++; sfx.coin && sfx.coin(); } else { S.pen += st === 'touch' ? 2 : st === 'miss' ? (g.type === 'r' ? 6 : 10) : 0; if (st === 'touch') S.touches++; else S.missed++; sfx.error && sfx.error(); buzz(30); } g.poles.forEach(p => { p.col = st; }); };

    // ---------------- loop
    const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), init: false }; kb.setFirstPerson(false);
    const prev = { x: S.x, z: S.z }; let wakeT = 0, strokeFx = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame); const dt = Math.min((import.meta.env && import.meta.env.DEV && window.__kdt) || .05, (now - last) / 1000); last = now; wu.uTime.value += dt; const T0 = wu.uTime.value;
      if ((opts.auto || (import.meta.env && import.meta.env.DEV && window.__kayakAuto)) && S.phase === 'go' && !S.auto) { // headless test pilot: aims at the next green gate, alternating sides
        const g = gates.find(q => !q.done && q.type === 'g' && q.z < S.z + 2), ax = g && S.z - g.z < 30 ? g.x : cx(S.z - 14), az = g && S.z - g.z < 30 ? g.z : S.z - 14, want = Math.atan2(ax - S.x, S.z - az), err = Math.atan2(Math.sin(want - S.h), Math.cos(want - S.h)); S._s = -(S._s || 1);
        startAuto(err > .07 ? -1 : err < -.07 ? 1 : S._s, Math.abs(err) > .3 ? .9 : .25); }
      if (S.phase === 'count') { S.cd -= dt; const n = Math.ceil(S.cd); $('kBig').textContent = S.cd > 0 ? (n > 0 ? String(n) : '') : T_('Dayung!'); if (S.cd <= 0) { S.phase = 'go'; setTimeout(() => { if ($('kBig')) $('kBig').textContent = ''; }, 700); } }
      if (S.phase === 'go' || S.phase === 'end') {
        const go = S.phase === 'go'; if (go) S.t += dt;
        // strokes: finger drag or an automatic short stroke
        if (go) { const d = S.drag; if (d && d.pend) { applyStroke(d.s, d.pend, dt, d.reach); d.pend = 0; } if (S.auto) { const a = S.auto, np = a.p + dt / .3; applyStroke(a.s, Math.min(1, np) - a.p, dt, a.reach); a.p = Math.min(1, np); if (np >= 1.25) { S.auto = null; S.rec = .2; } } }
        // physics: the hull moves through moving water. Little drag along its length, a lot sideways (the keel), so it tracks like a real kayak.
        const hx = Math.sin(S.h), hz = -Math.cos(S.h), rx = Math.cos(S.h), rz = Math.sin(S.h); const [ux, uz] = flowAt(S.x, S.z, T0);
        let ax = S.vx - ux, az = S.vz - uz, vf = ax * hx + az * hz, vr = ax * rx + az * rz;
        vf -= (.2 * vf + .09 * vf * Math.abs(vf)) * dt; vr -= 3.9 * vr * dt; if (S.slowT > 0) { S.slowT -= dt; vf *= Math.exp(-2 * dt); }
        S.vx = ux + hx * vf + rx * vr; S.vz = uz + hz * vf + rz * vr; S.h += S.w * dt; S.w *= Math.exp(-2.1 * dt);
        const rapF = (-S.z > RAP[0] && -S.z < RAP[1]) ? 1 : 0; if (rapF) { S.vx += Math.sin(T0 * 3.1 + S.z * .5) * .9 * dt; S.w += Math.sin(T0 * 2.3 + S.z * .3) * .35 * dt; }
        prev.x = S.x; prev.z = S.z; S.x += S.vx * dt; S.z += S.vz * dt;
        if (go) { if (S.t - S.lastStroke > .5) S.stam = Math.min(1, S.stam + (S.stam < .1 ? .1 : .18) * dt);
          // banks
          const c = cx(S.z), w = hw(S.z) - .7, off = S.x - c; if (Math.abs(off) > w) { S.x = c + Math.sign(off) * w; S.vx *= -.2; S.vz *= .75; S.w += -Math.sign(off) * .35; if (S.bump <= 0) { S.bump = .6; S.shake = .3; sfx.error && sfx.error(); tip(T_('Tebing!'), '#FFB38A'); buzz(20); } } S.bump -= dt;
          // rocks, logs, weed
          for (const o of obst) { const dx = S.x - o.x, dz = S.z - o.z, rr = o.r + .35, d2 = dx * dx + dz * dz; if (d2 < rr * rr) { if (o.kind === 'weed') { S.slowT = .5; continue; } const dd = Math.sqrt(d2) || .01, nx = dx / dd, nz = dz / dd; S.x = o.x + nx * rr; S.z = o.z + nz * rr; const vn = S.vx * nx + S.vz * nz; if (vn < 0) { S.vx -= 1.4 * vn * nx; S.vz -= 1.4 * vn * nz; } S.w += (nx > 0 ? -1 : 1) * .4; if (!o.hit) { o.hit = true; S.hits++; S.pen += 2; S.shake = .45; tip(T_('Aduh! +2 s'), '#FF8A80'); sfx.error && sfx.error(); buzz(40); drops(S.x, .3, S.z, 14); } } }
          // gates: a crossing of the gate line between the poles; green counts downstream, red counts upstream
          for (const g of gates) { if (g.done) continue; const z0 = g.z, a = prev.z - z0, b = S.z - z0;
            if (a * b <= 0 && a !== b) { const t = a / (a - b), x = prev.x + (S.x - prev.x) * t, dirDown = b < a; if ((g.type === 'g') === dirDown) { const dx = x - g.x; if (Math.abs(dx) < GHW + .1) { const near = Math.min(Math.abs(dx - GHW), Math.abs(dx + GHW)); g.poles.forEach(p => { if (Math.abs(x - p.x) < .55) { p.hit = 1; p.sw = (x > p.x ? 1 : -1) * .5; } }); if (near < .36) gateDone(g, 'touch', `${T_('Kena tiang!')} +2 s`, '#FFB38A'); else gateDone(g, 'clean', T_('Pintu') + ' ' + g.n + ' ✓', '#7CFFB0'); } } }
            else if (!g.done && S.z < g.z - (g.type === 'r' ? 13 : 5)) gateDone(g, 'miss', `${T_('Terlepas pintu')} ${g.n}! +${g.type === 'r' ? 6 : 10} s`, '#FF8A80'); }
          if (S.z < -L) finish(); }
        S.shake = Math.max(0, S.shake - dt);
      }
      // stroke animation: one rigid paddle, the active blade dips and sweeps from bow to hip
      { const d = S.drag, a = S.auto, inWater = !!(d || a), p = clamp(d ? d.p : a ? a.p : S.p, 0, 1); if (inWater) { S.p = p; S.act = Math.min(1, S.act + dt * 9); } else { S.act = Math.max(0, S.act - dt * 6); S.rec = Math.max(0, S.rec - dt); }
        const dip = Math.sin(clamp((p - .04) / .92, 0, 1) * Math.PI) ** .4 * S.act, s = S.side, idle = Math.sin(T0 * 1.4) * .04;
        paddle.rotation.set(0, s * (.55 - 1.1 * p) * (.35 + .65 * S.act), -s * .92 * dip + idle * (1 - S.act)); kb.P.rotation.y = s * (.5 - p) * .5 * S.act; strokeFx -= dt;
        if (inWater && S.phase === 'go' && dip > .5 && strokeFx <= 0) { strokeFx = .09; const bt = bladeTip(s); drops(bt.x, .08, bt.z, 3); if (Math.random() < .6) splash(bt.x, bt.z); } }
      // boat visuals: heel into the stroke, bob on the waves, bow dips with speed
      { const sp = Math.hypot(S.vx - flowAt(S.x, S.z, T0)[0], S.vz - flowAt(S.x, S.z, T0)[1]), rapF = (-S.z > RAP[0] && -S.z < RAP[1]) ? 1 : 0, bob = Math.sin(T0 * 1.6) * .03 + rapF * (Math.sin(T0 * 4.2 + S.z * .6) * .09 + Math.sin(T0 * 6.7) * .04);
        boat.position.set(S.x, bob, S.z); boat.rotation.set(-clamp(sp / 20, 0, .18) * .35 + rapF * Math.sin(T0 * 3.3 + S.z * .4) * .08, -S.h, -S.w * .09 + (S.side * -.06 * S.act) + rapF * Math.sin(T0 * 2.7 + S.z * .5) * .1, 'YXZ'); wu.uBoat.value.set(S.x, S.z);
        wakeT -= dt; if (wakeT <= 0 && sp > 1.2) { wakeT = Math.max(.12, .5 - sp * .07); splash(S.x - Math.sin(S.h) * 1.4, S.z + Math.cos(S.h) * 1.4); }
        $('kSp').style.opacity = clamp((sp - 3) / 4, 0, .75); }
      kb.sync();
      for (let i = 0; i < SPN; i++) if (spl[i] > 0) { spl[i] -= dt * 1.4; spv[i * 3 + 1] -= 9 * dt; spp[i * 3] += spv[i * 3] * dt; spp[i * 3 + 1] += spv[i * 3 + 1] * dt; spp[i * 3 + 2] += spv[i * 3 + 2] * dt; if (spp[i * 3 + 1] < 0 || spl[i] <= 0) { spp[i * 3 + 1] = -9; spl[i] = 0; } } spg.attributes.position.needsUpdate = true;
      for (const f of fishes) { const dz = f.z - S.z; if (dz > 22 || dz < -48) { f.m.root.visible = false; continue; } f.m.root.visible = true;
        const near = Math.hypot(S.x - (cx(f.z) + f.off + f.fx), dz); if (near < 4.5) f.flee = 1; f.flee = Math.max(0, f.flee - dt * .5);
        const sp = f.sp + f.flee * 3.2; f.z -= f.dir * sp * dt; if (f.flee > 0) f.fx += Math.sign(cx(f.z) + f.off + f.fx - S.x || 1) * f.flee * 2.2 * dt; f.ph += dt;
        const wob = Math.sin(f.ph * 1.3) * .35, px = cx(f.z) + f.off + f.fx + wob, ahead = cx(f.z - f.dir) + f.off + f.fx + Math.sin((f.ph + .1) * 1.3) * .35;
        f.m.root.position.set(px, f.y + Math.sin(f.ph * 2) * .04, f.z); f.m.root.rotation.y = -Math.atan2(-f.dir, ahead - px); f.m.update(dt, .25 + sp * .3); }
      for (const w of wakes) if (w.m.visible) { w.t += dt; const k = w.t / 1.1; w.m.scale.setScalar(.7 + k * 1.5); w.m.material.opacity = (1 - k) * .38; if (k >= 1) w.m.visible = false; }
      buoys.forEach((b, i) => { b.position.y = .05 + Math.sin(T0 * 1.4 + i) * .04; b.rotation.z = Math.sin(T0 * 1.1 + i * 2) * .06; });
      for (const o of obst) if (o.foam) o.foam.material.opacity = .32 + Math.sin(T0 * 2.4 + o.z) * .12;
      for (const f of foams) { const k = (T0 * .5 + f.ph) % 6.28, a = Math.max(0, Math.sin(k)); f.m.material.opacity = .55 * a; f.m.position.z = f.z0 + f.dz * Math.sin(T0 * .9 + f.ph) * 1.5 - ((T0 * 1.6 + f.ph * 3) % 5); f.m.position.x = cx(f.m.position.z) + (f.m.position.x - cx(f.z0)) * 0; }
      for (const g of gates) for (const p of g.poles) { p.sw *= Math.exp(-2.2 * dt); p.g.rotation.z = p.sw * Math.sin(T0 * 9) * .6 + Math.sin(T0 * 1.3 + p.x) * .015; p.g.rotation.x = Math.sin(T0 * 1.1 + p.x * 2) * .02; if (p.col) { const c = p.col === 'clean' ? 0 : 1; } }
      for (const bd of birds) { bd.z -= bd.sp * dt; if (bd.z > S.z + 40) bd.z = S.z - 60 - Math.random() * 70; if (bd.z < S.z - 150) bd.z = S.z + 30; bd.ph += dt * 9; const x = cx(bd.z) + bd.off + Math.sin(bd.ph * .15 + bd.off) * 2; bd.g.position.set(x, bd.y + Math.sin(bd.ph * .6) * .4, bd.z); bd.g.rotation.y = 0; bd.pl.rotation.z = Math.sin(bd.ph) * .8; bd.pr.rotation.z = -Math.sin(bd.ph) * .8; }
      if (fireflies) { const p = fireflies.pts.geometry.attributes.position; fireflies.b.forEach((f, i) => { f[3] += dt; p.array[i * 3] = f[0] + Math.sin(f[3] * .7 + i) * .8; p.array[i * 3 + 1] = f[1] + Math.sin(f[3] * 1.3 + i * 2) * .4; }); p.needsUpdate = true; fireflies.pts.material.opacity = .7 + Math.sin(T0 * 3) * .25; }
      // camera: third person chase (default) or paddler's eye view. The chase heading lags the boat a little so turns feel weighty.
      { const spd = Math.hypot(S.vx, S.vz), k = clamp(spd / 6, 0, 1); S.camH += (Math.atan2(Math.sin(S.h - S.camH), Math.cos(S.h - S.camH))) * (1 - Math.exp(-3.2 * dt)); const ch = S.camH, fx2 = Math.sin(ch), fz2 = -Math.cos(ch);
        const tp = new THREE.Vector3(), tl = new THREE.Vector3(); if (S.view === 3) { tp.set(S.x - fx2 * (5.4 + k * .9), 2.35 + k * .2 + (S.phase === 'end' ? .6 : 0), S.z - fz2 * (5.4 + k * .9)); tl.set(S.x + fx2 * 7, .55, S.z + fz2 * 7); } else { tp.set(S.x - Math.sin(S.h) * .15, 1.08 + Math.sin(T0 * 1.6) * .02, S.z + Math.cos(S.h) * .15); tl.set(S.x + Math.sin(S.h) * 10, .55, S.z - Math.cos(S.h) * 10); }
        if (!cam.init || S.view === 1) { cam.p.copy(tp); cam.l.copy(tl); cam.init = true; } else { cam.p.lerp(tp, 1 - Math.exp(-9 * dt)); cam.l.lerp(tl, 1 - Math.exp(-10 * dt)); }
        camera.position.copy(cam.p); if (S.shake > 0) { camera.position.x += (Math.random() - .5) * S.shake * .5; camera.position.y += (Math.random() - .5) * S.shake * .4; } camera.lookAt(cam.l);
        const fv = (window.innerHeight > window.innerWidth ? 72 : 58) + (S.view === 1 ? 8 : 0) + clamp(spd - 2, 0, 5) * 1.5; camera.fov += (fv - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
      if (import.meta.env && import.meta.env.DEV) window.__kdbg = { kb, camera, boat };
      // HUD
      { const ng = gates.find(q => !q.done); $('kT').textContent = S.t.toFixed(1) + ' s'; $('kPn').textContent = S.pen ? '+' + S.pen + ' s' : '+0 s'; $('kPn').style.color = S.pen ? '#FFB38A' : '#fff'; $('kG').textContent = T_('Pintu') + ' ' + Math.min(S.ng + 1, gates.length) + '/' + gates.length;
        $('kP').style.width = clamp(-S.z / L * 100, 0, 100) + '%'; $('kD').style.left = clamp(-S.z / L * 100, 0, 100) + '%';
        const ar = $('kAr'); if (ng && S.phase === 'go') { const dx = ng.x - S.x, dz = ng.z - S.z, hx = Math.sin(S.h), hz = -Math.cos(S.h), ang = Math.atan2(dx * hz - dz * hx, dx * hx + dz * hz), dist = Math.hypot(dx, dz); ar.style.opacity = '1'; $('kArI').style.transform = `rotate(${ang}rad)`; $('kArI').style.borderBottomColor = ng.type === 'g' ? '#4BE08A' : '#FF6A5A'; $('kArT').textContent = Math.round(dist) + ' m' + (ng.type === 'r' ? ' ↑' : ''); } else ar.style.opacity = '0';
        const st = $('kSt'); st.style.width = Math.round(S.stam * 100) + '%'; st.style.background = S.stam > .5 ? '#4BE08A' : S.stam > .2 ? '#FFC93C' : '#FF5A4A'; }
      $('kzL').style.opacity = $('kzR').style.opacity = S.t > 16 ? .22 : 1;
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);
    if (import.meta.env && import.meta.env.DEV) window.__kayak = { S, fishes, gates, obst, finish, startAuto, flowAt, skipTo: z => { S.z = z; S.x = cx(z); } };
  });
}

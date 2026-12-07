// Sea trip: you drive the fishing boat from Jeti Kuala Besar out to the fishing spots (muara, unjam, tukun, karang, lubuk).
// Own three.js scene: animated open sea, shore with palms, third-person boat, wake, fish finder (sonar), chart and a fuel gauge.
// At a spot you drop anchor and the fishing mini-game opens (fishAt). Where you fish decides species and size (see SEA_SPOTS).
// Controls: steer pad (left), Gas / Undur (right); keyboard A D W S works too. Resolves { reason: 'home'|'fuel'|'quit', visited }.
import * as THREE from 'three';
import { sfx } from './sfx.js';
import { buildFishingBoat } from './fishboat.js';
import { ic } from './icons.js';
import { SEA_SPOTS, spotHint, RODS } from './fishdata.js';
import { pickWild } from './seawild.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// ---- waves: the same sum is used on the GPU (surface) and here (boat bobbing)
const WV = [[.8, .6, .05, 1.1, .55], [-.5, .85, .09, 1.5, .32], [.95, -.3, .17, 2.1, .16], [-.2, -.98, .31, 2.9, .07]];
const waveH = (x, z, t, A) => { let h = 0; for (const [dx, dz, k, sp, a] of WV) h += a * Math.sin((dx * x + dz * z) * k + t * sp); return h * A; };
const WGLSL = `const vec4 W0=vec4(.8,.6,.05,1.1),W1=vec4(-.5,.85,.09,1.5),W2=vec4(.95,-.3,.17,2.1),W3=vec4(-.2,-.98,.31,2.9);
float wH(vec2 p,float t){ return .55*sin(dot(W0.xy,p)*W0.z+t*W0.w)+.32*sin(dot(W1.xy,p)*W1.z+t*W1.w)+.16*sin(dot(W2.xy,p)*W2.z+t*W2.w)+.07*sin(dot(W3.xy,p)*W3.z+t*W3.w); }
vec2 wG(vec2 p,float t){ return W0.xy*W0.z*.55*cos(dot(W0.xy,p)*W0.z+t*W0.w)+W1.xy*W1.z*.32*cos(dot(W1.xy,p)*W1.z+t*W1.w)+W2.xy*W2.z*.16*cos(dot(W2.xy,p)*W2.z+t*W2.w)+W3.xy*W3.z*.07*cos(dot(W3.xy,p)*W3.z+t*W3.w); }`;
const WATER_V = `${WGLSL}
uniform float uTime,uAmp; varying vec3 vW; varying float vH;
void main(){ vec4 w=modelMatrix*vec4(position,1.0); float h=wH(w.xz,uTime)*uAmp; w.y+=h; vH=h; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const WATER_F = `${WGLSL}
uniform float uTime,uAmp,uFog; uniform vec3 uDeep,uShallow,uSky,uFogCol,uSunDir,uSunCol,uMud; uniform vec2 uMouth; varying vec3 vW; varying float vH;
void main(){
  vec3 V=normalize(cameraPosition-vW); vec2 g=wG(vW.xz,uTime)*uAmp; vec3 N=normalize(vec3(-g.x,1.0,-g.y));
  float f=pow(1.0-max(dot(N,V),0.0),4.0)*.85+.06;
  float dk=smoothstep(4.0,-120.0,vW.z); vec3 base=mix(uShallow,uDeep,dk);
  float mud=(1.0-smoothstep(25.0,260.0,length(vW.xz-uMouth)))*(1.0-smoothstep(-40.0,-330.0,vW.z)); base=mix(base,uMud,mud*.7);
  vec3 col=mix(base,uSky,f); vec3 R=reflect(-V,N); col+=uSunCol*pow(max(dot(R,uSunDir),0.0),70.0)*1.5;
  float crest=smoothstep(.5,.95,vH/(.9*max(uAmp,.3))); col=mix(col,vec3(1.0),crest*.28);
  float shore=smoothstep(-2.0,2.5,vW.z)*(.45+.35*sin(vW.z*3.0-uTime*2.0)); col=mix(col,vec3(1.0),clamp(shore,0.0,.7));
  float d=length(cameraPosition-vW); col=mix(col,uFogCol,1.0-exp(-d*d*uFog));
  gl_FragColor=vec4(col,1.0);
}`;

// ---- time of day / season looks
const PARTS = [
  { to: 5, top: '#050A1E', mid: '#0B1A3A', hor: '#1B2E52', sun: '#9FB5E8', amb: .5, deep: '#07213A', shal: '#0E4A5C', night: true },
  { to: 7, top: '#3C4F8C', mid: '#D98E8A', hor: '#FFC9A0', sun: '#FFB58A', amb: .7, deep: '#12486E', shal: '#2E94A0' },
  { to: 15, top: '#2F86E0', mid: '#86C6F4', hor: '#E6F4FF', sun: '#FFF2D6', amb: .95, deep: '#0D4F86', shal: '#2FB6B0' },
  { to: 19, top: '#4A6FB5', mid: '#F0A06A', hor: '#FFD9A0', sun: '#FFC27A', amb: .75, deep: '#124A78', shal: '#2C9C9C' },
  { to: 24, top: '#050A1E', mid: '#0B1A3A', hor: '#1B2E52', sun: '#9FB5E8', amb: .5, deep: '#07213A', shal: '#0E4A5C', night: true },
];
const part = h => PARTS.find(p => h < p.to) || PARTS[0];
function skyTex(p, rainy) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256), m = c => rainy ? '#' + new THREE.Color(c).lerp(new THREE.Color('#7C8896'), p.night ? .2 : .6).getHexString() : c;
  gr.addColorStop(0, m(p.top)); gr.addColorStop(.62, m(p.mid)); gr.addColorStop(.74, m(p.hor)); gr.addColorStop(1, m(p.hor)); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const soft = (draw, w = 128, h = 64) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
const cloudTex = () => soft((g, w, h) => { for (let i = 0; i < 9; i++) { const x = w * (.18 + Math.random() * .64), y = h * (.4 + Math.random() * .25), r = h * (.22 + Math.random() * .22), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }, 256, 96);
const labelTex = (txt, sub) => soft((g, w, h) => { g.fillStyle = 'rgba(10,20,40,.72)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 18); g.fill(); g.fillStyle = '#FFF7E6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 30px "Baloo 2",Arial,sans-serif'; g.fillText(txt, w / 2, h * .42); g.font = '700 20px Arial,sans-serif'; g.fillStyle = '#FFD98A'; g.fillText(sub, w / 2, h * .76); }, 320, 88);

const CSS = `#seatrip{position:fixed;inset:0;z-index:92;background:#0b2238;color:#FFF7E6;font-family:var(--body,system-ui);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#seatrip canvas.sc{position:absolute;inset:0;width:100%;height:100%;display:block}
#seatrip .sTop{position:absolute;left:0;right:0;top:0;display:flex;gap:8px;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px 0}
#seatrip .sb{width:42px;height:42px;border-radius:21px;border:0;background:rgba(10,24,44,.62);color:#fff;font:800 22px/1 var(--body);flex:none}
#seatrip .sTitle{flex:1;min-width:0;background:rgba(10,24,44,.62);border-radius:14px;padding:5px 10px;line-height:1.15}#seatrip .sTitle b{display:block;font:800 15px var(--display,inherit)}#seatrip .sTitle small{font:700 11px var(--body);opacity:.85}
#seatrip .sFuel{width:74px;background:rgba(10,24,44,.62);border-radius:14px;padding:6px 8px}#seatrip .sFuel small{display:block;font:800 10px var(--body);opacity:.85;margin-bottom:3px}#seatrip .sFuel div{height:8px;border-radius:4px;background:rgba(255,255,255,.2);overflow:hidden}#seatrip .sFuel i{display:block;height:100%;background:#5BE08A;width:100%}
#seatrip #sChart{position:absolute;right:10px;top:calc(env(safe-area-inset-top,0px) + 62px);width:112px;height:150px;border-radius:14px;background:rgba(10,24,44,.55)}
#seatrip #sSonar{position:absolute;left:10px;top:calc(env(safe-area-inset-top,0px) + 62px);width:150px;height:76px;border-radius:12px;background:#0A2236;border:2px solid rgba(255,255,255,.2)}
#seatrip .sSon small{position:absolute;left:14px;top:calc(env(safe-area-inset-top,0px) + 142px);font:800 11px var(--body);background:rgba(10,24,44,.62);border-radius:8px;padding:1px 6px}
#seatrip #sCard{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);background:rgba(10,24,44,.82);border:2px solid #FFC93C;border-radius:18px;padding:11px 13px;display:flex;flex-direction:column;gap:4px}
#seatrip #sCard b{font:800 18px var(--display,inherit)}#seatrip #sCard span{font:700 13px/1.35 var(--body)}#seatrip #sCard em{font-style:normal;color:#FFD98A}
#seatrip #sMsg{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 224px);text-align:center;font:800 15px var(--body);text-shadow:0 2px 6px #000;pointer-events:none}
#seatrip .sCtl{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;justify-content:space-between;align-items:flex-end;padding:0 14px;pointer-events:none}
#seatrip #sSteer{pointer-events:auto;position:relative;width:min(52vw,230px);height:88px;border-radius:44px;background:rgba(10,24,44,.55);border:2px solid rgba(255,255,255,.28)}
#seatrip #sSteer i{position:absolute;top:10px;left:calc(50% - 34px);width:68px;height:68px;border-radius:34px;background:rgba(255,247,230,.9);box-shadow:0 3px 10px rgba(0,0,0,.4)}
#seatrip #sSteer small{position:absolute;left:0;right:0;top:-18px;text-align:center;font:800 11px var(--body);opacity:.85}
#seatrip .sPed{display:flex;gap:10px;pointer-events:auto}#seatrip .sPed button{border:0;border-radius:22px;font:800 17px var(--body);color:#fff;height:88px}
#seatrip #sGas{width:96px;background:#2E9D6A}#seatrip #sBrk{width:70px;height:62px;background:#7A4A3A;align-self:flex-end}#seatrip .sPed button.on{filter:brightness(1.35)}
#seatrip #sAct{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 112px);border:0;border-radius:24px;padding:14px 26px;font:800 18px var(--body);background:#E03E36;color:#fff;box-shadow:0 4px 0 #8E1F1A;white-space:nowrap}
#seatrip #sAct[data-dim]{background:#5A5F6A;box-shadow:0 4px 0 #343842}
#seatrip #sCam{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 190px);white-space:nowrap;border:0;border-radius:22px;padding:11px 18px;font:800 15px var(--body);background:#FFC93C;color:#1A1B3A;box-shadow:0 4px 0 #A8791A;animation:sCamP 1s ease-in-out infinite}
@keyframes sCamP{50%{transform:translateX(-50%) scale(1.06)}}
#seatrip #sFlash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .45s}#seatrip #sFlash.on{opacity:.9;transition:none}`;

/** opts: { ctx(): {hour, season}, T, fuel, ownedRod(): 'lama'|'sungai'|'laut'|'dalam'|null, fishAt(spot): Promise, onArrive(spot) } */
export function playSeaTrip(opts) {
  return new Promise(resolve => {
    const T = opts.T || (x => x), ctx0 = (opts.ctx && opts.ctx()) || { hour: 10, season: 'kering' }, rainy = ctx0.season === 'hujan', P = part(ctx0.hour), NIGHT = !!P.night;
    if (!document.getElementById('seaCss')) { const st = document.createElement('style'); st.id = 'seaCss'; st.textContent = CSS; document.head.appendChild(st); }
    const root = document.createElement('div'); root.id = 'seatrip'; document.body.appendChild(root);
    const rodTier = r => ['lama', 'sungai', 'laut', 'dalam'].indexOf(r);
    root.innerHTML = `<canvas class="sc"></canvas>
      <div class="sTop"><button class="sb" id="sX" aria-label="${T('Balik')}">&times;</button><div class="sTitle"><b>Jeti Kuala Besar</b><small id="sEnv"></small></div><div class="sFuel"><small>${T('Minyak')}</small><div><i id="sFuelBar"></i></div></div></div>
      <canvas id="sSonar" width="150" height="76"></canvas><div class="sSon"><small id="sDepth"></small></div><canvas id="sChart" width="112" height="150"></canvas>
      <div id="sMsg"></div><button id="sCam" hidden></button><div id="sFlash"></div><div id="sCard" hidden></div><button id="sAct" hidden></button>
      <div class="sCtl"><div id="sSteer"><small>${T('Seret ke kiri atau kanan')}</small><i></i></div><div class="sPed"><button id="sBrk">${T('Undur')}</button><button id="sGas">${T('Gas')}</button></div></div>`;
    const $ = id => root.querySelector('#' + id), cv = root.querySelector('canvas.sc');
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .5, 2600);
    const fogHex = new THREE.Color(P.hor).lerp(new THREE.Color('#7C8896'), rainy ? (NIGHT ? .2 : .55) : 0);
    scene.background = skyTex(P, rainy); scene.fog = null;
    const AMP = rainy ? 1.9 : 1, VMAX = rainy ? 17 : 21;

    // light + sky bodies
    const ang = clamp((ctx0.hour - 6) / 12, 0, 1) * Math.PI, sunDir = NIGHT ? new THREE.Vector3(-.3, .7, -.6).normalize() : new THREE.Vector3(Math.cos(ang), Math.sin(ang) * .9 + .06, -.5).normalize();
    const sunCol = new THREE.Color(P.sun).multiplyScalar(rainy ? .55 : 1);
    scene.add(new THREE.HemisphereLight(P.top, '#1B3A52', (P.amb + .55) * (rainy ? .9 : 1)));
    const sunL = new THREE.DirectionalLight(sunCol, NIGHT ? .25 : 1.25 * (rainy ? .5 : 1)); sunL.position.copy(sunDir).multiplyScalar(100); scene.add(sunL);
    const sunMesh = new THREE.Mesh(new THREE.CircleGeometry(NIGHT ? 26 : 38, 24), new THREE.MeshBasicMaterial({ color: NIGHT ? '#E8EEFF' : '#FFF6D8', fog: false, depthWrite: false, transparent: true, opacity: rainy ? .35 : 1 })); scene.add(sunMesh);
    const clouds = [], cTex = cloudTex();
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, .38), new THREE.MeshBasicMaterial({ map: cTex, transparent: true, depthWrite: false, opacity: (rainy ? .95 : .85) * (NIGHT ? .35 : 1), color: rainy ? '#9AA3AE' : '#FFFFFF', fog: false })); const a = rnd(0, 7), d = rnd(500, 1500); m.userData = { a, d, y: rnd(120, 260), s: rnd(260, 520), v: rnd(.0004, .0012) }; m.scale.setScalar(m.userData.s); clouds.push(m); scene.add(m); }
    let stars = null; if (NIGHT) { const p = []; for (let i = 0; i < 380; i++) { const a = rnd(0, 6.28), e = rnd(.05, 1.3); p.push(Math.cos(a) * Math.cos(e) * 1500, Math.sin(e) * 1500, Math.sin(a) * Math.cos(e) * 1500); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFFFFF', size: 2.4, sizeAttenuation: false, fog: false, depthWrite: false })); scene.add(stars); }

    // sea
    const wu = { uTime: { value: 0 }, uAmp: { value: AMP }, uFog: { value: rainy ? 1.6e-6 : 6e-7 }, uDeep: { value: new THREE.Color(P.deep) }, uShallow: { value: new THREE.Color(P.shal) }, uSky: { value: new THREE.Color(P.mid).lerp(new THREE.Color(P.hor), .5) }, uFogCol: { value: fogHex }, uSunDir: { value: sunDir }, uSunCol: { value: sunCol }, uMud: { value: new THREE.Color(NIGHT ? '#2A2618' : '#6B5E34') }, uMouth: { value: new THREE.Vector2(-170, -20) } };
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600, 150, 150).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: wu, vertexShader: WATER_V, fragmentShader: WATER_F })); sea.frustumCulled = false; scene.add(sea);

    // land: beach ramp, grass, palms, kampung roofs, hills far inland
    const land = new THREE.Mesh(new THREE.PlaneGeometry(2600, 900, 1, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); land.position.set(0, 0, 450 + 2);
    { const pa = land.geometry.attributes.position, co = []; for (let i = 0; i < pa.count; i++) { const z = pa.getZ(i) + 450 + 2, y = z < 16 ? lerp(-.4, 1.2, clamp(z / 16, 0, 1)) : 1.2 + Math.max(0, z - 90) * .01; pa.setY(i, y); const c = new THREE.Color(z < 12 ? '#E8D5A0' : z < 30 ? '#CDBA7C' : '#5E8F3E').multiplyScalar(NIGHT ? .3 : rainy ? .75 : 1); co.push(c.r, c.g, c.b); } land.geometry.setAttribute('color', new THREE.Float32BufferAttribute(co, 3)); land.geometry.computeVertexNormals(); }
    scene.add(land);
    { const hm = new THREE.MeshStandardMaterial({ color: new THREE.Color('#5F8A6A').multiplyScalar(NIGHT ? .25 : .8), roughness: 1, flatShading: true, fog: false }); for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), hm); h.scale.set(rnd(220, 420), rnd(60, 150), rnd(120, 200)); h.position.set(-1100 + i * 280 + rnd(-60, 60), 0, 1100 + rnd(-80, 80)); scene.add(h); } }
    const palmN = 46, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .42, 1, 6).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#8A6A44', roughness: 1, flatShading: true }), palmN);
    const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.5, 1.3).translate(3.2, 0, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color('#4E8A3A').multiplyScalar(NIGHT ? .45 : 1), roughness: .9, side: THREE.DoubleSide, flatShading: true }), palmN * 7);
    { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(); let li = 0;
      for (let i = 0; i < palmN; i++) { const x = -420 + (i / palmN) * 840 + rnd(-8, 8), z = rnd(14, 46), hgt = rnd(9, 15), lean = rnd(-.12, .12); if (Math.abs(x) < 16) { trunk.setMatrixAt(i, m.makeScale(0, 0, 0)); for (let k = 0; k < 7; k++) leaves.setMatrixAt(li++, m.makeScale(0, 0, 0)); continue; }
        e.set(0, rnd(0, 6), lean); q.setFromEuler(e); trunk.setMatrixAt(i, m.compose(ps.set(x, 1, z), q, sc.set(1, hgt, 1)));
        for (let k = 0; k < 7; k++) { e.set(rnd(.2, .5), (k / 7) * Math.PI * 2 + rnd(-.2, .2), 0, 'YXZ'); q.setFromEuler(e); leaves.setMatrixAt(li++, m.compose(ps.set(x + lean * -hgt, 1 + hgt * .97, z), q, sc.set(1, 1, 1))); } } }
    trunk.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true; scene.add(trunk, leaves);
    for (let i = 0; i < 9; i++) { const x = -330 + i * 36 + rnd(-8, 8), z = rnd(52, 78), g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 6), new THREE.MeshStandardMaterial({ color: ['#E8D9B8', '#D8B58A', '#9BB7C9', '#E4A58A'][i % 4], roughness: 1, flatShading: true })); body.position.y = 3.2; g.add(body); const roof = new THREE.Mesh(new THREE.ConeGeometry(6, 2.6, 4), new THREE.MeshStandardMaterial({ color: '#8A4A2E', roughness: 1, flatShading: true })); roof.rotation.y = Math.PI / 4; roof.position.y = 6; g.add(roof); g.position.set(x, 0, z); scene.add(g); }

    // jetty (Jeti Kuala Besar): plank deck on piles, lamp posts, a hut, moored boats, floats
    const jetty = new THREE.Group(); scene.add(jetty); const wood = new THREE.MeshStandardMaterial({ color: '#8A6038', roughness: .95, flatShading: true }), dark = new THREE.MeshStandardMaterial({ color: '#4E3822', roughness: 1, flatShading: true });
    { const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, .25, 34), wood); deck.position.set(0, 1.5, -8); jetty.add(deck);
      for (let z = 8; z > -24; z -= 3) for (const s of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.18, .2, 7, 6), dark); p.position.set(s, -1.9, z); jetty.add(p); }
      for (let z = 8; z > -24; z -= 3) { const b = new THREE.Mesh(new THREE.BoxGeometry(3.8, .15, .3), dark); b.position.set(0, 1.3, z); jetty.add(b); }
      for (const z of [-4, -20]) { const lp = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 3, 5), dark); lp.position.set(1.5, 3, z); jetty.add(lp); const l = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFE9A8' })); l.position.set(1.5, 4.6, z); jetty.add(l); }
      const hut = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3.4), new THREE.MeshStandardMaterial({ color: '#C9B48A', roughness: 1, flatShading: true })); hut.position.set(5.5, 2.4, 8); jetty.add(hut); const hr = new THREE.Mesh(new THREE.BoxGeometry(5, .3, 4.2), new THREE.MeshStandardMaterial({ color: '#3C6E8E', roughness: .9 })); hr.position.set(5.5, 3.9, 8); jetty.add(hr); }
    const moored = []; { const b1 = buildFishingBoat({ hull: '#E6A21F', name: 'RAHMAT LAUT', roof: '#2F7DB5' }); b1.position.set(3.6, 0, -8); b1.rotation.y = Math.PI * .03; jetty.add(b1); moored.push(b1); }
    const spotMk = [];

    // player boat
    const boat = buildFishingBoat({ hull: '#1F6FB5', name: 'REZEKI PANTAI' }); scene.add(boat);
    const B = { x: -3.9, z: -17, a: Math.PI, v: 0, camA: Math.PI, fuel: opts.fuel || 100, anchored: false };
    const lanternL = NIGHT ? new THREE.PointLight('#FFD58A', 2.2, 40, 1.6) : null; if (lanternL) { lanternL.position.set(.7, 3.1, -.6); boat.add(lanternL); }
    // ambient boats far away
    const far = []; for (let i = 0; i < 3; i++) { const b = buildFishingBoat({ hull: ['#C8453A', '#1FA59A', '#F2F0E6'][i], name: ['SRI KUALA', 'NUR BAHARI', 'LAUT MAS'][i], roof: '#2A3A5A' }); b.userData.o = { a: rnd(0, 6), r: rnd(260, 520), sp: rnd(.02, .045) * (i % 2 ? -1 : 1), cx: rnd(-200, 200), cz: -rnd(250, 350) }; far.push(b); scene.add(b); }

    // spots: buoy, label, zone ring, raft / bird flock where it fits
    const ringGeo = new THREE.RingGeometry(.94, 1, 56).rotateX(-Math.PI / 2), birds = [];
    const flagM = new THREE.MeshBasicMaterial({ color: '#FF6A1F', side: THREE.DoubleSide }), poleM = new THREE.MeshStandardMaterial({ color: '#F4F1E6', roughness: .7 });
    for (const sp of SEA_SPOTS) {
      const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z); scene.add(g);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: sp.need === 'dalam' ? '#FFB347' : '#7FE7FF', transparent: true, opacity: .5, depthWrite: false, fog: false })); ring.scale.setScalar(sp.r); ring.position.y = .35; g.add(ring);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 7, 6), poleM); pole.position.y = 3.5; g.add(pole); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), flagM); fl.position.set(.95, 6.4, 0); g.add(fl);
      const buoy = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), new THREE.MeshStandardMaterial({ color: '#FF6A1F', roughness: .6 })); buoy.position.y = .2; g.add(buoy);
      if (sp.kind === 'unjam') { const raft = new THREE.Group(); for (let i = 0; i < 4; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 5, 6), wood); lg.rotation.z = Math.PI / 2; lg.position.set(0, .15, -1.2 + i * .8); raft.add(lg); } for (let i = 0; i < 6; i++) { const lf = new THREE.Mesh(new THREE.PlaneGeometry(.5, 3.2), new THREE.MeshStandardMaterial({ color: '#4E8A3A', side: THREE.DoubleSide, roughness: 1 })); lf.position.set(-2 + i * .8, -1.3, 0); lf.rotation.set(0, i, 0); raft.add(lf); } raft.position.set(3, 0, 2); g.add(raft); }
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(sp.name, sp.need === 'dalam' ? 'Joran Dalam' : 'Joran Laut'), transparent: true, depthWrite: false, fog: false })); spr.position.y = 11; g.add(spr); spotMk.push({ sp, g, ring, spr, buoy });
      if (sp.kind === 'unjam' || sp.kind === 'lubuk') for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#FFFFFF', side: THREE.DoubleSide, fog: false })); const gg = b.geometry; gg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -1, 0, -.5, -.2, 0, 0, 0, 0, 0, 1, 0, -.5, .2, 0, 0], 3)); b.scale.setScalar(1.1); b.userData = { a: rnd(0, 6.3), r: rnd(9, 20), h: rnd(14, 24), sp: rnd(.5, .9), ph: rnd(0, 6) }; b.frustumCulled = false; g.add(b); birds.push(b); }
    }
    // wake: additive foam discs left behind the stern
    const WN = 70, wake = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), WN), wk = Array.from({ length: WN }, () => ({ x: 0, z: 0, age: 9, s: 1 })); wake.frustumCulled = false; scene.add(wake); let wi = 0, wacc = 0;
    const mtx = new THREE.Matrix4(), col = new THREE.Color(), qI = new THREE.Quaternion(), vS = new THREE.Vector3(), vP = new THREE.Vector3();

    // ---- input
    const inp = { steer: 0, gas: 0, brk: 0, keys: {} };
    const steerEl = $('sSteer'), knob = steerEl.querySelector('i'); let sid = null;
    const setSteer = e => { const r = steerEl.getBoundingClientRect(), k = clamp(((e.clientX - r.left) / r.width - .5) * 2.2, -1, 1); inp.steer = Math.abs(k) < .08 ? 0 : k; knob.style.left = `calc(${50 + inp.steer * 33}% - 34px)`; };
    steerEl.onpointerdown = e => { sid = e.pointerId; steerEl.setPointerCapture(sid); setSteer(e); }; steerEl.onpointermove = e => { if (e.pointerId === sid) setSteer(e); };
    const rel = e => { if (e.pointerId === sid) { sid = null; inp.steer = 0; knob.style.left = 'calc(50% - 34px)'; } }; steerEl.onpointerup = rel; steerEl.onpointercancel = rel;
    const hold = (id, key) => { const el = $(id); el.onpointerdown = e => { el.setPointerCapture(e.pointerId); inp[key] = 1; el.classList.add('on'); }; const up = () => { inp[key] = 0; el.classList.remove('on'); }; el.onpointerup = up; el.onpointercancel = up; el.onlostpointercapture = up; };
    hold('sGas', 'gas'); hold('sBrk', 'brk');
    const kd = e => { inp.keys[e.key.toLowerCase()] = 1; }, ku = e => { inp.keys[e.key.toLowerCase()] = 0; }; addEventListener('keydown', kd); addEventListener('keyup', ku);

    // ---- HUD helpers
    let msgT = 0; const say = (m, d = 2.4) => { $('sMsg').textContent = T(m); msgT = d; };
    $('sEnv').textContent = `${T(['Malam', 'Subuh', 'Pagi', 'Petang', 'Malam'][PARTS.indexOf(P)])} · ${T(rainy ? 'Tengkujuh' : 'Musim kering')}${rainy ? ' · ' + T('Ombak besar') : ''}`;
    const sonar = $('sSonar'), sg = sonar.getContext('2d'), chart = $('sChart'), cg = chart.getContext('2d'); let sonT = 0; sg.fillStyle = '#0A2236'; sg.fillRect(0, 0, 150, 76);
    const seabed = (x, z) => { let d = clamp(3 + Math.max(0, -z) * .085 + Math.sin(x * .03 + z * .02) * 2, 2.5, 62); for (const s of SEA_SPOTS) { const k = clamp(1 - Math.hypot(x - s.x, z - s.z) / (s.r * 1.6), 0, 1); d = lerp(d, s.depth + Math.sin(x * .5 + z * .3) * 2, k * k); } return d; };
    const sonarStep = spot => {
      const d = seabed(B.x, B.z); sg.drawImage(sonar, -2, 0); sg.fillStyle = '#0A2236'; sg.fillRect(148, 0, 2, 76); const y = clamp(d / 66, .06, .95) * 76; sg.fillStyle = '#0F3C5A'; sg.fillRect(148, 0, 2, y); sg.fillStyle = '#B88A52'; sg.fillRect(148, y, 2, 76 - y);
      if (spot) { const h = spotHint(spot, opts.ctx ? opts.ctx() : ctx0); if (Math.random() < .08 * h.bars) { const fy = rnd(.25, .85) * y, sz = (spot.size[0] + spot.size[1]) / 2; sg.strokeStyle = sz > .58 ? '#FF6A4A' : sz > .38 ? '#FFD84D' : '#9BE7B5'; sg.lineWidth = 1.5; sg.beginPath(); sg.arc(147, fy + 3, 2 + sz * 3, Math.PI, 0); sg.stroke(); } }
      $('sDepth').textContent = `${T('Dasar')} ${d.toFixed(0)} m`;
    };
    const drawChart = () => {
      const W = 112, H = 150, sx = x => W / 2 + x * .125, sz = z => H - 12 + z * .2; cg.clearRect(0, 0, W, H); cg.fillStyle = 'rgba(25,90,140,.6)'; cg.fillRect(0, 0, W, sz(0)); cg.fillStyle = '#C9B070'; cg.fillRect(0, sz(0), W, H - sz(0));
      for (const s of SEA_SPOTS) { cg.fillStyle = s.need === 'dalam' ? '#FFB347' : '#7FE7FF'; cg.beginPath(); cg.arc(sx(s.x), sz(s.z), 3.2, 0, 7); cg.fill(); }
      cg.fillStyle = '#8A6038'; cg.fillRect(sx(0) - 1.5, sz(0), 3, 6); cg.save(); cg.translate(sx(B.x), sz(B.z)); cg.rotate(-B.a + Math.PI); cg.fillStyle = '#fff'; cg.beginPath(); cg.moveTo(0, -5); cg.lineTo(3.5, 4); cg.lineTo(-3.5, 4); cg.closePath(); cg.fill(); cg.restore();
    };
    // sea life you can photograph: one animal at a time swims by in the open sea (daytime); the shot goes to the Fish Book via opts.onSight
    let wild = null, wildT = rnd(14, 28); const camBtn = $('sCam');
    const wildStep = dt => {
      if (!wild) {
        wildT -= dt; if (wildT > 0 || NIGHT || fishing || B.z > -90) return;
        const w = pickWild(), g = w.build(), fx = Math.sin(B.a), fz = Math.cos(B.a), d = rnd(24, 40), side = rnd(-14, 14);
        g.scale.setScalar(w.n === 'Duyung' ? 2.2 : w.n === 'Penyu Hijau' ? 2.4 : 1.9); scene.add(g);
        wild = { w, g, x: B.x + fx * d - fz * side, z: B.z + fz * d + fx * side, a: Math.atan2(-fx + rnd(-.8, .8), -fz + rnd(-.8, .8)), age: 0, ph: rnd(0, 6) };
        return;
      }
      const o = wild, id = o.w.n; o.age += dt; const sp = id === 'Lumba-lumba Hidung Botol' ? 7 : id === 'Penyu Hijau' ? 1.1 : 1.6;
      o.x += Math.sin(o.a) * sp * dt; o.z += Math.cos(o.a) * sp * dt; if (id !== 'Lumba-lumba Hidung Botol') o.a += Math.sin(t * .3 + o.ph) * dt * .25;
      const h = waveH(o.x, o.z, t, AMP); let y = h, pitch = 0, roll = Math.sin(t * 1.3 + o.ph) * .06;
      if (id === 'Lumba-lumba Hidung Botol') { const c = t * 1.8 + o.ph, a = Math.sin(c); y = h + Math.max(0, a) * 2.4 - .6; pitch = -Math.cos(c) * .7 * (a > 0 ? 1 : .2); o.g.userData.tail.rotation.x = Math.sin(t * 10) * .25; }
      else if (id === 'Penyu Hijau') { y = h + Math.sin(t * .9 + o.ph) * .06 - .15; o.g.userData['f1'].rotation.z = .22 + Math.sin(t * 2.2) * .35; o.g.userData['f-1'].rotation.z = -.22 - Math.sin(t * 2.2) * .35; }
      else { y = h - .75 + Math.sin(t * .5 + o.ph) * .18; o.g.userData.tail.rotation.x = Math.sin(t * 1.4) * .25; }
      o.g.position.set(o.x, y, o.z); o.g.rotation.set(pitch, o.a, roll, 'YXZ');
      const dx = o.x - B.x, dz = o.z - B.z, dist = Math.hypot(dx, dz), fx = Math.sin(B.camA), fz = Math.cos(B.camA), front = (dx * fx + dz * fz) / Math.max(1, dist);
      const can = dist < 85 && front > .45 && !fishing && o.age < 55; if (can !== !camBtn.hidden) camBtn.hidden = !can;
      if (can) camBtn.innerHTML = ic('camera', 20) + ' ' + T('Ambil gambar') + ' · ' + T(id);
      if (dist > 170 || o.age > 70) { scene.remove(o.g); wild = null; wildT = rnd(25, 55); camBtn.hidden = true; }
    };
    camBtn.onclick = () => {
      if (!wild || fishing) return; const o = wild, f = $('sFlash'); f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 60); sfx.click();
      const fresh = opts.onSight ? opts.onSight(o.w.n) : false; say(fresh ? T('Gambar baharu! Disimpan dalam Buku Ikan:') + ' ' + T(o.w.n) : T('Gambar diambil:') + ' ' + T(o.w.n) + '. ' + T('Dah ada dalam Buku Ikan.'), 3.6);
      camBtn.hidden = true; o.age = Math.max(o.age, 55); // it swims off soon after the shot
    };
    let near = null, fishing = false, finished = false, lastWarn = 0; const visited = new Set();
    const card = $('sCard'), act = $('sAct');
    const showCard = sp => {
      if (!sp) { card.hidden = true; act.hidden = true; return; }
      const h = spotHint(sp, opts.ctx ? opts.ctx() : ctx0), have = rodTier(opts.ownedRod ? opts.ownedRod() : 'lama'), ok = have >= rodTier(sp.need);
      card.hidden = false; card.innerHTML = `<b>${T(sp.name)}</b><span>${T(sp.note)}</span><span><em>${T('Dasar')}</em> ${sp.depth} m · <em>${T('Ikan')}</em> ${h.top.join(', ') || '–'} · <em>${T('Saiz')}</em> ${T(h.size)} · <em>${T('Isyarat')}</em> ${'●'.repeat(h.bars)}${'○'.repeat(3 - h.bars)}</span>`;
      act.hidden = false; act.textContent = ok ? T('Labuh & pancing') : T('Perlu') + ' ' + RODS[sp.need].n; act.toggleAttribute('data-dim', !ok); act.dataset.ok = ok ? '1' : '';
    };
    const nearJetty = () => Math.hypot(B.x - 0, B.z + 26) < 38;
    const finish = reason => { if (finished) return; finished = true; cancelAnimationFrame(raf); sfx.engine.stop(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', fit); renderer.dispose(); root.remove(); resolve({ reason, visited: [...visited] }); };
    let homeMode = false;
    act.onclick = async () => {
      if (homeMode) { finish('home'); return; }
      if (!near || fishing) return; if (!act.dataset.ok) { say(T('Perlu') + ' ' + RODS[near.need].n + '. ' + T('Beli di Kedai Pancing Pak Leh.'), 3.2); return; }
      fishing = true; B.anchored = true; sfx.engine.set(0, 0); say('Labuh sauh...', 1); await new Promise(r => setTimeout(r, 500));
      visited.add(near.id); root.style.visibility = 'hidden'; sfx.engine.stop();
      try { await opts.fishAt(near); } catch (e) { /* the fishing scene closed */ }
      root.style.visibility = ''; sfx.engine.start(); B.anchored = false; fishing = false; say('Angkat sauh. Pilih tempat lain atau balik ke jeti.', 3);
    };
    $('sX').onclick = () => { if (fishing) return; if (nearJetty()) finish('home'); else if (confirm(T('Balik ke jeti sekarang? Tambang tidak dikembalikan.'))) finish('quit'); };

    // ---- loop
    let raf = 0, last = performance.now(), t = 0;
    const fit = () => { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .8 ? 70 : 60; camera.updateProjectionMatrix(); }; fit(); addEventListener('resize', fit);
    const frame = now => {
      if (finished) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (fishing) return; t += dt; wu.uTime.value = t;
      // controls
      const k = inp.keys, steer = clamp(inp.steer + (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), -1, 1), gas = inp.gas || k.w || k.arrowup ? 1 : 0, brk = inp.brk || k.s || k.arrowdown ? 1 : 0;
      const empty = B.fuel <= 0, tgt = empty || B.anchored ? 0 : gas ? VMAX : brk ? -VMAX * .22 : 0;
      B.v += (tgt - B.v) * Math.min(1, dt * (gas ? .8 : 1.4)); if (!gas && !brk) B.v *= 1 - Math.min(1, dt * .35);
      const sp = B.v / VMAX; B.a -= steer * (0.35 + .8 * Math.min(1, Math.abs(sp) * 1.7)) * dt * (B.v < 0 ? -1 : 1);
      B.x += Math.sin(B.a) * B.v * dt; B.z += Math.cos(B.a) * B.v * dt;
      // shore and limits
      if (B.z > -9 && Math.abs(B.x) > 2) { B.z = -9; B.v *= .3; say('Tebing pantai! Pusing balik.'); }
      if (B.z > -9 && Math.abs(B.x) <= 2) { B.z = -9; B.v = 0; }
      if (Math.abs(B.x) > 640) { B.x = Math.sign(B.x) * 640; B.v *= .5; if (now - lastWarn > 4000) { lastWarn = now; say('Terlalu jauh dari pantai. Pusing balik.'); } } if (B.z < -720) { B.z = -720; B.v *= .5; if (now - lastWarn > 4000) { lastWarn = now; say('Terlalu jauh dari pantai. Pusing balik.'); } }
      // jetty collision (a thin box on x in [-1.7,1.7], z in [-24, 8]) and moored boat: push out sideways
      if (B.z > -25 && B.z < 9 && Math.abs(B.x) < 3.4 && B.x > -3.4) { B.x = B.x < 0 ? -3.4 : 3.4; B.v *= .6; }
      // fuel: moving burns it, idling barely
      if (!B.anchored) B.fuel = Math.max(0, B.fuel - dt * (.08 + 1.05 * Math.abs(sp) * (gas ? 1 : .3)));
      $('sFuelBar').style.width = (B.fuel / (opts.fuel || 100) * 100) + '%'; $('sFuelBar').style.background = B.fuel < 25 ? '#E03E36' : B.fuel < 50 ? '#FFC93C' : '#5BE08A';
      if (B.fuel < 20 && B.fuel > 0 && now - lastWarn > 9000) { lastWarn = now; say('Minyak tinggal sedikit. Balik ke jeti.', 3); }
      if (empty && Math.abs(B.v) < .6) { say('Minyak habis. Nelayan menarik bot kau pulang.', 3.2); setTimeout(() => finish('fuel'), 2600); B.fuel = -1; }
      sfx.engine.set(Math.abs(sp), gas); // engine note follows speed
      // boat pose on the waves
      const fx = Math.sin(B.a), fz = Math.cos(B.a), rx = -Math.cos(B.a), rz = Math.sin(B.a), hh = (x, z) => waveH(x, z, t, AMP);
      const h0 = hh(B.x, B.z), hb = hh(B.x + fx * 3.8, B.z + fz * 3.8), hs = hh(B.x - fx * 3.8, B.z - fz * 3.8), hl = hh(B.x - rx * 1.3, B.z - rz * 1.3), hr = hh(B.x + rx * 1.3, B.z + rz * 1.3);
      boat.position.set(B.x, h0 + .25 - Math.abs(sp) * .12, B.z); boat.rotation.set(-Math.atan2(hb - hs, 7.6) - sp * .05, B.a, Math.atan2(hl - hr, 2.6) + steer * sp * .12, 'YXZ');
      // wake foam
      wacc += Math.abs(B.v) * dt * 1.6 + (Math.abs(B.v) > 1 ? dt * 6 : 0); while (wacc > 1) { wacc -= 1; const w = wk[wi++ % WN]; const s = rnd(-1, 1); w.x = B.x - fx * 4.6 + rx * s * 1.1; w.z = B.z - fz * 4.6 + rz * s * 1.1; w.age = 0; w.s = .5 + Math.abs(sp) * .55; }
      wk.forEach((w, i) => { w.age += dt; const a = w.age / 2.6; if (a >= 1) { mtx.makeScale(0, 0, 0); wake.setMatrixAt(i, mtx); return; } const y = waveH(w.x, w.z, t, AMP) + .12; wake.setMatrixAt(i, mtx.compose(vP.set(w.x, y, w.z), qI, vS.setScalar(w.s * (.6 + a * 1.9)))); wake.setColorAt(i, col.setScalar((1 - a) * .24)); }); wake.instanceMatrix.needsUpdate = true; if (wake.instanceColor) wake.instanceColor.needsUpdate = true;
      // camera: chase from behind, a little higher in portrait, pulls back with speed
      B.camA += wrapA(B.a - B.camA) * Math.min(1, dt * 2.6); const port = camera.aspect < .8, dist = (port ? 15.5 : 13) + Math.max(0, sp) * 5, hgt = (port ? 8.4 : 6.2) + Math.max(0, sp) * 1.2;
      camera.position.set(B.x - Math.sin(B.camA) * dist, hgt + h0 * .5, B.z - Math.cos(B.camA) * dist); camera.lookAt(B.x + Math.sin(B.camA) * 7, 1.4 + h0 * .4, B.z + Math.cos(B.camA) * 7); camera.rotateZ(-steer * sp * .05);
      // sky bodies and clouds follow the camera
      const cp = camera.position; sunMesh.position.set(cp.x + sunDir.x * 1400, cp.y + sunDir.y * 1400, cp.z + sunDir.z * 1400); sunMesh.lookAt(cp); if (stars) stars.position.copy(cp);
      sea.position.set(cp.x, 0, cp.z); land.position.x = cp.x;
      clouds.forEach(c => { const u = c.userData; u.a += u.v * dt; c.position.set(cp.x + Math.cos(u.a) * u.d, u.y, cp.z + Math.sin(u.a) * u.d); c.lookAt(cp.x, u.y * .7, cp.z); });
      // sea life: bird flocks over unjam/lubuk, bobbing buoys, pulsing rings, distant boats
      wildStep(dt);
      birds.forEach(b => { const u = b.userData; u.a += u.sp * dt; b.position.set(Math.cos(u.a) * u.r, u.h + Math.sin(t * 2 + u.ph) * .6, Math.sin(u.a) * u.r); b.rotation.y = -u.a + Math.PI / 2; b.scale.set(1.1, 1 + Math.sin(t * 14 + u.ph) * .5, 1.1); });
      spotMk.forEach(m => { const d = Math.hypot(m.sp.x - cp.x, m.sp.z - cp.z); m.g.position.y = waveH(m.sp.x, m.sp.z, t, AMP) * .9; m.ring.material.opacity = (.28 + .22 * Math.sin(t * 2.4)) * (d < m.sp.r * 2.2 ? 1 : .6); const sc = clamp(d * .03, 3, 26); m.spr.scale.set(sc * 3.6, sc * 1.0, 1); m.spr.visible = d > 70; });
      far.forEach(b => { const o = b.userData.o; o.a += o.sp * dt * .1; const x = o.cx + Math.cos(o.a) * o.r * .5, z = o.cz + Math.sin(o.a) * o.r * .3, nx = o.cx + Math.cos(o.a + .02 * Math.sign(o.sp)) * o.r * .5, nz = o.cz + Math.sin(o.a + .02 * Math.sign(o.sp)) * o.r * .3; b.rotation.set(0, Math.atan2(nx - x, nz - z), 0, 'YXZ'); b.position.set(x, waveH(x, z, t, AMP) + .2, z); });
      moored.forEach((m, i) => { const y = waveH(m.position.x, -8, t, AMP); m.position.y = y * .8 + .2; m.rotation.z = Math.sin(t * 1.1 + i) * .04; });
      // spots: which one are we inside?
      let inSpot = null; for (const s of SEA_SPOTS) if (Math.hypot(B.x - s.x, B.z - s.z) < s.r) inSpot = s;
      if (inSpot !== near && !B.anchored) { near = inSpot; homeMode = false; showCard(near); if (near) { sfx.tick(12); opts.onArrive && opts.onArrive(near); say(near.name, 2.2); } }
      if (!near) { const nj = nearJetty() && Math.abs(B.v) < 8; if (nj !== homeMode) { homeMode = nj; act.hidden = !nj; card.hidden = true; if (nj) { act.textContent = T('Tambat di jeti'); act.removeAttribute('data-dim'); } } }
      sonT -= dt; if (sonT <= 0) { sonT = .09; sonarStep(near); } if (((t * 8) | 0) % 5 === 0) drawChart();
      msgT -= dt; if (msgT <= 0) $('sMsg').textContent = '';
      renderer.render(scene, camera);
    };
    sfx.engine.start(); raf = requestAnimationFrame(frame); say('Pandu bot ke tempat memancing. Ikut bendera jingga.', 3.5);
    if (import.meta.env.DEV) window.__sea = { get wild() { return wild; }, spawnWild: () => { wildT = 0; }, B, inp, SEA_SPOTS, finish, get near() { return near; }, camera, scene, say };
  });
}

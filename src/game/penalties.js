import * as THREE from 'three';
import { ensureSession, supabase } from '../lib/supabase';
import { sfx } from './sfx.js';
const snd = f => { try { f(); } catch (e) {} };

// Penalty shootout at Stadium Kota Bharu: a small 3D scene. Swipe up from the ball to shoot (direction = where, length = height, speed = power).
// The leaderboard (server) only accepts scores during the event; after that the game is practice only.
const end = Date.parse('2026-12-07T00:00:00+08:00');
const start = Date.parse('2026-11-30T00:00:00+08:00');
const active = () => Date.now() >= start && Date.now() < end;

const GOAL_W = 7.32, GOAL_H = 2.44, HALF = GOAL_W / 2, SPOT_Z = 11, SHOTS = 5;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const std = (color, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .85, flatShading: true }, extra));

export function openPenalties() {
  if (document.querySelector('#stadiumEvent')) return;
  const live = active();
  const panel = document.createElement('dialog');
  panel.id = 'stadiumEvent';
  panel.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#0A1030;color:#FFF7E6;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none';
  panel.innerHTML = `
    <style>
      #stadiumEvent .pk-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 8px;z-index:3;pointer-events:none}
      #stadiumEvent .pk-top>*{pointer-events:auto}
      #stadiumEvent .pk-x{width:44px;height:44px;border-radius:50%;border:0;background:rgba(10,16,48,.7);color:#FFF7E6;font:800 22px/1 sans-serif;cursor:pointer}
      #stadiumEvent .pk-balls{display:flex;gap:7px;margin-left:auto}
      #stadiumEvent .pk-balls i{width:22px;height:22px;border-radius:50%;border:3px solid #FFF7E6;background:transparent;display:block;box-sizing:border-box}
      #stadiumEvent .pk-balls i.g{background:#4ADE80;border-color:#4ADE80}
      #stadiumEvent .pk-balls i.m{background:#F0504A;border-color:#F0504A}
      #stadiumEvent .pk-balls i.n{box-shadow:0 0 0 3px #FFC93C}
      #stadiumEvent .pk-score{font:800 20px/1 "Baloo 2",sans-serif;background:rgba(10,16,48,.7);padding:9px 14px;border-radius:14px}
      #stadiumEvent .pk-msg{position:absolute;left:0;right:0;top:34%;text-align:center;font:800 64px/1 "Baloo 2",sans-serif;color:#FFC93C;text-shadow:0 5px 0 #7A1F2B,0 0 24px rgba(0,0,0,.5);opacity:0;pointer-events:none;z-index:3}
      #stadiumEvent .pk-msg.show{animation:pkpop 1.3s ease-out forwards}
      #stadiumEvent .pk-msg small{display:block;font:700 20px/1.3 "Baloo 2",sans-serif;color:#FFF7E6;text-shadow:0 2px 0 rgba(0,0,0,.6);margin-top:8px}
      @keyframes pkpop{0%{opacity:0;transform:scale(.5)}18%{opacity:1;transform:scale(1.12)}30%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(1)}}
      @media (orientation:landscape) and (max-height:520px){#stadiumEvent .pk-hint{bottom:auto!important;top:84px;left:14px!important;right:auto!important;width:30%;text-align:left!important;font-size:13px!important;padding:0!important}}
      #stadiumEvent .pk-hint{position:absolute;left:0;right:0;bottom:max(18px,env(safe-area-inset-bottom));text-align:center;font:700 17px/1.35 "Baloo 2",sans-serif;padding:0 24px;text-shadow:0 2px 6px #000;pointer-events:none;z-index:3}
      #stadiumEvent .pk-end{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(10,16,48,.82);z-index:4;padding:20px}
      #stadiumEvent .pk-end.show{display:flex}
      #stadiumEvent .pk-card{background:#FFF8EA;color:#302539;border-radius:24px;padding:22px 20px;width:min(92vw,380px);max-height:90dvh;overflow:auto;text-align:center}
      #stadiumEvent .pk-card h2{margin:0 0 4px;font:800 34px/1.1 "Baloo 2",sans-serif}
      #stadiumEvent .pk-card p{margin:4px 0}
      #stadiumEvent .pk-card .btn{margin-top:10px;width:100%}
      #stadiumEvent [data-board] p{font-size:15px;margin:2px 0}
    </style>
    <canvas data-cv style="position:absolute;inset:0;width:100%;height:100%;display:block"></canvas>
    <canvas data-ov style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2"></canvas>
    <div class="pk-top"><button class="pk-x" data-close aria-label="Tutup">×</button><div class="pk-score" data-score>0 gol</div><div class="pk-balls" data-balls></div></div>
    <div class="pk-msg" data-msg></div>
    <div class="pk-hint" data-hint>Seret jari ke atas dari bola, kemudian lepas. Arah = sasaran, makin jauh = makin tinggi, makin laju = makin kuat.</div>
    <div class="pk-end" data-end><div class="pk-card">
      <h2 data-endtitle>Tamat!</h2><p data-endsub></p>
      <p style="font-size:13px;opacity:.75">${live ? 'Stadium Kota Bharu · 30 Nov – 6 Dis 2026' : 'Acara papan kedudukan sudah tutup. Ini latihan sahaja.'}</p>
      ${live ? '<h3 style="margin:12px 0 4px">Papan kedudukan</h3>' : ''}<div data-board aria-live="polite"></div>
      <button class="btn red" data-again>Main lagi</button><button class="btn line" data-close2>Tutup</button>
    </div></div>`;
  document.body.append(panel);
  const q = k => panel.querySelector('[data-' + k + ']');
  const cv = q('cv'), ov = q('ov'), octx = ov.getContext('2d');

  // ---------- renderer, scene, camera
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0F1A47'); scene.fog = new THREE.Fog('#0F1A47', 38, 85);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 150);
  const camBase = new THREE.Vector3(0, 1.95, SPOT_Z + 4), camLook = new THREE.Vector3(0, .85, 0);
  scene.add(new THREE.AmbientLight('#B7C4FF', 1.05));
  const sun = new THREE.DirectionalLight('#FFF1D0', 1.9); sun.position.set(-6, 14, 12); scene.add(sun);
  const flood = new THREE.PointLight('#FFE9B0', 90, 60); flood.position.set(0, 11, 2); scene.add(flood);

  // pitch with mowing stripes and penalty box lines
  const grass = canvasTex(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#2F7D4F' : '#3A8F5B'; c.fillRect(0, i * h / 8, w, h / 8); } }, [1, 5]);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: grass })); pitch.rotation.x = -Math.PI / 2; pitch.position.z = 6; scene.add(pitch);
  const line = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: '#F4F8F0' })); m.rotation.x = -Math.PI / 2; m.position.set(x, .02, z); scene.add(m); };
  line(40.3, .14, 0, 0); line(.14, 16.5, -20.15, 8.25); line(.14, 16.5, 20.15, 8.25); line(40.3, .14, 0, 16.5);
  line(18.32, .14, 0, 5.5); line(.14, 5.5, -9.16, 2.75); line(.14, 5.5, 9.16, 2.75);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(.16, 14), new THREE.MeshBasicMaterial({ color: '#F4F8F0' })); spot.rotation.x = -Math.PI / 2; spot.position.set(0, .025, SPOT_Z); scene.add(spot);

  // goal: posts, bar, net
  const white = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .5 });
  const post = (x, y, h, r = .07) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), white); m.position.set(x, y, 0); scene.add(m); return m; };
  post(-HALF, GOAL_H / 2, GOAL_H); post(HALF, GOAL_H / 2, GOAL_H);
  const bar = post(0, GOAL_H, GOAL_W + .14); bar.rotation.z = Math.PI / 2;
  const netTex = canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); } }, [1, 1]);
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const DEPTH = 2.0;
  const netPlane = (w, h, x, y, z, ry, rx, rep) => { const t = netTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; m.rotation.x = rx; scene.add(m); return m; };
  const netBack = netPlane(GOAL_W, GOAL_H, 0, GOAL_H / 2, -DEPTH, 0, 0, [GOAL_W * 2, GOAL_H * 2]);
  netPlane(DEPTH, GOAL_H, -HALF, GOAL_H / 2, -DEPTH / 2, Math.PI / 2, 0, [DEPTH * 2, GOAL_H * 2]);
  netPlane(DEPTH, GOAL_H, HALF, GOAL_H / 2, -DEPTH / 2, Math.PI / 2, 0, [DEPTH * 2, GOAL_H * 2]);
  netPlane(GOAL_W, DEPTH, 0, GOAL_H, -DEPTH / 2, 0, Math.PI / 2, [GOAL_W * 2, DEPTH * 2]);

  // stands: crowd texture in tiers, ad boards (Kelantan flavour)
  const crowd = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#1B2250'; c.fillRect(0, 0, w, h); const cols = ['#E03E36', '#FFC93C', '#FFF7E6', '#1FA5A0', '#8E5BD6', '#3A6FD8', '#FF7AD9']; for (let i = 0; i < 700; i++) { c.fillStyle = cols[(Math.random() * cols.length) | 0]; c.fillRect(Math.random() * w, Math.random() * h, 5, 6); } }, [3, 1]);
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(70, 4.2), new THREE.MeshBasicMaterial({ map: crowd })); t.position.set(0, 3 + i * 3.1, -11 - i * 3.4); t.rotation.x = -.32; scene.add(t); }
  const side = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.MeshBasicMaterial({ map: crowd })); side.position.set(-30, 4.5, 5); side.rotation.y = Math.PI / 2.4; scene.add(side);
  const side2 = side.clone(); side2.position.x = 30; side2.rotation.y = -Math.PI / 2.4; scene.add(side2);
  const adTex = (txt, bg, fg) => canvasTex(512, 64, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = '800 38px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 3); });
  [['MERAYAP KB', '#E03E36', '#FFF7E6'], ['SELAMAT DATANG KE KELANTAN', '#1A1B3A', '#FFC93C'], ['BINALAB', '#1FA5A0', '#FFF7E6'], ['KOTA BHARU', '#7A1F2B', '#FFE6A3']].forEach(([t, bg, fg], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.2), new THREE.MeshBasicMaterial({ map: adTex(t, bg, fg) })); m.position.set(-14.4 + i * 9.6, .65, -8.4); scene.add(m); });

  // goalkeeper: chunky chibi built from boxes
  const keeper = new THREE.Group(); scene.add(keeper);
  const kit = '#FFC93C', skin = '#E8B58A', kparts = {};
  const kb = (n, w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c)); m.position.set(x, y, z); keeper.add(m); kparts[n] = m; return m; };
  kb('legL', .26, .7, .28, '#1A1B3A', -.17, .35, 0); kb('legR', .26, .7, .28, '#1A1B3A', .17, .35, 0);
  kb('body', .72, .8, .4, kit, 0, 1.05, 0); const head = new THREE.Mesh(new THREE.SphereGeometry(.33, 14, 12), std(skin)); head.position.set(0, 1.7, 0); keeper.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.345, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std('#1A1B3A')); cap.position.set(0, 1.74, 0); keeper.add(cap);
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-.42, 1.38, 0); armR.position.set(.42, 1.38, 0); keeper.add(armL, armR);
  [armL, armR].forEach(a => { const arm = new THREE.Mesh(new THREE.BoxGeometry(.2, .66, .2), std(kit)); arm.position.y = -.28; a.add(arm); const glove = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), std('#E03E36')); glove.position.y = -.66; a.add(glove); });
  keeper.position.set(0, 0, .35);
  const kshadow = new THREE.Mesh(new THREE.CircleGeometry(.6, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .25 })); kshadow.rotation.x = -Math.PI / 2; kshadow.position.set(0, .03, .35); scene.add(kshadow);

  // ball with panel texture, blob shadow, aim marker, trail
  const ballTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); c.fillStyle = '#26272E'; for (let i = 0; i < 9; i++) { c.beginPath(); const x = (i + .5) * w / 9, y = h / 2 + (i % 2 ? 22 : -22); c.arc(x, y, 13, 0, 7); c.fill(); } c.fillStyle = '#26272E'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), new THREE.MeshStandardMaterial({ map: ballTex, roughness: .5 })); scene.add(ball);
  const bshadow = new THREE.Mesh(new THREE.CircleGeometry(.16, 12), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .3 })); bshadow.rotation.x = -Math.PI / 2; scene.add(bshadow);
  const marker = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 24), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .95, depthTest: false })); marker.renderOrder = 5; marker.visible = false; scene.add(marker);
  const confetti = (() => { const n = 90, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); const cols = ['#FFC93C', '#E03E36', '#1FA5A0', '#FFF7E6', '#8E5BD6'].map(c => new THREE.Color(c)); for (let i = 0; i < n; i++) { const c = cols[i % cols.length]; col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: .16, vertexColors: true })); p.visible = false; p.frustumCulled = false; scene.add(p); return { p, n, vel: new Float32Array(n * 3), t: 0 }; })();

  // ---------- state
  let shot = 0, goals = 0, results = [], phase = 'aim', t = 0, raf = 0, last = performance.now(), flight = null, dive = null, shake = 0, request = 0, closed = false, cheer = 0;
  const ballStart = new THREE.Vector3(0, .14, SPOT_Z);
  ball.position.copy(ballStart);
  const balls = q('balls'), scoreEl = q('score'), msg = q('msg');
  const paintBalls = () => { balls.innerHTML = Array.from({ length: SHOTS }, (_, i) => `<i class="${results[i] === 1 ? 'g' : results[i] === 0 ? 'm' : i === shot ? 'n' : ''}"></i>`).join(''); scoreEl.textContent = goals + ' gol'; };
  const say = (txt, sub = '') => { msg.innerHTML = txt + (sub ? `<small>${sub}</small>` : ''); msg.classList.remove('show'); void msg.offsetWidth; msg.classList.add('show'); };
  const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };

  function fit() {
    const w = panel.clientWidth || innerWidth, h = panel.clientHeight || innerHeight, a = w / h;
    renderer.setSize(w, h, false); ov.width = w; ov.height = h; camera.aspect = a;
    camera.fov = a > 1.4 ? 54 : clamp(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(23)) / Math.min(a, 1.25)) * 180 / Math.PI, 38, 92); // keep the whole goal in frame on tall phones
    camera.updateProjectionMatrix();
  }
  const toScreen = v => { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * ov.width, y: (1 - p.y) / 2 * ov.height }; };

  // ---------- input: drag from anywhere in the lower half; the finger direction picks the target
  let drag = null, aimPt = null;
  function targetFrom(dx, dy, px) {
    const reach = ov.height * .42;
    const tx = clamp(dx / (ov.width * .42), -1.35, 1.35) * HALF * 1.05;
    const ty = clamp(.15 + clamp(-dy - 30, 0, reach) / reach * 2.6, .15, 3.1);
    return new THREE.Vector3(tx, ty, 0);
  }
  cv.addEventListener('pointerdown', e => { if (phase !== 'aim') return; drag = { x0: e.clientX, y0: e.clientY, t0: performance.now(), x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; drag.x = e.clientX; drag.y = e.clientY; const dy = drag.y - drag.y0; aimPt = dy < -30 ? targetFrom(drag.x - drag.x0, dy) : null; });
  const release = e => {
    if (!drag) return; const d = drag; drag = null; try { cv.releasePointerCapture(e.pointerId); } catch (x) {}
    const dx = d.x - d.x0, dy = d.y - d.y0; aimPt = null;
    if (phase !== 'aim' || dy > -45) return; // needs a real upward swipe
    const dt = Math.max(60, performance.now() - d.t0), speed = Math.hypot(dx, dy) / dt; // px per ms
    kick(targetFrom(dx, dy), clamp(speed, .3, 2.2));
  };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);

  // ---------- the kick
  function kick(target, speed) {
    snd(() => sfx.snap()); phase = 'fly'; t = 0; q('hint').style.opacity = 0; marker.visible = false;
    const power = clamp((speed - .3) / 1.9, 0, 1);
    const T = 1.05 - power * .5; // flight time: a harder swipe is faster
    // fast swipes are wilder
    const wob = power * power * .5;
    const tx = target.x + (Math.random() - .5) * wob * 2, ty = target.y + (Math.random() - .5) * wob;
    const tgt = new THREE.Vector3(tx, Math.max(.12, ty), 0);
    const wide = Math.abs(tx) > HALF + .12, over = tgt.y > GOAL_H + .12;
    const nearPost = !wide && !over && (Math.abs(Math.abs(tx) - HALF) < .1 || Math.abs(tgt.y - GOAL_H) < .1);
    // goalkeeper: reads the shot better as the shootout goes on
    const readP = .3 + shot * .08;
    const reads = Math.random() < readP, centre = Math.random() < .12;
    const dir = reads ? Math.sign(tx || 1) : (Math.random() < .5 ? -1 : 1);
    const kx = centre ? 0 : dir * clamp(reads ? Math.abs(tx) * .95 : 1.2 + Math.random() * 1.9, .5, 3.2);
    const ky = reads ? clamp(tgt.y, .25, 2) : [.35, 1.1, 1.8][(Math.random() * 3) | 0];
    const delay = .12 + Math.random() * .14, dur = .42;
    dive = { kx, ky, delay, dur, dir: kx === 0 ? 0 : Math.sign(kx), x: 0, y: 0 };
    // would the keeper get a hand on it?
    const prog = clamp((T - delay) / dur, 0, 1), kxT = kx * ease(prog), kyT = prog > 0 ? 1.05 + (ky - 1.05) * ease(prog) : 1.05;
    const reach = .78 + .18 * Math.min(1, prog);
    const saved = !wide && !over && !nearPost && Math.hypot(tgt.x - kxT, tgt.y - kyT) < reach;
    flight = { T, tgt, wide, over, nearPost, saved, outcome: wide ? 'wide' : over ? 'over' : nearPost ? 'post' : saved ? 'save' : 'goal', spin: (Math.random() - .5) * 14 };
  }

  function settle(outcome) {
    snd(() => outcome === 'goal' ? sfx.fish() : outcome === 'save' ? sfx.hit() : outcome === 'post' ? sfx.beep(true) : sfx.slip());
    phase = 'result'; const ok = outcome === 'goal'; results[shot] = ok ? 1 : 0; if (ok) goals++;
    const texts = { goal: ['GOL!', ['Tepat ke penjuru!', 'Penjaga gol tak sempat!', 'Cantik sepakan!'][(Math.random() * 3) | 0]], save: ['DISELAMATKAN!', 'Penjaga gol baca sepakan kau'], wide: ['TERLEPAS!', 'Terlalu lebar'], over: ['TERLEPAS!', 'Terlalu tinggi'], post: ['TIANG!', 'Sikit je lagi!'] }[outcome];
    say(texts[0], texts[1]); paintBalls();
    if (ok) { shake = .35; cheer = 1.4; confetti.t = 0; confetti.p.visible = true; for (let i = 0; i < confetti.n; i++) { const a = confetti.p.geometry.attributes.position; a.setXYZ(i, (Math.random() - .5) * 2, 2.4, -1); confetti.vel.set([(Math.random() - .5) * 7, 5 + Math.random() * 5, (Math.random() - .3) * 4], i * 3); a.needsUpdate = true; } buzz([30, 40, 30]); }
    else buzz(outcome === 'save' ? 60 : 25);
    setTimeout(next, 1700);
  }
  function next() {
    if (closed) return; shot++; confetti.p.visible = false;
    if (shot >= SHOTS) { finish(); return; }
    phase = 'aim'; flight = null; dive = null; ball.position.copy(ballStart); ball.rotation.set(0, 0, 0); keeper.position.set(0, 0, .35); keeper.rotation.set(0, 0, 0); armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0);
    paintBalls(); q('hint').style.opacity = 1; q('hint').textContent = 'Sepakan ' + (shot + 1) + ' daripada ' + SHOTS;
  }
  async function finish() {
    phase = 'done'; q('endtitle').textContent = goals === SHOTS ? 'Sempurna!' : goals >= 3 ? 'Cantik!' : 'Cuba lagi!';
    q('endsub').textContent = goals + ' / ' + SHOTS + ' gol'; q('end').classList.add('show');
    if (live) board(goals); else q('board').replaceChildren();
  }
  function restart() { shot = 0; goals = 0; results = []; phase = 'aim'; flight = null; dive = null; q('end').classList.remove('show'); ball.position.copy(ballStart); keeper.position.set(0, 0, .35); keeper.rotation.set(0, 0, 0); armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0); paintBalls(); q('hint').style.opacity = 1; q('hint').textContent = 'Seret jari ke atas dari bola, kemudian lepas.'; confetti.p.visible = false; }

  // ---------- frame loop
  function frame(now) {
    if (closed) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    // keeper idle / dive
    if (phase === 'aim' || phase === 'done') { const s = Math.sin(now / 420); keeper.position.x = s * .35; kshadow.position.x = keeper.position.x; armL.rotation.z = -.5 + s * .1; armR.rotation.z = .5 - s * .1; }
    if (flight && (phase === 'fly' || phase === 'result')) {
      const F = flight, u = clamp(t / F.T, 0, 1);
      if (phase === 'fly') {
        ball.position.x = THREE.MathUtils.lerp(ballStart.x, F.tgt.x, u);
        ball.position.z = THREE.MathUtils.lerp(ballStart.z, 0, u);
        ball.position.y = .14 + (F.tgt.y - .14) * u + Math.sin(u * Math.PI) * (.35 + .2 * (1 - u));
        ball.rotation.x -= dt * 16; ball.rotation.z += dt * F.spin;
        if (u >= 1) { if (F.outcome === 'goal' || F.outcome === 'post' || F.outcome === 'wide' || F.outcome === 'over') { F.after = { v: new THREE.Vector3((F.tgt.x - ballStart.x) * .2, F.outcome === 'over' ? 3 : 1, -9 * (1 - (F.outcome === 'goal' ? .5 : 0))), t0: t }; } settle(F.outcome); }
      } else if (F.after) {
        const a = F.after, s = t - F.T;
        if (F.outcome === 'goal') { ball.position.z = Math.max(-DEPTH + .2, -s * 4); ball.position.y = Math.max(.14, F.tgt.y - s * s * 2.2); ball.position.x = F.tgt.x + (F.tgt.x > 0 ? 1 : -1) * Math.min(.2, s * .3); netBack.position.z = -DEPTH - Math.min(.35, s * 1.4) * (s < .25 ? 1 : Math.max(0, 1 - (s - .25) * 2)); }
        else if (F.outcome === 'post') { ball.position.x += (F.tgt.x > 0 ? 1 : -1) * dt * 2.2; ball.position.y = Math.max(.14, ball.position.y + (s < .2 ? 2.5 : -3) * dt); ball.position.z += dt * 5; }
        else { ball.position.z -= dt * 7; ball.position.y = Math.max(.14, ball.position.y + (F.outcome === 'over' ? 2 : -1) * dt); ball.position.x += Math.sign(F.tgt.x || 1) * dt * (F.outcome === 'wide' ? 3 : .5); }
      } else if (F.outcome === 'save') { /* ball stops at the keeper's hands */ ball.position.y = Math.max(.14, ball.position.y - dt * 1.2); ball.position.z = Math.min(1.6, ball.position.z + dt * 1.5); }
    }
    if (dive) {
      const d = dive, p = clamp((t - d.delay) / d.dur, 0, 1), e = ease(p);
      if (t >= d.delay && (phase === 'fly' || phase === 'result')) {
        keeper.position.x = d.kx * e; keeper.position.y = Math.max(0, (d.ky - 1.05) * e * .9);
        keeper.rotation.z = -d.dir * e * (d.ky < .6 ? 1.25 : .85 + (d.ky - .6) * .1); keeper.rotation.y = 0;
        armL.rotation.z = -.5 - e * 2.3 * (d.dir > 0 ? 0 : 1) - e * (d.dir > 0 ? 1.9 : 0); armR.rotation.z = .5 + e * 2.3 * (d.dir < 0 ? 0 : 1) + e * (d.dir < 0 ? 1.9 : 0);
        kshadow.position.x = keeper.position.x;
      }
    }
    // aim marker on the goal plane
    if (aimPt && phase === 'aim') { marker.visible = true; marker.position.set(aimPt.x, aimPt.y, .05); const out = Math.abs(aimPt.x) > HALF || aimPt.y > GOAL_H; marker.material.color.set(out ? '#F0504A' : '#FFC93C'); marker.scale.setScalar(1 + Math.sin(now / 120) * .08); } else marker.visible = false;
    bshadow.position.set(ball.position.x, .03, ball.position.z); bshadow.scale.setScalar(Math.max(.4, 1 - ball.position.y * .3));
    // confetti
    if (confetti.p.visible) { confetti.t += dt; const a = confetti.p.geometry.attributes.position; for (let i = 0; i < confetti.n; i++) { confetti.vel[i * 3 + 1] -= 9 * dt; a.setXYZ(i, a.getX(i) + confetti.vel[i * 3] * dt, Math.max(0, a.getY(i) + confetti.vel[i * 3 + 1] * dt), a.getZ(i) + confetti.vel[i * 3 + 2] * dt); } a.needsUpdate = true; }
    // camera: small push-in on the shot, shake on goal
    const push = phase === 'fly' && flight ? clamp(t / flight.T, 0, 1) * 1.6 : phase === 'result' ? 1.6 : 0;
    shake = Math.max(0, shake - dt);
    camera.position.set(camBase.x + (shake ? (Math.random() - .5) * shake * .25 : 0), camBase.y + (shake ? (Math.random() - .5) * shake * .25 : 0), camBase.z - push * (phase === 'result' ? .6 : 1));
    camera.lookAt(camLook.x, camLook.y, camLook.z - (phase === 'aim' ? 0 : 0));
    renderer.render(scene, camera);
    // finger overlay: the drag line and a power ring
    octx.clearRect(0, 0, ov.width, ov.height);
    if (drag && phase === 'aim' && drag.y - drag.y0 < -8) {
      const b = toScreen(ball.position), x = b.x + (drag.x - drag.x0), y = b.y + (drag.y - drag.y0);
      octx.strokeStyle = 'rgba(255,201,60,.9)'; octx.lineWidth = 5; octx.lineCap = 'round'; octx.setLineDash([2, 12]); octx.beginPath(); octx.moveTo(b.x, b.y); octx.lineTo(x, y); octx.stroke(); octx.setLineDash([]);
      octx.fillStyle = 'rgba(255,201,60,.35)'; octx.beginPath(); octx.arc(x, y, 22, 0, 7); octx.fill();
    }
  }

  // ---------- leaderboard (server, event window only)
  async function board(result = null) {
    const seq = ++request, el = q('board');
    el.textContent = 'Memuatkan kedudukan…';
    try {
      if (!supabase || !await ensureSession()) throw Error();
      const { data, error } = await supabase.rpc('stadium_board', { result });
      if (error) throw error;
      if (closed || seq !== request) return;
      el.replaceChildren();
      for (const row of data) {
        const line = document.createElement('p');
        line.textContent = '#' + row.position + ' · Pemain ' + row.shirt + (row.mine ? ' (kau)' : '') + ' · ' + row.goals_scored + '/5 gol';
        if (row.mine) line.style.fontWeight = '800';
        el.append(line);
      }
      if (!data.length) el.textContent = 'Belum ada skor. Jadi pemain pertama!';
    } catch {
      if (closed || seq !== request) return;
      el.textContent = 'Skor belum dihantar. ';
      const retry = document.createElement('button');
      retry.textContent = 'Cuba semula';
      retry.onclick = () => board(result);
      el.append(retry);
    }
  }

  function close() { if (closed) return; closed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', fit); renderer.dispose(); scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.(); }); }); panel.remove(); }
  q('close').onclick = () => panel.close(); q('close2').onclick = () => panel.close(); q('again').onclick = restart;
  panel.addEventListener('close', close); panel.addEventListener('cancel', () => {});
  window.addEventListener('resize', fit);
  panel.showModal(); fit(); paintBalls(); raf = requestAnimationFrame(frame);
}

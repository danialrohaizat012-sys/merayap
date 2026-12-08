// "Kenduri Besar" (Main quest 7): a 3D kenduri at Wakaf Che Yeh. Guests sit at long tables under the festival lights; the player carries
// dishes from the kitchen counter at the back to whoever is asking for them. The NPCs the player helped earlier (Mek Nab's spices, Pak Leh's mats,
// Kak Yah's lights) are really there and make the guests more patient. After the last dish a closing scene plays: cheering, confetti and thanks.
// Light on phones: Lambert materials, no shadows, a handful of lights, chibi guests loaded one after another.
import * as THREE from 'three';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} try { Array.isArray(p) ? (p.length > 2 ? sfx.stamp() : sfx.slip()) : (p >= 20 ? sfx.coin() : sfx.tick(p)); } catch (e) {} };

const GOAL = 10, TIME = 120, LIVES = 3, X_MAX = 9.2, Z_MIN = .7, Z_MAX = 19.6, Z_FRONT = 22; // Z_FRONT: the front edge of the hall (poles and string lights)
const DISHES = [
  { n: 'Nasi kerabu', e: '🍛', c: '#5B8FE0', x: -6.4 }, { n: 'Ikan bakar', e: '🐟', c: '#D9772B', x: -2.1 },
  { n: 'Kuih', e: '🍡', c: '#E86AA6', x: 2.1 }, { n: 'Air sirap', e: '🥤', c: '#E0343A', x: 6.4 },
];
const TABLES = [[-4.7, 5], [4.7, 5], [-4.7, 10.4], [4.7, 10.4], [-4.7, 15.8], [4.7, 15.8]]; // [x, z] of each long table; guests sit behind it, the player serves from the front
const TW = 3.6, TD = 1.5; // table size
const GUEST_LOOKS = ['ma', 'mb', 'mc', 'md', 'me', 'mf', 'fa', 'fb', 'fc', 'fd', 'fe', 'ff'];

function bx(parent, w, h, d, color, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); parent.add(m); return m; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function labelSprite(text, bg, fg, w = 3.4) {
  const t = canvasTex(256, 80, (g, W, H) => { g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(4, 4, W - 8, H - 8, 18) : g.rect(4, 4, W - 8, H - 8); g.fill(); g.fillStyle = fg; g.font = '800 38px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, 44, W - 26); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w, w * 80 / 256, 1); s.renderOrder = 9; return s;
}
function bubbleTex(emoji, bg = '#FFF7E6') {
  return canvasTex(128, 128, (g, W, H) => { g.fillStyle = bg; g.beginPath(); g.arc(64, 60, 54, 0, 7); g.fill(); g.beginPath(); g.moveTo(50, 104); g.lineTo(64, 124); g.lineTo(78, 104); g.fill(); g.strokeStyle = '#1A1B3A'; g.lineWidth = 5; g.beginPath(); g.arc(64, 60, 52, 0, 7); g.stroke(); g.font = '64px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, 64, 64); });
}
const matTex = (a, b) => canvasTex(128, 128, (g, W, H) => { g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; for (let i = 0; i < 8; i++) { g.fillRect(0, i * 16, W, 8); } g.strokeStyle = 'rgba(0,0,0,.15)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, H); g.stroke(); } });

function buildChar(color = '#2F6D4F') { // simple stand-in until the chibi has loaded (and if it fails)
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.userData.body = body;
  const fb = [bx(body, .8, 1.0, .5, color, 0, 1.1, 0)]; const head = new THREE.Mesh(new THREE.SphereGeometry(.38, 12, 10), new THREE.MeshLambertMaterial({ color: '#E8B48A' })); head.position.y = 2.0; body.add(head); fb.push(head);
  g.userData.fb = fb; return g;
}

export function startKenduri3D(ctx) {
  const { stage, hud, win, lose } = ctx; const opts = ctx.opts || {}, help = opts.help || {};
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setClearColor('#171B3A');
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; stage.append(cv);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#171B3A', 50, 120);
  const cam = new THREE.PerspectiveCamera(40, 1, .5, 200);
  scene.add(new THREE.HemisphereLight('#C9D2FF', '#4A3A2A', .78)); const sun = new THREE.DirectionalLight('#FFD9A0', .8); sun.position.set(-8, 20, 14); scene.add(sun);
  [[-6, 5, 3], [6, 5, 3], [0, 5, 11]].forEach(([x, y, z]) => { const l = new THREE.PointLight('#FFC875', .9, 18); l.position.set(x, y, z); scene.add(l); });

  // ground, hall floor, tikar under every table
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: '#27483A' })); grass.rotation.x = -Math.PI / 2; grass.position.y = -.03; scene.add(grass);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(21, Z_FRONT + 4), new THREE.MeshLambertMaterial({ color: '#9C8A6C' })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (Z_FRONT - 4) / 2); scene.add(floor);
  const mats = [matTex('#C9A24E', '#B58E3E'), matTex('#B5543A', '#9E4530')];
  TABLES.forEach(([tx, tz], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(TW + 1.6, 4.4), new THREE.MeshLambertMaterial({ map: mats[i % 2] })); m.rotation.x = -Math.PI / 2; m.position.set(tx, .02, tz - .2); scene.add(m); });
  // tables with white cloth, dishes and flowers on top
  TABLES.forEach(([tx, tz]) => {
    bx(scene, TW, .95, TD, '#F4F1E8', tx, .475, tz); bx(scene, TW + .1, .08, TD + .1, '#E9E2CE', tx, .97, tz); bx(scene, TW * .98, .5, .08, '#D9A441', tx, .5, tz + TD / 2 + .02);
    [-1.2, -.3, .6, 1.3].forEach((dx, k) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(.22, .2, .12, 10), new THREE.MeshLambertMaterial({ color: ['#C9352E', '#2E9D5B', '#F3C24E', '#5B8FE0'][k] })); d.position.set(tx + dx, 1.07, tz + .1); scene.add(d); });
  });
  // kitchen counter at the back with the four dish stations
  bx(scene, 19, 1.1, 1.8, '#6B3A24', 0, .55, -1.6); bx(scene, 19.4, .12, 2.1, '#8A5A3A', 0, 1.14, -1.6);
  const stationMesh = DISHES.map((d, i) => {
    const g = new THREE.Group(); g.position.set(d.x, 1.2, -1.6); scene.add(g);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .1, 16), new THREE.MeshLambertMaterial({ color: '#D8D2C2' })); tray.position.y = .06; g.add(tray);
    const food = new THREE.Mesh(i === 0 ? new THREE.SphereGeometry(.5, 12, 8) : i === 1 ? new THREE.CapsuleGeometry(.2, .8, 4, 8) : i === 2 ? new THREE.ConeGeometry(.36, .5, 8) : new THREE.CylinderGeometry(.28, .22, .8, 10), new THREE.MeshLambertMaterial({ color: d.c })); food.position.y = .5; if (i === 1) food.rotation.z = 1.2; g.add(food);
    const lb = labelSprite(d.e + ' ' + T_(d.n), '#1A1B3A', '#FFF7E6', 3.3); lb.position.set(d.x, 3.5, -1.6); scene.add(lb);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.7, 28), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .6, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(d.x, .06, .9); scene.add(ring);
    return { ring };
  });
  // canopy poles, beams, string lights and bunting
  [[-10, -3], [10, -3], [-10, Z_FRONT], [10, Z_FRONT]].forEach(([x, z]) => bx(scene, .3, 6, .3, '#6B4A2E', x, 3, z));
  [-3, Z_FRONT].forEach(z => bx(scene, 20, .25, .25, '#6B4A2E', 0, 6, z)); [-10, 10].forEach(x => bx(scene, .25, .25, Z_FRONT + 3, '#6B4A2E', x, 6, (Z_FRONT - 3) / 2));
  const bulbMat = ['#FFC93C', '#FF6F61', '#7AE2FF', '#9BE070'].map(c => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i <= 20; i++) { const x = -10 + i, sag = Math.sin(i / 20 * Math.PI) * -.7; [-3, Z_FRONT].forEach(z => { const b = new THREE.Mesh(new THREE.SphereGeometry(.17, 6, 5), bulbMat[i % 4]); b.position.set(x, 5.8 + sag, z); scene.add(b); }); }
  const flagC = ['#E03E36', '#F3C24E', '#2E9D5B', '#FFF7E6'];
  for (let i = 0; i < 20; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.3, .7, 3), new THREE.MeshLambertMaterial({ color: flagC[i % 4] })); f.rotation.z = Math.PI; f.position.set(-9.5 + i * 1, 6.2 + Math.sin(i / 20 * Math.PI) * -.45, -3); scene.add(f); }
  { const bn = new THREE.Mesh(new THREE.PlaneGeometry(11, 2.2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 102, (g, W, H) => { g.fillStyle = '#7A1F2B'; g.fillRect(0, 0, W, H); g.strokeStyle = '#E8B13A'; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#FFE9A8'; g.font = '800 54px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KENDURI BESAR', W / 2, H / 2 + 3); }) })); bn.position.set(0, 4.5, -3.6); scene.add(bn); }

  // player
  const me = buildChar(); scene.add(me);
  const P = { x: 0, z: 18, a: Math.PI, fx: 0, fz: -1, walk: 0 }; me.position.set(P.x, 0, P.z);
  const trayG = new THREE.Group(); trayG.position.set(0, 2.3, .15); trayG.visible = false; me.add(trayG);
  const trayDisc = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .07, 14), new THREE.MeshLambertMaterial({ color: '#D8D2C2' })); trayG.add(trayDisc);
  const trayEmoji = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); trayEmoji.scale.set(1, 1, 1); trayEmoji.position.y = .7; trayEmoji.renderOrder = 10; trayG.add(trayEmoji);
  let rig = null, rigAct = '';
  const CB_ = import('./chibi.js');
  const lookOpt = opts.look;
  if (lookOpt) CB_.then(async CB => {
    const c = await (opts.danial ? CB.buildDanial() : CB.buildChibi(lookOpt)); if (dead) return;
    const mg = new THREE.Group(); c.root.rotation.y = 0; mg.add(c.root); mg.scale.setScalar(CB.CHIBI_SCALE[opts.danial ? 'kk' : lookOpt.style] * .78);
    me.userData.body.add(mg); me.userData.fb.forEach(o => { o.visible = false; }); rig = c.rig; try { rig.play('Idle', .1); rigAct = 'Idle'; } catch (e) { rig = null; }
  }).catch(e => console.warn('[merayap] kenduri avatar failed, keeping the placeholder', e));

  // guests: two per table behind it, loaded one after another so the first frame is not held up
  const dishTex = DISHES.map(d => bubbleTex(d.e)), heartTex = bubbleTex('😋', '#CFF5D3'), angryTex = bubbleTex('😠', '#FFD2CC');
  const guests = [], tables = TABLES.map(([x, z], i) => {
    const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: dishTex[0], depthTest: false, transparent: true })); bub.scale.set(1.45, 1.45, 1); bub.position.set(x, 3.7, z - 1.0); bub.renderOrder = 8; bub.visible = false; scene.add(bub);
    const barBg = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#1A1B3A', depthTest: false, transparent: true })); barBg.center.set(0, .5); barBg.scale.set(1.5, .26, 1); barBg.position.set(x - .75, 2.62, z - 1.0); barBg.renderOrder = 8; barBg.visible = false; scene.add(barBg);
    const bar = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#7AE06B', depthTest: false, transparent: true })); bar.center.set(0, .5); bar.scale.set(1.4, .17, 1); bar.position.set(x - .7, 2.62, z - 1.0); bar.renderOrder = 9; bar.visible = false; scene.add(bar);
    return { i, x, z, want: -1, pat: 0, pat0: 1, wait: 0, cd: 0, mood: 0, shake: 0, bub, barBg, bar, seats: [] };
  });
  const CAST = []; // who sits where: helped NPCs get a name tag and a place; everybody else is a villager
  const seatsAll = []; TABLES.forEach(([x, z], i) => { [-1, 1].forEach(dx => seatsAll.push({ t: i, x: x + dx, z: z - 1.35 })); });
  const named = [
    { key: 'mek', name: 'Mek Nab', cv: 'fb', skin: 1, tc: 1, seat: 2 }, { key: 'pak', name: 'Pak Leh', cv: 'md', skin: 3, tc: 2, seat: 5 }, { key: 'kak', name: 'Kak Yah', cv: 'fc', skin: 2, tc: 8, seat: 8 },
  ];
  seatsAll.forEach((s, k) => {
    const nm = named.find(n => n.seat === k && help[n.key]); const cv = nm ? nm.cv : GUEST_LOOKS[(k * 5 + 1) % GUEST_LOOKS.length];
    const look = { style: 'kn', sex: cv[0] === 'f' ? 'p' : 'l', cv, skin: nm ? nm.skin : (k * 3) % 6, hc: (k * 7) % 10, tc: nm ? nm.tc : (k * 5 + 2) % 12, lc: (k * 3 + 4) % 12, hj: -1, head: 'none', acc: 'none', skirt: null, tunic: null };
    const g = new THREE.Group(); g.position.set(s.x, -.55, s.z); scene.add(g); const ph = buildChar(['#2F6D4F', '#7A1F2B', '#3A6FD8', '#B5543A'][k % 4]); g.add(ph);
    const o = { g, ph, s, nm, rig: null, bob: rnd(0, 6), root: null }; guests.push(o); tables[s.t].seats.push(o);
    if (nm) { const lb = labelSprite(nm.name, '#FFC93C', '#1A1B3A', 2.6); lb.position.set(s.x, 3.1, s.z + .2); scene.add(lb); }
  });
  const host = { g: new THREE.Group(), name: 'Pok Su Mat' }; host.g.position.set(-9.2, 0, 18); host.g.rotation.y = .6; scene.add(host.g); host.g.add(buildChar('#7A1F2B'));
  { const lb = labelSprite('Pok Su Mat', '#FFC93C', '#1A1B3A', 2.6); lb.position.set(-9.2, 3.3, 18); scene.add(lb); }
  let loading = true;
  CB_.then(async CB => {
    const load = async (look, parent, ph, scl) => { const c = await CB.buildChibi(look); if (dead) return null; const mg = new THREE.Group(); mg.add(c.root); mg.scale.setScalar(CB.CHIBI_SCALE.kn * scl); parent.add(mg); ph.visible = false; return c; };
    for (const o of guests) { if (dead) return; try { const k = guests.indexOf(o), nm = o.nm, cv = nm ? nm.cv : GUEST_LOOKS[(k * 5 + 1) % GUEST_LOOKS.length]; const c = await load({ style: 'kn', sex: cv[0] === 'f' ? 'p' : 'l', cv, skin: nm ? nm.skin : (k * 3) % 6, hc: (k * 7) % 10, tc: nm ? nm.tc : (k * 5 + 2) % 12, lc: (k * 3 + 4) % 12, hj: -1, head: 'none', acc: 'none', skirt: null, tunic: null }, o.g, o.ph, .64); if (c) { o.rig = c.rig; o.g.rotation.y = 0; } } catch (e) { /* keep the stand-in */ } }
    try { const c = await load({ style: 'kn', sex: 'l', cv: 'me', skin: 3, hc: 5, tc: 5, lc: 5, hj: -1, head: 'none', acc: 'none', skirt: null, tunic: null }, host.g, host.g.children[0], .7); if (c) host.rig = c.rig; } catch (e) {}
    loading = false;
  }).catch(() => { loading = false; });

  // overlay: captions (intro and finale), hint
  const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3;font-family:"Baloo 2",system-ui,sans-serif;color:#FFF7E6;font-weight:800';
  ov.innerHTML = '<div class="kd-cap" style="position:absolute;left:10px;right:10px;top:54px;background:rgba(26,27,58,.9);border:3px solid #FFC93C;border-radius:16px;padding:8px 12px;opacity:0;transition:opacity .25s;font-size:16px;line-height:1.25"><b style="color:#FFC93C"></b><div></div></div><div class="kd-hint sp3-hint" style="position:absolute;left:0;right:0;bottom:170px;text-align:center;font-size:15px;text-shadow:0 2px 0 #1A1B3A,0 0 8px #1A1B3A;opacity:.95;padding:0 14px"></div>';
  stage.append(ov); const capEl = ov.querySelector('.kd-cap'), capWho = capEl.querySelector('b'), capTxt = capEl.querySelector('div'), hintEl = ov.querySelector('.kd-hint');
  hintEl.textContent = T_('Ambil hidangan di kaunter belakang, hantar kepada tetamu yang memintanya.');
  const caption = (who, text) => { capWho.textContent = T_(who); capTxt.textContent = T_(text); capEl.style.opacity = 1; };
  const hc = ['mek', 'pak', 'kak'].filter(k => help[k]).length, patBoost = 1 + hc * .18;
  const introLines = [['Pok Su Mat', 'Tetamu dah ramai, nak! Hidang cepat sebelum nasi sejuk.']];
  if (help.mek) introLines.push(['Mek Nab', 'Rempah ratus kau dah masuk kuah. Tetamu mesti lebih sabar.']);
  if (help.pak) introLines.push(['Pak Leh', 'Tikar dah terbentang kemas. Tetamu selesa duduk lama.']);
  if (help.kak) introLines.push(['Kak Yah', 'Lampu hiasan kau terang cantik. Meriah betul malam ni!']);
  if (!hc) introLines.push(['Pok Su Mat', 'Orang ramai, tapi kita kurang tangan. Tetamu cepat lapar!']);

  // state
  let dead = false, phase = 'intro', phaseT = 0, capI = 0, time = TIME, served = 0, lives = LIVES, carry = -1, pickCd = 0, W = 0, H = 0, tAll = 0, hintT = 9, camZoom = 0, hurt = 0;
  caption(introLines[0][0], introLines[0][1]);
  const CONF = (() => { const N = 160, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color(); for (let i = 0; i < N; i++) { pos[i * 3] = rnd(-9, 9); pos[i * 3 + 1] = rnd(6, 14); pos[i * 3 + 2] = rnd(0, 14); c.set(pick(['#FFC93C', '#E03E36', '#7AE2FF', '#9BE070', '#FF7AD9', '#FFF7E6'])); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: .38, vertexColors: true })); p.visible = false; p.frustumCulled = false; scene.add(p); return p; })();

  // fixed-position walking stick, same as the yard-sweeping game
  const stickEl = document.createElement('div'); stickEl.className = 'sp-stick'; stickEl.innerHTML = '<div class="sp-knob"></div>'; stage.append(stickEl);
  const knobEl = stickEl.firstChild, SV = { x: 0, y: 0 }; let stickId = null; const KEYS = {};
  const stickMove = e => { const r = stickEl.getBoundingClientRect(), R = r.width / 2 - 6; let dx = (e.clientX - (r.left + r.width / 2)) / R, dy = (e.clientY - (r.top + r.height / 2)) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } SV.x = dx; SV.y = dy; knobEl.style.transform = `translate(${dx * R}px,${dy * R}px)`; };
  const stickEnd = e => { if (e.pointerId !== stickId) return; stickId = null; SV.x = SV.y = 0; knobEl.style.transform = ''; };
  stickEl.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); stickId = e.pointerId; try { stickEl.setPointerCapture(e.pointerId); } catch (er) {} hintT = Math.min(hintT, 2.5); stickMove(e); };
  stickEl.onpointermove = e => { if (e.pointerId === stickId) stickMove(e); };
  stickEl.onpointerup = stickEl.onpointercancel = stickEnd;
  const keyDn = e => { KEYS[e.key.toLowerCase()] = true; }, keyUp = e => { KEYS[e.key.toLowerCase()] = false; };
  window.addEventListener('keydown', keyDn); window.addEventListener('keyup', keyUp);

  const fit = () => {
    const w = stage.clientWidth || 360, h = stage.clientHeight || 600; if (w === W && h === H) return; W = w; H = h;
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  };
  const camT = new THREE.Vector3(0, 1, 12); // smoothed look-at point: it follows the player while serving and settles on the whole hall for the finale
  const placeCam = dt => {
    const feast = phase === 'feast', want = feast ? new THREE.Vector3(0, 1.4, 10.5) : new THREE.Vector3(Math.max(-4, Math.min(4, P.x * .6)), 1, Math.max(5, Math.min(15, P.z - 1.5)));
    camT.lerp(want, Math.min(1, (dt || .016) * (feast ? 2 : 4)));
    const tanH = Math.tan(cam.fov * Math.PI / 360), need = feast ? 23 : 17, dW = need / (2 * tanH * cam.aspect), dH = (feast ? 36 : 28) / (2 * tanH);
    const d = Math.max(dW, Math.min(dH, dW * 2.3)), el = 52 * Math.PI / 180;
    cam.position.set(camT.x, camT.y + Math.sin(el) * d, camT.z + Math.cos(el) * d); cam.lookAt(camT);
  };
  const solid = (x, z) => TABLES.some(([tx, tz]) => Math.abs(x - tx) < TW / 2 + .55 && z > tz - TD / 2 - 2.1 && z < tz + TD / 2 + .55); // table plus the guests behind it
  const setDish = k => { carry = k; trayG.visible = k >= 0; if (k >= 0) { trayEmoji.material.map = dishTex[k]; trayEmoji.material.needsUpdate = true; } };

  const orderPat = () => (20 - Math.min(5, served * .5)) * patBoost;
  const newOrder = t => { t.want = (Math.random() * 4) | 0; t.pat = t.pat0 = orderPat(); t.mood = 0; t.bub.material.map = dishTex[t.want]; t.bub.material.needsUpdate = true; t.bub.visible = t.barBg.visible = t.bar.visible = true; t.bub.scale.set(1.45, 1.45, 1); };
  const clearOrder = (t, tex, wait) => { t.want = -1; t.wait = wait; if (tex) { t.bub.material.map = tex; t.bub.material.needsUpdate = true; t.bub.visible = true; t.mood = tex === heartTex ? 1 : -1; t.mt = 1.1; } else t.bub.visible = false; t.barBg.visible = t.bar.visible = false; };

  const loop = dt => {
    if (dead) return; fit(); tAll += dt; phaseT += dt;
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) hintEl.style.opacity = 0; }
    // intro captions, then the guests start asking
    if (phase === 'intro') {
      const need = 2.6 * (capI + 1);
      if (phaseT >= need) { capI++; if (capI < introLines.length) caption(introLines[capI][0], introLines[capI][1]); else { capEl.style.opacity = 0; phase = 'play'; phaseT = 0; tables.forEach(t => { t.wait = rnd(.4, 2.2); }); } }
    }
    // movement
    let moving = false, sp = 0;
    if (phase !== 'feast') {
      let vx = SV.x, vy = SV.y; if (KEYS.arrowleft || KEYS.a) vx -= 1; if (KEYS.arrowright || KEYS.d) vx += 1; if (KEYS.arrowup || KEYS.w) vy -= 1; if (KEYS.arrowdown || KEYS.s) vy += 1;
      const mag = Math.min(1, Math.hypot(vx, vy));
      if (mag > .15) { const n = Math.hypot(vx, vy); sp = 7.6 * mag; P.fx = vx / n; P.fz = vy / n; const nx = P.x + P.fx * sp * dt, nz = P.z + P.fz * sp * dt; moving = true;
        if (!solid(nx, P.z)) P.x = nx; if (!solid(P.x, nz)) P.z = nz; }
      P.x = Math.max(-X_MAX, Math.min(X_MAX, P.x)); P.z = Math.max(Z_MIN, Math.min(Z_MAX, P.z));
    }
    const ta = Math.atan2(P.fx, P.fz); let da = ta - P.a; da = Math.atan2(Math.sin(da), Math.cos(da)); P.a += da * Math.min(1, dt * 12);
    me.position.set(P.x, Math.abs(Math.sin(P.walk)) * (moving ? .08 : 0), P.z); me.rotation.y = P.a; P.walk += dt * (moving ? 14 : 0);
    if (rig) { const want = moving ? 'Walk' : 'Idle'; if (want !== rigAct) { try { rig.play(want, .12); rigAct = want; } catch (e) {} } rig.mixer.update(dt); }
    // stations
    pickCd -= dt;
    DISHES.forEach((d, i) => { const near = Math.abs(P.x - d.x) < 1.9 && P.z < 2.4; stationMesh[i].ring.material.opacity = near ? 1 : .45 + Math.sin(tAll * 4) * .12;
      if (near && phase !== 'feast' && carry !== i && pickCd <= 0) { setDish(i); pickCd = .5; buzz(14); } });
    // tables
    if (phase === 'play') {
      time -= dt; const active = tables.filter(t => t.want >= 0).length, cap = served < 3 ? 2 : served < 7 ? 3 : 4;
      for (const t of tables) {
        t.cd -= dt;
        if (t.want < 0) { t.wait -= dt; if (t.mt > 0) { t.mt -= dt; if (t.mt <= 0) t.bub.visible = false; } if (t.wait <= 0 && !t.bub.visible && active < cap && served + active < GOAL + 1) newOrder(t); continue; }
        t.pat -= dt * (1 + (active > 3 ? .12 : 0)); const r = Math.max(0, t.pat / t.pat0); t.bar.scale.x = 1.4 * r; t.bar.material.color.set(r > .5 ? '#7AE06B' : r > .25 ? '#FFC93C' : '#E03E36');
        if (r < .25) t.bub.scale.setScalar(1.45 + Math.sin(tAll * 14) * .12);
        const near = Math.abs(P.x - t.x) < TW / 2 + .6 && Math.abs(P.z - (t.z + TD / 2 + 1.0)) < 1.6;
        if (near && carry >= 0 && t.cd <= 0) {
          if (carry === t.want) { served++; setDish(-1); clearOrder(t, heartTex, rnd(1.2, 2.4)); t.seats.forEach(o => { o.bob = 0; }); sfx.coin(); buzz(22); }
          else { t.pat -= 4; t.cd = 1.2; t.shake = .4; sfx.back && sfx.back(); buzz([60, 40, 60]); }
        }
        if (t.pat <= 0) { lives--; hurt = .5; clearOrder(t, angryTex, rnd(2.2, 3.4)); sfx.back && sfx.back(); buzz([80, 40, 80]); }
      }
      if (served >= GOAL) { phase = 'feast'; phaseT = 0; capI = -1; tables.forEach(t => { t.bub.visible = t.barBg.visible = t.bar.visible = false; }); setDish(-1); CONF.visible = true; hintEl.style.opacity = 0; }
      else if (lives <= 0) { dead = true; lose('Tetamu marah! Kenduri jadi huru-hara.'); }
      else if (time <= 0) { dead = true; lose('Masa habis. Ada tetamu yang masih lapar!'); }
    }
    // guests: idle breathing, a little hop when served, shake when upset
    for (const o of guests) { o.bob += dt; const t = tables[o.s.t]; o.g.position.y = -.55 + (t.mood > 0 && t.mt > 0 ? Math.abs(Math.sin(o.bob * 9)) * .25 : phase === 'feast' ? Math.abs(Math.sin(tAll * 6 + o.s.x)) * .3 : 0); o.g.position.x = o.s.x + (t.shake > 0 ? Math.sin(tAll * 50) * .08 : 0); if (o.rig) o.rig.mixer.update(dt); }
    for (const t of tables) if (t.shake > 0) t.shake -= dt;
    if (host.rig) host.rig.mixer.update(dt);
    // finale: zoom in, cheer, confetti, thanks from everyone who helped
    if (phase === 'feast') {
      const p = CONF.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (2.2 + (i % 5) * .5); if (y < 0) y = rnd(8, 14); p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(tAll * 2 + i) * dt * .6); } p.needsUpdate = true;
      const lines = [['Pok Su Mat', 'Alhamdulillah, meriah kenduri kita! Terima kasih, nak.']];
      if (help.mek) lines.push(['Mek Nab', 'Kuah rempah tu habis licin. Sedap, kan?']);
      if (help.pak) lines.push(['Pak Leh', 'Tikar dan tempat duduk pun selesa. Semua gembira.']);
      if (help.kak) lines.push(['Kak Yah', 'Cantik betul lampu malam ni. Macam kenduri raja!']);
      if (!hc) lines.push(['Pok Su Mat', 'Walaupun kurang tangan, kau tetap hidang semua. Syabas!']);
      const idx = Math.floor(phaseT / 2.7);
      if (idx !== capI) { capI = idx; if (idx < lines.length) { caption(lines[idx][0], lines[idx][1]); sfx.draw && sfx.draw(); } else if (!ctx._done) { ctx._done = true; capEl.style.opacity = 0; dead = true; win(lives >= 3 ? 60 : lives === 2 ? 30 : 0); } }
    }
    placeCam(dt);
    hud.textContent = '🍽 ' + served + '/' + GOAL + ' · ' + '❤'.repeat(Math.max(0, lives)) + ' · ' + Math.ceil(Math.max(0, time)) + 's';
    renderer.render(scene, cam);
  };
  return {
    loop, stop() { dead = true; window.removeEventListener('keydown', keyDn); window.removeEventListener('keyup', keyUp); stickEl.remove(); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} cv.remove(); ov.remove(); },
    _dbg: { P, tables, guests, scene, cam, renderer, get state() { return { phase, served, lives, carry, time, loading }; }, setDish, setServed: n => { served = n; } },
  };
}

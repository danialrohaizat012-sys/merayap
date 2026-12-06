// Arena Meney: a small first-person deathmatch for Meney Gaming (phones first, desktop too).
// References: Krunker.io (short fast rounds, hitscan, headshots), Shell Shockers (light, forgiving, runs on weak phones),
// and the mobile-FPS lesson that touch aiming is hard, so we add slow-down aim assist and optional auto-fire.
// Online: up to 4 people in a room via Supabase Realtime broadcast (same transport as Mos Kart online); bots fill empty seats.
// Every client is trusted for its own movement and for the hits it claims. Nothing here has real-world value (cosmetic Pitis only).
import * as THREE from 'three';
import { sfx } from './sfx.js';
import { joinRoom, newCode } from './kartnet.js';

const EVENTS = ['start', 'st', 'hit', 'kill', 'sh', 'bye'];
const COLORS = ['#E03E36', '#1FA5A0', '#8E5BD6', '#FFC93C'], LIME = '#A7FF1B';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
const KILLS = 15, DUR = 180, HP = 100, EYE = 1.6, SPEED = 6.4, R = .42;
// cover blocks: [x, z, w, d, h]
const MAPS = [
  { id: 'arena', n: 'Arena Meney', half: 22, bg: '#141627', floor: '#23263F', wall: '#1B1D33', accent: '#A7FF1B', sign: 'MENEY ARENA', cols: ['#3B3F66', '#4A3B66', '#2F5E66', '#66423B'],
    boxes: [[0, 0, 5, 5, 1.2], [-10, -8, 6, 1.5, 2.6], [10, 8, 6, 1.5, 2.6], [-9, 9, 1.5, 6, 2.6], [9, -9, 1.5, 6, 2.6], [0, -14, 8, 1.2, 1.2], [0, 14, 8, 1.2, 1.2], [-16, 0, 1.5, 6, 1.2], [16, 0, 1.5, 6, 1.2], [-4, -5, 1.5, 1.5, 2.2], [4, 5, 1.5, 1.5, 2.2], [5, -4, 1.5, 1.5, 2.2], [-5, 4, 1.5, 1.5, 2.2]],
    spawns: [[-19, -19], [19, -19], [-19, 19], [19, 19], [0, -19], [0, 19], [-19, 0], [19, 0]] },
  { id: 'gudang', n: 'Gudang Konsol', half: 26, bg: '#2A211A', floor: '#3C322A', wall: '#2E2620', accent: '#FFB02E', sign: 'GUDANG MENEY', cols: ['#7A5A3A', '#8A6A44', '#5E4A36', '#6A4E3A'],
    boxes: [[-10, -12, 12, 1.2, 3], [10, -12, 12, 1.2, 3], [-10, 0, 12, 1.2, 3], [10, 0, 12, 1.2, 3], [-10, 12, 12, 1.2, 3], [10, 12, 12, 1.2, 3], [0, -6, 2.5, 2.5, 1.4], [0, 6, 2.5, 2.5, 1.4], [0, 0, 3, 3, 2.2], [-22, -6, 2, 2, 1.4], [22, 6, 2, 2, 1.4], [-22, 6, 2, 2, 1.4], [22, -6, 2, 2, 1.4], [0, -21, 6, 1.4, 1.4], [0, 21, 6, 1.4, 1.4]],
    spawns: [[-23, -23], [23, -23], [-23, 23], [23, 23], [0, -24], [0, 24], [-24, 0], [24, 0]] },
  { id: 'bumbung', n: 'Bumbung Pasar', half: 17, bg: '#F28E6A', floor: '#555B73', wall: '#3A3F5C', accent: '#FF5A8A', sign: 'ATAS BUMBUNG', cols: ['#2F5E66', '#4A6A8A', '#66557A', '#7A4F5A'],
    boxes: [[0, 0, 4, 4, 2.6], [-8, -6, 3, 3, 1.2], [8, 6, 3, 3, 1.2], [-8, 7, 2, 5, 2], [8, -7, 2, 5, 2], [0, -11, 6, 1, 1.2], [0, 11, 6, 1, 1.2], [-12, 0, 1, 6, 1.2], [12, 0, 1, 6, 1.2]],
    spawns: [[-14, -14], [14, -14], [-14, 14], [14, 14], [0, -15], [0, 15], [-15, 0], [15, 0]] },
];
let MAP = MAPS[0], BOXES = MAP.boxes, SPAWNS = MAP.spawns, HALF = MAP.half;
const setMap = i => { MAP = MAPS[i] || MAPS[0]; BOXES = MAP.boxes; SPAWNS = MAP.spawns; HALF = MAP.half; };
const WEAPONS = [
  { n: 'Raifal', rate: 9, mag: 30, rel: 1.5, pel: 1, dmg: 22, hs: 45, spread: .004, range: 60, v: [1, 1, 1], col: '#2A2D45', lime: 1 },
  { n: 'Shotgun', rate: 1.2, mag: 6, rel: 2.2, pel: 8, dmg: 11, hs: 16, spread: .045, range: 30, fall: 24, v: [1.5, 1.3, 1.05], col: '#6B4A2B' },
  { n: 'SMG', rate: 15, mag: 40, rel: 1.7, pel: 1, dmg: 10, hs: 18, spread: .02, range: 45, v: [1.1, 1.1, .7], col: '#2F5E66', lime: 1 },
  { n: 'Pistol', rate: 5.5, mag: 12, rel: 1.1, pel: 1, dmg: 20, hs: 42, spread: .003, range: 60, v: [.9, .9, .45], col: '#4A3B66' },
  { n: 'Sniper', rate: .9, mag: 5, rel: 2.4, pel: 1, dmg: 85, hs: 150, spread: .0012, hip: .03, range: 120, zoom: 1, v: [.9, .9, 1.7], col: '#1F2A33' },
];
const CLASSES = [
  { n: 'Askar', d: 'Seimbang: raifal dan pistol.', hp: 100, spd: 1, w: [0, 3] },
  { n: 'Penyerbu', d: 'Laju tapi rapuh: SMG dan shotgun.', hp: 85, spd: 1.13, w: [2, 1] },
  { n: 'Penembak Tepat', d: 'Sniper dengan zum dan pistol. Nyawa sedikit.', hp: 75, spd: 1, w: [4, 3] },
  { n: 'Benteng', d: 'Tahan lasak tapi perlahan: shotgun dan raifal.', hp: 140, spd: .88, w: [1, 0] },
];
const LEVELS = [{ n: 'Senang', hit: .5, dmg: 7, spd: .8, cd: .5 }, { n: 'Biasa', hit: .8, dmg: 10, spd: 1, cd: .36 }, { n: 'Susah', hit: 1.15, dmg: 12, spd: 1.15, cd: .27 }];
const BOT_NAMES = ['Awang', 'Mek Yah', 'Pak Din', 'Tok Ki', 'Che Nab'];

const CSS = `#fps{position:fixed;inset:0;z-index:62;background:#0B0C14;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;font-family:"Baloo 2",sans-serif;color:#FFF7E6}
#fps canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#fps .xh{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;pointer-events:none}#fps .xh i{position:absolute;background:#fff;box-shadow:0 0 3px #000}#fps .xh i:nth-child(1){left:12px;top:0;width:2px;height:8px}#fps .xh i:nth-child(2){left:12px;bottom:0;width:2px;height:8px}#fps .xh i:nth-child(3){top:12px;left:0;height:2px;width:8px}#fps .xh i:nth-child(4){top:12px;right:0;height:2px;width:8px}#fps .xh.on i{background:#FF5A52}
#fps .hm{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;opacity:0;transition:opacity .12s;border:3px solid #FF5A52;border-radius:50%;transform:rotate(45deg) scale(1.1);clip-path:polygon(0 0,28% 0,28% 100%,0 100%,0 0)}#fps .hm.on{opacity:1}
#fps .top{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 6px);display:flex;justify-content:space-between;align-items:flex-start;padding:0 12px;pointer-events:none}#fps .top b{font:800 22px "Baloo 2",sans-serif;text-shadow:0 2px 0 #000}#fps .top small{display:block;font:700 12px "Baloo 2",sans-serif;opacity:.85}
#fps .x{pointer-events:auto;width:40px;height:40px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font:800 24px/1 sans-serif}
#fps .feed{position:absolute;right:12px;top:calc(env(safe-area-inset-top,0px) + 54px);display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none;font:800 13px "Baloo 2",sans-serif}#fps .feed span{background:rgba(0,0,0,.5);border-radius:8px;padding:2px 8px}
#fps .hp{position:absolute;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 6px);width:34vw;max-width:170px;pointer-events:none}#fps .hp div{height:12px;border-radius:7px;background:rgba(255,255,255,.2);overflow:hidden}#fps .hp i{display:block;height:100%;width:100%;background:${LIME}}#fps .hp small{font:800 12px "Baloo 2",sans-serif}
#fps .ammo{position:absolute;right:12px;top:calc(env(safe-area-inset-top,0px) + 6px);display:none}
#fps .dmg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(transparent 45%,rgba(224,62,54,.75));opacity:0;transition:opacity .35s}
#fps .msg{position:absolute;left:0;right:0;top:34%;text-align:center;font:800 28px "Baloo 2",sans-serif;text-shadow:0 3px 0 #000;pointer-events:none;white-space:pre-line}
#fps .stick{position:absolute;left:6vw;bottom:calc(env(safe-area-inset-bottom,0px) + 56px);width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.3);pointer-events:none;display:none}#fps .stick i{position:absolute;left:36px;top:36px;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.45)}
#fps .btn2{position:absolute;display:none;align-items:center;justify-content:center;border-radius:50%;border:3px solid rgba(255,255,255,.55);background:rgba(0,0,0,.35);color:#fff;font:800 14px "Baloo 2",sans-serif;touch-action:none}#fps .fire{right:5vw;bottom:calc(env(safe-area-inset-bottom,0px) + 74px);width:92px;height:92px;background:rgba(224,62,54,.55);font-size:18px}#fps .jmp{right:calc(5vw + 100px);bottom:calc(env(safe-area-inset-bottom,0px) + 60px);width:62px;height:62px}#fps .rld{right:calc(5vw + 4px);bottom:calc(env(safe-area-inset-bottom,0px) + 176px);width:56px;height:56px}#fps .swp{right:calc(5vw + 4px);bottom:calc(env(safe-area-inset-bottom,0px) + 244px);width:56px;height:56px;font-size:12px}#fps .zum{right:calc(5vw + 88px);bottom:calc(env(safe-area-inset-bottom,0px) + 196px);width:58px;height:58px;font-size:12px}#fps .scope{position:absolute;inset:0;display:none;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 0,transparent 32vmin,#000 33vmin)}#fps .scope::after{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(0,0,0,.7)}#fps .scope::before{content:'';position:absolute;top:0;bottom:0;left:50%;width:1px;background:rgba(0,0,0,.7)}#fps .aut{right:calc(5vw + 88px);bottom:calc(env(safe-area-inset-bottom,0px) + 132px);width:58px;height:58px;font-size:12px}#fps .aut.on{background:${LIME};color:#14151F;border-color:${LIME}}
#fps.touch .stick,#fps.touch .btn2{display:flex}#fps .btn2:active{background:rgba(255,255,255,.35)}
#fps .fpz{position:absolute;inset:0;box-sizing:border-box;color:#FFF7E6;background:rgba(11,12,20,.9);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 16px) 20px calc(env(safe-area-inset-bottom,0px) + 16px);text-align:center;overflow:auto}#fps .fpz>*{flex-shrink:0}#fps .fpz>:first-child{margin-top:auto}#fps .fpz>:last-child{margin-bottom:auto}@media (max-height:520px) and (orientation:landscape){#fps .fpz.two{display:grid;grid-template-columns:1fr 1fr;align-content:center;justify-items:center;column-gap:24px;row-gap:8px}#fps .fpz.two>*{margin:0!important}#fps .fpz.two .fw{grid-column:1/-1}#fps .fpz{gap:6px;padding-top:10px;padding-bottom:10px}#fps .fpz h2{font-size:24px}#fps .fpz .btn{height:44px;font-size:17px}#fps .lv button{height:34px;font-size:13px}#fps .lbcode{font-size:44px}}#fps .fpz h2{margin:0;font:800 34px "Baloo 2",sans-serif;color:${LIME}}#fps .fpz .btn{width:min(320px,100%)}
#fps .sb{list-style:none;margin:0;padding:0;width:min(340px,100%);display:flex;flex-direction:column;gap:5px}#fps .sb li{display:flex;gap:8px;background:rgba(255,247,230,.1);border-radius:10px;padding:7px 12px;font:800 17px "Baloo 2",sans-serif;text-align:left}#fps .sb li.me{background:${LIME};color:#14151F}#fps .sb li span{flex:1}
#fps .tag3{position:absolute;pointer-events:none;font:800 12px "Baloo 2",sans-serif;text-shadow:0 1px 2px #000;transform:translate(-50%,-100%);white-space:nowrap}
#fps .btn.line{color:#FFF7E6;border-color:rgba(255,247,230,.45)}#fps .lv{display:flex;gap:6px;width:min(320px,100%)}#fps .lv button{flex:1;height:44px;border-radius:12px;border:2px solid rgba(255,247,230,.35);background:transparent;color:#FFF7E6;font:800 16px "Baloo 2",sans-serif}#fps .lv button.on{background:${LIME};color:#14151F;border-color:${LIME}}
#fps .lbcode{font:800 70px/1 "Baloo 2",sans-serif;letter-spacing:.12em;color:#FFC93C;text-shadow:0 4px 0 #8E1F1A}#fps .fprow{display:flex;gap:8px;width:min(320px,100%)}#fps .fprow input{flex:1;min-width:0;height:52px;border-radius:14px;border:3px solid rgba(255,247,230,.3);background:rgba(255,247,230,.08);color:#FFF7E6;font:800 26px "Baloo 2",sans-serif;text-align:center;letter-spacing:.2em;text-transform:uppercase}
#fps .rot{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(11,12,20,.94);text-align:center;font:800 20px "Baloo 2",sans-serif;padding:30px;z-index:3}`;

// ---------------------------------------------------------------- geometry helpers
function rayBox(o, d, b, max) { // slab test; box = [x,z,w,d,h]
  const mn = [b[0] - b[2] / 2, 0, b[1] - b[3] / 2], mx = [b[0] + b[2] / 2, b[4], b[1] + b[3] / 2], oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z]; let t0 = 0, t1 = max;
  for (let i = 0; i < 3; i++) { if (Math.abs(dd[i]) < 1e-6) { if (oo[i] < mn[i] || oo[i] > mx[i]) return Infinity; } else { let a = (mn[i] - oo[i]) / dd[i], c = (mx[i] - oo[i]) / dd[i]; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return Infinity; } }
  return t0;
}
function raySphere(o, d, c, r) { const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z, b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - cc; if (disc < 0) return Infinity; const t = -b - Math.sqrt(disc); return t > 0 ? t : Infinity; }
function wallDist(o, d, max) { let t = max; for (const b of BOXES) t = Math.min(t, rayBox(o, d, b, t)); if (d.y < -1e-4) t = Math.min(t, -o.y / d.y); return t; }
function collide(p) { p.x = clamp(p.x, -HALF + R, HALF - R); p.z = clamp(p.z, -HALF + R, HALF - R); for (const b of BOXES) { if (p.y >= b[4] - .1) continue; const hx = b[2] / 2, hz = b[3] / 2, cx = clamp(p.x, b[0] - hx, b[0] + hx), cz = clamp(p.z, b[1] - hz, b[1] + hz), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz; if (d2 < R * R) { if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * R; p.z = cz + dz / d * R; } else { const ox = hx + R - Math.abs(p.x - b[0]), oz = hz + R - Math.abs(p.z - b[1]); if (ox < oz) p.x += Math.sign(p.x - b[0] || 1) * ox; else p.z += Math.sign(p.z - b[1] || 1) * oz; } } } }
const losClear = (a, b) => { const d = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z), L = d.length(); d.divideScalar(L); return wallDist(a, d, L) >= L - .01; };

// ---------------------------------------------------------------- scene
function canvasTex(w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } t.anisotropy = 4; return t; }
function buildArena(scene) {
  scene.background = new THREE.Color(MAP.bg); scene.fog = new THREE.Fog(MAP.bg, 28, 75);
  scene.add(new THREE.HemisphereLight('#BFD2FF', '#2A2640', 1.25)); const sun = new THREE.DirectionalLight('#FFFFFF', 1.1); sun.position.set(-8, 20, 6); scene.add(sun);
  const gtex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = MAP.floor; g.fillRect(0, 0, w, h); g.strokeStyle = MAP.accent; g.globalAlpha = .35; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }, HALF * 2 / 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshLambertMaterial({ map: gtex })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wallTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = MAP.wall; g.fillRect(0, 0, w, h); g.fillStyle = MAP.accent; g.fillRect(0, h - 8, w, 4); g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < w; i += 32) g.fillRect(i, 0, 2, h); });
  [[0, -HALF, 0], [0, HALF, Math.PI], [-HALF, 0, Math.PI / 2], [HALF, 0, -Math.PI / 2]].forEach(([x, z, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 5), new THREE.MeshBasicMaterial({ map: wallTex.clone() })); m.material.map.needsUpdate = true; m.material.map.wrapS = THREE.RepeatWrapping; m.material.map.repeat.set(4, 1); m.position.set(x, 2.5, z); m.rotation.y = ry; scene.add(m); });
  const sign = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#14151F'; g.fillRect(0, 0, w, h); g.fillStyle = LIME; g.fillRect(14, 14, 100, 100); g.fillStyle = '#14151F'; g.font = '900 86px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('M', 64, 98); g.fillStyle = '#F4F2EA'; g.font = '900 70px "Arial Black",Impact,sans-serif'; g.textAlign = 'left'; g.fillText(MAP.sign, 134, 90); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), new THREE.MeshBasicMaterial({ map: sign })); sg.position.set(0, 3.1, -HALF + .05); scene.add(sg); const sg2 = sg.clone(); sg2.position.set(0, 3.1, HALF - .05); sg2.rotation.y = Math.PI; scene.add(sg2);
  const cols = MAP.cols; BOXES.forEach((b, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(b[2], b[4], b[3]), new THREE.MeshLambertMaterial({ color: cols[i % 4] })); m.position.set(b[0], b[4] / 2, b[1]); scene.add(m); const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: MAP.accent })); ed.position.copy(m.position); scene.add(ed); });
}
function nameSprite(text, color) { const t = canvasTex(256, 48, (g, w, h) => { g.font = '800 30px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(text, w / 2, 34); g.fillStyle = color; g.fillText(text, w / 2, 34); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.scale.set(1.9, .36, 1); s.renderOrder = 5; return s; }
function buildFighter(color, nick) {
  const g = new THREE.Group(), body = new THREE.MeshLambertMaterial({ color }), skin = new THREE.MeshLambertMaterial({ color: '#E8B48A' });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.34, .55, 3, 10), body); torso.position.y = .85; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.23, 12, 10), skin); head.position.y = 1.55; g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.245, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#14151F' })); cap.position.y = 1.58; g.add(cap);
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(.22, .2, .4, 10), new THREE.MeshLambertMaterial({ color: '#2B2E4A' })); legs.position.y = .2; g.add(legs);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(.1, .12, .7), new THREE.MeshLambertMaterial({ color: '#222' })); gun.position.set(.28, 1.05, -.4); g.add(gun);
  const tag = nameSprite(nick, '#fff'); tag.position.y = 2.1; g.add(tag); return g;
}

// ---------------------------------------------------------------- lobby
function openLobby(opts) { // opts: { nick, onStart(cfg), onClose }
  const el = document.createElement('div'); el.id = 'fps'; document.body.appendChild(el); injectCss();
  const me = { id: Math.random().toString(36).slice(2, 10), nick: (opts.nick || 'Pemain').slice(0, 14), at: Date.now(), host: false };
  let room = null, code = '', list = [], started = false, msg = '', level = 1, mapI = 0, clsI = 0;
  const close = () => { if (room && !started) room.leave(); el.remove(); if (!started) opts.onClose && opts.onClose(); };
  const lvBtns = () => `<div class="lv">${LEVELS.map((l, i) => `<button data-l="${i}" class="${i === level ? 'on' : ''}">${l.n}</button>`).join('')}</div>`;
  const mapBtns = () => `<div class="lv">${MAPS.map((m, i) => `<button data-m="${i}" class="${i === mapI ? 'on' : ''}" style="font-size:13px">${m.n}</button>`).join('')}</div>`;
  const clsBtns = () => `<div class="lv">${CLASSES.map((c, i) => `<button data-c="${i}" class="${i === clsI ? 'on' : ''}" style="font-size:12px">${c.n}</button>`).join('')}</div><div id="clsD" style="font-size:13px;opacity:.85;min-height:32px;max-width:320px">${CLASSES[clsI].d}</div>`;
  const bindLv = () => { el.querySelectorAll('.lv button[data-c]').forEach(b => b.onclick = () => { clsI = +b.dataset.c; el.querySelectorAll('.lv button[data-c]').forEach(x => x.classList.toggle('on', +x.dataset.c === clsI)); const d = el.querySelector('#clsD'); if (d) d.textContent = CLASSES[clsI].d; }); bindLv2(); };
  const bindLv2 = () => { el.querySelectorAll('.lv button[data-l]').forEach(b => b.onclick = () => { level = +b.dataset.l; el.querySelectorAll('.lv button[data-l]').forEach(x => x.classList.toggle('on', +x.dataset.l === level)); }); el.querySelectorAll('.lv button[data-m]').forEach(b => b.onclick = () => { mapI = +b.dataset.m; el.querySelectorAll('.lv button[data-m]').forEach(x => x.classList.toggle('on', +x.dataset.m === mapI)); }); };
  const render = () => {
    if (!room) {
      el.innerHTML = `<div class="fpz two"><div class="fw" style="font:800 13px 'Baloo 2';letter-spacing:.1em;opacity:.8">MENEY GAMING</div><h2 class="fw">Arena Meney FPS</h2><div class="fw" style="max-width:420px;font-size:15px;line-height:1.3">Tembak-menembak 3 minit. Dahulu ${KILLS} kill menang. Pilih peta dan kelas. Sehingga 4 pemain; tempat kosong diisi robot.</div>${mapBtns()}${lvBtns()}${clsBtns()}
        <button class="btn red" id="fSolo">Main sendirian (lawan robot)</button><button class="btn" id="fMake">Buat bilik online</button><div class="fprow"><input id="fCode" maxlength="4" placeholder="KOD" autocapitalize="characters" autocomplete="off"><button class="btn line" id="fJoin" style="width:auto;padding:0 18px">Sertai</button></div>
        <div style="font-size:14px;min-height:18px">${msg}</div><button class="linkbtn" id="fX" style="color:#FFF7E6">Batal</button></div>`;
      bindLv(); el.querySelector('#fSolo').onclick = () => { started = true; el.remove(); const names = BOT_NAMES.slice().sort(() => Math.random() - .5); opts.onStart({ net: null, level, map: mapI, cls: clsI, players: [{ id: me.id, nick: me.nick, color: COLORS[0] }, ...[1, 2, 3].map(i => ({ id: 'bot' + i, nick: names[i], color: COLORS[i], bot: true }))], me: me.id, host: true, startAt: Date.now() + 3500 }); };
      el.querySelector('#fMake').onclick = () => enter(newCode(), true); el.querySelector('#fJoin').onclick = () => { const c = el.querySelector('#fCode').value.trim().toUpperCase(); if (c.length !== 4) { msg = 'Masukkan kod 4 huruf.'; render(); return; } enter(c, false); }; el.querySelector('#fX').onclick = close; return;
    }
    const host = list.find(p => p.host), share = encodeURIComponent(`Jom FPS di Merayap KB! Buka https://merayap.my/kb/ → Meney Gaming → Arena Meney → Sertai bilik → kod ${code}`);
    el.innerHTML = `<div class="fpz"><div class="fw" style="font:800 13px 'Baloo 2';letter-spacing:.1em;opacity:.8">BILIK ARENA</div><div class="lbcode fw">${code}</div><a class="btn line" style="height:46px;font-size:15px" href="https://wa.me/?text=${share}" target="_blank" rel="noopener">Kongsi kod di WhatsApp</a>
      <ol class="sb">${list.map((p, i) => `<li class="${p.id === me.id ? 'me' : ''}"><b>${i + 1}</b><span>${(p.nick || 'Pemain').replace(/</g, '')}${p.host ? ' (tuan rumah)' : ''}</span></li>`).join('')}${Array.from({ length: Math.max(0, 4 - list.length) }, () => '<li style="opacity:.45"><b>·</b><span>Robot / tempat kosong</span></li>').join('')}</ol>
      ${me.host ? `<button class="btn red" id="fGo">Mula${list.length < 2 ? ' (dengan robot)' : ''}</button>` : `<div style="font-size:15px">${host ? 'Menunggu ' + (host.nick || 'tuan rumah') + ' mula…' : 'Tuan rumah dah keluar. Bilik ditutup.'}</div>`}${clsBtns()}${me.host ? mapBtns() + lvBtns() : ''}
      <div style="font-size:14px;min-height:18px">${msg}</div><button class="linkbtn" id="fX" style="color:#FFF7E6">Keluar bilik</button></div>`;
    el.querySelector('#fX').onclick = close; bindLv(); const g = el.querySelector('#fGo'); if (g) g.onclick = start;
  };
  function enter(c, asHost) {
    code = c; me.host = asHost; msg = 'Menyambung…'; render();
    room = joinRoom(c, me, { onStatus: s => { if (started) return; if (s === 'SUBSCRIBED') { msg = ''; render(); } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(s)) { msg = 'Tak dapat sambung ke server online. Cuba lagi sekejap.'; render(); } },
      onPresence: l => { list = l.slice(0, 8); if (!started) render(); }, onMsg: (ev, pl) => { if (ev === 'start' && !started && pl.players.some(p => p.id === me.id)) go(pl); else if (started && net) net.handlers[ev] && net.handlers[ev](pl); } }, { ns: 'fps', events: EVENTS });
  }
  let net = null;
  function start() { const humans = list.slice(0, 4).map((p, i) => ({ id: p.id, nick: p.nick, color: COLORS[i] })), names = BOT_NAMES.slice(); const players = humans.slice(); for (let i = humans.length; i < 4; i++) players.push({ id: 'bot' + i, nick: names.shift(), color: COLORS[i], bot: true }); const cfg = { players, startAt: Date.now() + 4500, level, map: mapI }; room.send('start', cfg); go(cfg); }
  function go(cfg) { if (started) return; started = true; el.remove(); net = { send: (e, p) => room.send(e, p), leave: () => room.leave(), handlers: {} }; opts.onStart({ net, level: cfg.level, map: cfg.map, cls: clsI, players: cfg.players, me: me.id, host: me.host, startAt: cfg.startAt }); }
  render(); return { close };
}
function injectCss() { if (!document.getElementById('fpsCss')) { const s = document.createElement('style'); s.id = 'fpsCss'; s.textContent = CSS; document.head.appendChild(s); } }

// ---------------------------------------------------------------- match
function runMatch(cfg, opts) {
  injectCss(); const root = document.createElement('div'); root.id = 'fps'; const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; if (touch) root.classList.add('touch');
  root.innerHTML = `<canvas></canvas><div class="dmg"></div><div class="scope"></div><div class="xh"><i></i><i></i><i></i><i></i></div><div class="hm"></div>
    <div class="top"><div><b id="fpK">0 / ${KILLS}</b><small id="fpS">Kau mendahului</small></div><div style="text-align:center"><b id="fpT">3:00</b></div><div style="display:flex;gap:8px;align-items:flex-start"><div style="text-align:right"><b id="fpA">30</b><small id="fpWn">Raifal</small></div><button class="x" id="fpX" aria-label="Keluar">&times;</button></div></div>
    <div class="feed" id="fpF"></div><div class="hp"><small id="fpH">100</small><div><i id="fpHi"></i></div></div><div class="msg" id="fpM"></div>
    <div class="stick" id="fpSt"><i></i></div><div class="btn2 fire" id="fpFire">TEMBAK</div><div class="btn2 jmp" id="fpJ">LOMPAT</div><div class="btn2 rld" id="fpR">ISI</div><div class="btn2 aut on" id="fpAu">AUTO</div><div class="btn2 swp" id="fpW">TUKAR</div><div class="btn2 zum" id="fpZ" style="visibility:hidden">ZUM</div>
    <div class="rot" id="fpRot">Pusing telefon ke mod mendatar (landscape) untuk FPS yang selesa.<br><small style="font-weight:600;opacity:.75;font-size:15px">Boleh juga main menegak.</small></div>`;
  document.body.appendChild(root); const $ = id => root.querySelector('#' + id), cv = root.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, .08, 90); cam.rotation.order = 'YXZ'; scene.add(cam); setMap(cfg.map || 0); buildArena(scene);
  const CLS = CLASSES[cfg.cls || 0] || CLASSES[0], LOAD = CLS.w.map(i => WEAPONS[i]), MAXHP = CLS.hp; let zoomed = false, baseFov = 72;
  let W = 1, H = 1; const size = () => { W = window.innerWidth; H = window.innerHeight; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(W, H, false); cam.aspect = W / H; baseFov = W / H < .8 ? 84 : 72; if (!zoomed) cam.fov = baseFov; cam.updateProjectionMatrix(); $('fpRot').style.display = 'none'; }; size(); addEventListener('resize', size);
  // viewmodel gun + muzzle flash
  const vm = new THREE.Group(), gm = new THREE.Mesh(new THREE.BoxGeometry(.06, .08, .42), new THREE.MeshBasicMaterial({ color: '#2A2D45' })); gm.position.set(.16, -.17, -.5); const gm2 = new THREE.Mesh(new THREE.BoxGeometry(.065, .015, .2), new THREE.MeshBasicMaterial({ color: LIME })); gm2.position.set(.16, -.125, -.45); vm.add(gm, gm2); cam.add(vm); const setWeaponLook = () => { const w = LOAD[P.w]; gm.scale.set(w.v[0], w.v[1], w.v[2]); gm.material.color.set(w.col); gm2.visible = !!w.lime; zoomed = false; vm.visible = true; const wn = root.querySelector('#fpWn'); if (wn) wn.textContent = w.n; const zb = root.querySelector('#fpZ'); if (zb) zb.style.visibility = w.zoom ? 'visible' : 'hidden'; const sc = root.querySelector('.scope'); if (sc) sc.style.display = 'none'; };
  const flash = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), new THREE.MeshBasicMaterial({ color: '#FFE08A', transparent: true })); flash.position.set(.16, -.16, -.78); flash.visible = false; cam.add(flash);
  // tracers
  const tr = []; for (let i = 0; i < 10; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: '#FFE08A', transparent: true })); l.visible = false; l.userData.t = 0; scene.add(l); tr.push(l); } let tri = 0;
  const tracer = (a, b) => { const l = tr[tri++ % tr.length]; l.geometry.setFromPoints([a, b]); l.userData.t = .09; l.visible = true; l.material.opacity = 1; };

  // ---------- state
  const lv = LEVELS[cfg.level ?? 1], ME = cfg.me, net = cfg.net, isHost = cfg.host, mi = cfg.players.findIndex(p => p.id === ME);
  const P = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, hp: MAXHP, k: 0, d: 0, alive: true, respT: 0, inv: 0, ammos: LOAD.map(w => w.mag), w: 0, rel: 0, cd: 0, lastHit: 0, kick: 0, nick: cfg.players[mi]?.nick || 'Kau' };
  const others = new Map(); // id -> { id, nick, color, bot, x,y,z,ry,hp,k,d,a, tx,tz,ty,try, mesh, last }
  cfg.players.forEach(p => { if (p.id === ME) return; const o = { id: p.id, nick: p.nick, color: p.color, bot: !!p.bot, x: 0, y: 0, z: 0, ry: 0, hp: HP, k: 0, d: 0, a: false, tx: 0, tz: 0, ty: 0, tr: 0, last: 0, mesh: buildFighter(p.color, p.nick), ai: p.bot && isHost ? { cd: rnd(.5, 1.5), st: 0, dir: 1, tgt: null, tt: 0, resp: 0 } : null }; o.mesh.visible = false; scene.add(o.mesh); others.set(p.id, o); });
  const spawnPoint = () => { let best = SPAWNS[0], bd = -1; for (const s of SPAWNS) { let m = 99; others.forEach(o => { if (o.a) m = Math.min(m, Math.hypot(o.x - s[0], o.z - s[1])); }); m += Math.random() * 6; if (m > bd) { bd = m; best = s; } } return best; };
  const respawn = () => { const s = spawnPoint(); P.x = s[0]; P.z = s[1]; P.y = 0; P.vy = 0; P.yaw = Math.atan2(-s[0], -s[1]) + Math.PI; P.pitch = 0; P.hp = MAXHP; zoomed = false; P.alive = true; P.inv = 1.8; P.ammos = LOAD.map(w => w.mag); P.w = 0; P.rel = 0; setWeaponLook && setWeaponLook(); };
  respawn(); others.forEach(o => { if (o.ai) botSpawn(o); else if (!o.bot) { o.x = 0; o.z = 0; } });
  function botSpawn(o) { const s = spawnPoint(); o.x = s[0]; o.z = s[1]; o.y = 0; o.ry = Math.random() * 6.28; o.hp = HP; o.a = true; o.inv = 1.5; o.ai.resp = 0; }
  const startAt = cfg.startAt || (Date.now() + 3000); let t = 0, ended = false, raf = 0, last = performance.now(), sendT = 0, kfT = 0;
  const msg = (s, ms = 1500) => { const m = $('fpM'); m.textContent = s; clearTimeout(msg.t); if (ms) msg.t = setTimeout(() => { if (m.textContent === s) m.textContent = ''; }, ms); };
  const feed = s => { const f = $('fpF'), e = document.createElement('span'); e.textContent = s; f.appendChild(e); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => e.remove(), 4500); };
  const nameOf = id => id === ME ? 'Kau' : (others.get(id)?.nick || '?');

  // ---------- input
  const keys = {}, mv = { x: 0, z: 0 }; let fireHeld = false, auto = touch, lookId = null, lookX = 0, lookY = 0, stickId = null, stX = 0, stY = 0, locked = false, assistSlow = 1;
  const stick = $('fpSt'), knob = stick.firstElementChild;
  root.addEventListener('pointerdown', e => { if (e.target.closest('.x,.btn2')) return; if (e.pointerType === 'mouse') { if (!locked && cv.requestPointerLock) cv.requestPointerLock(); if (e.button === 2) toggleZoom(); else fireHeld = true; return; } if (e.clientX < W * .45 && stickId === null) { stickId = e.pointerId; stX = e.clientX; stY = e.clientY; stick.style.left = (stX - 60) + 'px'; stick.style.top = (stY - 60) + 'px'; stick.style.bottom = 'auto'; stick.dataset.cx = stX; stick.dataset.cy = stY; } else if (lookId === null) { lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY; } try { root.setPointerCapture(e.pointerId); } catch (_) {}; });
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') return; if (e.pointerId === stickId) { const cx = +stick.dataset.cx, cy = +stick.dataset.cy; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy), m = 55; if (l > m) { dx = dx / l * m; dy = dy / l * m; } mv.x = dx / m; mv.z = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; } else if (e.pointerId === lookId) { const k = .0052 * assistSlow; P.yaw -= (e.clientX - lookX) * k; P.pitch = clamp(P.pitch - (e.clientY - lookY) * k, -1.3, 1.3); lookX = e.clientX; lookY = e.clientY; } });
  const up = e => { if (e.pointerType === 'mouse') { fireHeld = false; return; } if (e.pointerId === stickId) { stickId = null; mv.x = mv.z = 0; knob.style.transform = ''; } if (e.pointerId === lookId) lookId = null; };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  // when the stick has not been touched yet it sits at the bottom left; touch anywhere on the left half to start it
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); on(); try { b.setPointerCapture(e.pointerId); } catch (_) {}; }); b.addEventListener('pointerup', () => off && off()); b.addEventListener('pointercancel', () => off && off()); };
  hold('fpFire', () => { fireHeld = true; }, () => { fireHeld = false; }); hold('fpJ', () => jump()); hold('fpR', () => reload()); hold('fpW', () => switchW()); hold('fpZ', () => toggleZoom()); hold('fpAu', () => { auto = !auto; $('fpAu').classList.toggle('on', auto); });
  $('fpAu').classList.toggle('on', auto);
  const kd = e => { keys[e.code] = true; if (e.code === 'Space') jump(); if (e.code === 'KeyR') reload(); if (e.code === 'KeyQ' || e.code === 'Digit1' || e.code === 'Digit2') { if (e.code === 'KeyQ' || (e.code === 'Digit1') === (P.w === 1) ) switchW(); } }, ku = e => { keys[e.code] = false; }, mm = e => { if (locked) { P.yaw -= e.movementX * .0023 * assistSlow; P.pitch = clamp(P.pitch - e.movementY * .0023 * assistSlow, -1.3, 1.3); } }, pl = () => { locked = document.pointerLockElement === cv; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('mousemove', mm); document.addEventListener('pointerlockchange', pl); root.addEventListener('contextmenu', e => e.preventDefault());
  const jump = () => { if (P.alive && P.y <= .01) P.vy = 6.8; };
  const toggleZoom = () => { if (!P.alive || !LOAD[P.w].zoom) return; zoomed = !zoomed; vm.visible = !zoomed; root.querySelector('.scope').style.display = zoomed ? 'block' : 'none'; sfx.click?.(); };
  const reload = () => { const w = LOAD[P.w]; if (P.alive && P.rel <= 0 && P.ammos[P.w] < w.mag) { P.rel = w.rel; sfx.click?.(); } };
  const switchW = () => { if (!P.alive) return; P.w = (P.w + 1) % LOAD.length; P.rel = 0; P.cd = .3; setWeaponLook(); sfx.click?.(); };

  // ---------- combat
  const dir = new THREE.Vector3(), org = new THREE.Vector3(), tmp = new THREE.Vector3();
  const eyePos = () => org.set(P.x, P.y + EYE, P.z);
  const camDir = () => dir.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)).normalize();
  const hurtMe = (d, by) => { if (!P.alive || P.inv > 0 || ended || t < 0) return; P.hp -= d; P.lastHit = 0; $('fpFire'); const dm = root.querySelector('.dmg'); dm.style.opacity = 1; setTimeout(() => dm.style.opacity = 0, 60); buzz(30); sfx.hit?.(); if (P.hp <= 0) { P.hp = 0; P.alive = false; P.respT = 2.6; P.d++; kill(by, ME); msg('Dihapuskan oleh ' + nameOf(by), 2200); } };
  const kill = (by, to) => { feed((by === ME ? 'Kau' : nameOf(by)) + ' ➜ ' + (to === ME ? 'Kau' : nameOf(to))); credit(by); if (net) net.send('kill', { by, to }); };
  const credit = by => { if (by === ME) { P.k++; sfx.coin?.(); } else { const o = others.get(by); if (o && o.ai) o.k++; } };
  const dmgTo = (toId, d, by, hs) => { if (toId === ME) hurtMe(d, by); else { const o = others.get(toId); if (!o) return; if (o.ai) { botHurt(o, d, by); } else if (net) net.send('hit', { to: toId, d, by, hs }); } };
  const botHurt = (o, d, by) => { if (!o.a || o.inv > 0) return; o.hp -= d; if (o.hp <= 0) { o.hp = 0; o.a = false; o.d++; o.ai.resp = 3; kill(by, o.id); o.mesh.visible = false; } };
  const handlers = { hit: pl2 => { if (pl2.to === ME) hurtMe(pl2.d, pl2.by); else { const o = others.get(pl2.to); if (o && o.ai) botHurt(o, pl2.d, pl2.by); } }, kill: pl2 => { feed((pl2.by === ME ? 'Kau' : nameOf(pl2.by)) + ' ➜ ' + (pl2.to === ME ? 'Kau' : nameOf(pl2.to))); if (pl2.by === ME) { P.k++; sfx.coin?.(); } else { const o = others.get(pl2.by); if (o && o.ai) o.k++; } },
    st: pl2 => { for (const s of pl2.l) { if (s.id === ME) continue; const o = others.get(s.id); if (!o || o.ai) continue; o.tx = s.x; o.tz = s.z; o.ty = s.y; o.tr = s.ry; o.hp = s.hp; o.k = s.k; o.d = s.d; if (!o.a && s.a) { o.x = s.x; o.z = s.z; } o.a = s.a; o.last = t; } },
    sh: pl2 => { tracer(new THREE.Vector3(pl2.a[0], pl2.a[1], pl2.a[2]), new THREE.Vector3(pl2.b[0], pl2.b[1], pl2.b[2])); sfx.tick?.(8); }, bye: () => {} };
  if (net) Object.assign(net.handlers, handlers);
  const fire = () => {
    const w = LOAD[P.w]; if (P.cd > 0 || P.rel > 0 || !P.alive || t < 0) return; if (P.ammos[P.w] <= 0) { reload(); return; } P.ammos[P.w]--; P.cd = 1 / w.rate; P.kick = 1; sfx.tick?.(w.pel > 1 ? 26 : 14); if (w.pel > 1) buzz(25);
    const base = (w.zoom && !zoomed ? w.hip : w.spread) + Math.hypot(mv.x, mv.z) * .012 + (P.y > .05 ? .02 : 0), o = eyePos().clone(), d0 = camDir().clone(), dm = new Map();
    for (let i = 0; i < w.pel; i++) {
      const d = d0.clone(); d.x += rnd(-base, base); d.y += rnd(-base, base); d.z += rnd(-base, base); d.normalize();
      let best = wallDist(o, d, w.range), target = null, hs = false;
      others.forEach(e => { if (!e.a) return; const c = tmp.set(e.x, e.y + 1.55, e.z), th = raySphere(o, d, c, .27); if (th < best) { best = th; target = e; hs = true; } const cb = new THREE.Vector3(e.x, e.y + .88, e.z), tb = raySphere(o, d, cb, .5); if (tb < best) { best = tb; target = e; hs = false; } });
      const end = o.clone().add(d.clone().multiplyScalar(best)); if (i < 4) tracer(new THREE.Vector3(o.x, o.y - .15, o.z).add(d.clone().multiplyScalar(.6)), end); if (i === 0 && net) net.send('sh', { a: [o.x, o.y - .15, o.z], b: [end.x, end.y, end.z] });
      if (target) { let q = hs ? w.hs : w.dmg; if (w.fall) q *= clamp(1 - best / w.fall, .25, 1); const r = dm.get(target.id) || { t: target, d: 0, hs: false }; r.d += q; r.hs = r.hs || hs; dm.set(target.id, r); }
    }
    dm.forEach(r => { dmgTo(r.t.id, Math.round(r.d), ME, r.hs); hm(r.hs); });
    if (P.ammos[P.w] <= 0) reload();
  };
  const hmEl = root.querySelector('.hm'); const hm = hs => { hmEl.classList.add('on'); hmEl.style.borderColor = hs ? '#FFC93C' : '#FF5A52'; clearTimeout(hm.t); hm.t = setTimeout(() => hmEl.classList.remove('on'), 110); if (hs) sfx.chime?.(); };
  const aimTarget = () => { // nearest visible enemy within a small cone of the crosshair (for aim-assist slow-down and auto-fire)
    const o = eyePos(), d = camDir(); let hit = null, bestAng = .05; others.forEach(e => { if (!e.a) return; const c = new THREE.Vector3(e.x, e.y + 1.1, e.z), v = c.clone().sub(o), L = v.length(); if (L > 45) return; v.divideScalar(L); const ang = Math.acos(clamp(v.dot(d), -1, 1)); if (ang < bestAng && losClear(o, new THREE.Vector3(e.x, e.y + 1.2, e.z))) { bestAng = ang; hit = e; } }); return hit; };

  // ---------- bots (host or solo)
  function botThink(o, dt) {
    const ai = o.ai; if (!o.a) { ai.resp -= dt; if (ai.resp <= 0) botSpawn(o); return; } if (t < 0) return; o.inv = Math.max(0, (o.inv || 0) - dt);
    ai.tt -= dt; if (ai.tt <= 0) { ai.tt = rnd(.4, 1.1); let bd = 1e9, tg = null; const all = [{ id: ME, x: P.x, y: P.y, z: P.z, a: P.alive }, ...others.values()]; for (const q of all) { if (q.id === o.id || !q.a) continue; const dd = Math.hypot(q.x - o.x, q.z - o.z); if (dd < bd) { bd = dd; tg = q; } } ai.tgt = tg; ai.dir = Math.random() < .5 ? -1 : 1; }
    const tg = ai.tgt; if (!tg || !tg.a) return; const dx = tg.x - o.x, dz = tg.z - o.z, dist = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz); let da = want - o.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); o.ry += clamp(da, -3.2 * dt * lv.spd, 3.2 * dt * lv.spd);
    const sp = 4.1 * lv.spd; let fx = 0, fz = 0; const fwd = dist > 13 ? 1 : dist < 5 ? -.8 : .15; fx += -Math.sin(o.ry) * fwd; fz += -Math.cos(o.ry) * fwd; fx += Math.cos(o.ry) * ai.dir * .7; fz += -Math.sin(o.ry) * ai.dir * .7;
    const m = Math.hypot(fx, fz) || 1; o.x += fx / m * sp * dt; o.z += fz / m * sp * dt; const q = { x: o.x, y: 0, z: o.z }; collide(q); if (Math.abs(q.x - o.x) + Math.abs(q.z - o.z) > .01) ai.dir *= -1; o.x = q.x; o.z = q.z;
    ai.cd -= dt; const eye = new THREE.Vector3(o.x, 1.55, o.z), tp = new THREE.Vector3(tg.x, (tg.y || 0) + 1.2, tg.z);
    if (ai.cd <= 0 && dist < 30 && Math.abs(da) < .35 && losClear(eye, tp)) { ai.cd = lv.cd + rnd(0, .25); tracer(eye.clone().add(new THREE.Vector3(-Math.sin(o.ry), -.2, -Math.cos(o.ry)).multiplyScalar(.6)), tp.clone().add(new THREE.Vector3(rnd(-.4, .4), rnd(-.3, .3), rnd(-.4, .4)))); if (Math.random() < clamp((.62 - dist / 60) * lv.hit, .1, .75)) dmgTo(tg.id, Math.random() < .12 ? lv.dmg * 2 : lv.dmg, o.id, false); }
  }

  // ---------- frame
  const snap = () => { const l = [{ id: ME, x: P.x, y: P.y, z: P.z, ry: P.yaw, hp: P.hp, k: P.k, d: P.d, a: P.alive }]; if (isHost) others.forEach(o => { if (o.ai) l.push({ id: o.id, x: o.x, y: o.y, z: o.z, ry: o.ry, hp: o.hp, k: o.k, d: o.d, a: o.a }); }); return { l }; };
  function update(dt) {
    t = (Date.now() - startAt) / 1000; const dur = t, left = Math.max(0, DUR - t);
    if (t < 0) { msg('Sedia… ' + Math.ceil(-t), 300); } else if (t < .6) msg('MULA!', 500);
    const ready = t >= 0 && !ended;
    if (P.alive && ready) {
      let ix = mv.x, iz = mv.z; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
      const sp = SPEED * CLS.spd * (P.rel > 0 ? .85 : 1), c = Math.cos(P.yaw), s = Math.sin(P.yaw); P.x += (ix * c + iz * s) * sp * dt; P.z += (-ix * s + iz * c) * sp * dt; P.vy -= 19 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0) P.vy = 0; collide(P);
      P.cd -= dt; P.inv = Math.max(0, P.inv - dt); P.lastHit += dt; if (P.lastHit > 4 && P.hp < MAXHP) P.hp = Math.min(MAXHP, P.hp + 14 * dt); if (P.rel > 0) { P.rel -= dt; if (P.rel <= 0) P.ammos[P.w] = LOAD[P.w].mag; }
      const tg = aimTarget(); assistSlow = (tg ? .45 : 1) * (zoomed ? .3 : 1); root.querySelector('.xh').classList.toggle('on', !!tg); if (fireHeld || (auto && tg && (LOAD[P.w].pel > 1 ? Math.hypot(tg.x - P.x, tg.z - P.z) < 14 : LOAD[P.w].zoom ? zoomed : true))) fire();
    } else if (!P.alive && !ended) { P.respT -= dt; if (P.respT <= 0) { respawn(); msg('', 0); } }
    { const tf = zoomed ? 24 : baseFov; if (Math.abs(cam.fov - tf) > .1) { cam.fov += (tf - cam.fov) * Math.min(1, dt * 14); cam.updateProjectionMatrix(); } }
    P.kick = Math.max(0, P.kick - dt * 9); vm.position.z = P.kick * .05; vm.rotation.x = P.kick * .07; flash.visible = P.kick > .75; if (P.rel > 0) vm.rotation.x = -.5 * Math.sin(Math.min(1, (LOAD[P.w].rel - P.rel) / LOAD[P.w].rel) * Math.PI);
    others.forEach(o => { if (o.ai) botThink(o, dt); else if (o.bot) {} else { o.x += (o.tx - o.x) * Math.min(1, dt * 12); o.z += (o.tz - o.z) * Math.min(1, dt * 12); o.y += ((o.ty || 0) - o.y) * Math.min(1, dt * 12); let da = o.tr - o.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); o.ry += da * Math.min(1, dt * 12); if (t - o.last > 6) o.a = false; }
      if (o.bot && !o.ai) { /* bots owned by the host: follow broadcast like humans */ o.x += (o.tx - o.x) * Math.min(1, dt * 12); o.z += (o.tz - o.z) * Math.min(1, dt * 12); let da = o.tr - o.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); o.ry += da * Math.min(1, dt * 12); }
      o.mesh.visible = o.a; o.mesh.position.set(o.x, o.y || 0, o.z); o.mesh.rotation.y = o.ry; });
    // tracers fade
    tr.forEach(l => { if (l.visible) { l.userData.t -= dt; l.material.opacity = Math.max(0, l.userData.t / .09); if (l.userData.t <= 0) l.visible = false; } });
    // network state
    sendT -= dt; if (net && sendT <= 0) { sendT = .08; net.send('st', snap()); }
    // camera
    cam.position.set(P.x, P.y + (P.alive ? EYE : .4), P.z); cam.rotation.set(P.alive ? P.pitch : -.5, P.yaw, P.alive ? 0 : .6);
    // HUD
    const scores = [{ id: ME, k: P.k, d: P.d }, ...[...others.values()].map(o => ({ id: o.id, k: o.k, d: o.d }))].sort((a, b) => b.k - a.k);
    $('fpK').textContent = P.k + ' / ' + KILLS; $('fpS').textContent = scores[0].id === ME ? (scores[1] && scores[1].k === P.k ? 'Seri' : 'Kau mendahului') : nameOf(scores[0].id) + ' ' + scores[0].k; const mm2 = Math.floor(left / 60), ss = Math.floor(left % 60); $('fpT').textContent = t < 0 ? '3:00' : mm2 + ':' + String(ss).padStart(2, '0');
    $('fpA').textContent = P.rel > 0 ? '…' : P.ammos[P.w]; $('fpHi').style.width = (P.hp / MAXHP * 100) + '%'; $('fpHi').style.background = P.hp < MAXHP * .35 ? '#F0504A' : LIME; $('fpH').textContent = Math.ceil(P.hp);
    if (!ended && ready && (left <= 0 || scores[0].k >= KILLS)) finish(scores);
  }
  function finish(scores) {
    ended = true; fireHeld = false; if (document.exitPointerLock) document.exitPointerLock(); const place = scores.findIndex(s => s.id === ME) + 1, win = place === 1 && scores[0].k > (scores[1]?.k ?? -1), reward = Math.min(90, 15 + P.k * 4 + (win ? 25 : 0));
    const card = document.createElement('div'); card.className = 'fpz';
    card.innerHTML = `<h2>${win ? 'Menang!' : place === 1 ? 'Seri teratas' : 'Tempat ' + place}</h2><ol class="sb">${scores.map((s, i) => `<li class="${s.id === ME ? 'me' : ''}"><b>${i + 1}</b><span>${nameOf(s.id)}</span><b>${s.k} / ${s.d}</b></li>`).join('')}</ol><div style="font-size:14px;opacity:.8">kill / mati</div><div style="font-size:18px;font-weight:800">+${reward} Pitis</div>${net ? '' : '<button class="btn red" id="fpAgain">Main lagi</button>'}<button class="btn line" id="fpDone">Keluar</button>`;
    root.appendChild(card); card.querySelector('#fpDone').onclick = () => exit({ place, kills: P.k, deaths: P.d, reward, win }); const ag = card.querySelector('#fpAgain'); if (ag) ag.onclick = () => exit({ place, kills: P.k, deaths: P.d, reward, win, again: true });
  }
  let closed = false;
  function exit(res) { if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('mousemove', mm); removeEventListener('resize', size); document.removeEventListener('pointerlockchange', pl); try { document.exitPointerLock?.(); } catch (e) {} if (net) { net.send('bye', { id: ME }); net.leave(); } scene.traverse(o => { o.geometry?.dispose?.(); }); renderer.dispose(); renderer.forceContextLoss(); root.remove(); opts.onExit && opts.onExit(res); }
  $('fpX').onclick = () => { if (ended) return; if (net || P.k > 0 || t > 20) { ended = true; exit({ place: 0, kills: P.k, deaths: P.d, reward: 0, quit: true }); } else exit({ place: 0, kills: 0, deaths: 0, reward: 0, quit: true }); };
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); renderer.render(scene, cam); if (!closed) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  window.__fps = { P, others, update, fire, exit, get ended() { return ended; }, cam };
  return { exit };
}

/** Entry point. opts: { nick, onExit(res), onClose() } */
export function playFps(opts) {
  const go = () => openLobby({ nick: opts.nick, onClose: opts.onClose, onStart: cfg => runMatch(cfg, { onExit: res => { if (res && res.again) go(); else opts.onExit && opts.onExit(res); } }) });
  go();
}

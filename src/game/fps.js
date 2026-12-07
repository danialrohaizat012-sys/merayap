// Arena Meney: a small first-person deathmatch for Meney Gaming (phones first, desktop too).
// References: Krunker.io (short fast rounds, hitscan, headshots), Shell Shockers (light, forgiving, runs on weak phones),
// and the mobile-FPS lesson that touch aiming is hard, so we add slow-down aim assist and optional auto-fire.
// Online: up to 4 people in a room via Supabase Realtime broadcast (same transport as Mos Kart online); bots fill empty seats.
// Every client is trusted for its own movement and for the hits it claims. Nothing here has real-world value (cosmetic Pitis only).
import * as THREE from 'three';
import { sfx } from './sfx.js';
import { joinRoom, newCode } from './kartnet.js';
import { LIME as _L, buildArena as buildArt, buildFighter as buildFighterArt, buildWeapon, createFX, makeFaceNormal, muzzleStar } from './fpsart.js';

const EVENTS = ['start', 'st', 'hit', 'kill', 'sh', 'bye'];
const COLORS = ['#E03E36', '#1FA5A0', '#8E5BD6', '#FFC93C'], LIME = '#A7FF1B';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
const KILLS = 15, DUR = 180, HP = 100, EYE = 1.6, SPEED = 6.4, R = .42;
// cover blocks: [x, z, w, d, h]
const MAPS = [
  { id: 'arena', n: 'Arena Meney', d: 'Kotak neon, jarak dekat', half: 22, bg: '#1C1F3A', floor: '#343960', wall: '#2B2F52', accent: '#A7FF1B', sign: 'MENEY ARENA', cols: ['#3B3F66', '#4A3B66', '#2F5E66', '#66423B'],
    boxes: [[0, 0, 5, 5, 1.2], [-10, -8, 6, 1.5, 2.6], [10, 8, 6, 1.5, 2.6], [-9, 9, 1.5, 6, 2.6], [9, -9, 1.5, 6, 2.6], [0, -14, 8, 1.2, 1.2], [0, 14, 8, 1.2, 1.2], [-16, 0, 1.5, 6, 1.2], [16, 0, 1.5, 6, 1.2], [-4, -5, 1.5, 1.5, 2.2], [4, 5, 1.5, 1.5, 2.2], [5, -4, 1.5, 1.5, 2.2], [-5, 4, 1.5, 1.5, 2.2]],
    spawns: [[-19, -19], [19, -19], [-19, 19], [19, 19], [0, -19], [0, 19], [-19, 0], [19, 0]] },
  { id: 'gudang', n: 'Gudang Konsol', d: 'Lorong kontena', half: 26, bg: '#34291F', floor: '#54483C', wall: '#43372D', accent: '#FFB02E', sign: 'GUDANG MENEY', cols: ['#7A5A3A', '#8A6A44', '#5E4A36', '#6A4E3A'],
    boxes: [[-10, -12, 12, 1.2, 3], [10, -12, 12, 1.2, 3], [-10, 0, 12, 1.2, 3], [10, 0, 12, 1.2, 3], [-10, 12, 12, 1.2, 3], [10, 12, 12, 1.2, 3], [0, -6, 2.5, 2.5, 1.4], [0, 6, 2.5, 2.5, 1.4], [0, 0, 3, 3, 2.2], [-22, -6, 2, 2, 1.4], [22, 6, 2, 2, 1.4], [-22, 6, 2, 2, 1.4], [22, -6, 2, 2, 1.4], [0, -21, 6, 1.4, 1.4], [0, 21, 6, 1.4, 1.4]],
    spawns: [[-23, -23], [23, -23], [-23, 23], [23, 23], [0, -24], [0, 24], [-24, 0], [24, 0]] },
  { id: 'bumbung', n: 'Bumbung Pasar', d: 'Kecil dan laju', half: 17, bg: '#F28E6A', floor: '#555B73', wall: '#3A3F5C', accent: '#FF5A8A', sign: 'ATAS BUMBUNG', cols: ['#2F5E66', '#4A6A8A', '#66557A', '#7A4F5A'],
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
#fps svg{width:100%;height:100%;display:block}
#fps .xh{--g:5px;position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}#fps .xh i{position:absolute;background:#fff;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.55);transition:background .08s}
#fps .xh i:nth-child(1){left:-1px;top:calc(-1 * var(--g) - 9px);width:2px;height:9px}#fps .xh i:nth-child(2){left:-1px;top:var(--g);width:2px;height:9px}#fps .xh i:nth-child(3){top:-1px;left:calc(-1 * var(--g) - 9px);height:2px;width:9px}#fps .xh i:nth-child(4){top:-1px;left:var(--g);height:2px;width:9px}
#fps .xh u{position:absolute;left:-1.5px;top:-1.5px;width:3px;height:3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.5)}#fps .xh.on i,#fps .xh.on u{background:#FF5A52}
#fps .hm{position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px 0 0 -18px;pointer-events:none;opacity:0;transition:opacity .1s;transform:rotate(45deg) scale(1.05)}
#fps .hm::before,#fps .hm::after{content:'';position:absolute;inset:0;background:linear-gradient(currentColor,currentColor) 0 0/9px 3px no-repeat,linear-gradient(currentColor,currentColor) 0 0/3px 9px no-repeat,linear-gradient(currentColor,currentColor) 100% 0/9px 3px no-repeat,linear-gradient(currentColor,currentColor) 100% 0/3px 9px no-repeat,linear-gradient(currentColor,currentColor) 0 100%/9px 3px no-repeat,linear-gradient(currentColor,currentColor) 0 100%/3px 9px no-repeat,linear-gradient(currentColor,currentColor) 100% 100%/9px 3px no-repeat,linear-gradient(currentColor,currentColor) 100% 100%/3px 9px no-repeat}
#fps .hm{color:#fff;filter:drop-shadow(0 0 2px #000)}#fps .hm.on{opacity:1;transform:rotate(45deg) scale(1)}
#fps .vig,#fps .dmg{position:absolute;inset:0;pointer-events:none}#fps .dmg{background:radial-gradient(transparent 40%,rgba(224,62,54,.8));opacity:0;transition:opacity .4s}
#fps .vig{background:radial-gradient(transparent 55%,rgba(0,0,0,.45))}#fps.low .vig{background:radial-gradient(transparent 38%,rgba(224,40,40,.55));animation:fpLow 1s ease-in-out infinite}@keyframes fpLow{50%{opacity:.45}}
#fps .dirs{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}#fps .dh{position:absolute;left:-60px;top:-60px;width:120px;height:120px;animation:fpDh .75s ease-out forwards}#fps .dh::before{content:'';position:absolute;left:36px;top:-62px;width:48px;height:34px;background:#FF4B45;clip-path:polygon(50% 0,100% 100%,0 100%);filter:drop-shadow(0 0 6px #FF4B45)}@keyframes fpDh{to{opacity:0}}
#fps .top{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 6px);display:flex;justify-content:space-between;align-items:flex-start;padding:0 calc(env(safe-area-inset-right,0px) + 12px) 0 calc(env(safe-area-inset-left,0px) + 12px);pointer-events:none}
#fps .pill{display:flex;flex-direction:column;background:rgba(10,12,24,.55);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:3px 12px 4px;line-height:1}#fps .pill small{font:800 10px "Baloo 2",sans-serif;letter-spacing:.14em;opacity:.7}#fps .pill b{font:800 26px/1.05 "Baloo 2",sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.5)}#fps .pill em{font:700 12px "Baloo 2",sans-serif;font-style:normal;opacity:.85}
#fps .pill.mid{align-items:center;padding:4px 16px}#fps .pill.mid b{font-size:24px;letter-spacing:.03em}#fps .pill.amm{align-items:flex-end}#fps .pill.amm b{color:${LIME};font-size:30px}#fps .pill.amm b small{font-size:15px;letter-spacing:0;opacity:.6;margin-left:2px}
#fps .topr{display:flex;gap:8px;align-items:flex-start}#fps .x{pointer-events:auto;width:38px;height:38px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(10,12,24,.55);color:#fff;font:800 22px/1 sans-serif}
#fps .feed{position:absolute;right:calc(env(safe-area-inset-right,0px) + 12px);top:calc(env(safe-area-inset-top,0px) + 62px);display:flex;flex-direction:column;align-items:flex-end;gap:3px;pointer-events:none;font:800 13px "Baloo 2",sans-serif}#fps .feed span{background:rgba(10,12,24,.6);border-left:3px solid ${LIME};border-radius:6px;padding:2px 9px;animation:fpIn .2s ease-out}@keyframes fpIn{from{transform:translateX(30px);opacity:0}}
#fps .hp{position:absolute;left:calc(env(safe-area-inset-left,0px) + 12px);bottom:calc(env(safe-area-inset-bottom,0px) + 8px);width:min(38vw,200px);pointer-events:none;display:flex;align-items:flex-end;gap:8px}#fps .hpn{display:flex;flex-direction:column;align-items:flex-start;line-height:.9}#fps .hpn b{font:800 30px "Baloo 2",sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.6)}#fps .hpn small{font:800 9px "Baloo 2",sans-serif;letter-spacing:.14em;opacity:.7}
#fps .hp .bar{flex:1;height:12px;border-radius:4px;background:rgba(255,255,255,.16);overflow:hidden;transform:skewX(-18deg);border:1px solid rgba(255,255,255,.2);margin-bottom:4px}#fps .hp i{display:block;height:100%;width:100%;background:${LIME};transition:width .12s}
#fps .msg{position:absolute;left:0;right:0;top:30%;text-align:center;font:800 30px "Baloo 2",sans-serif;text-shadow:0 3px 0 #000,0 0 18px rgba(0,0,0,.6);pointer-events:none;white-space:pre-line;letter-spacing:.04em}
#fps .pop{position:absolute;pointer-events:none;font:800 20px "Baloo 2",sans-serif;color:#fff;text-shadow:0 2px 0 #000,0 0 6px rgba(0,0,0,.7);transform:translate(-50%,-50%);animation:fpPop .8s ease-out forwards;white-space:nowrap}#fps .pop.hs{color:#FFC93C;font-size:26px}@keyframes fpPop{0%{transform:translate(-50%,-30%) scale(.6);opacity:0}15%{transform:translate(-50%,-70%) scale(1.15);opacity:1}100%{transform:translate(-50%,-190%) scale(1);opacity:0}}
#fps .scope{position:absolute;inset:0;display:none;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 0,transparent 32vmin,#000 33vmin)}#fps .scope::before{content:'';position:absolute;left:50%;top:calc(50% - 33vmin);width:1px;height:66vmin;background:rgba(0,0,0,.75)}#fps .scope::after{content:'';position:absolute;left:calc(50% - 33vmin);right:calc(50% - 33vmin);top:50%;height:1px;background:rgba(0,0,0,.75)}
#fps .stick{position:absolute;left:6vw;bottom:calc(env(safe-area-inset-bottom,0px) + 56px);width:120px;height:120px;border-radius:50%;background:radial-gradient(rgba(255,255,255,.12),rgba(255,255,255,.04));border:2px solid rgba(255,255,255,.28);pointer-events:none;display:none}#fps .stick i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.3);border:2px solid rgba(255,255,255,.6)}
#fps .btn2{position:absolute;display:none;align-items:center;justify-content:center;border-radius:50%;border:2px solid rgba(255,255,255,.38);background:rgba(10,12,24,.5);color:#fff;font:800 13px "Baloo 2",sans-serif;touch-action:none;padding:0}#fps .btn2 svg{width:56%;height:56%}
#fps .fire{right:5vw;bottom:calc(env(safe-area-inset-bottom,0px) + 70px);width:96px;height:96px;background:radial-gradient(#F0504A,#B3261E);border-color:rgba(255,255,255,.7);box-shadow:0 0 22px rgba(240,80,74,.5)}#fps .jmp{right:calc(5vw + 106px);bottom:calc(env(safe-area-inset-bottom,0px) + 58px);width:62px;height:62px}#fps .rld{right:calc(5vw + 4px);bottom:calc(env(safe-area-inset-bottom,0px) + 176px);width:54px;height:54px}#fps .swp{right:calc(5vw + 4px);bottom:calc(env(safe-area-inset-bottom,0px) + 238px);width:54px;height:54px}#fps .zum{right:calc(5vw + 88px);bottom:calc(env(safe-area-inset-bottom,0px) + 190px);width:56px;height:56px}#fps .aut{right:calc(5vw + 100px);bottom:calc(env(safe-area-inset-bottom,0px) + 128px);width:52px;height:52px;font-size:12px}#fps .aut.on{background:${LIME};color:#14151F;border-color:${LIME}}
#fps.touch .stick,#fps.touch .btn2{display:flex}#fps .btn2:active{background:rgba(255,255,255,.35);transform:scale(.94)}
#fps .fpz{position:absolute;inset:0;box-sizing:border-box;color:#FFF7E6;background:radial-gradient(120% 90% at 50% 0,#1F2347,#0B0C14 70%);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 16px) 20px calc(env(safe-area-inset-bottom,0px) + 16px);text-align:center;overflow:auto}#fps .fpz>*{flex-shrink:0}#fps .fpz>:first-child{margin-top:auto}#fps .fpz>:last-child{margin-bottom:auto}
@media (max-height:520px) and (orientation:landscape){#fps .fpz.two{display:grid;grid-template-columns:1fr 1fr;align-content:center;justify-items:center;column-gap:24px;row-gap:8px}#fps .fpz.two>*{margin:0!important}#fps .fpz.two .lc{align-self:center}#fps .fpz.two .lc .lv{width:min(360px,100%)}#fps .fpz.two .fw{grid-column:1/-1}#fps .fpz{gap:6px;padding-top:10px;padding-bottom:10px}#fps .fpz h2{font-size:26px}#fps .fpz .btn{height:44px;font-size:17px}#fps .lv button{min-height:42px}#fps .lbcode{font-size:44px}}
#fps .fpz h2{margin:0;font:800 34px "Baloo 2",sans-serif;color:${LIME};text-shadow:0 3px 0 rgba(0,0,0,.5)}
#fps .sb{list-style:none;margin:0;padding:0;width:min(360px,100%);display:flex;flex-direction:column;gap:5px}#fps .sb li{display:flex;gap:10px;align-items:center;background:rgba(255,247,230,.08);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:6px 12px;font:800 17px "Baloo 2",sans-serif;text-align:left}#fps .sb li.me{background:${LIME};color:#14151F;border-color:${LIME}}#fps .sb li span{flex:1}#fps .sb li b:first-child{width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:14px}#fps .sb li.me b:first-child{background:rgba(0,0,0,.18)}
#fps .stats{display:flex;gap:8px;width:min(360px,100%)}#fps .stats div{flex:1;background:rgba(255,247,230,.08);border-radius:12px;padding:6px 4px;line-height:1.05}#fps .stats b{display:block;font:800 22px "Baloo 2",sans-serif;color:${LIME}}#fps .stats small{font:700 11px "Baloo 2",sans-serif;opacity:.75}
#fps .tag3{position:absolute;pointer-events:none;font:800 12px "Baloo 2",sans-serif;text-shadow:0 1px 2px #000;transform:translate(-50%,-100%);white-space:nowrap}
#fps .btn.line{color:#FFF7E6;border-color:rgba(255,247,230,.45)}
#fps .lv{display:flex;gap:7px;width:min(340px,100%)}#fps .lv button{flex:1;min-height:46px;border-radius:12px;border:2px solid rgba(255,247,230,.22);background:rgba(255,247,230,.06);color:#FFF7E6;font:800 15px/1.05 "Baloo 2",sans-serif;padding:4px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}#fps .lv button small{font:700 10.5px/1.1 "Baloo 2",sans-serif;opacity:.7}#fps .lv button.on{background:${LIME};color:#14151F;border-color:${LIME};box-shadow:0 0 18px rgba(167,255,27,.28)}#fps .lv button.on small{opacity:.8}
#fps .lbcode{font:800 70px/1 "Baloo 2",sans-serif;letter-spacing:.12em;color:#FFC93C;text-shadow:0 4px 0 #8E1F1A}#fps .fprow{display:flex;gap:8px;width:min(340px,100%)}#fps .fprow input{flex:1;min-width:0;height:52px;border-radius:14px;border:3px solid rgba(255,247,230,.3);background:rgba(255,247,230,.08);color:#FFF7E6;font:800 26px "Baloo 2",sans-serif;text-align:center;letter-spacing:.2em;text-transform:uppercase}
#fps .lc{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}#fps .rot{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(11,12,20,.94);text-align:center;font:800 20px "Baloo 2",sans-serif;padding:30px;z-index:3}`;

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
function nameSprite(text, color) { const t = canvasTex(256, 48, (g, w, h) => { g.font = '800 30px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(text, w / 2, 34); g.fillStyle = color; g.fillText(text, w / 2, 34); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.scale.set(1.9, .36, 1); s.renderOrder = 5; return s; }
const buildFighter = (color, nick) => buildFighterArt(color, nick, nameSprite);

// ---------------------------------------------------------------- lobby
function openLobby(opts) { // opts: { nick, onStart(cfg), onClose }
  const el = document.createElement('div'); el.id = 'fps'; document.body.appendChild(el); injectCss();
  const me = { id: Math.random().toString(36).slice(2, 10), nick: (opts.nick || 'Pemain').slice(0, 14), at: Date.now(), host: false };
  let room = null, code = '', list = [], started = false, msg = '', level = 1, mapI = 0, clsI = 0;
  const close = () => { if (room && !started) room.leave(); el.remove(); if (!started) opts.onClose && opts.onClose(); };
  const lvBtns = () => `<div class="lv">${LEVELS.map((l, i) => `<button data-l="${i}" class="${i === level ? 'on' : ''}">${l.n}</button>`).join('')}</div>`;
  const mapBtns = () => `<div class="lv">${MAPS.map((m, i) => `<button data-m="${i}" class="${i === mapI ? 'on' : ''}" ><b>${m.n}</b><small>${m.d}</small></button>`).join('')}</div>`;
  const clsBtns = () => `<div class="lv">${CLASSES.map((c, i) => `<button data-c="${i}" class="${i === clsI ? 'on' : ''}" ><b>${c.n}</b><small>${c.hp} HP</small></button>`).join('')}</div><div id="clsD" style="font-size:13px;opacity:.85;min-height:32px;max-width:320px">${CLASSES[clsI].d}</div>`;
  const bindLv = () => { el.querySelectorAll('.lv button[data-c]').forEach(b => b.onclick = () => { clsI = +b.dataset.c; el.querySelectorAll('.lv button[data-c]').forEach(x => x.classList.toggle('on', +x.dataset.c === clsI)); const d = el.querySelector('#clsD'); if (d) d.textContent = CLASSES[clsI].d; }); bindLv2(); };
  const bindLv2 = () => { el.querySelectorAll('.lv button[data-l]').forEach(b => b.onclick = () => { level = +b.dataset.l; el.querySelectorAll('.lv button[data-l]').forEach(x => x.classList.toggle('on', +x.dataset.l === level)); }); el.querySelectorAll('.lv button[data-m]').forEach(b => b.onclick = () => { mapI = +b.dataset.m; el.querySelectorAll('.lv button[data-m]').forEach(x => x.classList.toggle('on', +x.dataset.m === mapI)); }); };
  const render = () => {
    if (!room) {
      el.innerHTML = `<div class="fpz two"><div class="fw" style="font:800 13px 'Baloo 2';letter-spacing:.1em;opacity:.8">MENEY GAMING</div><h2 class="fw">Arena Meney FPS</h2><div class="fw" style="max-width:420px;font-size:15px;line-height:1.3">Tembak-menembak 3 minit. Dahulu ${KILLS} kill menang. Pilih peta dan kelas. Sehingga 4 pemain; tempat kosong diisi robot.</div><div class="lc">${mapBtns()}${clsBtns()}${lvBtns()}</div><div class="lc">
        <button class="btn red" id="fSolo">Main sendirian (lawan robot)</button><button class="btn" id="fMake">Buat bilik online</button><div class="fprow"><input id="fCode" maxlength="4" placeholder="KOD" autocapitalize="characters" autocomplete="off"><button class="btn line" id="fJoin" style="width:auto;padding:0 18px">Sertai</button></div>
        <div style="font-size:14px;min-height:18px">${msg}</div><button class="linkbtn" id="fX" style="color:#FFF7E6">Batal</button></div></div>`;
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
  root.innerHTML = `<canvas></canvas><div class="vig"></div><div class="dmg"></div><div class="scope"></div><div class="xh"><i></i><i></i><i></i><i></i><u></u></div><div class="hm"></div><div class="dirs"></div>
    <div class="top"><div class="pill"><small>KILL</small><b id="fpK">0 / ${KILLS}</b><em id="fpS">Kau mendahului</em></div><div class="pill mid"><b id="fpT">3:00</b></div><div class="topr"><div class="pill amm"><b id="fpA">30</b><em id="fpWn">Raifal</em></div><button class="x" id="fpX" aria-label="Keluar">&times;</button></div></div>
    <div class="feed" id="fpF"></div><div class="hp"><div class="hpn"><b id="fpH">100</b><small>NYAWA</small></div><div class="bar"><i id="fpHi"></i></div></div><div class="msg" id="fpM"></div>
    <div class="stick" id="fpSt"><i></i></div><div class="btn2 fire" id="fpFire" aria-label="Tembak"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="6.5"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg></div><div class="btn2 jmp" id="fpJ" aria-label="Lompat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12l6-6 6 6M6 19l6-6 6 6"/></svg></div><div class="btn2 rld" id="fpR" aria-label="Isi peluru"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.5 3.5v5h-5"/></svg></div><div class="btn2 aut on" id="fpAu">AUTO</div><div class="btn2 swp" id="fpW" aria-label="Tukar senjata"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/></svg></div><div class="btn2 zum" id="fpZ" style="visibility:hidden" aria-label="Zum"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg></div>
    <div class="rot" id="fpRot">Pusing telefon ke mod mendatar (landscape) untuk FPS yang selesa.<br><small style="font-weight:600;opacity:.75;font-size:15px">Boleh juga main menegak.</small></div>`;
  document.body.appendChild(root); const $ = id => root.querySelector('#' + id), cv = root.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, .08, 90); cam.rotation.order = 'YXZ'; scene.add(cam); setMap(cfg.map || 0); buildArt(scene, MAP, BOXES, HALF);
  const CLS = CLASSES[cfg.cls || 0] || CLASSES[0], LOAD = CLS.w.map(i => WEAPONS[i]), MAXHP = CLS.hp; let zoomed = false, baseFov = 72;
  let dprCap = Math.min(window.devicePixelRatio || 1, 1.5); let W = 1, H = 1; const size = () => { W = window.innerWidth; H = window.innerHeight; renderer.setPixelRatio(dprCap); renderer.setSize(W, H, false); cam.aspect = W / H; baseFov = W / H < .8 ? 84 : 72; if (!zoomed) cam.fov = baseFov; cam.updateProjectionMatrix(); $('fpRot').style.display = 'none'; }; size(); addEventListener('resize', size);
  // viewmodel: one model per weapon, with bob, sway, recoil, reload and swap animations; effects pool for tracers, sparks and bullet holes
  const vm = new THREE.Group(), vmW = LOAD.map(w => { const g = buildWeapon(WEAPONS.indexOf(w), MAP.accent); g.visible = false; vm.add(g); return g; }); vm.scale.setScalar(.62); cam.add(vm);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: muzzleStar(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); flash.scale.setScalar(.4); flash.visible = false; flash.renderOrder = 9; vm.add(flash);
  let flashT = 0, bobT = 0, swT = 0, shake = 0, lastYaw = 0, lastPitch = 0, swayX = 0, swayY = 0, spdNow = 0, lastPX = 0, lastPZ = 0, spread = 0;
  const xhEl = root.querySelector('.xh'), mzW = new THREE.Vector3();
  const setWeaponLook = () => { const w = LOAD[P.w]; vmW.forEach((g, i) => { g.visible = i === P.w; }); flash.position.copy(vmW[P.w].userData.muzzle); swT = .28; zoomed = false; vm.visible = true; const wn = root.querySelector('#fpWn'); if (wn) wn.textContent = w.n; const zb = root.querySelector('#fpZ'); if (zb) zb.style.visibility = w.zoom ? 'visible' : 'hidden'; const sc = root.querySelector('.scope'); if (sc) sc.style.display = 'none'; };
  const FX = createFX(scene, makeFaceNormal(BOXES, HALF)), tracer = (a, b, c) => FX.tracer(a, b, c);
  const popV = new THREE.Vector3(); const popup = (x, y, z, text, cls = '') => { cam.updateMatrixWorld(); popV.set(x, y, z).project(cam); if (popV.z > 1) return; const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = text; e.style.left = ((popV.x * .5 + .5) * W) + 'px'; e.style.top = ((-popV.y * .5 + .5) * H) + 'px'; root.appendChild(e); setTimeout(() => e.remove(), 800); };

  // ---------- state
  const lv = LEVELS[cfg.level ?? 1], ME = cfg.me, net = cfg.net, isHost = cfg.host, mi = cfg.players.findIndex(p => p.id === ME);
  const P = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, hp: MAXHP, k: 0, d: 0, alive: true, respT: 0, inv: 0, ammos: LOAD.map(w => w.mag), w: 0, rel: 0, cd: 0, lastHit: 0, kick: 0, shots: 0, hits: 0, heads: 0, nick: cfg.players[mi]?.nick || 'Kau' };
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
  const hurtMe = (d, by) => { if (!P.alive || P.inv > 0 || ended || t < 0) return; P.hp -= d; P.lastHit = 0; const dm = root.querySelector('.dmg'); dm.style.opacity = 1; setTimeout(() => dm.style.opacity = 0, 60); buzz(30); sfx.hit?.(); shake = Math.min(1, shake + .35 + d / 80); { const at = others.get(by); if (at) { let da = Math.atan2(at.x - P.x, -(at.z - P.z)) + P.yaw; const e = document.createElement('i'); e.className = 'dh'; e.style.transform = `rotate(${da}rad)`; root.querySelector('.dirs').appendChild(e); setTimeout(() => e.remove(), 800); } } if (P.hp <= 0) { P.hp = 0; P.alive = false; P.respT = 2.6; P.d++; kill(by, ME); msg('Dihapuskan oleh ' + nameOf(by), 2200); } };
  const kill = (by, to) => { if (by === ME && to !== ME) { msg('Tewas: ' + nameOf(to), 1100); const q = others.get(to); if (q) popup(q.x, q.y + 1.9, q.z, 'TEWAS', 'hs'); } feed((by === ME ? 'Kau' : nameOf(by)) + ' → ' + (to === ME ? 'Kau' : nameOf(to))); credit(by); if (net) net.send('kill', { by, to }); };
  const credit = by => { if (by === ME) { P.k++; sfx.coin?.(); } else { const o = others.get(by); if (o && o.ai) o.k++; } };
  const dmgTo = (toId, d, by, hs) => { if (toId === ME) hurtMe(d, by); else { const o = others.get(toId); if (!o) return; if (o.ai) { botHurt(o, d, by); } else if (net) net.send('hit', { to: toId, d, by, hs }); } };
  const botHurt = (o, d, by) => { if (!o.a || o.inv > 0) return; o.hp -= d; o.mesh.userData.hurt = 1; if (o.hp <= 0) { o.hp = 0; o.a = false; o.d++; o.ai.resp = 3; kill(by, o.id); } };
  const handlers = { hit: pl2 => { if (pl2.to === ME) hurtMe(pl2.d, pl2.by); else { const o = others.get(pl2.to); if (o && o.ai) botHurt(o, pl2.d, pl2.by); } }, kill: pl2 => { feed((pl2.by === ME ? 'Kau' : nameOf(pl2.by)) + ' → ' + (pl2.to === ME ? 'Kau' : nameOf(pl2.to))); if (pl2.by === ME) { P.k++; sfx.coin?.(); } else { const o = others.get(pl2.by); if (o && o.ai) o.k++; } },
    st: pl2 => { for (const s of pl2.l) { if (s.id === ME) continue; const o = others.get(s.id); if (!o || o.ai) continue; o.tx = s.x; o.tz = s.z; o.ty = s.y; o.tr = s.ry; o.hp = s.hp; o.k = s.k; o.d = s.d; if (!o.a && s.a) { o.x = s.x; o.z = s.z; } o.a = s.a; o.last = t; } },
    sh: pl2 => { tracer(new THREE.Vector3(pl2.a[0], pl2.a[1], pl2.a[2]), new THREE.Vector3(pl2.b[0], pl2.b[1], pl2.b[2]), '#FFB0A0'); sfx.tick?.(8); }, bye: () => {} };
  if (net) Object.assign(net.handlers, handlers);
  const fire = () => {
    const w = LOAD[P.w]; if (P.cd > 0 || P.rel > 0 || !P.alive || t < 0) return; if (P.ammos[P.w] <= 0) { reload(); return; } P.ammos[P.w]--; P.cd = 1 / w.rate; P.kick = 1; P.shots++; flashT = .055; shake = Math.min(1, shake + (w.pel > 1 ? .4 : w.zoom ? .55 : .12)); sfx.tick?.(w.pel > 1 ? 26 : 14); if (w.pel > 1) buzz(25); mzW.copy(vmW[P.w].userData.muzzle); vmW[P.w].localToWorld(mzW);
    const base = (w.zoom && !zoomed ? w.hip : w.spread) + Math.hypot(mv.x, mv.z) * .012 + (P.y > .05 ? .02 : 0), o = eyePos().clone(), d0 = camDir().clone(), dm = new Map();
    for (let i = 0; i < w.pel; i++) {
      const d = d0.clone(); d.x += rnd(-base, base); d.y += rnd(-base, base); d.z += rnd(-base, base); d.normalize();
      let best = wallDist(o, d, w.range), target = null, hs = false;
      others.forEach(e => { if (!e.a) return; const c = tmp.set(e.x, e.y + 1.55, e.z), th = raySphere(o, d, c, .27); if (th < best) { best = th; target = e; hs = true; } const cb = new THREE.Vector3(e.x, e.y + .88, e.z), tb = raySphere(o, d, cb, .5); if (tb < best) { best = tb; target = e; hs = false; } });
      const end = o.clone().add(d.clone().multiplyScalar(best)); if (i < 4) tracer(mzW.clone(), end); if (target) FX.burst(end, target.color, 9, 3.6, 1, .4); else if (best < w.range - .5) FX.impact(end); if (i === 0 && net) net.send('sh', { a: [o.x, o.y - .15, o.z], b: [end.x, end.y, end.z] });
      if (target) { let q = hs ? w.hs : w.dmg; if (w.fall) q *= clamp(1 - best / w.fall, .25, 1); const r = dm.get(target.id) || { t: target, d: 0, hs: false }; r.d += q; r.hs = r.hs || hs; dm.set(target.id, r); }
    }
    dm.forEach(r => { dmgTo(r.t.id, Math.round(r.d), ME, r.hs); hm(r.hs); P.hits++; if (r.hs) P.heads++; popup(r.t.x, r.t.y + (r.hs ? 2.05 : 1.55), r.t.z, r.hs ? 'KEPALA ' + Math.round(r.d) : Math.round(r.d), r.hs ? 'hs' : ''); r.t.mesh.userData.hurt = 1; });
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
    if (ai.cd <= 0 && dist < 30 && Math.abs(da) < .35 && losClear(eye, tp)) { ai.cd = lv.cd + rnd(0, .25); const hit = Math.random() < clamp((.62 - dist / 60) * lv.hit, .1, .75), aim = tp.clone().add(new THREE.Vector3(rnd(-.4, .4), rnd(-.3, .3), rnd(-.4, .4))), dd = aim.clone().sub(eye).normalize(), reach = hit ? eye.distanceTo(aim) : wallDist(eye, dd, 60), endP = eye.clone().addScaledVector(dd, reach);
      tracer(eye.clone().add(new THREE.Vector3(-Math.sin(o.ry), -.2, -Math.cos(o.ry)).multiplyScalar(.7)), endP, '#FFB0A0'); o.fired = .08; if (!hit && reach < 59) FX.impact(endP); if (hit) dmgTo(tg.id, Math.random() < .12 ? lv.dmg * 2 : lv.dmg, o.id, false); }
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
    P.kick = Math.max(0, P.kick - dt * 9);
    { const dx = P.x - lastPX, dz = P.z - lastPZ; lastPX = P.x; lastPZ = P.z; spdNow += (Math.min(8, Math.hypot(dx, dz) / Math.max(dt, .001)) - spdNow) * Math.min(1, dt * 8); if (P.y > .02) spdNow *= .8;
      bobT += dt * (3 + spdNow * 1.6); const k = Math.min(1, spdNow / 5) * (zoomed ? 0 : 1);
      let dyaw = P.yaw - lastYaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); const dpit = P.pitch - lastPitch; lastYaw = P.yaw; lastPitch = P.pitch;
      swayX += (clamp(dyaw * 1.2, -.07, .07) - swayX) * Math.min(1, dt * 10); swayY += (clamp(-dpit * 1.2, -.05, .05) - swayY) * Math.min(1, dt * 10);
      swT = Math.max(0, swT - dt); const sw = swT / .28, rl = P.rel > 0 ? Math.sin(Math.min(1, (LOAD[P.w].rel - P.rel) / LOAD[P.w].rel) * Math.PI) : 0;
      vm.position.set(.2 + Math.sin(bobT) * .012 * k + swayX - rl * .02, -.21 - Math.abs(Math.cos(bobT)) * .014 * k + swayY - sw * .3 - rl * .12, -.4 + P.kick * .07);
      vm.rotation.set(P.kick * .12 - rl * .7 + sw * .5 + swayY * 1.5, -swayX * 2 + Math.sin(bobT * .5) * .01 * k, rl * .5 + swayX * 1.2);
      flashT = Math.max(0, flashT - dt); flash.visible = flashT > 0 && vm.visible; if (flash.visible) { flash.material.rotation = Math.random() * 6.28; flash.scale.setScalar(.3 + Math.random() * .22); }
      shake = Math.max(0, shake - dt * 3.2); spread += (((Math.hypot(mv.x, mv.z) > .05 || keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD) ? 7 : 0) + P.kick * 9 - spread) * Math.min(1, dt * 14); xhEl.style.setProperty('--g', (4 + spread).toFixed(1) + 'px'); }
    root.classList.toggle('low', P.alive && P.hp < MAXHP * .35);
    others.forEach(o => { if (o.ai) botThink(o, dt); else if (o.bot) {} else { o.x += (o.tx - o.x) * Math.min(1, dt * 12); o.z += (o.tz - o.z) * Math.min(1, dt * 12); o.y += ((o.ty || 0) - o.y) * Math.min(1, dt * 12); let da = o.tr - o.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); o.ry += da * Math.min(1, dt * 12); if (t - o.last > 6) o.a = false; }
      if (o.bot && !o.ai) { /* bots owned by the host: follow broadcast like humans */ o.x += (o.tx - o.x) * Math.min(1, dt * 12); o.z += (o.tz - o.z) * Math.min(1, dt * 12); let da = o.tr - o.ry; da = Math.atan2(Math.sin(da), Math.cos(da)); o.ry += da * Math.min(1, dt * 12); }
      const U = o.mesh.userData; if (o.wasA === undefined) o.wasA = o.a; if (o.wasA && !o.a) { U.die(); const pv = new THREE.Vector3(o.x, 1.1, o.z); FX.burst(pv, o.color, 24, 5.5, 1.3, .8, 7); FX.burst(pv, '#FFFFFF', 8, 4, 1.5, .5, 7); FX.ring(pv, o.color); } else if (!o.wasA && o.a) U.revive(); o.wasA = o.a;
      o.mesh.visible = o.a || (U.deathT >= 0 && U.deathT < 1.3); o.mesh.position.set(o.x, o.y || 0, o.z); o.mesh.rotation.y = o.ry; { const sp = Math.min(7, Math.hypot(o.x - (o.px ?? o.x), o.z - (o.pz ?? o.z)) / Math.max(dt, .001)); o.px = o.x; o.pz = o.z; o.fired = Math.max(0, (o.fired || 0) - dt); if (o.mesh.visible) U.anim(dt, sp, o.fired > 0); } });
    FX.update(dt);
    // network state
    sendT -= dt; if (net && sendT <= 0) { sendT = .08; net.send('st', snap()); }
    // camera
    { const sk = shake * shake, r = () => Math.random() - .5; cam.position.set(P.x + r() * sk * .07, P.y + (P.alive ? EYE : .4) + Math.sin(bobT * 2) * .014 * Math.min(1, spdNow / 5) + r() * sk * .07, P.z + r() * sk * .07); cam.rotation.set((P.alive ? P.pitch : -.5) + r() * sk * .035, P.yaw, (P.alive ? -swayX * .6 : .6) + r() * sk * .04); }
    // HUD
    const scores = [{ id: ME, k: P.k, d: P.d }, ...[...others.values()].map(o => ({ id: o.id, k: o.k, d: o.d }))].sort((a, b) => b.k - a.k);
    $('fpK').textContent = P.k + ' / ' + KILLS; $('fpS').textContent = scores[0].id === ME ? (scores[1] && scores[1].k === P.k ? 'Seri' : 'Kau mendahului') : nameOf(scores[0].id) + ' ' + scores[0].k; const mm2 = Math.floor(left / 60), ss = Math.floor(left % 60); $('fpT').textContent = t < 0 ? '3:00' : mm2 + ':' + String(ss).padStart(2, '0');
    $('fpA').innerHTML = P.rel > 0 ? '…' : P.ammos[P.w] + '<small>/' + LOAD[P.w].mag + '</small>'; $('fpHi').style.width = (P.hp / MAXHP * 100) + '%'; $('fpHi').style.background = P.hp < MAXHP * .35 ? '#F0504A' : LIME; $('fpH').textContent = Math.ceil(P.hp);
    if (!ended && ready && (left <= 0 || scores[0].k >= KILLS)) finish(scores);
  }
  function finish(scores) {
    ended = true; fireHeld = false; if (document.exitPointerLock) document.exitPointerLock(); const place = scores.findIndex(s => s.id === ME) + 1, win = place === 1 && scores[0].k > (scores[1]?.k ?? -1), reward = Math.min(90, 15 + P.k * 4 + (win ? 25 : 0));
    const card = document.createElement('div'); card.className = 'fpz';
    const acc = P.shots ? Math.round(P.hits / P.shots * 100) : 0;
    card.innerHTML = `<div class="fw" style="font:800 13px 'Baloo 2';letter-spacing:.14em;opacity:.75">TAMAT</div><h2>${win ? 'Menang!' : place === 1 ? 'Seri teratas' : 'Tempat ' + place}</h2><ol class="sb">${scores.map((s, i) => `<li class="${s.id === ME ? 'me' : ''}"><b>${i + 1}</b><span>${nameOf(s.id)}</span><b style="width:auto;background:none">${s.k} / ${s.d}</b></li>`).join('')}</ol><div class="stats"><div><b>${P.k}</b><small>kill</small></div><div><b>${acc}%</b><small>tepat</small></div><div><b>${P.heads}</b><small>kepala</small></div></div><div style="font-size:20px;font-weight:800;color:#FFC93C">+${reward} Pitis</div>${net ? '' : '<button class="btn red" id="fpAgain">Main lagi</button>'}<button class="btn line" id="fpDone">Keluar</button>`;
    root.appendChild(card); card.querySelector('#fpDone').onclick = () => exit({ place, kills: P.k, deaths: P.d, reward, win }); const ag = card.querySelector('#fpAgain'); if (ag) ag.onclick = () => exit({ place, kills: P.k, deaths: P.d, reward, win, again: true });
  }
  let closed = false;
  function exit(res) { if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('mousemove', mm); removeEventListener('resize', size); document.removeEventListener('pointerlockchange', pl); try { document.exitPointerLock?.(); } catch (e) {} if (net) { net.send('bye', { id: ME }); net.leave(); } scene.traverse(o => { o.geometry?.dispose?.(); }); renderer.dispose(); renderer.forceContextLoss(); root.remove(); opts.onExit && opts.onExit(res); }
  $('fpX').onclick = () => { if (ended) return; if (net || P.k > 0 || t > 20) { ended = true; exit({ place: 0, kills: P.k, deaths: P.d, reward: 0, quit: true }); } else exit({ place: 0, kills: 0, deaths: 0, reward: 0, quit: true }); };
  let accT = 0, accN = 0; const loop = now => { const dt = Math.min(.05, (now - last) / 1000); accT += (now - last) / 1000; accN++; last = now; if (accN >= 45) { if (accT / accN > .027 && dprCap > .75) { dprCap = Math.max(.75, dprCap - .25); size(); } accT = 0; accN = 0; } update(dt); renderer.render(scene, cam); if (!closed) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  window.__fps = { P, others, update, fire, exit, get ended() { return ended; }, cam };
  return { exit };
}

/** Entry point. opts: { nick, onExit(res), onClose() } */
export function playFps(opts) {
  const go = () => openLobby({ nick: opts.nick, onClose: opts.onClose, onStart: cfg => runMatch(cfg, { onExit: res => { if (res && res.again) go(); else opts.onExit && opts.onExit(res); } }) });
  go();
}

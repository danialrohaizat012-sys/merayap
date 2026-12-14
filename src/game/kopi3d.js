// Toko Kopi Téja: specialty coffee bar in 3D. Customers order espresso drinks; the player works the real workflow:
// grind to dose (17-19 g) -> tamp (pressure timing) -> pull the shot (stop at ~36 g in ~25-30 s) -> [americano: add hot water]
// -> [milk drinks: steam to 55-65 C with the right foam, then pour and draw latte art, finish with a pull-through].
// References: Pourhouse (open-source 3D barista game), Coffee Express, Latte Art Simulator; recipe numbers from specialty-coffee practice
// (18 g in, 36 g out, 25-30 s, 92-94 C water, milk 55-65 C). One WebGL renderer, a RoomEnvironment for reflections, no shadow maps.
// Resolves { served, spilled, score, stars, quit } like the old kopi.js, so the reward code in main.js is unchanged.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[(Math.random() * a.length) | 0];
const lerp = (a, b, k) => a + (b - a) * k;
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };

export const DRINKS = {
  espresso: { n: 'Espresso', val: 20, steps: ['grind', 'tamp', 'brew'], size: .8 },
  americano: { n: 'Americano', val: 24, steps: ['grind', 'tamp', 'brew', 'water'], size: 1.1 },
  latte: { n: 'Latte', val: 32, steps: ['grind', 'tamp', 'brew', 'steam', 'pour'], size: 1.2, foam: .22 },
  flatwhite: { n: 'Flat White', val: 36, steps: ['grind', 'tamp', 'brew', 'steam', 'pour'], size: 1.0, foam: .1 },
  cappuccino: { n: 'Cappuccino', val: 34, steps: ['grind', 'tamp', 'brew', 'steam', 'pour'], size: 1.1, foam: .42 },
};
const BEANS = ['Liberica Sarawak', 'Gayo Aceh', 'Yirgacheffe Ethiopia', 'Kintamani Bali', 'Sidamo Ethiopia', 'Arabica Cameron Highlands'];
const PEOPLE = [['AB', '#E8B48A'], ['KM', '#7A4A2E'], ['ZN', '#C99A6E'], ['HS', '#E8B48A'], ['WN', '#7A4A2E'], ['IR', '#C99A6E']];
const TOTAL = 150, PAT = 55, STAR_AT = [190, 330, 500];
const STEP_NAME = { grind: 'Kisar biji', tamp: 'Tamp', brew: 'Tarik shot', water: 'Tambah air panas', steam: 'Kukus susu', pour: 'Tuang dan lukis' };
const STEP_HELP = {
  grind: 'Tahan butang untuk kisar. Dos sasaran berbeza setiap pesanan. Berhenti dalam zon hijau yang sempit.',
  tamp: 'Ketik Tekan bila penanda berada dalam zon hijau. Tekanan sekata, tidak terlalu lembut atau kuat.',
  brew: 'Tekan Mula. Henti tepat pada 36 g (zon hijau sempit). Masa ideal 25 hingga 30 saat, kisar dan tamp yang lemah mengganggu masa.',
  water: 'Tahan untuk tambah air panas. Berhenti dalam zon hijau.',
  steam: 'Udara: tahan di awal untuk buih. Putar: tahan untuk panaskan. Panas cepat, berhenti tepat pada 57 hingga 63 darjah.',
  pour: 'Tahan pada cawan untuk tuang. Goyang kiri dan kanan untuk lukis. Angkat bila hampir penuh, leret ke atas untuk tarik.',
};

const CSS = `
.kt{position:absolute;inset:0;background:#1B1410;overflow:hidden;color:#FFF7E6;font-family:"Baloo 2",system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
.kt canvas{position:absolute;left:0;right:0;top:112px;bottom:196px;width:100%;height:calc(100% - 308px);touch-action:none;display:block}
.kt-top{position:absolute;left:0;right:0;top:0;height:112px;padding:6px 8px 0;box-sizing:border-box;background:linear-gradient(#2A1D15,#1B1410)}
.kt-hd{display:flex;align-items:center;gap:8px;height:44px}.kt-hd b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:16px}.kt-x{flex:none;width:44px;height:44px;border-radius:50%;border:2px solid #FFF7E6;background:#3A2A20;color:#FFF7E6;font:800 20px/1 sans-serif;padding:0}
.kt-hd b{flex:1;font:800 17px "Baloo 2",sans-serif}.kt-sc{font:800 15px "Baloo 2",sans-serif;background:#3A2A20;border-radius:12px;padding:2px 10px}.kt-clk{font:800 15px "Baloo 2",sans-serif;background:#C2410C;border-radius:12px;padding:2px 10px;min-width:44px;text-align:center}
.kt-tix{display:flex;gap:6px;margin-top:4px}.kt-tk{flex:1;min-width:0;height:66px;border-radius:12px;background:#3A2A20;border:2px solid #5A4332;padding:3px 5px;box-sizing:border-box;position:relative;overflow:hidden}.kt-tk.act{border-color:#FFC93C;background:#4B3626}.kt-tk.empty{opacity:.35}
.kt-tk i{position:absolute;left:0;bottom:0;height:5px;background:#4ADE80}.kt-tk .av{display:inline-block;width:20px;height:20px;border-radius:50%;font:800 10px/20px sans-serif;text-align:center;color:#1B1410;vertical-align:middle;margin-right:4px}
.kt-tk b{font:800 13px/1.1 "Baloo 2",sans-serif;display:block;margin-top:1px}.kt-tk small{font:700 10px/1.1 "Baloo 2",sans-serif;opacity:.75;display:block}
.kt-ctl{position:absolute;left:0;right:0;bottom:0;height:196px;padding:6px 10px 10px;box-sizing:border-box;background:linear-gradient(#1B1410,#2A1D15);display:flex;flex-direction:column;gap:6px}
.kt-st{font:800 15px/1.2 "Baloo 2",sans-serif;color:#FFC93C}.kt-hp{font:700 12px/1.3 "Baloo 2",sans-serif;opacity:.85;min-height:32px}
.kt-g{position:relative;height:22px;border-radius:11px;background:#3A2A20;border:2px solid #5A4332;overflow:hidden}.kt-g u{position:absolute;top:0;bottom:0;background:rgba(74,222,128,.5);border-left:2px solid #4ADE80;border-right:2px solid #4ADE80}.kt-g i{position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2px;border-radius:3px;background:#FFC93C}.kt-g span{position:absolute;inset:0;text-align:center;font:800 13px/20px "Baloo 2",sans-serif;text-shadow:0 1px 2px #000}
.kt-bt{display:flex;gap:8px;flex:1}.kt-b{flex:1;border-radius:16px;border:0;background:#E03E36;color:#fff;font:800 20px "Baloo 2",sans-serif;box-shadow:0 5px 0 #8A1F1A;touch-action:none}.kt-b:active,.kt-b.hold{transform:translateY(3px);box-shadow:0 2px 0 #8A1F1A}.kt-b.alt{background:#2E9D5B;box-shadow:0 5px 0 #1B6A3C}.kt-b.gr{background:#5A4332;box-shadow:0 5px 0 #3A2A20;font-size:16px}.kt-b[disabled]{opacity:.4}
.kt-msg{position:absolute;left:12px;right:12px;top:122px;z-index:4;text-align:center;font:800 17px "Baloo 2",sans-serif;background:rgba(20,22,40,.9);border:2px solid #FFC93C;border-radius:14px;padding:6px 10px;opacity:0;transition:opacity .2s;pointer-events:none}.kt-msg.on{opacity:1}
.kt-card{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.72);padding:16px}.kt-card>div{width:min(350px,100%);background:#FFF7E6;color:#2B1D16;border-radius:18px;padding:16px;font:700 14px/1.4 "Baloo 2",sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.35)}.kt-card h3{margin:0 0 6px;font:800 24px "Baloo 2",sans-serif}.kt-card ul{margin:6px 0;padding-left:18px}.kt-card .kt-b{width:100%;height:52px;margin-top:8px;flex:none}
@media (orientation:landscape) and (max-height:520px){.kt canvas{top:0;bottom:0;right:270px;left:0;width:calc(100% - 270px);height:100%}.kt-top{left:auto;width:270px;height:auto;bottom:auto;padding-bottom:4px}.kt-tk{height:56px}.kt-ctl{left:auto;width:270px;top:130px;height:auto;bottom:0}.kt-msg{right:282px;top:8px}}
`;

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g, t }; }
const STEEL = () => new THREE.MeshStandardMaterial({ color: '#C9CED6', metalness: .85, roughness: .28 });

export function playKopi(host) {
  return new Promise(resolve => {
    if (!document.getElementById('ktCss')) { const s = document.createElement('style'); s.id = 'ktCss'; s.textContent = CSS; document.head.appendChild(s); }
    host.innerHTML = ''; const root = document.createElement('div'); root.className = 'kt'; host.append(root);
    root.innerHTML = `<div class="kt-top"><div class="kt-hd"><button class="kt-x" aria-label="Keluar">×</button><b>Toko Kopi Téja</b><span class="kt-sc">0</span><span class="kt-clk">2:30</span></div><div class="kt-tix"></div></div><div class="kt-msg"></div><div class="kt-ctl"><div class="kt-st"></div><div class="kt-hp"></div><div class="kt-g"><u></u><i></i><span></span></div><div class="kt-bt"></div></div>`;
    const $ = s => root.querySelector(s), $tix = $('.kt-tix'), $st = $('.kt-st'), $hp = $('.kt-hp'), $g = $('.kt-g'), $bt = $('.kt-bt'), $msg = $('.kt-msg'), $sc = $('.kt-sc'), $clk = $('.kt-clk');

    // ---------------- renderer + scene ----------------
    const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    const cv = renderer.domElement; root.insertBefore(cv, root.firstChild);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#1B1410');
    { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; }
    const cam = new THREE.PerspectiveCamera(42, 1, .1, 100);
    scene.add(new THREE.HemisphereLight('#FFEBD0', '#3A2A20', .7));
    const key = new THREE.DirectionalLight('#FFE7C2', 1.5); key.position.set(-4, 9, 8); scene.add(key);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .6, metalness: o.m ?? 0, ...(o.e ? { emissive: o.e, emissiveIntensity: o.ei ?? 1 } : {}), ...(o.t ? { transparent: true, opacity: o.o } : {}) });
    const add = (g, parent = scene) => { parent.add(g); return g; };
    const B = (w, h, d, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };
    const C = (rt, rb, h, mat, x, y, z, parent = scene, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); parent.add(m); return m; };

    // room: counter, tiled wall, menu board, shelf, pendant lamps
    B(24, .4, 9, M('#7A4E2C', { r: .55 }), 0, -.2, 1.2); B(24, .08, .4, M('#C99A6E', { r: .4 }), 0, .02, 5.6);
    { const wt = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#1F4A46'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32; x < w; x += 64) g.strokeRect(x + 1, y + 1, 62, 30); });
      wt.t.wrapS = wt.t.wrapT = THREE.RepeatWrapping; wt.t.repeat.set(3, 1); const wall = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshStandardMaterial({ map: wt.t, roughness: .7 })); wall.position.set(0, 4.5, -3.3); scene.add(wall); }
    { const mb = canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#23201C'; g.fillRect(0, 0, w, h); g.strokeStyle = '#C99A6E'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#F6ECDC'; g.font = '800 22px sans-serif'; g.textAlign = 'center'; g.fillText('TOKO KOPI TÉJA', 128, 36); g.font = '700 12px sans-serif'; g.fillStyle = '#C9A978'; g.fillText('SPECIALTY COFFEE', 128, 54); g.textAlign = 'left'; g.fillStyle = '#F6ECDC'; g.font = '700 15px sans-serif'; [['Espresso', 8], ['Americano', 9], ['Latte', 12], ['Flat White', 13], ['Cappuccino', 12]].forEach(([n, p], i) => { g.fillText(n, 28, 84 + i * 21); g.textAlign = 'right'; g.fillText(String(p), 228, 84 + i * 21); g.textAlign = 'left'; }); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.3), new THREE.MeshBasicMaterial({ map: mb.t })); m.position.set(-1, 5.2, -3.25); scene.add(m); }
    B(7, .16, .8, M('#5A3A22'), 5.6, 4.2, -3), B(7, .16, .8, M('#5A3A22'), 5.6, 5.8, -3);
    for (let i = 0; i < 7; i++) { C(.26, .26, .7, M(pick(['#E8D9B8', '#B9803F', '#7A4E2C', '#D8C9A6'])), 2.6 + i, 4.62, -3, scene, 12); }
    for (let i = 0; i < 5; i++) { B(.5, .8, .5, M(pick(['#2E9D5B', '#C2410C', '#E8B13A'])), 3 + i * 1.2, 6.28, -3); }
    for (const x of [-5.5, 0, 5.5]) { C(.03, .03, 3, M('#222'), x, 8, -1.5, scene, 6); const sh = new THREE.Mesh(new THREE.ConeGeometry(.7, .6, 20, 1, true), M('#2B2B2E', { m: .5, r: .4 })); sh.material.side = THREE.DoubleSide; sh.position.set(x, 6.4, -1.5); scene.add(sh); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFE2A8' })); bulb.position.set(x, 6.25, -1.5); scene.add(bulb); }
    { const l = new THREE.PointLight('#FFC77A', 18, 14); l.position.set(0, 5.5, 1); scene.add(l); }

    // grinder (x -3.2): hopper with beans, body, chute, portafilter cradle
    const gr = add(new THREE.Group()); gr.position.set(-3.2, 0, -1);
    B(1.5, .25, 1.4, M('#2B2B2E', { m: .5, r: .4 }), 0, .12, 0, gr); B(1.0, 2.1, 1.0, M('#3A3F48', { m: .6, r: .35 }), 0, 1.3, -.1, gr); B(1.2, .45, 1.1, M('#2B2B2E', { m: .5, r: .4 }), 0, 2.45, -.1, gr);
    { const hop = new THREE.Mesh(new THREE.CylinderGeometry(.85, .45, 1.5, 24, 1, true), M('#C98A3C', { t: 1, o: .38, r: .1 })); hop.material.side = THREE.DoubleSide; hop.position.set(0, 3.45, -.1); gr.add(hop); const bm = M('#4A2A18', { r: .5 }); for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), bm); b.scale.set(1, .7, 1.2); b.position.set((Math.random() - .5) * .9, 2.8 + Math.random() * .9, -.1 + (Math.random() - .5) * .6); b.rotation.set(Math.random() * 3, Math.random() * 3, 0); gr.add(b); } C(.9, .9, .06, M('#2B2B2E'), 0, 4.22, -.1, gr); }
    C(.14, .22, .55, M('#2B2B2E', { m: .6 }), 0, 1.95, .5, gr, 12);
    // portafilter (basket + handle); sits under the grinder, on the tamp mat, then in the group head
    const pf = new THREE.Group(); scene.add(pf);
    { const bk = C(.52, .42, .35, STEEL(), 0, 0, 0, pf, 24); bk.name = 'basket'; C(.56, .56, .08, STEEL(), 0, .2, 0, pf, 24); const hd = new THREE.Mesh(new THREE.CylinderGeometry(.11, .14, 1.9, 12), M('#2A1A10', { r: .5 })); hd.rotation.z = Math.PI / 2; hd.position.set(1.3, -.02, 0); pf.add(hd); B(.5, .12, .22, STEEL(), .5, 0, 0, pf); }
    const grounds = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, .3, 24), M('#2A170D', { r: 1 })); grounds.position.y = .1; pf.add(grounds); const mound = new THREE.Mesh(new THREE.ConeGeometry(.46, .4, 20), M('#3A2213', { r: 1 })); mound.position.y = .35; pf.add(mound);
    const PF_GRIND = new THREE.Vector3(-3.2, 1.28, -.5 + 1.05), PF_TAMP = new THREE.Vector3(-.2, .6, 2.6), PF_GROUP = new THREE.Vector3(1.2, 1.5, .55), PF_REST = new THREE.Vector3(-1.2, .5, 2.4);
    pf.position.copy(PF_REST);
    // tamper + mat
    C(1.0, 1.0, .08, M('#1B1B1D', { r: .9 }), -.2, .04, 2.6); const tamper = add(new THREE.Group()); { C(.46, .46, .14, STEEL(), 0, 0, 0, tamper); C(.16, .2, .9, M('#7A4E2C', { r: .5 }), 0, .55, 0, tamper); const k = new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 12), M('#7A4E2C', { r: .5 })); k.position.y = 1.0; k.scale.set(1, .7, 1); tamper.add(k); } tamper.position.set(-.2, 3.4, 2.6);
    // espresso machine (x 2.1)
    const mc = add(new THREE.Group()); mc.position.set(2.1, 0, -1.2);
    B(4.6, .35, 3, M('#2B2B2E', { m: .5, r: .4 }), 0, .18, 0, mc); B(4.6, 2.55, 3, M('#B8BEC8', { m: .9, r: .25 }), 0, 1.6, 0, mc); B(4.7, .18, 3.1, M('#1F1F21', { m: .6, r: .3 }), 0, 2.95, 0, mc);
    B(4.4, .08, 2.4, M('#CFD4DC', { m: .9, r: .2 }), 0, 3.07, -.1, mc); B(.18, 1.15, .1, M('#E03E36', { m: .3 }), -2.0, 2.2, 1.52, mc);
    for (const x of [-.9, 1.1]) { C(.62, .7, .8, STEEL(), x, 2.1, 1.75, mc, 24); C(.3, .3, .25, M('#1A1A1C', { m: .6 }), x, 1.58, 1.75, mc, 14); B(.9, 1.0, .5, M('#B8BEC8', { m: .9, r: .25 }), x, 2.2, 1.45, mc); }
    { const ga = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#F6ECDC'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; for (let a = -2.3; a < 2.4; a += .4) { g.beginPath(); g.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke(); } g.lineWidth = 5; g.strokeStyle = '#E03E36'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(-.4) * 40, 64 + Math.sin(-.4) * 40); g.stroke(); });
      const gm = new THREE.Mesh(new THREE.CircleGeometry(.4, 24), new THREE.MeshBasicMaterial({ map: ga.t })); gm.position.set(.1, 2.6, 1.51); mc.add(gm); }
    B(4.2, .08, 1.7, M('#2B2B2E', { m: .7, r: .35 }), 0, .45, 2.2, mc); for (let i = 0; i < 14; i++) B(.05, .1, 1.6, M('#555'), -1.95 + i * .3, .5, 2.2, mc);
    const wand = new THREE.Group(); mc.add(wand); wand.position.set(2.45, 2.45, 1.7); C(.07, .07, 1.25, STEEL(), 0, -.62, 0, wand, 8); const tip = C(.05, .05, .5, STEEL(), 0, -1.38, .0, wand, 8); tip.rotation.z = .0;
    // cups (one per order), pitcher
    const cup = add(new THREE.Group()); let liquid, art, artTex;
    { const pr = [[0, 0], [.42, 0], [.52, .1], [.68, .62], [.7, .7], [.64, .7], [.5, .16], [0, .14]].map(([x, y]) => new THREE.Vector2(x, y)); const body = new THREE.Mesh(new THREE.LatheGeometry(pr, 28), M('#F4EFE6', { r: .25 })); body.material.side = THREE.DoubleSide; cup.add(body);
      const sau = C(.95, .85, .08, M('#F4EFE6', { r: .25 }), 0, -.04, 0, cup, 28); const hnd = new THREE.Mesh(new THREE.TorusGeometry(.2, .06, 8, 14, Math.PI), M('#F4EFE6', { r: .25 })); hnd.rotation.z = -Math.PI / 2; hnd.position.set(.72, .38, 0); cup.add(hnd);
      liquid = C(.65, .52, .5, M('#3A1D0D', { r: .35 }), 0, .1, 0, cup, 24); artTex = canvasTex(256, 256, () => {}); art = new THREE.Mesh(new THREE.CircleGeometry(.66, 32), new THREE.MeshStandardMaterial({ map: artTex.t, roughness: .3 })); art.rotation.x = -Math.PI / 2; cup.add(art); }
    const pitcher = add(new THREE.Group()); { const pm = new THREE.Mesh(new THREE.CylinderGeometry(.62, .46, .9, 24), STEEL()); pitcher.add(pm); const sp = new THREE.Mesh(new THREE.ConeGeometry(.2, .35, 4), STEEL()); sp.rotation.set(0, 0, Math.PI / 2); sp.position.set(-.64, .4, 0); pitcher.add(sp); const ph = new THREE.Mesh(new THREE.TorusGeometry(.32, .06, 8, 14, Math.PI), M('#2B2B2E')); ph.rotation.z = -Math.PI / 2; ph.position.set(.7, .05, 0); pitcher.add(ph); const mk = C(.5, .5, .04, M('#F6ECDC'), 0, .45, 0, pitcher, 24); mk.name = 'milk'; } pitcher.visible = false;
    const streamMat = new THREE.MeshBasicMaterial({ color: '#7A3E14', transparent: true, opacity: .95 }); const stream = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 8), streamMat); stream.visible = false; scene.add(stream);
    const steamPuff = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0 })); scene.add(m); steamPuff.push({ m, t: i / 10 }); }
    const grindFx = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.04, 5, 4), new THREE.MeshBasicMaterial({ color: '#4A2A18' })); m.visible = false; scene.add(m); grindFx.push({ m, t: i / 12 }); }

    // ---------------- game state ----------------
    let dead = false, raf = 0, last = performance.now();
    const st = { phase: 'intro', t: TOTAL, score: 0, served: 0, spilled: 0, combo: 0, seats: [null, null, null], act: -1, step: -1, steps: [], q: [], spawn: 0, pi: 0, msgT: 0, lastCall: false };
    const say = (m, d = 1.8) => { $msg.textContent = T_(m); $msg.classList.add('on'); st.msgT = d; };
    let camT = { p: new THREE.Vector3(0, 7, 12), l: new THREE.Vector3(0, 1.8, 0) }, camNow = { p: camT.p.clone(), l: camT.l.clone() };
    const STAGE_CAM = {
      idle: { look: [.4, 1.7, 0], w: 12, h: 8, el: 18 }, grind: { look: [-3.2, 2.2, .3], w: 3.2, h: 5.4, el: 12 }, tamp: { look: [-.3, .6, 2.6], w: 3, h: 3.6, el: 40 },
      brew: { look: [1.2, 1.3, .6], w: 3.2, h: 3.4, el: 12 }, water: { look: [1.2, 1.3, .6], w: 3.2, h: 3.4, el: 12 }, steam: { look: [4.4, 1.3, .6], w: 3.2, h: 3.4, el: 12 }, pour: { look: [0, .3, 3.0], w: 3.4, h: 3.6, el: 78 },
    };
    const aim = key => { const c = STAGE_CAM[key], a = cam.aspect, vt = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), D = Math.max(c.h / (2 * vt), c.w / (2 * vt * a)), el = THREE.MathUtils.degToRad(c.el); camT.l.set(...c.look); camT.p.set(c.look[0], c.look[1] + Math.sin(el) * D, c.look[2] + Math.cos(el) * D); };
    const fit = () => { const w = cv.clientWidth || 390, h = cv.clientHeight || 520; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); aim(curCam); };
    let curCam = 'idle';
    const goCam = k => { curCam = k; aim(k); };

    // ---------------- gauges / buttons ----------------
    const setGauge = (v, max, a, b, txt) => { $g.querySelector('u').style.cssText = `left:${a / max * 100}%;width:${(b - a) / max * 100}%`; $g.querySelector('i').style.left = clamp(v / max, 0, 1) * 100 + '%'; $g.querySelector('span').textContent = txt; };
    const setBtns = defs => { $bt.innerHTML = ''; defs.forEach(d => { const b = document.createElement('button'); b.className = 'kt-b ' + (d.cls || ''); b.textContent = T_(d.t); if (d.hold) { const on = e => { e.preventDefault(); if (b.disabled) return; b.classList.add('hold'); d.hold(true); }, off = () => { if (b.classList.contains('hold')) { b.classList.remove('hold'); d.hold(false); } }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); } else b.onclick = () => { if (!b.disabled) d.tap(); }; b.disabled = !!d.off; $bt.append(b); }); };
    const showTickets = () => {
      $tix.innerHTML = st.seats.map((s, i) => s ? `<div class="kt-tk ${i === st.act ? 'act' : ''}" ${s.vip ? 'style="border-color:#FFC93C;box-shadow:0 0 8px #FFC93C"' : ''} data-i="${i}"><span class="av" style="background:${s.p[1]}">${s.p[0]}</span><b>${T_(DRINKS[s.type].n)}</b><small>${s.vip ? '⭐ VIP · ' : ''}${s.bean}</small><i style="width:${s.pat / PAT * 100}%"></i></div>` : `<div class="kt-tk empty"></div>`).join('');
    };
    $tix.onclick = e => { const t = e.target.closest('.kt-tk'); if (!t || t.classList.contains('empty') || st.phase !== 'play') return; const i = +t.dataset.i; if (st.step >= 0 && st.act !== i) { say('Siapkan pesanan ini dahulu.'); return; } if (st.act !== i) { st.act = i; sfx.click(); showTickets(); startOrder(); } };

    // ---------------- orders ----------------
    const pool = () => st.t > TOTAL * .66 ? ['espresso', 'americano', 'latte'] : st.t > TOTAL * .33 ? ['espresso', 'americano', 'latte', 'flatwhite'] : ['americano', 'latte', 'flatwhite', 'cappuccino', 'espresso'];
    const spawnOne = () => { const i = st.seats.findIndex(s => !s); if (i < 0) return false; const p = PEOPLE[st.pi++ % PEOPLE.length]; st.seats[i] = { vip: Math.random() < .25, type: (import.meta.env.DEV && window.__kopi && window.__kopi.force) || pick(pool()), p, bean: pick(BEANS), pat: PAT }; if (st.seats[i].vip) st.seats[i].pat = PAT * .6; showTickets(); sfx.bell(); return true; };
    const startOrder = () => {
      const s = st.seats[st.act]; if (!s) return; const d = DRINKS[s.type]; st.steps = d.steps.slice(); st.step = -1; st.q = []; st.ord = s; st.dose = 0; resetProps(); nextStep();
    };
    const resetProps = () => {
      pf.position.copy(PF_REST); pf.rotation.set(0, 0, 0); grounds.scale.y = .01; mound.scale.setScalar(.01); tamper.position.set(-.2, 3.4, 2.6); pitcher.visible = false; stream.visible = false; liquid.scale.y = .001; liquid.position.y = .1; art.visible = false; cup.visible = false;
      const d = DRINKS[st.ord ? st.ord.type : 'latte']; cup.scale.setScalar(d.size); cup.position.set(1.2, .55, .62); lvl = 0; setCoffee('#3A1D0D');
    };
    let lvl = 0; const setCoffee = c => liquid.material.color.set(c); const setLevel = v => { lvl = v; const h = .5; liquid.scale.y = Math.max(.001, v); liquid.position.y = .1 + h * v / 2; art.position.y = .1 + h * v + .005; };
    const stageEnd = (q, why) => {
      st.q.push(q); sfx.ok(q > .85); buzz(q > .6 ? [15, 20, 25] : 12); const txt = q > .85 ? 'Sempurna!' : q > .6 ? 'Bagus' : q > .35 ? 'Boleh la' : 'Kurang tepat'; say(`${T_(txt)} · ${why}`, 1.6); busy = true; setBtns([]); setTimeout(() => { busy = false; if (!dead) nextStep(); }, 900);
    };
    let busy = false;
    const nextStep = () => {
      st.step++; if (st.step >= st.steps.length) return serve(); const k = st.steps[st.step]; mode = k; $st.textContent = `${st.step + 1}/${st.steps.length} · ${T_(STEP_NAME[k])}`; $hp.textContent = T_(STEP_HELP[k]); goCam(k); sfx.click(); STAGES[k].init();
    };
    const serve = () => {
      const s = st.ord, d = DRINKS[s.type], Q = st.q.reduce((a, b) => a + b, 0) / st.q.length, good = Q >= .55; mode = 'serve'; setBtns([]); $g.style.visibility = 'hidden'; goCam('idle');
      if (good) { st.combo = Q > .75 ? st.combo + 1 : 0; const pts = Math.round(d.val * (.3 + Q * 1.0) * (s.vip ? 1.6 : 1) * (1 + Math.min(st.combo, 4) * .08)); st.score += pts; st.served++; say(`+${pts} · ${T_(Q > .85 ? 'Hebat, pelanggan terpegun!' : 'Pelanggan puas hati')}`, 2); sfx.ok(Q > .85); buzz([30, 30, 60]); } else { st.spilled++; st.combo = 0; say('Pelanggan tak puas hati. Cuba lebih teliti.', 2); sfx.bad(); buzz([60, 40, 60]); }
      pitcher.visible = false; stream.visible = false; st.seats[st.act] = null; st.act = -1; st.step = -1; st.ord = null; $sc.textContent = st.score; $st.textContent = T_('Pilih pesanan'); $hp.textContent = T_('Ketik tiket pelanggan di atas untuk mula.'); showTickets();
      setTimeout(() => { if (dead) return; cup.visible = false; pf.position.copy(PF_REST); $g.style.visibility = ''; setGauge(0, 1, 0, 0, ''); if (st.t <= 0) return end(); const nx = st.seats.findIndex(x => x); if (nx >= 0) { st.act = nx; showTickets(); startOrder(); } }, 1700);
    };

    // ---------------- stage logic ----------------
    let mode = 'idle'; const hold = { a: false, b: false }; let tm = 0, mv = 0, mdir = 1;
    const STAGES = {
      grind: {
        init() { st.dose = 0; st.tgt = 16.8 + Math.random() * 2.6; hold.a = false; pf.position.copy(PF_GRIND); pf.rotation.set(0, 0, 0); grounds.scale.y = .01; mound.scale.setScalar(.01); setGauge(0, 24, st.tgt - .6, st.tgt + .6, '0.0 g'); setBtns([{ t: 'Tahan: kisar', hold: v => { if (mode !== 'grind' || busy) return; hold.a = v; if (!v && st.dose > 1) { const q = 1 - Math.min(Math.abs(st.dose - st.tgt) / 3, 1); STAGES.grind.q = q; stageEnd(q, st.dose.toFixed(1) + ' g'); } } }]); },
        tick(dt) { if (hold.a && !busy) { st.dose = Math.min(24, st.dose + 8 * dt); if (st.dose >= 24 && !busy) { hold.a = false; stageEnd(0, '24 g'); } grounds.scale.y = clamp(st.dose / 14, .01, 1.2); mound.scale.setScalar(clamp(st.dose / 18, .01, 1.3)); gr.position.x = -3.2 + Math.sin(performance.now() / 18) * .012; } else gr.position.x = -3.2; setGauge(st.dose, 24, st.tgt - .6, st.tgt + .6, st.dose.toFixed(1) + ' / ' + st.tgt.toFixed(1) + ' g'); grindFx.forEach(f => { f.m.visible = hold.a && !busy; f.t = (f.t + dt * 2.5) % 1; f.m.position.set(-3.2 + (Math.random() - .5) * .06, 1.95 - f.t * .75, .5 + 1 - 1.0 + .0); }); },
      },
      tamp: {
        init() { pf.position.copy(PF_TAMP); pf.rotation.set(0, 0, 0); mv = 0; mdir = 1; tm = 0; setGauge(0, 1, .43, .59, ''); setBtns([{ t: 'Tekan!', tap: () => { if (busy || mode !== 'tamp') return; const q = clamp(1 - Math.abs(mv - .51) / .25, 0, 1); tm = 1; sfx.tick(1); STAGES.tamp.hit = q; stageEnd(q, q > .8 ? T_('tekanan sekata') : mv < .45 ? T_('terlalu lembut') : T_('terlalu kuat')); } }]); },
        tick(dt) { if (!busy) { mv += mdir * dt * (1.0 + Math.random() * .2); if (mv > 1) { mv = 1; mdir = -1; } if (mv < 0) { mv = 0; mdir = 1; } } setGauge(mv, 1, .43, .59, ''); const y = tm ? lerp(tamper.position.y, 1.0, .35) : 3.4 - mv * .0 ; tamper.position.y = lerp(tamper.position.y, tm ? .75 : 2.6, 1 - Math.exp(-10 * dt)); mound.scale.y = tm ? .3 : mound.scale.y; },
      },
      brew: {
        init() { tamper.position.set(-.2, 3.4, 2.6); pf.position.lerp(PF_GROUP, 1); pf.rotation.set(0, 0, 0); cup.visible = true; setLevel(0); setCoffee('#5A2D12'); const prep = (st.q[0] + st.q[1]) / 2; st.flow = (36 / 27) * (1.4 - prep * .55); st.y = 0; st.bt = 0; st.run = false; setGauge(0, 50, 35, 37, '0 g · 0 s'); setBtns([{ t: 'Mula', cls: 'alt', tap: () => { if (st.run || busy) return; st.run = true; sfx.click(); setBtns([{ t: 'Henti!', tap: () => { if (!st.run || busy) return; st.run = false; const dq = clamp(1 - Math.abs(st.y - 36) / 6, 0, 1), tq = clamp(1 - Math.abs(st.bt - 27.5) / 8, 0, 1), q = dq * .6 + tq * .4; stageEnd(q, st.y.toFixed(0) + ' g · ' + st.bt.toFixed(0) + ' s'); } }]); } }]); },
        tick(dt) { stream.visible = st.run; if (st.run && !busy) { const sd = dt * 2.3; st.bt += sd; st.y += st.flow * sd; if (st.y > 52) { st.run = false; stageEnd(0, '52 g'); } setLevel(clamp(st.y / 60, 0, 1) * .9); const f = clamp(st.bt / 28, 0, 1); setCoffee(new THREE.Color('#7A3E14').lerp(new THREE.Color('#2E160A'), f)); const a = new THREE.Vector3(1.2, 1.5, .62), b = new THREE.Vector3(1.2, .55 + .1 + .5 * lvl, .62); stream.position.copy(a).lerp(b, .5); stream.scale.set(1, a.y - b.y, 1); } if (st.run) steamFx(1.2, 1.8, .7, dt, .3); setGauge(st.y, 50, 35, 37, st.y.toFixed(1) + ' g · ' + st.bt.toFixed(0) + ' s'); },
      },
      water: {
        init() { stream.visible = false; st.w = 0; hold.a = false; setGauge(0, 1, .62, .74, '0 ml'); setBtns([{ t: 'Tahan: air panas', hold: v => { if (mode !== 'water' || busy) return; hold.a = v; if (!v && st.w > .05) { const q = clamp(1 - Math.abs(st.w - .68) / .16, 0, 1); stageEnd(q, Math.round(st.w * 180) + ' ml'); } } }]); },
        tick(dt) { if (hold.a && !busy) { st.w = Math.min(1, st.w + .4 * dt); setLevel(.5 + st.w * .45); setCoffee(new THREE.Color('#2E160A').lerp(new THREE.Color('#6B3B1A'), st.w)); if (st.w >= 1) { hold.a = false; stageEnd(.1, '180 ml'); } } setGauge(st.w, 1, .62, .74, Math.round(st.w * 180) + ' ml'); },
      },
      steam: {
        init() { pf.position.copy(PF_REST); cup.visible = true; setLevel(.38); art.visible = false; st.T = 22; st.foam = 0; st.air = false; hold.a = hold.b = false; pitcher.visible = true; pitcher.position.set(4.55, .55, .5); pitcher.rotation.set(0, 0, 0); pitcher.scale.setScalar(.8); st.sd = false; STAGES.steam.gauge(); setBtns([{ t: 'Udara', cls: 'alt', hold: v => { hold.a = v; } }, { t: 'Putar', hold: v => { hold.b = v; } }, { t: 'Siap', cls: 'gr', tap: () => { if (busy) return; hold.a = hold.b = false; const d = DRINKS[st.ord.type], tq = clamp(1 - Math.abs(st.T - 60) / 10, 0, 1), fq = clamp(1 - Math.abs(st.foam - d.foam) / .16, 0, 1), q = tq * .6 + fq * .4; st.foamQ = fq; stageEnd(q, Math.round(st.T) + '°C'); } }]); },
        gauge() { setGauge(st.T, 80, 57, 63, Math.round(st.T) + '°C · ' + T_('buih') + ' ' + Math.round(st.foam * 100) + '%'); },
        tick(dt) { if (!busy) { const A = hold.a, Bh = hold.b; if (A && st.T < 42) st.foam = Math.min(.8, st.foam + .13 * dt); if (A || Bh) { st.T += (Bh ? 15 : 7) * dt; if (st.T > 80) { st.T = 80; hold.a = hold.b = false; } steamFx(4.5, 1.3, .5, dt, 1); } } const pm = pitcher.getObjectByName('milk'); pm.position.y = .42 + st.foam * .12; pm.material.color.set(new THREE.Color('#F6ECDC').lerp(new THREE.Color('#FFFFFF'), st.foam)); pitcher.position.x = 4.55 + (hold.a || hold.b ? Math.sin(performance.now() / 22) * .01 : 0); wand.position.y = 2.45; STAGES.steam.gauge(); },
      },
      pour: {
        init() { pitcher.visible = true; pitcher.scale.setScalar(.6); pitcher.rotation.set(0, 0, 0); pitcher.position.set(0, 2.2, 2.45); cup.position.set(0, .02, 3.2); cup.scale.setScalar(1.45 * DRINKS[st.ord.type].size / 1.1); cup.visible = true; art.visible = true; st.pour = 0; st.ph = 'pour'; st.cyc = 0; st.lastX = null; st.dirX = 0; st.t0 = 0; st.pull = []; st.drawY = 230; st.pouring = false; setLevel(.38); STAGES.pour.paint(true); setGauge(0, 1, .8, .98, ''); setBtns([{ t: 'Hidang', cls: 'gr', tap: () => { if (busy) return; STAGES.pour.done(); } }]); },
        paint(reset) { const g = artTex.g; if (reset) { const gd = g.createRadialGradient(128, 128, 20, 128, 128, 128); gd.addColorStop(0, '#6B3B1A'); gd.addColorStop(.75, '#7A4420'); gd.addColorStop(1, '#C48A4F'); g.fillStyle = gd; g.fillRect(0, 0, 256, 256); artTex.t.needsUpdate = true; } },
        draw(dx, amt) { const g = artTex.g; g.save(); g.shadowColor = 'rgba(246,236,220,.9)'; g.shadowBlur = 6; g.fillStyle = `rgba(250,242,228,${.55 + st.foamQ * .4})`; const w = 22 + amt * 40 + st.foamQ * 14; g.beginPath(); g.ellipse(128 + dx, st.drawY, w, 12 + st.foamQ * 5, 0, 0, 7); g.fill(); g.restore(); st.drawY = Math.max(44, st.drawY - 3.2); artTex.t.needsUpdate = true; },
        done() { const fillQ = clamp(1 - Math.abs(st.pour - .94) / .14, 0, 1), cycQ = clamp(st.cyc / 7, 0, 1) * (st.ph === 'pour' && st.pour < .5 ? .3 : 1), pl = st.pull; let pq = 0; if (pl.length > 5) { const xs = pl.map(p => p.x), mx = xs.reduce((a, b) => a + b, 0) / xs.length, span = (Math.max(...pl.map(p => p.y)) - Math.min(...pl.map(p => p.y))) / 120; pq = clamp(span, 0, 1) * clamp(1 - Math.abs(mx - 128) / 28, 0, 1); } const q = fillQ * .35 + cycQ * .35 + pq * .3; STAGES.pour.q = q; stream.visible = false; stageEnd(q, T_('seni') + ' ' + Math.round(q * 100) + '%'); },
        tick(dt) {
          const pc = new THREE.Vector3(0, .3, 3.2).project(cam), r = cv.getBoundingClientRect(); const cx = r.left + (pc.x + 1) / 2 * r.width, cy = r.top + (1 - pc.y) / 2 * r.height; st.cupPx = { x: cx, y: cy, r: r.width * .17 * (cup.scale.x / 1.3) + 10 };
          const px = ptr.on ? ptr.x : cx; const tx = clamp((px - cx) / (st.cupPx.r * 2), -.6, .6) * 2; pitcher.position.x = lerp(pitcher.position.x, tx * .5, .3); pitcher.position.y = lerp(pitcher.position.y, st.ph === 'pour' && ptr.on ? 1.3 : 2.4, .15); pitcher.rotation.z = lerp(pitcher.rotation.z, st.ph === 'pour' && ptr.on ? .85 : 0, .15);
          if (st.ph === 'pour' && ptr.on && !busy) { st.pour = Math.min(1.05, st.pour + .28 * dt); setLevel(.38 + st.pour * .5); const dx = clamp((px - cx) / st.cupPx.r, -1, 1) * 46; if (st.pour > .3) { if (st.lastX !== null) { const d = Math.sign(px - st.lastX) * (Math.abs(px - st.lastX) > 1.4 ? 1 : 0); if (d && d !== st.dirX && Math.abs(px - cx) > 6) { st.cyc += .5; st.dirX = d; } } st.lastX = px; STAGES.pour.draw(dx, st.pour); } else STAGES.pour.paint(false); if (st.pour >= 1.03) { st.ph = 'pull'; ptr.on = false; say('Penuh! Leret ke atas untuk tarik.'); }
            stream.visible = true; const sx = pitcher.position.x - .4, a = new THREE.Vector3(sx, pitcher.position.y + .1, 2.45), b = new THREE.Vector3(sx, .3 + .5 * (.38 + st.pour * .5), 2.45); stream.position.copy(a).lerp(b, .5); stream.scale.set(1, Math.max(.2, a.y - b.y), 1); streamMat.color.set(st.pour < .3 ? '#7A3E14' : '#F6ECDC'); } else stream.visible = false;
          setGauge(st.pour, 1.05, .8, .98, Math.round(st.pour * 100) + '%');
        },
        pullMove(x, y) { st.pull.push({ x: (x - st.cupPx.x) / st.cupPx.r * 40 + 128, y: 128 + (y - st.cupPx.y) / st.cupPx.r * 40 }); const g = artTex.g, p = st.pull; if (p.length > 1) { g.strokeStyle = '#5A2D12'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[p.length - 2].x, p[p.length - 2].y); g.lineTo(p[p.length - 1].x, p[p.length - 1].y); g.stroke(); artTex.t.needsUpdate = true; } },
      },
    };
    const ptr = { on: false, x: 0, y: 0 };
    const posOf = e => ({ x: e.clientX, y: e.clientY });
    cv.addEventListener('pointerdown', e => { if (mode !== 'pour' || busy) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); ptr.on = true; Object.assign(ptr, posOf(e)); if (st.ph === 'pull') { st.pull = []; } });
    cv.addEventListener('pointermove', e => { if (!ptr.on) return; Object.assign(ptr, posOf(e)); if (st.ph === 'pull') STAGES.pour.pullMove(ptr.x, ptr.y); });
    const up = () => { if (!ptr.on) return; ptr.on = false; if (mode === 'pour' && st.ph === 'pour' && st.pour > .8) { st.ph = 'pull'; say('Sekarang leret ke atas melalui tengah.'); } else if (mode === 'pour' && st.ph === 'pull' && st.pull.length > 4) STAGES.pour.done(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const steamFx = (x, y, z, dt, k) => { steamPuff.forEach(s => { s.t = (s.t + dt * .8) % 1; s.m.position.set(x + (Math.random() - .5) * .05 + s.t * .15, y + s.t * 1.1, z); s.m.material.opacity = k * .5 * (1 - s.t); s.m.scale.setScalar(.5 + s.t * 1.6); }); };

    // ---------------- loop ----------------
    const end = quit => { if (dead) return; dead = true; sfx.stopLoops(); if (!quit) sfx.stamp(); cancelAnimationFrame(raf); ro.disconnect(); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} host.innerHTML = ''; const stars = STAR_AT.filter(v => st.score >= v).length; resolve({ served: st.served, spilled: st.spilled, score: st.score, stars, quit: !!quit }); };
    $('.kt-x').onclick = () => end(true);
    const tick = now => {
      if (dead) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (st.phase === 'play') {
        st.t -= dt; if (st.t <= 0 && st.step < 0) { st.t = 0; return end(); } if (st.t <= 0 && !st.lastCall) { st.lastCall = true; say('Pesanan terakhir!', 2); } st.t = Math.max(0, st.t);
        const m = Math.floor(st.t / 60), s = Math.floor(st.t % 60); $clk.textContent = m + ':' + String(s).padStart(2, '0');
        if (st.t > 0) { st.spawn -= dt; if (st.spawn <= 0) { st.spawn = lerp(6, 11, Math.random()); spawnOne(); if (st.act < 0 && st.step < 0) { const nx = st.seats.findIndex(x => x); if (nx >= 0) { st.act = nx; showTickets(); startOrder(); } } } }
        st.seats.forEach((s, i) => { if (!s) return; if (i === st.act && st.step >= 0) s.pat -= dt * .4; else s.pat -= dt; if (s.pat <= 0) { st.seats[i] = null; st.spilled++; st.combo = 0; if (i === st.act) { st.act = -1; st.step = -1; mode = 'idle'; setBtns([]); goCam('idle'); $st.textContent = T_('Pilih pesanan'); } say('Pelanggan pergi kerana terlalu lama menunggu.'); sfx.bad(); showTickets(); } else { const el = $tix.children[i]; if (el && el.lastChild.tagName === 'I') el.lastChild.style.width = s.pat / PAT * 100 + '%'; } });
        if (STAGES[mode] && STAGES[mode].tick && st.step >= 0) STAGES[mode].tick(dt);
        { const act = st.step >= 0 && !busy; sfx.loop('grind', act && mode === 'grind' && hold.a, .9); sfx.loop('brew', act && mode === 'brew' && st.run, .8); sfx.loop('hot', act && mode === 'water' && hold.a, .7);
          sfx.loop('steam', act && mode === 'steam' && (hold.a || hold.b), hold.b ? 1 : .6); sfx.loop('pour', act && mode === 'pour' && st.ph === 'pour' && ptr.on, .7); }
      }
      if (st.msgT > 0) { st.msgT -= dt; if (st.msgT <= 0) $msg.classList.remove('on'); }
      const k = 1 - Math.exp(-5 * dt); camNow.p.lerp(camT.p, k); camNow.l.lerp(camT.l, k); cam.position.copy(camNow.p); cam.lookAt(camNow.l);
      steamPuff.forEach(s => { if (!(mode === 'steam' || (mode === 'brew' && st.run))) s.m.material.opacity = 0; }); if (mode !== 'brew') { if (mode !== 'pour') stream.visible = false; }
      renderer.render(scene, cam);
    };
    const ro = new ResizeObserver(fit); ro.observe(root); fit();
    const card = document.createElement('div'); card.className = 'kt-card'; card.innerHTML = `<div><h3>${T_('Barista Specialty')}</h3><p>${T_('Pelanggan Toko Kopi Téja nak kopi specialty. Buat setiap minuman ikut langkah barista sebenar:')}</p><ul><li>${T_('Kisar dos tepat (18 g)')}</li><li>${T_('Tamp sekata')}</li><li>${T_('Tarik shot 36 g dalam 25 hingga 30 saat')}</li><li>${T_('Kukus susu 55 hingga 65 darjah, kemudian tuang dan lukis latte art')}</li></ul><p>${T_('Ketik tiket pelanggan untuk mula. Anda ada 2 minit 30 saat.')}</p><button class="kt-b">${T_('Mula')}</button></div>`;
    root.append(card); card.querySelector('button').onclick = () => { card.remove(); st.phase = 'play'; st.spawn = .2; setGauge(0, 1, 0, 0, ''); $st.textContent = T_('Pilih pesanan'); $hp.textContent = T_('Ketik tiket pelanggan di atas untuk mula.'); showTickets(); sfx.click(); };
    $st.textContent = ''; $hp.textContent = ''; setGauge(0, 1, 0, 0, ''); showTickets(); resetProps(); cup.visible = false; goCam('idle'); camNow.p.copy(camT.p); camNow.l.copy(camT.l);
    raf = requestAnimationFrame(tick);
    if (import.meta.env.DEV) window.__kopi = { force: '', targetFoam: .3, st, STAGES, scene, cam, setStage: k => { st.ord = st.ord || { type: 'latte' }; }, ptr };
  });
}

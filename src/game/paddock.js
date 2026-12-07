// Paddock Club (Mos Kart): the room you enter before the grid. Shows your kart on a turntable, lets you join the club, pick a kart
// colour and number, and see your own record. Rank only unlocks cosmetics (colours); Pitis and prizes are not touched.
// Kart model: CGTrader "3d Kart go" (Royalty Free), decimated by scripts/build-paddock-kart.cjs.
// openPaddock({ club, save, toast, onRace, onOnline, onTimeAttack, onClose }); club = S.flags.club (created here): { joined, races, wins, best, col, num }
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { t as T_ } from '../lib/i18n';
import { supabase, ensureSession } from '../lib/supabase';

const RANKS = [['Baru', 0], ['Ahli', 1], ['Pro', 5], ['Legenda', 12]]; // [name, races needed]
const COLOURS = [['#E03E36', 0], ['#2F6FB5', 0], ['#2E9D4A', 0], ['#E8B13A', 0], ['#F07A1F', 1], ['#7A4FD0', 1], ['#1FA5A0', 2], ['#E85BA0', 2], ['#D4A72C', 3]]; // [colour, rank index needed]
export const clubRank = races => RANKS.reduce((r, [, n], i) => races >= n ? i : r, 0);
export const clubDefaults = c => Object.assign({ joined: false, races: 0, wins: 0, best: 0, col: '#E03E36', num: 7 }, c || {});
const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
let cached = null;
const loadKart = () => cached || (cached = new GLTFLoader().loadAsync(`${base}models/kart/paddock_kart.glb`));
const T = s => T_(s);

function css() {
  if (document.getElementById('pdCss')) return;
  const s = document.createElement('style'); s.id = 'pdCss';
  s.textContent = `#paddock{background:radial-gradient(120% 90% at 50% 0%,#3B2A7A,#1A1B3A 70%);gap:10px;z-index:30}
#paddock{justify-content:flex-start;padding-top:10px;padding-bottom:16px}
#paddock .pd-view{width:min(92vw,520px);height:min(27vh,230px);flex:none;position:relative;touch-action:none}
#paddock canvas{width:100%;height:100%;display:block}
#paddock .pd-num{position:absolute;left:12px;top:8px;background:#FFF7E6;color:#1A1B3A;border-radius:50%;width:54px;height:54px;display:grid;place-items:center;font:800 28px var(--display);box-shadow:0 4px 0 rgba(0,0,0,.3)}
#paddock .pd-rank{position:absolute;right:8px;top:8px;background:var(--gold);color:var(--ink);border-radius:999px;padding:6px 14px;font:800 14px var(--display)}
#paddock h2{margin:0;font:800 28px/1.05 var(--display);color:var(--gold);text-shadow:0 3px 0 var(--red-d)}
#paddock .pd-card{width:min(92vw,520px);background:rgba(255,255,255,.08);border-radius:18px;padding:12px 14px;box-sizing:border-box;font:700 14px/1.35 var(--body);display:flex;flex-direction:column;gap:10px}
#paddock .pd-sw{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#paddock .pd-sw button{width:38px;height:38px;border-radius:50%;border:3px solid transparent;cursor:pointer;position:relative}
#paddock .pd-sw button.on{border-color:#fff;box-shadow:0 0 0 2px var(--gold)}
#paddock .pd-sw button.lock{opacity:.35}
#paddock .pd-sw button.lock::after{content:"\\1F512";position:absolute;inset:0;display:grid;place-items:center;font-size:15px}
#paddock .pd-row{display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap}
#paddock .pd-st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}
#paddock .pd-st b{display:block;font:800 22px var(--display);color:var(--gold)}
#paddock .pd-n{width:44px;height:44px;border-radius:14px;border:0;background:var(--gold);color:var(--ink);font:800 24px var(--display);cursor:pointer}
#paddock .pd-tabs{display:flex;gap:6px;justify-content:center}
#paddock .pd-tabs button{flex:1;border:0;border-radius:12px;padding:9px 4px;font:800 14px var(--display);background:rgba(255,255,255,.12);color:#FFF7E6;cursor:pointer}
#paddock .pd-tabs button.on{background:var(--gold);color:var(--ink)}
#paddock .pd-bd{max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:4px}
#paddock .pd-bd p{margin:0;display:flex;gap:8px;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.07);font:700 14px var(--body)}
#paddock .pd-bd p.me{background:rgba(255,201,60,.25);font-weight:800}
#paddock .pd-bd p b{width:30px;color:var(--gold)}#paddock .pd-bd p span{margin-left:auto;font-variant-numeric:tabular-nums}
#paddock .btn{height:54px;font-size:20px}
#paddock .btn.line{background:transparent;color:#FFF7E6;border:2px solid rgba(255,255,255,.45);box-shadow:none}`;
  document.head.append(s);
}

export function openPaddock(env) {
  css();
  const club = env.club, prevRoot = document.getElementById('paddock'); if (prevRoot) prevRoot.remove();
  const root = document.createElement('div'); root.id = 'paddock'; root.className = 'ov';
  root.innerHTML = `<h2>${T('Paddock Club')}</h2><div class="pd-view"><canvas></canvas><div class="pd-num"></div><div class="pd-rank"></div></div><div class="pd-card" id="pdBody"></div>`;
  (document.getElementById('app') || document.body).append(root);
  const cv = root.querySelector('canvas'), numEl = root.querySelector('.pd-num'), rankEl = root.querySelector('.pd-rank'), body = root.querySelector('#pdBody');
  // --- 3D turntable on its own small renderer, so the game's renderer and scene are never touched
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#FFF1DC', '#3A2A66', 1.5 * Math.PI)); const sun = new THREE.DirectionalLight('#fff', 2.2 * Math.PI); sun.position.set(-3, 6, 4); scene.add(sun);
  const rim = new THREE.DirectionalLight('#7AE2FF', 1.1 * Math.PI); rim.position.set(4, 2, -5); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, .08, 36), new THREE.MeshStandardMaterial({ color: '#3A2A66', roughness: .8 })); floor.position.y = -.04; scene.add(floor);
  const holder = new THREE.Group(); scene.add(holder); const cam = new THREE.PerspectiveCamera(32, 1.7, .1, 50); cam.position.set(0, 1.8, 6); cam.lookAt(0, .5, 0);
  const paints = [], paints2 = []; let alive = true, rot = .6, drag = null, raf = 0;
  loadKart().then(g => { if (!alive) return; const k = g.scene.clone(true); k.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); (o.name === 'paint' ? paints : o.name === 'paint2' ? paints2 : []).push(o.material); } }); holder.add(k); applyColour(); }).catch(() => { body.insertAdjacentHTML('afterbegin', `<div>${T('Model kart tak dapat dimuat. Anda masih boleh berlumba.')}</div>`); });
  const applyColour = () => { const c = new THREE.Color(club.col); paints.forEach(m => m.color.copy(c)); paints2.forEach(m => { m.color.copy(c).multiplyScalar(.55); }); };
  const size = () => { const w = cv.clientWidth || 320, h = cv.clientHeight || 220; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const loop = () => { if (!alive) return; if (!drag) rot += .01; holder.rotation.y = rot; renderer.render(scene, cam); raf = requestAnimationFrame(loop); };
  size(); loop();
  cv.onpointerdown = e => { drag = { x: e.clientX, r: rot }; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (drag) rot = drag.r + (e.clientX - drag.x) * .012; }; cv.onpointerup = cv.onpointercancel = () => { drag = null; };
  const close = () => { alive = false; cancelAnimationFrame(raf); renderer.dispose(); renderer.forceContextLoss(); root.remove(); };
  // --- fastest-lap board (server): best lap per player for today / this week / this month, Malaysia time
  let period = 'day', seq = 0;
  const fmt = ms => { const t = ms / 1000, m = Math.floor(t / 60); return m + ':' + (t - m * 60).toFixed(2).padStart(5, '0'); };
  const board = async () => {
    const my = ++seq, el = body.querySelector('#pdBd'); if (!el) return;
    try {
      if (!supabase || !await ensureSession()) throw new Error('offline');
      const { data, error } = await supabase.rpc('kart_board', { p_period: period }); if (error) throw error;
      if (!alive || my !== seq || !body.querySelector('#pdBd')) return;
      el.replaceChildren();
      for (const r of data) { const p = document.createElement('p'); if (r.mine) p.className = 'me'; const b = document.createElement('b'); b.textContent = '#' + r.position; const n = document.createElement('i'); n.style.fontStyle = 'normal'; n.textContent = (r.title === 'Pemain' ? 'Pemain ' : r.title + ' ') + r.player_no + (r.mine ? ' (' + T('kau') + ')' : ''); const t = document.createElement('span'); t.textContent = fmt(r.ms); p.append(b, n, t); el.append(p); }
      if (!data.length) el.textContent = T('Belum ada masa. Jadi yang pertama!');
    } catch { if (alive && my === seq && el.isConnected) el.textContent = T('Papan skor tak dapat dimuat sekarang.'); }
  };
  // --- UI
  const render = () => {
    const rk = clubRank(club.races), rn = RANKS[rk][0]; numEl.textContent = club.num; rankEl.textContent = club.joined ? T(rn) : T('Tetamu');
    if (!club.joined) {
      body.innerHTML = `<div>${T('Selamat datang ke Paddock Club Mos Kart. Daftar percuma, tuntut kart sendiri, pilih warna dan nombor, dan naik pangkat dengan setiap perlumbaan. Pangkat hanya buka warna kart, tiada kaitan dengan Pitis.')}</div><div class="pd-row"><button class="btn red" id="pdJoin">${T('Daftar Paddock Club')}</button></div><div class="pd-row"><button class="btn line" id="pdClose">${T('Keluar')}</button></div>`;
      body.querySelector('#pdJoin').onclick = () => { club.joined = true; env.save(); env.toast(T('Kau kini ahli Paddock Club!'), 3.5); render(); };
    } else {
      const next = RANKS[rk + 1], left = next ? next[1] - club.races : 0;
      body.innerHTML = `<div class="pd-st"><div><b>${club.races}</b>${T('Perlumbaan')}</div><div><b>${club.wins}</b>${T('Menang')}</div><div><b>${club.best ? '#' + club.best : '-'}</b>${T('Tempat terbaik')}</div></div>
      <div style="text-align:center">${next ? `${T('Pangkat seterusnya')}: <b>${T(next[0])}</b> (${left} ${T('lagi perlumbaan')})` : T('Pangkat tertinggi dicapai.')}</div>
      <div class="pd-tabs">${[['day', 'Hari ini'], ['week', 'Minggu ini'], ['month', 'Bulan ini']].map(([k, n]) => `<button data-p="${k}" class="${k === period ? 'on' : ''}">${T(n)}</button>`).join('')}</div><div class="pd-bd" id="pdBd">${T('Memuatkan kedudukan…')}</div>
      <div class="pd-sw">${COLOURS.map(([c, need], i) => `<button data-i="${i}" class="${c === club.col ? 'on' : ''} ${need > rk ? 'lock' : ''}" style="background:${c}" aria-label="${T('Warna kart')} ${i + 1}"></button>`).join('')}</div>
      <div class="pd-row"><button class="pd-n" id="pdDn" aria-label="-">&minus;</button><span>${T('Nombor kart')} <b style="font:800 22px var(--display);color:var(--gold)">${club.num}</b></span><button class="pd-n" id="pdUp" aria-label="+">+</button></div>
      <div class="pd-row"><button class="btn" id="pdTa">${T('Time Attack')}</button><button class="btn red" id="pdRace">${T('Ke grid')}</button></div>
      ${env.onOpen ? `<div class="pd-row"><button class="btn line" id="pdOpen" style="font-size:16px;height:44px">${T('Open Race (bawa kenderaan sendiri)')}</button></div>` : ''}<div class="pd-row"><button class="btn line" id="pdNet" style="font-size:16px;height:44px">${T('Lumba dengan kawan (online)')}</button><button class="btn line" id="pdClose" style="font-size:16px;height:44px">${T('Keluar')}</button></div>`;
      body.querySelectorAll('.pd-sw button').forEach(b => b.onclick = () => { const [c, need] = COLOURS[+b.dataset.i]; if (need > rk) { env.toast(T('Naik pangkat ') + T(RANKS[need][0]) + T(' untuk buka warna ini'), 3); return; } club.col = c; env.save(); applyColour(); render(); });
      const step = d => { club.num = ((club.num - 1 + d + 99) % 99) + 1; env.save(); render(); };
      body.querySelector('#pdDn').onclick = () => step(-1); body.querySelector('#pdUp').onclick = () => step(1);
      body.querySelector('#pdRace').onclick = () => { close(); env.onRace(); }; body.querySelector('#pdTa').onclick = () => { close(); env.onTimeAttack(); };
      body.querySelectorAll('.pd-tabs button').forEach(b => b.onclick = () => { period = b.dataset.p; render(); }); board(); body.querySelector('#pdNet').onclick = () => { close(); env.onOnline(); }; if (env.onOpen) body.querySelector('#pdOpen').onclick = () => { close(); env.onOpen(); };
    }
    const c = body.querySelector('#pdClose'); if (c) c.onclick = () => { close(); env.onClose(); };
  };
  render();
}

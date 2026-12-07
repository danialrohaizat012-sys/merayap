// ATV at Min House Camp: a 3D time trial over a red-earth jungle trail with hills, mud pits, logs, ramps and boost pads.
// Phone controls (two thumbs, transparent pads): left thumb steers, right thumb gas + brake. Mud and grass drag you down, logs cost 2 s, ramps give air time.
// References: Offroad Outlaws / MX Offroad Master style trail racing, Trials-style balance. Camp banners at start, finish and along the trail.
// playAtv({ hour, best, auto }) -> Promise<{ quit, time, hits, boosts, finalTime, medal }>. Rewards are small Pitis only (granted by main.js).
import * as THREE from 'three';
import { campBannerTex, drawCampMark } from './minhouse.js';
import { glowTex, mulberry } from './kayak.js';
import { L, HW, RAMPS, tcx, H as ground, slopeAt, detailTex, buildTerrain, buildSky, buildVegetation, buildQuad } from './atvworld.js';
import { t as T_ } from '../lib/i18n';
import { sfx } from './sfx.js';

export const ATV_MEDALS = { emas: 52, perak: 62, gangsa: 76 };
const CPS = [130, 260, 390];
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

export function playAtv(opts = {}) {
  return new Promise(resolve => {
    const hour = opts.hour == null ? 12 : opts.hour, night = hour >= 19.5 || hour < 6.5, dusk = !night && (hour >= 17.5 || hour < 7.5);
    const rnd = mulberry(1207), R = (a, b) => a + rnd() * (b - a);
    const root = document.createElement('div'); root.id = 'atv'; root.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0A1230;touch-action:none;user-select:none;-webkit-user-select:none;font-family:var(--body,system-ui)';
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; root.appendChild(cv);
    const hud = document.createElement('div'); hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35)';
    hud.innerHTML = `<style>#atv .kb{pointer-events:auto;position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));border-radius:28px;border:2px solid rgba(255,255,255,.45);background:rgba(255,255,255,.10);color:rgba(255,255,255,.9);font:900 26px var(--display,system-ui);text-shadow:0 1px 3px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;flex-direction:column;touch-action:none}#atv .kb.on{background:rgba(255,255,255,.28)}#atv .kb small{opacity:.8;font:700 11px var(--body,system-ui)}#atv .pill{background:rgba(10,18,48,.72);border:2px solid rgba(255,255,255,.7);border-radius:999px;padding:6px 14px;font:800 15px var(--body,system-ui)}#atv .card{pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,380px);background:#FFF7E6;color:#1A1B3A;border:4px solid #1A1B3A;border-radius:24px;padding:18px;text-align:center;text-shadow:none;box-shadow:0 10px 0 rgba(0,0,0,.3)}#atv .card h2{margin:0 0 6px;font:900 28px var(--display,system-ui)}#atv .card p{margin:6px 0;font:700 14px/1.35 var(--body,system-ui)}#atv .card button{pointer-events:auto;margin-top:10px;min-height:48px;padding:0 22px;border-radius:16px;border:3px solid #1A1B3A;background:#FFC93C;font:900 18px var(--display,system-ui);color:#1A1B3A}#atv .card button.line{background:#fff}#atv .big{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 88px var(--display,system-ui)}#atv .tip{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 30px var(--display,system-ui);opacity:0;transition:opacity .25s}</style>
      <div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:8px;justify-content:space-between;align-items:flex-start"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill" id="aT">0.0 s</span><span class="pill" id="aV">0 km/j</span><span class="pill" id="aH">0</span></div><button id="aX" style="pointer-events:auto;width:44px;height:44px;border-radius:50%;border:3px solid #fff;background:rgba(10,18,48,.72);color:#fff;font:900 20px system-ui">&#10005;</button></div>
      <div style="position:absolute;left:14px;right:14px;top:calc(62px + env(safe-area-inset-top))"><div style="position:relative;height:10px"><div style="position:absolute;inset:0;border-radius:6px;background:rgba(0,0,0,.35);overflow:hidden"><i id="aP" style="display:block;height:100%;width:0;background:#FFC93C"></i></div>${[25, 50, 75].map(q => `<b style="position:absolute;top:0;left:${q}%;width:2px;height:10px;background:rgba(255,255,255,.55)"></b>`).join('')}</div></div>
      <button id="aRec" style="pointer-events:auto;position:absolute;left:14px;top:calc(82px + env(safe-area-inset-top));height:38px;padding:0 14px;border-radius:999px;border:3px solid #fff;background:rgba(10,18,48,.72);color:#fff;font:800 13px var(--body,system-ui)">&#8634; ${T_('Pulih')}</button><div id="aWay" style="position:absolute;left:0;right:0;top:calc(130px + env(safe-area-inset-top));text-align:center;font:900 26px var(--display,system-ui);color:#FF8A80;opacity:0"></div>
      <div id="aSp" style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 55%,rgba(255,255,255,0) 50%,rgba(255,255,255,.3) 100%)"></div><div id="aBig" class="big"></div><div id="aTip" class="tip"></div>
      <button class="kb" id="aL" style="left:12px;width:min(22vw,92px);height:min(30vw,120px);max-height:16vh">&#8592;</button><button class="kb" id="aR" style="left:calc(12px + min(22vw,92px) + 10px);width:min(22vw,92px);height:min(30vw,120px);max-height:16vh">&#8594;</button>
      <button class="kb" id="aB" style="right:12px;bottom:calc(min(30vw,120px) + 28px);width:min(26vw,110px);height:52px;font-size:15px">${T_('Brek')}</button><button class="kb" id="aG" style="right:12px;width:min(40vw,160px);height:min(30vw,120px);max-height:16vh;font-size:22px">${T_('Gas')}</button><div id="aCard"></div>`;
    root.appendChild(hud); document.body.appendChild(root); const $ = id => hud.querySelector('#' + id);

    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 400);
    const sky = buildSky(night, dusk); scene.add(sky.mesh); scene.fog = new THREE.Fog(sky.hor.getHex(), 70, 330); camera.far = 600;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = night ? 1.5 : 1.0;
    scene.add(new THREE.HemisphereLight(night ? '#7F96D8' : dusk ? '#FFD9B0' : '#CFE4FF', night ? '#1E2A44' : '#6B6A48', night ? .9 : 1.05));
    const sun = new THREE.DirectionalLight(night ? '#9DB4FF' : dusk ? '#FFC080' : '#FFF1D6', night ? .9 : 3.0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
    const size = () => { const W = window.innerWidth, H = window.innerHeight; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W / H < .75 ? 68 : 54; camera.updateProjectionMatrix(); };
    size(); window.addEventListener('resize', size);
    const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85 }, o));
    const world = new THREE.Group(); scene.add(world);

    const terrain = buildTerrain(night, detailTex()); world.add(terrain);

    // mud pits (dark wet discs), logs, rocks, boost pads
    const mud = [], obst = [], pads = [];
    const mudM = new THREE.MeshStandardMaterial({ color: '#4A3020', roughness: .25, metalness: .1 }), logG = new THREE.CylinderGeometry(.4, .4, 4, 8), rockG = new THREE.DodecahedronGeometry(.9, 0), padG = new THREE.PlaneGeometry(2.4, 3.6);
    const padT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#FFC93C'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#1A1B3A'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(10, 30 + k * 26); g.lineTo(32, 6 + k * 26); g.lineTo(54, 30 + k * 26); g.lineTo(54, 42 + k * 26); g.lineTo(32, 18 + k * 26); g.lineTo(10, 42 + k * 26); g.fill(); } return new THREE.CanvasTexture(c); })();
    for (let d = 40; d < L - 20; d += R(16, 26)) { const z = -d, c = tcx(z), k = rnd(); if (CPS.some(q => Math.abs(q - d) < 8) || RAMPS.some(q => Math.abs(q + d) < 12)) continue; const lane = R(-4.2, 4.2), x = c + lane, y = ground(x, z);
      if (k < .3 && slopeAt(x, z) > .13) continue;
      if (k < .3) { const r = R(2.6, 3.6), m = new THREE.Mesh(new THREE.CircleGeometry(r, 16), mudM); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .06, z); world.add(m); mud.push({ x, z, r }); }
      else if (k < .55) { const m = new THREE.Mesh(logG, M('#6A4A2E')); m.rotation.z = Math.PI / 2; m.rotation.y = R(-.5, .5); m.position.set(x, y + .35, z); world.add(m); obst.push({ x, z, r: 1.5, m }); }
      else if (k < .75) { const m = new THREE.Mesh(rockG, M(night ? '#4A4E58' : '#8A8078')); m.scale.set(R(.9, 1.4), R(.7, 1.1), R(.9, 1.3)); m.position.set(x, y + .3, z); world.add(m); obst.push({ x, z, r: 1.1, m }); }
      else { const m = new THREE.Mesh(padG, new THREE.MeshBasicMaterial({ map: padT })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .08, z); world.add(m); pads.push({ x, z, m, used: false }); } }

    buildVegetation(world, R, rnd, night);
    // start/finish arches, checkpoint gates, flags along the trail
    const banner = (x, y, z, w, h, line, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: campBannerTex({ line }), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; world.add(m); return m; };
    const post = (x, z, h = 6.4) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, h, 6), M('#3A3A44')); p.position.set(x, ground(x, z) + h / 2, z); world.add(p); };
    const arch = (z, line) => { const c = tcx(z), y = ground(c, z); post(c - HW - 1.5, z); post(c + HW + 1.5, z); const bar = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 3.4, .25, .25), M('#3A3A44')); bar.position.set(c, y + 6.4, z); world.add(bar); banner(c, y + 4.6, z, 8.6, 2.7, line); };
    arch(-6, 'ATV · MIN HOUSE CAMP'); arch(-L, 'TAHNIAH · GARISAN TAMAT');
    const gates = CPS.map(d => { const z = -d, c = tcx(z), y = ground(c, z), ring = new THREE.Mesh(new THREE.TorusGeometry(HW - .6, .1, 6, 28), new THREE.MeshBasicMaterial({ color: '#FFE27A', transparent: true, opacity: .75 })); ring.position.set(c, y + 3.6, z); ring.scale.y = .55; world.add(ring); banner(c + HW + 4, y + 3.4, z, 5.2, 1.7, 'KAYAK · ATV · IKAN GUPPY', -Math.PI / 2 * .6); return { z, ring, done: false }; });
    const flagTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#14253B'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#1C7E8C'; g.fillRect(8, 8, 496, 304); drawCampMark(g, 256, 130, 440); g.fillStyle = '#FFE9A8'; g.font = '800 40px "Baloo 2",Arial,sans-serif'; g.textAlign = 'center'; g.fillText('ATV MIN HOUSE CAMP', 256, 262); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const flagM = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide, toneMapped: false }), flagG = new THREE.PlaneGeometry(2.4, 1.5);
    for (let d = 18; d < L; d += 30) for (const s of [-1, 1]) { const z = -d, x = tcx(z) + s * (HW + 2.4), y = ground(x, z), p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 5, 6), M('#E8E8EE')); p.position.set(x, y + 2.5, z); world.add(p); const f = new THREE.Mesh(flagG, flagM); f.position.set(x - s * 1.2, y + 4, z); f.rotation.y = Math.PI / 2; world.add(f); }

    const { quad, body, wheels, fronts, bars, rider } = buildQuad(night); world.add(quad);

    // dust / mud spray
    const SPN = 160, spg = new THREE.BufferGeometry(), spp = new Float32Array(SPN * 3), spv = new Float32Array(SPN * 3), spl = new Float32Array(SPN); for (let i = 0; i < SPN; i++) spp[i * 3 + 1] = -99;
    spg.setAttribute('position', new THREE.BufferAttribute(spp, 3)); const dust = new THREE.Points(spg, new THREE.PointsMaterial({ map: glowTex(210, 170, 120), color: night ? '#8A7050' : '#FFFFFF', size: 2.4, transparent: true, opacity: .5, depthWrite: false })); dust.frustumCulled = false; scene.add(dust); let spi = 0;
    const puff = (x, y, z, n, up = 1) => { for (let k = 0; k < n; k++) { const i = spi++ % SPN; spp[i * 3] = x + (Math.random() - .5) * .6; spp[i * 3 + 1] = y; spp[i * 3 + 2] = z + (Math.random() - .5) * .6; spv[i * 3] = (Math.random() - .5) * 2; spv[i * 3 + 1] = (1 + Math.random() * 2) * up; spv[i * 3 + 2] = (Math.random() - .5) * 2; spl[i] = 1; } };

    // ---------- state + controls
    const S = { x: tcx(0), z: 4, h: 0, v: 0, y: ground(tcx(0), 4), vy: 0, t: 0, hits: 0, boosts: 0, phase: 'intro', cd: 0, cp: 0, boost: 0, shake: 0, air: false, gas: false, brk: false, steer: 0, yawv: 0 };
    let raf = 0, last = performance.now(), killed = false, gh0 = S.y;
    const done = r => { if (killed) return; killed = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); renderer.dispose(); scene.traverse(o => { o.geometry?.dispose?.(); }); root.remove(); resolve(r); };
    const quit = () => done({ quit: true });
    const tip = (txt, c = '#fff') => { const e = $('aTip'); e.textContent = txt; e.style.color = c; e.style.opacity = '1'; clearTimeout(tip.t); tip.t = setTimeout(() => { e.style.opacity = '0'; }, 900); };
    const hold = (id, on, off) => { const b = $(id), dn = e => { e.preventDefault(); b.classList.add('on'); on(); }, up = () => { b.classList.remove('on'); off(); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); };
    const keys = {}; const kd = e => { keys[e.key] = true; if (e.key === 'Escape') quit(); }, ku = e => { keys[e.key] = false; }; window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    let sl = 0, sr = 0; hold('aL', () => sl = 1, () => sl = 0); hold('aR', () => sr = 1, () => sr = 0); hold('aG', () => S.gas = true, () => S.gas = false); hold('aB', () => S.brk = true, () => S.brk = false);
    const card = html => { $('aCard').innerHTML = `<div class="card">${html}</div>`; };
    $('aX').onclick = () => { if (S.phase === 'go') { S.phase = 'pause'; card(`<h2>${T_('Jeda')}</h2><p>${T_('Keluar dari trek ATV?')}</p><button id="cRes">${T_('Sambung')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`); $('cRes').onclick = () => { $('aCard').innerHTML = ''; S.phase = 'go'; }; $('cQ').onclick = quit; } else quit(); };
    let autoGas = false; try { autoGas = localStorage.getItem('atvAuto') === '1'; } catch (e) { /* no storage */ }
    const fmt = t => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
    const setAuto = () => { $('aG').style.opacity = autoGas ? .45 : 1; try { localStorage.setItem('atvAuto', autoGas ? '1' : '0'); } catch (e) { /* no storage */ } };
    $('aRec').onclick = () => { if (S.phase !== 'go') return; S.z += 2; S.x = tcx(S.z); const c2 = tcx(S.z - 6); S.h = Math.atan2(c2 - S.x, 6); S.v = 0; S.yawv = 0; S.y = ground(S.x, S.z) + .3; S.vy = 0; S.t += 3; tip(T_('Kembali ke trek +3 s'), '#FFB38A'); };
    const best = opts.best || 0;
    card(`<h2>${T_('ATV Redah Lumpur')}</h2><p>${T_('Tahan Gas untuk memecut, kiri dan kanan untuk pusing, Brek untuk perlahan.')}</p><p>${T_('Lopak lumpur dan rumput melambatkan kau. Kayu dan batu +2 s. Anak panah kuning beri pecutan. Landasan melompat!')}</p><p style="font-size:13px">${T_('Sasaran')}: ${T_('Emas')} ≤ ${fmt(ATV_MEDALS.emas)} · ${T_('Perak')} ≤ ${fmt(ATV_MEDALS.perak)} · ${T_('Gangsa')} ≤ ${fmt(ATV_MEDALS.gangsa)}</p><p><label style="font-size:14px"><input type="checkbox" id="cAuto" ${autoGas ? 'checked' : ''} style="width:20px;height:20px;vertical-align:middle"> ${T_('Gas automatik (lebih mudah)')}</label></p>${best ? `<p><b>${T_('Terbaik')}: ${best.toFixed(1)} s</b></p>` : ''}<button id="cGo">${T_('Mula')}</button> <button class="line" id="cQ">${T_('Keluar')}</button>`);
    $('cGo').onclick = () => { autoGas = $('cAuto').checked; setAuto(); $('aCard').innerHTML = ''; S.phase = 'count'; S.cd = 3.2; }; $('cQ').onclick = quit;
    function finish() {
      S.phase = 'end'; const ft = S.t + S.hits * 2, medal = ft <= ATV_MEDALS.emas ? 'emas' : ft <= ATV_MEDALS.perak ? 'perak' : ft <= ATV_MEDALS.gangsa ? 'gangsa' : '', res = { quit: false, time: S.t, hits: S.hits, boosts: S.boosts, finalTime: ft, medal };
      const col = { emas: '#FFC93C', perak: '#C9D3DE', gangsa: '#D08A4A' }[medal] || '#9AA3B5';
      card(`<h2>${medal ? T_('Pingat') + ' ' + T_(medal[0].toUpperCase() + medal.slice(1)) : T_('Tamat!')}</h2><div style="width:64px;height:64px;border-radius:50%;margin:6px auto;background:${col};border:4px solid #1A1B3A"></div><p><b>${ft.toFixed(1)} s</b> · ${T_('masa')} ${S.t.toFixed(1)} + ${S.hits} ${T_('perlanggaran')} × 2 s</p>${best && ft < best ? `<p><b>${T_('Rekod baru!')}</b></p>` : ''}<button id="cOk">${T_('Teruskan')}</button>`);
      $('cOk').onclick = () => done(res);
    }

    // ---------- loop
    const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), init: false };
    function frame(now) {
      setAuto(); raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
      const auto = opts.auto || (import.meta.env && import.meta.env.DEV && window.__atvAuto);
      if (auto && S.phase === 'go') { S.gas = true; const ahead = tcx(S.z - 14), want = Math.atan2(ahead - S.x, 14), err = want - S.h; sl = err < -.04 ? 1 : 0; sr = err > .04 ? 1 : 0; }
      if (S.phase === 'count') { S.cd -= dt; const n = Math.ceil(S.cd); $('aBig').textContent = S.cd > 0 ? (n > 0 ? String(n) : '') : T_('Pecut!'); if (S.cd <= 0) { S.phase = 'go'; setTimeout(() => { if ($('aBig')) $('aBig').textContent = ''; }, 700); } }
      const gas = S.gas || autoGas || keys.w || keys.ArrowUp, brk = S.brk || keys.s || keys.ArrowDown, steer = (sl || keys.a || keys.ArrowLeft ? -1 : 0) + (sr || keys.d || keys.ArrowRight ? 1 : 0);
      let inMud = false, offTrack = false;
      if (S.phase === 'go' || S.phase === 'end') {
        if (S.phase === 'go') S.t += dt;
        const go = S.phase === 'go', maxV = (S.boost > 0 ? 24 : 16); let acc = gas && go ? 9 : 0; if (brk) acc = -16;
        const fx = Math.sin(S.h), fz = -Math.cos(S.h), gF = ground(S.x + fx * 1.5, S.z + fz * 1.5), gB = ground(S.x - fx * 1.5, S.z - fz * 1.5), slope = (gF - gB) / 3;
        for (const m of mud) { const dx = S.x - m.x, dz = S.z - m.z; if (dx * dx + dz * dz < m.r * m.r) inMud = true; }
        const off = S.x - tcx(S.z); offTrack = Math.abs(off) > HW + .4;
        if (!S.air) { S.v += (acc - slope * 14 - S.v * .06) * dt; if (inMud) { S.v *= Math.exp(-1.6 * dt); if (S.v > 6) S.v -= (S.v - 6) * dt * 2; } if (offTrack) S.v *= Math.exp(-.6 * dt); }
        S.v = cl(S.v + (go ? 0 : -S.v * dt * 1.5), -3, maxV); S.boost -= dt;
        const turn = steer * 1.55 * cl(Math.abs(S.v) / 6, .15, 1) * (S.air ? .3 : 1) * (inMud ? .7 : 1); S.yawv += (turn - S.yawv) * Math.min(1, dt * 7); S.h += S.yawv * dt * (S.v >= 0 ? 1 : -1);
        S.x += Math.sin(S.h) * S.v * dt; S.z -= Math.cos(S.h) * S.v * dt;
        const c = tcx(S.z), lim = HW + 9; if (Math.abs(S.x - c) > lim) { S.x = c + Math.sign(S.x - c) * lim; S.v *= .5; S.h -= Math.sign(S.x - c) * .25; S.shake = .3; }
        // vertical: stick to the ground, leave it over crests
        const gh = (ground(S.x + fx, S.z + fz) + ground(S.x - fx, S.z - fz)) / 2, ny = S.y + S.vy * dt; S.vy -= 24 * dt;
        if (ny <= gh + .02) { if (S.air && S.vy < -5) { S.shake = .35; puff(S.x, gh + .2, S.z, 18); sfx.click && sfx.click(); } S.air = false; S.y = gh; S.vy = cl((gh - gh0) / Math.max(dt, .001), -9, 9); } else { S.y = ny; S.air = true; } gh0 = gh;
        if (go) {
          for (const o of obst) { if (o.hit) continue; const dx = S.x - o.x, dz = S.z - o.z; if (!S.air && dx * dx + dz * dz < o.r * o.r) { o.hit = true; S.hits++; S.v *= .3; S.shake = .45; tip(T_('Aduh! +2 s'), '#FF8A80'); sfx.error && sfx.error(); puff(S.x, S.y + .3, S.z, 14); try { navigator.vibrate && navigator.vibrate(40); } catch (e) { /* no haptics */ } } }
          for (const p of pads) if (!p.used) { const dx = S.x - p.x, dz = S.z - p.z; if (dx * dx + dz * dz < 4) { p.used = true; p.m.visible = false; S.boost = 1.6; S.v = Math.min(24, S.v + 6); S.boosts++; tip(T_('Pecutan!'), '#FFE27A'); sfx.coin && sfx.coin(); } }
          for (const g of gates) if (!g.done && S.z < g.z) { g.done = true; g.ring.material.color.set('#7CFFB0'); S.cp++; tip(`${T_('Pos')} ${S.cp}/${gates.length} · ${S.t.toFixed(1)} s`, '#7CFFB0'); sfx.coin && sfx.coin(); }
          if (S.z < -L) finish();
        }
        if ((inMud || (Math.abs(S.v) > 4 && !S.air)) && Math.random() < dt * (inMud ? 60 : 40)) puff(S.x - Math.sin(S.h) * 1.3, S.y + .25, S.z + Math.cos(S.h) * 1.3, 2, inMud ? 1.4 : .9);
      }
      for (let i = 0; i < SPN; i++) if (spl[i] > 0) { spl[i] -= dt * .7; spv[i * 3 + 1] -= 7 * dt; spp[i * 3] += spv[i * 3] * dt; spp[i * 3 + 1] += spv[i * 3 + 1] * dt; spp[i * 3 + 2] += spv[i * 3 + 2] * dt; if (spl[i] <= 0) { spp[i * 3 + 1] = -99; spl[i] = 0; } } spg.attributes.position.needsUpdate = true;
      // visuals
      const fx = Math.sin(S.h), fz = -Math.cos(S.h), pitch = Math.atan2(ground(S.x + fx * 1.2, S.z + fz * 1.2) - ground(S.x - fx * 1.2, S.z - fz * 1.2), 2.4);
      quad.position.set(S.x, S.y, S.z); quad.rotation.order = 'YXZ'; quad.rotation.y = -S.h; const rx = Math.cos(S.h), rz = Math.sin(S.h), roll = Math.atan2(ground(S.x + rx, S.z + rz) - ground(S.x - rx, S.z - rz), 2); S.pit = (S.pit || 0) + ((S.air ? cl(S.vy * .03, -.4, .4) : pitch) - (S.pit || 0)) * Math.min(1, dt * 10); S.rol = (S.rol || 0) + ((S.air ? 0 : roll) - (S.rol || 0)) * Math.min(1, dt * 8); quad.rotation.x = S.pit; quad.rotation.z = S.rol - S.yawv * .08; body.position.y = inMud ? Math.sin(now * .03) * .03 : 0;
      for (const w of wheels) w.rotation.x -= S.v * dt * 2.3; fronts.forEach(pv => { pv.rotation.y = -S.yawv * .3; }); bars.rotation.y = -S.yawv * .3; rider.rotation.x = -cl(S.v / 40, 0, .25) + (S.air ? -.1 : 0);
      camera.fov += ((camera.aspect < .75 ? 68 : 54) + cl(S.v - 8, 0, 16) * .5 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
      const tp = new THREE.Vector3(S.x - fx * 7.2, S.y + 4.0 + cl(S.v / 24, 0, 1) * .5, S.z - fz * 7.2), tl = new THREE.Vector3(S.x + fx * 7, S.y + .6, S.z + fz * 7);
      const gc = ground(tp.x, tp.z) + 1.3; if (tp.y < gc) tp.y = gc;
      if (!cam.init) { cam.p.copy(tp); cam.l.copy(tl); cam.init = true; } cam.p.lerp(tp, 1 - Math.exp(-6 * dt)); cam.l.lerp(tl, 1 - Math.exp(-9 * dt));
      camera.position.copy(cam.p); if (S.shake > 0) { S.shake -= dt; camera.position.x += (Math.random() - .5) * S.shake * .5; camera.position.y += (Math.random() - .5) * S.shake * .4; } camera.lookAt(cam.l); if (import.meta.env && import.meta.env.DEV && window.__acam) { camera.position.set(S.x + window.__acam[0], S.y + window.__acam[1], S.z + window.__acam[2]); camera.lookAt(S.x, S.y + .8, S.z); }
      { const ahead = tcx(S.z - 8) - S.x, hdg = Math.atan2(ahead, 8), diff = Math.abs(Math.atan2(Math.sin(S.h - hdg), Math.cos(S.h - hdg))), bad = S.phase === 'go' && diff > 1.9 && Math.abs(S.v) > 1; $('aWay').textContent = bad ? T_('Salah arah!') : ''; $('aWay').style.opacity = bad ? 1 : 0; }
      $('aT').textContent = S.t.toFixed(1) + ' s'; $('aV').textContent = Math.max(0, Math.round(S.v * 3.6)) + ' km/j'; $('aH').textContent = '⚠ ' + S.hits; $('aP').style.width = cl(-S.z / L * 100, 0, 100) + '%'; $('aSp').style.opacity = cl((S.v - 10) / 12, 0, .8);
      sky.mesh.position.copy(camera.position); sky.mat.uniforms.uTime.value += dt; sun.target.position.copy(quad.position); sun.position.copy(quad.position).addScaledVector(sky.sunDir, 70);
      pads.forEach(p => { if (!p.used) p.m.material.opacity = 1; });
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);
    if (import.meta.env && import.meta.env.DEV) window.__atv = { info: () => renderer.info.render, S, finish, skipTo: z => { S.z = z; S.x = tcx(z); S.y = ground(S.x, z); S.vy = 0; gh0 = S.y; } };
  });
}

// "Bersihkan KB": recurring open-world clean-up activity (Bab 2 / Bab 3), v2 with game feel.
// Loop: walk, tin/botol/kertas slide to you (magnet) and chain into a combo; semak take a few hits; the bag fills and you
// empty it at a recycling bin for Pitis; Pitis buys better tools; a cleanliness meter makes the city visibly nicer;
// piles (timbunan) and rare finds break the routine; a daily goal with a streak brings players back.
// Everything is client-side progress. Rewards are Pitis only (no cash value, no vouchers).
import * as THREE from 'three';

const TIN_NEAR = 12, TIN_FAR = 46, TIN_MAX = 12, TIN_EVERY = 5;
const SEMAK_MAX = 6, SEMAK_EVERY = 9, SEMAK_RING = 55;
const VAL = { tin: 2, botol: 2, kertas: 1, emas: 25, dompet: 40 }, PTS = { tin: 1, botol: 1, kertas: 1, emas: 5, dompet: 5 };
const SEMAK_VAL = 3, SEMAK_HP = 3, DAY_CAP = 400, CLEAN_TARGET = 400, COMBO_T = 3, DAILY_N = 30;
const TOOLS = { // level 0..3: [reach/capacity/cut radius] and the price of the next level (Pitis)
  pen: { n: 'Penyepit', d: 'Tarik sampah dari lebih jauh', v: [3.2, 5, 7, 9.5], cost: [150, 400, 900] },
  beg: { n: 'Beg sampah', d: 'Muat lebih banyak sebelum perlu hantar', v: [12, 20, 32, 48], cost: [120, 350, 800] },
  teb: { n: 'Penebas', d: 'Jangkauan lebih luas dan lebih laju', v: [2.6, 3.4, 4.2, 5], cost: [150, 400, 900] },
};
const FLOWER_STEPS = [25, 50, 75, 100];

export function createBersih({ parent, mat, S, save, blocked, canalDist, canalHalf, onChange, sfx, toast, T_, place, nearest, binSpots, decorSpots, onClean, buzz }) {
  const group = new THREE.Group(); group.userData.dyn = true; parent.add(group);
  const decor = new THREE.Group(); decor.userData.dyn = true; parent.add(decor);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const day = () => new Date().toDateString();
  const yday = () => new Date(Date.now() - 864e5).toDateString();
  const st = () => {
    const f = S().flags, b = f.bersih || (f.bersih = {});
    b.tin |= 0; b.semak |= 0; b.pts |= 0; b.earned |= 0; b.day = b.day || '';
    b.bag = b.bag || { n: 0, v: 0 }; b.tools = b.tools || { pen: 0, beg: 0, teb: 0 }; b.daily = b.daily || { d: '', n: 0, done: false }; b.streak = b.streak || { last: '', n: 0 };
    return b;
  };
  const tv = k => TOOLS[k].v[Math.min(3, st().tools[k] | 0)];
  const cleanPct = () => Math.min(100, Math.floor(st().pts / CLEAN_TARGET * 100));

  // ---- shared geometry / materials
  const tinGeo = new THREE.CylinderGeometry(.22, .22, .5, 8), botGeo = new THREE.CylinderGeometry(.16, .2, .62, 8), papGeo = new THREE.BoxGeometry(.55, .06, .4), walGeo = new THREE.BoxGeometry(.5, .14, .36);
  const tinM = [mat('#C9CFD6', { emissive: '#7A8087', emissiveIntensity: .35 }), mat('#E2553B', { emissive: '#8A2A1A', emissiveIntensity: .35 })];
  const botM = mat('#7CC8E8', { emissive: '#3C7F9C', emissiveIntensity: .4, transparent: true, opacity: .9 });
  const papM = mat('#F4F1E6', { emissive: '#8F8C80', emissiveIntensity: .3 }), goldM = mat('#FFC933', { emissive: '#FFB300', emissiveIntensity: .9, metalness: .4 }), walM = mat('#7A4A2B', { emissive: '#40230F', emissiveIntensity: .4 });
  const busGeo = new THREE.IcosahedronGeometry(.95, 0), busM = [mat('#3F7D3C'), mat('#56994A'), mat('#2F6A38')];
  const ringGeo = new THREE.RingGeometry(.55, .75, 20).rotateX(-Math.PI / 2);
  const ringM = new THREE.MeshBasicMaterial({ color: '#FFD84A', transparent: true, opacity: .75, depthWrite: false }), ringG = new THREE.MeshBasicMaterial({ color: '#FFB300', transparent: true, opacity: .9, depthWrite: false });
  const binM = mat('#2E8B57'), lidM = mat('#1F6B42'), binRingM = new THREE.MeshBasicMaterial({ color: '#7CE0A0', transparent: true, opacity: .6, depthWrite: false });
  const beamM = new THREE.MeshBasicMaterial({ color: '#FFD84A', transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const tins = [], bushes = [], bins = [];
  let tTin = 2, tBush = 3, tHot = 25, active = false, hot = null, fullT = 0, lastClean = -1, combo = { n: 0, t: 0 };

  // ---- particles: one Points object, pooled
  const PN = 90, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN);
  for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -50;
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .38, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true, fog: false })); pts.frustumCulled = false; pts.userData.dyn = true; parent.add(pts);
  let pHead = 0; const tc = new THREE.Color();
  function burst(x, y, z, color, n = 9, speed = 3.2) {
    tc.set(color);
    for (let k = 0; k < n; k++) {
      const i = pHead, a = Math.random() * 6.283, u = Math.random(); pHead = (pHead + 1) % PN;
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pVel[i * 3] = Math.cos(a) * speed * u; pVel[i * 3 + 1] = rnd(2, 5); pVel[i * 3 + 2] = Math.sin(a) * speed * u;
      pCol[i * 3] = tc.r; pCol[i * 3 + 1] = tc.g; pCol[i * 3 + 2] = tc.b; pLife[i] = rnd(.45, .8);
    }
  }
  function stepParticles(dt) {
    let any = false;
    for (let i = 0; i < PN; i++) {
      if (pLife[i] <= 0) continue; any = true; pLife[i] -= dt;
      if (pLife[i] <= 0) { pPos[i * 3 + 1] = -50; continue; }
      pVel[i * 3 + 1] -= 11 * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
      if (pPos[i * 3 + 1] < .05) { pPos[i * 3 + 1] = .05; pVel[i * 3 + 1] *= -.3; }
    }
    if (any) { pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true; }
  }

  // ---- DOM: chip, combo, pile pointer, floating numbers, panel
  const app = document.getElementById('app') || document.body;
  const style = document.createElement('style'); style.textContent = `
  .bs-chip[hidden],.bs-combo[hidden],.bs-hot[hidden]{display:none!important}
  .bs-chip{position:absolute;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 168px);z-index:32;display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 12px;border-radius:22px;border:2px solid #FFD84A;background:rgba(26,27,58,.92);color:#FFF7E6;font:800 14px/1.1 var(--body,system-ui);box-shadow:0 3px 0 #0006;transition:transform .12s}
  .bs-chip.bump{transform:scale(1.12)} .bs-chip small{display:block;font-weight:700;font-size:11px;color:#BFC0E0}
  .bs-chip.full{border-color:#E03E36;animation:bsP .7s infinite alternate} @keyframes bsP{to{transform:scale(1.06)}}
  .bs-combo{position:absolute;left:16px;top:calc(env(safe-area-inset-top,0px) + 200px);z-index:31;pointer-events:none;text-align:left;font:900 26px/1 var(--display,var(--body,system-ui));color:#FFD84A;text-shadow:0 3px 0 #1A1B3A,0 0 14px #FFB30088}
  .bs-combo i{display:block;margin:4px 0 0;width:96px;height:6px;border-radius:3px;background:#0006;overflow:hidden;font-style:normal} .bs-combo i b{display:block;height:100%;background:#FFD84A}
  .bs-hot{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 222px);transform:translateX(-50%);z-index:31;pointer-events:none;padding:6px 12px;border-radius:16px;background:rgba(224,62,54,.95);color:#fff;font:800 13px/1.1 var(--body,system-ui);white-space:nowrap}
  .bs-fl{position:absolute;z-index:33;pointer-events:none;transform:translate(-50%,-100%);font:900 18px/1 var(--body,system-ui);color:#FFD84A;text-shadow:0 2px 0 #1A1B3A;white-space:nowrap}
  @media (orientation:landscape) and (max-height:520px){.bs-chip{left:auto;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px)}.bs-combo{left:auto;right:14px;top:calc(env(safe-area-inset-top,0px) + 72px);text-align:right}.bs-combo i{margin-left:auto}.bs-hot{bottom:calc(env(safe-area-inset-bottom,0px) + 84px);left:auto;right:12px;transform:none}}
  .bs-pan{position:absolute;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:#0008;padding:16px}
  .bs-card{width:min(420px,100%);max-height:92%;overflow:auto;background:#FFF7E6;color:#1A1B3A;border-radius:22px;padding:16px;font:700 14px/1.35 var(--body,system-ui);position:relative}
  .bs-card h3{margin:0 0 8px;font:900 22px/1.1 var(--display,var(--body,system-ui))} .bs-card .r{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #1A1B3A22}
  .bs-card .bar{height:10px;border-radius:5px;background:#1A1B3A22;overflow:hidden;margin-top:4px} .bs-card .bar b{display:block;height:100%;background:#2E9D6A}
  .bs-card button{min-height:44px;padding:0 14px;border-radius:14px;border:0;font:800 14px var(--body,system-ui);background:#E03E36;color:#fff} .bs-card button[disabled]{background:#9A9AAE}
  .bs-card .x{position:absolute;right:8px;top:8px;width:44px;background:#1A1B3A;color:#fff;padding:0} .bs-card small{font-weight:600;color:#55567A;display:block}`;
  document.head.appendChild(style);
  const mk = (cls, parentEl = app) => { const e = document.createElement('div'); e.className = cls; e.hidden = true; parentEl.appendChild(e); return e; };
  const chip = mk('bs-chip'), comboEl = mk('bs-combo'), hotEl = mk('bs-hot');
  chip.setAttribute('role', 'button'); chip.tabIndex = 0;
  const floats = [];
  function floater(text, pos) { const el = document.createElement('div'); el.className = 'bs-fl'; el.textContent = text; app.appendChild(el); floats.push({ el, pos: pos.clone(), t: 0 }); }
  function tickFloats(dt) { for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; f.pos.y += dt * 1.6; place(f.el, f.pos); f.el.style.opacity = Math.max(0, 1 - f.t / .9); if (f.t > .9) { f.el.remove(); floats.splice(i, 1); } } }

  function renderChip() {
    const b = st(), cap = tv('beg'), full = b.bag.n >= cap;
    chip.innerHTML = `<span>🧺 ${b.bag.n}/${cap}<small>${T_('Kebersihan KB')} ${cleanPct()}%</small></span>`;
    chip.classList.toggle('full', full);
  }
  const bump = () => { chip.classList.add('bump'); setTimeout(() => chip.classList.remove('bump'), 140); };

  // ---- panel (bag, meter, daily goal, tools)
  let panel = null;
  function openPanel() {
    closePanel(); const b = st(), d = daily();
    panel = mk('bs-pan'); panel.hidden = false;
    const tools = Object.keys(TOOLS).map(k => {
      const lv = b.tools[k] | 0, max = lv >= 3, cost = max ? 0 : TOOLS[k].cost[lv];
      return `<div class="r"><div><b>${T_(TOOLS[k].n)}</b> · ${T_('Tahap')} ${lv + 1}<small>${T_(TOOLS[k].d)}</small></div><button data-k="${k}" ${max || S().kupang < cost ? 'disabled' : ''}>${max ? T_('Penuh') : cost + ' Pitis'}</button></div>`;
    }).join('');
    panel.innerHTML = `<div class="bs-card"><button class="x" aria-label="Tutup">✕</button><h3>${T_('Bersihkan KB')}</h3>
      <div>${T_('Beg')}: ${b.bag.n}/${tv('beg')} · ${b.bag.v} Pitis<small>${T_('Hantar di tong kitar semula (cincin hijau) untuk dapat Pitis')}</small></div>
      <div class="r" style="display:block"><div>${T_('Kebersihan KB')}: ${cleanPct()}%</div><div class="bar"><b style="width:${cleanPct()}%"></b></div><small>${T_('Makin bersih, makin cantik bandar')}</small></div>
      <div class="r" style="display:block"><div>${T_('Sasaran harian')}: ${Math.min(DAILY_N, d.n)}/${DAILY_N}${d.done ? ' ✓' : ''} · ${T_('Rentetan')}: ${b.streak.n} ${T_('hari')}</div><div class="bar"><b style="width:${Math.min(100, d.n / DAILY_N * 100)}%"></b></div></div>
      <div style="margin-top:6px"><b>${T_('Alat')}</b>${tools}</div></div>`;
    panel.querySelector('.x').onclick = closePanel; panel.onclick = e => { if (e.target === panel) closePanel(); };
    panel.querySelectorAll('button[data-k]').forEach(btn => btn.onclick = () => buy(btn.dataset.k));
  }
  function closePanel() { if (panel) { panel.remove(); panel = null; } }
  function buy(k) {
    const b = st(), lv = b.tools[k] | 0; if (lv >= 3) return; const cost = TOOLS[k].cost[lv]; if (S().kupang < cost) return;
    S().kupang -= cost; b.tools[k] = lv + 1; save(); sfx.draw(); buzz && buzz(25); toast(T_(TOOLS[k].n) + ': ' + T_('Tahap') + ' ' + (lv + 2), 2.4); renderChip(); onChange(); openPanel();
  }
  chip.onclick = openPanel; chip.onkeydown = e => { if (e.key === 'Enter') openPanel(); };

  // ---- daily goal + streak
  function daily() { const b = st(), t = day(); if (b.daily.d !== t) b.daily = { d: t, n: 0, done: false }; return b.daily; }
  function dailyTick() {
    const d = daily(), b = st(); d.n++;
    if (!d.done && d.n >= DAILY_N) {
      d.done = true; b.streak.n = b.streak.last === yday() ? b.streak.n + 1 : 1; b.streak.last = day();
      const bonus = 40 + Math.min(5, b.streak.n) * 10; S().kupang += bonus; sfx.fish && sfx.fish();
      toast(T_('Sasaran harian siap!') + ' +' + bonus + ' Pitis · ' + T_('Rentetan') + ' ' + b.streak.n + ' ' + T_('hari'), 4);
    }
  }

  // ---- bins (drop-off) and flowers (the city gets nicer)
  function buildBins() {
    if (bins.length) return;
    (binSpots() || []).forEach(([x, z]) => {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(.55, .45, 1.1, 10), binM); body.position.y = .55; const lid = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .14, 10), lidM); lid.position.y = 1.17;
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.1, 28).rotateX(-Math.PI / 2), binRingM); ring.position.y = .05;
      g.add(body, lid, ring); g.userData.ring = ring; group.add(g); bins.push({ g, x, z });
    });
  }
  const FLOWER_COL = ['#FF6F91', '#FFC93C', '#F2F2EE', '#FF8A3D', '#B388FF'];
  function growDecor(pct) {
    const spots = decorSpots() || [], per = Math.max(1, Math.floor(spots.length / FLOWER_STEPS.length));
    const steps = FLOWER_STEPS.filter(s => pct >= s).length, want = Math.min(spots.length, steps * per + (steps === FLOWER_STEPS.length ? spots.length : 0));
    while (decor.children.length < want) {
      const [x, z] = spots[decor.children.length], g = new THREE.Group(); g.position.set(x, 0, z);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(.5, .38, .5, 8), mat('#B4673B')); pot.position.y = .25; g.add(pot);
      for (let i = 0; i < 6; i++) { const a = i * 1.05, f = new THREE.Mesh(new THREE.IcosahedronGeometry(.2, 0), mat(FLOWER_COL[(i + decor.children.length) % 5], { emissive: '#552', emissiveIntensity: .2 })); f.position.set(Math.cos(a) * .22, .62 + (i % 3) * .12, Math.sin(a) * .22); g.add(f); }
      decor.add(g);
    }
  }
  function applyClean(force) { const pct = cleanPct(); if (!force && pct === lastClean) return; if (lastClean >= 0 && FLOWER_STEPS.some(s => pct >= s && lastClean < s)) toast(T_('Kebersihan KB') + ' ' + pct + '%! ' + T_('Bandar nampak makin cantik'), 3.5); lastClean = pct; growDecor(pct); onClean && onClean(pct); renderChip(); }

  // ---- items
  function addItem(kind, x, z) {
    const bottle = kind === 'botol', m = new THREE.Mesh(kind === 'tin' ? tinGeo : bottle ? botGeo : kind === 'kertas' ? papGeo : kind === 'dompet' ? walGeo : tinGeo, kind === 'tin' ? tinM[Math.random() < .5 ? 0 : 1] : bottle ? botM : kind === 'kertas' ? papM : kind === 'dompet' ? walM : goldM);
    m.position.set(x, bottle ? .31 : kind === 'kertas' ? .05 : .25, z); m.rotation.y = Math.random() * 6; if (kind === 'tin' || bottle) m.rotation.z = Math.PI / 2 * (Math.random() < .5 ? 1 : 0) + rnd(-.3, .3);
    if (kind === 'emas') m.scale.setScalar(1.4); m.castShadow = false;
    const ring = new THREE.Mesh(ringGeo, kind === 'emas' || kind === 'dompet' ? ringG : ringM); ring.position.set(x, .06, z); if (kind === 'emas' || kind === 'dompet') ring.scale.setScalar(1.3);
    group.add(m, ring); const it = { kind, m, ring, ph: Math.random() * 6, hot: false }; tins.push(it); return it;
  }
  function spawnTin(p) {
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * 6.283, r = rnd(TIN_NEAR, TIN_FAR), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (blocked(x, z, .7, .7)) continue;
      const q = Math.random(); addItem(q < .02 ? 'emas' : q < .035 ? 'dompet' : q < .4 ? 'botol' : q < .62 ? 'kertas' : 'tin', x, z); return true;
    }
    return false;
  }
  function spawnBush(p) {
    for (let k = 0; k < 200; k++) { // rejection sampling: the bank strip is a thin band, so most tries miss
      const a = Math.random() * 6.283, r = rnd(6, SEMAK_RING), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, cd = canalDist(x, z);
      if (cd < canalHalf + 1.6 || cd > canalHalf + 4.6 || blocked(x, z, 1, 1)) continue;
      if (bushes.some(b => Math.hypot(b.g.position.x - x, b.g.position.z - z) < 3)) continue;
      const g = new THREE.Group(); g.position.set(x, 0, z);
      for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(busGeo, busM[i]); s.position.set((i - 1) * .8, .7 + (i % 2) * .15, (i % 2) * .5 - .2); s.scale.setScalar(.75 + i * .12); s.castShadow = false; g.add(s); }
      g.rotation.y = Math.random() * 6; group.add(g); bushes.push({ g, hp: SEMAK_HP, shake: 0 }); return true;
    }
    return false;
  }
  function spawnHot(p) { // a pile: 10 items in a small area, marked by a light beam
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * 6.283, r = rnd(28, 62), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (blocked(x, z, 1, 1)) continue;
      let n = 0; for (let i = 0; i < 18 && n < 10; i++) { const ix = x + rnd(-4.5, 4.5), iz = z + rnd(-4.5, 4.5); if (blocked(ix, iz, .6, .6)) continue; addItem(Math.random() < .45 ? 'botol' : Math.random() < .7 ? 'tin' : 'kertas', ix, iz).hot = true; n++; }
      if (n < 6) { for (let i = tins.length - 1; i >= 0; i--) if (tins[i].hot) drop(tins, i, ['m', 'ring']); continue; }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 16, 10, 1, true), beamM); beam.position.set(x, 8, z); group.add(beam); hot = { x, z, beam, left: n }; return true;
    }
    return false;
  }
  const drop = (arr, i, objs) => { const o = arr[i]; objs.forEach(k => group.remove(o[k])); arr.splice(i, 1); };

  // ---- pick-up, combo, bag
  function pickup(i) {
    const it = tins[i], b = st(), cap = tv('beg'); if (b.bag.n >= cap) return false;
    const x = it.m.position.x, z = it.m.position.z, kind = it.kind;
    combo.n++; combo.t = COMBO_T; const mult = Math.min(3, 1 + Math.floor((combo.n - 1) / 4) * .5), v = Math.round(VAL[kind] * mult);
    b.bag.n++; b.bag.v += v; b.tin++; b.pts += PTS[kind]; dailyTick();
    burst(x, .5, z, kind === 'emas' ? '#FFD84A' : kind === 'botol' ? '#7CC8E8' : '#E8EAF0', kind === 'emas' ? 18 : 9);
    floater('+' + v + (mult > 1 ? ' ×' + mult : ''), it.m.position); sfx.pop && sfx.pop(combo.n); buzz && buzz(kind === 'emas' ? [20, 30, 20] : 8); bump();
    if (kind === 'emas') toast(T_('Tin emas! Jarang jumpa'), 2.4); else if (kind === 'dompet') toast(T_('Dompet hilang dijumpai! Pemiliknya beri upah'), 2.8);
    if (it.hot && hot && --hot.left <= 0) { b.bag.v += 30; b.pts += 10; floater('+30', new THREE.Vector3(hot.x, 1.5, hot.z)); toast(T_('Timbunan sampah bersih! Bonus +30 Pitis dalam beg'), 3.5); group.remove(hot.beam); hot = null; tHot = 70; }
    drop(tins, i, ['m', 'ring']); save(); applyClean(); onChange(); return true;
  }
  function cut(p) {
    let best = -1, bd = tv('teb'); bushes.forEach((o, i) => { const d = Math.hypot(o.g.position.x - p.x, o.g.position.z - p.z); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return false; const o = bushes[best], b = st(), x = o.g.position.x, z = o.g.position.z;
    o.hp--; o.shake = .25; sfx.snap && sfx.snap(); burst(x, 1, z, '#56994A', 8, 2.6);
    if (o.hp > 0) { buzz && buzz(8); return true; }
    if (b.bag.n >= tv('beg')) { o.hp = 1; toast(T_('Beg penuh. Hantar di tong kitar semula dahulu'), 2.4); return true; }
    combo.n++; combo.t = COMBO_T; const mult = Math.min(3, 1 + Math.floor((combo.n - 1) / 4) * .5), v = Math.round(SEMAK_VAL * mult);
    b.semak++; b.bag.n++; b.bag.v += v; b.pts += 2; dailyTick(); burst(x, 1, z, '#7CD67C', 16, 3.6); floater('+' + v + (mult > 1 ? ' ×' + mult : ''), new THREE.Vector3(x, 1.5, z)); sfx.pop && sfx.pop(combo.n); buzz && buzz(15); bump();
    drop(bushes, best, ['g']); save(); applyClean(); onChange(); return true;
  }
  const nearBush = p => { const r = tv('teb'); return bushes.some(o => Math.hypot(o.g.position.x - p.x, o.g.position.z - p.z) < r); };
  const nearBin = p => bins.find(b => Math.hypot(b.x - p.x, b.z - p.z) < 3.2);
  function deposit() {
    const b = st(); if (!b.bag.n) return false; const t = day(); if (b.day !== t) { b.day = t; b.earned = 0; }
    const gain = Math.max(0, Math.min(b.bag.v, DAY_CAP - b.earned)); b.earned += gain; S().kupang += gain;
    toast(T_('Dihantar') + ': ' + b.bag.n + ' ' + T_('barang') + (gain ? ' · +' + gain + ' Pitis' : '') + (gain < b.bag.v ? ' · ' + T_('Had harian Pitis kitar semula dicapai') : ''), 3.2);
    sfx.draw(); buzz && buzz([20, 40, 20]); b.bag = { n: 0, v: 0 }; save(); renderChip(); onChange(); return true;
  }

  function clear() { tins.splice(0).forEach(o => { group.remove(o.m); group.remove(o.ring); }); bushes.splice(0).forEach(o => group.remove(o.g)); if (hot) { group.remove(hot.beam); hot = null; } }

  return {
    group,
    // enable only after Bab 1 and while walking in the city
    setActive(on) {
      if (active && !on) clear(); active = on; group.visible = on; decor.visible = on; chip.hidden = !on; if (on) { buildBins(); renderChip(); applyClean(true); } else { comboEl.hidden = true; hotEl.hidden = true; closePanel(); }
    },
    canCut(p) { return active && nearBush(p); },
    canBin(p) { return active && st().bag.n > 0 && !!nearBin(p); },
    cut, deposit, openPanel,
    update(dt, p, walking, t) {
      stepParticles(dt); if (!active) return; tickFloats(dt);
      chip.hidden = !walking; fullT -= dt;
      tTin -= dt; tBush -= dt; tHot -= dt;
      if (tTin <= 0) { tTin = tins.length < 5 ? .8 : TIN_EVERY * rnd(.7, 1.3); if (tins.length < TIN_MAX) spawnTin(p); }
      if (tBush <= 0) { const near = canalDist(p.x, p.z) < SEMAK_RING + canalHalf; tBush = near && bushes.length < 3 ? 1 : SEMAK_EVERY; if (bushes.length < SEMAK_MAX && near) spawnBush(p); }
      if (tHot <= 0) { tHot = 8; if (!hot && walking && st().bag.n < tv('beg')) { spawnHot(p); tHot = 90; } }
      // combo timer
      if (combo.n > 0) { combo.t -= dt; if (combo.t <= 0) { if (combo.n >= 8) toast('Combo ×' + combo.n + '!', 1.8); combo = { n: 0, t: 0 }; } }
      comboEl.hidden = !(walking && combo.n >= 2); if (!comboEl.hidden) comboEl.innerHTML = 'Combo ' + combo.n + '<i><b style="width:' + Math.max(0, combo.t / COMBO_T * 100) + '%"></b></i>';
      // items: magnet + pick-up
      const magR = tv('pen'), cap = tv('beg'), full = st().bag.n >= cap;
      for (let i = tins.length - 1; i >= 0; i--) {
        const o = tins[i], dx = p.x - o.m.position.x, dz = p.z - o.m.position.z, d = Math.hypot(dx, dz);
        if (d > TIN_FAR + 20 && !o.hot) { drop(tins, i, ['m', 'ring']); continue; }
        if (walking && !full && d < magR) { const sp = (4 + (magR - d) * 3) * dt, k = Math.min(1, sp / (d || 1)); o.m.position.x += dx * k; o.m.position.z += dz * k; o.ring.position.x = o.m.position.x; o.ring.position.z = o.m.position.z; o.m.position.y = Math.min(.9, o.m.position.y + dt * 2); }
        if (walking && d < .95) { if (full) { if (fullT <= 0) { fullT = 3; toast(T_('Beg penuh. Hantar di tong kitar semula (cincin hijau)'), 2.6); } } else if (pickup(i)) continue; }
        o.ring.scale.setScalar((o.kind === 'emas' || o.kind === 'dompet' ? 1.3 : 1) * (1 + Math.sin(t * 3 + o.ph) * .12));
      }
      // bushes: shake after a hit
      for (let i = bushes.length - 1; i >= 0; i--) { const o = bushes[i], g = o.g; if (o.shake > 0) { o.shake -= dt; g.rotation.z = Math.sin(o.shake * 60) * .12 * (o.shake / .25); } else g.rotation.z = 0; if (Math.hypot(g.position.x - p.x, g.position.z - p.z) > SEMAK_RING + 25) drop(bushes, i, ['g']); }
      bins.forEach(b => b.g.userData.ring.scale.setScalar(1 + Math.sin(t * 2.4) * .06));
      // pile pointer
      hotEl.hidden = !(walking && hot); if (hot) { const d = Math.hypot(hot.x - p.x, hot.z - p.z); hotEl.textContent = T_('Timbunan sampah') + ' · ' + Math.round(d) + ' m'; if (d > 160) { group.remove(hot.beam); tins.filter(o => o.hot).forEach(o => { const i = tins.indexOf(o); drop(tins, i, ['m', 'ring']); }); hot = null; } }
    },
    debug: () => ({ tins: tins.map(o => [o.m.position.x, o.m.position.z]), bins: bins.map(b => [b.x, b.z]), hot: hot && [hot.x, hot.z], bushes: bushes.map(o => [o.g.position.x, o.g.position.z]) }),
    counts: () => { const b = st(); return { tin: b.tin | 0, semak: b.semak | 0 }; },
  };
}

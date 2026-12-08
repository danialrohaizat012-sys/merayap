// Garaj Abe Din: a collect-and-customise garage game around the Abe Din Auto showroom.
// Daily used-car stock, a fleet that fits the garage bays, repair, engine tuning, paint / stripe / neon, rental income from parked cars, and visits to other players' garages.
// Pitis only: nothing here has real-world value, and there is no route from Pitis to money or vouchers. Other players' garages come through server functions (garage_*), never direct table access.
import { t as T } from '../lib/i18n';

export const PAINTS = ['#F5F5F2', '#1E2530', '#A8ADB4', '#C8262C', '#E8782A', '#E8B13A', '#2FB34A', '#2A9AA0', '#2B8FD0', '#2D5FA8', '#7B3FA0', '#E86AA6'];
export const STRIPES = ['#FFFFFF', '#111111', '#E03E36', '#FFC93C', '#2F7DF6'];
export const NEONS = ['#2BE3FF', '#FF3FD0', '#7CFF4D', '#FFC93C', '#FFFFFF'];
const BAYS = [[3, 500], [4, 1200], [6, 3000], [8, 6000]]; // [bays, price] ladder
const PRICE = { paint: 40, stripe: 60, neon: 120 }, ENG_K = [.12, .2, .3], RENT = .02, RENT_CAP_H = 8, DAY_LIKES = 5, LIKE_PITIS = 8;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayKey = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Malaysia date
const rng = seed => { let a = 0; for (let i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Roof/hood stripe that follows the body silhouette (ray-cast down the car) plus a neon glow plane under it. g: the car group, in its own space (front = +x). */
export function decorate(THREE, g, d) {
  if (!d || (!d.stripe && !d.neon)) return g;
  g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  if (d.stripe) {
    const ray = new THREE.Raycaster(), mat = new THREE.MeshBasicMaterial({ color: d.stripe }), n = 22, step = sz.x * .96 / n, down = new THREE.Vector3(0, -1, 0);
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const x = c.x - sz.x * .48 + (i + .5) * step; ray.set(new THREE.Vector3(x, box.max.y + 1, c.z + side * sz.z * .07), down); const hit = ray.intersectObject(g, true)[0]; if (!hit) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(step * 1.08, .025, sz.z * .09), mat); m.position.set(x, hit.point.y + .02, c.z + side * sz.z * .07); g.add(m);
    }
  }
  if (d.neon) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, d.neon); gr.addColorStop(.55, d.neon + '88'); gr.addColorStop(1, d.neon + '00'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sz.x * 1.5, sz.z * 1.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(c.x, .06, c.z); m.renderOrder = 3; g.add(m);
  }
  return g;
}

/** ctx: { S, save, updateHUD, preview(canvas, type, color, deco), CARS, CAR_ORDER, toast, sfx, setActive(entry), clearActive(), nick(), rpc(name, args) -> Promise<{data,error}>|null, onClose() } */
export function openGaraj(ctx) {
  const { S, CARS } = ctx; document.getElementById('garaj')?.remove(); addCss();
  const G = (S.flags.gar ||= { fleet: [], bays: 2, earn: Date.now(), sold: [], day: '' }); G.fleet ||= []; G.sold ||= []; G.bays ||= 2; G.earn ||= Date.now();
  // the car in the Garaj Danial bay becomes part of the fleet
  const ac = S.flags.car; if (ac && CARS[ac.type] && !G.fleet.some(e => e.id === ac.gid)) { ac.gid = 'g' + Math.random().toString(36).slice(2, 9); G.fleet.push({ id: ac.gid, type: ac.type, color: ac.color, cond: 100, eng: 0, stripe: ac.stripe || '', neon: ac.neon || '' }); }
  if (G.day !== dayKey()) { G.day = dayKey(); G.sold = []; }
  const R = rng(G.day), stockTypes = ctx.CAR_ORDER.filter(t => !CARS[t].rare), stock = [];
  for (let i = 0; i < 6; i++) { const type = stockTypes[Math.floor(R() * stockTypes.length)], cs = CARS[type].colors, color = cs[Math.floor(R() * cs.length)], cond = 42 + Math.floor(R() * 50); stock.push({ i, type, color, cond }); }
  const newP = t => CARS[t].price, used = (t, c) => Math.round(newP(t) * (.4 + .35 * c / 100)), sell = e => Math.round(used(e.type, e.cond) * .8), fix = e => e.cond >= 100 ? 0 : Math.max(10, Math.round(newP(e.type) * .25 * (100 - e.cond) / 100)), eng = e => e.eng >= 3 ? 0 : Math.round(newP(e.type) * ENG_K[e.eng]);
  const rate = () => G.fleet.reduce((a, e) => a + Math.round(newP(e.type) * RENT * e.cond / 100), 0), earned = () => Math.floor(rate() * Math.min(RENT_CAP_H, (Date.now() - G.earn) / 3600e3));
  let tab = 'stok', selId = G.fleet[0]?.id || null, selStock = 0, visit = null, visitSel = 0, dirty = true, loading = false, rows = null, busy = false;
  const root = document.createElement('div'); root.id = 'garaj'; document.body.appendChild(root);
  const entry = () => G.fleet.find(e => e.id === selId);
  const bays = () => `${G.fleet.length}/${G.bays}`;
  const sync = e => { const c = S.flags.car; if (c && c.gid === e.id) { Object.assign(c, { type: e.type, color: e.color, stripe: e.stripe, neon: e.neon, eng: e.eng }); ctx.setActive(e, true); } };
  const done = msg => { if (msg) ctx.toast(msg, 3); ctx.save(); ctx.updateHUD(); dirty = true; draw(); };
  const bar = v => `<i class="gbar"><b style="width:${v}%;background:${v > 70 ? '#4CC38A' : v > 45 ? '#FFC93C' : '#E03E36'}"></b></i>`;
  const sw = (list, cur, key, none) => `<div class="gsw">${none ? `<button data-k="${key}" data-v="" class="${!cur ? 'on' : ''}">∅</button>` : ''}${list.map(c => `<button data-k="${key}" data-v="${c}" class="${c === cur ? 'on' : ''}" style="background:${c}" aria-label="${T('Warna')}"></button>`).join('')}</div>`;

  function showCar() {
    const cv = root.querySelector('#gcv'); if (!cv) return; let o = null;
    if (tab === 'stok') o = stock[selStock]; else if (tab === 'garaj') o = entry(); else if (tab === 'lawat' && visit) o = visit.cars[visitSel];
    if (!o) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); return; }
    const t = o.type || o.t, c = o.color || o.c; if (CARS[t]) ctx.preview(cv, t, c, { stripe: o.stripe || o.s || '', neon: o.neon || o.n || '' });
  }
  function draw() {
    const head = `<div class="gh"><b>${T('Garaj Abe Din')}</b><span class="gp"><span class="coin">P</span>${S.kupang}</span></div>
      <canvas id="gcv" width="480" height="270"></canvas>
      <div class="gt">${[['stok', 'Stok hari ini'], ['garaj', 'Garaj saya'], ['bengkel', 'Bengkel'], ['lawat', 'Lawat']].map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${T(n)}</button>`).join('')}</div>`;
    let body = '';
    if (tab === 'stok') {
      body = `<p class="gn">${T('Kereta terpakai Abe Din bertukar setiap hari. Murah, tetapi keadaannya berbeza-beza.')}</p>` + stock.map(s => { const sold = G.sold.includes(s.i), pr = used(s.type, s.cond); return `<div class="gc ${s.i === selStock ? 'on' : ''}" data-s="${s.i}"><div><b>${T(CARS[s.type].n)}</b><small>${T('Keadaan')} ${s.cond}%</small>${bar(s.cond)}</div><div class="gr"><span class="gcol" style="background:${s.color}"></span>${sold ? `<em>${T('Terjual')}</em>` : `<button data-buy="${s.i}" ${S.kupang >= pr && G.fleet.length < G.bays ? '' : 'disabled'}>${pr} P</button>`}</div></div>`; }).join('') + (G.fleet.length >= G.bays ? `<p class="gn">${T('Garaj penuh. Jual kereta atau tambah petak di Bengkel.')}</p>` : '');
    } else if (tab === 'garaj') {
      body = `<p class="gn">${T('Petak')} ${bays()}</p>` + (G.fleet.length ? G.fleet.map(e => `<div class="gc ${e.id === selId ? 'on' : ''}" data-e="${e.id}"><div><b>${T(CARS[e.type].n)}${S.flags.car && S.flags.car.gid === e.id ? ' · ' + T('dipandu') : ''}</b><small>${T('Keadaan')} ${e.cond}% · ${T('Enjin')} ${e.eng}/3</small>${bar(e.cond)}</div><div class="gr"><span class="gcol" style="background:${e.color}"></span></div></div>`).join('') : `<p class="gn">${T('Garaj kosong. Beli kereta di tab Stok.')}</p>`);
      const e = entry(); if (e) {
        const paintable = !CARS[e.type].glb && !CARS[e.type].bike, active = S.flags.car && S.flags.car.gid === e.id;
        body += `<div class="gx"><div class="row"><button data-a="drive" ${active ? 'disabled' : ''}>${active ? T('Sedang dipandu') : T('Pandu kereta ini')}</button><button data-a="fix" ${e.cond >= 100 || S.kupang < fix(e) ? 'disabled' : ''}>${T('Baiki')}${e.cond >= 100 ? '' : ' · ' + fix(e) + ' P'}</button></div>
          <div class="row"><button data-a="eng" ${e.eng >= 3 || S.kupang < eng(e) ? 'disabled' : ''}>${e.eng >= 3 ? T('Enjin maksimum') : T('Naik taraf enjin') + ' · ' + eng(e) + ' P'}</button></div>
          <h5>${T('Cat')} ${paintable ? '· ' + PRICE.paint + ' P' : ''}</h5>${paintable ? sw(PAINTS, e.color, 'color') : `<small>${T('Kereta ini hanya ada warna kilang.')}</small>`}
          <h5>${T('Jalur')} · ${PRICE.stripe} P</h5>${sw(STRIPES, e.stripe, 'stripe', true)}<h5>${T('Lampu neon bawah')} · ${PRICE.neon} P</h5>${sw(NEONS, e.neon, 'neon', true)}
          <div class="row"><button data-a="sell" class="line">${T('Jual')} · ${sell(e)} P</button></div></div>`;
      }
    } else if (tab === 'bengkel') {
      const next = BAYS.find(b => b[0] > G.bays), r = rate(), em = earned();
      body = `<div class="gx"><h5>${T('Sewa kereta')}</h5><p class="gn">${T('Kereta di garaj disewa kepada pelancong. Hasil terkumpul sehingga')} ${RENT_CAP_H} ${T('jam')}.</p><p class="gn"><b>${r}</b> P / ${T('jam')} · ${T('Boleh kutip')}: <b>${em}</b> P</p><div class="row"><button data-a="collect" ${em < 1 ? 'disabled' : ''}>${T('Kutip hasil sewa')}</button></div>
        <h5>${T('Petak garaj')}: ${G.bays}</h5>${next ? `<div class="row"><button data-a="bays" ${S.kupang < next[1] ? 'disabled' : ''}>${T('Tambah petak')} (${next[0]}) · ${next[1]} P</button></div>` : `<p class="gn">${T('Petak maksimum.')}</p>`}</div>`;
    } else {
      if (!rows && !loading) { loading = true; ctx.rpc && ctx.rpc('garage_list', {}).then(r => { rows = r && r.data ? r.data : []; loading = false; if (root.isConnected && tab === 'lawat') draw(); }).catch(() => { rows = []; loading = false; draw(); }); if (!ctx.rpc) { rows = []; loading = false; } }
      body = rows === null ? `<p class="gn">${T('Memuatkan…')}</p>` : !rows.length ? `<p class="gn">${T('Belum ada garaj lain untuk dilawat. Jemput kawan!')}</p>` : rows.map((r, i) => `<div class="gc ${visit && visit.i === i ? 'on' : ''}" data-vi="${i}"><div><b>${esc(String(r.nick || 'Pemain').slice(0, 14))}</b><small>${(r.cars || []).length} ${T('kereta')} · 👍 ${r.likes || 0}</small></div></div>`).join('');
      if (visit) body += `<div class="gx"><div class="gsw">${visit.cars.map((c, j) => `<button data-vc="${j}" class="${j === visitSel ? 'on' : ''}" style="background:${esc(c.color)}"></button>`).join('')}</div><div class="row"><button data-a="like" ${(S.flags.garLike && S.flags.garLike.d === dayKey() && (S.flags.garLike.ids || []).includes(visit.gid)) || ((S.flags.garLike && S.flags.garLike.d === dayKey() ? S.flags.garLike.ids.length : 0) >= DAY_LIKES) ? 'disabled' : ''}>👍 ${T('Suka garaj ini')} (+${LIKE_PITIS} P)</button></div></div>`;
    }
    root.innerHTML = `<div class="gw">${head}<div class="gb">${body}</div></div><button class="gx0" data-x aria-label="${T('Tutup')}">×</button>`; showCar();
  }
  const publish = () => { if (!dirty || !ctx.rpc || S.flags.hideOnline) return; dirty = false; ctx.rpc('garage_publish', { p_nick: ctx.nick(), p_cars: G.fleet.slice(0, 8).map(e => ({ t: e.type, c: e.color, s: e.stripe || '', n: e.neon || '' })), p_bays: G.bays }); };
  root.addEventListener('click', async ev => {
    const b = ev.target.closest('button,[data-s],[data-e],[data-vi]'); if (!b) return; ctx.sfx.click();
    if (b.dataset.x !== undefined) { publish(); root.remove(); ctx.onClose && ctx.onClose(); return; }
    if (b.dataset.tab) { tab = b.dataset.tab; if (tab === 'lawat') { publish(); rows = null; } draw(); return; }
    if (b.dataset.buy !== undefined) { const s = stock[+b.dataset.buy], pr = used(s.type, s.cond); if (S.kupang < pr || G.fleet.length >= G.bays || G.sold.includes(s.i)) return; S.kupang -= pr; G.sold.push(s.i); const e = { id: 'g' + Math.random().toString(36).slice(2, 9), type: s.type, color: s.color, cond: s.cond, eng: 0, stripe: '', neon: '' }; G.fleet.push(e); selId = e.id; ctx.sfx.coin(); done(T('Kereta dibeli! Ia ada di tab Garaj saya.')); return; }
    if (b.dataset.s !== undefined) { selStock = +b.dataset.s; showCar(); root.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.e) { selId = b.dataset.e; draw(); return; }
    if (b.dataset.vi !== undefined) { const r = rows[+b.dataset.vi]; visit = { i: +b.dataset.v, gid: r.gid, cars: (r.cars || []).filter(c => CARS[c.t]).map(c => ({ type: c.t, color: String(c.c || '').slice(0, 7), stripe: String(c.s || '').slice(0, 7), neon: String(c.n || '').slice(0, 7) })) }; visitSel = 0; draw(); return; }
    if (b.dataset.vc !== undefined) { visitSel = +b.dataset.vc; showCar(); root.querySelectorAll('[data-vc]').forEach(x => x.classList.toggle('on', x === b)); return; }
    const e = entry();
    if (b.dataset.k && e) { const k = b.dataset.k, v = b.dataset.v; if (e[k] === v) return; const cost = k === 'color' ? PRICE.paint : v ? PRICE[k] : 0; if (S.kupang < cost) { ctx.toast(T('Pitis belum cukup.'), 2); return; } S.kupang -= cost; e[k] = v; sync(e); ctx.sfx.coin(); done(); return; }
    const a = b.dataset.a; if (!a || busy) return;
    if (a === 'drive' && e) { ctx.setActive(e); done(T('Kereta ini dihantar ke garaj tepi rumah Danial.')); }
    else if (a === 'fix' && e && S.kupang >= fix(e)) { S.kupang -= fix(e); e.cond = 100; ctx.sfx.ok(); done(T('Kereta dah elok seperti baru!')); }
    else if (a === 'eng' && e && e.eng < 3 && S.kupang >= eng(e)) { S.kupang -= eng(e); e.eng++; sync(e); ctx.sfx.ok(); done(T('Enjin dinaik taraf: lebih laju dan lebih bertenaga.')); }
    else if (a === 'sell' && e) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T('Sahkan jual') + ' · ' + sell(e) + ' P'; return; } S.kupang += sell(e); G.fleet.splice(G.fleet.indexOf(e), 1); if (S.flags.car && S.flags.car.gid === e.id) ctx.clearActive(); selId = G.fleet[0]?.id || null; ctx.sfx.coin(); done(T('Kereta dijual.')); }
    else if (a === 'collect') { const em = earned(); if (em < 1) return; S.kupang += em; G.earn = Date.now(); ctx.sfx.coin(); done('+' + em + ' Pitis'); }
    else if (a === 'bays') { const next = BAYS.find(x => x[0] > G.bays); if (next && S.kupang >= next[1]) { S.kupang -= next[1]; G.bays = next[0]; ctx.sfx.ok(); done(T('Petak garaj bertambah!')); } }
    else if (a === 'like' && visit && ctx.rpc) {
      busy = true; const r = await ctx.rpc('garage_like', { p_gid: visit.gid }).catch(() => null); busy = false; const fl = S.flags.garLike = S.flags.garLike && S.flags.garLike.d === dayKey() ? S.flags.garLike : { d: dayKey(), ids: [] };
      if (r && r.data === true || (r && r.data && r.data.ok)) { fl.ids.push(visit.gid); S.kupang += LIKE_PITIS; if (rows[visit.i]) rows[visit.i].likes = (rows[visit.i].likes || 0) + 1; ctx.sfx.coin(); done('+' + LIKE_PITIS + ' Pitis'); } else { fl.ids.push(visit.gid); done(T('Sudah disukai hari ini.')); }
    }
  });
  root.addEventListener('packload', () => showCar()); draw();
}

let css = false;
function addCss() { if (css) return; css = true; const s = document.createElement('style'); s.textContent = `
#garaj{position:fixed;inset:0;z-index:50;background:#1A1B3A;color:#FFF7E6;overflow:auto;font-family:var(--body,system-ui)}
#garaj .gw{max-width:460px;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 12px) 12px 28px;display:flex;flex-direction:column;gap:10px}
#garaj .gh{display:flex;justify-content:space-between;align-items:center;padding-right:44px}#garaj .gh b{font:800 22px var(--display,system-ui);color:#FFC93C}
#garaj .gp{display:flex;gap:6px;align-items:center;font:800 15px var(--body,system-ui);background:rgba(255,255,255,.12);padding:6px 12px;border-radius:99px}
#garaj canvas{width:100%;height:auto;border-radius:16px;background:radial-gradient(circle at 50% 40%,#3A3F7A,#12132B)}
#garaj .gt{display:flex;gap:6px}#garaj .gt button{flex:1;border:0;border-radius:12px;padding:10px 2px;font:800 13px var(--display,system-ui);background:rgba(255,255,255,.12);color:#FFF7E6}#garaj .gt button.on{background:#FFC93C;color:#1A1B3A}
#garaj .gb{display:flex;flex-direction:column;gap:8px}#garaj .gn{margin:0;font:700 13px var(--body,system-ui);opacity:.8}
#garaj .gc{display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(255,255,255,.08);border:2px solid transparent;border-radius:14px;padding:10px 12px;cursor:pointer}#garaj .gc.on{border-color:#FFC93C}
#garaj .gc b{display:block;font:800 15px var(--display,system-ui)}#garaj .gc small{display:block;font:700 12px var(--body,system-ui);opacity:.75}
#garaj .gr{display:flex;align-items:center;gap:8px}#garaj .gcol{width:18px;height:18px;border-radius:50%;border:2px solid #FFF7E6}#garaj .gr em{font:800 12px var(--body,system-ui);opacity:.6}
#garaj button{font:800 14px var(--display,system-ui)}#garaj .gr button,#garaj .gx .row button{border:0;border-radius:12px;padding:10px 14px;background:#E03E36;color:#FFF7E6;cursor:pointer}
#garaj button:disabled{opacity:.4;pointer-events:none}#garaj .gx .row button.line{background:rgba(255,255,255,.14)}
#garaj .gbar{display:block;height:6px;border-radius:4px;background:rgba(255,255,255,.15);margin-top:4px;overflow:hidden}#garaj .gbar b{display:block;height:100%}
#garaj .gx{display:flex;flex-direction:column;gap:8px;background:rgba(255,255,255,.06);border-radius:14px;padding:12px}#garaj .gx h5{margin:4px 0 0;font:800 13px var(--display,system-ui);color:#FFC93C}
#garaj .gx .row{display:flex;gap:8px}#garaj .gx .row button{flex:1}
#garaj .gsw{display:flex;gap:7px;flex-wrap:wrap}#garaj .gsw button{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.3);color:#FFF7E6;background:#333;cursor:pointer;padding:0}#garaj .gsw button.on{border-color:#FFC93C;box-shadow:0 0 0 2px #1A1B3A inset}
#garaj .gx0{position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:12px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#FFF7E6;font:800 22px/1 system-ui;cursor:pointer}`; document.head.appendChild(s); }

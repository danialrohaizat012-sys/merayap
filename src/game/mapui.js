// Map UI: one renderer used by the heading-up minimap and by the full-screen map (pan, pinch zoom, search, category filter, place card, route preview).
// The static layer (land, sea, river, roads, buildings) is painted once by cfg.paintBase and blitted every frame. Nothing here has real-world value.
import { t as T } from '../lib/i18n';

const KIND = { v: '#E03E36', l: '#FFC93C', a: '#1FA5A0' }, INK = '#1A1B3A', CREAM = '#FFF7E6', ROUTE = '#2F7DF6';
const CATS = [['all', 'Semua'], ['v', 'Rakan Vendor'], ['l', 'Mercu tanda'], ['a', 'Aktiviti'], ['new', 'Belum cop']];
const DISP = 4; // the game shows world units x4 as metres everywhere
const WALK = 16; // metres per second the player walks at: used for the ETA
export const etaText = len => { const s = len / WALK; return s < 50 ? Math.max(5, Math.round(s / 5) * 5) + ' ' + T('saat') : Math.max(1, Math.round(s / 60)) + ' ' + T('minit'); };
let css = false;
const addCss = () => { if (css) return; css = true; const s = document.createElement('style'); s.textContent = `
#fmap{position:fixed;inset:0;z-index:55;background:#1A1B3A;display:flex;flex-direction:column;color:#FFF7E6;font-family:var(--body,system-ui)}
#fmap canvas{flex:1;min-height:0;width:100%;touch-action:none;display:block}
#fmap .fmh{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 6px}
#fmap .fmh b{flex:1;font:800 20px var(--display,system-ui);color:#FFC93C}
#fmap button{border:0;font:800 13px var(--body,system-ui);color:#FFF7E6;background:rgba(255,255,255,.14);border-radius:12px;padding:9px 12px;cursor:pointer}
#fmap button.on{background:#FFC93C;color:#1A1B3A}
#fmap .fms{padding:0 12px 6px}#fmap input{width:100%;box-sizing:border-box;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#FFF7E6;border-radius:14px;padding:11px 14px;font:700 16px var(--body,system-ui);outline:0}
#fmap input::placeholder{color:rgba(255,247,230,.55)}
#fmap .fmc{display:flex;gap:6px;padding:0 24px 8px 12px;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}#fmap .fmc button i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;border:2px solid #1A1B3A;vertical-align:0}#fmap .fmc button{white-space:nowrap;flex:none;padding:7px 12px;font-size:13px}
#fmap .fml{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 112px);max-height:44vh;overflow:auto;background:#1A1B3A;border:2px solid #FFC93C;border-radius:14px;z-index:2}
#fmap .fml button{display:flex;width:100%;justify-content:space-between;gap:8px;border-radius:0;background:none;text-align:left;padding:11px 14px;border-bottom:1px solid rgba(255,255,255,.1);font-size:15px}#fmap .fml button span{opacity:.7;font-weight:700;white-space:nowrap}
#fmap .fmr{position:absolute;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);display:flex;flex-direction:column;gap:8px}
#fmap .fmr button{width:46px;height:46px;padding:0;border-radius:50%;font-size:15px;background:#1A1B3A;border:2px solid #FFF7E6}
#fmap .fmk{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);background:#FFF7E6;color:#1A1B3A;border:3px solid #1A1B3A;border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 4px 0 rgba(0,0,0,.35)}
#fmap .fmk h4{margin:0;font:800 20px var(--display,system-ui)}#fmap .fmk p{margin:0;font:700 13px var(--body,system-ui);opacity:.8}
#fmap .fmk .row{display:flex;gap:8px}#fmap .fmk button{flex:1;font:800 16px var(--display,system-ui);padding:12px;color:#FFF7E6;background:#E03E36}#fmap .fmk button.line{background:#1A1B3A}
#fmap .fmk i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;border:2px solid #1A1B3A;vertical-align:-1px}
`; document.head.appendChild(s); };

/** cfg: { bounds, paintBase(c), places() -> [{name,kind,at,sub,stamp}], stamped(p), player() -> {x,z,a}, yaw(), route(), target(), routeTo(p) -> {pts,len}|null, navigate(name|null), isNav(name), time(), miniOn(), setMini(bool) } */
export function createMap(cfg) {
  const B = cfg.bounds, BS = 2.4; let base = null;
  const ensureBase = () => { if (base) return base; const cv = document.createElement('canvas'); cv.width = Math.ceil((B.x1 - B.x0) * BS); cv.height = Math.ceil((B.z1 - B.z0) * BS); const c = cv.getContext('2d'); c.scale(BS, BS); c.translate(-B.x0, -B.z0); cfg.paintBase(c, B); base = cv; return cv; };

  /** Paint a view. V = { x, z, s (px per metre), rot }, o = { full, sel, cat, q, selRoute } */
  function render(cv, V, o = {}) {
    const c = cv.getContext('2d'), w = cv.width, h = cv.height, full = !!o.full, k = full ? Math.max(1, w / 390) : cv.width / 240; // k: UI scale for lines and text
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#16224A'; c.fillRect(0, 0, w, h);
    const S = full ? V.s * k : V.s, cs = Math.cos(V.rot), sn = Math.sin(V.rot);
    const sp = (x, z) => { const dx = x - V.x, dz = z - V.z; return [w / 2 + (dx * cs - dz * sn) * S, h / 2 + (dx * sn + dz * cs) * S]; };
    c.save(); c.translate(w / 2, h / 2); c.rotate(V.rot); c.scale(S, S); c.translate(-V.x, -V.z); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(ensureBase(), B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0);
    const path = pts => { c.beginPath(); pts.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); };
    c.lineJoin = c.lineCap = 'round';
    if (o.selRoute) { path(o.selRoute.pts); c.setLineDash([7 * k / S, 6 * k / S]); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 5 * k / S; c.stroke(); c.strokeStyle = '#6E86B8'; c.lineWidth = 3 * k / S; c.stroke(); c.setLineDash([]); }
    const rt = cfg.route(); if (rt) { path(rt.pts); c.strokeStyle = '#fff'; c.lineWidth = 7.5 * k / S; c.stroke(); c.strokeStyle = ROUTE; c.lineWidth = 4.5 * k / S; c.stroke(); }
    c.restore();
    const ks = full ? Math.max(1, Math.min(w, h) / 390) : k; // marker and text scale follows the short side, so landscape markers stay phone-sized
    // places, drawn upright in screen space
    const tgt = cfg.target(), me = cfg.player(), t = cfg.time(), R = (full ? 10 : 6.2) * ks, FS = (full ? 12 : 10) * ks;
    c.font = `800 ${FS}px var(--body, system-ui)`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const q = (o.q || '').toLowerCase(), places = cfg.places();
    const match = p => (!q || T(p.name).toLowerCase().includes(q) || p.name.toLowerCase().includes(q)) && (!o.cat || o.cat === 'all' || (o.cat === 'new' ? !cfg.stamped(p) : p.kind === o.cat));
    const labels = [];
    places.forEach(p => {
      const [x, y] = sp(p.at[0], p.at[1]); if (x < -20 || y < -20 || x > w + 20 || y > h + 20) return;
      const on = match(p), isT = tgt && tgt.name === p.name, isS = o.sel && o.sel.name === p.name;
      c.globalAlpha = on ? 1 : .28;
      if (isT || isS) { c.strokeStyle = isS ? '#fff' : '#FFF7E6'; c.lineWidth = 3 * ks; c.beginPath(); c.arc(x, y, R + 4 * ks + Math.sin(t * 5) * 1.6 * ks, 0, 7); c.stroke(); }
      c.fillStyle = KIND[p.kind] || '#fff'; c.strokeStyle = INK; c.lineWidth = 2.2 * ks; c.beginPath(); c.arc(x, y, R * (isS ? 1.25 : 1), 0, 7); c.fill(); c.stroke();
      if (cfg.stamped(p)) { c.strokeStyle = CREAM; c.lineWidth = 2.2 * ks; c.beginPath(); c.moveTo(x - R * .42, y); c.lineTo(x - R * .08, y + R * .36); c.lineTo(x + R * .46, y - R * .34); c.stroke(); }
      c.globalAlpha = 1; if (full && on && (V.s >= .95 || isS || isT)) labels.push([T(p.name), x, y + R + 9 * ks, isS || isT ? 1 : 0]);
    });
    const placed = []; // greedy: selected/target first, then nearest to the centre; a label that would overlap another is skipped
    labels.sort((a, b) => b[3] - a[3] || Math.hypot(a[1] - w / 2, a[2] - h / 2) - Math.hypot(b[1] - w / 2, b[2] - h / 2));
    labels.forEach(([s, x, y]) => { const tw = c.measureText(s).width / 2 + 7 * ks, th = FS * .95; if (placed.some(r => Math.abs(r[0] - x) < tw + r[2] && Math.abs(r[1] - y) < th + r[3])) return; placed.push([x, y, tw, th]); c.lineWidth = 4 * ks; c.strokeStyle = 'rgba(26,27,58,.9)'; c.strokeText(s, x, y); c.fillStyle = CREAM; c.fillText(s, x, y); });
    // target pointer on the edge when it is off the view
    if (tgt && !full) { const [x, y] = sp(tgt.at[0], tgt.at[1]), m = 13 * ks; if (x < m || y < m || x > w - m || y > h - m) { const a = Math.atan2(y - h / 2, x - w / 2), ex = Math.max(m, Math.min(w - m, w / 2 + Math.cos(a) * w)), ey = Math.max(m, Math.min(h - m, h / 2 + Math.sin(a) * h)); c.save(); c.translate(ex, ey); c.rotate(a + Math.PI / 2); c.fillStyle = '#FFC93C'; c.strokeStyle = INK; c.lineWidth = 2.4 * ks; c.beginPath(); c.moveTo(0, -9 * ks); c.lineTo(8 * ks, 7 * ks); c.lineTo(0, 3 * ks); c.lineTo(-8 * ks, 7 * ks); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
    // me: view cone + arrow pointing the way the avatar faces
    { const [x, y] = sp(me.x, me.z), fx = -Math.sin(me.a), fz = -Math.cos(me.a), vx = fx * cs - fz * sn, vy = fx * sn + fz * cs, phi = Math.atan2(vx, -vy), r = (full ? 9 : 6.5) * ks;
      c.save(); c.translate(x, y); c.rotate(phi); const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 5); g.addColorStop(0, 'rgba(47,125,246,.55)'); g.addColorStop(1, 'rgba(47,125,246,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * 5, -Math.PI / 2 - .5, -Math.PI / 2 + .5); c.closePath(); c.fill();
      c.fillStyle = ROUTE; c.strokeStyle = '#fff'; c.lineWidth = 2.6 * ks; c.beginPath(); c.moveTo(0, -r * 1.15); c.lineTo(r * .9, r * .8); c.lineTo(0, r * .35); c.lineTo(-r * .9, r * .8); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    return { sp, S, cs, sn };
  }

  // ---------- minimap (local, heading-up) ----------
  const drawMini = cv => { const p = cfg.player(); render(cv, { x: p.x, z: p.z, s: 2.3 * (cv.width / 240), rot: cfg.yaw() }, {}); };

  // ---------- full-screen map ----------
  let root = null, cv = null, V = { x: 0, z: 0, s: 1, rot: 0 }, sel = null, selRoute = null, cat = 'all', q = '', raf = 0, north = true, tween = null, last = null;
  const MIN_S = () => Math.max(.20, Math.min(cv.clientWidth / (B.x1 - B.x0), cv.clientHeight / (B.z1 - B.z0)) * .95), MAX_S = 4.2;
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const fit = () => { const r = cv.getBoundingClientRect(), d = dpr(); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); };
  const toWorld = (sx, sy) => { const k = (cv.width / cv.clientWidth), S = V.s * Math.max(1, cv.width / 390), cs = Math.cos(V.rot), sn = Math.sin(V.rot), dx = (sx * k - cv.width / 2) / S, dy = (sy * k - cv.height / 2) / S; return [V.x + dx * cs + dy * sn, V.z - dx * sn + dy * cs]; };
  const dist = p => { const m = cfg.player(); return Math.hypot(p.at[0] - m.x, p.at[1] - m.z); };
  const clampV = () => { V.s = Math.max(MIN_S(), Math.min(MAX_S, V.s)); V.x = Math.max(B.x0, Math.min(B.x1, V.x)); V.z = Math.max(B.z0, Math.min(B.z1, V.z)); };
  const fly = (x, z, s) => { tween = { t: 0, a: { ...V }, b: { x, z, s: Math.max(MIN_S(), Math.min(MAX_S, s)) } }; };

  function card() {
    const el = root.querySelector('.fmk'); if (!sel) { el.hidden = true; return; }
    el.hidden = false; const stamped = cfg.stamped(sel), nav = cfg.isNav(sel.name); selRoute = cfg.routeTo(sel); const len = selRoute ? selRoute.len : dist(sel);
    el.innerHTML = `<h4>${T(sel.name)}</h4><p><i style="background:${KIND[sel.kind] || '#fff'}"></i>${T(({ v: 'Rakan Vendor', l: 'Mercu tanda', a: 'Aktiviti' })[sel.kind] || 'Tempat')} · ${Math.round(len * DISP)} m · ${T('kira-kira')} ${etaText(len)} ${T('berjalan')}${stamped ? ' · ✓ ' + T('Cop sudah dapat') : ''}</p>
      <div class="row"><button data-a="go" class="${nav ? 'line' : ''}">${nav ? T('Berhenti navigasi') : T('Navigasi')}</button><button data-a="no" class="line" style="flex:0 0 auto">✕</button></div>`;
  }
  function pick(sx, sy) {
    const k = cv.width / cv.clientWidth, st = V.s * Math.max(1, cv.width / 390), cs = Math.cos(V.rot), sn = Math.sin(V.rot); let best = null, bd = 26 * k;
    cfg.places().forEach(p => { const dx = p.at[0] - V.x, dz = p.at[1] - V.z, x = cv.width / 2 + (dx * cs - dz * sn) * st, y = cv.height / 2 + (dx * sn + dz * cs) * st, d = Math.hypot(x - sx * k, y - sy * k); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function choose(p, zoom) { sel = p; if (p && zoom) fly(p.at[0], p.at[1], Math.max(V.s, 1.9)); card(); root.querySelector('.fml').hidden = true; }
  function list() {
    const el = root.querySelector('.fml'), s = root.querySelector('input').value.trim().toLowerCase(); q = s; if (!s) { el.hidden = true; return; }
    const r = cfg.places().filter(p => T(p.name).toLowerCase().includes(s) || p.name.toLowerCase().includes(s)).sort((a, b) => dist(a) - dist(b)).slice(0, 7);
    el.hidden = false; el.innerHTML = r.length ? r.map((p, i) => `<button data-i="${i}">${T(p.name)}<span>${Math.round(dist(p) * DISP)} m</span></button>`).join('') : `<button disabled>${T('Tiada tempat dijumpai')}</button>`;
    el.querySelectorAll('button[data-i]').forEach(b => { b.onclick = () => { root.querySelector('input').blur(); choose(r[+b.dataset.i], true); }; });
  }
  function frame(now) {
    if (!root) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, ((now - (last ?? now)) / 1000)); last = now;
    if (tween) { tween.t = Math.min(1, tween.t + dt / .45); const e = tween.t * tween.t * (3 - 2 * tween.t); V.x = tween.a.x + (tween.b.x - tween.a.x) * e; V.z = tween.a.z + (tween.b.z - tween.a.z) * e; V.s = tween.a.s + (tween.b.s - tween.a.s) * e; if (tween.t >= 1) tween = null; }
    V.rot = north ? 0 : cfg.yaw(); render(cv, V, { full: true, sel, cat, q, selRoute: sel ? selRoute : null });
  }
  function open() {
    if (root) return; addCss(); root = document.createElement('div'); root.id = 'fmap';
    root.innerHTML = `<div class="fmh"><b>${T('Peta Kota Bharu')}</b><button data-a="mini" class="${cfg.miniOn() ? 'on' : ''}">${T('Peta mini')}</button><button data-a="x" aria-label="${T('Tutup peta')}">✕</button></div>
      <div class="fms"><input type="search" placeholder="${T('Cari tempat…')}" autocomplete="off" enterkeyhint="search"></div>
      <div class="fmc">${CATS.map(([k, n]) => `<button data-c="${k}" class="${k === 'all' ? 'on' : ''}">${KIND[k] ? `<i style="background:${KIND[k]}"></i>` : ''}${T(n)}</button>`).join('')}</div>
      <canvas></canvas><div class="fml" hidden></div>
      <div class="fmr"><button data-a="me" aria-label="${T('Lokasi saya')}">◎</button><button data-a="dir" aria-label="${T('Arah peta')}">${T('U')}</button></div><div class="fmk" hidden></div>`;
    document.body.appendChild(root); cv = root.querySelector('canvas'); fit(); const me = cfg.player(); V = { x: me.x, z: me.z, s: Math.max(1.3, MIN_S()), rot: 0 }; north = true; sel = null; selRoute = null; cat = 'all'; q = ''; last = null;
    const tg = cfg.target(); if (tg) { V.x = (me.x + tg.at[0]) / 2; V.z = (me.z + tg.at[1]) / 2; V.s = Math.max(MIN_S(), Math.min(1.6, Math.min(cv.clientWidth * .8 / (Math.abs(tg.at[0] - me.x) + 40), cv.clientHeight * .5 / (Math.abs(tg.at[1] - me.z) + 40)))); }
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (b.dataset.c) { cat = b.dataset.c; root.querySelectorAll('.fmc button').forEach(x => x.classList.toggle('on', x === b)); return; }
      if (a === 'x') close(); else if (a === 'mini') { cfg.setMini(!cfg.miniOn()); b.classList.toggle('on', cfg.miniOn()); }
      else if (a === 'me') { const p = cfg.player(); fly(p.x, p.z, Math.max(V.s, 1.8)); } else if (a === 'dir') { north = !north; b.textContent = north ? T('U') : '↑'; b.classList.toggle('on', !north); }
      else if (a === 'no') choose(null); else if (a === 'go' && sel) { const on = cfg.isNav(sel.name); cfg.navigate(on ? null : sel.name); if (!on) close(); else card(); }
    });
    root.querySelector('input').addEventListener('input', list);
    // gestures: one finger pans (a short touch picks a place), two fingers pinch-zoom, wheel zooms
    const P = new Map(); let g = null;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); tween = null; root.querySelector('.fml').hidden = true; g = { moved: 0, d0: 0, s0: V.s, n: P.size, t: performance.now() }; if (P.size === 2) { const [a, b] = [...P.values()]; g.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; } });
    cv.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId) || !g) return; const o = P.get(e.pointerId), nx = e.clientX, ny = e.clientY; P.set(e.pointerId, [nx, ny]);
      if (P.size === 1) { const dx = nx - o[0], dy = ny - o[1]; g.moved += Math.hypot(dx, dy); const st = V.s * Math.max(1, cv.width / 390) / (cv.width / cv.clientWidth), cs = Math.cos(V.rot), sn = Math.sin(V.rot), wx = (dx * cs + dy * sn) / st, wz = (-dx * sn + dy * cs) / st; V.x -= wx; V.z -= wz; clampV(); }
      else if (P.size === 2) { const [a, b] = [...P.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; V.s = g.s0 * d / g.d0; g.moved += 99; clampV(); }
    });
    const up = e => { if (!P.has(e.pointerId)) return; const wasTap = g && g.moved < 8 && g.n === 1 && performance.now() - g.t < 500 && P.size === 1; P.delete(e.pointerId); if (wasTap) { const r = cv.getBoundingClientRect(), p = pick(e.clientX - r.left, e.clientY - r.top); choose(p, false); } if (P.size === 1) g = { moved: 99, d0: 0, s0: V.s, n: 1, t: 0 }; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); V.s *= Math.exp(-e.deltaY * .0015); clampV(); }, { passive: false });
    window.addEventListener('resize', fit); root._fit = fit; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function close() { if (!root) return; cancelAnimationFrame(raf); window.removeEventListener('resize', root._fit); root.remove(); root = null; cv = null; sel = null; }
  return { drawMini, open, close, get isOpen() { return !!root; }, invalidate() { base = null; } };
}

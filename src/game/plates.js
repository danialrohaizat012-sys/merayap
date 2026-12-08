import * as THREE from 'three';

// Number plates: Malaysian-style flat plate (white letters on black) drawn on a canvas, mounted front and rear of a car group.
// Car models face +x, length ~4.4, so the plates sit at x = +-2.22.
const texCache = new Map();
export const fmtPlate = p => { const m = /^([A-Z]{1,3})([0-9]{1,4})$/.exec(p || ''); return m ? m[1] + ' ' + m[2] : (p || ''); };
function plateTex(p) {
  if (texCache.has(p)) return texCache.get(p);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#15151A'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#F4F1E8'; g.lineWidth = 6; g.strokeRect(9, 9, 494, 142);
  const txt = fmtPlate(p); let fs = 112; g.font = `800 ${fs}px "Baloo 2", "Arial Narrow", sans-serif`;
  const w = g.measureText(txt).width; if (w > 440) { fs = Math.floor(fs * 440 / w); g.font = `800 ${fs}px "Baloo 2", "Arial Narrow", sans-serif`; }
  g.fillStyle = '#F4F1E8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(p, t); return t;
}
/** Puts (or removes, when plate is falsy) the plate on a car group. Safe to call repeatedly. */
export function setCarPlate(car, plate, opt = {}) {
  if (!car) return;
  (car.userData.plateMeshes || []).forEach(m => { car.remove(m); m.geometry.dispose(); m.material.dispose(); });
  car.userData.plateMeshes = [];
  if (!plate) return;
  const hl = (car.children[0] && car.children[0].userData.len) ? car.children[0].userData.len / 2 + .03 : 2.23; // pack cars are not 4.4 m long
  const W = opt.w || (car.children[0] && car.children[0].userData.bike ? .5 : 1.05), H = W * .31, y = opt.y || (car.children[0] && car.children[0].userData.len ? .55 : .62), xf = opt.xf || hl, xr = opt.xr || hl;
  for (const [x, ry] of [[xf, Math.PI / 2], [-xr, -Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: plateTex(plate) }));
    m.position.set(x, y, 0); m.rotation.y = ry; car.add(m); car.userData.plateMeshes.push(m);
  }
}

const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const nextMin = b => b + Math.max(5, Math.ceil(b * .05));

/**
 * Real-time plate auction screen at JPJ. All rules run on the server (plate_* functions); this only shows state and sends bids.
 * ctx: { supabase, S, toast, overlay, save, updateHUD, onPlate, T }
 */
export function openPlates(ctx) {
  const { supabase, S, toast, overlay, save, updateHUD, onPlate, T } = ctx; const SLOT_NAME = { car: 'Kereta', bike: 'Motor' }, KEY = { car: 'plate', bike: 'plateBike' };
  const el = overlay('plates', '<div class="fpc"><div class="eyebrow">JPJ Kota Bharu</div><div class="tag" style="font-size:30px">Nombor Plat</div><div id="plBody" class="small">Memuatkan…</div><button class="btn" data-x>Tutup</button></div>');
  const body = el.querySelector('#plBody'); let collected = false, st = null, offset = 0, busy = false, timer = null, poll = null, chan = null, gone = false;
  const left = a => Math.max(0, Math.floor((new Date(a.ends_at).getTime() - (Date.now() + offset)) / 1000));
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const cleanup = () => { gone = true; clearInterval(timer); clearInterval(poll); if (chan) { try { supabase.removeChannel(chan); } catch (e) { /* ignore */ } } };
  const alive = () => { if (!document.body.contains(el)) { cleanup(); return false; } return true; };
  const say = m => toast(T(m), 3.2);
  const call = async (fn, args) => { const { data, error } = await supabase.rpc(fn, args); if (error) throw new Error(error.message); return data; };
  const load = async () => {
    if (gone || busy) return; busy = true;
    try { if (!collected) { collected = true; const c = await call('plate_collect'); if (c && c.pitis > 0) { S.kupang += c.pitis; save(); updateHUD(); say('Plat kau terjual! +' + c.pitis + ' Pitis (selepas komisen JPJ).'); } } st = await call('plate_state'); offset = new Date(st.now).getTime() - Date.now(); draw(); }
    catch (e) { body.innerHTML = `<div class="small">${esc(T(e.message === 'Sila log masuk dulu.' ? 'Sila log masuk dulu.' : 'Tak dapat sambung ke JPJ sekarang. Cuba lagi sebentar.'))}</div>`; }
    busy = false;
  };
  const rowPlate = p => `<span class="plchip">${esc(fmtPlate(p))}</span>`;
  const draw = () => {
    if (!st || !alive()) return;
    const mine = st.mine || []; for (const sl of ['car', 'bike']) if (S.flags[KEY[sl]] && !mine.includes(S.flags[KEY[sl]])) { S.flags[KEY[sl]] = ''; save(); onPlate && onPlate(sl, ''); }
    const slots = (ctx.vehicles && ctx.vehicles().length ? ctx.vehicles() : ['car']);
    const won = (st.won || []).map(w => `<div class="plrow">${rowPlate(w.plate)}<span>${w.price} Pitis</span><button class="btn red" data-claim="${w.id}">Tuntut</button></div>`).join('');
    const selling = new Set((st.open || []).filter(a => a.seller).map(a => a.plate)), locked = new Set(st.locked || []);
    const mountOn = p => ['car', 'bike'].filter(sl => S.flags[KEY[sl]] === p);
    const mineH = mine.length ? mine.map(p => `<div class="plrow">${rowPlate(p)}<span>${locked.has(p) ? 'Dikunci' : selling.has(p) ? 'Dalam bidaan' : mountOn(p).length ? 'Dipasang' : ''}</span>${slots.map(sl => `<button class="btn ${S.flags[KEY[sl]] === p ? 'line' : ''}" data-mount="${p}" data-slot="${sl}">${S.flags[KEY[sl]] === p ? 'Tanggalkan' : 'Pasang'} · ${SLOT_NAME[sl]}</button>`).join('')}${locked.has(p) || selling.has(p) ? '' : `<input class="plin" data-sellamt="${p}" type="number" inputmode="numeric" placeholder="Pitis"><button class="btn red" data-sell="${p}">Jual</button>`}</div>`).join('') : '<div class="small">Belum ada plat. Beli satu di bawah.</div>';
    const open = (st.open || []).map(a => { const l = left(a); return `<div class="plrow" data-a="${a.id}">${rowPlate(a.plate)}<span><b>${a.bid}</b> Pitis · ${a.seller ? 'plat kau' : a.mine ? 'kau mendahului' : a.bidder_no ? '#' + String(a.bidder_no).padStart(3, '0') : 'belum ada bidaan'} · ${a.bids}x</span><span class="pltime" data-end="${a.ends_at}">${mmss(l)}</span>${a.seller ? (a.bids ? '' : `<button class="btn line" data-cancel="${a.id}">Batal</button>`) : a.mine ? '' : `<input class="plin" type="number" inputmode="numeric" min="${nextMin(a.bid)}" value="${nextMin(a.bid)}"><button class="btn red" data-bid="${a.id}">Bida</button>`}</div>`; }).join('') || '<div class="small">Tiada plat dalam bidaan sekarang.</div>';
    body.innerHTML = `<div class="pill" style="font-size:20px"><span class="coin">P</span>${st.available} Pitis tersedia</div>
      ${won ? `<h5>Kemenangan belum dituntut</h5>${won}` : ''}
      <h5>Plat saya</h5>${mineH}
      <h5>Bidaan terbuka (masa nyata)</h5>${open}
      <h5>Beli plat baharu di JPJ</h5>
      ${(st.tiers || []).map(t => `<div class="plrow">${t.next ? rowPlate(t.next) : '<span class="plchip">Habis</span>'}<span><b>${t.price}</b> Pitis · ${t.l} huruf, ${t.n} nombor</span>${t.next ? `<button class="btn red" data-buy="${t.l}-${t.n}">Beli</button>` : ''}</div>`).join('')}
      <div class="small" id="plHint">Semua plat Kelantan bermula dengan D. Makin sedikit huruf dan nombor, makin mahal; termurah ialah 3 huruf + 3 nombor. JPJ keluarkan plat mengikut turutan (D 2, D 3 ... kemudian DA 1, DB 1 ...). Maksimum 5 plat seorang. Plat boleh dijual semula kepada pemain lain melalui bidaan (24 jam; bida di saat akhir memanjangkan 1 minit). Komisen JPJ ${st.fee_pct}% daripada harga jualan semula. Pitis tiada nilai tunai.</div>`;
  };
  body.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t || busy) return;
    try {
      if (t.dataset.mount !== undefined) { const sl = t.dataset.slot || 'car', k = KEY[sl], other = sl === 'car' ? 'bike' : 'car'; const on = S.flags[k] === t.dataset.mount; S.flags[k] = on ? '' : t.dataset.mount; if (!on && S.flags[KEY[other]] === t.dataset.mount) { S.flags[KEY[other]] = ''; onPlate && onPlate(other, ''); } save(); onPlate && onPlate(sl, S.flags[k]); draw(); say(S.flags[k] ? 'Plat dipasang.' : 'Plat ditanggalkan.'); return; }
      busy = true;
      if (t.dataset.claim) { const r = await call('plate_claim', { p_auction: t.dataset.claim }); S.kupang = Math.max(0, S.kupang - r.price); save(); updateHUD(); say('Plat ' + fmtPlate(r.plate) + ' jadi milik kau!'); }
      else if (t.dataset.bid) { const row = t.closest('.plrow'), amt = parseInt(row.querySelector('.plin').value, 10); await call('plate_bid', { p_auction: t.dataset.bid, p_amount: amt }); say('Bidaan diterima.'); }
      else if (t.dataset.buy) { const [bl, bn] = t.dataset.buy.split('-').map(Number); const r = await call('plate_buy', { p_letters: bl, p_digits: bn }); S.kupang = Math.max(0, S.kupang - r.price); save(); updateHUD(); say('Plat ' + fmtPlate(r.plate) + ' jadi milik kau!'); }
      else if (t.dataset.sell) { const amt = parseInt(t.closest('.plrow').querySelector('[data-sellamt]').value, 10); await call('plate_sell', { p_plate: t.dataset.sell, p_start: amt }); say('Plat dijual melalui bidaan. Pemain lain akan nampak masa nyata.'); }
      else if (t.dataset.cancel) { await call('plate_cancel', { p_auction: t.dataset.cancel }); say('Bidaan dibatalkan.'); }
      else { busy = false; return; }
      busy = false; await load();
    } catch (err) { busy = false; toast(T(err.message), 4); load(); }
  });
  // live countdowns, server pushes (realtime) and a slow poll as a safety net
  timer = setInterval(() => { if (!alive()) return; let ended = false; body.querySelectorAll('.pltime').forEach(n => { const s = Math.max(0, Math.floor((new Date(n.dataset.end).getTime() - (Date.now() + offset)) / 1000)); n.textContent = mmss(s); if (s === 0) ended = true; }); if (ended) load(); }, 1000);
  poll = setInterval(() => { if (alive()) load(); }, 8000);
  try { chan = supabase.channel('plates-live').on('postgres_changes', { event: '*', schema: 'public', table: 'plate_auctions' }, () => { if (alive()) load(); }).subscribe(); } catch (e) { /* the poll covers it */ }
  load();
}

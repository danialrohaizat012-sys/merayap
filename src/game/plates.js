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
const floorFor = p => { const n = p.replace(/[A-Z]/g, '').length; return n === 1 ? 500 : n === 2 ? 200 : n === 3 ? 100 : 50; };
const normPlate = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const nextMin = b => b + Math.max(5, Math.ceil(b * .05));

/**
 * Real-time plate auction screen at JPJ. All rules run on the server (plate_* functions); this only shows state and sends bids.
 * ctx: { supabase, S, toast, overlay, save, updateHUD, onPlate, T }
 */
export function openPlates(ctx) {
  const { supabase, S, toast, overlay, save, updateHUD, onPlate, T } = ctx;
  const el = overlay('plates', '<div class="fpc"><div class="eyebrow">JPJ Kota Bharu</div><div class="tag" style="font-size:30px">Nombor Plat</div><div id="plBody" class="small">Memuatkan…</div><button class="btn" data-x>Tutup</button></div>');
  const body = el.querySelector('#plBody'); let st = null, offset = 0, busy = false, timer = null, poll = null, chan = null, gone = false;
  const left = a => Math.max(0, Math.floor((new Date(a.ends_at).getTime() - (Date.now() + offset)) / 1000));
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const cleanup = () => { gone = true; clearInterval(timer); clearInterval(poll); if (chan) { try { supabase.removeChannel(chan); } catch (e) { /* ignore */ } } };
  const alive = () => { if (!document.body.contains(el)) { cleanup(); return false; } return true; };
  const say = m => toast(T(m), 3.2);
  const call = async (fn, args) => { const { data, error } = await supabase.rpc(fn, args); if (error) throw new Error(error.message); return data; };
  const load = async () => {
    if (gone || busy) return; busy = true;
    try { st = await call('plate_state'); offset = new Date(st.now).getTime() - Date.now(); draw(); }
    catch (e) { body.innerHTML = `<div class="small">${esc(T(e.message === 'Sila log masuk dulu.' ? 'Sila log masuk dulu.' : 'Tak dapat sambung ke JPJ sekarang. Cuba lagi sebentar.'))}</div>`; }
    busy = false;
  };
  const rowPlate = p => `<span class="plchip">${esc(fmtPlate(p))}</span>`;
  const draw = () => {
    if (!st || !alive()) return;
    const mine = st.mine || [], cur = S.flags.plate || '';
    const won = (st.won || []).map(w => `<div class="plrow">${rowPlate(w.plate)}<span>${w.price} Pitis</span><button class="btn red" data-claim="${w.id}">Tuntut</button></div>`).join('');
    const mineH = mine.length ? mine.map(p => `<div class="plrow">${rowPlate(p)}<span>${p === cur ? 'Dipasang' : ''}</span><button class="btn ${p === cur ? 'line' : ''}" data-mount="${p}">${p === cur ? 'Tanggalkan' : 'Pasang'}</button></div>`).join('') : '<div class="small">Belum ada plat. Bida satu di bawah.</div>';
    const open = (st.open || []).map(a => { const l = left(a); return `<div class="plrow" data-a="${a.id}">${rowPlate(a.plate)}<span><b>${a.bid}</b> Pitis · ${a.mine ? 'kau mendahului' : '#' + String(a.bidder_no || 0).padStart(3, '0')} · ${a.bids}x</span><span class="pltime" data-end="${a.ends_at}">${mmss(l)}</span>${a.mine ? '' : `<input class="plin" type="number" inputmode="numeric" min="${nextMin(a.bid)}" value="${nextMin(a.bid)}"><button class="btn red" data-bid="${a.id}">Bida</button>`}</div>`; }).join('') || '<div class="small">Tiada bidaan terbuka. Mulakan satu.</div>';
    body.innerHTML = `<div class="pill" style="font-size:20px"><span class="coin">P</span>${st.available} Pitis tersedia</div>
      ${won ? `<h5>Kemenangan belum dituntut</h5>${won}` : ''}
      <h5>Plat saya</h5>${mineH}
      <h5>Bidaan terbuka (masa nyata)</h5>${open}
      <h5>Mulakan bidaan baharu</h5>
      <div class="plrow"><input id="plNew" class="plin w" maxlength="8" placeholder="cth. DBR 2001" autocapitalize="characters"><input id="plStart" class="plin" type="number" inputmode="numeric" placeholder="Pitis"><button class="btn red" id="plGo">Buka</button></div>
      <div class="small" id="plHint">Harga mula minimum: 1 nombor 500, 2 nombor 200, 3 nombor 100, 4 nombor 50 Pitis. Bidaan 10 minit; bida di saat akhir memanjangkan 1 minit. Pitis hanya ditolak daripada pemenang. Pitis tiada nilai tunai.</div>`;
    const np = body.querySelector('#plNew'), ns = body.querySelector('#plStart');
    np.oninput = () => { const p = normPlate(np.value); if (/^[A-Z]{1,3}[0-9]{1,4}$/.test(p)) ns.placeholder = 'min ' + floorFor(p); };
  };
  body.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t || busy) return;
    try {
      if (t.dataset.mount !== undefined) { S.flags.plate = S.flags.plate === t.dataset.mount ? '' : t.dataset.mount; save(); onPlate && onPlate(S.flags.plate); draw(); say(S.flags.plate ? 'Plat dipasang pada kereta kau.' : 'Plat ditanggalkan.'); return; }
      busy = true;
      if (t.dataset.claim) { const r = await call('plate_claim', { p_auction: t.dataset.claim }); S.kupang = Math.max(0, S.kupang - r.price); save(); updateHUD(); say('Plat ' + fmtPlate(r.plate) + ' jadi milik kau!'); }
      else if (t.dataset.bid) { const row = t.closest('.plrow'), amt = parseInt(row.querySelector('.plin').value, 10); await call('plate_bid', { p_auction: t.dataset.bid, p_amount: amt }); say('Bidaan diterima.'); }
      else if (t.id === 'plGo') { const p = normPlate(body.querySelector('#plNew').value), s = parseInt(body.querySelector('#plStart').value, 10); await call('plate_start', { p_plate: p, p_start: s }); say('Bidaan dibuka. Lawan akan nampak masa nyata.'); }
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

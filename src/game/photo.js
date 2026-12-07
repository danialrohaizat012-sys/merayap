// Mod Gambar (photo mode): orbit the camera around your character, pick time of day, a colour filter and a frame, then save or share a picture
// with a small Merayap mark. All local: nothing is uploaded. main.js owns the 3D scene; this module owns the overlay and the final composite.
//
// startPhoto({ T, player(): {x,y,z,yaw}, place(): string, setCamHook(fn|null), requestShot(cb), time: {get, set}, onClose })
//   setCamHook(fn): main calls fn(camera) every frame just before rendering; requestShot(cb): main calls cb(sourceCanvas) right after the next render.

const FILTERS = [
  { id: 'asal', n: 'Asal', css: '', ov: null },
  { id: 'hangat', n: 'Hangat', css: 'rgba(255,150,40,.22)', ov: ['rgba(255,150,40,.22)', 'soft-light'] },
  { id: 'sejuk', n: 'Sejuk', css: 'rgba(60,140,255,.2)', ov: ['rgba(60,140,255,.2)', 'soft-light'] },
  { id: 'senja', n: 'Senja', css: 'rgba(255,90,120,.26)', ov: ['rgba(255,90,120,.26)', 'overlay'] },
  { id: 'mono', n: 'Hitam putih', css: '#808080', ov: ['#808080', 'saturation'] },
];
const FRAMES = [{ id: 'none', n: 'Tiada' }, { id: 'polaroid', n: 'Polaroid' }, { id: 'cop', n: 'Cop Merayap' }];
const FONT = '800 {s}px "Baloo 2", "Arial Black", Arial, sans-serif';

const CSS = `#photo{position:fixed;inset:0;z-index:70;font-family:var(--body,system-ui);color:#fff;touch-action:none;user-select:none;-webkit-user-select:none}
#photo .phl{position:absolute;inset:0}#photo .phf{position:absolute;inset:0;pointer-events:none}
#photo .phc{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);padding:6px 12px;border-radius:999px;background:rgba(15,20,40,.55);font:800 12px/1 var(--body);letter-spacing:.04em;pointer-events:none}
#photo .phx{z-index:3;position:absolute;right:14px;top:calc(env(safe-area-inset-top,0px) + 10px);width:42px;height:42px;border-radius:50%;border:3px solid #FFC93C;background:rgba(26,39,72,.8);color:#fff;font:800 22px/1 var(--body)}
#photo .phb{position:absolute;left:0;right:0;bottom:0;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 14px);background:linear-gradient(0deg,rgba(10,14,30,.82),rgba(10,14,30,0));display:flex;flex-direction:column;gap:9px}
#photo .phr{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;align-items:center}#photo .phr::-webkit-scrollbar{display:none}
#photo .phchip{flex:0 0 auto;border:2px solid rgba(255,255,255,.35);background:rgba(26,39,72,.7);color:#fff;border-radius:999px;padding:7px 12px;font:800 12px/1 var(--body);white-space:nowrap}
#photo .phchip.on{background:#FFC93C;color:#1A1B3A;border-color:#FFC93C}
#photo .phlab{flex:0 0 auto;font:800 11px/1 var(--body);opacity:.8;min-width:50px}
#photo input[type=range]{flex:1;min-width:0;accent-color:#FFC93C}
#photo .phshut{align-self:center;width:68px;height:68px;border-radius:50%;border:5px solid #fff;background:#E03E36;box-shadow:0 0 0 4px rgba(0,0,0,.25)}#photo .phshut:active{transform:scale(.93)}
#photo .phflash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}#photo .phflash.on{opacity:.9}
#photo .phtint{position:absolute;inset:0;pointer-events:none}
#photo .phfp{position:absolute;inset:0;pointer-events:none;box-sizing:border-box}
#photo .phfp.polaroid{border:14px solid #FBF8F0;border-bottom-width:64px}#photo .phfp.cop{border:10px solid #1A2748;box-shadow:inset 0 0 0 3px #FFC93C}
@media (orientation:landscape) and (max-height:520px){#photo .phb{left:auto;width:300px;top:0;justify-content:center;padding:56px 14px 10px;background:linear-gradient(270deg,rgba(10,14,30,.88) 72%,rgba(10,14,30,0))}#photo .phc{left:calc(50% - 150px)}#photo .phshut{width:58px;height:58px}}
#photoRes{position:fixed;inset:0;z-index:71;background:rgba(8,12,26,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;color:#fff;font-family:var(--body,system-ui)}
#photoRes img{max-width:100%;max-height:68vh;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.5)}
#photoRes .btn.line{background:transparent;color:#fff;border-color:#fff}#photoRes .rb{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}`;

export function startPhoto(o) {
  const T = o.T || (x => x);
  if (!document.getElementById('photoCss')) { const st = document.createElement('style'); st.id = 'photoCss'; st.textContent = CSS; document.head.appendChild(st); }
  const pl = o.player(), t0 = o.time.get();
  const st = { yaw: (pl.yaw || 0) + Math.PI - .45, pitch: .12, dist: 5, fov: 50, filter: 'asal', frame: 'none', time: t0 != null ? t0 : 9 * 60, cap: '' };
  const root = document.createElement('div'); root.id = 'photo'; document.body.appendChild(root);
  root.innerHTML = `<div class="phl"></div><div class="phtint"></div><div class="phfp none"></div><div class="phflash"></div><div class="phc">${T('MOD GAMBAR')} · ${T('seret untuk pusing, cubit untuk zum')}</div><button class="phx" aria-label="${T('Tutup')}">&times;</button>
    <div class="phb"><div class="phr" data-f></div><div class="phr" data-fr></div>
    <div class="phr"><span class="phlab">${T('Jarak')}</span><input type="range" data-d min="2.2" max="16" step=".1" value="${st.dist}"></div>
    <div class="phr"><span class="phlab">${T('Waktu')}</span><input type="range" data-t min="360" max="1230" step="10" value="${Math.max(360, Math.min(1230, st.time))}"><span class="phlab" data-tl style="text-align:right"></span></div>
    <button class="phshut" aria-label="${T('Ambil gambar')}"></button></div>`;
  const $ = s => root.querySelector(s), layer = $('.phl'), tint = $('.phtint'), fp = $('.phfp'), flash = $('.phflash');
  const hhmm = m => { const h = Math.floor(m / 60), mm = Math.round(m % 60); return (h % 12 || 12) + '.' + String(mm).padStart(2, '0') + (h < 12 ? ' pg' : ' ptg'); };
  const chips = (host, list, key) => { host.innerHTML = list.map(x => `<button class="phchip ${st[key] === x.id ? 'on' : ''}" data-id="${x.id}">${T(x.n)}</button>`).join(''); host.onclick = e => { const b = e.target.closest('.phchip'); if (!b) return; st[key] = b.dataset.id; chips(host, list, key); paint(); }; };
  const paint = () => {
    const f = FILTERS.find(x => x.id === st.filter); tint.style.background = f.css || 'none'; tint.style.mixBlendMode = f.ov ? f.ov[1] : 'normal'; fp.className = 'phfp ' + st.frame;
    $('[data-tl]').textContent = hhmm(st.time);
  };
  chips($('[data-f]'), FILTERS, 'filter'); chips($('[data-fr]'), FRAMES, 'frame'); paint();
  $('[data-d]').oninput = e => { st.dist = +e.target.value; };
  $('[data-t]').oninput = e => { st.time = +e.target.value; o.time.set(st.time); paint(); };
  if (t0 != null) o.time.set(st.time); else o.time.set(st.time);

  // orbit (1 finger) and pinch zoom (2 fingers)
  const ptr = new Map(); let pinch = 0;
  layer.onpointerdown = e => { layer.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } };
  layer.onpointermove = e => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptr.size >= 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) st.dist = Math.max(2.2, Math.min(16, st.dist * pinch / d)); pinch = d; $('[data-d]').value = st.dist; }
    else { st.yaw -= dx * .008; st.pitch = Math.max(-.05, Math.min(1.2, st.pitch + dy * .006)); }
  };
  layer.onpointerup = layer.onpointercancel = e => { ptr.delete(e.pointerId); pinch = 0; };
  layer.addEventListener('wheel', e => { st.dist = Math.max(2.2, Math.min(16, st.dist + e.deltaY * .01)); $('[data-d]').value = st.dist; }, { passive: true });

  o.setCamHook(cam => {
    const P = o.player(), cp = Math.cos(st.pitch), ty = P.y + 1.35;
    cam.position.set(P.x + Math.sin(st.yaw) * cp * st.dist, Math.max(.35, ty + Math.sin(st.pitch) * st.dist), P.z + Math.cos(st.yaw) * cp * st.dist); cam.lookAt(P.x, ty, P.z);
    if (cam.fov !== st.fov) { cam.fov = st.fov; cam.updateProjectionMatrix(); }
  });

  const close = () => { o.setCamHook(null); root.remove(); document.getElementById('photoRes')?.remove(); o.onClose && o.onClose(); };
  $('.phx').onclick = close;

  // composite: scene + colour layer + frame + Merayap mark
  const compose = src => {
    const k = Math.min(1, 1600 / Math.max(src.width, src.height)), W = Math.round(src.width * k), H = Math.round(src.height * k);
    const fr = st.frame, m = fr === 'polaroid' ? Math.round(W * .036) : fr === 'cop' ? Math.round(W * .026) : 0, mb = fr === 'polaroid' ? Math.round(W * .165) : m;
    const cv = document.createElement('canvas'); cv.width = W + m * 2; cv.height = H + m + mb; const g = cv.getContext('2d');
    g.fillStyle = fr === 'polaroid' ? '#FBF8F0' : fr === 'cop' ? '#1A2748' : '#000'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(src, m, m, W, H);
    const f = FILTERS.find(x => x.id === st.filter); if (f.ov) { g.save(); g.beginPath(); g.rect(m, m, W, H); g.clip(); g.globalCompositeOperation = f.ov[1]; g.fillStyle = f.ov[0]; g.fillRect(m, m, W, H); g.restore(); }
    const fs = s => FONT.replace('{s}', Math.round(s));
    if (fr === 'cop') { g.strokeStyle = '#FFC93C'; g.lineWidth = Math.max(2, W * .004); g.strokeRect(m * .5, m * .5, cv.width - m, cv.height - m); }
    if (fr === 'polaroid') { g.fillStyle = '#26324F'; g.textAlign = 'center'; g.font = fs(W * .042); g.fillText(st.cap || 'Kota Bharu', cv.width / 2, m + H + mb * .5); g.font = fs(W * .026); g.fillStyle = '#8A93A8'; g.fillText('Merayap KB · merayap.my', cv.width / 2, m + H + mb * .5 + W * .045); }
    else { g.textAlign = 'right'; g.font = fs(W * .034); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText('Merayap KB', m + W - W * .026 + 2, m + H - W * .05 + 2); g.fillStyle = '#FFF7E6'; g.fillText('Merayap KB', m + W - W * .026, m + H - W * .05); g.font = fs(W * .022); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(st.cap, m + W - W * .026 + 1.5, m + H - W * .022 + 1.5); g.fillStyle = '#FFE9A8'; g.fillText(st.cap, m + W - W * .026, m + H - W * .022); }
    return cv;
  };
  const result = cv => {
    cv.toBlob(blob => {
      if (!blob) return; const url = URL.createObjectURL(blob), file = new File([blob], 'merayap-kb.jpg', { type: 'image/jpeg' }), res = document.createElement('div'); res.id = 'photoRes';
      const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      res.innerHTML = `<img alt="" src="${url}"><div class="rb">${canShare ? `<button class="btn red" data-share>${T('Kongsi')}</button>` : ''}<a class="btn line" data-save download="merayap-kb.jpg" href="${url}">${T('Simpan')}</a><button class="btn" data-again>${T('Ambil lagi')}</button></div><small style="opacity:.7">${T('Tekan lama pada gambar kalau butang Simpan tak berfungsi.')}</small>`;
      document.body.appendChild(res);
      const done = () => { URL.revokeObjectURL(url); res.remove(); };
      res.querySelector('[data-again]').onclick = done;
      const sh = res.querySelector('[data-share]'); if (sh) sh.onclick = () => { navigator.share({ files: [file], title: 'Merayap KB', text: 'Merayap KB · merayap.my' }).catch(() => {}); };
    }, 'image/jpeg', .92);
  };
  $('.phshut').onclick = () => {
    st.cap = (o.place() || 'Kota Bharu') + ' · ' + hhmm(st.time);
    flash.classList.add('on'); setTimeout(() => flash.classList.remove('on'), 90);
    o.onShot && o.onShot();
    o.requestShot(src => { try { result(compose(src)); } catch (e) { /* the browser refused the canvas */ } });
  };
  return { close, state: st };
}

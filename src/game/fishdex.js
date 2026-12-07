// Buku Ikan: a Pokedex-style book of everything that can be caught. Numbered cards with a 3D thumbnail (a black silhouette until caught),
// zone filters, completion per zone, and a detail page with a model you can turn with your finger plus time, season, bait and size facts.
import * as THREE from 'three';
import { buildFish } from './fishmodels.js';
import { ic } from './icons.js';
import { WILD, WILD_BY } from './seawild.js';
import { SPECIES, ZONE_ORDER, BAITS, BAIT_ORDER, KIND_NAME, SEASONS, hoursText, seasonText, inHours, baitLikes, daypart } from './fishdata.js';

const CSS = `
#fdex{position:fixed;inset:0;z-index:95;background:linear-gradient(180deg,#14213D 0%,#0E1730 100%);color:#FFF7E6;display:flex;flex-direction:column;font-family:var(--body,system-ui)}
#fdex .fdh{padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 8px;display:flex;align-items:center;gap:10px}
#fdex .fdh h2{margin:0;font:800 24px/1 var(--display,inherit);flex:1}
#fdex .fdx{width:42px;height:42px;border-radius:50%;border:3px solid #FFC93C;background:#1A2748;color:#fff;font:800 22px/1 var(--body);cursor:pointer}
#fdex .fdbar{margin:0 16px 8px;height:10px;border-radius:6px;background:#2B3A63;overflow:hidden}#fdex .fdbar i{display:block;height:100%;background:linear-gradient(90deg,#FFC93C,#FF8A3C)}
#fdex .fdtabs{display:flex;gap:8px;overflow-x:auto;padding:4px 16px 10px;scrollbar-width:none}#fdex .fdtabs::-webkit-scrollbar{display:none}
#fdex .fdt{flex:0 0 auto;border:2px solid #3A4A78;background:#1A2748;color:#CFD8F5;border-radius:999px;padding:7px 13px;font:800 13px/1 var(--body);cursor:pointer;white-space:nowrap}
#fdex .fdt.on{background:#FFC93C;color:#1A1B3A;border-color:#FFC93C}#fdex .fdt b{opacity:.75;margin-left:5px}
#fdex .fdg{flex:1;overflow-y:auto;padding:4px 14px calc(env(safe-area-inset-bottom,0px) + 18px);display:grid;grid-template-columns:repeat(3,1fr);gap:10px;align-content:start;-webkit-overflow-scrolling:touch}
#fdex .fdc{position:relative;background:#1A2748;border:2px solid #2B3A63;border-radius:16px;padding:8px 6px 9px;text-align:center;cursor:pointer;min-width:0}
#fdex .fdc.on{border-color:#3E5A9C;background:#20305A}#fdex .fdc.rare.on{border-color:#FFC93C}
#fdex .fdc .no{position:absolute;left:8px;top:6px;font:800 11px/1 var(--body);color:#8FA0D4}
#fdex .fdc img{width:100%;aspect-ratio:3/2;object-fit:contain;display:block;margin-top:10px}
#fdex .fdc .nm{font:800 13px/1.15 var(--body);margin-top:4px;color:#FFF7E6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#fdex .fdc:not(.on) .nm{color:#7380AA}#fdex .fdc .star{position:absolute;right:7px;top:5px;color:#FFC93C;font-size:13px}
#fdex .fdc .act{position:absolute;right:7px;bottom:7px;width:9px;height:9px;border-radius:50%;background:#5BE08A;box-shadow:0 0 0 3px rgba(91,224,138,.25)}
#fdex .fdd{flex:1;overflow-y:auto;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 20px);-webkit-overflow-scrolling:touch}
#fdex .fdv{position:relative;border-radius:20px;background:radial-gradient(circle at 50% 40%,#2F6FA0,#143458);height:min(36vh,260px);overflow:hidden;touch-action:none}
#fdex .fdv canvas{width:100%;height:100%;display:block}#fdex .fdv .hint{position:absolute;bottom:8px;left:0;right:0;text-align:center;font:700 11px/1 var(--body);opacity:.7}
#fdex .fdn{font:800 13px/1 var(--body);color:#8FA0D4;margin:14px 0 4px}#fdex .fdname{font:800 30px/1.05 var(--display,inherit);margin:0}
#fdex .fdtag{display:inline-block;margin:8px 6px 0 0;padding:5px 10px;border-radius:999px;background:#2B3A63;font:800 12px/1 var(--body)}#fdex .fdtag.hot{background:#FFC93C;color:#1A1B3A}#fdex .fdtag.live{background:#1F6B45;color:#CFFADF}
#fdex .fdes{font:600 15px/1.45 var(--body);margin:12px 0;color:#DCE4FA}
#fdex .fdi{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}#fdex .fdi div{background:#1A2748;border-radius:14px;padding:10px 12px}#fdex .fdi small{display:block;font:800 10px/1 var(--body);letter-spacing:.1em;color:#8FA0D4;text-transform:uppercase;margin-bottom:5px}#fdex .fdi b{font:800 15px/1.25 var(--body)}
#fdex .fdi .w2{grid-column:1/3}
#fdex .fdb{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}#fdex .fdb i{font-style:normal;background:#2B3A63;border-radius:999px;padding:4px 10px;font:800 12px/1 var(--body)}#fdex .fdb i.best{background:#FFC93C;color:#1A1B3A}
#fdex .fdback{margin:6px 0 0;width:100%}
@media (orientation:landscape) and (max-height:520px){#fdex .fdg{grid-template-columns:repeat(6,1fr);gap:8px}#fdex .fdc .nm{font-size:11px}#fdex .fdh{padding-top:10px;padding-bottom:4px}
#fdex .fdd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);column-gap:18px;align-content:start}#fdex .fdd>*{grid-column:2}#fdex .fdd>.fdv{grid-column:1;grid-row:1 / span 8;height:min(78vh,300px);position:sticky;top:0}}`;

const thumbCache = new Map(); let sharedR = null;
function renderer() { if (!sharedR) { sharedR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); sharedR.setSize(180, 120, false); sharedR.setClearColor(0x000000, 0); } return sharedR; }
function makeScene(name, sil) {
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#FFFFFF', '#667799', sil ? 0 : 1.7)); const d = new THREE.DirectionalLight('#FFFFFF', sil ? 0 : 1.5); d.position.set(2, 4, 3); sc.add(d);
  const m = WILD_BY[name] ? { root: WILD_BY[name].build(), update() {} } : buildFish(name); for (let k = 0; k < 20; k++) m.update(.05, .4);
  if (sil) m.root.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: '#0A1020', transparent: true, opacity: .92 }); } });
  sc.add(m.root); return { sc, m };
}
function frame(m, cam, aspect) { const bb = new THREE.Box3().setFromObject(m.root), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()); m.root.position.sub(c); const need = Math.max(sz.x / aspect, sz.y, sz.z * .6) * 1.25; cam.position.set(0, need * .22, need / Math.tan(cam.fov * Math.PI / 360) * .56 + sz.z * .4); cam.lookAt(0, 0, 0); }
function thumb(name, sil) {
  const k = name + (sil ? ':s' : ''); if (thumbCache.has(k)) return thumbCache.get(k);
  let url = ''; try { const r = renderer(), { sc, m } = makeScene(name, sil), cam = new THREE.PerspectiveCamera(28, 1.5, .01, 50); m.root.rotation.y = -.35; sc.updateMatrixWorld(true); frame(m, cam, 1.5); r.render(sc, cam); url = r.domElement.toDataURL('image/png'); sc.traverse(o => { if (o.geometry && !o.geometry.userData?.shared) { /* geometry is cached by fishmodels */ } }); } catch (e) { url = ''; }
  thumbCache.set(k, url); return url;
}

/** S = save state (S.flags.fishBook = { name: { n, best, zone } }); ctx() = { hour, season }; onClose() */
export function openFishDex({ S, ctx, onClose, T = x => x }) {
  document.getElementById('fdex')?.remove();
  if (!document.getElementById('fdexCss')) { const st = document.createElement('style'); st.id = 'fdexCss'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('div'); root.id = 'fdex'; document.body.appendChild(root);
  const book = () => S.flags.fishBook || {}, total = SPECIES.length, num = s => String(SPECIES.indexOf(s) + 1).padStart(3, '0');
  let filter = 'Semua', raf = 0, detail = null;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; if (detail) { detail.r.dispose(); detail.r.forceContextLoss(); detail = null; } };
  const close = () => { stop(); root.remove(); onClose && onClose(); };
  const active = s => { const c = ctx && ctx(); return !c || (inHours(s, c.hour) && (!s.ssn || s.ssn === c.season)); };

  function grid() {
    stop(); const got = SPECIES.filter(s => book()[s.n]).length, bk = book();
    const seen = S.flags.sights || {};
    const tabs = ['Semua', ...ZONE_ORDER, 'Dilihat'].map(z => { if (z === 'Dilihat') return `<button class="fdt ${filter === z ? 'on' : ''}" data-z="${z}">${T(z)}<b>${WILD.filter(w => seen[w.n]).length}/${WILD.length}</b></button>`; const list = z === 'Semua' ? SPECIES : SPECIES.filter(s => s.zones.includes(z)), g = list.filter(s => bk[s.n]).length; return `<button class="fdt ${filter === z ? 'on' : ''}" data-z="${z}">${T(z)}<b>${g}/${list.length}</b></button>`; }).join('');
    const list = filter === 'Semua' ? SPECIES : filter === 'Dilihat' ? [] : SPECIES.filter(s => s.zones.includes(filter));
    const wcards = filter !== 'Dilihat' ? '' : WILD.map((w, i) => { const e = seen[w.n]; return `<div class="fdc ${e ? 'on rare' : ''}" data-w="${w.n}"><span class="no">D${i + 1}</span>${e ? '<span class="star">\u{1F4F7}</span>' : ''}<img alt="" src="${thumb(w.n, !e)}"><div class="nm">${e ? T(w.n) : '???'}</div></div>`; }).join('');
    const cards = wcards + list.map(s => { const e = bk[s.n]; return `<div class="fdc ${e ? 'on' : ''} ${s.rare ? 'rare' : ''}" data-n="${s.n}"><span class="no">#${num(s)}</span>${e && s.rare ? `<span class="star">${ic('star', 15)}</span>` : ''}<img alt="" src="${thumb(s.n, !e)}"><div class="nm">${e ? s.n : '???'}</div>${e && active(s) ? '<span class="act" title="Aktif sekarang"></span>' : ''}</div>`; }).join('');
    root.innerHTML = `<div class="fdh"><h2>${T('Buku Ikan')}</h2><div style="font:800 16px/1">${got} / ${total}</div><button class="fdx" data-close aria-label="Tutup">&times;</button></div><div class="fdbar"><i style="width:${got / total * 100}%"></i></div><div class="fdtabs">${tabs}</div><div class="fdg">${cards}</div>`;
    root.querySelector('[data-close]').onclick = close;
    root.querySelectorAll('.fdt').forEach(b => b.onclick = () => { filter = b.dataset.z; grid(); });
    root.querySelectorAll('.fdc[data-n]').forEach(c => c.onclick = () => page(SPECIES.find(s => s.n === c.dataset.n)));
    root.querySelectorAll('.fdc[data-w]').forEach(c => c.onclick = () => pageWild(WILD_BY[c.dataset.w]));
  }

  function page(s) {
    stop(); const e = book()[s.n], c = ctx && ctx(), now = active(s);
    const baits = BAIT_ORDER.filter(b => baitLikes(s, b)), baitHtml = e ? (baits.length ? baits : ['cacing']).map((b, i, a) => `<i class="${i === a.length - 1 && baits.length ? 'best' : ''}">${T(BAITS[b].n)}</i>`).join('') : '<i>???</i>';
    const zones = s.zones.map(z => T(z)).join(' · ');
    root.innerHTML = `<div class="fdh"><button class="fdx" data-back aria-label="Kembali">&#8249;</button><h2>${T('Buku Ikan')}</h2><button class="fdx" data-close aria-label="Tutup">&times;</button></div>
      <div class="fdd"><div class="fdv"><canvas></canvas><div class="hint">${T('Seret untuk putar')}</div></div>
      <div class="fdn">#${num(s)} · ${T(KIND_NAME[s.kind])}</div><h3 class="fdname">${e ? s.n : '???'}</h3>
      <div>${e && s.rare ? `<span class="fdtag hot">${T('JARANG')}</span>` : ''}${e && now ? `<span class="fdtag live">${T('Aktif sekarang')}</span>` : ''}${e ? '' : `<span class="fdtag">${T('Belum ditangkap')}</span>`}</div>
      <p class="fdes">${e ? T(s.desc) : T('Tangkap untuk buka maklumat lengkap. Petunjuk: ada di') + ' ' + zones + '.'}</p>
      <div class="fdi"><div><small>${T('Zon')}</small><b>${zones}</b></div><div><small>${T('Masa')}</small><b>${e ? T(hoursText(s)) : '???'}</b></div><div><small>${T('Musim')}</small><b>${e ? T(seasonText(s)) : '???'}</b></div><div><small>${T('Nilai')}</small><b>${e ? s.v + ' Pitis' : '???'}</b></div>
      <div><small>${T('Saiz')}</small><b>${e ? s.min + '–' + s.max + ' cm' : '???'}</b></div><div><small>${T('Rekod kau')}</small><b>${e ? e.best + ' cm · ' + e.n + '×' : '—'}</b></div>
      <div class="w2"><small>${T('Umpan kegemaran')}</small><div class="fdb">${baitHtml}</div></div></div></div>`;
    root.querySelector('[data-close]').onclick = close; root.querySelector('[data-back]').onclick = grid;
    mount(s.n, !e);
  }

  function pageWild(w) {
    stop(); const e = (S.flags.sights || {})[w.n];
    root.innerHTML = `<div class="fdh"><button class="fdx" data-back aria-label="Kembali">&#8249;</button><h2>${T('Buku Ikan')}</h2><button class="fdx" data-close aria-label="Tutup">&times;</button></div>
      <div class="fdd"><div class="fdv"><canvas></canvas><div class="hint">${T('Seret untuk putar')}</div></div>
      <div class="fdn">${T('Dilihat dari bot')}</div><h3 class="fdname">${e ? T(w.n) : '???'}</h3>
      <div>${w.w <= 1 ? `<span class="fdtag hot">${T('JARANG')}</span>` : ''}${e ? '' : `<span class="fdtag">${T('Belum dilihat')}</span>`}</div>
      <p class="fdes">${e ? T(w.desc) : T('Pandu bot nelayan di siang hari. Bila nampak haiwan laut, ketik Ambil gambar.')}</p>
      <div class="fdi"><div><small>${T('Tempat')}</small><b>${e ? T(w.where) : '???'}</b></div><div><small>${T('Saiz')}</small><b>${e ? w.size : '???'}</b></div><div><small>${T('Gambar diambil')}</small><b>${e ? e.n + '×' : '—'}</b></div><div><small>${T('Catatan')}</small><b>${T('Tak boleh ditangkap')}</b></div></div></div>`;
    root.querySelector('[data-close]').onclick = close; root.querySelector('[data-back]').onclick = grid; mount(w.n, !e);
  }

  function mount(name, sil) {
    const cv = root.querySelector('canvas'), box = root.querySelector('.fdv'); const W = Math.max(200, box.clientWidth), H = Math.max(150, box.clientHeight);
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(W, H, false);
    const { sc, m } = makeScene(name, sil), cam = new THREE.PerspectiveCamera(28, W / H, .01, 50); const holder = new THREE.Group(); holder.add(m.root); sc.add(holder); sc.updateMatrixWorld(true); frame(m, cam, W / H);
    let yaw = -.5, drag = null, vel = 0, last = performance.now(); holder.rotation.y = yaw;
    cv.onpointerdown = ev => { drag = { x: ev.clientX }; cv.setPointerCapture(ev.pointerId); vel = 0; }; cv.onpointermove = ev => { if (!drag) return; const dx = ev.clientX - drag.x; drag.x = ev.clientX; yaw += dx * .012; vel = dx * .012; }; cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    detail = { r }; const loop = now2 => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now2 - last) / 1000); last = now2; if (!drag) { yaw += vel; vel *= .94; if (Math.abs(vel) < .002) yaw += dt * .6; } holder.rotation.y = yaw; m.root.rotation.z = Math.sin(now2 / 900) * .04; m.update(dt, .35); r.render(sc, cam); }; raf = requestAnimationFrame(loop);
  }
  grid(); void daypart; void SEASONS; return { close };
}

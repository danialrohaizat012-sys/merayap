// Catch your own bait: the cast net (Jala) mini-game and the yield tables used by the net and the trap (Bubu).
// Baits caught this way go into the same stock as the packs sold in the fishing shop, so they are a cheaper way to feed the rod.
const rnd = (a, b) => a + Math.random() * (b - a), pick = o => { let r = Math.random() * Object.values(o).reduce((a, b) => a + b, 0); for (const [k, v] of Object.entries(o)) if ((r -= v) < 0) return k; return Object.keys(o)[0]; };

/** What a net or trap can bring up in a zone. quality: 0 miss, 1 good, 2 perfect. ctx = { hour } */
export function baitYield(zone, quality, ctx) {
  const night = ctx && (ctx.hour >= 19 || ctx.hour < 5), n = quality === 2 ? Math.round(rnd(5, 7)) : quality === 1 ? Math.round(rnd(3, 4)) : Math.round(rnd(0, 1));
  const table = zone === 'Pantai' || zone === 'Laut Dalam' ? { udang: 5, sotong: night ? 5 : 2, anak: 2 } : zone === 'Sungai Kelantan' ? { anak: 6, udang: 4 } : { udang: 5.5, anak: 4.5 };
  const out = {}; for (let i = 0; i < n; i++) { const k = pick(table); out[k] = (out[k] || 0) + 1; } return out;
}
export const BAIT_LABEL = { udang: 'Udang', anak: 'Anak Ikan', sotong: 'Sotong Umpan', dedak: 'Dedak' };
export const fmtYield = y => { const e = Object.entries(y); return e.length ? e.map(([k, v]) => `+${v} ${BAIT_LABEL[k] || k}`).join(' · ') : 'Jala kosong. Cuba lagi.'; };

const CSS = `#jala{position:fixed;inset:0;z-index:96;background:radial-gradient(circle at 50% 35%,#1F5E88,#0B2238);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#FFF7E6;font-family:var(--body,system-ui);padding:20px;text-align:center}
#jala h2{margin:0;font:800 30px/1 var(--display,inherit)}#jala p{margin:0;max-width:300px;font:700 15px/1.4 var(--body);opacity:.9}
#jala .jbar{position:relative;width:min(320px,86vw);height:46px;border-radius:23px;background:#10304A;border:3px solid #FFC93C;overflow:hidden}
#jala .jz{position:absolute;top:0;bottom:0;background:rgba(80,220,130,.55);border-left:2px solid #5BE08A;border-right:2px solid #5BE08A}#jala .jzc{position:absolute;top:0;bottom:0;background:rgba(140,255,180,.55)}
#jala .jm{position:absolute;top:-2px;bottom:-2px;width:8px;border-radius:4px;background:#fff;box-shadow:0 0 10px #fff}
#jala .jnet{width:120px;height:120px;border-radius:50%;border:4px solid rgba(255,255,255,.7);background:repeating-radial-gradient(circle,transparent 0 10px,rgba(255,255,255,.3) 10px 11px);transform:scale(.3);opacity:0;transition:transform .8s cubic-bezier(.2,.8,.3,1),opacity .3s}
#jala .jnet.go{transform:scale(2.2);opacity:1}
#jala .jres{font:800 20px/1.4 var(--body);min-height:56px}`;

/** Cast-net mini-game. Returns a promise of { quality, yield }. */
export function playJala({ zone, ctx, T = x => x }) {
  return new Promise(res => {
    if (!document.getElementById('jalaCss')) { const st = document.createElement('style'); st.id = 'jalaCss'; st.textContent = CSS; document.head.appendChild(st); }
    const el = document.createElement('div'); el.id = 'jala'; document.body.appendChild(el);
    const zw = zone === 'Pantai' ? .17 : .22, zc = rnd(.25, .75);
    el.innerHTML = `<h2>${T('Tebar Jala')}</h2><p>${T('Ketik bila penanda berada dalam kawasan hijau. Tengah-tengah dapat paling banyak.')}</p><div class="jnet"></div><div class="jbar"><div class="jz" style="left:${(zc - zw / 2) * 100}%;width:${zw * 100}%"></div><div class="jzc" style="left:${(zc - zw * .17) * 100}%;width:${zw * .34 * 100}%"></div><div class="jm"></div></div><div class="jres">&nbsp;</div><button class="btn red" id="jgo">${T('Tebar!')}</button>`;
    const m = el.querySelector('.jm'), net = el.querySelector('.jnet'), out = el.querySelector('.jres'), go = el.querySelector('#jgo'); let t0 = performance.now(), raf = 0, done = false, pos = 0;
    const loop = now => { raf = requestAnimationFrame(loop); const ph = ((now - t0) / 1000) * (zone === 'Pantai' ? 1.25 : 1.0), p = ph % 2; pos = p < 1 ? p : 2 - p; m.style.left = `calc(${pos * 100}% - 4px)`; };
    raf = requestAnimationFrame(loop);
    const finish = y => { done = true; el.querySelector('#jgo').textContent = T('Tutup'); go.className = 'btn'; go.onclick = () => { el.remove(); res(y); }; };
    const throwNet = e => {
      e && e.preventDefault && e.preventDefault(); if (done) return; done = true; cancelAnimationFrame(raf);
      const d = Math.abs(pos - zc), q = d <= zw * .17 ? 2 : d <= zw / 2 ? 1 : 0, y = baitYield(zone, q, ctx && ctx());
      net.classList.add('go'); out.textContent = '';
      setTimeout(() => { out.textContent = (q === 2 ? T('Sempurna!') : q === 1 ? T('Bagus!') : T('Tersasar.')) + ' ' + (Object.keys(y).length ? Object.entries(y).map(([k, v]) => `+${v} ${T(BAIT_LABEL[k] || k)}`).join(' · ') : T('Jala kosong. Cuba lagi.')); finish({ quality: q, yield: y }); }, 850);
    };
    go.onclick = throwNet; el.addEventListener('pointerdown', e => { if (e.target === el) throwNet(e); });
  });
}

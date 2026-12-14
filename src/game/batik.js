// Bengkel Batik (Gelanggang Seni): a 2D wax-resist batik game, built to be light on phones.
// Flow: pick a motif -> trace it with hot wax (finger) -> dye bath 1 -> draw a border in wax -> dye bath 2 -> boil off the wax -> reveal.
// Wax keeps the cloth (or the first dye) underneath, exactly like real batik. Score = how well the motif was traced + a neat border.
// playBatik() -> Promise<{ done, score, stars, motif, c1, c2 }>.
import { t as T_ } from '../lib/i18n';
const W = 300, H = 400, CLOTH = '#EBDDB9', WAXC = '#FFFDF0';
const DYES = [['Indigo', '#27348B'], ['Merah', '#B22A38'], ['Hijau', '#23775A'], ['Kuning', '#E3A82A'], ['Ungu', '#7A3E9D']];

// --- motifs, in canvas coordinates (polylines; each is traced by the player)
const circle = (cx, cy, r, n = 28) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(i / n * 6.2832) * r, cy + Math.sin(i / n * 6.2832) * r]);
const petal = (cx, cy, a, len, wid) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI * 2, u = Math.cos(t) * len / 2 + len / 2, v = Math.sin(t) * wid / 2; pts.push([cx + Math.cos(a) * u - Math.sin(a) * v, cy + Math.sin(a) * u + Math.cos(a) * v]); } return pts; };
const MOTIFS = {
  rebung: {
    n: 'Pucuk Rebung', d: 'Tunas buluh, lambang hidup yang terus tumbuh',
    fact: 'Pucuk rebung ialah tunas buluh. Motif segi tiga ini terkenal dalam seni tenunan dan ukiran Melayu.',
    paths: () => [[[40, 330], [75, 120], [110, 330], [40, 330]], [[62, 330], [75, 220], [88, 330]], [[115, 330], [150, 90], [185, 330], [115, 330]], [[137, 330], [150, 200], [163, 330]], [[190, 330], [225, 120], [260, 330], [190, 330]], [[212, 330], [225, 220], [238, 330]]],
  },
  raya: {
    n: 'Bunga Raya', d: 'Bunga kebangsaan Malaysia',
    fact: 'Bunga raya ialah bunga kebangsaan Malaysia. Batik Pantai Timur terkenal dengan corak bunga besar dan warna cerah.',
    paths: () => [...[0, 1, 2, 3, 4].map(k => petal(150, 175, k * 1.2566 - 1.5708, 92, 64)), circle(150, 175, 13, 18), [[150, 270], [146, 330], [150, 370]], petal(150, 335, 0.5, 55, 22), petal(150, 335, 2.64, 55, 22)],
  },
  wau: {
    n: 'Wau Bulan', d: 'Layang-layang tradisi Kelantan',
    fact: 'Wau bulan ialah layang-layang tradisi Kelantan. Bahagian bawahnya berbentuk bulan sabit, dihias dengan daun dan sulur.',
    paths: () => { const up = [[150, 60], [200, 110], [175, 150], [125, 150], [100, 110], [150, 60]]; const moon = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (.08 + .84 * i / 24); moon.push([150 + Math.cos(a) * 90, 150 + Math.sin(a) * 78]); } for (let i = 24; i >= 0; i--) { const a = Math.PI * (.08 + .84 * i / 24); moon.push([150 + Math.cos(a) * 52, 150 + Math.sin(a) * 40]); } return [up, moon, [[150, 60], [150, 20]], [[150, 235], [140, 290], [160, 330], [150, 380]], petal(150, 110, 1.5708, 30, 16)]; },
  },
};

const sampleLine = (poly, step = 5) => { const out = []; for (let i = 0; i < poly.length - 1; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[i + 1], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / step)); for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]); } return out; };

export function playBatik() {
  return new Promise(resolve => {
    const T = T_;
    const root = document.createElement('div');
    root.style.cssText = 'position:fixed;inset:0;z-index:90;background:linear-gradient(#3B2414,#1F1209);color:#FFF7E6;font-family:var(--body,system-ui);display:flex;flex-direction:column;align-items:center;touch-action:none;overflow:hidden';
    root.innerHTML = `<style>
      .bk-top{width:100%;box-sizing:border-box;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 6px;display:flex;align-items:center;gap:10px}
      .bk-x{flex:none;width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,247,230,.4);background:rgba(255,255,255,.08);color:#FFF7E6;font:800 22px/1 var(--display,system-ui);cursor:pointer}
      .bk-title{font:800 20px/1.1 var(--display,system-ui);flex:1}
      .bk-msg{width:100%;box-sizing:border-box;padding:0 16px 8px;text-align:center;font:700 15px/1.35 var(--body,system-ui);color:#FFE7B8;min-height:42px}
      .bk-stage{position:relative;flex:1;min-height:0;width:100%;display:flex;align-items:safe center;justify-content:center;overflow:auto}
      .bk-cv{border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5);touch-action:none;background:${CLOTH}}
      .bk-bar{width:100%;box-sizing:border-box;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
      .bk-btn{border:0;border-radius:14px;padding:13px 20px;font:800 17px/1 var(--display,system-ui);background:#FFC93C;color:#2A1608;cursor:pointer;box-shadow:0 4px 0 #B8861B}
      .bk-btn.line{background:transparent;color:#FFF7E6;box-shadow:none;border:2px solid rgba(255,247,230,.4)}
      .bk-btn[disabled]{opacity:.4}
      .bk-sw{width:54px;height:54px;border-radius:50%;border:3px solid #FFF7E6;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.4)}
      .bk-sw[disabled]{opacity:.25}
      .bk-mo{display:flex;flex-direction:column;gap:10px;width:min(92%,360px)}
      .bk-mo button{display:flex;align-items:center;gap:12px;text-align:left;border:2px solid rgba(255,247,230,.25);background:rgba(255,247,230,.08);color:#FFF7E6;border-radius:16px;padding:12px 14px;cursor:pointer;font:800 18px/1.1 var(--display,system-ui)}
      .bk-mo small{display:block;font:600 13px/1.3 var(--body,system-ui);color:#E8D2A8;margin-top:3px}
      .bk-mo canvas{width:54px;height:72px;background:${CLOTH};border-radius:8px;flex:none}
      @media (orientation:landscape) and (max-height:520px){.bk-mo{flex-direction:row;width:min(94%,760px)}.bk-mo button{flex:1;flex-direction:column;text-align:center;padding:10px 8px;font-size:16px}.bk-mo canvas{width:44px;height:58px}}
      .bk-res{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;padding:0 20px 18px;background:linear-gradient(transparent 45%,rgba(20,10,4,.92));text-align:center}
      .bk-res h2{margin:0;font:800 34px/1 var(--display,system-ui);color:#FFC93C}
      .bk-res p{margin:0;font:600 14px/1.4 var(--body,system-ui);color:#FFF1D6;max-width:340px}
    </style>
    <div class="bk-top"><button class="bk-x" aria-label="Keluar">×</button><div class="bk-title">${T('Bengkel Batik')}</div></div>
    <div class="bk-msg"></div><div class="bk-stage"></div><div class="bk-bar"></div>`;
    document.body.append(root);
    const msg = root.querySelector('.bk-msg'), stage = root.querySelector('.bk-stage'), bar = root.querySelector('.bk-bar');
    let raf = 0, closed = false;
    const close = r => { if (closed) return; closed = true; cancelAnimationFrame(raf); root.remove(); resolve(r); };
    root.querySelector('.bk-x').onclick = () => close({ done: false });
    const btn = (txt, fn, cls = '') => { const b = document.createElement('button'); b.className = 'bk-btn ' + cls; b.textContent = T(txt); b.onclick = fn; bar.append(b); return b; };
    const say = t => { msg.textContent = T(t); };

    let motif = null, c1 = null, c2 = null;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const cv = mk(); cv.className = 'bk-cv'; const g = cv.getContext('2d');
    const M1 = mk(), M2 = mk(), m1 = M1.getContext('2d'), m2 = M2.getContext('2d'), TMP = mk(), tg = TMP.getContext('2d');
    const fit = () => { const sw = stage.clientWidth || 360, sh = stage.clientHeight || 520, k = Math.min(sw * .94 / W, sh * .98 / H); cv.style.width = Math.floor(W * k) + 'px'; cv.style.height = Math.floor(H * k) + 'px'; };
    window.addEventListener('resize', fit);
    const wax1 = [], wax2 = []; let guide = [], guideLines = [], waxFade = 1, dye1On = false, dye2On = false;

    // --- drawing the cloth: cloth colour, dye 1 everywhere except wax 1, dye 2 (multiplied) except wax 1 and wax 2
    function paint(showWax = true) {
      g.globalCompositeOperation = 'source-over'; g.fillStyle = CLOTH; g.fillRect(0, 0, W, H);
      // faint cloth weave
      g.fillStyle = 'rgba(120,90,40,.05)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
      if (dye1On && c1) { tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); tg.fillStyle = c1; tg.fillRect(0, 0, W, H); tg.globalCompositeOperation = 'destination-out'; tg.drawImage(M1, 0, 0); g.drawImage(TMP, 0, 0); }
      if (dye2On && c2) { tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); tg.fillStyle = c2; tg.fillRect(0, 0, W, H); tg.globalCompositeOperation = 'destination-out'; tg.drawImage(M1, 0, 0); tg.drawImage(M2, 0, 0); g.drawImage(TMP, 0, 0); }
      if (showWax && waxFade > 0) { g.globalAlpha = waxFade; g.drawImage(M1, 0, 0); g.drawImage(M2, 0, 0); g.globalAlpha = 1; }
    }
    // wax strokes live on the mask canvases (opaque cream with a darker rim so wax reads on the cloth)
    function stroke(ctx, a, b, w = 7) {
      ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(150,110,50,.55)'; ctx.lineWidth = w + 2.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = WAXC; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    const drawGuide = () => { paint(); g.save(); g.setLineDash([2, 8]); g.lineCap = 'round'; g.strokeStyle = 'rgba(120,70,30,.75)'; g.lineWidth = 3; guideLines.forEach(p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }); g.restore(); };
    const drawBorderGuide = () => { paint(); g.save(); g.setLineDash([2, 9]); g.strokeStyle = 'rgba(120,70,30,.7)'; g.lineWidth = 3; g.lineCap = 'round'; g.strokeRect(14, 14, W - 28, H - 28); g.restore(); };

    // --- pointer drawing
    let drawing = null, mode = 'none';
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    cv.onpointerdown = e => { if (mode !== 'wax1' && mode !== 'wax2') return; cv.setPointerCapture(e.pointerId); drawing = pos(e); const ctx = mode === 'wax1' ? m1 : m2, arr = mode === 'wax1' ? wax1 : wax2; stroke(ctx, drawing, drawing); arr.push(drawing); mode === 'wax1' ? drawGuide() : drawBorderGuide(); try { navigator.vibrate && navigator.vibrate(6); } catch (er) { /* no haptics */ } };
    cv.onpointermove = e => { if (!drawing) return; const p = pos(e), ctx = mode === 'wax1' ? m1 : m2, arr = mode === 'wax1' ? wax1 : wax2, d = Math.hypot(p[0] - drawing[0], p[1] - drawing[1]); if (d < 2) return; stroke(ctx, drawing, p); const n = Math.ceil(d / 3); for (let i = 1; i <= n; i++) arr.push([drawing[0] + (p[0] - drawing[0]) * i / n, drawing[1] + (p[1] - drawing[1]) * i / n]); drawing = p; mode === 'wax1' ? drawGuide() : drawBorderGuide(); };
    cv.onpointerup = cv.onpointercancel = () => { drawing = null; };

    // --- scoring
    const near = (pts, [x, y], r) => { const r2 = r * r; for (let i = 0; i < pts.length; i++) { const dx = pts[i][0] - x, dy = pts[i][1] - y; if (dx * dx + dy * dy <= r2) return true; } return false; };
    const coverage = () => guide.length ? guide.filter(p => near(wax1, p, 11)).length / guide.length : 0;
    const precision = () => { if (!wax1.length) return 0; const s = wax1.filter((_, i) => i % 3 === 0); return s.filter(p => near(guide, p, 14)).length / s.length; };
    const borderScore = () => { const edge = ([x, y]) => Math.min(x, W - x, y, H - y) < 34 && Math.min(x, W - x, y, H - y) > 4; const n = wax2.filter(edge).length; return Math.min(1, n / 260); };

    // --- screens
    const clearBar = () => { bar.innerHTML = ''; };
    function screenPick() {
      mode = 'none'; clearBar(); say('Pilih satu corak untuk dilukis dengan lilin'); stage.innerHTML = '';
      const list = document.createElement('div'); list.className = 'bk-mo';
      Object.entries(MOTIFS).forEach(([id, m]) => {
        const b = document.createElement('button'); const pv = document.createElement('canvas'); pv.width = 54; pv.height = 72; b.append(pv);
        const x = pv.getContext('2d'); x.strokeStyle = '#7A4A22'; x.lineWidth = 1.6; x.lineJoin = x.lineCap = 'round'; m.paths().forEach(p => { x.beginPath(); p.forEach(([px, py], i) => { const X = px * 54 / W, Y = py * 72 / H; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); });
        const tx = document.createElement('div'); tx.innerHTML = `${T(m.n)}<small>${T(m.d)}</small>`; b.append(tx); b.onclick = () => { motif = id; screenWax1(); }; list.append(b);
      });
      stage.append(list);
    }
    function screenWax1() {
      const m = MOTIFS[motif]; guideLines = m.paths(); guide = guideLines.flatMap(p => sampleLine(p, 5)); wax1.length = 0; m1.clearRect(0, 0, W, H);
      stage.innerHTML = ''; stage.append(cv); fit(); dye1On = dye2On = false; waxFade = 1; mode = 'wax1'; drawGuide();
      say('Lukis lilin mengikut titik-titik corak. Garisan kemas = markah tinggi.'); clearBar();
      const done = btn('Siap lilin', () => { if (coverage() < .25) { say('Lukis lebih banyak lagi dahulu, ikut corak tadi.'); return; } screenDye(1); });
      btn('Padam semula', () => { wax1.length = 0; m1.clearRect(0, 0, W, H); drawGuide(); }, 'line'); void done;
    }
    function screenDye(n) {
      mode = 'none'; clearBar(); say(n === 1 ? 'Celup ke dalam warna pertama. Kawasan berlilin kekal cerah.' : 'Celup ke dalam warna kedua. Ia bercampur dengan warna pertama.');
      paint(); const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;justify-content:center;width:100%;flex-wrap:wrap'; bar.append(row);
      DYES.forEach(([nm, col]) => { const s = document.createElement('button'); s.className = 'bk-sw'; s.style.background = col; s.setAttribute('aria-label', nm); if (n === 2 && col === c1) s.disabled = true; s.onclick = () => dip(n, col); row.append(s); });
    }
    function dip(n, col) {
      clearBar(); say('Mencelup…'); if (n === 1) { c1 = col; dye1On = true; } else { c2 = col; dye2On = true; }
      let t = 0; const tick = () => { t += .05; const k = Math.min(1, t); paint(); g.fillStyle = `rgba(255,255,255,${(1 - k) * .0})`; if (k < 1) raf = requestAnimationFrame(tick); else { paint(); if (n === 1) screenWax2(); else screenBoil(); } }; waxHold(); raf = requestAnimationFrame(tick);
    }
    const waxHold = () => { waxFade = 1; };
    function screenWax2() {
      wax2.length = 0; m2.clearRect(0, 0, W, H); mode = 'wax2'; drawBorderGuide(); clearBar();
      say('Lapisan kedua: lukis lilin sepanjang tepi kain. Ia akan kekal warna pertama.');
      btn('Siap lilin', () => { if (borderScore() < .15) { say('Lukis lilin di sepanjang tepi kain dahulu.'); return; } screenDye(2); });
      btn('Langkau', () => { screenDye(2); }, 'line');
    }
    function screenBoil() {
      mode = 'none'; clearBar(); say('Merebus kain untuk buang lilin…'); let t = 0;
      const tick = () => { t += .02; waxFade = Math.max(0, 1 - t); paint(); if (t < 1) raf = requestAnimationFrame(tick); else { waxFade = 0; paint(false); screenResult(); } }; raf = requestAnimationFrame(tick);
    }
    function screenResult() {
      const cov = coverage(), pre = precision(), bor = borderScore(), score = Math.round(100 * (.55 * cov + .3 * pre + .15 * bor)), stars = score >= 78 ? 3 : score >= 52 ? 2 : 1;
      const m = MOTIFS[motif]; clearBar(); say(''); const res = document.createElement('div'); res.className = 'bk-res';
      res.innerHTML = `<h2>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</h2><div style="font:800 18px var(--display,system-ui)">${T(m.n)} · ${score}/100</div><p>${T(m.fact)}</p>`;
      const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;margin-top:6px'; const a = document.createElement('button'); a.className = 'bk-btn'; a.textContent = T('Simpan kain'); a.onclick = () => close({ done: true, score, stars, motif, c1, c2 });
      const b = document.createElement('button'); b.className = 'bk-btn line'; b.textContent = T('Buat semula'); b.onclick = () => { res.remove(); screenPick(); };
      row.append(a, b); res.append(row); stage.append(res);
    }
    screenPick();
  });
}

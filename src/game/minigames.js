// Story quest minigames (2D, light on phones). playMini(kind) resolves { win, bonus } when the player finishes or quits.
import { sfx } from './sfx.js';
//   pasar: tap the groceries Mek Nab ordered as they slide past      sapu: sweep leaves into the bin with your finger
//   litar: rotate wire tiles so power reaches every lamp              talam: serve the right dish to each guest before they lose patience
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} try { Array.isArray(p) ? (p.length > 2 ? sfx.stamp() : sfx.slip()) : (p >= 20 ? sfx.coin() : sfx.tick(p)); } catch (e) {} };

const CSS = `
#mgame{position:fixed;inset:0;z-index:60;background:linear-gradient(#1B2250,#0A1030);color:#FFF7E6;font-family:"Baloo 2",system-ui,sans-serif;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#mgame .mg-top{display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 8px}
#mgame .mg-x{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#FFF7E6;font:800 22px/1 sans-serif;cursor:pointer}
#mgame .mg-title{font-weight:800;font-size:20px;flex:1}
#mgame .mg-hud{font-weight:800;font-size:19px;display:flex;gap:12px;align-items:center}
#mgame .mg-stage{position:relative;flex:1;min-height:0;overflow:hidden}
#mgame canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#mgame .mg-card{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,16,48,.86);padding:20px;z-index:5}
#mgame .mg-card>div{background:#FFF8EA;color:#302539;border-radius:24px;padding:22px 20px;width:min(92vw,360px);text-align:center}
#mgame .mg-card h2{margin:0 0 6px;font:800 30px/1.1 "Baloo 2",sans-serif}
#mgame .mg-card p{margin:6px 0 10px;font-size:17px;line-height:1.35}
#mgame .mg-card .btn{width:100%;margin-top:8px}
#mgame .mg-order{display:flex;gap:14px;justify-content:center;font-size:22px;font-weight:800;padding:4px 12px;flex-wrap:wrap}
#mgame .mg-order b{background:rgba(255,255,255,.12);border-radius:14px;padding:4px 12px}
#mgame .mg-order b.ok{background:#2E9D5B}
#mgame .it{position:absolute;width:64px;height:64px;border-radius:18px;border:0;background:rgba(255,247,230,.95);font-size:38px;line-height:64px;text-align:center;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.25);padding:0}
#mgame .lane{position:absolute;left:0;right:0;height:78px;background:rgba(255,255,255,.06);border-top:3px solid rgba(255,255,255,.1);border-bottom:3px solid rgba(255,255,255,.1)}
#mgame .tbl{position:absolute;width:44%;height:36%;border-radius:20px;background:#7A4B2A;box-shadow:0 6px 0 #4F2E18;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;font-size:34px}
#mgame .tbl .pat{width:70%;height:9px;border-radius:6px;background:rgba(0,0,0,.35);overflow:hidden}
#mgame .tbl .pat i{display:block;height:100%;background:#4ADE80;width:100%}
#mgame .tbl.empty{opacity:.35}
#mgame .dishes{position:absolute;left:0;right:0;bottom:0;display:flex;gap:10px;justify-content:center;padding:12px;background:rgba(0,0,0,.25)}
#mgame .dishes button{width:72px;height:72px;border-radius:20px;border:4px solid transparent;background:#FFF7E6;font-size:40px;cursor:pointer;padding:0}
#mgame .dishes button.sel{border-color:#FFC93C;transform:translateY(-8px)}
#mgame .sbins{position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;justify-content:center;padding:10px;background:rgba(0,0,0,.28)}
#mgame .sbins button{flex:1;max-width:120px;min-height:84px;border-radius:18px;border:0;background:#FFF7E6;color:#302539;font:800 15px/1.1 "Baloo 2",sans-serif;cursor:pointer;padding:6px 4px;box-shadow:0 5px 0 rgba(0,0,0,.3)}
#mgame .sbins button b{display:block;font-size:34px;line-height:1.1}
#mgame .scard{position:absolute;left:50%;width:min(76vw,260px);margin-left:calc(min(76vw,260px)/-2);padding:12px;border-radius:20px;background:#FFC93C;color:#302539;text-align:center;font:800 22px/1.15 "Baloo 2",sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.28)}
#mgame .scard b{display:block;font-size:44px}
#mgame .mg-hint{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:3;border:0;border-radius:999px;padding:10px 20px;background:#FFC93C;color:#302539;font:800 17px/1 "Baloo 2",sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.28);cursor:pointer}#mgame .mg-hint.on{background:#FFF7E6}
#mgame .pz{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;padding:6px 10px calc(env(safe-area-inset-bottom,0px) + 10px);box-sizing:border-box}
#mgame .pz-list{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:rgba(255,255,255,.1);border-radius:14px;padding:8px 10px}#mgame .pz-h{font:800 12px "Baloo 2",sans-serif;opacity:.75;width:100%}
#mgame .pz-list b{background:#FFF7E6;color:#302539;border-radius:12px;padding:4px 10px;font:800 18px "Baloo 2",sans-serif}#mgame .pz-list b small{font-size:12px;opacity:.7}#mgame .pz-list b.ok{background:#4ADE80}#mgame .pz-list b.bad{background:#FF9A94}
#mgame .pz-tabs{display:flex;gap:6px}#mgame .pz-tabs button{flex:1;border:0;border-radius:12px;padding:9px 4px;background:rgba(255,255,255,.12);color:#FFF7E6;font:800 13px/1.1 "Baloo 2",sans-serif;cursor:pointer}#mgame .pz-tabs button.on{background:#FFC93C;color:#302539}#mgame .pz-tabs .pz-hag{flex:0 0 auto;background:#7A4B2A}#mgame .pz-tabs .pz-hag:disabled{opacity:.55}
#mgame .pz-shelf{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-content:start;overflow:auto}
#mgame .pz-card{position:relative;border:0;border-radius:16px;background:#FFF7E6;color:#302539;padding:8px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}#mgame .pz-card .e{font-size:38px;line-height:1.1}#mgame .pz-card .n{font:700 12px/1.1 "Baloo 2",sans-serif}#mgame .pz-card .p{font:800 16px "Baloo 2",sans-serif;color:#B4361F}
#mgame .pz-card.wilt{background:#CFC8B8;filter:saturate(.45)}#mgame .pz-card.wilt .e{opacity:.7}#mgame .pz-card i{position:absolute;top:4px;left:4px;font:800 10px "Baloo 2",sans-serif;font-style:normal;background:#6B5B45;color:#fff;border-radius:8px;padding:1px 6px}#mgame .pz-card u{position:absolute;top:-6px;right:-4px;background:#E03E36;color:#fff;border-radius:50%;width:22px;height:22px;line-height:22px;text-decoration:none;font:800 13px "Baloo 2",sans-serif}
#mgame .pz-bot{background:rgba(0,0,0,.25);border-radius:16px;padding:8px}#mgame .pz-bk{display:flex;gap:4px;flex-wrap:wrap;min-height:40px;align-items:center}#mgame .pz-bk button{border:0;background:rgba(255,255,255,.14);border-radius:10px;font-size:24px;padding:2px 6px;cursor:pointer}#mgame .pz-bk small{opacity:.7;font-size:13px}
#mgame .pz-row{display:flex;gap:10px;align-items:center;margin-top:6px}#mgame .pz-tot{flex:1;font:800 20px "Baloo 2",sans-serif}#mgame .pz-tot.over{color:#FF8A80}#mgame .pz-pay{width:auto!important;margin:0!important;padding:0 26px;min-height:46px}
#mgame .pz-note{position:absolute;left:12px;right:12px;top:40%;z-index:6;background:#E03E36;color:#fff;border-radius:16px;padding:12px;text-align:center;font:800 17px "Baloo 2",sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.3)}#mgame .pz-note.ok{background:#2E9D5B}
#mgame .pz-hg{position:absolute;inset:0;z-index:5;background:rgba(10,16,48,.88);display:flex;align-items:center;justify-content:center;padding:20px}#mgame .pz-hg>div{background:#FFF8EA;color:#302539;border-radius:24px;padding:20px;width:min(92vw,360px);text-align:center}#mgame .pz-hg b{font:800 26px "Baloo 2",sans-serif}#mgame .pz-hg p{margin:4px 0 14px;font-size:15px}
#mgame .pz-bar{position:relative;height:30px;border-radius:15px;background:#E85C4A;margin:10px 0 14px;overflow:hidden}#mgame .pz-bar i{position:absolute;top:0;bottom:0}#mgame .pz-bar .g{left:41%;width:18%;background:#3DBE6A}#mgame .pz-bar .y.l{left:28%;width:13%;background:#F2C23C}#mgame .pz-bar .y.r{left:59%;width:13%;background:#F2C23C}#mgame .pz-bar em{position:absolute;top:-2px;bottom:-2px;width:8px;margin-left:-4px;background:#302539;border-radius:4px}
#mgame .sp-tiup{position:absolute;right:14px;top:60px;z-index:4;border:0;border-radius:999px;padding:12px 20px;background:#FFC93C;color:#302539;font:800 20px "Baloo 2",sans-serif;box-shadow:0 5px 0 rgba(0,0,0,.3);animation:mgpulse .6s infinite alternate}@keyframes mgpulse{to{transform:scale(1.08)}}
#mgame .ls,#mgame .um{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:8px 14px calc(env(safe-area-inset-bottom,0px) + 14px);box-sizing:border-box;overflow:auto}#mgame .ls canvas{position:absolute;inset:0;width:100%;height:100%}
#mgame .ls-top{display:flex;justify-content:space-between;font:800 15px "Baloo 2",sans-serif;opacity:.85}#mgame .ls-sign{width:min(52vw,200px);margin:4px auto;filter:drop-shadow(0 6px 8px rgba(0,0,0,.4))}#mgame .ls-q{text-align:center;font:800 18px/1.3 "Baloo 2",sans-serif}#mgame .ls-q.big{font-size:22px;margin:14px 0 6px}
#mgame .ls-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}#mgame .ls-bar i{display:block;height:100%;width:100%;background:#FFC93C}#mgame .ls .lqo{width:100%;margin:auto 0 0}
#mgame .ls-gate{margin:auto;background:#FFF8EA;color:#302539;border-radius:24px;padding:22px;width:min(92vw,360px);text-align:center}#mgame .ls-gate b{font:800 26px "Baloo 2",sans-serif}#mgame .ls-gate p{font-size:16px;line-height:1.35}#mgame .ls-gate .btn{width:100%}
#mgame .ls-msg{position:absolute;left:14px;right:14px;top:44px;text-align:center;background:#E03E36;color:#fff;border-radius:14px;padding:8px;font:800 17px "Baloo 2",sans-serif;opacity:0;transition:opacity .2s;pointer-events:none}#mgame .ls-msg.on{opacity:1}#mgame .ls-msg.ok{background:#2E9D5B}
#mgame .um-rules{background:rgba(255,255,255,.1);border-radius:14px;padding:8px 12px}#mgame .um-rules span{font:800 11px "Baloo 2",sans-serif;opacity:.7;letter-spacing:.08em}#mgame .um-rules p{margin:2px 0;font:700 14px/1.3 "Baloo 2",sans-serif}#mgame .um-rules p.new{color:#FFC93C;animation:mgpulse .5s 4 alternate}
#mgame .um-st{font:800 17px "Baloo 2",sans-serif}#mgame .um-st .face{font-size:30px;vertical-align:middle;margin-right:6px}#mgame .um-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}#mgame .um-bar i{display:block;height:100%;width:100%;background:#4ADE80}
#mgame .um-docs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;flex:1}#mgame .doc{background:#FFF7E6;color:#302539;border-radius:12px;padding:8px 6px;font:700 11px/1.2 "Baloo 2",sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.25)}#mgame .doc b{display:block;font:800 11px "Baloo 2",sans-serif;color:#1F6E5A;border-bottom:2px solid #1F6E5A;margin-bottom:4px}#mgame .doc small{display:block;opacity:.6;font-size:9px;margin-top:4px}#mgame .doc p{margin:0;font:800 13px/1.15 "Baloo 2",sans-serif;word-break:break-word}
#mgame .um-btns{display:flex;gap:10px}#mgame .um-btns .btn{flex:1;min-height:56px;font-size:20px;margin:0}#mgame .um-no{background:#E03E36;color:#fff}#mgame .um-yes{background:#2E9D5B;color:#fff}#mgame .um-fb{min-height:24px;text-align:center;font:800 16px "Baloo 2",sans-serif}#mgame .um-fb.good{color:#6EE7A0}#mgame .um-fb.bad{color:#FF9A94}
#mgame .shake{animation:mgshake .3s}
@keyframes mgshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
`;

const GAMES = {
  pasar: {
    // Shopping run, in the spirit of Cart Life / order-queue games: a list, a tight budget, three stalls, wilted bargains to avoid, haggling with a timing bar.
    title: 'Pasar Siti Khadijah', intro: 'Mek Nab bagi senarai beli-belah dan duit terhad. Cari barang SEGAR di tiga gerai. Barang lembik murah tapi Mek Nab tak mahu. Tawar harga kalau berani, lepas tu tekan Bayar!', time: 75, lives: 3,
    start(ctx) {
      const { stage, hud, win, lose } = ctx;
      const STALL = {
        sayur: { n: 'Gerai Sayur', ic: '🥬', it: [['🥬', 'Bayam', 2], ['🥒', 'Timun', 3], ['🍆', 'Terung', 4], ['🥦', 'Brokoli', 5], ['🥕', 'Lobak', 3], ['🌽', 'Jagung', 4]] },
        rempah: { n: 'Gerai Rempah', ic: '🌶️', it: [['🌶️', 'Cili', 2], ['🧅', 'Bawang', 3], ['🧄', 'Bawang putih', 3], ['🫚', 'Halia', 4], ['🍋', 'Limau', 2], ['🥥', 'Kelapa', 5]] },
        ikan: { n: 'Gerai Ikan', ic: '🐟', it: [['🐟', 'Ikan kembung', 6], ['🦐', 'Udang', 9], ['🦑', 'Sotong', 8], ['🐠', 'Ikan selar', 5], ['🦀', 'Ketam', 10], ['🍤', 'Udang kering', 4]] },
      };
      const keys = ['sayur', 'rempah', 'ikan'], RM = v => 'RM' + (Math.round(v * 2) / 2).toString().replace(/\.0$/, '');
      // shelves: every card has a fixed freshness; the wanted ones are always fresh somewhere
      const shelf = {}; keys.forEach(k => { shelf[k] = STALL[k].it.map(([e, n, pr]) => ({ e, n, pr, fresh: Math.random() > .34, k })); });
      const list = []; const picks = []; keys.forEach(k => { const c = pick(shelf[k].map((x, i) => i)); picks.push([k, c]); });
      while (picks.length < 4) { const k = pick(keys), c = (Math.random() * 6) | 0; if (!picks.some(q => q[0] === k && q[1] === c)) picks.push([k, c]); }
      picks.forEach(([k, c]) => { const card = shelf[k][c]; card.fresh = true; list.push({ card, qty: 1 + (Math.random() < .45 ? 1 : 0), got: 0 }); });
      const total0 = list.reduce((a, l) => a + l.card.pr * l.qty, 0), budget = Math.ceil(total0 * 1.12) + 1;
      const mod = { sayur: 1, rempah: 1, ikan: 1 }, hag = {}; let tab = 'sayur', basket = [], lives = 3, left = 75, dead = false, mistakes = 0, bar = null;
      const price = c => Math.max(1, Math.round(c.pr * mod[c.k] * (c.fresh ? 1 : .6) * 2) / 2);
      const root = document.createElement('div'); root.className = 'pz'; stage.append(root);
      root.innerHTML = '<div class="pz-list"></div><div class="pz-tabs"></div><div class="pz-shelf"></div><div class="pz-bot"><div class="pz-bk"></div><div class="pz-row"><b class="pz-tot"></b><button class="btn red pz-pay">Bayar</button></div></div>';
      const $l = root.querySelector('.pz-list'), $t = root.querySelector('.pz-tabs'), $s = root.querySelector('.pz-shelf'), $b = root.querySelector('.pz-bk'), $tot = root.querySelector('.pz-tot');
      const totalNow = () => basket.reduce((a, x) => a + x.p, 0);
      const have = (card) => basket.filter(x => x.card === card && card.fresh).length;
      const paint = () => {
        $l.innerHTML = '<span class="pz-h">Senarai Mek Nab</span>' + list.map(l => { const g = have(l.card); return `<b class="${g === l.qty ? 'ok' : g > l.qty ? 'bad' : ''}">${l.qty}× ${l.card.e} <small>${g}/${l.qty}</small></b>`; }).join('');
        $t.innerHTML = keys.map(k => `<button class="${k === tab ? 'on' : ''}" data-k="${k}">${STALL[k].ic} ${STALL[k].n}</button>`).join('') + `<button class="pz-hag" ${hag[tab] ? 'disabled' : ''}>🗣 Tawar${hag[tab] ? ' · ' + hag[tab] : ''}</button>`;
        $s.innerHTML = shelf[tab].map((c, i) => { const n = basket.filter(x => x.card === c).length; return `<button class="pz-card ${c.fresh ? '' : 'wilt'}" data-i="${i}"><span class="e">${c.e}</span><span class="n">${c.n}</span><span class="p">${RM(price(c))}</span>${c.fresh ? '' : '<i>Lembik</i>'}${n ? `<u>${n}</u>` : ''}</button>`; }).join('');
        $b.innerHTML = basket.length ? basket.map((x, i) => `<button data-b="${i}">${x.card.e}</button>`).join('') : '<small>Bakul kosong. Ketik barang untuk beli. Ketik bakul untuk buang.</small>';
        const over = totalNow() > budget; $tot.className = 'pz-tot' + (over ? ' over' : ''); $tot.textContent = RM(totalNow()) + ' / ' + RM(budget);
        hud.textContent = '❤'.repeat(lives) + ' · ' + Math.ceil(Math.max(0, left)) + 's';
      };
      $t.onclick = e => { const b = e.target.closest('button'); if (!b || dead || bar) return; if (b.dataset.k) { tab = b.dataset.k; paint(); buzz(8); } else if (b.classList.contains('pz-hag') && !hag[tab]) startHaggle(); };
      $s.onclick = e => { const b = e.target.closest('.pz-card'); if (!b || dead || bar) return; const c = shelf[tab][+b.dataset.i]; basket.push({ card: c, p: price(c) }); buzz(20); paint(); };
      $b.onclick = e => { const b = e.target.closest('button'); if (!b || dead || bar) return; basket.splice(+b.dataset.b, 1); buzz(8); paint(); };
      const note = (txt, ok) => { const n = document.createElement('div'); n.className = 'pz-note' + (ok ? ' ok' : ''); n.textContent = txt; root.append(n); setTimeout(() => n.remove(), 1800); };
      function startHaggle() {
        const o = document.createElement('div'); o.className = 'pz-hg'; o.innerHTML = '<div><b>Tawar harga!</b><p>Tekan Tawar! bila penanda dalam kawasan hijau.</p><div class="pz-bar"><i class="g"></i><i class="y l"></i><i class="y r"></i><em></em></div><button class="btn red">Tawar!</button></div>'; root.append(o);
        bar = { o, t: 0, sp: 1.25 + Math.random() * .5 }; const k = tab; const em = o.querySelector('em');
        bar.upd = dt => { bar.t += dt * bar.sp; const x = (Math.sin(bar.t * Math.PI * 1.1) + 1) / 2; bar.x = x; em.style.left = (x * 100) + '%'; };
        o.querySelector('button').onclick = () => {
          const d = Math.abs(bar.x - .5), res = d < .09 ? 'great' : d < .22 ? 'ok' : 'bad'; mod[k] = res === 'great' ? .7 : res === 'ok' ? .88 : 1.2; hag[k] = res === 'great' ? '−30%' : res === 'ok' ? '−12%' : '+20%';
          buzz(res === 'bad' ? [60, 40, 60] : 24); note(res === 'great' ? 'Pak Cik: Okey, murah sikit!' : res === 'ok' ? 'Pak Cik: Boleh la, kurang sikit.' : 'Pak Cik: Mahal naik pula!', res !== 'bad'); o.remove(); bar = null; paint();
        };
      }
      root.querySelector('.pz-pay').onclick = () => {
        if (dead || bar) return; const wrong = basket.some(x => !x.card.fresh) || basket.some(x => !list.some(l => l.card === x.card)) || list.some(l => have(l.card) > l.qty), missing = list.some(l => have(l.card) < l.qty);
        if (missing) { note('Belum cukup. Tengok senarai Mek Nab.', false); buzz([30, 30]); return; }
        if (wrong) { mistakes++; lives--; buzz([60, 40, 60]); note(basket.some(x => !x.card.fresh) ? 'Mek Nab: Eh, ni lembik! Buang.' : 'Mek Nab: Eh, ni bukan yang aku minta!', false); if (lives <= 0) { dead = true; lose('Mek Nab marah. Cuba lagi!'); } paint(); return; }
        if (totalNow() > budget) { note('Duit tak cukup! Tawar atau buang sesuatu.', false); buzz([30, 30]); return; }
        dead = true; win(mistakes === 0 && budget - totalNow() >= 2 && left > 15 ? 35 : 0);
      };
      paint();
      return { loop(dt) { if (dead) return; if (bar) { bar.upd(dt); return; } left -= dt; if (left <= 0) { dead = true; lose('Masa habis. Mek Nab dah menunggu!'); return; } hud.textContent = '❤'.repeat(lives) + ' · ' + Math.ceil(Math.max(0, left)) + 's'; }, stop() { dead = true; } };
    },
  },

  sapu: {
    // Yard-clean sweep in the spirit of Yard Sweep / Leaf Cleanup Simulator: sort leaves from litter, telegraphed wind gusts, blower power-up, 3 rounds.
    title: 'Halaman Masjid Muhammadi', intro: 'Halaman masjid kotor! Gosok jari untuk sapu DAUN ke tong hijau. SAMPAH (tin, plastik) tak boleh disapu: seret ke tong sampah. Awas angin! Sapu cepat berturut-turut untuk dapat Tiup. 3 pusingan.', time: 95,
    start(ctx) {
      const { stage, hud, win, lose } = ctx; const cv = document.createElement('canvas'); stage.append(cv); const c = cv.getContext('2d');
      const ROUNDS = [{ lv: 20, lt: 2, gap: 8 }, { lv: 28, lt: 3, gap: 6.5 }, { lv: 36, lt: 4, gap: 5.2 }];
      let W = 0, H = 0, dead = false, left = 95, round = 0, wind = 6, gust = 0, gustDir = 1, banner = 0, bannerTxt = '', extra = 0, meter = 0, comboT = 0, tiup = 0;
      const fit = () => { W = cv.width = stage.clientWidth; H = cv.height = stage.clientHeight; }; fit();
      const leaves = [], litter = [], cols = ['#C98A2B', '#E0A63A', '#8A5A1E', '#6FA33A', '#D8642E'], emo = ['🥫', '🛍️', '🧃', '🍾', '📦'];
      const mk = (x, y) => leaves.push({ x, y, vx: 0, vy: 0, a: rnd(0, 6.28), s: rnd(11, 17), c: pick(cols), in: false, pop: 0 });
      const leafBin = () => ({ x: W - 128, y: H - 86, w: 116, h: 74 }), trashBin = () => ({ x: 12, y: H - 86, w: 100, h: 74 });
      const startRound = () => { const R = ROUNDS[round]; extra = 0; leaves.length = 0; litter.length = 0; for (let i = 0; i < R.lv; i++) mk(rnd(30, W - 30), rnd(70, H * .66)); for (let i = 0; i < R.lt; i++) litter.push({ x: rnd(50, W - 50), y: rnd(90, H * .6), e: pick(emo), in: false, pop: 0, drag: false }); wind = R.gap; banner = 1.4; bannerTxt = 'Pusingan ' + (round + 1) + '/3'; };
      startRound();
      const bt = document.createElement('button'); bt.className = 'sp-tiup'; bt.hidden = true; bt.textContent = '💨 Tiup!'; stage.append(bt);
      bt.onclick = () => { if (meter < 5 || dead) return; meter = 0; tiup = .9; buzz([20, 30, 40]); };
      let ptr = null, pv = { x: 0, y: 0 }, grab = null;
      const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptr = pos(e); pv = { x: 0, y: 0 }; grab = null; for (const t of litter) if (!t.in && Math.hypot(t.x - ptr.x, t.y - ptr.y) < 40) { grab = t; t.drag = true; buzz(10); break; } };
      cv.onpointermove = e => { if (!ptr) return; const p = pos(e); pv = { x: p.x - ptr.x, y: p.y - ptr.y }; ptr = p; if (grab) { grab.x = p.x; grab.y = p.y; } };
      cv.onpointerup = cv.onpointercancel = () => { if (grab) { grab.drag = false; const t = trashBin(); if (grab.x > t.x && grab.x < t.x + t.w && grab.y > t.y - 10 && grab.y < t.y + t.h) { grab.in = true; buzz(20); } grab = null; } ptr = null; pv = { x: 0, y: 0 }; };
      const loop = dt => {
        if (dead) return; left -= dt; fit(); if (banner > 0) banner -= dt; comboT -= dt; if (comboT <= 0 && meter > 0) meter = Math.max(0, meter - dt * .6);
        const lb = leafBin(), tb = trashBin(), R = ROUNDS[round];
        wind -= dt; if (wind <= 1.4 && gust <= 0) { gust = 1.4; gustDir = Math.random() < .5 ? -1 : 1; }
        if (gust > 0) { gust -= dt; if (gust <= 0) { wind = R.gap; leaves.forEach(l => { if (!l.in) { l.vx += gustDir * rnd(150, 230); l.vy += rnd(-70, 70); } }); if (extra < 6) { for (let i = 0; i < 2; i++) { mk(gustDir > 0 ? rnd(10, 60) : W - rnd(10, 60), rnd(80, H * .5)); extra++; } } } }
        if (tiup > 0) { tiup -= dt; for (const l of leaves) if (!l.in) { const dx = lb.x + lb.w / 2 - l.x, dy = lb.y - l.y; const d = Math.hypot(dx, dy) || 1; l.vx += dx / d * 900 * dt; l.vy += dy / d * 900 * dt; } }
        for (const l of leaves) {
          if (l.in) { l.pop += dt; continue; }
          if (ptr && !grab) { const dx = l.x - ptr.x, dy = l.y - ptr.y, d = Math.hypot(dx, dy); if (d < 52) { const f = (1 - d / 52); l.vx += pv.x * 14 * f + (dx / (d || 1)) * 140 * f; l.vy += pv.y * 14 * f + (dy / (d || 1)) * 140 * f; l.a += f * .3; } }
          l.x += l.vx * dt; l.y += l.vy * dt; const fr = Math.pow(.04, dt); l.vx *= fr; l.vy *= fr;
          if (l.x < 8) { l.x = 8; l.vx = Math.abs(l.vx) * .5; } if (l.x > W - 8) { l.x = W - 8; l.vx = -Math.abs(l.vx) * .5; } if (l.y < 8) { l.y = 8; l.vy = Math.abs(l.vy) * .5; } if (l.y > H - 8) { l.y = H - 8; l.vy = -Math.abs(l.vy) * .5; }
          if (l.x > tb.x && l.x < tb.x + tb.w && l.y > tb.y && l.y < tb.y + tb.h) { l.y = tb.y - 6; l.vy = -Math.abs(l.vy) * .6 - 40; } // the litter bin does not take leaves
          if (l.x > lb.x && l.x < lb.x + lb.w && l.y > lb.y && l.y < lb.y + lb.h) { l.in = true; buzz(12); if (comboT > 0) meter = Math.min(5, meter + 1); else meter = Math.max(meter, 1); comboT = 1.6; }
        }
        for (const t of litter) if (t.in) t.pop += dt;
        const leavesLeft = leaves.filter(l => !l.in).length, litterLeft = litter.filter(t => !t.in).length;
        if (!leavesLeft && !litterLeft && banner <= 0) { round++; if (round >= ROUNDS.length) { dead = true; win(left > 25 ? 30 : 0); return; } startRound(); }
        bt.hidden = meter < 5;
        // draw
        c.clearRect(0, 0, W, H); c.fillStyle = '#C9B98A'; c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < H; y += 46) for (let x = (y / 46 % 2) * 23; x < W; x += 46) c.fillRect(x, y, 22, 22);
        c.fillStyle = '#2F7D4F'; c.fillRect(lb.x, lb.y, lb.w, lb.h); c.fillStyle = '#4FA574'; c.fillRect(lb.x - 6, lb.y - 8, lb.w + 12, 14); c.fillStyle = '#FFF7E6'; c.font = '800 17px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText('TONG DAUN', lb.x + lb.w / 2, lb.y + 44);
        c.fillStyle = '#4F5B74'; c.fillRect(tb.x, tb.y, tb.w, tb.h); c.fillStyle = '#7C89A6'; c.fillRect(tb.x - 6, tb.y - 8, tb.w + 12, 14); c.fillStyle = '#FFF7E6'; c.fillText('SAMPAH', tb.x + tb.w / 2, tb.y + 44);
        for (const l of leaves) { if (l.in && l.pop > .4) continue; c.save(); c.translate(l.x, l.in ? lb.y + 6 - l.pop * 30 : l.y); c.rotate(l.a); c.globalAlpha = l.in ? Math.max(0, 1 - l.pop * 2.4) : 1; c.fillStyle = l.c; c.beginPath(); c.ellipse(0, 0, l.s, l.s * .5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(-l.s, 0); c.lineTo(l.s, 0); c.stroke(); c.restore(); }
        c.font = '30px sans-serif'; c.textBaseline = 'middle'; for (const t of litter) { if (t.in && t.pop > .4) continue; c.globalAlpha = t.in ? Math.max(0, 1 - t.pop * 2.4) : 1; if (t.drag) { c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(t.x, t.y + 22, 16, 6, 0, 0, 7); c.fill(); } c.fillText(t.e, t.x, t.y - (t.drag ? 10 : 0)); c.globalAlpha = 1; } c.textBaseline = 'alphabetic';
        if (ptr && !grab) { c.fillStyle = 'rgba(255,247,230,.25)'; c.beginPath(); c.arc(ptr.x, ptr.y, 46, 0, 7); c.fill(); c.strokeStyle = '#8A5A1E'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(ptr.x, ptr.y); c.lineTo(ptr.x + 22, ptr.y + 38); c.stroke(); }
        // combo meter + wind telegraph
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(12, 12, 120, 12); c.fillStyle = meter >= 5 ? '#FFC93C' : '#7AE2FF'; c.fillRect(12, 12, 120 * meter / 5, 12); c.fillStyle = '#FFF7E6'; c.font = '800 12px "Baloo 2",sans-serif'; c.textAlign = 'left'; c.fillText('TIUP', 138, 23);
        if (gust > 0) { c.save(); c.globalAlpha = .55 + .4 * Math.sin(gust * 16); c.fillStyle = '#E03E36'; c.font = '800 28px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText(gustDir > 0 ? 'ANGIN  ➡➡' : '⬅⬅  ANGIN', W / 2, 70); c.restore(); }
        if (banner > 0) { c.save(); c.globalAlpha = Math.min(1, banner * 2); c.fillStyle = 'rgba(10,16,48,.7)'; c.fillRect(0, H * .4, W, 70); c.fillStyle = '#FFF7E6'; c.font = '800 36px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText(bannerTxt, W / 2, H * .4 + 48); c.restore(); }
        hud.textContent = '🍂 ' + (leavesLeft + litterLeft) + ' · ' + (round + 1) + '/3 · ' + Math.ceil(Math.max(0, left)) + 's';
        if (left <= 0) { dead = true; lose('Masa habis. Halaman masih kotor!'); }
      };
      return { loop, stop() { dead = true; } };
    },
  },

  litar: {
    title: 'Bazar Tok Guru', intro: 'Ketik kepingan wayar untuk memutarnya. Sambungkan kuasa dari penjana di bawah ke semua 3 lampu gerai di atas! Buntu? Ketik Hint untuk nampak bayang laluan, tapi bonus Pitis hilang.', time: 70,
    start(ctx) {
      const { stage, hud, win, lose } = ctx; const cv = document.createElement('canvas'); stage.append(cv); const c = cv.getContext('2d');
      const COLS = 5, ROWS = 6, N = 1, E = 2, S = 4, Wd = 8, DIRS = [[N, 0, -1, S], [E, 1, 0, Wd], [S, 0, 1, N], [Wd, -1, 0, E]];
      const rot = m => ((m << 1) & 15) | (m & 8 ? 1 : 0);
      let grid, lamps, src, left = 70, dead = false, W = 0, H = 0, lit = new Set(), moves = 0, sol = [], onPath = [], hintOn = false, usedHint = false;
      function gen() {
        src = { r: ROWS - 1, c: 2 }; const seen = new Set([src.r * COLS + src.c]), parent = {}, stack = [src];
        while (stack.length) { const cur = stack[stack.length - 1]; const nb = DIRS.map(d => ({ r: cur.r + d[2], c: cur.c + d[1] })).filter(p => p.r >= 0 && p.r < ROWS && p.c >= 0 && p.c < COLS && !seen.has(p.r * COLS + p.c)); if (!nb.length) { stack.pop(); continue; } const nx = pick(nb); seen.add(nx.r * COLS + nx.c); parent[nx.r * COLS + nx.c] = cur.r * COLS + cur.c; stack.push(nx); }
        const cols = [0, 1, 2, 3, 4].sort(() => Math.random() - .5).slice(0, 3); lamps = cols.map(cc => ({ r: 0, c: cc }));
        const mask = new Array(ROWS * COLS).fill(0), link = (a, b) => { const ar = (a / COLS) | 0, ac = a % COLS, br = (b / COLS) | 0, bc = b % COLS; for (const d of DIRS) if (ar + d[2] === br && ac + d[1] === bc) { mask[a] |= d[0]; mask[b] |= d[3]; } };
        for (const l of lamps) { let k = l.r * COLS + l.c; while (k !== src.r * COLS + src.c) { link(k, parent[k]); k = parent[k]; } }
        onPath = mask.map(m => m !== 0); sol = mask.slice(); // remembered for the hint silhouette
        for (let i = 0; i < mask.length; i++) if (!mask[i]) { const r = Math.random(); mask[i] = r < .3 ? N | S : r < .65 ? N | E : r < .85 ? N | E | S : N; }
        grid = mask.slice();
        const solved = () => lamps.every(l => calc().has(l.r * COLS + l.c));
        let guard = 0; do { for (let i = 0; i < grid.length; i++) if (i !== src.r * COLS + src.c) { const t = (Math.random() * 4) | 0; for (let k = 0; k < t; k++) grid[i] = rot(grid[i]); } } while (solved() && guard++ < 20);
      }
      function calc() {
        const s = new Set([src.r * COLS + src.c]), q = [src.r * COLS + src.c];
        while (q.length) { const k = q.shift(), r = (k / COLS) | 0, cc = k % COLS; for (const d of DIRS) { const nr = r + d[2], nc = cc + d[1]; if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue; const nk = nr * COLS + nc; if ((grid[k] & d[0]) && (grid[nk] & d[3]) && !s.has(nk)) { s.add(nk); q.push(nk); } } }
        return s;
      }
      gen(); lit = calc();
      const hb = document.createElement('button'); hb.className = 'mg-hint'; hb.textContent = '💡 Hint'; stage.append(hb);
      hb.onclick = () => { hintOn = !hintOn; if (hintOn) usedHint = true; hb.classList.toggle('on', hintOn); hb.textContent = hintOn ? '💡 Sorok hint' : '💡 Hint'; };
      const fit = () => { W = cv.width = stage.clientWidth; H = cv.height = stage.clientHeight; }; fit();
      const geom = () => { const cs = Math.min((W - 24) / COLS, (H - 24) / ROWS), ox = (W - cs * COLS) / 2, oy = (H - cs * ROWS) / 2; return { cs, ox, oy }; };
      cv.onpointerdown = e => {
        if (dead) return; const r = cv.getBoundingClientRect(), g = geom(), x = e.clientX - r.left, y = e.clientY - r.top, cc = Math.floor((x - g.ox) / g.cs), rr = Math.floor((y - g.oy) / g.cs);
        if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS || (rr === src.r && cc === src.c)) return;
        const k = rr * COLS + cc; grid[k] = rot(grid[k]); moves++; buzz(10); lit = calc();
        if (lamps.every(l => lit.has(l.r * COLS + l.c))) { dead = true; setTimeout(() => win(left > 25 && !usedHint ? 40 : 0), 500); }
      };
      const loop = dt => {
        if (dead && !lamps.every(l => lit.has(l.r * COLS + l.c))) return; if (!dead) left -= dt; fit(); const g = geom();
        c.clearRect(0, 0, W, H);
        for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) {
          const k = r * COLS + cc, x = g.ox + cc * g.cs, y = g.oy + r * g.cs, m = grid[k], on = lit.has(k), mx = x + g.cs / 2, my = y + g.cs / 2;
          c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); if (c.roundRect) c.roundRect(x + 3, y + 3, g.cs - 6, g.cs - 6, 12); else c.rect(x + 3, y + 3, g.cs - 6, g.cs - 6); c.fill();
          if (hintOn && onPath[k]) { c.lineCap = 'round'; c.lineWidth = Math.max(7, g.cs * .13) + 12; c.strokeStyle = 'rgba(255,247,230,.5)'; for (const d of DIRS) if (sol[k] & d[0]) { c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + d[1] * g.cs / 2, my + d[2] * g.cs / 2); c.stroke(); } c.fillStyle = 'rgba(255,247,230,.5)'; c.beginPath(); c.arc(mx, my, c.lineWidth * .5, 0, 7); c.fill(); }
          c.lineCap = 'round'; c.lineWidth = Math.max(7, g.cs * .13); c.strokeStyle = on ? '#FFC93C' : '#8A93B8'; if (on) { c.shadowColor = '#FFC93C'; c.shadowBlur = 14; }
          for (const d of DIRS) if (m & d[0]) { c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + d[1] * g.cs / 2, my + d[2] * g.cs / 2); c.stroke(); } c.shadowBlur = 0;
          c.fillStyle = on ? '#FFC93C' : '#8A93B8'; c.beginPath(); c.arc(mx, my, c.lineWidth * .6, 0, 7); c.fill();
        }
        const sx = g.ox + src.c * g.cs, sy = g.oy + src.r * g.cs; c.fillStyle = '#E03E36'; c.fillRect(sx + 8, sy + 8, g.cs - 16, g.cs - 16); c.fillStyle = '#FFF7E6'; c.font = '800 ' + g.cs * .46 + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚡', sx + g.cs / 2, sy + g.cs / 2 + 2);
        for (const l of lamps) { const lx = g.ox + l.c * g.cs + g.cs / 2, ly = g.oy + l.r * g.cs + g.cs / 2, on = lit.has(l.r * COLS + l.c); c.fillStyle = on ? '#FFE27A' : '#3B4166'; if (on) { c.shadowColor = '#FFE27A'; c.shadowBlur = 28; } c.beginPath(); c.arc(lx, ly, g.cs * .3, 0, 7); c.fill(); c.shadowBlur = 0; c.fillStyle = on ? '#7A4B2A' : '#8A93B8'; c.font = '800 ' + g.cs * .3 + 'px sans-serif'; c.fillText('💡', lx, ly + 2); }
        hud.textContent = '💡 ' + lamps.filter(l => lit.has(l.r * COLS + l.c)).length + '/3 · ' + Math.ceil(Math.max(0, left)) + 's';
        if (!dead && left <= 0) { dead = true; lose('Masa habis. Gerai masih gelap!'); }
      };
      return { loop, stop() { dead = true; } };
    },
  },

  talam: {
    title: 'Kenduri Besar', intro: 'Tetamu dah lapar! Ketik hidangan di bawah, kemudian ketik meja tetamu yang minta hidangan itu. Hidang 8 tetamu sebelum mereka marah.', time: 70, lives: 3,
    start(ctx) {
      const { stage, hud, win, lose } = ctx; const dishes = ['🍛', '🐟', '🥤', '🍡'], guests = ['🧑', '👵', '👩', '🧔', '👴', '👧'];
      const GOAL = 8; let served = 0, lives = 3, left = 70, mistakes = 0, sel = null, dead = false;
      const dEl = document.createElement('div'); dEl.className = 'dishes'; stage.append(dEl);
      dEl.innerHTML = dishes.map((d, i) => `<button data-i="${i}">${d}</button>`).join('');
      const pos = [[3, 3], [53, 3], [3, 40], [53, 40]], tables = pos.map(([x, y]) => { const el = document.createElement('div'); el.className = 'tbl empty'; el.style.left = x + '%'; el.style.top = y + '%'; el.innerHTML = '<span></span><span class="o"></span><div class="pat"><i></i></div>'; stage.append(el); return { el, want: null, pat: 0, max: 0, wait: rnd(.3, 1.5) }; });
      dEl.onpointerdown = e => { const b = e.target.closest('button'); if (!b || dead) return; sel = +b.dataset.i; [...dEl.children].forEach(x => x.classList.toggle('sel', x === b)); buzz(8); };
      tables.forEach(t => t.el.onpointerdown = () => {
        if (dead || t.want === null) return; if (sel === null) return;
        if (sel === t.want) { served++; buzz(20); t.el.querySelector('.o').textContent = '✅'; t.want = null; t.wait = rnd(.6, 1.6); setTimeout(() => { if (t.want === null) { t.el.className = 'tbl empty'; t.el.children[0].textContent = ''; t.el.children[1].textContent = ''; } }, 400); }
        else { mistakes++; lives--; buzz([60, 40, 60]); t.el.classList.add('shake'); setTimeout(() => t.el.classList.remove('shake'), 300); }
        if (served >= GOAL) { dead = true; win(mistakes <= 1 ? 60 : 0); } else if (lives <= 0) { dead = true; lose('Tetamu marah! Cuba lagi!'); }
      });
      const paint = () => { hud.textContent = '🍽 ' + served + '/' + GOAL + ' · ' + '❤'.repeat(lives) + ' · ' + Math.ceil(Math.max(0, left)) + 's'; };
      const loop = dt => {
        if (dead) return; left -= dt;
        for (const t of tables) {
          if (t.want === null) { if (!t.el.classList.contains('empty') && t.el.children[1].textContent === '✅') continue; t.wait -= dt; if (t.wait <= 0 && tables.filter(x => x.want !== null).length < 3 + (served > 3 ? 1 : 0)) { t.want = (Math.random() * dishes.length) | 0; t.max = t.pat = Math.max(7, 13 - served * .6); t.el.className = 'tbl'; t.el.children[0].textContent = pick(guests); t.el.children[1].textContent = '💬' + dishes[t.want]; } }
          else { t.pat -= dt; const f = clamp(t.pat / t.max, 0, 1), bar = t.el.querySelector('.pat i'); bar.style.width = f * 100 + '%'; bar.style.background = f > .5 ? '#4ADE80' : f > .25 ? '#FFC93C' : '#F0504A'; if (t.pat <= 0) { mistakes++; lives--; t.want = null; t.wait = rnd(1, 2); t.el.className = 'tbl empty'; t.el.children[0].textContent = ''; t.el.children[1].textContent = ''; buzz([60, 40, 60]); if (lives <= 0) { dead = true; lose('Tetamu marah! Cuba lagi!'); return; } } }
        }
        if (left <= 0) { dead = true; lose('Masa habis. Cuba lagi!'); } paint();
      };
      paint(); return { loop, stop() { dead = true; } };
    },
  },
};

// Generic sorting game: a card slides down, tap the right bin before it lands. Used by the UMK and HRPZ quests.
const sortGame = cfg => ({
  title: cfg.title, intro: cfg.intro, time: 60, lives: 3,
  start(ctx) {
    const { stage, hud, win, lose } = ctx; const GOAL = 10; let done = 0, lives = 3, mistakes = 0, dead = false, left = 60, card = null, y = 0, speed = 80, locked = false;
    const bins = document.createElement('div'); bins.className = 'sbins'; stage.append(bins);
    bins.innerHTML = cfg.bins.map((b, i) => `<button data-i="${i}"><b>${b[0]}</b>${b[1]}</button>`).join('');
    const next = () => { if (card) card.el.remove(); const it = pick(cfg.items); const el = document.createElement('div'); el.className = 'scard'; el.innerHTML = `<b>${it[0]}</b>${it[1]}`; stage.append(el); card = { el, bin: it[2] }; y = -90; locked = false; };
    const wrong = () => { mistakes++; lives--; buzz([60, 40, 60]); card.el.classList.add('shake'); if (lives <= 0) { dead = true; lose(cfg.fail); } else { locked = true; setTimeout(() => { if (!dead) next(); }, 350); } };
    bins.onpointerdown = e => {
      const b = e.target.closest('button'); if (!b || dead || locked || !card) return; locked = true;
      if (+b.dataset.i === card.bin) { done++; buzz(24); card.el.style.transition = 'transform .25s,opacity .25s'; card.el.style.opacity = 0; card.el.style.transform += ' scale(.5)'; speed = 80 + done * 9; if (done >= GOAL) { dead = true; win(mistakes === 0 ? 40 : 0); } else setTimeout(() => { if (!dead) next(); }, 260); }
      else { locked = false; wrong(); locked = true; }
    };
    const paint = () => { hud.textContent = '✔ ' + done + '/' + GOAL + ' · ' + '❤'.repeat(lives) + ' · ' + Math.ceil(Math.max(0, left)) + 's'; };
    const loop = dt => {
      if (dead) return; left -= dt;
      if (card && !locked) { y += speed * dt; const lim = stage.clientHeight - 84 - 100; if (y >= lim) { locked = true; wrong(); } }
      if (card) card.el.style.top = y + 'px';
      if (left <= 0 && !dead) { dead = true; lose('Masa habis. Cuba lagi!'); } paint();
    };
    next(); paint(); return { loop, stop() { dead = true; } };
  },
});
GAMES.hrpz = sortGame({ title: 'Di Hospital', intro: 'Mak Nab tak tahu ke mana nak pergi. Ketik tempat yang betul untuk setiap keperluan sebelum kad mendarat. Bantu 10 orang.', fail: 'Terlalu banyak silap. Cuba lagi!',
  bins: [['💊', 'Farmasi'], ['🚑', 'Kecemasan'], ['🛏', 'Wad'], ['💁', 'Pertanyaan']],
  items: [['💊', 'Ambil ubat', 0], ['🧴', 'Tebus preskripsi', 0], ['🤕', 'Kemalangan jalan raya', 1], ['😮‍💨', 'Sesak nafas teruk', 1], ['👶', 'Melawat anak di wad', 2], ['🕐', 'Waktu melawat pesakit', 2], ['❓', 'Tanya arah ke klinik', 3], ['📋', 'Ambil nombor giliran', 3]] });


// Driving-licence test in three timed stages (road signs, hazard perception, theory), after the Malaysian KPP/JPJ computer test and the UK DVSA hazard-perception test.
const shufA = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RED = '#D32F2F', sv = inner => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`, tx = (t, y, sz, f = '#222') => `<text x="50" y="${y}" text-anchor="middle" font-size="${sz}" font-weight="800" fill="${f}" font-family="Baloo 2,sans-serif">${t}</text>`;
const circ = inner => sv(`<circle cx="50" cy="50" r="45" fill="#fff" stroke="${RED}" stroke-width="9"/>${inner}`), tri = inner => sv(`<polygon points="50,8 95,88 5,88" fill="#fff" stroke="${RED}" stroke-width="8" stroke-linejoin="round"/>${inner}`);
const SIGNS = [
  { m: 'Berhenti sepenuhnya', svg: sv(`<polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" fill="${RED}" stroke="#fff" stroke-width="4"/>${tx('BERHENTI', 57, 17, '#fff')}`) },
  { m: 'Beri laluan', svg: sv(`<polygon points="6,12 94,12 50,92" fill="#fff" stroke="${RED}" stroke-width="9" stroke-linejoin="round"/>`) },
  { m: 'Dilarang masuk', svg: sv(`<circle cx="50" cy="50" r="46" fill="${RED}"/><rect x="18" y="42" width="64" height="16" fill="#fff"/>`) },
  { m: 'Had laju maksimum 60 km/j', svg: circ(tx('60', 64, 40)) },
  { m: 'Dilarang memotong', svg: circ(`<text x="30" y="62" text-anchor="middle" font-size="30">🚗</text><text x="70" y="62" text-anchor="middle" font-size="30" opacity=".85">🚙</text><rect x="47" y="30" width="6" height="40" fill="${RED}"/>`) },
  { m: 'Dilarang pusing U', svg: circ(`${tx('↶', 70, 62)}<line x1="22" y1="78" x2="78" y2="22" stroke="${RED}" stroke-width="8"/>`) },
  { m: 'Lintasan pejalan kaki di hadapan', svg: tri(`<text x="50" y="72" text-anchor="middle" font-size="38">🚶</text>`) },
  { m: 'Kerja jalan di hadapan', svg: tri(`<text x="50" y="72" text-anchor="middle" font-size="38">🚧</text>`) },
  { m: 'Jalan licin', svg: tri(`<text x="50" y="68" text-anchor="middle" font-size="30">🚗</text><text x="50" y="84" text-anchor="middle" font-size="16" fill="#1E5FD8">〰〰</text>`) },
  { m: 'Tempat letak kereta', svg: sv(`<rect x="6" y="6" width="88" height="88" rx="10" fill="#1E5FD8" stroke="#fff" stroke-width="4"/>${tx('P', 74, 64, '#fff')}`) },
  { m: 'Dilarang meletak kenderaan', svg: sv(`<circle cx="50" cy="50" r="45" fill="#1E5FD8" stroke="${RED}" stroke-width="9"/><line x1="20" y1="80" x2="80" y2="20" stroke="${RED}" stroke-width="9"/>`) },
  { m: 'Kawasan sekolah, perlahankan kenderaan', svg: tri(`<text x="50" y="72" text-anchor="middle" font-size="36">🧒</text>`) },
];
const HZ = [['🐔', 'Ayam melintas jalan'], ['⚽', 'Bola bergolek ke jalan'], ['🛵', 'Motosikal keluar dari simpang'], ['🐄', 'Lembu masuk ke jalan'], ['🧒', 'Kanak-kanak berlari ke jalan'], ['🚗', 'Kereta mengundur dari rumah'], ['🐕', 'Anjing menyeberang jalan']];
const DECOY = ['🌴', '🏠', '🅿️', '🚏'];
GAMES.lesen = {
  title: 'Ujian Lesen JPJ', intro: 'Tiga peringkat macam ujian sebenar: 1) kenal papan tanda, 2) kesan bahaya di jalan raya, 3) soalan teori. Setiap soalan ada had masa. Ini permainan, bukan ujian JPJ sebenar.', time: 0,
  start(ctx) {
    const { stage, hud, win, lose, opts } = ctx; let dead = false, cur = null; const root = document.createElement('div'); root.className = 'ls'; stage.append(root);
    const gate = (title, msg, btn, fn) => { root.innerHTML = `<div class="ls-gate"><b>${title}</b><p>${msg}</p><button class="btn red">${btn}</button></div>`; root.querySelector('button').onclick = fn; };
    const choice = (nQ, secs, label, mk, need, next, failMsg) => { // generic timed multiple-choice stage
      let i = 0, ok = 0, t = secs, lock = false;
      const show = () => { const q = mk(i); lock = false; t = secs; root.innerHTML = `<div class="ls-top"><b>${label}</b><span>${i + 1}/${nQ}</span></div>${q.head}<div class="ls-bar"><i></i></div><div class="lqo">${q.opts.map((o, n) => `<button class="btn line" data-r="${o.r ? 1 : 0}">${o.t}</button>`).join('')}</div>`;
        root.querySelectorAll('.lqo button').forEach(b => b.onclick = () => ans(b)); };
      const ans = b => { if (lock || dead) return; lock = true; const right = b && b.dataset.r === '1'; if (right) ok++; buzz(right ? 20 : [60, 40, 60]); root.querySelectorAll('.lqo button').forEach(x => { x.disabled = true; if (x.dataset.r === '1') x.style.background = '#6EE7A0'; }); if (b && !right) b.style.background = '#FF9A94'; setTimeout(() => { if (dead) return; i++; if (i < nQ) show(); else if (ok >= need) next(ok); else { dead = true; lose(failMsg(ok)); } }, 800); };
      show(); return { loop(dt) { if (lock || dead) return; t -= dt; const bar = root.querySelector('.ls-bar i'); if (bar) { bar.style.width = (t / secs * 100) + '%'; bar.style.background = t < 4 ? '#F0504A' : '#FFC93C'; } hud.textContent = '✔ ' + ok + ' · ' + Math.max(0, Math.ceil(t)) + 's'; if (t <= 0) ans(null); }, stop() {} };
    };
    const stage1 = () => { const qs = shufA(SIGNS).slice(0, 6); cur = choice(6, 12, 'Peringkat 1/3 · Papan tanda', i => { const q = qs[i], o = shufA([q, ...shufA(SIGNS.filter(x => x !== q)).slice(0, 3)]); return { head: `<div class="ls-sign">${q.svg}</div><div class="ls-q">Apakah maksud papan tanda ini?</div>`, opts: o.map(x => ({ t: x.m, r: x === q })) }; }, 4, ok => gate('Peringkat 1 lulus', `Papan tanda: ${ok}/6. Seterusnya kesan bahaya. Ketik skrin SEBAIK sahaja nampak sesuatu yang berbahaya. Ketik awal-awal bila tiada bahaya akan dipotong markah.`, 'Mula memandu', stage2), ok => `Papan tanda: ${ok}/6. Perlu sekurang-kurangnya 4 betul.`); };
    const stage2 = () => {
      const cv = document.createElement('canvas'); root.innerHTML = ''; root.append(cv); const c = cv.getContext('2d'); const msg = document.createElement('div'); msg.className = 'ls-msg'; root.append(msg);
      let W = 0, H = 0, t = 0, pts = 0, lives = 3, off = 0, tapCd = 0, flash = 0; const MAX = 18, spawns = [1.5, 5.5, 9.5, 13.5, 17.5, 21.5], order = shufA(HZ).slice(0, 6), items = []; let si = 0, end = 0;
      const fit = () => { W = cv.width = root.clientWidth; H = cv.height = root.clientHeight; }; fit(); const y0 = () => H * .36;
      const say = (txt, ok) => { msg.textContent = txt; msg.className = 'ls-msg on' + (ok ? ' ok' : ''); clearTimeout(say.t); say.t = setTimeout(() => msg.className = 'ls-msg', 1400); };
      const proj = (z, x) => { const u = Math.min(1.1, Math.max(0, 1 - (z - 6) / 62)), k = Math.pow(u, 1.5); return { x: W / 2 + x * (5 + k * 40), y: y0() + k * (H * .58), s: 12 + k * 100 }; };
      const tap = () => { if (dead || tapCd > 0) return; tapCd = .35; const act = items.find(h => h.hz && !h.done && h.z < 60);
        if (act) { const rt = t - act.t0, p = rt < 1.3 ? 3 : rt < 2.3 ? 2 : 1; pts += p; act.done = true; act.hit = 1; buzz(24); say(act.n + ' · +' + p, true); } else { pts = Math.max(0, pts - 1); buzz([40, 30, 40]); say('Tiada bahaya lagi! −1', false); } };
      root.onpointerdown = tap;
      const D = [1, 2, 3, 4, 5, 6].map((_, i) => ({ t: spawns[i], hz: true, e: order[i][0], n: order[i][1], dir: Math.random() < .5 ? -1 : 1 })); const DEC = [3.5, 11.5, 19.5, 23].map(tt => ({ t: tt, hz: false, e: pick(DECOY), dir: Math.random() < .5 ? -1 : 1 }));
      const queue = [...D, ...DEC].sort((a, b) => a.t - b.t);
      const loop = dt => {
        if (dead) return; t += dt; tapCd -= dt; flash -= dt; fit(); off = (off + dt * 14) % 8;
        while (si < queue.length && queue[si].t <= t) { const q = queue[si++]; items.push(Object.assign({ z: 62, x: q.dir * 9, t0: t, done: false, hit: 0, pass: 0 }, q)); }
        for (const h of items) { h.z -= 12.5 * dt; if (h.hz && !h.done) { h.x += (-h.dir * (9 - 0) / ((62 - 9) / 12.5)) * dt * 1.0; if (h.z < 9) { h.done = true; lives--; flash = .5; buzz([80, 40, 120]); say('Berlanggar! ' + h.n, false); } } else if (!h.hz) h.x = h.dir * 6.2; if (h.done) h.pass += dt; }
        for (let i = items.length - 1; i >= 0; i--) if (items[i].z < 2 || (items[i].done && items[i].pass > 1.2)) items.splice(i, 1);
        if (lives <= 0) { dead = true; lose('Berlanggar tiga kali! Pandu lebih berhati-hati.'); return; }
        if (si >= queue.length && !items.length) { end += dt; if (end > .8) { dead = true; if (pts >= 10) gateAfter(); else lose('Kesan bahaya: ' + pts + '/' + MAX + ' mata. Perlu sekurang-kurangnya 10. Ketik cepat bila nampak bahaya!'); return; } }
        // draw
        c.clearRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, y0()); g.addColorStop(0, '#7FC4F0'); g.addColorStop(1, '#DDF1FF'); c.fillStyle = g; c.fillRect(0, 0, W, y0()); c.fillStyle = '#5FA55A'; c.fillRect(0, y0(), W, H - y0());
        c.fillStyle = '#4A4F5E'; c.beginPath(); c.moveTo(W / 2 - 14, y0()); c.lineTo(W / 2 + 14, y0()); c.lineTo(W / 2 + W * .62, H); c.lineTo(W / 2 - W * .62, H); c.fill();
        c.fillStyle = '#F4F1E8'; for (let k = 0; k < 8; k++) { const za = 62 - ((k * 8 + off) % 64) * .97, zb = za - 3; if (zb < 6) continue; const a = proj(za, 0), b = proj(Math.max(6, zb), 0); c.beginPath(); c.moveTo(a.x - a.s * .03, a.y); c.lineTo(a.x + a.s * .03, a.y); c.lineTo(b.x + b.s * .045, b.y); c.lineTo(b.x - b.s * .045, b.y); c.fill(); }
        c.textAlign = 'center'; c.textBaseline = 'middle'; for (const h of items.slice().sort((a, b) => b.z - a.z)) { const q = proj(h.z, h.x); c.globalAlpha = h.done && h.hz ? Math.max(0, 1 - h.pass * 1.2) : 1; c.font = q.s + 'px sans-serif'; c.fillText(h.e, q.x, q.y); if (h.hit) { c.strokeStyle = '#3DBE6A'; c.lineWidth = 5; c.beginPath(); c.arc(q.x, q.y, q.s * .7, 0, 7); c.stroke(); } c.globalAlpha = 1; }
        c.font = '70px sans-serif'; c.fillText('🚘', W / 2, H - 50); if (flash > 0) { c.fillStyle = 'rgba(224,62,54,' + flash + ')'; c.fillRect(0, 0, W, H); }
        c.fillStyle = '#fff'; c.font = '800 14px "Baloo 2",sans-serif'; c.textBaseline = 'alphabetic'; c.fillText('Ketik skrin bila nampak BAHAYA', W / 2, 24);
        hud.textContent = '⭐ ' + pts + '/' + MAX + ' · ' + '❤'.repeat(Math.max(0, lives));
      };
      cur = { loop, stop() {} };
      const gateAfter = () => { cur = null; gate('Peringkat 2 lulus', `Kesan bahaya: ${pts}/${MAX} mata. Peringkat akhir: soalan teori. 4 soalan, perlu 3 betul.`, 'Teruskan', stage3); };
    };
    const stage3 = () => { const Q = shufA(opts.quiz || []).slice(0, 4); cur = choice(Q.length, 15, 'Peringkat 3/3 · Teori', i => { const q = Q[i]; return { head: `<div class="ls-q big">${q.q}</div>`, opts: shufA(q.a.map((t, k) => ({ t, r: k === 0 }))) }; }, 3, () => { dead = true; win(0); }, ok => `Teori: ${ok}/4. Perlu sekurang-kurangnya 3 betul.`); };
    gate('Sedia?', 'Peringkat 1: kenal papan tanda. 6 soalan, 12 saat setiap soalan, perlu 4 betul.', 'Mula', stage1);
    return { loop: dt => cur && cur.loop(dt), stop() { dead = true; } };
  },
};

// Registration desk in the spirit of Papers, Please: check each student's papers against the rules of the day, approve or reject before patience runs out.
GAMES.umk = {
  title: 'Hari Pendaftaran UMK', intro: 'Kau jaga kaunter pendaftaran. Bandingkan dokumen setiap pelajar dengan PERATURAN di atas, kemudian tekan LULUS atau TOLAK sebelum dia hilang sabar. Peraturan bertambah. Teliti ejaan dan nombor! 10 pelajar.', time: 0, lives: 3,
  start(ctx) {
    const { stage, hud, win, lose } = ctx; const N = 10;
    const NAMES = ['Nurul Aina binti Hamid', 'Muhammad Faiz bin Ismail', 'Siti Hajar binti Yusof', 'Ahmad Zikri bin Rosli', 'Aisyah Humaira binti Kamal', 'Wan Amir bin Wan Daud', 'Nik Balqis binti Nik Man', 'Che Hafiz bin Che Ali', 'Farah Nabila binti Zaki', 'Mohd Irfan bin Salleh'], COURSES = ['Keusahawanan', 'Teknologi Makanan', 'Pelancongan', 'Sains Data', 'Agroteknologi', 'Perniagaan Digital'];
    const typo = n => { const w = n.split(' '), i = (Math.random() * 2) | 0, a = w[i]; const k = 1 + ((Math.random() * (a.length - 2)) | 0); w[i] = a.slice(0, k) + (a[k] === 'a' ? 'e' : a[k] === 'i' ? 'y' : a[k] === 'u' ? 'o' : a[k] + a[k]) + a.slice(k + 1); return w.join(' ') === n ? n + 'h' : w.join(' '); };
    const ic = () => { let s = ''; for (let i = 0; i < 12; i++) s += (Math.random() * 10) | 0; return s.slice(0, 6) + '-' + s.slice(6, 8) + '-' + s.slice(8); };
    const swap = s => { const a = s.split(''), idx = a.map((ch, i) => /\d/.test(ch) ? i : -1).filter(i => i >= 0), i = idx[(Math.random() * idx.length) | 0]; a[i] = String((+a[i] + 1 + ((Math.random() * 8) | 0)) % 10); return a.join(''); };
    const RULES = ['Nama mesti sama pada semua dokumen.', 'Surat tawaran mesti sesi 2026/2027.', 'Resit yuran mesti berstatus LUNAS.', 'No. KP pada kad dan resit mesti sama.'];
    const ruleAt = i => i < 3 ? 1 : i < 5 ? 2 : i < 8 ? 3 : 4; // rules active, grows as the day goes on
    const mkStudent = i => {
      const nm = NAMES[(i + ((Math.random() * 3) | 0)) % NAMES.length], k = ic(), crs = pick(COURSES), d = { nm: [nm, nm, nm], ic: [k, k], ses: '2026/2027', pay: 'LUNAS', crs }; let bad = null; const act = ruleAt(i);
      if (Math.random() < .55) { bad = (Math.random() * act) | 0; if (bad === 0) { const w = (Math.random() * 3) | 0; d.nm[w] = typo(nm); } else if (bad === 1) d.ses = pick(['2025/2026', '2024/2025', '2026/2026']); else if (bad === 2) d.pay = pick(['BAKI RM 150', 'BELUM BAYAR', 'BAKI RM 40']); else d.ic[1] = swap(k); }
      return { d, bad, face: pick(['🧑‍🎓', '👩‍🎓', '🧕', '👨‍🎓', '👩🏻‍🎓']) };
    };
    let i = 0, lives = 3, ok = 0, mistakes = 0, dead = false, locked = false, pat = 0, patMax = 14, cur = null;
    const root = document.createElement('div'); root.className = 'um'; stage.append(root);
    root.innerHTML = '<div class="um-rules"></div><div class="um-st"></div><div class="um-bar"><i></i></div><div class="um-docs"></div><div class="um-btns"><button class="btn um-no">✖ TOLAK</button><button class="btn um-yes">✔ LULUS</button></div><div class="um-fb"></div>';
    const $r = root.querySelector('.um-rules'), $s = root.querySelector('.um-st'), $d = root.querySelector('.um-docs'), $f = root.querySelector('.um-fb');
    const paintRules = () => { const n = ruleAt(i); $r.innerHTML = '<span>PERATURAN HARI INI</span>' + RULES.slice(0, n).map((t, k) => `<p class="${k === n - 1 && n > ruleAt(Math.max(0, i - 1)) ? 'new' : ''}">${k + 1}. ${t}</p>`).join(''); };
    const next = () => { if (i >= N) { dead = true; win(mistakes === 0 ? 40 : 0); return; } cur = mkStudent(i); locked = false; patMax = Math.max(7, 14 - i); pat = patMax; paintRules(); $f.textContent = ''; const d = cur.d;
      $s.innerHTML = `<span class="face">${cur.face}</span> Pelajar ${i + 1} / ${N}`;
      $d.innerHTML = `<div class="doc"><b>KAD PENGENALAN</b><small>Nama</small><p>${d.nm[0]}</p><small>No. KP</small><p>${d.ic[0]}</p></div><div class="doc"><b>SURAT TAWARAN</b><small>Nama</small><p>${d.nm[1]}</p><small>Kursus</small><p>${d.crs}</p><small>Sesi</small><p>${d.ses}</p></div><div class="doc"><b>RESIT YURAN</b><small>Nama</small><p>${d.nm[2]}</p><small>No. KP</small><p>${d.ic[1]}</p><small>Status</small><p>${d.pay}</p></div>`; };
    const decide = approve => { if (dead || locked) return; locked = true; const should = cur.bad === null, right = approve === should; if (right) { ok++; buzz(24); $f.textContent = '✔ Betul'; $f.className = 'um-fb good'; } else { mistakes++; lives--; buzz([60, 40, 60]); $f.textContent = should ? '✖ Dokumen sah, patut LULUS' : '✖ Ada kesilapan: ' + RULES[cur.bad]; $f.className = 'um-fb bad'; }
      if (lives <= 0) { dead = true; setTimeout(() => lose('Terlalu banyak silap. Pelajar kecoh di kaunter!'), 900); return; } i++; setTimeout(() => { if (!dead) next(); }, right ? 450 : 1500); };
    root.querySelector('.um-yes').onclick = () => decide(true); root.querySelector('.um-no').onclick = () => decide(false);
    next();
    return { loop(dt) { if (dead) return; if (!locked) { pat -= dt; const b = root.querySelector('.um-bar i'); b.style.width = Math.max(0, pat / patMax * 100) + '%'; b.style.background = pat < patMax * .3 ? '#F0504A' : '#4ADE80'; if (pat <= 0) { locked = true; mistakes++; lives--; buzz([60, 40, 60]); $f.textContent = '⏱ Pelajar hilang sabar!'; $f.className = 'um-fb bad'; if (lives <= 0) { dead = true; setTimeout(() => lose('Terlalu banyak silap. Pelajar kecoh di kaunter!'), 900); } else { i++; setTimeout(() => { if (!dead) next(); }, 1100); } } } hud.textContent = '✔ ' + ok + ' · ' + '❤'.repeat(Math.max(0, lives)); }, stop() { dead = true; } };
  },
};

export function playMini(kind, opts = {}) {
  const G = GAMES[kind]; if (!G) return Promise.resolve({ win: true, bonus: 0 });
  if (!document.getElementById('mgCss')) { const s = document.createElement('style'); s.id = 'mgCss'; s.textContent = CSS; document.head.append(s); }
  return new Promise(resolve => {
    const root = document.createElement('div'); root.id = 'mgame';
    root.innerHTML = `<div class="mg-top"><button class="mg-x" aria-label="Keluar">×</button><div class="mg-title">${G.title}</div><div class="mg-hud"></div></div><div class="mg-stage"></div>`;
    document.body.append(root);
    const stage = root.querySelector('.mg-stage'), hud = root.querySelector('.mg-hud'); let game = null, raf = 0, last = 0, finished = false;
    const done = r => { if (finished) return; finished = true; cancelAnimationFrame(raf); game?.stop(); root.remove(); resolve(r); };
    root.querySelector('.mg-x').onclick = () => done({ win: false, bonus: 0 });
    const card = (html, ...btns) => { const el = document.createElement('div'); el.className = 'mg-card'; el.innerHTML = `<div>${html}</div>`; btns.forEach(([txt, cls, fn]) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = txt; b.onclick = () => { el.remove(); fn(); }; el.firstChild.append(b); }); stage.append(el); };
    const run = () => {
      stage.querySelectorAll(':scope > :not(.mg-card)').forEach(n => n.remove()); finished = false; last = 0;
      const ctx = { opts, stage, hud, win: bonus => { cancelAnimationFrame(raf); try { sfx.fish(); } catch (e) {} buzz([40, 50, 80]); card(`<h2>Siap!</h2><p>${bonus ? 'Bagus! Bonus +' + bonus + ' Pitis.' : 'Kerja siap. Lain kali cuba lebih cepat atau tanpa silap untuk bonus!'}</p>`, ['Teruskan', 'red', () => done({ win: true, bonus })]); }, lose: msg => { cancelAnimationFrame(raf); try { sfx.hit(); } catch (e) {} card(`<h2>Belum berjaya</h2><p>${msg}</p>`, ['Cuba lagi', 'red', run], ['Keluar', 'line', () => done({ win: false, bonus: 0 })]); } };
      game?.stop(); game = G.start(ctx);
      const tick = now => { raf = requestAnimationFrame(tick); const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now; game.loop(dt); }; raf = requestAnimationFrame(tick);
    };
    card(`<h2>${G.title}</h2><p>${G.intro}</p>`, ['Mula', 'red', run]);
  });
}

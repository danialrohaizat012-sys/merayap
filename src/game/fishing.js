// Fishing minigame. Three water zones (tali air, sungai, pantai) are shown as side cross-sections so depth, bank and water surface read clearly.
// Phone motion: flick the phone forward to cast, flick it up to strike when a fish bites. Holding the screen reels in.
// Fallbacks for desktop or when motion is refused: swipe up (or tap Lontar) to cast, tap TARIK to strike.
// Bites give haptics where the browser allows it (navigator.vibrate on Android; iOS Safari has none, so it also shakes and flashes).
import { sfx } from './sfx.js';
import { ZONES, RODS, speciesOf, pickFish as pickZoneFish } from './fishdata.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// A small low-poly mesh projected into the existing canvas, with no extra WebGL context.
function drawFish(ctx, x, y, scale, angle, color) {
  const vertices = [[48, 0, 0], [13, -20, 0], [13, 0, 13], [13, 18, 0], [13, 0, -13],
    [-34, 0, 0], [-61, -17, 0], [-56, 0, 0], [-61, 17, 0], [-4, -28, 0], [-18, -14, 0]];
  const faces = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2],
    [5, 4, 3], [5, 1, 4], [5, 6, 7], [5, 7, 8], [1, 9, 10]];
  const c = Math.cos(angle), s = Math.sin(angle);
  const project = ([vx, vy, vz]) => [x + (vx * c + vz * s) * scale, y + vy * scale, vz * c - vx * s];
  const points = vertices.map(project);
  const depth = face => face.reduce((sum, i) => sum + points[i][2], 0);
  faces.sort((a, b) => depth(a) - depth(b));
  for (const face of faces) {
    const [a, b, c] = face.map(i => points[i]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.fillStyle = b[1] < y && a[1] <= y ? '#ffffff38' : '#081a2f35'; ctx.fill();
  }
  const [ex, ey] = project([30, -4, Math.sign(c) * 7]);
  ctx.fillStyle = '#fff7e6'; ctx.beginPath(); ctx.arc(ex, ey, 3.6 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#101929'; ctx.beginPath(); ctx.arc(ex, ey, 1.9 * scale, 0, Math.PI * 2); ctx.fill();
}
function buzz(pattern) {
  try { navigator.vibrate?.(pattern); } catch (e) {}
}

/** opts: { need, have, firstCatch, onCatch(fish), onDone(), onClose(), title, storedCatch, zone, rod, bait(), onCast(baitId) } */
export function startFishing(opts) {
  if (opts.need && opts.have >= opts.need) { opts.onDone?.(); return; }

  const root = document.createElement('div'); root.id = 'fishing';
  root.innerHTML = `<canvas class="friver"></canvas><div class="fh"><div class="fcount" id="fCount"></div><button class="fx" id="fClose" aria-label="Tutup">&times;</button></div>
    <div class="fmsg" id="fMsg" aria-live="polite"></div><div class="fbtns"><button class="btn" id="fAct" style="height:56px;font-size:19px"></button><button class="linkbtn fmotion" id="fMotion" hidden>Guna gerakan telefon</button></div>
    <div class="fcard" id="fCard" hidden></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector('canvas'), cx = cv.getContext('2d'), $ = id => root.querySelector('#' + id);
  let W = 0, H = 0, dpr = 1;
  const size = () => { dpr = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); window.addEventListener('resize', size);

  let have = opts.have || 0, state = 'idle', t = 0, st = 0, power = 0, motion = false, holding = false, shake = 0, flash = 0, raf = 0, last = performance.now(), closed = false;
  const fl = { x: 0, y: 0, dip: 0 }; let target = { x: 0, y: 0 }, castT = 0, gestureEnd = 0, peak = 0, castLabel = '', biteAt = 0, nibbles = [], fish = null, fight = null, swipe = null, ripples = [];
  let reelingPress = false;
  const msg = s => { $('fMsg').innerHTML = s; }, act = (label, fn) => { const b = $('fAct'); b.hidden = !label; b.textContent = label || ''; b.onclick = fn ? () => { if (!reelingPress) fn(); } : null; };
  const count = () => { $('fCount').textContent = `${opts.title || 'Ikan'} ${have}/${opts.need || '∞'}`; }; count();

  const first = () => opts.firstCatch && have === 0;
  const zoneName = ZONES[opts.zone] ? opts.zone : 'Sungai Kelantan', rod = opts.rod || RODS.lama, ZID = ZONES[zoneName].id;
  let baitNow = 'cacing';
  const motionBtn = $('fMotion');
  const baitBtn = document.createElement('button'); baitBtn.className = 'linkbtn'; baitBtn.style.cssText = 'color:#FFF7E6;font-size:15px;font-weight:800;background:rgba(10,20,40,.55);border-radius:999px;padding:6px 14px'; root.querySelector('.fbtns').prepend(baitBtn); baitBtn.hidden = true;
  const showBait = () => { baitBtn.hidden = !(opts.cycleBait && state === 'idle'); if (!baitBtn.hidden) baitBtn.textContent = opts.baitLabel(); };
  baitBtn.onclick = () => { baitBtn.textContent = opts.cycleBait(); };
  let motionPending = false;
  let lastSpike = -Infinity;
  const onMotion = e => {
    const lin = e.acceleration && (e.acceleration.x != null) ? e.acceleration : null, a = lin || e.accelerationIncludingGravity; if (!a) return;
    const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0), spike = lin ? mag : Math.abs(mag - 9.8), nowT = performance.now();
    if (state === 'idle') {
      if (!gestureEnd && spike >= 9 && nowT - lastSpike > 450) gestureEnd = nowT + 120;
      if (gestureEnd) peak = Math.max(peak, spike);
    } else if (state === 'bite' && spike > 14 && nowT - lastSpike > 450) {
      lastSpike = nowT; strike();
    }
  };
  async function enableMotion() {
    if (typeof DeviceMotionEvent === 'undefined') return false;
    try { if (DeviceMotionEvent.requestPermission) { const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') return false; } } catch (e) { return false; }
    if (closed) return false;
    window.addEventListener('devicemotion', onMotion); return true;
  }

  // ---- flow
  function toIdle(hint) {
    state = 'idle'; st = 0; fish = null; fight = null; holding = false; fl.dip = 0;
    motionBtn.hidden = motion || typeof DeviceMotionEvent === 'undefined'; showBait();
    msg(hint || (motion ? '<b>Hayun perlahan untuk dekat, lebih kuat untuk jauh.</b>' :
      '<b>Ketik Lontar</b> · seret pendek untuk dekat, panjang untuk jauh.'));
    act('Lontar', () => cast(.5));
  }
  function cast(p) {
    if (state !== 'idle') return;
    power = p; gestureEnd = 0; peak = 0; state = 'cast'; castT = 0;
    castLabel = p < .33 ? 'Lontaran dekat' : p < .67 ? 'Lontaran sederhana' : 'Lontaran jauh';
    { const Lc = lay(); target = { x: Lc.shoreX + (W - Lc.shoreX) * (.22 + .5 * p), y: Lc.wy }; }
    baitNow = opts.bait ? opts.bait() : 'cacing'; opts.onCast?.(baitNow);
    motionBtn.hidden = true; baitBtn.hidden = true; sfx.cast(); buzz(30); act(null); msg(castLabel + '…');
  }
  function startWait() {
    state = 'wait'; st = 0; biteAt = first() ? rnd(1.6, 2.3) : rnd(3, 6.5) * (1.15 - power * .4);
    nibbles = [rnd(.7, 1.2)];
    if (!first() && Math.random() < .6) nibbles.push(rnd(1.4, 1.8));
    fish = pickZoneFish(zoneName, baitNow, power);
    if (first() && fish.pull > .66) { const easy = speciesOf(zoneName).find(q => q.pull <= .66) || speciesOf(zoneName)[0]; fish = { ...easy, cm: easy.min + 4, value: Math.round(easy.v * .7) }; }
    msg(castLabel + ' · tunggu pelampung tenggelam.'); act(null);
  }
  function bite() {
    state = 'bite'; st = 0; fl.dip = 1; shake = .5; flash = 1; sfx.bite(); buzz([140, 60, 140]);
    msg('<b class="hot">SAMBAR!</b> ' + (motion ? 'Sentap telefon atau ketik Sentap' : 'Ketik Sentap sekarang!'));
    act('Sentap!', strike); ripples.push({ x: fl.x, y: fl.y, r: 0 });
  }
  function strike() {
    if (state !== 'bite') return;
    state = 'fight'; st = 0;
    fight = { p: (first() ? .36 : .67) + power * .19, ten: .3, rush: false, rt: rnd(.5, 1), x: fl.x, ph: rnd(0, 6) };
    sfx.splash(); buzz(80); act('Karau');
    msg('<b>Tahan Karau.</b> Lepaskan bila meter tali hampir merah.');
  }
  function lose(why) {
    state = 'lost'; st = 0; fight = null;
    if (why === 'snap') { sfx.snap(); buzz([60, 40, 200]); }
    msg(why === 'snap' ? '<b>Tali putus!</b> Lepaskan Karau bila meter naik.' :
      why === 'miss' ? '<b>Terlepas!</b> Sentap sebaik pelampung tenggelam.' : '<b>Ikan lepas!</b> Cuba lagi.');
    act('Lontar semula', () => { toIdle(); cast(.5); });
  }
  function win() {
    state = 'caught'; st = 0; have++; count(); sfx.fish(); buzz([80, 40, 80, 40, 160]); opts.onCatch?.(fish);
    const c = $('fCard'); c.hidden = false;
    c.innerHTML = `<canvas class="fmodel" width="288" height="140" aria-hidden="true"></canvas><div class="fn" style="color:${fish.c}">${fish.n}</div><div class="fs">${fish.cm} cm${fish.rare ? ' · <b>JARANG</b>' : ''}</div><div class="fv">${opts.storedCatch ? "Masuk beg · jual di Pok Su" : "+" + fish.value + " Pitis"}</div>`;
    msg(''); act(opts.need && have >= opts.need ? 'Selesai' : 'Pancing lagi', afterCatch);
  }
  function afterCatch() {
    if (opts.need && have >= opts.need) { finish(true); return; }
    $('fCard').hidden = true; toIdle();
  }
  function finish(ok) { if (closed) return; closed = true; cleanup(); if (ok) opts.onDone && opts.onDone(); else opts.onClose && opts.onClose(); }
  function cleanup() { cancelAnimationFrame(raf); window.removeEventListener('devicemotion', onMotion); window.removeEventListener('resize', size); root.remove(); }
  $('fClose').onclick = () => finish(state === 'caught' && !!opts.need && have >= opts.need);

  // Keep pointer capture while holding so a dragged finger cannot leave the reel stuck.
  cv.addEventListener('pointerdown', e => {
    if (!e.isPrimary) return;
    cv.setPointerCapture(e.pointerId);
    if (state === 'idle') swipe = e.clientY;
    else if (state === 'bite') strike();
    else if (state === 'fight') holding = true;
  });
  cv.addEventListener('pointerup', e => {
    if (!e.isPrimary) return;
    if (swipe !== null && state === 'idle' && swipe - e.clientY >= 25) cast(clamp((swipe - e.clientY - 25) / (H * .26), .1, 1));
    swipe = null; holding = false;
  });
  cv.addEventListener('lostpointercapture', () => { swipe = null; holding = false; });
  const action = $('fAct');
  action.onpointerdown = e => {
    if (!e.isPrimary) return;
    reelingPress = state === 'fight';
    if (!reelingPress) return;
    action.setPointerCapture(e.pointerId); holding = true;
  };
  action.onlostpointercapture = () => { holding = false; };
  action.onkeydown = e => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    if (!e.repeat) reelingPress = state === 'fight';
    if (reelingPress) { e.preventDefault(); holding = state === 'fight'; }
  };
  action.onkeyup = e => {
    if (reelingPress && (e.key === ' ' || e.key === 'Enter')) e.preventDefault();
    holding = false;
  };
  action.onblur = () => { holding = false; };

  // ---- layout: a side cross-section. Land and bank on the left, water surface at wy, depth below it
  const DEPTH_M = { tali: 1.2, sungai: 4.5, laut: 12 };
  function lay() {
    const wy = H * .42, dz = H * (ZID === 'tali' ? .17 : ZID === 'sungai' ? .3 : .42), bankH = ZID === 'sungai' ? H * .09 : ZID === 'tali' ? H * .025 : H * .005;
    const shoreX = W * (ZID === 'laut' ? .3 : .27);
    return { wy, dz, bankH, shoreX, groundY: wy - bankH };
  }
  function tipAt(L, swing) { // rod from the angler on the bank; swing 0 = resting, 1 = forward
    const ax = L.shoreX * .5, bx = ax + 20, by = L.groundY - 36, ang = -1.1 + swing * .75, rl = Math.min(W, H) * .5;
    return { bx, by, x: bx + Math.cos(ang) * rl, y: by + Math.sin(ang) * rl, ax, ang };
  }
  const hookY = L => L.wy + L.dz * (.32 + .3 * power);
  function update(dt) {
    t += dt; st += dt; shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * 2); ripples.forEach(r => r.r += dt * 60); ripples = ripples.filter(r => r.r < 70);
    if (gestureEnd && performance.now() >= gestureEnd) {
      lastSpike = performance.now(); cast(clamp((peak - 9) / 20, .1, 1));
    }
    const L = lay(), swing = state === 'cast' ? Math.sin(clamp(castT * 1.6, 0, 1) * Math.PI) : 0, tip = tipAt(L, swing);
    if (state === 'cast') { castT += dt / .9; const k = clamp(castT, 0, 1); fl.x = tip.x + (target.x - tip.x) * k; fl.y = tip.y + (L.wy - tip.y) * k - Math.sin(k * Math.PI) * H * .18; if (castT >= 1) { sfx.splash(); ripples.push({ x: target.x, y: L.wy, r: 0 }); startWait(); } }
    else if (state === 'idle') { fl.x = tip.x + 4; fl.y = tip.y + H * .1; }
    else if (state === 'wait') { fl.x = target.x; fl.y = L.wy + Math.sin(t * 2) * 2;
      for (let i = nibbles.length - 1; i >= 0; i--) if (st > nibbles[i]) { nibbles.splice(i, 1); fl.dip = .5; buzz(25); ripples.push({ x: fl.x, y: L.wy, r: 0 }); }
      fl.dip = Math.max(0, fl.dip - dt * 2); if (st > biteAt) bite(); }
    else if (state === 'bite') { fl.x = target.x + Math.sin(t * 40) * 3; fl.y = L.wy + 12; if (st > (first() ? 2.7 : 1.35)) lose('miss'); }
    else if (state === 'fight') { const f = fight; f.rt -= dt; if (f.rt <= 0) { f.rush = !f.rush; f.rt = f.rush ? rnd(.7, 1.5) : rnd(.9, 1.9); if (f.rush) buzz(60); }
      const pull = fish.pull;
      if (holding) { f.ten += (f.rush ? .43 : .18) * pull * rod.tension * (first() ? .68 : 1) * dt; const safe = f.ten < .78; f.p -= (safe ? (first() ? .26 : .2) : .07) * (f.rush ? .45 : 1) * dt; if (Math.floor(t * 9) !== Math.floor((t - dt) * 9)) sfx.reel(); }
      else { f.ten -= .45 * dt; f.p += (f.rush ? .13 : .03) * pull * dt; }
      const warning = f.ten >= .78;
      if (warning !== f.warning) {
        f.warning = warning;
        msg(warning ? '<b class="hot">Lepaskan Karau!</b> Tali terlalu tegang.' : '<b>Tahan Karau.</b> Lepaskan bila meter tali hampir merah.');
      }
      f.ten = clamp(f.ten, 0, 1.05); f.ph += dt * (f.rush ? 5 : 1.6);
      // the fish swims between the far water and the bank; closer to the bank it is shallower
      f.fx = L.shoreX + 50 + (target.x - L.shoreX - 50) * clamp(f.p, 0, 1.1) + Math.sin(f.ph) * W * (f.rush ? .05 : .02);
      f.fy = L.wy + L.dz * (.18 + .62 * clamp(f.p, 0, 1)) + Math.cos(f.ph * 1.3) * (f.rush ? 14 : 5);
      fl.x = f.fx; fl.y = L.wy + (f.rush ? Math.sin(t * 30) * 3 : 0);
      if (f.rush && holding && Math.floor(t * 6) !== Math.floor((t - dt) * 6)) buzz(30);
      if (f.ten >= 1) lose('snap'); else if (f.p >= 1) lose('escape'); else if (f.p <= .02) win(); }
  }
  function drawLine(x0, y0, x1, y1, sag) { cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(x0, y0); cx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); cx.stroke(); }
  function drawScene(L) { // sky, far scenery, land profile, water and underwater ground for the current zone
    const { wy, dz, shoreX, groundY } = L, deep = wy + dz;
    const pal = ZID === 'tali' ? { s0: '#8FD3F0', s1: '#EAF6D6', w0: '#7FCDB1', w1: '#4F8A62', g0: '#6BAA4B', g1: '#8A6A3C', bed: '#6B5530' }
      : ZID === 'sungai' ? { s0: '#FF9E5E', s1: '#FFE3A3', w0: '#8FA58A', w1: '#2E4636', g0: '#4E8A3E', g1: '#8A5A32', bed: '#4A3A24' }
      : { s0: '#F28E6A', s1: '#FFE6B0', w0: '#49B3D0', w1: '#0C3256', g0: '#E9D3A0', g1: '#D2B676', bed: '#B89B62' };
    const sky = cx.createLinearGradient(0, 0, 0, wy); sky.addColorStop(0, pal.s0); sky.addColorStop(1, pal.s1); cx.fillStyle = sky; cx.fillRect(-20, -20, W + 40, wy + 24);
    cx.fillStyle = '#FFF3C4'; cx.beginPath(); cx.arc(W * (ZID === 'laut' ? .7 : .78), wy * (ZID === 'laut' ? .78 : .45), ZID === 'laut' ? 42 : 32, 0, 7); cx.fill();
    // far scenery
    if (ZID === 'tali') { // padi fields, a kampung house and the school roof beyond
      cx.fillStyle = '#7FB964'; cx.fillRect(-20, wy - H * .06, W + 40, H * .06); cx.fillStyle = '#9CCB5A'; cx.fillRect(-20, wy - H * .035, W + 40, H * .035);
      cx.fillStyle = '#B33A2A'; cx.fillRect(W * .62, wy - H * .13, W * .16, H * .06); cx.fillStyle = '#EDE3C8'; cx.fillRect(W * .62, wy - H * .075, W * .16, H * .04); cx.fillStyle = '#7A4A2E'; cx.fillRect(W * .08, wy - H * .1, W * .1, H * .045); cx.beginPath(); cx.fillStyle = '#B5251E'; cx.moveTo(W * .06, wy - H * .1); cx.lineTo(W * .13, wy - H * .15); cx.lineTo(W * .2, wy - H * .1); cx.fill();
      cx.fillStyle = '#3F7A3A'; [.34, .5, .9].forEach(x => { cx.fillRect(W * x, wy - H * .13, 5, H * .09); cx.beginPath(); cx.arc(W * x + 2, wy - H * .14, 18, 0, 7); cx.fill(); });
    } else if (ZID === 'sungai') {
      cx.fillStyle = '#3F6B4A'; cx.beginPath(); cx.moveTo(-20, wy); for (let x = -20; x <= W + 20; x += 20) cx.lineTo(x, wy - 26 - Math.sin(x * .02) * 14); cx.lineTo(W + 20, wy); cx.fill();
      cx.fillStyle = '#7A4A2E'; cx.fillRect(W * .62, wy - 40, 70, 40); cx.fillStyle = '#B5251E'; cx.beginPath(); cx.moveTo(W * .62 - 8, wy - 40); cx.lineTo(W * .62 + 35, wy - 66); cx.lineTo(W * .62 + 78, wy - 40); cx.fill(); cx.fillStyle = '#FFF7E6'; cx.font = '800 13px "Baloo 2",sans-serif'; cx.textAlign = 'center'; cx.fillText('POK SU', W * .62 + 35, wy - 16);
    } else {
      cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(-20, wy - 2, W + 40, 3); cx.fillStyle = '#2E5B66'; [.55, .7].forEach(x => { cx.beginPath(); cx.moveTo(W * x, wy); cx.lineTo(W * x + 22, wy - 12); cx.lineTo(W * x + 44, wy); cx.fill(); }); // a distant fishing boat
      cx.fillStyle = '#2F6B4A'; [.05, .14].forEach(x => { cx.fillRect(W * x, groundY - H * .16, 4, H * .16); cx.beginPath(); cx.moveTo(W * x - 22, groundY - H * .1); cx.lineTo(W * x + 2, groundY - H * .22); cx.lineTo(W * x + 26, groundY - H * .1); cx.fill(); }); // casuarina
    }
    // water body with depth shading
    const wg = cx.createLinearGradient(0, wy, 0, deep); wg.addColorStop(0, pal.w0); wg.addColorStop(1, pal.w1); cx.fillStyle = wg; cx.fillRect(shoreX - 4, wy, W - shoreX + 24, H - wy + 24);
    // light rays and drifting specks give the water some body
    cx.strokeStyle = 'rgba(255,255,255,.07)'; cx.lineWidth = 14; for (let i = 0; i < 5; i++) { const x = shoreX + (W - shoreX) * (i / 5) + Math.sin(t * .4 + i) * 20; cx.beginPath(); cx.moveTo(x, wy); cx.lineTo(x - 50, deep); cx.stroke(); }
    // ground: bank and bed
    const profile = x => { // y of the solid ground at x
      if (x <= shoreX) return groundY;
      const u = clamp((x - shoreX) / (W - shoreX), 0, 1);
      if (ZID === 'tali') return wy + dz * (.15 + .85 * Math.min(1, u * 5)) + Math.sin(x * .05) * 2;
      if (ZID === 'sungai') return wy + dz * (.92 + .08 * u) ;
      return wy + dz * Math.pow(u, .75) ;
    };
    cx.beginPath(); cx.moveTo(-20, H + 20); cx.lineTo(-20, groundY); for (let x = 0; x <= W + 20; x += 8) cx.lineTo(x, (ZID === 'sungai' && x > shoreX - 2 && x < shoreX + 3) ? deep * .98 : profile(x)); cx.lineTo(W + 20, H + 20); cx.closePath();
    const gg = cx.createLinearGradient(0, groundY, 0, H); gg.addColorStop(0, pal.g1); gg.addColorStop(1, pal.bed); cx.fillStyle = gg; cx.fill();
    // bank surface and layers
    cx.fillStyle = pal.g0; cx.fillRect(-20, groundY - 2, shoreX + 22, ZID === 'laut' ? 8 : 12);
    if (ZID === 'sungai') { cx.strokeStyle = 'rgba(40,20,5,.35)'; cx.lineWidth = 3; for (let i = 1; i < 5; i++) { const y = groundY + (deep - groundY) * i / 5; cx.beginPath(); cx.moveTo(-20, y); cx.lineTo(shoreX, y + Math.sin(i) * 6); cx.stroke(); } cx.strokeStyle = '#5A3A1E'; cx.lineWidth = 3; for (let i = 0; i < 4; i++) { cx.beginPath(); cx.moveTo(shoreX - 2, groundY + 8 + i * 16); cx.quadraticCurveTo(shoreX + 12, groundY + 20 + i * 16, shoreX + 6, groundY + 34 + i * 16); cx.stroke(); } }
    if (ZID === 'tali') { cx.strokeStyle = '#4E8A3E'; cx.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = shoreX + 8 + i * 16, y0 = profile(x); cx.beginPath(); cx.moveTo(x, y0); cx.quadraticCurveTo(x + Math.sin(t + i) * 5, y0 - 26, x + 3, y0 - 44 - (i % 3) * 8); cx.stroke(); } } // reeds on the shallow bed
    if (ZID === 'laut') { cx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) { const x = shoreX + Math.sin(t * 1.2 + i) * 10 + i * 4; cx.beginPath(); cx.ellipse(x, wy + 2 + i * 3, 18 - i * 2, 4, 0, 0, 7); cx.fill(); } }
    // water surface line and ripples
    cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 2.4; cx.beginPath(); for (let x = shoreX; x <= W + 10; x += 10) cx.lineTo(x, wy + Math.sin(x * .04 + t * (ZID === 'laut' ? 2.2 : 1.2)) * (ZID === 'laut' ? 4 : 1.6)); cx.stroke();
    // depth ruler on the right edge
    const m = DEPTH_M[ZID]; cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.fillStyle = '#fff'; cx.lineWidth = 2; cx.font = '800 11px Nunito,sans-serif'; cx.textAlign = 'right';
    cx.beginPath(); cx.moveTo(W - 14, wy); cx.lineTo(W - 14, deep); cx.stroke(); for (let i = 0; i <= Math.floor(m); i += (m > 6 ? 3 : 1)) { const y = wy + dz * (i / m); cx.beginPath(); cx.moveTo(W - 14, y); cx.lineTo(W - 22, y); cx.stroke(); cx.fillText(i + ' m', W - 26, y + 4); }
    cx.textAlign = 'center'; cx.font = '800 12px Nunito,sans-serif'; cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillText(zoneName.toUpperCase() + ' · AIR ' + ZONES[zoneName].depth.toUpperCase(), (W + shoreX) / 2, wy - 12 - (ZID === 'tali' ? H * .015 : 0));
    // far-water fish shadows drift past so the depth feels inhabited
    cx.fillStyle = 'rgba(8,24,40,.18)'; for (let i = 0; i < 3; i++) { const fx = shoreX + 40 + ((t * (14 + i * 6) + i * 180) % (W - shoreX - 60)), fy = wy + dz * (.3 + .2 * i) + Math.sin(t + i) * 6; cx.beginPath(); cx.ellipse(fx, fy, 12 + i * 5, 4 + i * 2, 0, 0, 7); cx.fill(); }
  }
  function draw() {
    cx.save(); if (shake > 0) cx.translate(Math.sin(t * 90) * shake * 14, Math.cos(t * 77) * shake * 10);
    const L = lay(); drawScene(L);
    ripples.forEach(r => { cx.strokeStyle = `rgba(255,255,255,${.6 * (1 - r.r / 70)})`; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(r.x, L.wy + 2, r.r, r.r * .22, 0, 0, 7); cx.stroke(); });
    const swing = state === 'cast' ? Math.sin(clamp(castT * 1.6, 0, 1) * Math.PI) : 0, tip = tipAt(L, swing + (state === 'fight' ? Math.sin(t * 22) * .02 * (fight && fight.rush ? 1 : .3) : 0));
    // angler on the bank
    const ax = tip.ax, ay = L.groundY; cx.fillStyle = '#26427A'; cx.beginPath(); cx.moveTo(ax - 14, ay); cx.lineTo(ax - 8, ay - 34); cx.lineTo(ax + 12, ay - 34); cx.lineTo(ax + 16, ay); cx.fill(); cx.fillStyle = '#C99A6E'; cx.beginPath(); cx.arc(ax + 2, ay - 46, 11, 0, 7); cx.fill(); cx.fillStyle = '#F3C24E'; cx.beginPath(); cx.ellipse(ax + 2, ay - 53, 20, 5, 0, 0, 7); cx.fill(); cx.beginPath(); cx.arc(ax + 2, ay - 56, 10, Math.PI, 0); cx.fill();
    cx.strokeStyle = '#3B2A1C'; cx.lineWidth = 6; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(tip.bx, tip.by); cx.lineTo(tip.x, tip.y); cx.stroke(); cx.strokeStyle = '#7A5A3A'; cx.lineWidth = 2.5; cx.stroke();
    drawLine(tip.x, tip.y, fl.x, state === 'idle' ? fl.y : fl.y - 6, state === 'fight' ? 10 : 36);
    // line and hook below the surface, plus the fish
    if (state === 'wait' || state === 'bite') { const hy = hookY(L); cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(fl.x, L.wy); cx.lineTo(fl.x, hy); cx.stroke(); cx.fillStyle = '#C9C2B6'; cx.beginPath(); cx.arc(fl.x, hy, 3, 0, 7); cx.fill();
      if (fish) { const fx = fl.x + Math.cos(t * .9) * (state === 'bite' ? 8 : 46), fy = hy + Math.sin(t * .9) * 6; cx.fillStyle = state === 'bite' ? 'rgba(10,30,50,.55)' : 'rgba(10,40,60,.3)'; cx.beginPath(); cx.ellipse(fx, fy, 16 + fish.cm * .15, 6 + fish.cm * .06, Math.sin(t * .9) * .3, 0, 7); cx.fill(); } }
    if (state === 'fight' && fight) { cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(fl.x, L.wy); cx.lineTo(fight.fx, fight.fy); cx.stroke(); drawFish(cx, fight.fx, fight.fy, .42 + fish.cm / 200, Math.PI + Math.sin(fight.ph) * (fight.rush ? .6 : .25), fish.c); }
    if (state === 'caught') {
      const model = $('fCard').querySelector('canvas').getContext('2d');
      model.clearRect(0, 0, 288, 140);
      drawFish(model, 144, 72, 2.15, Math.sin(st * 2.4) * .85, fish.c);
    }
    { // float on the surface
      const bob = fl.dip * 14, fy = state === 'idle' || state === 'cast' ? fl.y : L.wy; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(fl.x, fy + bob, 8, 0, 7); cx.fill(); cx.fillStyle = '#E03E36'; cx.beginPath(); cx.arc(fl.x, fy + bob - 3, 8, Math.PI, 0); cx.fill(); }
    if (state === 'bite') { cx.fillStyle = '#FFC93C'; cx.font = '800 54px "Baloo 2",sans-serif'; cx.textAlign = 'center'; cx.fillText('!', fl.x, L.wy - 34 - Math.abs(Math.sin(t * 18)) * 10); }
    if (state === 'fight' && fight) { // tension meter and progress
      const mx = 26, my = H * .3, mh = H * .36; cx.fillStyle = 'rgba(10,20,40,.55)'; cx.fillRect(mx, my, 22, mh); cx.fillStyle = 'rgba(80,200,110,.6)'; cx.fillRect(mx, my + mh * (1 - .75), 22, mh * .75); cx.fillStyle = fight.ten > .85 ? '#FF3B30' : '#FFC93C'; const th = mh * clamp(fight.ten, 0, 1); cx.fillRect(mx, my + mh - th, 22, th);
      cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.strokeRect(mx, my, 22, mh); cx.fillStyle = '#fff'; cx.font = '800 11px Nunito,sans-serif'; cx.textAlign = 'center'; cx.fillText('TALI', mx + 11, my - 8);
      cx.fillStyle = 'rgba(10,20,40,.55)'; cx.fillRect(W * .2, 74, W * .6, 14); cx.fillStyle = '#7AE2FF'; cx.fillRect(W * .2, 74, W * .6 * (1 - fight.p), 14); cx.strokeStyle = '#fff'; cx.strokeRect(W * .2, 74, W * .6, 14); }
    cx.restore();
    if (flash > 0) { cx.fillStyle = `rgba(255,255,255,${flash * .5})`; cx.fillRect(0, 0, W, H); }
    if (state === 'bite') { cx.strokeStyle = `rgba(255,201,60,${.5 + Math.sin(t * 20) * .4})`; cx.lineWidth = 10; cx.strokeRect(5, 5, W - 10, H - 10); }
  }
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); draw(); if (!closed) raf = requestAnimationFrame(loop); }

  toIdle();
  motionBtn.onclick = async () => {
    if (motionPending || state !== 'idle') return;
    motionPending = true;
    motion = await enableMotion();
    motionPending = false;
    if (closed || state !== 'idle') return;
    toIdle(motion ? '' : 'Gerakan telefon tak tersedia. Ketik Lontar atau seret ke atas.');
  };
  raf = requestAnimationFrame(loop);
  return { close: () => finish(false), get state() { return state; }, debug: { cast, strike, onMotion, get fight() { return fight; }, set holding(v) { holding = v; } } };
}

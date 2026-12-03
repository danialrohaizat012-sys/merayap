// Fishing minigame for the KST quest (the river is right beside the shop).
// Phone motion: flick the phone forward to cast, flick it up to strike when a fish bites. Holding the screen reels in.
// Fallbacks for desktop or when motion is refused: swipe up (or tap Lontar) to cast, tap TARIK to strike.
// Bites give haptics where the browser allows it (navigator.vibrate on Android; iOS Safari has none, so it also shakes and flashes).
import { sfx } from './sfx.js';

const SPECIES = [ // weight, size range (cm), pull strength, colour
  { n: 'Haruan', w: 30, min: 28, max: 55, pull: .9, c: '#43603C' }, { n: 'Keli', w: 24, min: 20, max: 40, pull: .8, c: '#5B5B63' }, { n: 'Sepat Siam', w: 22, min: 12, max: 22, pull: .55, c: '#D2A94B' },
  { n: 'Puyu', w: 12, min: 10, max: 16, pull: .5, c: '#8A6B3A' }, { n: 'Baung', w: 8, min: 28, max: 50, pull: 1.1, c: '#7A6A52' }, { n: 'Toman', w: 3, min: 50, max: 85, pull: 1.4, c: '#2F4A33', rare: true }, { n: 'Tapah', w: 1, min: 60, max: 110, pull: 1.6, c: '#8E8F95', rare: true },
];
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function pickFish(power) {
  const ws = SPECIES.map(s => s.w * (1 + power * (s.pull - .9) * 1.6)); let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  const sp = SPECIES.find((s, i) => (r -= ws[i]) < 0) || SPECIES[0]; const cm = Math.round(rnd(sp.min, sp.max));
  return { ...sp, cm, value: 10 + Math.round(cm * .5) + (sp.rare ? 40 : 0) };
}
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

/** opts: { need, have, firstCatch, onCatch(fish), onDone(), onClose(), title, storedCatch } */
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
  const motionBtn = $('fMotion');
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
    motionBtn.hidden = motion || typeof DeviceMotionEvent === 'undefined';
    msg(hint || (motion ? '<b>Hayun perlahan untuk dekat, lebih kuat untuk jauh.</b>' :
      '<b>Ketik Lontar</b> · seret pendek untuk dekat, panjang untuk jauh.'));
    act('Lontar', () => cast(.5));
  }
  function cast(p) {
    if (state !== 'idle') return;
    power = p; gestureEnd = 0; peak = 0; state = 'cast'; castT = 0;
    castLabel = p < .33 ? 'Lontaran dekat' : p < .67 ? 'Lontaran sederhana' : 'Lontaran jauh';
    target = { x: W * .46, y: H * (.65 - p * .22) };
    motionBtn.hidden = true; sfx.cast(); buzz(30); act(null); msg(castLabel + '…');
  }
  function startWait() {
    state = 'wait'; st = 0; biteAt = first() ? rnd(1.6, 2.3) : rnd(3, 6.5) * (1.15 - power * .4);
    nibbles = [rnd(.7, 1.2)];
    if (!first() && Math.random() < .6) nibbles.push(rnd(1.4, 1.8));
    fish = pickFish(power);
    if (first() && fish.pull > .9) fish = { ...SPECIES[2], cm: 19, value: 20 };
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
    c.innerHTML = `<canvas class="fmodel" width="288" height="140" aria-hidden="true"></canvas><div class="fn" style="color:${fish.c}">${fish.n}</div><div class="fs">${fish.cm} cm${fish.rare ? ' · <b>JARANG</b>' : ''}</div><div class="fv">${opts.storedCatch ? "Masuk beg · jual di KST" : "+" + fish.value + " Pitis"}</div>`;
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

  // ---- update and draw
  function update(dt) {
    t += dt; st += dt; shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt * 2); ripples.forEach(r => r.r += dt * 60); ripples = ripples.filter(r => r.r < 70);
    if (gestureEnd && performance.now() >= gestureEnd) {
      lastSpike = performance.now(); cast(clamp((peak - 9) / 20, .1, 1));
    }
    const rodX = W * .8, rodY = H * .93;
    if (state === 'cast') { castT += dt / .9; const k = clamp(castT, 0, 1); fl.x = rodX + (target.x - rodX) * k; fl.y = rodY + (target.y - rodY) * k - Math.sin(k * Math.PI) * H * .3; if (castT >= 1) { sfx.splash(); ripples.push({ x: target.x, y: target.y, r: 0 }); startWait(); } }
    else if (state === 'idle') { fl.x = rodX - W * .06; fl.y = H * .86; }
    else if (state === 'wait') { fl.x = target.x; fl.y = target.y + Math.sin(t * 2) * 2;
      for (let i = nibbles.length - 1; i >= 0; i--) if (st > nibbles[i]) { nibbles.splice(i, 1); fl.dip = .5; buzz(25); ripples.push({ x: fl.x, y: fl.y, r: 0 }); }
      fl.dip = Math.max(0, fl.dip - dt * 2); if (st > biteAt) bite(); }
    else if (state === 'bite') { fl.x = target.x + Math.sin(t * 40) * 3; fl.y = target.y + 12; if (st > (first() ? 2.7 : 1.35)) lose('miss'); }
    else if (state === 'fight') { const f = fight; f.rt -= dt; if (f.rt <= 0) { f.rush = !f.rush; f.rt = f.rush ? rnd(.7, 1.5) : rnd(.9, 1.9); if (f.rush) buzz(60); }
      const pull = fish.pull;
      if (holding) { f.ten += (f.rush ? .43 : .18) * pull * (first() ? .68 : 1) * dt; const safe = f.ten < .78; f.p -= (safe ? (first() ? .26 : .2) : .07) * (f.rush ? .45 : 1) * dt; if (Math.floor(t * 9) !== Math.floor((t - dt) * 9)) sfx.reel(); }
      else { f.ten -= .45 * dt; f.p += (f.rush ? .13 : .03) * pull * dt; }
      const warning = f.ten >= .78;
      if (warning !== f.warning) {
        f.warning = warning;
        msg(warning ? '<b class="hot">Lepaskan Karau!</b> Tali terlalu tegang.' : '<b>Tahan Karau.</b> Lepaskan bila meter tali hampir merah.');
      }
      f.ten = clamp(f.ten, 0, 1.05); f.ph += dt * (f.rush ? 5 : 1.6); f.x = W * .5 + Math.sin(f.ph) * W * (f.rush ? .3 : .12); fl.x = f.x; fl.y = H * (.45 + (1 - f.p) * .3 + .04);
      if (f.rush && holding && Math.floor(t * 6) !== Math.floor((t - dt) * 6)) buzz(30);
      if (f.ten >= 1) lose('snap'); else if (f.p >= 1) lose('escape'); else if (f.p <= .02) win(); }

  }
  function drawLine(x0, y0, x1, y1, sag) { cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(x0, y0); cx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); cx.stroke(); }
  function draw() {
    cx.save(); if (shake > 0) cx.translate(Math.sin(t * 90) * shake * 14, Math.cos(t * 77) * shake * 10);
    const wy = H * .38, sky = cx.createLinearGradient(0, 0, 0, wy); sky.addColorStop(0, '#FF9E5E'); sky.addColorStop(1, '#FFE3A3'); cx.fillStyle = sky; cx.fillRect(-20, -20, W + 40, wy + 20);
    cx.fillStyle = '#FFF3C4'; cx.beginPath(); cx.arc(W * .78, wy * .5, 34, 0, 7); cx.fill();
    cx.fillStyle = '#3F6B4A'; cx.beginPath(); cx.moveTo(-20, wy); for (let x = -20; x <= W + 20; x += 20) cx.lineTo(x, wy - 26 - Math.sin(x * .02) * 14); cx.lineTo(W + 20, wy); cx.fill();
    cx.fillStyle = '#7A4A2E'; cx.fillRect(W * .06, wy - 46, 78, 46); cx.fillStyle = '#B5251E'; cx.beginPath(); cx.moveTo(W * .06 - 8, wy - 46); cx.lineTo(W * .06 + 39, wy - 74); cx.lineTo(W * .06 + 86, wy - 46); cx.fill(); cx.fillStyle = '#FFF7E6'; cx.font = '800 15px "Baloo 2",sans-serif'; cx.textAlign = 'center'; cx.fillText('KST', W * .06 + 39, wy - 18);
    const wg = cx.createLinearGradient(0, wy, 0, H); wg.addColorStop(0, '#3DA2B8'); wg.addColorStop(1, '#0F4660'); cx.fillStyle = wg; cx.fillRect(-20, wy, W + 40, H - wy + 20);
    cx.strokeStyle = 'rgba(255,255,255,.14)'; cx.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = wy + 14 + i * (H - wy) / 9, a = 6 + i * 2; cx.beginPath(); for (let x = 0; x <= W; x += 14) cx.lineTo(x, y + Math.sin(x * .03 + t * 1.4 + i) * a * .4); cx.stroke(); }
    ripples.forEach(r => { cx.strokeStyle = `rgba(255,255,255,${.6 * (1 - r.r / 70)})`; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(r.x, r.y + 4, r.r, r.r * .35, 0, 0, 7); cx.stroke(); });
    if (fish && (state === 'wait' || state === 'bite')) { const fx = fl.x + Math.cos(t * .9) * 46, fy = fl.y + 30 + Math.sin(t * .9) * 8; cx.fillStyle = 'rgba(10,40,60,.35)'; cx.beginPath(); cx.ellipse(fx, fy, 22, 8, Math.sin(t * .9) * .3, 0, 7); cx.fill(); }
    const rodX = W * .8, rodY = H * .93, k = state === 'cast' ? Math.sin(clamp(castT * 1.6, 0, 1) * Math.PI) : 0, ang = -1.05 + k * -.7 + (state === 'fight' ? Math.sin(t * 22) * .03 * (fight && fight.rush ? 1 : .3) : 0), rl = Math.min(W, H) * .55;
    const tipX = rodX + Math.cos(ang) * rl * 1.05 - rl * .4, tipY = rodY + Math.sin(ang) * rl; cx.strokeStyle = '#3B2A1C'; cx.lineWidth = 7; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(rodX + 30, rodY + 20); cx.lineTo(tipX, tipY); cx.stroke(); cx.strokeStyle = '#7A5A3A'; cx.lineWidth = 3; cx.stroke();
    drawLine(tipX, tipY, fl.x, fl.y, state === 'fight' ? 18 : 60);
    if (state === 'fight' && fight) drawFish(cx, fl.x, fl.y + 22, .48 + fish.cm / 180, Math.sin(fight.ph) * (fight.rush ? .8 : .32), fish.c);
    if (state === 'caught') {
      const model = $('fCard').querySelector('canvas').getContext('2d');
      model.clearRect(0, 0, 288, 140);
      drawFish(model, 144, 72, 2.15, Math.sin(st * 2.4) * .85, fish.c);
    }
    { // Float
      const bob = fl.dip * 14; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(fl.x, fl.y + bob, 8, 0, 7); cx.fill(); cx.fillStyle = '#E03E36'; cx.beginPath(); cx.arc(fl.x, fl.y + bob - 3, 8, Math.PI, 0); cx.fill(); }
    if (state === 'bite') { cx.fillStyle = '#FFC93C'; cx.font = '800 54px "Baloo 2",sans-serif'; cx.textAlign = 'center'; cx.fillText('!', fl.x, fl.y - 30 - Math.abs(Math.sin(t * 18)) * 10); }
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

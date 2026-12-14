import { createClockFace } from './clockFace.js';
import { buildKbMall } from './kbMallModel.js';
import { buildIkanBakar } from './ikanBakarModel.js';
import { showMall } from './mall.js';
import { flowingWater, dressBoats, positionBoat } from './river.js';
import { openPlates, setCarPlate } from './plates.js';
import { createFx } from './fishfx.js';
import { setupTraffic, loadSedans, nationalCar, roundaboutRoute, LANES, buildAmbulance } from './traffic.js';
// Heavy, rarely-needed modules load on demand so the first screen stays light on cheap phones.
const lazy = (load, name) => (...a) => load().then(m => m[name](...a)).catch(e => { console.warn('lazy load failed', e); try { toast('Tak dapat muat permainan. Semak sambungan internet, kemudian cuba lagi.'); } catch (_) {} mode = 'city'; return { win: false }; });
const openPenalties = lazy(() => import('./penalties.js'), 'openPenalties');
const playBatik = lazy(() => import('./batik.js'), 'playBatik');
const playMini = lazy(() => import('./minigames.js'), 'playMini');
import { propMat, airlinerGeo, terminalGeo, towerGeo, groundVehicleGeo, shophouseGeo, houseGeo, palmGeo, rainTreeGeo, mangoGeo } from './props3d.js';
import { put as kPutRaw } from './kartprops.js';
// The venue props load asynchronously, i.e. after map v2 has already slid the circuit by (+15, +18); give them the same slide
const kPut = (parent, name, o) => kPutRaw(parent, name, Object.assign({}, o, { x: o.x + 15, z: o.z + 18 }));
// @ts-nocheck
// MerayapKB game (prototype port). Plain JS module; typed modules live in src/lib.
import * as THREE from 'three';
import KEL from '../data/kelantan.json';
import { buildTumpatTerrain, tumpatContains, TUMPAT_BOUNDS, TUMPAT_SPAWN, paintTumpat } from './tumpat.js';
import { KB_GROUND, KB_BOUNDS, districtShape, buildDistrictContext, paintGeography } from './geography.js';
import { CITY_ZOOM_MAX, CITY_STREET_MAX, MAP_FOV, clampZoom, pinchZoom, overviewPose } from './cityzoom.js';
// Keep the new district closed to players until the story and bridge repair are ready.
// TUMPAT_OPEN stays false until the Tumpat map is ready and the owner approves. The repaired bridge (flags.jambatan 3) is the only way across, so this one switch is all that is needed.
const TUMPAT_OPEN = false;
const TUMPAT_PREVIEW = TUMPAT_OPEN || (import.meta.env.DEV && new URLSearchParams(location.search).has('tumpat'));
import * as CH from './chars.js';
import { createOnline, EMOTES } from './online.js';
import { submitScore, openBoard } from './board.js';
import { createSky } from './sky.js';
import * as CB from './chibi.js';
import { createOyen } from './oyen.js';
import { mountStats, startPresence } from '../lib/stats';
import { initI18n, getLang, setLang, t as T_ } from '../lib/i18n';
import { playGrill } from './grill2.js';
import { mergeStatic } from './staticmerge.js';
import { BOOKS } from './books.js';
import { playKopi } from './kopi3d.js';
import { playSeaTrip } from './seatrip.js';
import { startPhoto } from './photo.js';
import { nightTask, claimNight, nightReady, daily, taskOf, dailyAdd, ready, readyCount, allDone, claim, claimBonus, runPay, marketLeft, marketUse, MKT_QUOTA, RUNS_FULL, ALL_BONUS, BADGE, myDay } from './daily.js';
import { buildFishingBoat } from './fishboat.js';
import { openFishDex } from './fishdex.js';
import { playJala, baitYield, BAIT_LABEL } from './fishtools.js';
import { EN_GAME, PAT_GAME } from '../lib/i18n-en-game';
initI18n(EN_GAME, PAT_GAME); mountStats(); startPresence();
import { sfx, ambience } from './sfx.js';
const startFishing = lazy(() => import('./fishing.js'), 'startFishing');
import { RODS, ROD_ORDER, BAITS, BAIT_ORDER, ZONES, ZONE_ORDER, SPECIES, canFish, seasonOf, pickFish } from './fishdata.js';
import { startRace } from './kart.js';
import { openLobby } from './kartnet.js';
const playFps = lazy(() => import('./fps.js'), 'playFps');
import CHANGELOG from '../data/changelog.json';
import { music } from './audio.js';
import { openGaraj } from './garaj.js';
import { CARS, CAR_ORDER, BIKE_ORDER, TRADE_IN, buildCar, stepCar, carPreview } from './drive.js';
import { loadPack, loadScooter, scooterCar } from './packcars.js';
import { openTackle } from './tackle.js';
import { guardEmoji, ic } from './icons.js';
import { buildMinHouse } from './minhouse.js';
import { playKayak } from './kayak.js';
import { playAtv } from './atv.js';
import { loadAtvModel } from './atvworld.js';
import { queueSync, loadProgress, flushNow } from '../lib/sync';
import { supabase, ensureSession, signInWithGoogle, isInAppBrowser, startErrorReporting, accountInfo, signOut } from '../lib/supabase';
import { getMyPlayer, claimPerintis, fmtNo } from '../lib/player';
import { buildGrid, findPath, progress, sample as sampleRoute } from './nav.js';
import { createMap, etaText } from './mapui.js';
import { createBersih } from './bersih.js';

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');

/* ---------------- save ---------------- */
// Garaj Danial: carport beside Rumah Danial, open to the east so the car rolls out onto AH18. Not a passport place, only a navigation target.
const PAYA = { name: 'Paya Kampung', kind: 'l', x: 122, z: 205, r: 9, at: [122, 216], pos: new THREE.Vector3(122, 4, 205) }; // swamp pond for fishing (south of the town)
const SHOP = { name: 'Kedai Pancing Pak Leh', x: 122, z: 186, at: [122, 193] }; // fishing shop beside Paya Kampung
const GARAGE = { name: 'Garaj Danial', kind: 'l', x: 117.2, z: 79.5, at: [122.5, 79.5], r: 12 }; GARAGE.pos = new THREE.Vector3(GARAGE.x, 6, GARAGE.z);
const garageRoof = [], cafeRoof = []; // roof materials, faded when the player is close
// driving-test course on the east road beside JPJ, final (map v2) coordinates; Malaysia drives on the left: eastbound = north lane, westbound = south lane
const JT = { start: [47, -48.5], uturn: [102, -45], stopX: 71, bay: { x: 50.5, z: -36.3 }, zone: [72, 101], limit: 41, maxPen: 10, time: 300, lane: [-48.5, -41.5], xr: [30, 108], road: -45, gates: [[80, -49.6], [88, -47.4], [96, -49.6]], gateW: 2.3, finish: [101, -48.5], quiet: [28, 114, -62, -28] };
let jt = null, jtMark = null, jtLamp = null; const jtCones = []; // roof materials, faded when the player is close so the car stays visible from the high camera
const SAVE_KEY = 'merayapkb-v1';
let S = { kupang: 100, stamps: [], watak: null, arrival: null, mission: 0, bag: false, items: [], wp: null, look: null, licence: false, flags: {} };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
function storeProgress() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
const dAdd = (k, n = 1) => { if (dailyAdd(S, k, n)) { save(); dailyDot(); } };
const dailyDot = () => {
  const n = readyCount(S), e = document.getElementById('dDot'); if (e) { e.hidden = !n; e.textContent = n; }
  const st = daily(S), c = document.getElementById('dChip'); // the always-visible Buku Misi chip under the quest card
  if (c) { document.getElementById('dChipN').textContent = st.ids.filter(id => st.claimed[id]).length + '/' + st.ids.length; c.classList.toggle('ready', n > 0); document.getElementById('dChipDot').hidden = !n; }
};
const noteVisit = p => { // "visit 3 different places" counts each place once a day
  const d = myDay(), v = S.flags.vis && S.flags.vis.d === d ? S.flags.vis : (S.flags.vis = { d, n: [] });
  if (!v.n.includes(p.name)) { v.n.push(p.name); dAdd('visit', 1); }
};
const save = () => { S.updated_at = new Date().toISOString(); storeProgress(); queueSync(S); };
// Google login also controls gameplay access during the closed beta.
let PLAYER = null; // { player_no, title } once signed in with Google
const playerLabel = player => (player.title === 'Perintis' ? 'Perintis (beta tester)' : player.title) + ' ' + fmtNo(player.player_no);
const isDanial = () => PLAYER?.title === 'Pengasas' && PLAYER.player_no === 1;
function showPlayer(p) {
  const wasDanial = isDanial();
  PLAYER = p; const b = $('playerBadge');
  if (wasDanial !== isDanial() && S.watak) {
    buildPlayer();
    if (mode === 'look') {
      $('lkName').value = S.nick || '';
      lkApply();
    }
  }
  updatePlayAccess();
  if (!p) { b.hidden = true; return; }
  b.textContent = playerLabel(p); b.hidden = false;
  $('perintisLink').hidden = p.title !== 'Pemain';
  if (p.title !== 'Pemain') $('perintisForm').hidden = true;
}
// Closed beta requires an approved account until the public launch at midnight in Malaysia.
const SIGNUP_OPEN_AT = Date.UTC(2026, 11, 11, 16, 0);
const signupOpen = () => Date.now() >= SIGNUP_OPEN_AT || (typeof location !== 'undefined' && /[?&]open=1\b/.test(location.search) && import.meta.env.DEV);
const BETA_KEY = 'merayap_beta_code';
const isBeta = p => p?.title === 'Perintis' || p?.title === 'Pengasas';
const BETA_START_AT = Date.UTC(2026, 11, 6, 16, 0); // Perintis beta starts 7 Dis 2026 00:00 Malaysia; Pengasas is never restricted
const betaStarted = () => Date.now() >= BETA_START_AT;
const EARLY_PERINTIS = [52]; // Perintis allowed to test before the beta starts (#52 Alya); the server already lets every Perintis save
const betaOpenFor = p => betaStarted() || (p?.title === 'Perintis' && EARLY_PERINTIS.includes(p.player_no));
const canPlay = () => signupOpen() || PLAYER?.title === 'Pengasas' || (betaOpenFor(PLAYER) && isBeta(PLAYER));
let signedInWithGoogle = false;
let kakiLink = ''; // WhatsApp community invite, set by admin and fetched from Supabase (public RPC)
function updatePlayAccess() {
  const play = canPlay();
  $('lnkKaki').hidden = !(play && kakiLink);
  $('playGate').hidden = play;
  if (!play) $('playGate').textContent = isBeta(PLAYER) && !betaOpenFor(PLAYER)
    ? 'Nombor Perintis kau dah disimpan. Beta bermula 7 Disember 2026, jumpa nanti!'
    : signedInWithGoogle
    ? 'Akaun ini belum ada akses. Masukkan kod jemputan Perintis.'
    : 'Akses main buat masa ini untuk Perintis yang dijemput. Log masuk dengan Google.';
  $('startBtn').hidden = !play || !!S.watak; // returning players only see Sambung: the character pick and arrival draw happen once
  $('contBtn').hidden = !play || !S.watak;
  $('profBtn').hidden = !play || !S.watak;
}
updatePlayAccess();
if (supabase) {
  // The session lives in this browser's storage, so players stay signed in until they press Log keluar.
  let accountRevision = 0;
  async function refreshAccount() {
    const revision = accountRevision;
    const a = await accountInfo();
    if (revision !== accountRevision) return;
    const google = a?.kind === 'google';
    let pl = null;
    if (google) {
      pl = await getMyPlayer();
      if (revision !== accountRevision) return;
      let pending = null; try { pending = localStorage.getItem(BETA_KEY); } catch (e) {}
      if (pending && !isBeta(pl)) { const r = await claimPerintis(pending); if (r.ok) { pl = r.player; toast('Selamat datang, ' + playerLabel(pl) + '!'); } else toast(r.error); }
      try { localStorage.removeItem(BETA_KEY); } catch (e) {}
    }
    if (revision !== accountRevision) return;
    signedInWithGoogle = google;
    $('googleBtn').hidden = google;
    $('googleBtn').textContent = signupOpen() ? 'Simpan progres dengan Google' : 'Log masuk Perintis';
    $('perintisLink').hidden = !google || isBeta(pl);
    if (!google) $('perintisForm').hidden = true;
    $('acct').hidden = !google;
    if (google) {
      $('acctName').textContent = a.name || 'akaun Google'; ACCT_NAME = a.name || null;
      if (!signupOpen() && !isBeta(pl)) { showPlayer(pl); return; }
      const srv = await loadProgress(a.id).catch(() => null);
      if (revision !== accountRevision) return;
      if (srv && mode === 'title') {
        // Use timestamps for current saves. Prefer the more advanced copy for legacy saves.
        const localTime = Date.parse(S.updated_at || ''), serverTime = Date.parse(srv.updated_at || '');
        const serverIsCurrent = Number.isFinite(localTime) && Number.isFinite(serverTime)
          ? serverTime >= localTime
          : srv.stamps.length + srv.mission >= S.stamps.length + S.mission;
        if (S.fresh && !serverIsCurrent) queueSync(S);
        else if (!S.watak || serverIsCurrent) {
          Object.assign(S, srv);
          storeProgress();
        } else if (S.updated_at) queueSync(S);
      }
      showPlayer(pl);
    } else showPlayer(null);
  }
  let accountRefresh = Promise.resolve();
  const scheduleAccountRefresh = () => {
    accountRefresh = accountRefresh.then(refreshAccount).catch(error => console.warn('[merayap] account check failed', error));
  };
  scheduleAccountRefresh();
  supabase.auth.onAuthStateChange(ev => {
    if (ev === 'SIGNED_OUT') {
      accountRevision++;
      const leaveGame = !signupOpen() && mode !== 'title';
      signedInWithGoogle = false;
      showPlayer(null);
      if (leaveGame) { location.reload(); return; }
    }
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED') scheduleAccountRefresh();
  });
  $('googleBtn').onclick = () => {
    if (signupOpen()) { loginGoogle(); return; }
    $('lockNote').hidden = false; $('betaLogin').hidden = false; $('perintisForm').hidden = !$('perintisForm').hidden; // locked: beta testers use a code or an existing account
  };
  $('betaLogin').onclick = () => loginGoogle();
  $('logoutBtn').onclick = async () => { await signOut(); toast('Dah log keluar. Progres masih ada dalam akaun Google kau.'); };
  $('perintisLink').onclick = () => { $('perintisForm').hidden = !$('perintisForm').hidden; };
  $('perintisForm').onsubmit = async e => {
    e.preventDefault(); const msg = $('perintisMsg'), code = $('perintisCode').value.trim();
    if (!signedInWithGoogle) { // Keep the code through the Google redirect.
      try { localStorage.setItem(BETA_KEY, code); } catch (er) {} msg.textContent = 'Membuka log masuk Google…'; loginGoogle(); return;
    }
    msg.textContent = 'Menyemak kod…';
    const r = await claimPerintis(code);
    if (r.ok) { showPlayer(r.player); msg.textContent = ''; toast('Selamat datang, ' + playerLabel(r.player) + '!'); }
    else msg.textContent = r.error;
  };
}

/* ---------------- "Apa baru": public changelog ---------------- */
const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const fmtDate = d => { const [y, mo, da] = d.split('-').map(Number); return da + ' ' + MONTHS[mo - 1] + ' ' + y; };
const VER = CHANGELOG[0].v;
let seenVer = null; try { seenVer = localStorage.getItem('merayap_seen_ver'); } catch (e) {}
$('verLine').textContent = 'Versi ' + VER + ' · ' + fmtDate(CHANGELOG[0].d) + ' · BinaLab';
$('newDot').hidden = seenVer === VER;
$('newBtn').onclick = () => {
  const el = $('whatsnew'), days = new Set(CHANGELOG.map(c => c.d)).size;
  el.innerHTML = `<div class="wn"><div class="eyebrow">Apa baru</div><div class="tag" style="font-size:30px">${CHANGELOG.length} kemas kini dalam ${days} hari</div>
    <div class="small">Ini yang berubah, paling baru di atas.</div>
    ${CHANGELOG.slice(0, 12).map(c => `<article><h4><small>v${c.v}</small>${c.title}</h4><time>${fmtDate(c.d)} · ${c.t}</time><ul>${c.items.map(i => `<li>${i}</li>`).join('')}</ul></article>`).join('')}
    <a class="small" href="/#apa-baru" style="color:var(--gold)">Lihat semua di merayap.my</a><div class="small" style="opacity:.7;margin-top:6px">Rujukan susun atur jalan: data peta <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" style="color:var(--gold)">© OpenStreetMap contributors</a>.</div><button class="btn" id="wnClose">Tutup</button></div>`;
  el.hidden = false; el.scrollTop = 0; $('wnClose').onclick = () => { el.hidden = true; };
  try { localStorage.setItem('merayap_seen_ver', VER); } catch (e) {} $('newDot').hidden = true;
};

/* ---------------- music: starts on the first tap (browsers need a gesture), mute switch remembered ---------------- */
const sndIcon = on => on ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6"/></svg>';
function syncSnd(muted) {
  $('nSnd').innerHTML = sndIcon(!muted) + '<span>' + (muted ? 'Senyap' : 'Muzik') + '</span>';
  $('sndLine').textContent = muted ? 'Muzik: tutup (ketik untuk buka)' : 'Muzik: buka (ketik untuk senyap)';
}
music.onChange(syncSnd); syncSnd(music.muted);
function setQual(q, persist = true) { QUAL = q; if (persist) { try { localStorage.setItem('merayap_q', q); } catch (e) {} } renderer.setPixelRatio(Math.max(.75, (q === 'rendah' ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)) * dynScale)); renderer.shadowMap.enabled = q !== 'rendah'; sun.castShadow = q !== 'rendah'; [city, stateScene, lookScene].forEach(sc => sc.traverse(o => { if (o.material) [].concat(o.material).forEach(x => x.needsUpdate = true); })); if (typeof resize === 'function') resize(); $('qLine').textContent = 'Grafik: ' + (q === 'rendah' ? 'rendah (telefon ringan)' : 'biasa') + ' · ketik untuk tukar'; }
{ const ll = $('langLine'); ll.textContent = getLang() === 'en' ? 'Language: English · tap to change' : 'Bahasa: BM · ketik untuk tukar'; ll.onclick = () => setLang(getLang() === 'en' ? 'ms' : 'en'); }
$('qLine').onclick = () => setQual(QUAL === 'rendah' ? 'biasa' : 'rendah');
$('nSnd').onclick = () => music.toggle(); $('sndLine').onclick = () => music.toggle();
// iPhones mute Web Audio when the silent switch is on, unless the page counts as media playback. Mark it as playback and loop a silent clip.
let silentEl = null;
// 1s of near-silence (+-1 LSB dither, so WebKit treats it as real audio) built at runtime as a WAV data URI
function silentWav() { const sr = 22050, n = sr, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer); const w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, (i % 3) - 1, true); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return 'data:audio/wav;base64,' + btoa(s); }
function iosPlayback() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (silentEl) { if (silentEl.paused) silentEl.play().catch(() => {}); return; }
  try { silentEl = new Audio(silentWav()); silentEl.loop = true; silentEl.volume = 1; silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('x-webkit-airplay', 'deny'); silentEl.play().catch(() => { silentEl = null; }); } catch (e) {}
}
function wakeAudio() {
  if (!music.muted) iosPlayback();
  if (!music.muted && music.ctx?.state !== 'running') music.start();
  sfx.unlock();
}
window.addEventListener('click', wakeAudio, true); window.addEventListener('touchstart', wakeAudio, { capture: true, passive: true }); window.addEventListener('touchend', wakeAudio, true); document.addEventListener('pageshow', () => { if (!music.muted && music.ctx && music.ctx.state !== 'running') music.ctx.resume().catch(() => {}); });
// ?snd=debug shows the audio state on screen (for phones where the sound is missing)
if (/[?&]snd=debug/.test(location.search)) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;background:rgba(0,0,0,.8);color:#7CFC9A;font:11px/1.4 monospace;padding:6px 8px;border-radius:8px;pointer-events:none;max-width:90vw'; document.body.appendChild(d); setInterval(() => { d.textContent = [`muzik: ${music.ctx ? music.ctx.state : 'belum'}  sfx: ${sfx.state()}  bisu: ${music.muted}`, `audioSession: ${navigator.audioSession ? navigator.audioSession.type : 'tiada'}  silent: ${silentEl ? (silentEl.paused ? 'jeda' : 'main') : 'tiada'}`, `kadar: ${music.ctx ? music.ctx.sampleRate : '-'}`].join('\n'); d.style.whiteSpace = 'pre'; }, 400); }
// every button, card and chip gets a soft tap sound
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('button, .btn, .ch, .card, .ticket, .sw'); if (!t || t.disabled) return; if (t.id === 'arriveBtn') sfx.coin(); else if (/close|Close|Rawak|back/.test(t.id + ' ' + t.className)) sfx.back(); else sfx.click(); }, true);
window.addEventListener('keydown', wakeAudio, true);
const nightNow = () => { const t = myMinutes(); return t < 390 || t >= 1170; };
setInterval(() => music.setMood(nightNow() ? 'night' : 'day'), 15000);

/* ---------------- renderer ---------------- */
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
// graphics quality: 'rendah' for cheap phones (1x pixels, no shadows), 'biasa' otherwise. Chosen automatically the first time.
let dynScale = 1; let QUAL = 'biasa'; try { QUAL = localStorage.getItem('merayap_q') || ((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ? 'rendah' : 'biasa'); } catch (e) {}
renderer.setPixelRatio(QUAL === 'rendah' ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = QUAL !== 'rendah';
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const C = (h) => new THREE.Color(h);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0, flatShading: true }, o));

let W = 1, H = 1;
const camOffL = new THREE.Vector3(), camOffP = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
function resize() {
  W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
  renderer.setSize(W, H, false);
  if (cityCam) cityCam.fov = W > H * 1.2 ? 48 : 40;
  [stateCam, cityCam].forEach(c => { if (c) { c.aspect = W / H; c.updateProjectionMatrix(); } }); if (typeof raceCtl !== 'undefined' && raceCtl) raceCtl.resize(W, H);
}

/* ---------------- labels ---------------- */
const labelsEl = $('labels');
function makeLabel(html, cls, sub) {
  const d = document.createElement('div'); d.className = 'lbl';
  d.innerHTML = `<div class="b ${cls}">${html}</div><div class="t"></div>` + (sub ? `<div class="sub">${sub}</div>` : '');
  labelsEl.appendChild(d); return d;
}
const v3 = new THREE.Vector3();
function placeLabel(el, pos, cam, maxDist) {
  v3.copy(pos).project(cam);
  const dist = cam.position.distanceTo(pos);
  if (v3.z > 1 || v3.x < -1.2 || v3.x > 1.2 || v3.y < -1.2 || v3.y > 1.3 || (maxDist && dist > maxDist)) { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  el.style.left = ((v3.x + 1) / 2 * W) + 'px'; el.style.top = ((1 - v3.y) / 2 * H) + 'px';
}

/* ================= STATE MAP (Kelantan) ================= */
const stateScene = new THREE.Scene();
stateScene.background = C('#0E2242');
stateScene.fog = new THREE.Fog('#0E2242', 22, 55);
const stateCam = new THREE.PerspectiveCamera(38, 1, 0.1, 500);
const SK = 0.06; // km -> units
stateScene.add(new THREE.HemisphereLight('#BFD8FF', '#1A1B3A', .75 * Math.PI));
const sSun = new THREE.DirectionalLight('#FFE2B0', 1.0 * Math.PI); sSun.position.set(-8, 14, 6); stateScene.add(sSun);

const seaGeo = new THREE.PlaneGeometry(440, 440, 64, 64); seaGeo.rotateX(-Math.PI / 2);
const seaBase = seaGeo.attributes.position.array.slice();
const sea = new THREE.Mesh(seaGeo, mat('#123F66', { roughness: .5, flatShading: true }));
sea.position.set(35, -0.05, 8); stateScene.add(sea);

function shapeFrom(pts, s, shrink) {
  let cx = 0, cz = 0; pts.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= pts.length; cz /= pts.length;
  const sh = new THREE.Shape();
  pts.forEach((p, i) => {
    const x = (cx + (p[0] - cx) * shrink) * s, z = (cz + (p[1] - cz) * shrink) * s;
    i ? sh.lineTo(x, -z) : sh.moveTo(x, -z);
  });
  return { sh, cx: cx * s, cz: cz * s };
}
function extrude(pts, s, depth, m, shrink = 1) {
  const { sh, cx, cz } = shapeFrom(pts, s, shrink);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 1 });
  g.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.userData.c = new THREE.Vector3(cx, depth, cz); return mesh;
}
const districtMeshes = {};
Object.entries(KEL.cells).forEach(([name, pts]) => {
  const isKB = name === 'Kota Bharu';
  const m = extrude(pts, SK, isKB ? .7 : .3, isKB ? mat('#7DBB4A') : mat('#3A4A78'), .975);
  m.userData.name = name; stateScene.add(m); districtMeshes[name] = m;
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), new THREE.LineBasicMaterial({ color: isKB ? '#FFC93C' : '#7F8DB0' }));
  stateScene.add(e);
});
const kbPos = new THREE.Vector3(KEL.towns['Kota Bharu'][0] * SK, .75, KEL.towns['Kota Bharu'][1] * SK);
// tiny town on KB tile
(function () {
  const g = new THREE.BoxGeometry(.09, .1, .09), im = new THREE.InstancedMesh(g, mat('#FFF3DC'), 26), o = new THREE.Object3D();
  const cols = ['#FFF3DC', '#E9A96B', '#9FD3C7', '#E03E36', '#FFC93C'];
  for (let i = 0; i < 26; i++) {
    o.position.set(kbPos.x + (Math.random() - .5) * .5, .8, kbPos.z + (Math.random() - .5) * .45);
    o.scale.set(1, .6 + Math.random() * 1.6, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(cols[i % 5]));
  }
  stateScene.add(im);
})();
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }));
beam.position.set(kbPos.x, 3.4, kbPos.z); stateScene.add(beam);
const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .04, 8, 40), new THREE.MeshBasicMaterial({ color: '#FFC93C' }));
ring.rotation.x = Math.PI / 2; ring.position.set(kbPos.x, .8, kbPos.z); stateScene.add(ring);
// clouds over the unexplored districts
const clouds = [];
(function () {
  const cm = new THREE.MeshStandardMaterial({ color: '#C9D2EA', roughness: 1, flatShading: true, transparent: true, opacity: .38 });
  Object.entries(KEL.cells).forEach(([name, pts]) => {
    if (name === 'Kota Bharu') return;
    const c = districtMeshes[name].userData.c, n = Math.max(1, Math.round(pts.length / 12));
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.25 + Math.random() * .25, 0), cm); s.position.set(j * .3 - .45, Math.random() * .12, Math.random() * .2); g.add(s); }
      g.position.set(c.x + (Math.random() - .5) * 2.2, .9 + Math.random() * .4, c.z + (Math.random() - .5) * 2.2); g.scale.setScalar(.58);
      g.userData.ph = Math.random() * 6; stateScene.add(g); clouds.push(g);
    }
  });
})();
const stateLabels = [];
// the real district shapes are small in the north, so spread their labels to avoid overlap (world units)
const LABEL_OFF = { Tumpat: [-1.5, -.2], 'Pasir Mas': [-1.8, .1], Bachok: [.5, -.5], 'Pasir Puteh': [.7, .6], Machang: [.3, 1.0], 'Tanah Merah': [-1.9, .8], Jeli: [-1.5, 1.3], 'Kuala Krai': [.7, 1.5] };
Object.entries(KEL.towns).forEach(([name, p]) => {
  const isKB = name === 'Kota Bharu';
  const el = isKB ? makeLabel('Kota Bharu · Masuk', 'kb') : makeLabel('&#128274; ' + name, 'x');
  if (isKB) el.querySelector('.b').addEventListener('click', () => enterCity());
  const lo = LABEL_OFF[name] || [0, 0];
  stateLabels.push({ el, pos: new THREE.Vector3(p[0] * SK + (isKB ? .4 : lo[0]), isKB ? 2.6 : .45, p[1] * SK - (isKB ? .6 : -lo[1])) });
});
const STATE_HOME = new THREE.Vector3(0, 0, -.3);
const SZ_MIN = .55, SZ_MAX = 1.45;
const stateTarget = STATE_HOME.clone();
let stateOrbit = 0;
let stateZoomT = 0, stateZooming = false;
let camPitch = 0; // city view: how far the camera tilts up toward the sky (world units on the look target)
let sz = 1, stateTween = null, stateHinted = false, stateYaw = 0, cityYaw = 0, yawTween = null, cityHinted = false;

/* ================= CITY (Kota Bharu) ================= */
const city = new THREE.Scene();
const cityCam = new THREE.PerspectiveCamera(40, 1, 0.5, 600);
// Game time is real Malaysia time (UTC+8), whatever the phone's timezone says.
const MYT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', hour12: false });
let timeOverride = null; // dev/testing only
function myMinutes() {
  if (timeOverride != null) return timeOverride;
  const p = MYT.formatToParts(new Date()); return (+p.find(x => x.type === 'hour').value % 24) * 60 + +p.find(x => x.type === 'minute').value;
}
const fmtMin = t => { const h = Math.floor(t / 60) % 24, mi = t % 60, h12 = h % 12 || 12, mm = mi ? '.' + String(mi).padStart(2, '0') : ''; return h12 + mm + (h === 12 && !mi ? ' tengah hari' : h < 12 && h !== 0 ? ' pagi' : h === 0 ? ' malam' : h < 19 ? ' petang' : ' malam'); };
// [hour, sky, hemi colour, hemi intensity, sun colour, sun intensity]
const SKY = [[0, '#1B2550', '#6C7BC2', .55, '#9FB0FF', .45], [5.6, '#1B2550', '#6C7BC2', .55, '#9FB0FF', .45], [6.3, '#5A5F9A', '#9AA6E0', .6, '#FFB98A', .55], [7, '#E9946A', '#FFE0C0', .7, '#FFC79A', .8],
  [8, '#7EC3E3', '#FFFFFF', .8, '#FFF1D6', 1.05], [17, '#7EC3E3', '#FFFFFF', .8, '#FFF1D6', 1.05], [18.3, '#E9946A', '#FFE0C0', .7, '#FFC79A', .8], [19.2, '#5A5F9A', '#9AA6E0', .6, '#FFB98A', .55],
  [20, '#1B2550', '#6C7BC2', .55, '#9FB0FF', .45], [24, '#1B2550', '#6C7BC2', .55, '#9FB0FF', .45]];
const cityHemi = new THREE.HemisphereLight('#FFFFFF', '#7A8A50', .8 * Math.PI);
city.background = C('#7EC3E3'); city.fog = new THREE.Fog(0x7EC3E3, 120, 260); city.add(cityHemi);
const sun = new THREE.DirectionalLight('#FFF1D6', 1.05 * Math.PI);
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
// the sky dome (sky.js) draws the sun, moon, clouds and stars from the real clock; the sun/moon light follows it
const skyDome = createSky({ scene: city, quality: QUAL === 'rendah' ? 0 : 1 }), lightDir = new THREE.Vector3(-.4, .8, .3).normalize(); let skyHours = 12;
function applySky() {
  const hf = myMinutes() / 60; let i = 0; while (i < SKY.length - 2 && hf >= SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], t = Math.min(1, Math.max(0, (hf - a[0]) / (b[0] - a[0])));
  skyHours = hf + (timeOverride == null ? new Date().getSeconds() / 3600 : 0); skyDome.update(0, cityCam, skyHours, new Date());
  city.background.copy(skyDome.zen); city.fog.color.copy(skyDome.fog);
  { const w = Math.min(1, Math.max(0, (.02 - skyDome.alt) / .16)); lightDir.copy(skyDome.sunDir).multiplyScalar(1 - w).addScaledVector(skyDome.moonDir, w); lightDir.y = Math.max(lightDir.y, .34); lightDir.normalize(); }
  cityHemi.color.copy(_c1.set(a[2])).lerp(_c2.set(b[2]), t); cityHemi.intensity = (a[3] + (b[3] - a[3]) * t) * Math.PI;
  sun.color.copy(_c1.set(a[4])).lerp(_c2.set(b[4]), t); sun.intensity = (a[5] + (b[5] - a[5]) * t) * Math.PI;
}
applySky();
sun.castShadow = QUAL !== 'rendah'; sun.shadow.mapSize.set(1024, 1024); $('qLine').textContent = 'Grafik: ' + (QUAL === 'rendah' ? 'rendah (telefon ringan)' : 'biasa') + ' · ketik untuk tukar';
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 200 }); sun.shadow.bias = -0.0008;
city.add(sun); city.add(sun.target);

const EXT_Z = 345; // southern edge of the walkable map: the south district runs to ~245 and the road on to Min House Camp (z ~330)
const colliders = []; // [x0,x1,z0,z1]
const addCol = (x, z, w, d) => colliders.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
function box(w, h, d, color, x, y, z, opt = {}) {
  const mo = Object.assign({}, opt); delete mo.cast; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color, mo) : color);
  m.position.set(x, y, z); m.castShadow = opt.cast !== false; m.receiveShadow = true; city.add(m); return m;
}
// ground, coast, sea
const cSeaGeo = new THREE.PlaneGeometry(500, 120, 80, 20); cSeaGeo.rotateX(-Math.PI / 2);
const cSeaBase = cSeaGeo.attributes.position.array.slice();
const seaWater = flowingWater('#398b9e', 1.25), riverWater = flowingWater('#527e72', .72);
const citySea = new THREE.Mesh(cSeaGeo, seaWater.material); citySea.position.set(0, -1.3, -147); city.add(citySea);
// river (Sungai Kelantan) along the west, flowing north into the sea
const riverX = z => -58 + 4 * Math.sin(z * .045);
// Sunken water: the ground has holes cut for the river and the Pasir Tumboh tali air, with sloped banks (tebing) down to the water.
const canalWater = flowingWater('#4FA79A', .3);
const CANAL = { pts: [[190, 98.5], [160, 98.5], [130, 98.5], [118, 98.8], [106, 100], [96, 104], [88, 112], [82, 122], [80, 134]].map(([x, z]) => [x + 15, z + 24]).concat([[95, 176], [95, 200], [95, 230], [95, 262], [95, 300], [95, 345]]), half: 3.4, depth: 1.5, slope: 1.1, waterY: -.95 }; // traced from the Jalan Binjai / Jln Belukar Machang tali air beside AH18
const CH_MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
let PREMAPPED = false; // true while building geometry that is already in its map-v2 position
function ribbon(P, Q, c0, c1, material, up = false) {
  const pos = [], col = [], idx = [], a = new THREE.Color(c0), b = new THREE.Color(c1);
  P.forEach((p, i) => { pos.push(p[0], p[1], p[2], Q[i][0], Q[i][1], Q[i][2]); col.push(a.r, a.g, a.b, b.r, b.g, b.b); });
  for (let i = 0; i < P.length - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (up && g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]])); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; if (PREMAPPED) m.userData.fin = true; city.add(m); return m;
}
function channel(o) { // o: pts [[x,z]], half, depth, slope, waterY, wall:[top,bottom], lip, bed, waterMat
  const n = o.pts.length, side = (i, h, y, sd) => { const a = o.pts[Math.max(0, i - 1)], b = o.pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; return [o.pts[i][0] + nx * h * sd, y, o.pts[i][1] + nz * h * sd]; };
  const dw = -o.waterY, inW = o.slope * dw / o.depth, Lt = [], Rt = [], Lb = [], Rb = [], Lw = [], Rw = [], Lo = [], Ro = [];
  for (let i = 0; i < n; i++) { Lt.push(side(i, o.half, 0, 1)); Rt.push(side(i, o.half, 0, -1)); Lb.push(side(i, o.half - o.slope, -o.depth, 1)); Rb.push(side(i, o.half - o.slope, -o.depth, -1)); Lw.push(side(i, o.half - inW, o.waterY, 1)); Rw.push(side(i, o.half - inW, o.waterY, -1)); Lo.push(side(i, o.half + .7, .05, 1)); Ro.push(side(i, o.half + .7, .05, -1)); }
  const wl = o.waterY * .6; // wet line on the bank
  ribbon(Lt, Lb, o.wall[0], o.wall[1], CH_MAT); ribbon(Rt, Rb, o.wall[0], o.wall[1], CH_MAT);
  ribbon(Lt, Lo, o.lip, o.lip, CH_MAT); ribbon(Rt, Ro, o.lip, o.lip, CH_MAT);
  ribbon(Lb, Rb, o.bed, o.bed, CH_MAT); ribbon(Lw, Rw, '#ffffff', '#ffffff', o.waterMat, true);
  return { hole: [...Lt.map(p => [p[0], -p[2]]), ...Rt.slice().reverse().map(p => [p[0], -p[2]])] };
}
const riverPts = []; for (let z = -74; z <= 346; z += 5) riverPts.push([riverX(z), z]);
const riverCh = channel({ pts: riverPts, half: 10.5, depth: 2.4, slope: 2.2, waterY: -1.35, wall: ['#8E7A58', '#4F4A3A'], lip: '#9BBE63', bed: '#4B4636', waterMat: riverWater.material });
PREMAPPED = true;
const canalCh = channel({ pts: CANAL.pts, half: CANAL.half, depth: CANAL.depth, slope: CANAL.slope, waterY: CANAL.waterY, wall: ['#BDB7A8', '#6F6A5E'], lip: '#D9D2BE', bed: '#5A5446', waterMat: canalWater.material });
PREMAPPED = false;
box(24, 2.8, 1, '#8F8B82', riverX(-74), -1.3, -74.4); box(25, .5, 1.6, '#B9B4A8', riverX(-74), .1, -74.4); // river barrage at the north end
(function () {
  // The real district outline and legacy terrain are fused in the baked geography.
  // Both existing channels remain cut out at their unchanged gameplay coordinates.
  const grass = worldDetail(mat('#B4D77E'), 'grass', 9);
  KB_GROUND.forEach((poly, index) => {
    const sh = districtShape(poly);
    if (index === 0) [riverCh.hole, canalCh.hole].forEach(h => { const pa = new THREE.Path(); h.forEach((q,i)=>i?pa.lineTo(q[0],q[1]):pa.moveTo(q[0],q[1])); pa.closePath(); sh.holes.push(pa); });
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(g, grass); ground.receiveShadow = true; ground.userData.fin = true; city.add(ground);
  });
})();
// Beach: flat sand at the road edge, then a slope into the sea (the ground is cut away at z < -76); wet sand darkens toward the water.
(function () {
  const X = []; for (let x = -125; x <= 245; x += 10) X.push(x);
  const top = X.map(x => [x, 0, -76]), mid = X.map(x => [x, -1.3, -86.5]), bot = X.map(x => [x, -3, -100]), far = X.map(x => [x, -3, -108]);
  ribbon(top, mid, '#F2E0B0', '#C9AE78', CH_MAT); ribbon(mid, bot, '#C9AE78', '#6F6048', CH_MAT); ribbon(bot, far, '#6F6048', '#6F6048', CH_MAT);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(370, 5), mat('#F2E0B0')); sand.rotation.x = -Math.PI / 2; sand.position.set(60, .03, -73.5); city.add(sand);
  const foam = ribbon(X.map(x => [x, -1.28, -85.6]), X.map(x => [x, -1.28, -87.4]), '#FFFFFF', '#E8F6F4', new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, side: THREE.DoubleSide }));
  foam.receiveShadow = false;
})();
function canalDist(x, z) { let m = 1e9; for (let i = 0; i < CANAL.pts.length - 1; i++) { const [ax, az] = CANAL.pts[i], [bx, bz] = CANAL.pts[i + 1], dx = bx - ax, dz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; }


// World-space detail textures (procedural, no downloads): the base colour stays on the material, a tiling noise map adds grain so flat colour reads as real ground.
function detailCanvas(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const rnd = (() => { let a = kind === 'road' ? 7 : 31; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  g.fillStyle = kind === 'road' ? '#D6D6DA' : '#E4E8DA'; g.fillRect(0, 0, 256, 256);
  if (kind === 'road') {
    for (let i = 0; i < 5200; i++) { const v = 150 + rnd() * 100 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},${.18 + rnd() * .3})`; const r = .6 + rnd() * 1.6; g.fillRect(rnd() * 256, rnd() * 256, r, r); }
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(90,88,96,${.05 + rnd() * .07})`; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 10 + rnd() * 30, 6 + rnd() * 16, rnd() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(60,58,66,.35)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); let x = rnd() * 256, y = rnd() * 256; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (rnd() - .5) * 26; y += (rnd() - .3) * 20; g.lineTo(x, y); } g.stroke(); }
  } else {
    for (let i = 0; i < 2600; i++) { const l = 120 + rnd() * 120 | 0; g.fillStyle = `rgba(${l - 40},${l},${l - 70},${.12 + rnd() * .25})`; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 2 + rnd() * 5); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '120,150,70' : '205,215,150'},${.07 + rnd() * .08})`; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 12 + rnd() * 34, 8 + rnd() * 22, rnd() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(150,120,80,.18)'; g.fillRect(rnd() * 256, rnd() * 256, 1.5, 1.5); }
  }
  return c;
}
function worldDetail(material, kind, size) {
  const t = new THREE.CanvasTexture(detailCanvas(kind)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  material.map = t; material.flatShading = false;
  material.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <map_fragment>', `vec4 d1 = texture2D(map, vWp.xz / ${size.toFixed(1)}); vec4 d2 = texture2D(map, vWp.xz / ${(size * 2.7).toFixed(1)} + vec2(.37, .61)); diffuseColor *= vec4(d1.rgb * d2.rgb * 1.4, 1.0);`);
  };
  material.customProgramCacheKey = () => 'wd' + kind;
  return material;
}
// roads
const roadM = worldDetail(mat('#7A7688'), 'road', 6),  lineM = new THREE.MeshBasicMaterial({ color: '#FFF3DC' }), edgeM = new THREE.MeshBasicMaterial({ color: '#D9D5C8' });
const HZ = [-48, -8, 32, 70], VX = [-30, 10, 50];
let ROAD_W = 8; // grid road width; map v2 widens it to 14 when the town is laid out
function road(x0, z0, x1, z1, w = ROAD_W) {
  const vertical = x1 === x0, grid = vertical ? VX.includes(x0) : HZ.includes(z0);
  const len = Math.hypot(x1 - x0, z1 - z0);
  // Separate the asphalt layers at junctions, and keep the junction box free of markings.
  const y = vertical ? .08 : .07;
  const slab = box(vertical ? w : len, .12, vertical ? len : w, roadM, (x0 + x1) / 2, y, (z0 + z1) / 2, { cast: false });
  if (grid) slab.userData.gridRoad = true;
  const n = Math.floor(len / 7);
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    if (grid && (vertical ? HZ : VX).some(cross => Math.abs((vertical ? z : x) - cross) < ROAD_W / 2 + 1.5)) continue;
    const d = new THREE.Mesh(new THREE.BoxGeometry(vertical ? .35 : 3, .02, vertical ? 3 : .35), lineM);
    d.position.set(x, y + .075, z); if (grid) d.userData.gridRoad = true; city.add(d);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(vertical ? .16 : 6.6, .02, vertical ? 6.6 : .16), edgeM); e.position.set(x + (vertical ? sd * (w / 2 - .45) : 0), y + .072, z + (vertical ? 0 : sd * (w / 2 - .45))); if (grid) e.userData.gridRoad = true; city.add(e); }
  }
}
HZ.forEach(z => road(-48, z, 92, z)); VX.forEach(x => road(x, x === -30 ? -48 : -72, x, x === 10 ? 74 : 96)); // x=-30 starts at the main street: its northern stub ran under the Terminal Bas coaches // x=10 stops at the south junction: the ECRL station sits across its old southern stretch
road(-92, -8, riverX(-8) - 22, -8); // west bank only up to the ramp foot: no asphalt over the river
// The road surface and all moving actors share this bridge profile.
const bridgeX = riverX(-8), deckHeight = 3.6, rampRun = 9;
let BZ = -8; // z of the broken bridge (moves to 1 when map v2 re-spaces the streets)
function bridgeHeight(x, z) {
  if (x < -96.1) return 0; // Tumpat has its own north-up coastline, not the KB beach profile
  if (z < -71.5 && z > -83.6 && Math.abs(x - 60) < 1.7) return .45; // Jeti Kuala Besar deck
  if (z < -76) return -1.3 * Math.min(1, (-76 - z) / 10.5); // the sand slopes down into the sea (same profile as the beach mesh)
  if (Math.abs(z - BZ) > 7) return 0;
  return deckHeight * THREE.MathUtils.clamp((22 - Math.abs(x - bridgeX)) / rampRun, 0, 1);
}
// Bridge toward Tumpat is broken on purpose (story): the middle of the deck is gone and a slab hangs into the river.
const BRIDGE_GAP = 8; // half of the deck width removed in the middle
box(26 / 2 - BRIDGE_GAP / 2, .55, 14, '#BEBBB1', bridgeX + (26 / 2 + BRIDGE_GAP / 2) / 2, deckHeight - .275, -8); // east stub
box(5, .55, 14, '#A9A69C', bridgeX - 13 + 2.5, deckHeight - .275, -8); // west stub
const bridgeBar = new THREE.Group(); bridgeBar.userData.dyn = true; city.add(bridgeBar); // the broken-bridge props: hidden once the bridge is repaired (flags.jambatan 3)
const bridgeWork = new THREE.Group(); bridgeWork.userData.dyn = true; city.add(bridgeWork); // repair scaffolding / new deck, rebuilt per level
const _bn0 = city.children.length;
{ const slab = box(7, .55, 13.4, '#9C998F', bridgeX - 6.2, deckHeight - 2.6, -8); slab.rotation.z = .62; }
for (let i = 0; i < 6; i++) box(.18, 1.4 + (i % 3) * .4, .18, '#6B5A4C', bridgeX + 4.3 + (i % 2) * .5, deckHeight - .7, -14.4 + i * 2.5).rotation.z = ((i % 3) - 1) * .35; // bent rebar
city.children.slice(_bn0).forEach(m => { if (m !== bridgeBar && m !== bridgeWork) bridgeBar.add(m); });
addCol(bridgeX + 3.3, -8, BRIDGE_GAP + 7.6, 16); // nobody crosses the gap (stops at the barrier)
const GAP_COL = colliders[colliders.length - 1];
for (const side of [-1, 1]) {
  const angle = -side * Math.atan2(deckHeight, rampRun);
  const ramp = box(Math.hypot(rampRun, deckHeight), .24, 14, roadM,
    bridgeX + side * 17.5 + .12 * Math.sin(angle), deckHeight / 2 - .12 * Math.cos(angle), -8);
  ramp.rotation.z = angle;
  for (const z of [-14.8, -1.2]) {
    const rail = box(Math.hypot(rampRun, deckHeight), .5, .35, '#C3473E', bridgeX + side * 17.5, deckHeight / 2 + .65, z);
    rail.rotation.z = angle;
  }
}
for (const z of [-14.8, -1.2]) {
  box(26 / 2 - BRIDGE_GAP / 2, .65, .4, '#C3473E', bridgeX + (26 / 2 + BRIDGE_GAP / 2) / 2, deckHeight + .55, z);
  box(5, .65, .4, '#C3473E', bridgeX - 13 + 2.5, deckHeight + .55, z);
  addCol(bridgeX, z, 43.5, .4);
}
const clockCircle = { x: 10, z: -48, island: 6, radius: 9.5, outer: 13 };
const clockFace = createClockFace();
clockFace.update(myMinutes());
// roundabout + Jam Besar clock tower
(function () {
  const asphalt = new THREE.Mesh(new THREE.RingGeometry(clockCircle.island, clockCircle.outer, 48), roadM);
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.set(clockCircle.x, .16, clockCircle.z);
  asphalt.receiveShadow = true;
  city.add(asphalt);
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(clockCircle.island, clockCircle.island, .4, 48), mat('#8FBF5A')); isl.position.set(10, .2, -48); isl.receiveShadow = true; city.add(isl);
  // Menara Jam (Jam Besar) as in the photos: gold shaft with white carved panels, four live clock faces, corner brackets, faceted gold spire,
  // lotus-petal base and four silver arches leaning onto the shaft, with small Quran-stand monuments around the island.
  const carveTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#F4EFE2'; g.fillRect(0, 0, 128, 512); g.strokeStyle = '#C9B88C'; g.lineWidth = 3; for (let y = 0; y < 512; y += 64) for (let x = 0; x < 128; x += 64) { g.beginPath(); g.moveTo(x + 32, y); g.lineTo(x + 64, y + 32); g.lineTo(x + 32, y + 64); g.lineTo(x, y + 32); g.closePath(); g.stroke(); g.beginPath(); g.arc(x + 32, y + 32, 11, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x + 32, y + 32); g.lineTo(x + 32 + Math.cos(k * .785) * 19, y + 32 + Math.sin(k * .785) * 19); g.stroke(); } } g.strokeStyle = '#B79F63'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 506); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  { const cx = 10, cz = -48, GOLDW = '#D9B567', LIGHT = '#E6CB82', WHITEP = '#F1EBDD', SILV = '#C9CED6';
    const ar = (w, h, sh) => { const s2 = new THREE.Shape(); s2.moveTo(-w / 2, 0); s2.lineTo(-w / 2, sh); s2.quadraticCurveTo(-w / 2, sh + (h - sh) * .6, 0, h); s2.quadraticCurveTo(w / 2, sh + (h - sh) * .6, w / 2, sh); s2.lineTo(w / 2, 0); s2.lineTo(-w / 2, 0); return s2; };
    box(3, 3.6, 3, GOLDW, cx, 2, cz);
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; const pt = new THREE.Mesh(new THREE.ExtrudeGeometry(ar(2.2, 3.4, 1.4), { depth: .35, bevelEnabled: false }), mat('#E8CC85')); pt.rotation.y = ang; pt.position.set(cx + Math.sin(ang) * 1.5, .3, cz + Math.cos(ang) * 1.5); pt.translateZ(.0); pt.castShadow = true; city.add(pt);
      const dk = new THREE.Mesh(new THREE.ShapeGeometry(ar(1.1, 2.2, .8)), new THREE.MeshBasicMaterial({ color: '#7A4F2A' })); dk.rotation.y = ang; dk.position.set(cx + Math.sin(ang) * 1.88, .32, cz + Math.cos(ang) * 1.88); city.add(dk); }
    box(2.4, 9.4, 2.4, GOLDW, cx, 8.3, cz);
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2, nx = Math.sin(ang), nz = Math.cos(ang); const pn = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 6.2), new THREE.MeshStandardMaterial({ map: carveTex, roughness: .8, flatShading: true })); pn.position.set(cx + nx * 1.23, 9.2, cz + nz * 1.23); pn.rotation.y = ang; city.add(pn); const em = box(.8, 1.1, .1, '#E3B52E', cx + nx * 1.24, 5.6, cz + nz * 1.24, { cast: false }); em.rotation.y = ang; }
    box(2.9, .5, 2.9, WHITEP, cx, 12.9, cz); // corbel ring
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.5, .1, 1.5, .9); sh.lineTo(1.7, 1.15); sh.lineTo(1.0, .95); sh.quadraticCurveTo(.4, .45, 0, .45); sh.closePath(); for (const sd of [-1, 1]) { const wg = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .3, bevelEnabled: false }), mat('#E3B52E', { metalness: .3 })); const lx = sd * 1.0; wg.scale.x = sd; wg.position.set(cx + Math.sin(ang) * 1.45 + Math.cos(ang) * lx, 12.25, cz + Math.cos(ang) * 1.45 - Math.sin(ang) * lx); wg.rotation.y = ang + (sd > 0 ? 0 : 0); wg.translateZ(-.15); wg.castShadow = true; city.add(wg); } }
    box(3.3, 3.3, 3.3, LIGHT, cx, 14.8, cz); box(3.5, .3, 3.5, WHITEP, cx, 16.55, cz, { cast: false }); box(3.5, .3, 3.5, WHITEP, cx, 13.2, cz, { cast: false });
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2, nx = Math.sin(ang), nz = Math.cos(ang); const bg = box(2.7, 2.7, .1, WHITEP, cx + nx * 1.62, 14.8, cz + nz * 1.62, { cast: false }); bg.rotation.y = ang; }
    // spire: faceted star-shaped bulb and a tall gold spike
    { const gm = mat('#E2B32A', { metalness: .35 }); const bulb = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.2, 8), gm); bulb.position.set(cx, 17.4, cz); bulb.rotation.y = Math.PI / 8; bulb.castShadow = true; city.add(bulb); const up = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.4, 8), gm); up.position.set(cx, 18.1, cz); city.add(up); const sp = new THREE.Mesh(new THREE.ConeGeometry(.85, 5.2, 4), gm); sp.position.set(cx, 21.3, cz); sp.rotation.y = Math.PI / 4; sp.castShadow = true; city.add(sp); }
    // silver arches leaning onto the shaft
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2, nx = Math.sin(ang), nz = Math.cos(ang); const pts = [[4.8, .2], [4.5, 3.2], [3.3, 6.2], [1.6, 8.6], [1.0, 9.4]].map(([o, y]) => new THREE.Vector3(cx + nx * o, y, cz + nz * o)); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .16, 6), mat(SILV, { metalness: .5, roughness: .4 })); tube.castShadow = true; city.add(tube); const orn = new THREE.Mesh(new THREE.TorusGeometry(.28, .07, 6, 10), mat('#8C939B')); orn.position.set(cx + nx * 1.5 + Math.cos(ang) * .0, 10.2, cz + nz * 1.5); orn.rotation.y = ang; city.add(orn); }
    box(2.7, .5, 2.7, SILV, cx, 9.6, cz, { cast: false });
    // Quran-stand monuments on the diagonals
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const px = cx + sx * 3.9, pz = cz + sz * 3.9; box(1.6, .5, 1.6, GOLDW, px, .6, pz); [-.45, .45].forEach(o => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.18, .2, 1.4, 8), mat('#A87A32')); c.position.set(px + o, 1.5, pz); city.add(c); }); box(1.5, .3, 1.1, '#B88A3E', px, 2.35, pz); [-1, 1].forEach(sg => { const x2 = box(1.2, .12, .35, '#7A4F2A', px, 2.8, pz); x2.rotation.z = sg * .7; x2.rotation.y = .3; }); });
  }
  const dial = new THREE.CircleGeometry(1.0, 32);
  const face = new THREE.MeshBasicMaterial({ map: clockFace.texture });
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2;
    const mesh = new THREE.Mesh(dial, face);
    mesh.rotation.y = angle;
    mesh.position.set(10 + 1.7 * Math.sin(angle), 14.8, -48 + 1.7 * Math.cos(angle));
    city.add(mesh);
  }
  addCol(10, -48, 4, 4);
})();

// sign texture
function signTex(text, bg, fg, w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = bg; x.beginPath(); if (x.roundRect) x.roundRect(4, 4, w - 8, h - 8, 26); else x.rect(4, 4, w - 8, h - 8); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#1A1B3A'; x.stroke();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = Math.round(h * .5); x.font = '800 ' + fs + 'px "Baloo 2", sans-serif';
  const mw = x.measureText(text).width, maxW = w - 36; if (mw > maxW) { fs = Math.floor(fs * maxW / mw); x.font = '800 ' + fs + 'px "Baloo 2", sans-serif'; } // shrink long names to fit
  x.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function sign(text, bg, fg, x, y, z, w, rotY = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg), transparent: true }));
  m.position.set(x, y, z); m.rotation.y = rotY; city.add(m); return m;
}
// Free-standing sign board on two posts planted in the ground (no floating boards)
function signPost(text, bg, fg, x, y, z, w) {
  const m = sign(text, bg, fg, x, y, z, w); const h = y + w / 8;
  for (const k of [-1, 1]) box(.25, h, .25, '#3A3A48', x + k * (w / 2 - .4), h / 2, z - .18);
  box(w + .2, w / 4 + .2, .12, '#1A1B3A', x, y, z - .1, { cast: false }); return m;
}
// hazard barrier, cones and signs at the broken bridge (faces the road from the east)
const _bn1 = city.children.length;
{
  const bx = bridgeX + BRIDGE_GAP / 2 + 3.2, by = deckHeight;
  for (const z of [-14, -11, -8, -5, -2]) { box(.5, 1.1, 2.6, '#F2F2EE', bx, by + .55, z); box(.52, .3, 2.62, '#E03E36', bx, by + .85, z); box(.52, .3, 2.62, '#E03E36', bx, by + .3, z); }
  for (const z of [-15.4, -12.2, -10, -6, -3.8, -.6]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.45, 1.1, 8), mat('#FF7A1A')); c.position.set(bx + 1.2, by + .55, z); c.castShadow = true; city.add(c); }
  box(.12, .12, 15.4, '#FFD84A', bx - .4, by + 1.35, -8); // tape
  // One two-row board on two posts (a single mesh: no overlapping planes, no clipped text)
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#E03E36'; g.fillRect(0, 0, 1024, 280); g.fillStyle = '#FFD84A'; g.fillRect(0, 280, 1024, 232);
    g.lineWidth = 16; g.strokeStyle = '#1A1B3A'; g.strokeRect(8, 8, 1008, 496); g.beginPath(); g.moveTo(8, 280); g.lineTo(1016, 280); g.stroke();
    const fit = (txt, col, y, fs0) => { let fs = fs0; g.font = '800 ' + fs + 'px "Baloo 2", sans-serif'; const mw = g.measureText(txt).width; if (mw > 840) { fs = Math.floor(fs * 840 / mw); g.font = '800 ' + fs + 'px "Baloo 2", sans-serif'; } g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, y); };
    fit(T_('JAMBATAN ROSAK'), '#FFF7E6', 144, 150); fit(T_('Ditutup · dalam pembaikan'), '#1A1B3A', 396, 96);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const bw = 6, bh = 3, cx = bx + 1.9, cy = by + 3.9, ry = Math.PI / 4;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    board.position.set(cx, cy, -8); board.rotation.y = ry; city.add(board);
    const dx = Math.cos(ry) * bw / 2 - .1, dz = -Math.sin(ry) * bw / 2 + .1;
    for (const k of [-1, 1]) box(.22, 5.4, .22, '#3A3A48', cx + k * dx, by + 2.7, -8 + k * dz);
  }
}
city.children.slice(_bn1).forEach(m => { if (m !== bridgeBar && m !== bridgeWork) bridgeBar.add(m); });
// Bridge repair (Bab 3): flags.jambatan 0 broken, 1 scaffolding, 2 half deck, 3 open. Rebuilt from the flag, so reloads keep the state and old saves (no flag) stay broken.
let bridgeLv = 0;
function applyBridge() {
  const lv = Math.max(0, Math.min(3, ((S.flags && S.flags.jambatan) | 0)));
  if (lv === bridgeLv && bridgeWork.userData.built) return;
  bridgeLv = lv; bridgeWork.userData.built = true;
  bridgeWork.children.slice().forEach(m => { bridgeWork.remove(m); m.geometry && m.geometry.dispose(); if (m.material && m.material.map) { m.material.map.dispose(); m.material.dispose(); } });
  const wb = (w, h, d, col, x, y, z) => { const m = box(w, h, d, col, x, y, z); bridgeWork.add(m); return m; };
  const wood = '#8A6A45', plank = '#B08A5A', gx = bridgeX - 2, gy = deckHeight; // gap spans x = bridgeX - 8 .. bridgeX + 4
  if (lv >= 1 && lv < 3) { // scaffolding: posts into the river, cross beams
    for (const x of [-7.4, -2, 3.4]) for (const z of [-13.4, -2.6]) wb(.4, 5.2, .4, wood, bridgeX + x, gy - 2.4, z);
    for (const z of [-13.4, -2.6]) wb(11.6, .3, .3, wood, gx, gy - .5, z);
    wb(.3, .3, 10.8, wood, bridgeX - 7.4, gy - .5, -8); wb(.3, .3, 10.8, wood, bridgeX + 3.4, gy - .5, -8);
  }
  if (lv === 2) { // half of the deck is planked
    for (let i = 0; i < 6; i++) wb(.9, .16, 12.4, plank, bridgeX - 7.4 + i * .95, gy - .2, -8);
  }
  if (lv === 3) { // finished deck, red rails, and an honest sign: the far side is not open yet
    wb(12, .55, 14, '#BEBBB1', gx, gy - .275, -8);
    for (const z of [-14.8, -1.2]) wb(12, .65, .4, '#C3473E', gx, gy + .55, z);
    const m = sign(T_('Tumpat belum dibuka'), '#2E9D9A', '#FFF7E6', bridgeX - 10.4, gy + 2.6, -8, 5, Math.PI / 2); bridgeWork.add(m);
    for (const z of [-10.6, -5.4]) wb(.2, 2.6, .2, '#3A3A48', bridgeX - 10.5, gy + 1.3, z);
  }
  bridgeBar.visible = lv < 3;
  const i = colliders.indexOf(GAP_COL);
  if (lv >= 3 && i >= 0) colliders.splice(i, 1); else if (lv < 3 && i < 0) colliders.push(GAP_COL);
}

// shophouse row (rumah kedai)
const facades = ['#F7F1E3', '#E9A96B', '#9FD3C7', '#F2C14E', '#F4B7B0', '#C9D8EF', '#FFE6A3'];
function shophouse(x, z, faceDir, w = 6, d = 9) { // faceDir: +1 faces +z (south), -1 faces -z (north). Kelantan-style rumah kedai with kaki lima.
  const m = new THREE.Mesh(shophouseGeo(w, d, Math.random), propMat); m.position.set(x, 0, z); m.rotation.y = faceDir > 0 ? 0 : Math.PI; m.castShadow = m.receiveShadow = true; city.add(m);
  addCol(x, z, w, d);
}
function house(x, z) { // Rumah Kelantan on posts, facing the town centre
  const m = new THREE.Mesh(houseGeo(Math.random), propMat); const s = z < 20; m.position.set(x, 0, z + (s ? -1.4 : 1.4)); m.rotation.y = s ? 0 : Math.PI; m.castShadow = m.receiveShadow = true; city.add(m);
  addCol(x, z, 7, 7);
}
// trees (instanced)
const treePts = [], palmPts = [];
// Reserve the deck, ramps and canopy clearance on both banks.
function nearBridge(x, z) { return Math.abs(x - bridgeX) < 27 && Math.abs(z - BZ) < 13; }
function tree(x, z) { if (nearBridge(x, z)) return; treePts.push([x, z]); addCol(x, z, 1.4, 1.4); }
function palm(x, z) { if (nearBridge(x, z) || (Math.abs(x - mallX) < 8 && Math.abs(z - mallZ) < 14)) return; palmPts.push([x, z]); }

const excl = []; const ex = (x0, x1, z0, z1) => excl.push([x0, x1, z0, z1]);
const isEx = (x, z) => excl.some(e => x > e[0] - 4 && x < e[1] + 4 && z > e[2] - 4 && z < e[3] + 4);
function fillBlock(x0, x1, z0, z1) {
  for (let x = x0 + 3; x <= x1 - 3; x += 6.2) {
    if (!isEx(x, z0 + 4.5)) shophouse(x, z0 + 4.5, -1);
    if (z1 - z0 > 22 && !isEx(x, z1 - 4.5)) shophouse(x, z1 - 4.5, 1);
  }
  for (let i = 0; i < 3; i++) { const x = x0 + 4 + Math.random() * (x1 - x0 - 8), z = (z0 + z1) / 2 + (Math.random() - .5) * 4; if (!isEx(x, z) && z1 - z0 > 22) tree(x, z); }
}

/* ----- landmarks & vendors ----- */
const POIS = []; // {name, kind:'v'|'l'|'a', pos, r, label, sub, game, stamp}
function poi(o) { POIS.push(o); return o; }

// Pasar Siti Khadijah, modelled on photos of the real market: white octagonal building, open arcade on the ground floor with red/white piers,
// two floors of louvre windows under black awnings with red piers, an octagonal clerestory tower with chevron glass, a pointed yellow gate and a gold-domed annex.
(function () {
  const x = -10, z = -28; ex(-26, 6, -44, -12);
  const WHITE = '#F3F1EC', RED = '#D9412B', GREY = '#8C939B', AWN = '#2A2D33', YEL = '#F1C93B', R = 12, AP = R * Math.cos(Math.PI / 8);
  const oct = (r0, r1, h, color, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8), mat(color)); m.rotation.y = Math.PI / 8; m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; city.add(m); return m; };
  const at = (ang, rad) => [x + Math.sin(ang) * rad, z + Math.cos(ang) * rad];
  const facet = (i, w, h, d, color, rad, y) => { const th = i * Math.PI / 4, [px, pz] = at(th, rad); const m = box(w, h, d, color, px, y, pz, { cast: false }); m.rotation.y = th; return m; };
  const WALLH = 4.4;
  oct(R, R, 0.5, '#D9D2C2', 0); // plinth
  oct(R - .6, R - .6, .15, '#CFC8B8', .5); // dark market floor inside the arcade
  oct(R, R, .5, WHITE, WALLH); // ground-floor ceiling slab
  // ground floor: open arcade, piers at the corners (white with a red diagonal patch)
  for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4 + Math.PI / 8, [px, pz] = at(ang, R - .3); const pier = box(1.3, WALLH, 1.3, WHITE, px, WALLH / 2 + .5, pz); pier.rotation.y = ang; const patch = box(1.36, 1.9, 1.36, RED, px, 1.6, pz, { cast: false }); patch.rotation.y = ang; }
  for (let i = 0; i < 8; i++) { facet(i, 8.4, .5, .5, WHITE, AP - .1, WALLH + .5 - .6); }
  // upper floors: white body, red piers, louvre windows, black awnings
  oct(R, R, 6, WHITE, WALLH + .5);
  for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4 + Math.PI / 8, [px, pz] = at(ang, R - .2); const pr = box(1.1, 6, 1.1, RED, px, WALLH + .5 + 3, pz); pr.rotation.y = ang; }
  for (let i = 0; i < 8; i++) { [0, 1].forEach(fl => { facet(i, 6.6, 2.1, .3, '#B7AE98', AP + .08, WALLH + 2.1 + fl * 3); for (let k = -2; k <= 2; k++) { const th = i * Math.PI / 4, off = k * 1.2, [px, pz] = at(th, AP + .3); const sl = box(.12, 1.9, .12, WHITE, px + Math.cos(th) * off, WALLH + 2.1 + fl * 3, pz - Math.sin(th) * off, { cast: false }); sl.rotation.y = th; } const th = i * Math.PI / 4, [ax, az] = at(th, AP + .8); const aw = box(7.6, .18, 1.7, AWN, ax, WALLH + 3.45 + fl * 3, az, { cast: false }); aw.rotation.y = th; aw.rotateX(-.28); }); }
  oct(R + .3, R + .3, .35, '#E6E2DA', WALLH + 6.5); // roof ring
  // clerestory tower: chevron coloured glass between red piers, white stepped cap with a gold dome
  const TY = WALLH + 6.85, TR = 6.6; oct(TR, TR, 3.8, WHITE, TY);
  for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4 + Math.PI / 8, [px, pz] = at(ang, TR - .1); const pr = box(.8, 3.8, .8, RED, px, TY + 1.9, pz); pr.rotation.y = ang; }
  for (let i = 0; i < 8; i++) { const th = i * Math.PI / 4, ap = TR * Math.cos(Math.PI / 8); const g = facet(i, 4.3, 2.2, .2, '#2E7FA3', ap + .1, TY + 2); for (let k = -1; k <= 1; k++) { const [px, pz] = at(th, ap + .24); [-1, 1].forEach(sg => { const b2 = box(.1, 1.3, .06, WHITE, px + Math.cos(th) * k * 1.3, TY + 2, pz - Math.sin(th) * k * 1.3, { cast: false }); b2.rotation.y = th; b2.rotateZ(sg * .7); }); } }
  oct(TR + .3, TR + .3, .4, '#E6E2DA', TY + 3.8);
  { const cap = new THREE.Mesh(new THREE.ConeGeometry(TR, 2.4, 8), mat('#EDEDED')); cap.rotation.y = Math.PI / 8; cap.position.set(x, TY + 4.2 + 1.2, z); cap.castShadow = true; city.add(cap);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#D8C230')); dome.position.set(x, TY + 6.5, z); dome.castShadow = true; city.add(dome); }
  // pointed yellow gate on the south side (arrival side) with red corrugated walls, like the real gate pavilion
  { const gz = z + AP + 1.4, ar = new THREE.Shape(); ar.moveTo(-3.4, 0); ar.lineTo(-3.4, 3.6); ar.quadraticCurveTo(-3.4, 6.2, 0, 7.6); ar.quadraticCurveTo(3.4, 6.2, 3.4, 3.6); ar.lineTo(3.4, 0); const hl = new THREE.Path(); hl.moveTo(-2.5, 0); hl.lineTo(-2.5, 3.4); hl.quadraticCurveTo(-2.5, 5.4, 0, 6.6); hl.quadraticCurveTo(2.5, 5.4, 2.5, 3.4); hl.lineTo(2.5, 0); ar.holes.push(hl);
    const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(ar, { depth: 1.2, bevelEnabled: false }), mat(YEL)); gm.position.set(x, .5, gz); gm.castShadow = true; city.add(gm);
    [-1, 1].forEach(sd => { box(1.5, 6, 1.5, YEL, x + sd * 4.6, 3.5, gz + .6); box(1.9, .5, 1.9, WHITE, x + sd * 4.6, 6.7, gz + .6); box(4, 5, .3, '#B8302A', x + sd * 7.4, 3, gz + .5); }); }
  sign('PASAR BESAR SITI KHADIJAH', '#FFF7E6', '#D9531E', x, WALLH + 3.4, z + AP + 1.5, 8.6);
  // gold-domed annex (orange and grey) on the east side
  { const [ax, az] = at(Math.PI / 2, R + 2.2); box(6, 5.4, 6.4, '#E58A3A', ax, 3.2, az); box(6.4, .5, 6.8, '#CFC8B8', ax, 6.1, az, { cast: false }); box(1.8, 4, .3, '#4A2E1A', ax + 3.05, 2.5, az, { cast: false }); const dm = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#D8C230')); dm.position.set(ax, 6.3, az); dm.castShadow = true; city.add(dm); }
  addCol(x, z, 24, 24);
  poi({ name: 'Pasar Siti Khadijah', kind: 'l', pos: new THREE.Vector3(x, 19, z), r: 16, stamp: 'Pasar', sub: 'Main quest', at: [x, z + 15] });
})();
// Masjid Muhammadi, modelled on photos: cream walls with chocolate-brown trim, red terracotta hip roof, tall four-tier minaret with a white dome (right),
// a shorter tower with a gold bulb dome (left), small white chattri turrets, arched windows, a stained-glass arch and an arched entrance porch. Front faces south (+z).
(function () {
  const x = 30, z = -28; ex(14, 46, -44, -12);
  const CREAM = '#F3EAD6', BROWN = '#6B3A24', TERRA = '#B5482C', WHITEH = '#F2EFE6', GOLD = '#D9A92E', DARK = '#3A2A22', zf = z + 8;
  const archShape = (w, h, sh) => { const s2 = new THREE.Shape(); s2.moveTo(-w / 2, 0); s2.lineTo(-w / 2, sh); s2.absarc(0, sh, w / 2, Math.PI, 0, true); s2.lineTo(w / 2, 0); s2.lineTo(-w / 2, 0); return s2; };
  const decal = (shape, color, px, py, pz, rotY, lift = .04) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), color); m.position.set(px, py, pz); m.rotation.y = rotY; m.translateZ(lift); city.add(m); return m; };
  const GLASSM = new THREE.MeshStandardMaterial({ color: '#3B6E7A', roughness: .3, flatShading: true }), DARKM = new THREE.MeshBasicMaterial({ color: '#2B1F1A' }), BROWNM = new THREE.MeshBasicMaterial({ color: BROWN }), STAIN = new THREE.MeshStandardMaterial({ color: '#4FA66A', roughness: .4, emissive: '#1F5A33', emissiveIntensity: .4, flatShading: true });
  const arcFace = (cx, cy, cz, rotY, w, h, glass) => { const sh = h - w / 2; decal(archShape(w + .5, h + .25, sh), BROWNM, cx, cy, cz, rotY, .03); decal(archShape(w, h, sh), glass || DARKM, cx, cy, cz, rotY, .06); };
  const dome = (r, color, px, py, pz, sy = .9) => { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 9, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { metalness: color === GOLD ? .35 : 0 })); d.scale.y = sy; d.position.set(px, py, pz); d.castShadow = true; city.add(d); return d; };
  const hip = (w, d, h, color, px, py, pz) => { const g = new THREE.ConeGeometry(1, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w / 1.4142, h, d / 1.4142); const m = new THREE.Mesh(g, mat(color)); m.position.set(px, py + h / 2, pz); m.castShadow = true; city.add(m); return m; };
  // forecourt, plinth, main hall
  box(29, .15, 6.5, '#E6D9BF', x, .08, z + 11.25, { cast: false }); box(27, 1.1, 16.4, BROWN, x, .65, z); box(26, 5.6, 16, CREAM, x, 3.9, z); box(26.6, .5, 16.6, BROWN, x, 6.9, z, { cast: false }); box(26.8, .35, 16.8, '#E8DCC0', x, 7.3, z, { cast: false });
  for (let i = -12; i <= 12; i++) box(.22, .5, .22, WHITEH, x + i * 1.04, 7.75, zf + .3, { cast: false }); box(26.2, .12, .3, WHITEH, x, 8.05, zf + .3, { cast: false }); // balustrade
  hip(21, 12, 3.4, TERRA, x, 7.5, z - 1.5); box(14, 1.1, 8, '#EADFC8', x, 8.1, z - 1.5, { cast: false });
  // front openings: porch arch (left), stained-glass arch, tall windows with brown frames
  arcFace(x - 5.2, 1.3, zf, 0, 3.8, 4.2); arcFace(x + .6, 1.7, zf, 0, 4.2, 4.6, STAIN);
  for (let k = 0; k < 4; k++) box(.1, 4.4, .06, '#F1D36B', x + .6 + (k - 1.5) * 1.05, 3.8, zf + .08, { cast: false });
  [4.8, 7.5].forEach(wx => { box(2, 3.6, .15, BROWN, x + wx, 3.5, zf + .02, { cast: false }); box(1.7, 3.3, .18, '#F4F8FA', x + wx, 3.5, zf + .06, { cast: false }); box(.08, 3.3, .2, BROWN, x + wx, 3.5, zf + .1, { cast: false }); box(1.7, .08, .2, BROWN, x + wx, 3.5, zf + .1, { cast: false }); });
  // arcade along the sides and a row of small arches on the front wall top
  for (let k = 0; k < 5; k++) arcFace(x - 9 + k * 4.4, 1.2, zf + .02, 0, 1.9, 2.6, k % 2 ? null : null);
  // towers (cx, cz, total tiers, cap): right = tall with white dome, left = shorter with gold bulb
  const tower = (cx, cz, tall, gold) => {
    const T1 = 4.4; box(T1 + .6, 1.1, T1 + .6, BROWN, cx, 1.1, cz); box(T1, 6.6, T1, CREAM, cx, 4.4, cz);
    box(T1 + 1, .4, T1 + 1, BROWN, cx, 7.9, cz); for (let i = -4; i <= 4; i++) for (const sd of [-1, 1]) { box(.2, .55, .2, WHITEH, cx + i * .5, 8.3, cz + sd * (T1 + 1) / 2, { cast: false }); box(.2, .55, .2, WHITEH, cx + sd * (T1 + 1) / 2, 8.3, cz + i * .5, { cast: false }); }
    const l2 = tall ? 3.6 : 3.2; box(l2, 3.2, l2, CREAM, cx, 9.9, cz); for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; for (const o of [-.8, .8]) { const px = cx + Math.sin(ang) * (l2 / 2) + Math.cos(ang) * o, pz = cz + Math.cos(ang) * (l2 / 2) - Math.sin(ang) * o; arcFace(px, 8.5, pz, ang, .8, 2.3); } }
    box(l2 + .7, .3, l2 + .7, BROWN, cx, 11.65, cz);
    if (tall) { box(3, 3, 3, CREAM, cx, 13.3, cz); for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; arcFace(cx + Math.sin(ang) * 1.5, 11.9, cz + Math.cos(ang) * 1.5, ang, .9, 1.6); } box(2, .9, .1, '#CBA94E', cx, 14.2, cz + 1.55, { cast: false }); box(3.6, .3, 3.6, BROWN, cx, 14.95, cz); dome(1.55, WHITEH, cx, 15.1, cz, .95); const f = new THREE.Mesh(new THREE.CylinderGeometry(.04, .09, .9, 6), mat(GOLD)); f.position.set(cx, 17.0, cz); city.add(f); }
    else { box(2.6, 2.3, 2.6, CREAM, cx, 13.2, cz); for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; arcFace(cx + Math.sin(ang) * 1.3, 12.2, cz + Math.cos(ang) * 1.3, ang, .8, 1.4); } box(3.2, .3, 3.2, BROWN, cx, 14.5, cz); const dr = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.1, 1.2, 10), mat(CREAM)); dr.position.set(cx, 15.2, cz); city.add(dr); dome(1.45, GOLD, cx, 15.8, cz, 1.15); dome(.55, GOLD, cx, 17.9, cz, 1.2); }
    void gold; };
  tower(x + 10.5, zf - 2, true, false); tower(x - 10.5, zf - 2, false, true);
  // chattri turrets on the cornice
  [[x - 3.2, zf + .1], [x + 5, zf - .2], [x + 14, z + 1], [x - 14, z + 1]].forEach(([tx, tz]) => { const base = new THREE.Mesh(new THREE.CylinderGeometry(.75, .95, 1.6, 8), mat(CREAM)); base.position.set(tx, 8.2, tz); base.castShadow = true; city.add(base); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, cl = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.2, 5), mat(CREAM)); cl.position.set(tx + Math.cos(a) * .55, 9.6, tz + Math.sin(a) * .55); city.add(cl); } dome(.85, WHITEH, tx, 10.2, tz, 1.1); });
  // planters and lamp posts on the forecourt
  [-12, -6, 6, 12].forEach(dx => { box(2.4, .6, 1, '#4C9A52', x + dx, .5, z + 11.8, { cast: false }); });
  [-14, 14].forEach(dx => { box(.2, 5, .2, '#8A929C', x + dx, 2.6, z + 13); box(.9, .2, .5, '#EDEAE0', x + dx, 5.1, z + 13, { cast: false }); });
  addCol(x, z, 27, 17);
  poi({ name: 'Masjid Muhammadi', kind: 'l', pos: new THREE.Vector3(x, 22, z), r: 14, stamp: 'Masjid', sub: 'Main quest', at: [x, z + 12] });
})();
// Terminal Bas (Lembah Sireh), modelled on photos of the real terminal: open steel shed with green corrugated roof, big green name board, red/blue ticket booths, concrete apron.
// Sani Express double-decker (white/red Scania-style coach) is drawn from a photo: text only, no company logos.
const labelTex = (text, color, w = 512, h = 96) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = color; g.font = 'italic 900 ' + Math.round(h * .78) + 'px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
function prismMesh(w, h, len, color, cx, cy, cz) { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(0, h); sh.lineTo(w / 2, 0); sh.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }), mat(color)); m.rotation.y = Math.PI / 2; m.position.set(cx - len / 2, cy, cz); m.castShadow = true; m.receiveShadow = true; city.add(m); return m; }
function saniBus(px, pz, dir) {
  const g = new THREE.Group(), L = 12, W = 2.6, WHITE = '#F7F7F5', RED = '#D8262C', DARKG = '#15181D';
  const bx = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  bx(L, 1.9, W, WHITE, 0, 1.65, 0); bx(L - .6, 1.7, W - .1, WHITE, -.2, 3.3, 0); bx(L - 1.2, .25, W - .5, WHITE, -.3, 4.25, 0);
  bx(L - 1.6, .95, W + .06, DARKG, -.3, 3.55, 0); bx(5.4, .95, W + .06, DARKG, -.8, 1.9, 0); // upper window band, big lower side panel
  bx(2.4, .25, W - .5, RED, 4.3, 4.3, 0); bx(.5, 1.5, W - .2, RED, L / 2 - .1, 3.7, 0); // red roof cap and front visor
  const ws = bx(.15, 1.5, W - .5, DARKG, L / 2 + .02, 3.45, 0); ws.rotation.z = -.12; bx(.15, 1.35, W - .35, DARKG, L / 2 + .08, 1.95, 0); // windscreens
  bx(.6, .8, W, RED, L / 2 + .1, .9, 0); bx(.1, .3, 1.1, '#FFFFFF', L / 2 + .45, 1.0, 0); // red bumper
  [[-1, 1], [1, -1]].forEach(([sd]) => { for (let k = 0; k < 4; k++) { const sw = bx(2.7 - k * .3, .13 + (k ? 0 : .05), .06, RED, -2.8 - k * .25, .75 + k * .2, sd * (W / 2 + .03)); sw.rotation.z = .22 + k * .06; } bx(4.8, .8, .06, RED, -3.4, 1.2, sd * (W / 2 + .035)); });
  [3.5, -2.9, -4.4].forEach(ax => [-1, 1].forEach(sd => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.58, .58, .36, 14), mat('#1B1B1F')); w.rotation.x = Math.PI / 2; w.position.set(ax, .58, sd * (W / 2 - .05)); w.castShadow = true; g.add(w); const hb = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .4, 10), mat('#B8BDC4')); hb.rotation.x = Math.PI / 2; hb.position.copy(w.position); g.add(hb); }));
  [-1, 1].forEach(sd => { const t = new THREE.Mesh(new THREE.PlaneGeometry(5, .95), new THREE.MeshBasicMaterial({ map: labelTex('SANI EXPRESS', '#C2272D'), transparent: true })); t.position.set(-1.9, 2.95, sd * (W / 2 + .05)); t.rotation.y = sd > 0 ? 0 : Math.PI; g.add(t); });
  g.position.set(px, 0, pz); g.rotation.y = dir > 0 ? 0 : Math.PI; city.add(g); return g;
}
(function () {
  const x = -10, z = -62; ex(-38, 6, -70, -53);
  const POLE = '#9AA0A8', GREENR = '#3F8F6A';
  box(31, .4, 15, '#B9B5AC', x, .2, z + .5); box(22, .4, 15, '#B9B5AC', x - 19, .2, z + .5).userData.rigid = [0, 0]; // apron continues west under the first coach (the road stub there is gone) box(31, .25, .5, '#9E9A90', x, .45, z + 8); // concrete apron and kerb
  // steel poles, low dark canopy and the raised green corrugated roof in the middle
  for (let i = 0; i < 7; i++) [-65.2, -57.6].forEach(zz => box(.35, 5, .35, POLE, x - 13 + i * 4.35, 2.9, zz));
  box(29, .3, 11.4, '#3E4C46', x, 5.5, z - 1.6); box(29.4, .25, 11.8, '#5B6D64', x, 5.7, z - 1.6, { cast: false });
  prismMesh(10, 2.6, 22, GREENR, x, 5.8, z - 1.6); box(22, 1.1, .3, '#2F7A58', x, 6.3, z + 3.9, { cast: false }); box(22.2, .2, .4, '#2A6B4D', x, 5.9, z + 3.95, { cast: false });
  // name board (real text on the real terminal), ticket booths (red and blue), kiosk, benches
  sign('TERMINAL BAS KOTA BHARU', '#2E8B57', '#FFFFFF', x, 4.6, z + 4.95, 12); // in front of the steel poles (z+4.4), not behind them
  box(4.2, 2.7, 2.6, '#C8332B', x - 1.6, 1.75, z - 2.5); box(4.3, .5, 2.7, '#F4EFE6', x - 1.6, 2.7, z - 2.5, { cast: false }); sign('SANI', '#E03E36', '#FFFFFF', x - 1.6, 3.4, z - 1.15, 3, 0);
  box(3.4, 2.7, 2.6, '#1E3F8F', x + 2.3, 1.75, z - 2.5); box(2.6, 1.2, 1.2, '#F4EFE6', x + 2.3, 1.0, z - .6);
  box(1.4, 2.6, 1, '#EDEDED', x - 6.2, 1.7, z - 1); box(5, .7, 1.3, '#8A5A3A', x + 8, .8, z - 3); box(5, .7, 1.3, '#8A5A3A', x - 9, .8, z - 3);
  addCol(x, z - 1.5, 29, 11);
  const b1 = saniBus(x - 18.6, z + 5.6, 1), b2 = saniBus(x - 5.9, z + 5.6, -1); addCol(x - 18.6, z + 5.6, 12.4, 2.8); addCol(x - 5.9, z + 5.6, 12.4, 2.8); // parked clear of the roundabout and the lane on z=-48 void b1; void b2;
  poi({ name: 'Terminal Bas', kind: 'a', pos: new THREE.Vector3(x, 10, z), r: 13, stamp: 'Terminal Bas', sub: 'Lembah Sireh', at: [x, z + 7], spawn: 'bas' });
})();
// Stesen ECRL Tunjong (south), modelled on the real station: long white tiled facade with gold vertical bars, three pointed glass arches, a wavy bronze roof edge,
// a white petal-shaped porch and a grey-roofed platform with the white/blue ECRL train. Facade faces north (-z, the arrival plaza).
(function () {
  const x = 10, z = 85; ex(-26, 46, 74, 96);
  const WHITE = '#F4F1EA', GOLDB = '#C9A55A', BRONZE = '#6E5535', GLASS = new THREE.MeshStandardMaterial({ color: '#3B7FA6', roughness: .25, metalness: .2, emissive: '#16405A', emissiveIntensity: .5, flatShading: true });
  const ext = (shape, depth, color, px, py, pz) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), typeof color === 'string' ? mat(color) : color); m.position.set(px, py, pz); m.castShadow = true; m.receiveShadow = true; city.add(m); return m; };
  const arch = (w, h, shoulder) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, shoulder); sh.quadraticCurveTo(-w / 2, shoulder + (h - shoulder) * .62, 0, h); sh.quadraticCurveTo(w / 2, shoulder + (h - shoulder) * .62, w / 2, shoulder); sh.lineTo(w / 2, 0); sh.lineTo(-w / 2, 0); return sh; };
  const WH = 9.5, zf = z - 4; // wall height, front face z
  box(48, .9, 16, '#D9D2C2', x, .45, z + 1); box(46, WH, 8, WHITE, x, .9 + WH / 2, z);
  box(46.2, 1.3, 8.2, '#CFC8B8', x, 1.55, z, { cast: false }); // dark plinth band under the tiles
  // gold vertical bars (taller towards the middle, as on the real facade)
  for (let i = -21; i <= 21; i++) { const ax = i * 1.05; if (Math.abs(ax) < 8.3) continue; const hh = 2.4 + 3.2 * Math.exp(-Math.pow(ax / 16, 2)); box(.55, hh, .12, GOLDB, x + ax, 5.6 + (hh - 3) * .1, zf - .06, { cast: false }); }
  // three pointed arches with glass (middle one tallest)
  [[0, 5.4, 8.4, 5.4], [-6, 3.6, 6.2, 4], [6, 3.6, 6.2, 4]].forEach(([ax, w, h, sh]) => {
    
    ext(arch(w + 1.2, h + .8, sh + .1), .7, WHITE, x + ax, .9, zf - .65);
    const g = new THREE.Mesh(new THREE.ShapeGeometry(arch(w, h, sh)), GLASS); g.position.set(x + ax, .9, zf - .66); g.rotation.y = Math.PI; city.add(g);
    for (let k = -1; k <= 1; k++) box(.1, h * .8, .1, '#DDE6EA', x + ax + k * w * .25, .9 + h * .4, zf - .7, { cast: false });
  });
  // white petal-shaped porch in front of the middle arch
  { const o = arch(7.4, 6.6, 2.2), hole = new THREE.Path(); hole.moveTo(-2.3, 0); hole.lineTo(-2.3, 2); hole.quadraticCurveTo(-2.3, 3.6, 0, 5.2); hole.quadraticCurveTo(2.3, 3.6, 2.3, 2); hole.lineTo(2.3, 0); hole.lineTo(-2.3, 0); o.holes.push(hole); ext(o, 5, WHITE, x, .9, zf - 5.8); }
  // wavy bronze roof edge: higher in the middle
  { const top = [], bot = []; for (let i = 0; i <= 24; i++) { const ax = -24.5 + i * (49 / 24); const yy = WH + .9 + .25 + 2.6 * Math.exp(-Math.pow(ax / 13, 2)); top.push([ax, yy]); bot.push([ax, yy - 1]); }
    const sh = new THREE.Shape(); sh.moveTo(top[0][0], top[0][1]); top.forEach(p => sh.lineTo(p[0], p[1])); for (let i = bot.length - 1; i >= 0; i--) sh.lineTo(bot[i][0], bot[i][1]); sh.closePath();
    ext(sh, 11, '#7A8794', x, 0, z - 5.2);
    const eb = new THREE.Shape(); eb.moveTo(top[0][0], top[0][1] - .6); top.forEach(p => eb.lineTo(p[0], p[1] - .55)); for (let i = bot.length - 1; i >= 0; i--) eb.lineTo(bot[i][0], bot[i][1] + .05); eb.closePath();
    ext(eb, .5, BRONZE, x, 0, z - 5.7); }
  sign('ECRL TUNJONG', '#FFF7E6', '#1A1B3A', x, 16.6, z - 5.3, 10, Math.PI); sign('ECRL TUNJONG', '#FFF7E6', '#1A1B3A', x, 16.6, z + 5.9, 10);
  // platform side: grey canopy over the platform and the track
  box(46, .5, 3, '#CFCABF', x, 1.15, z + 7); box(46, .4, 9, '#9AA3AD', x, 7.2, z + 8.6); box(46.4, .3, 9.4, '#7B848F', x, 7.45, z + 8.6, { cast: false });
  for (let i = 0; i < 8; i++) { box(.45, 6.3, .45, '#8A929C', x - 21 + i * 6, 3.9, z + 5.6); box(.45, 6.3, .45, '#8A929C', x - 21 + i * 6, 3.9, z + 12); }
  // track: ballast, rails, sleepers
  box(48, .35, 3.6, '#8E8A82', x, .2, z + 9.8, { cast: false }); for (const k of [-.72, .72]) box(48, .16, .14, '#4A4F57', x, .5, z + 9.8 + k, { cast: false });
  for (let i = 0; i < 48; i++) box(.3, .1, 2.2, '#6B6258', x - 23.5 + i, .42, z + 9.8, { cast: false });
  // ECRL train (white body, blue wave livery, bullet nose), parked at the platform
  { const tr = new THREE.Group(), BLUE = '#1D4FA3', NAVY = '#14306B', cars = 4, L = 9.2, W = 2.7, H = 3, y0 = 1.05;
    const tb = (w, h, d, c, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(px, py, pz); m.castShadow = true; tr.add(m); return m; };
    for (let c = 0; c < cars; c++) { const cx = (c - (cars - 1) / 2) * (L + .25);
      tb(L, H, W, '#F6F8FB', cx, y0 + H / 2, 0); tb(L - .4, .55, W + .04, '#1B2A44', cx, y0 + 1.95, 0); // body + window band
      tb(L, .5, W + .05, BLUE, cx, y0 + .75, 0); tb(L - 1, .35, W + .02, BLUE, cx - .5, y0 + .38, 0); tb(L, .28, W - .6, BLUE, cx, y0 + H + .1, 0); // blue waist/sill/roof
      tb(.5, H - .6, W + .05, '#E8EEF5', cx + L / 2, y0 + H / 2, 0, 0); tb(L * .7, .9, W + .08, BLUE, cx + L * .1, y0 + 1.1, 0).scale.y = .7;
      tb(L - .6, .7, W - .4, '#2A2F38', cx, y0 - .15, 0); // bogie skirt
      tb(.2, 1.5, W + .1, '#0F1E3D', cx - L * .3, y0 + 1.5, 0); }
    const front = (sd) => { const ex0 = sd * ((cars * (L + .25)) / 2 + .1), sph = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat('#F6F8FB')); sph.scale.set(3.1, H / 2 + .1, W / 2); sph.position.set(ex0 - sd * .35, y0 + H / 2, 0); sph.castShadow = true; tr.add(sph);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.02, 14, 8, 0, Math.PI * 2, 0, Math.PI * .42), mat(BLUE)); cap.scale.set(3.12, H / 2 + .12, W / 2 + .02); cap.position.copy(sph.position); tr.add(cap);
      const ws = tb(.12, .8, W * .62, NAVY, ex0 + sd * 1.5, y0 + H * .72, 0); ws.rotation.z = -sd * .5; };
    front(1); front(-1);
    for (let c = 0; c < cars; c++) { const cx = (c - (cars - 1) / 2) * (L + .25); for (let i = -2; i <= 2; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .55), new THREE.MeshBasicMaterial({ color: '#8FB7D8' })); w.position.set(cx + i * 1.5, y0 + 1.95, -W / 2 - .03); w.rotation.y = Math.PI; tr.add(w); } }
    const lg = sign('ECRL', '#F6F8FB', '#1D4FA3', x - 1, y0 + 1.1, z + 9.8 - W / 2 - .05, 3, Math.PI); city.remove(lg); lg.position.set(-1, y0 + 1.1, -W / 2 - .05); tr.add(lg);
    tr.position.set(x, 0, z + 9.8); city.add(tr); }
  addCol(x, z + 3, 46, 20);
  poi({ name: 'Stesen ECRL Tunjong', kind: 'a', pos: new THREE.Vector3(x, 12, z), r: 14, stamp: 'Tunjong', sub: 'Ketibaan', at: [x, z - 17], spawn: 'ecrl' });
})();
// Airport (Pengkalan Chepa): terminal, control tower, airliner on the apron and ground vehicles. All inside x 54..92, z -44..-12.5 (roads stay clear).
(function () {
  const x = 72, tz = -18.5; ex(54, 92, -44, -12);
  const place = (geo, px, py, pz, ry = 0, sc = 1) => { const m = new THREE.Mesh(geo, propMat); m.position.set(px, py, pz); m.rotation.y = ry; m.scale.setScalar(sc); m.castShadow = m.receiveShadow = true; city.add(m); return m; };
  // apron + markings
  box(36, .12, 21.5, '#5C5F68', 73, .06, -33.25, { cast: false });
  box(36, .14, .25, '#FFC93C', 73, .1, -33.5, { cast: false });                  // stand centreline
  box(.25, .14, 12, '#FFC93C', 66.5, .1, -30, { cast: false });                   // lead-in line from the door
  [-41.5, -24.5].forEach(zz => box(36, .14, .2, '#F4F2EA', 73, .1, zz, { cast: false }));
  for (const px of [58, 88]) for (const pz of [-27, -38]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.3, .7, 8), mat('#FF7A1A')); c.position.set(px, .35, pz); city.add(c); }
  place(terminalGeo(), x, 0, tz);
  place(airlinerGeo(), x, 2.97, -33.5, Math.PI, .9);                              // nose west, port side (door) toward the terminal
  place(towerGeo(), 88, 0, -27);
  place(groundVehicleGeo('fuel'), 85, 0, -37, .15);
  place(groundVehicleGeo('tug'), 60, 0, -37.5, Math.PI + .1);
  sign('LAPANGAN TERBANG', '#FFF7E6', '#4A4778', x - 8.2, 11.0, tz + 4.65, 8);
  addCol(x, tz, 28, 8); addCol(66.5, -26.5, 3.2, 9); addCol(x, -33.5, 19, 3.4); addCol(88, -27, 6.4, 6.4); addCol(85, -37, 5.8, 2.2);
  poi({ name: 'Lapangan Terbang', kind: 'a', pos: new THREE.Vector3(x, 12, tz), r: 14, stamp: 'Lapangan Terbang', sub: 'Pengkalan Chepa', at: [x, -11.5], spawn: 'udara' });
})();
// vendor shop helper
function vendorShop(o) {
  const { x, z, w, d, h, color, sgn, sgnBg, sgnFg, face } = o;
  box(w, h, d, color, x, h / 2, z); box(w + .4, .6, d + .4, '#1A1B3A', x, h + .3, z);
  box(w - 1, 3.2, .15, '#BFE7EE', x, 2.2, z + face * (d / 2 + .05), { cast: false });
  const aw = box(w - .4, .3, 2.4, o.awning || '#E03E36', x, 4.1, z + face * (d / 2 + 1.1)); aw.rotation.x = face * .22;
  sign(sgn, sgnBg, sgnFg, x, h - 1.4, z + face * (d / 2 + .12), Math.min(w - .5, 10), face > 0 ? 0 : Math.PI);
  addCol(x, z, w, d); ex(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
}
// The real mall is southwest of Stadium Sultan Muhammad IV on Jalan Hamzah.
const mallX = -41, mallZ = 86;
buildKbMall(city, mallX, mallZ, sign);
// The Jalan Hamzah carriageway starts at x = -34. Keep the footway behind that edge.
box(2.3, .16, 21, '#CFC3B3', -35.55, .08, mallZ, { cast: false });
box(.4, .19, 21, '#EADDCA', -34.2, .095, mallZ, { cast: false });
addCol(mallX, mallZ, 9.7, 23);
ex(mallX - 5.6, mallX + 5.6, mallZ - 12, mallZ + 12);
poi({ name: 'KB Mall', kind: 'l', pos: new THREE.Vector3(mallX, 11, mallZ), r: 9, stamp: 'KB Mall', sub: 'Jalan Hamzah · Beli-belah dalam talian', at: [-34.9, mallZ + 2.1] });
// Ikan Bakar Pok Su — riverside stall (3D model in ikanBakarModel.js)
(function () {
  const x = -39, z = 16; ex(-46, -34, 4, 28);
  city.userData.fishStall = buildIkanBakar(city, x, z, signTex);
  addCol(x + 3.1, z, 1.9, 12.8); // the counter
  poi({ name: 'Ikan Bakar Pok Su', kind: 'v', pos: new THREE.Vector3(x, 10, z), r: 12, stamp: 'Ikan Bakar', sub: 'Kedai sebenar · konsep', game: 'grill', mg: 'Panggang Kilat', desc: 'Panggang ikan tepat pada masa, hidang sebelum hangus.', at: [x + 6, z] });
})();;
const GEN_DESC = 'Bangunan generik buat sementara. Reka bentuk dan mini game akan menyusul.';
// Meney Gaming: first confirmed partner, real brand (lime M mark on ink), used with the owner's permission
(function () {
  const x = 22, z = .6, w = 10, d = 9, h = 8, fz = z - d / 2; const INK = '#101711', LIME = '#A7FF1B';
  box(w - .3, h, d, INK, x, h / 2, z); box(w, .5, d + .4, LIME, x, h + .25, z, { cast: false });
  box(w - 1.2, 3.6, .12, '#1D3A2A', x, 2, fz - .05, { cast: false }); // glass front
  box(w - .4, .18, .2, LIME, x, 4.05, fz - .12, { cast: false }); // neon strip
  // Share one high-contrast sign texture between the storefront and roof.
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = INK; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = LIME; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 246);
  const rr = (x0, y0, ww, hh, r) => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, r); g.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, r); g.arcTo(x0, y0 + hh, x0, y0, r); g.arcTo(x0, y0, x0 + ww, y0, r); g.closePath(); };
  g.shadowColor = LIME; g.shadowBlur = 28; g.fillStyle = LIME; rr(40, 48, 160, 160, 26); g.fill(); g.shadowBlur = 0;
  g.fillStyle = INK; g.font = '900 140px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 120, 134);
  g.textAlign = 'center'; g.fillStyle = '#F4F2EA';
  g.font = '900 108px "Arial Black", Impact, sans-serif';
  g.fillText('MENEY GAMING', 602, 131, 754);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(w - .6, (w - .6) / 4), new THREE.MeshBasicMaterial({ map: t }));
  sg.position.set(x, 6.1, fz - .2); sg.rotation.y = Math.PI; city.add(sg);
  // rooftop billboard facing the game camera (south), so the logo reads from the default view
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(w + .4, (w + .4) / 4), new THREE.MeshBasicMaterial({ map: t }));
  roof.position.set(x, h + 2.4, z + 1.5); roof.rotation.x = -.42; city.add(roof);
  box(w + .8, .3, .3, INK, x, h + .9, z + 1.9, { cast: false }); [-w / 2 + .5, w / 2 - .5].forEach(dx => box(.3, 2.4, .3, INK, x + dx, h + 1.4, z + 2.1, { cast: false }));
  // blade sign with the M mark
  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 384; const bg2 = bc.getContext('2d');
  bg2.fillStyle = INK; bg2.fillRect(0, 0, 128, 384); bg2.fillStyle = LIME; bg2.fillRect(14, 14, 100, 100);
  bg2.fillStyle = INK; bg2.font = '900 86px "Arial Black", Impact, sans-serif'; bg2.textAlign = 'center'; bg2.textBaseline = 'middle'; bg2.fillText('M', 64, 68);
  bg2.save(); bg2.translate(64, 252); bg2.rotate(Math.PI / 2); bg2.fillStyle = '#F4F2EA'; bg2.font = '900 56px "Arial Black", Impact, sans-serif'; bg2.fillText('MENEY', 0, 4); bg2.restore();
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.2, 3.3, 1.1), [mat(INK), mat(INK), mat(INK), mat(INK), new THREE.MeshBasicMaterial({ map: bt }), new THREE.MeshBasicMaterial({ map: bt })]);
  blade.position.set(x + w / 2 + .1, 5.2, fz - .7); blade.rotation.y = Math.PI / 2; city.add(blade);
  const glow = new THREE.PointLight(LIME, 18, 14); glow.position.set(x, 4, fz - 2); city.add(glow);
  addCol(x, z, w, d);
  // Keep the building footprint and its entrance approach clear of generated shops.
  ex(x - w / 2, x + w / 2, fz - 3, z + d / 2);
})();
poi({ name: 'Meney Gaming', kind: 'v', pos: new THREE.Vector3(22, 13, 0), r: 11, stamp: 'Meney Gaming', sub: 'Rakan rasmi', game: 'fps', mg: 'Arena Meney FPS', desc: 'Game, konsol, aksesori, trade-in dan repair. Buka setiap hari, 12 tengah hari hingga 9 malam. Minigame: Arena Meney, FPS 3 minit lawan robot atau kawan secara online.', url: 'https://meney.my', hours: { from: 720, to: 1260 }, hoursText: 'Setiap hari, 12 tengah hari hingga 9 malam.', at: [22, -7] });
// Fix Mobile, modelled on the real shophouse photo: peach 3-storey block, glazed upper floors, black signboard with yellow wordmark, yellow shopfront with dark shutter and cream door. Front faces north (-z).
(function () {
  const x = 38, z = .6, w = 9, d = 9, fz = z - d / 2, PEACH = '#E8A07E', YEL = '#F2C23E', INK = '#101010';
  const C = document.createElement('canvas'); C.width = 1024; C.height = 256; const g = C.getContext('2d');
  g.fillStyle = INK; g.fillRect(0, 0, 1024, 256); g.fillStyle = YEL; g.fillRect(0, 214, 1024, 30); g.fillStyle = '#fff'; g.fillRect(0, 202, 1024, 8);
  g.fillStyle = '#E8E8E8'; g.font = '700 22px Arial'; g.textAlign = 'left'; g.fillText('PUSAT MEMBAIKI TELEFON', 24, 34);
  g.fillStyle = YEL; g.font = '900 150px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FIXMOBILE', 512, 116, 960);
  const tx = new THREE.CanvasTexture(C); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const sm = new THREE.MeshBasicMaterial({ map: tx });
  box(w, 7.4, d, PEACH, x, 3.7, z); box(w + .4, .35, d + .4, '#D98E6C', x, 7.5, z);
  box(w - 1.6, .25, .2, '#E9D9A8', x, 4.6, fz - .05, { cast: false });
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { box(2.9, 1.5, .15, '#2E4B63', x - 2.1 + c * 4.2, 5.5 + r * 0 + (r ? 1.4 : 0) - (r ? 0 : 0), fz - .06, { cast: false }); }
  // side pillars + planter walls
  for (const sd of [-1, 1]) { box(1.2, 5.2, 1.2, '#E39A78', x + sd * 4.2, 2.6, fz - .2); box(1.5, .9, 1.4, '#E39A78', x + sd * 4.1, .45, fz - 1.1); }
  // yellow shopfront, dark shutter, cream door
  box(w - 2.6, 3.4, .3, YEL, x, 1.8, fz - .1); box(4.2, 2.9, .2, '#0E0E10', x - 1.3, 1.6, fz - .3); box(1.5, 2.6, .2, '#EBDDAF', x + 2.6, 1.4, fz - .3);
  box(5.2, .06, .2, '#E8E8E8', x - 1.3, 1.2, fz - .42, { cast: false });
  // black signboard (front) and welcome board
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(w - .2, (w - .2) / 4), sm); sg.position.set(x, 5.9, fz - .95); sg.rotation.y = Math.PI; // in front of the side pillars (their face is at fz-.8), or they cut off the ends of the board city.add(sg);
  box(w - .1, (w - .2) / 4 + .2, .3, INK, x, 5.9, fz - .15, { cast: false }); sg.position.z = fz - .35;
  sign('WELCOME TO FIXMOBILE', INK, '#FFFFFF', x, 3.9, fz - .4, 5.4, Math.PI);
  // banner
  box(7.6, 1.2, .08, '#CFE8F2', x, 2.9, fz - .55, { cast: false });
  // rooftop billboard facing the south camera
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), sm); rf.position.set(x, 9.4, z + 1.5); rf.rotation.x = -.42; city.add(rf);
  box(w + .2, .25, .3, INK, x, 8.1, z + 1.9, { cast: false }); [-w / 2 + .5, w / 2 - .5].forEach(dx => box(.3, 1.8, .3, INK, x + dx, 8.8, z + 2.1, { cast: false }));
  addCol(x, z, w, d); ex(x - w / 2, x + w / 2, fz - 3, z + d / 2);
})();
poi({ name: 'Fix Mobile', kind: 'v', pos: new THREE.Vector3(38, 12, 0), r: 10, stamp: 'Fix Mobile', sub: 'Kedai sebenar · konsep', game: 'repair', mg: 'Repair Telefon', desc: 'Buka skru, tukar skrin dan bateri, sebelum masa tamat.', at: [38, -7] });
// KB Tackle: the town's fishing shop (walk in for the interior, see tackle.js). Shophouse in navy and sky blue with a striped awning; front faces north (-z).
function buildTackleShop(x, z) { // built after the Map v2 remap (see below), in final coordinates
  const w = 11, d = 9, fz = z - d / 2, NAVY = '#14456B', SKY = '#CFE8F5', GOLD = '#FFC93C';
  const C = document.createElement('canvas'); C.width = 1024; C.height = 256; const g = C.getContext('2d');
  g.fillStyle = '#0E2A44'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = GOLD; g.lineWidth = 9; g.strokeRect(9, 9, 1006, 238); g.fillStyle = GOLD; g.font = '900 150px "Baloo 2","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KB TACKLE', 560, 112);
  g.fillStyle = '#9CD3F0'; g.font = '700 32px sans-serif'; g.fillText('JORAN · UMPAN · PERALATAN MEMANCING', 560, 214);
  g.fillStyle = GOLD; g.beginPath(); g.ellipse(120, 120, 64, 36, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(178, 120); g.lineTo(230, 82); g.lineTo(230, 158); g.fill(); g.fillStyle = '#0E2A44'; g.beginPath(); g.arc(84, 112, 7, 0, 7); g.fill();
  const tx = new THREE.CanvasTexture(C); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  box(w, 6.4, d, SKY, x, 3.2, z); box(w + .5, .4, d + .5, NAVY, x, 6.5, z); box(w, 1.4, .3, NAVY, x, .7, fz - .1);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(w - .6, (w - .6) / 4), new THREE.MeshBasicMaterial({ map: tx })); sg.position.set(x, 5.4, fz - .42); sg.rotation.y = Math.PI; city.add(sg);
  box(w - .3, (w - .6) / 4 + .3, .3, '#0E2A44', x, 5.4, fz - .2, { cast: false });
  // awning stripes over the window and door
  for (let i = 0; i < 10; i++) box(w / 10, .18, 2.0, i % 2 ? '#FFFFFF' : '#1F6FB0', x - w / 2 + w / 20 + i * (w / 10), 3.85 - .0, fz - 1.1, { cast: false });
  box(w, .5, .12, '#1F6FB0', x, 3.6, fz - 2.1, { cast: false });
  // window (rods seen through the glass) and glazed door
  box(5, 2.2, .15, '#BFE6F5', x - 2.2, 1.9, fz - .32, { cast: false }); box(5.3, .15, .22, NAVY, x - 2.2, .75, fz - .35, { cast: false }); box(5.3, .15, .22, NAVY, x - 2.2, 3.05, fz - .35, { cast: false });
  for (let i = 0; i < 6; i++) { const rd = new THREE.Mesh(new THREE.CylinderGeometry(.03, .06, 2.9, 6), new THREE.MeshStandardMaterial({ color: ['#1B1B1F', '#C8341F', '#1F5FA8', '#E8A100'][i % 4], roughness: .4 })); rd.position.set(x - 4 + i * .6, 1.9, fz - .55); rd.rotation.z = -.1 + i * .035; city.add(rd); }
  box(2.1, 3.1, .15, '#8FC4E0', x + 2.9, 1.6, fz - .32, { cast: false }); box(2.4, .15, .22, NAVY, x + 2.9, 3.2, fz - .35, { cast: false }); box(.16, 3.2, .22, NAVY, x + 1.8, 1.6, fz - .35, { cast: false }); box(.16, 3.2, .22, NAVY, x + 4.0, 1.6, fz - .35, { cast: false });
  box(.9, .3, .1, GOLD, x + 2.9, 1.5, fz - .45, { cast: false });
  // pavement apron, bait cooler, rod stand, buoys, A-frame board
  box(w + 2, .12, 3.4, '#B9B1A2', x, .06, fz - 1.7, { cast: false }); box(1.2, .8, .8, '#E03E36', x - 4.6, .55, fz - 1.4); box(1.25, .12, .85, '#FFFFFF', x - 4.6, 1.0, fz - 1.4, { cast: false });
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 10, 8), new THREE.MeshStandardMaterial({ color: ['#E03E36', '#FFFFFF', '#FFC93C'][i], roughness: .5 })); b.position.set(x + 4.6 + (i % 2) * .5, 3.4 - i * .55, fz - 1.3); city.add(b); }
  sign('MASUK · JORAN & UMPAN', '#FFF1B8', '#0E2A44', x + 5.0, 1.0, fz - 2.6, 1.9, Math.PI);
  addCol(x, z, w, d); ex(x - w / 2 - 1, x + w / 2 + 1, fz - 4, z + d / 2 + 1);
}
poi({ name: 'KB Tackle', kind: 'l', pos: new THREE.Vector3(48, 8, 105), r: 9, stamp: 'KB Tackle', sub: 'Kedai pancing · dalam bandar', game: 'tackle', mg: 'Masuk kedai', desc: 'Kedai joran dan umpan di tengah bandar. Masuk untuk beli joran, umpan dan alat, atau jual hasil tangkapan.', at: [48, 96.5] });
// Min House Camp (Kampung Pulau, Kubang Kerian): kayak and ATV activities; see minhouse.js. South of the town on the river bank.
{ const pc = buildMinHouse({ city, box, sign, addCol, ex, mat, road, palm });
  poi({ name: 'Min House Camp', kind: 'l', pos: new THREE.Vector3(pc.x, 10, pc.z), r: 14, stamp: 'Min House Camp', sub: 'Kubang Kerian · Kayak dan ATV', game: 'camp', mg: 'Aktiviti kem', desc: 'Kem eko kampung di tepi Sungai Kelantan, Kampung Pulau, Kubang Kerian. Dayung kayak, dan pandu ATV. Kedudukan dan reka bentuk kem dalam game ialah rekaan permainan.', at: [pc.x, pc.z - 5] }); }
// Abe Din Auto, modelled on the shop photos: an open-front lot under a black corrugated fascia with the gold name, a white corner column and a utility pole in front,
// strip lights over a dark shed, Perodua-style cars parked nose-out behind a black wire-mesh fence on a concrete pad. The front faces south (+z) toward the lane on z=32.
(function () {
  const x = 72, z = 8; ex(54, 92, -4, 28);
  const INK = '#22252B', WHITEC = '#F1EFE8', fz = z + 4; // shed spans z 4..12
  const fc = document.createElement('canvas'); fc.width = 1600; fc.height = 256; { const g = fc.getContext('2d');
    g.fillStyle = '#26292F'; g.fillRect(0, 0, 1600, 256); for (let i = 0; i < 1600; i += 14) { g.fillStyle = i % 28 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.28)'; g.fillRect(i, 0, 7, 256); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 178px "Nunito", "Baloo 2", Arial, sans-serif'; try { g.letterSpacing = '18px'; } catch (e) {}
    g.fillStyle = '#7A5E12'; g.fillText('ABE DIN AUTO', 806, 116, 1380); g.fillStyle = '#E9B93A'; g.fillText('ABE DIN AUTO', 800, 110, 1380);
    g.font = '700 26px Arial, sans-serif'; try { g.letterSpacing = '3px'; } catch (e) {} g.fillStyle = '#CFCFCF'; g.fillText('KG KENALI, KUBANG KERIAN, 16150 KOTA BHARU, KELANTAN', 800, 224, 1100); }
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 4;
  const mc = document.createElement('canvas'); mc.width = mc.height = 64; { const g = mc.getContext('2d'); g.strokeStyle = '#15171B'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.lineWidth = 1.5; g.stroke(); }
  const mt = new THREE.CanvasTexture(mc); mt.wrapS = mt.wrapT = THREE.RepeatWrapping;
  box(29, .12, 24, '#8E8B86', x, .06, z + 8, { cast: false }); // concrete pad (shed + lot)
  box(26, 6, .35, INK, x, 3, z - 3.9); box(.35, 6, 8, INK, x - 13, 3, z); box(.35, 6, 8, INK, x + 13, 3, z); // back and side walls
  box(26.8, .5, 9.2, '#1B1D22', x, 8.75, z + .3); // roof slab
  const fas = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.16), new THREE.MeshBasicMaterial({ map: ft })); fas.position.set(x, 6.6, fz + .36); city.add(fas); box(26.4, 4.3, .4, INK, x, 6.6, fz + .12);
  box(26, 3.3, .2, '#17191D', x, 3.7, z - 3.2, { cast: false }); // dark interior wall
  for (const dx of [-8, 0, 8]) box(5, .14, .35, '#FFFFFF', x + dx, 4.35, fz - .4, { cast: false, emissive: '#FFFFFF' });
  box(.7, 4.6, .7, WHITEC, x - 12.6, 2.3, fz + .4); // white corner column (no column mid-opening, it blocked the view of the cars)
  // cars: red one deep in the shed, four parked nose-out in the lot
  [[x + 3.5, z - 0.8, 'myvi', '#C8262C', 0, 1], [x - 8.2, fz + 6.2, 'myvi', '#6FA84B', .18, 0], [x - 3.2, fz + 6.8, 'axia', '#B9BCC5', -.1, 0], [x + 2.6, fz + 6.4, 'axia', '#F2C230', .08, 0], [x + 8.2, fz + 6.9, 'axia', '#B9BCC5', -.2, 0]]
    .forEach(([cx, cz, t, c, yaw, dark]) => { const cr = nationalCar(t, c); cr.position.set(cx, 0, cz); cr.rotation.y = -Math.PI / 2 + yaw; if (dark) cr.scale.setScalar(.95); city.add(cr); });
  // black wire-mesh fence around the lot: posts, rails and a see-through mesh
  const FZ = fz + 12.5, FX0 = x - 14.2, FX1 = x + 14.2;
  const mesh = (len, cx2, cz2, ry) => { const t2 = mt.clone(); t2.needsUpdate = true; t2.repeat.set(len / 1.2, 1.4); const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.7), new THREE.MeshBasicMaterial({ map: t2, transparent: true, alphaTest: .2, side: THREE.DoubleSide })); m.position.set(cx2, .95, cz2); m.rotation.y = ry; city.add(m); box(ry ? .12 : len, .12, ry ? len : .12, '#15171B', cx2, 1.85, cz2, { cast: false }); };
  mesh(FX1 - FX0, x, FZ, 0); mesh(FZ - fz - 1, FX0, (FZ + fz + 1) / 2, Math.PI / 2); mesh(FZ - fz - 1, FX1, (FZ + fz + 1) / 2, Math.PI / 2);
  for (let px = FX0; px <= FX1 + .1; px += 4.73) box(.22, 2, .22, '#15171B', px, 1, FZ); for (let pz = fz + 1; pz <= FZ; pz += 3.9) { box(.22, 2, .22, '#15171B', FX0, 1, pz); box(.22, 2, .22, '#15171B', FX1, 1, pz); }
  addCol(x, z, 26, 8); addCol(x, FZ, 28.4, .5); addCol(FX0, (FZ + fz) / 2, .5, FZ - fz); addCol(FX1, (FZ + fz) / 2, .5, FZ - fz);
  poi({ name: 'Abe Din Auto', kind: 'v', pos: new THREE.Vector3(x, 13, z), r: 15, stamp: 'Abe Din Auto', sub: 'Bengkel kereta', game: 'cars', mg: 'Bilik Pameran Kereta', desc: 'Beli kereta dengan Pitis. Kereta akan dihantar ke garaj tepi rumah Danial, dan kau boleh memandunya keliling Kota Bharu.', at: [x, FZ + 1.2] });
})();
// Muzium Negeri Kelantan: colonial-style stone building (1930s, former land office). Generic stylised version, not an exact copy.
(function () {
  const x = -12, z = 55; ex(x - 13, x + 13, z - 6, z + 10);
  box(25.4, .8, 13.4, '#BDB39C', x, .4, z); box(24, 8, 12, '#F1E8D2', x, 4.8, z); box(24.6, .5, 12.6, '#D8CDB0', x, 5.1, z, { cast: false });
  box(25.6, .6, 13.6, '#8E3B2B', x, 9.1, z); box(20, 1.4, 10, '#A24A36', x, 10, z); box(12, 1.2, 6, '#A24A36', x, 11.3, z);
  for (let c = 0; c < 7; c++) { if (c === 3) continue; box(1.7, 2.2, .12, '#9FD3E0', x - 9.6 + c * 3.2, 7.2, z + 6.05, { cast: false }); box(1.7, 2.4, .12, '#9FD3E0', x - 9.6 + c * 3.2, 3.2, z + 6.05, { cast: false }); }
  box(3, 3.4, .14, '#4A2E1A', x, 2.5, z + 6.06, { cast: false });
  [-3.6, -1.2, 1.2, 3.6].forEach(dx => box(.8, 6, .8, '#FBF6E8', x + dx, 3.8, z + 7.4));
  box(10, .6, 3.4, '#FBF6E8', x, 7.1, z + 7.2); const pd = box(9, 1.6, 3, '#F1E8D2', x, 8.2, z + 7.2); pd.scale.set(1, .8, 1);
  sign('MUZIUM NEGERI KELANTAN', '#8E3B2B', '#FFF7E6', x, 9.1, z + 8.95, 12);
  addCol(x, z, 24, 12);
  poi({ name: 'Muzium Negeri Kelantan', kind: 'l', pos: new THREE.Vector3(x, 14, z), r: 14, stamp: 'Muzium Negeri', sub: 'Muzium', game: 'soon', mg: 'Mini game', wall: true, desc: 'Muzium sejarah dan budaya Kelantan. Mini game akan dibuka tidak lama lagi. Di sini ada Dinding Perintis, nama beta tester yang pertama.', at: [x, z + 10.5] });
})();
// Perpustakaan Awam Kelantan (Pustaka Awam KB), modelled on photos: glazed ground floor between green columns with a yellow band, a row of cantilevered
// coloured boxes (pink, orange, red) with slit windows on the first floor, each topped by a green sawtooth gable with a dark recess. Built facing +z, then the whole
// building is turned to face north (-z) so the front door opens onto the main road at z=-8.
(function () {
  const x = -12, z = 1.6, n0 = city.children.length; ex(x - 12.5, x + 12.5, z - 6, z + 9); // z kept clear of the lane on the z=-8 road
  const GREEN = '#86C23F', GABLE = '#8FCB6A', YEL = '#F2C23E', GLASSD = '#2E4B57', BAYS = 7, BW = 3.3, zb = z + .3;
  const colors = ['#E8678A', '#F0983A', '#E5483A', '#F0983A', '#E5483A', '#F0983A', '#E8678A'];
  const gable = (w, h, len, color, cx, cy, cz0) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(0, h); sh.lineTo(w / 2, 0); sh.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }), mat(color)); m.position.set(cx, cy, cz0); m.castShadow = true; m.receiveShadow = true; city.add(m); return m; };
  box(24, .4, 10, '#BDB39C', x, .2, zb); // plinth
  box(22.6, 3.4, 8, GLASSD, x, 2.2, zb - .2); // glazed ground floor
  for (let i = 0; i < 12; i++) box(.1, 3.2, .1, '#8FB6C4', x - 10.2 + i * 1.85, 2.2, zb + 3.82, { cast: false });
  box(23.4, .7, 8.4, YEL, x, 3.3, zb - .1, { cast: false }); box(23.4, .5, .2, '#FFFFFF', x, 1.0, zb + 4.1, { cast: false });
  for (let i = 0; i <= BAYS; i++) box(.55, 4.2, .55, GREEN, x + (i - BAYS / 2) * BW, 2.4, zb + 4.2); // pilotis
  // first floor: cantilevered coloured boxes, slit windows, sawtooth gables
  for (let i = 0; i < BAYS; i++) {
    const cx = x + (i - (BAYS - 1) / 2) * BW, col = colors[i];
    box(BW - .1, 3.2, 9.4, col, cx, 5.6, zb + .5); box(BW - .1, .25, 9.6, '#EDE7DA', cx, 3.95, zb + .5, { cast: false });
    for (const o of [-.7, .7]) box(.22, 1.9, .1, '#1E2430', cx + o, 5.7, zb + 5.25, { cast: false });
    box(BW, .35, 9.6, GREEN, cx, 7.3, zb + .5);
    gable(BW + .2, 2.1, .6, GABLE, cx, 7.45, zb + 4.9); gable(BW - .8, 1.5, .62, '#2A2018', cx, 7.6, zb + 4.95);
    gable(BW, 2.0, 8, GABLE, cx, 7.45, zb - 4.2);
  }
  sign('PERPUSTAKAAN AWAM KELANTAN', '#F7F5EE', '#2B3A4A', x, 8.4, zb + 6.1, 10); // clear of the gable teeth (they reach z+5.5)
  box(2.4, 1.1, .1, '#2B5FA8', x - 9.6, .9, zb + 4.4, { cast: false }); // entrance sign
  { const grp = new THREE.Group(); grp.position.set(x, 0, zb); grp.rotation.y = Math.PI; const kids = city.children.slice(n0); kids.forEach(o => { o.position.x -= x; o.position.z -= zb; grp.add(o); }); city.add(grp); }
  sign('PERPUSTAKAAN AWAM KELANTAN', '#F7F5EE', '#2B3A4A', x, 8.6, zb + 5.3, 10); // second name board on the south side, readable from the default camera
  addCol(x, zb, 23.4, 9.8);
  poi({ name: 'Pustaka Awam KB', kind: 'l', pos: new THREE.Vector3(x, 12, z), r: 13, stamp: 'Pustaka Awam', sub: 'Dibuka tidak lama lagi', game: 'soon', mg: 'Mini game', shelf: true, desc: 'Perpustakaan awam Kota Bharu. Bangunan sementara dengan bentuk anggaran. Bahagian dalam dan mini game akan dibuka tidak lama lagi.', at: [x, z - 5.5] });
})();
// Gelanggang Seni (generic, opening soon) west of the stadium, and Tambatan Diraja (generic royal landing) on the river bank
(function () {
  // Gelanggang Seni, modelled on photos: a long Kelantan Malay building (red-brown walls, olive corrugated roof, terracotta cross-gable) at the back, an open
  // stage pavilion (white base, wood lattice, scalloped red-tile hip roof) on the left, a balai with a maroon roof on the right, and wau bulan on easels between.
  ex(55, 79, 52.5, 66);
  { const BR = '#A5452C', DK = '#5A2E1E', OL = '#B59A3A', TC = '#B4532F';
    const rp = (w, h, len, color, cx, cy, cz, alongX) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(0, h); sh.lineTo(w / 2, 0); sh.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }), mat(color)); if (alongX) { m.rotation.y = Math.PI / 2; m.position.set(cx - len / 2, cy, cz); } else m.position.set(cx, cy, cz - len / 2); m.castShadow = m.receiveShadow = true; city.add(m); return m; };
    box(25, .05, 13.5, '#B3A090', 66.5, .03, 59.4, { cast: false }); for (let i = 0; i < 9; i++) box(25, .01, .06, '#9C8A7A', 66.5, .06, 53.6 + i * 1.5, { cast: false }); // brick paving
    // main building (front faces south)
    { const cx = 67, cz = 55.3, FZ = cz + 2.6;
      box(20.4, 3.4, 5.2, BR, cx, 1.7, cz); box(20.8, .3, 5.6, '#7A3A24', cx, 3.45, cz, { cast: false });
      rp(6.6, 1.9, 21.2, OL, cx, 3.5, cz, true); // olive corrugated long roof
      rp(7.2, 2.6, 6, TC, cx, 3.5, cz + 1.1, false); // terracotta cross-gable toward the front
      { const gz = FZ + 1.9, g = rp(6.4, 2.35, .14, '#D9B77A', cx, 3.55, gz, false); box(1.1, 1.1, .08, '#C98A4A', cx, 4.6, gz + .12, { cast: false }); }
      for (let i = 0; i < 6; i++) { const wx = cx - 8.5 + i * 3.4; if (Math.abs(wx - cx) < 2.2) continue; box(1.9, 1.5, .1, '#2E3A44', wx, 1.95, FZ + .02, { cast: false }); box(2.1, .12, .14, '#7A3A24', wx, 2.75, FZ + .06, { cast: false }); box(.08, 1.5, .12, '#7A3A24', wx, 1.95, FZ + .07, { cast: false }); box(1.9, .08, .12, '#7A3A24', wx, 1.95, FZ + .07, { cast: false }); }
      box(1.5, 2.4, .12, '#6B3220', cx, 1.2, FZ + .03); box(2.2, .3, .6, '#7A3A24', cx, 2.6, FZ + .35, { cast: false }); // door + small hood
      [[-7.6, 0], [-4.8, 0], [4.8, 0], [7.6, 0]].forEach(([dx]) => box(1.7, .38, .55, '#E5B73B', cx + dx, .22, FZ + .45)); // yellow ledge benches
      [[-6.2], [6.2]].forEach(([dx]) => box(.7, .45, .4, '#EDEDEA', cx + dx, 3.0, FZ + .25, { cast: false })); // air-con units
      sign('GELANGGANG SENI', '#4A2418', '#FFE2A8', cx, 4.35, FZ + 2.05, 5.6);
      addCol(cx, cz, 20.4, 5.2); }
    // stage pavilion (left)
    { const sx = 59.6, sz = 62.2, SW = 8, SD = 5;
      box(SW, .9, SD, '#EFEFEA', sx, .45, sz); box(SW + .2, .1, SD + .2, '#8A5A30', sx, .93, sz, { cast: false });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => box(.3, 3.2, .3, DK, sx + dx * (SW / 2 - .35), 2.5, sz + dz * (SD / 2 - .3)));
      box(SW, 2.3, .15, '#1B1410', sx, 2.2, sz - SD / 2 + .35); box(SW - 1.2, 1.4, .06, '#2E3A52', sx, 2.1, sz - SD / 2 + .45, { cast: false }); // dark back wall + painted banner
      for (let i = 0; i < 16; i++) { const d = box(.32, .32, .1, '#3A2214', sx - SW / 2 + .5 + i * .5, 3.65, sz + SD / 2 - .25, { cast: false }); d.rotation.z = Math.PI / 4; } // lattice
      box(SW + .6, .25, SD + .6, '#7A3A24', sx, 4.05, sz, { cast: false });
      rp(SD + 1.2, 1.6, SW + 1.4, '#C06A52', sx, 4.15, sz, true);
      for (let i = 0; i < 17; i++) { const sc = new THREE.Mesh(new THREE.SphereGeometry(.24, 8, 6), mat('#B4533A')); sc.scale.set(1, .6, .5); sc.position.set(sx - SW / 2 - .5 + i * .52, 4.0, sz + SD / 2 + .35); city.add(sc); } // scalloped eave
      addCol(sx, sz, SW + .2, SD + .2); }
    // balai (right): maroon roof, open sides, low table and benches
    { const bx = 75.2, bz = 62, BW = 5.2, BD = 4.6;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => { box(.26, 3, .26, DK, bx + dx * (BW / 2 - .3), 1.5, bz + dz * (BD / 2 - .3)); addCol(bx + dx * (BW / 2 - .3), bz + dz * (BD / 2 - .3), .5, .5); });
      box(BW + .5, .2, BD + .5, '#7A3A24', bx, 3.1, bz, { cast: false }); rp(BD + 1, 1.5, BW + 1.2, '#8E3B3B', bx, 3.2, bz, true);
      for (let i = 0; i < 9; i++) box(.34, .34, .1, '#3A2214', bx - BW / 2 + .4 + i * .55, 2.75, bz + BD / 2 - .2, { cast: false }).rotation.z = Math.PI / 4;
      box(3.6, .1, .9, '#8A5A30', bx, .72, bz - .2); box(3.6, .5, .08, '#5A3A22', bx, .4, bz - .2); box(3.6, .1, .4, '#8A5A30', bx, .42, bz + .6); box(3.6, .1, .4, '#8A5A30', bx, .42, bz - 1); }
    // wau bulan on easels (procedural pattern)
    { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; const g = cv.getContext('2d');
      const body = (c1, c2) => { g.clearRect(0, 0, 512, 400); g.save(); g.beginPath(); g.moveTo(10, 130); g.bezierCurveTo(110, 20, 410, 20, 502, 130); g.bezierCurveTo(430, 215, 330, 225, 290, 250); g.lineTo(220, 250); g.bezierCurveTo(180, 225, 80, 215, 10, 130); g.closePath(); g.fillStyle = '#F4E6C8'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#D9A82E'; g.stroke(); g.clip();
        for (let i = 0; i < 60; i++) { g.fillStyle = ['#E8527A', '#3E7FD0', '#F2A83B', '#3FB5A0', '#8E4FC0', '#FFFFFF'][i % 6]; g.globalAlpha = .55; g.beginPath(); g.arc(30 + (i * 37) % 460, 50 + (i * 53) % 170, 8 + (i % 4) * 4, 0, 7); g.fill(); } g.globalAlpha = 1;
        g.fillStyle = c1; [[150, 130], [362, 130]].forEach(([px, py]) => { g.beginPath(); g.ellipse(px, py, 80, 46, 0, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = c2; g.stroke(); g.beginPath(); g.arc(px, py, 18, 0, 7); g.fillStyle = c2; g.fill(); });
        g.restore(); g.beginPath(); g.moveTo(70, 270); g.bezierCurveTo(150, 300, 230, 300, 256, 285); g.bezierCurveTo(282, 300, 362, 300, 442, 270); g.bezierCurveTo(400, 350, 300, 355, 256, 340); g.bezierCurveTo(212, 355, 112, 350, 70, 270); g.closePath(); g.fillStyle = '#F4E6C8'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#D9A82E'; g.stroke();
        g.beginPath(); g.arc(256, 262, 20, 0, 7); g.fillStyle = '#3E7FD0'; g.fill(); g.stroke(); for (let i = 0; i < 9; i++) { g.fillStyle = ['#E8527A', '#F2A83B', '#3E7FD0'][i % 3]; g.beginPath(); g.arc(110 + i * 36, 305 + Math.sin(i) * 6 + (i > 4 ? (i - 4) * -2 : 0), 10, 0, 7); g.fill(); } };
      [['#F29AC0', '#8E4FC0', 65.4], ['#9ED2F2', '#3E7FD0', 68], ['#F5C46B', '#C8262C', 70.6]].forEach(([c1, c2, ex2]) => { body(c1, c2); const t = new THREE.CanvasTexture(cv.cloneNode ? (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 400; c.getContext('2d').drawImage(cv, 0, 0); return c; })() : cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        const w = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.8), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .4, side: THREE.DoubleSide })); w.position.set(ex2, 1.75, 62.2); w.rotation.x = -.12; city.add(w);
        [-1, 1].forEach(sd => { const lg = box(.08, 1.9, .08, '#C99A5B', ex2 + sd * .55, .95, 62.7 + .1); lg.rotation.z = sd * -.08; lg.rotation.x = .12; }); box(.08, 1.9, .08, '#C99A5B', ex2, .95, 61.6).rotation.x = -.25; box(1.3, .06, .3, '#C99A5B', ex2, .55, 62.45, { cast: false });
        [-.85, .85].forEach((dx, k) => { const ts = new THREE.Mesh(new THREE.ConeGeometry(.12, .7, 6), mat(k ? '#8E4FC0' : '#F2A83B')); ts.rotation.x = Math.PI; ts.position.set(ex2 + dx, 1.05, 62.35); city.add(ts); }); }); }
    [[56.2, 65.2], [78, 56.3]].forEach(([px, pz]) => { box(.62, .7, .62, '#F4F2EC', px, .35, pz); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 0), mat('#3E8E4A')); lf.position.set(px, .95, pz); lf.scale.y = 1.2; city.add(lf); });
  }
  poi({ name: 'Gelanggang Seni', kind: 'l', pos: new THREE.Vector3(67, 9, 58.5), r: 13, stamp: 'Gelanggang Seni', sub: 'Bengkel Batik dibuka', game: 'seni', mg: 'Bengkel Batik', desc: 'Pentas seni dan budaya Kelantan: wau bulan, wayang kulit dan silat. Cuba Bengkel Batik: lukis lilin, celup warna dan dapat kain untuk avatar. Wau dan makanan tradisional menyusul.', at: [67, 65.3] });
  // Tambatan Diraja, modelled on photos: yellow-and-white gateway arches (cartouche pediment, fluted pilasters, gold lettering) at the head of a balustraded jetty
  // over the river, a smaller twin arch at the far end, plus the peach clock tower with terracotta hip roofs and a silver ribbed dome beside it. Arches face the river (west).
  const _c0 = city.children.length, _k0 = colliders.length, _e0 = excl.length; // everything below moves as one rigid piece in map v2
  const x = -39.3, z = 51; ex(x - 10.5, x + 5, z - 8, z + 17);
  const YL = '#E3C44E', WT = '#F4F1E6', GOLDT = '#B8923A', DECK = '#B5A58E', PEACH = '#E9B98E', TERRA = '#C25B3A';
  const archGate = (ax, az, w, h, sh, depth) => { // gate in the plane x = ax (axis along x), centred on z = az; width w along z
    const pw = w * .17, ow = w - pw * 2, g = new THREE.Group(); g.position.set(ax, 0, az); city.add(g);
    const put = (m, px, py, pz) => { m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
    for (const sd of [-1, 1]) { put(new THREE.Mesh(new THREE.BoxGeometry(depth, h * .72, pw), mat(YL)), 0, h * .36, sd * (w / 2 - pw / 2)); for (let k = -1; k <= 1; k++) put(new THREE.Mesh(new THREE.BoxGeometry(depth + .1, h * .66, .06), mat(WT)), 0, h * .35, sd * (w / 2 - pw / 2) + k * pw * .25); }
    // white wall between the pilasters, with the arched opening cut out
    const sh2 = new THREE.Shape(); sh2.moveTo(-ow / 2, 0); sh2.lineTo(ow / 2, 0); sh2.lineTo(ow / 2, h * .72); sh2.lineTo(-ow / 2, h * .72); sh2.lineTo(-ow / 2, 0);
    const hole = new THREE.Path(); const r = ow * .36; hole.moveTo(-r, 0); hole.lineTo(-r, sh); hole.absarc(0, sh, r, Math.PI, 0, true); hole.lineTo(r, 0); hole.lineTo(-r, 0); sh2.holes.push(hole);
    const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(sh2, { depth: depth * .7, bevelEnabled: false }), mat(WT)); wall.rotation.y = Math.PI / 2; wall.position.set(-depth * .35, 0, 0); wall.castShadow = true; g.add(wall);
    const ring = new THREE.Shape(); ring.moveTo(-r - .35, 0); ring.lineTo(-r - .35, sh); ring.absarc(0, sh, r + .35, Math.PI, 0, true); ring.lineTo(r + .35, 0); ring.lineTo(r, 0); ring.lineTo(r, sh); ring.absarc(0, sh, r, 0, Math.PI, false); ring.lineTo(-r, 0); ring.lineTo(-r - .35, 0);
    const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: depth * .9, bevelEnabled: false }), mat(YL)); rm.rotation.y = Math.PI / 2; rm.position.set(-depth * .45, 0, 0); g.add(rm);
    put(new THREE.Mesh(new THREE.BoxGeometry(depth + .4, .35, w + .5), mat(YL)), 0, h * .72 + .17, 0); put(new THREE.Mesh(new THREE.BoxGeometry(depth + .2, .22, w + .3), mat(GOLDT)), 0, h * .72 + .5, 0);
    // pediment: white panel with a curved cartouche and a gold medallion
    const pd = new THREE.Shape(); const pw2 = w * .78; pd.moveTo(-pw2 / 2, 0); pd.lineTo(-pw2 / 2, h * .12); pd.quadraticCurveTo(-pw2 * .34, h * .14, -pw2 * .24, h * .22); pd.quadraticCurveTo(0, h * .34, pw2 * .24, h * .22); pd.quadraticCurveTo(pw2 * .34, h * .14, pw2 / 2, h * .12); pd.lineTo(pw2 / 2, 0); pd.lineTo(-pw2 / 2, 0);
    const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(pd, { depth: depth * .55, bevelEnabled: true, bevelSize: .12, bevelThickness: .08, bevelSegments: 1 }), mat(WT)); pm.rotation.y = Math.PI / 2; pm.position.set(-depth * .27, h * .72 + .62, 0); pm.castShadow = true; g.add(pm);
    const pb = new THREE.Mesh(new THREE.ExtrudeGeometry(pd, { depth: depth * .7, bevelEnabled: false }), mat(YL)); pb.rotation.y = Math.PI / 2; pb.position.set(-depth * .35, h * .72 + .5, 0); pb.scale.set(1.06, 1.08, 1); g.add(pb);
    for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(h * .09, 20), new THREE.MeshBasicMaterial({ color: GOLDT })); m.rotation.y = sd * Math.PI / 2; m.position.set(sd * (depth * .3), h * .72 + .62 + h * .19, 0); g.add(m); const m2 = new THREE.Mesh(new THREE.RingGeometry(h * .09, h * .115, 20), new THREE.MeshBasicMaterial({ color: YL })); m2.rotation.y = sd * Math.PI / 2; m2.position.set(sd * (depth * .31), h * .72 + .62 + h * .19, 0); g.add(m2); }
    return g; };
  // main gate (landward) with the name band; twin smaller gate at the far end of the jetty
  archGate(x + 1.2, z, 9.4, 8.6, 4.2, 1.8);
  { const nb = new THREE.Mesh(new THREE.PlaneGeometry(6.2, .75), new THREE.MeshBasicMaterial({ map: signTex("TAMBATAN D'RAJA", '#F4F1E6', '#8A6A22', 1024, 124) })); nb.position.set(x + 2.15, 6.3, z); nb.rotation.y = Math.PI / 2; city.add(nb); const nb2 = nb.clone(); nb2.position.x = x + .25; nb2.rotation.y = -Math.PI / 2; city.add(nb2); }
  archGate(x - 10.6, z, 6.2, 5.8, 2.6, 1.3);
  // jetty deck with balustrades (arched yellow bases, white balusters), corner posts with caps
  box(11, .3, 6.4, DECK, x - 4.8, .12, z, { cast: false });
  for (const sd of [-1, 1]) { const zz = z + sd * 3.05; box(11, .9, .55, YL, x - 4.8, .6, zz); box(11, .22, .8, YL, x - 4.8, 1.12, zz); for (let i = 0; i < 9; i++) box(.7, .6, .6, WT, x - 9.4 + i * 1.12, .55, zz + sd * .02, { cast: false }); }
  for (const [px, pz] of [[x - 10.2, z - 3.3], [x - 10.2, z + 3.3], [x + .3, z - 3.3], [x + .3, z + 3.3]]) { box(.7, 2.2, .7, WT, px, 1.2, pz); box(.9, .3, .9, YL, px, 2.4, pz); box(.5, .3, .5, YL, px, 2.7, pz); }
  [[-0, 3.05], [0, -3.05]].forEach(([dx, dz]) => void dx && void dz);
  // flight of steps down from the gate to the lawn
  for (let i = 0; i < 3; i++) box(5.2, .18, .6, '#CFC8B8', x + 3.2 + i * .55, .1 + (2 - i) * .1, z, { cast: false });
  // clock tower: open pavilion with two terracotta hip roofs, peach shaft, arched belfry, silver dome
  { const tx = x + .3, tz = z + 10.8, hipR = (w, d, h, col, py) => { const g = new THREE.ConeGeometry(1, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w / 1.4142, h, d / 1.4142); const m = new THREE.Mesh(g, mat(col)); m.position.set(tx, py + h / 2, tz); m.castShadow = true; city.add(m); return m; };
    box(8, .5, 8, '#D8C7A8', tx, .25, tz); for (const [px, pz] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [-1, 3], [1, 3]]) box(.8, 3.2, .8, PEACH, tx + px, 2.1, tz + pz);
    box(7.6, .5, 7.6, '#E8D9B8', tx, 3.9, tz); box(6.6, 1.5, 6.6, '#E6C9A0', tx, 4.9, tz); for (const sd of [-1, 1]) { box(6.6, .1, .1, '#6B5B4B', tx, 5.4, tz + sd * 3.35, { cast: false }); }
    hipR(9.2, 9.2, 1.7, TERRA, 5.7); hipR(5.2, 5.2, 1.9, '#CF6A44', 7.0);
    box(3, 8.4, 3, PEACH, tx, 11.1, tz); box(3.5, .4, 3.5, '#EFD6B0', tx, 15.4, tz); box(4.1, 1.8, 4.1, PEACH, tx, 16.3, tz); box(4.5, .3, 4.5, '#EFD6B0', tx, 17.3, tz);
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2, fx = tx + Math.sin(ang) * 1.55, fz = tz + Math.cos(ang) * 1.55; for (const o of [-.6, .6]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.3), new THREE.MeshBasicMaterial({ color: '#4A5E6B' })); w.position.set(fx + Math.cos(ang) * o, 9.6, fz - Math.sin(ang) * o); w.rotation.y = ang; city.add(w); } }
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(.72, 24), new THREE.MeshBasicMaterial({ map: clockFace.texture })); f.position.set(tx + Math.sin(ang) * 2.07, 16.3, tz + Math.cos(ang) * 2.07); f.rotation.y = ang; city.add(f); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#C9CED6', { roughness: .4, metalness: .35 })); dome.position.set(tx, 17.4, tz); dome.castShadow = true; city.add(dome);
    box(.12, 1.4, .12, '#C9CED6', tx, 19.6, tz, { cast: false });
    const fp = box(.14, 12, .14, '#B8BCC2', tx + 6, 6, tz + 1, { cast: false }); void fp; const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshBasicMaterial({ color: '#C6252B', side: THREE.DoubleSide })); fl.position.set(tx + 7.2, 11, tz + 1); city.add(fl);
    addCol(tx, tz, 8, 8);
  }
  // name board on posts facing the south camera (the gate lettering faces the jetty)
  for (const dx of [-2.6, 2.6]) box(.25, 2.4, .25, YL, x + 1.2 + dx, 1.2, z + 6.2);
  { const nb = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.05), new THREE.MeshBasicMaterial({ map: signTex("TAMBATAN D'RAJA", '#F4F1E6', '#8A6A22', 1024, 168) })); nb.position.set(x + 1.2, 2.3, z + 6.35); city.add(nb); box(6.8, .22, .3, YL, x + 1.2, 2.95, z + 6.25, { cast: false }); }
  addCol(x + 1.2, z + 6.2, 6.4, .5);
  addCol(x + 1.2, z - 4.15, 1.8, 1.6); addCol(x + 1.2, z + 4.15, 1.8, 1.6); addCol(x - 10.6, z - 2.5, 1.3, 1.1); addCol(x - 10.6, z + 2.5, 1.3, 1.1); addCol(x - 4.8, z - 3.05, 11, .6); addCol(x - 4.8, z + 3.05, 11, .6);
  poi({ name: 'Tambatan Diraja', kind: 'l', pos: new THREE.Vector3(x, 10, z), r: 12, stamp: 'Tambatan Diraja', sub: 'Dibuka tidak lama lagi', game: 'soon', mg: 'Dibuka tidak lama lagi', desc: 'Tambatan di tepi Sungai Kelantan. Bangunan generik buat sementara. Cerita dan aktiviti akan dibuka tidak lama lagi.', at: [x + 7.5, z] });
  for (let i = _c0; i < city.children.length; i++) city.children[i].userData.rigid = [-3, 18];
  city.userData.rigidCols = [_k0, colliders.length, _e0, excl.length];
})();
// Toko Kopi Téja and Fiora Spa: generic placeholder buildings east of the stadium, until the real designs arrive
(function () {
  const z = 46;
  poi({ name: 'Toko Kopi Téja', kind: 'v', pos: new THREE.Vector3(30, 12, 63.9), r: 11, stamp: 'Toko Kopi Téja', sub: 'Rakan vendor', game: 'kopi', mg: 'Barista Specialty', desc: 'Kedai kopi specialty. Kisar, tamp, tarik shot, kukus susu dan lukis latte art ikut pesanan pelanggan.', at: [30, 67.6] });
  vendorShop({ x: 80, z, w: 12, d: 11, h: 7, color: '#C98FA5', sgn: 'FIORA HOLISTIC WELLNESS SPA', sgnBg: '#FFF7E6', sgnFg: '#8A4A63', face: 1, awning: '#E8C4D2' });
  poi({ name: 'Fiora Holistic Wellness Spa', kind: 'v', pos: new THREE.Vector3(80, 13, z), r: 12, stamp: 'Fiora Spa', sub: 'Rakan vendor', game: 'soon', mg: 'Mini game', desc: GEN_DESC, at: [80, z + 8.5] });
})();
// Stadium Sultan Muhammad IV, modelled on photos: rounded oval bowl, pink / white / red seat blocks, a two-storey pink and white louvred outer wall
// with a shop row along the ground, a cantilevered pink roof edge with white railing, floodlight masts, a tile-roofed gate on the north side and
// Toko Kopi Téja built into the south facade.
(function () {
  const x = 30, z = 51; ex(14, 46, 36, 66);
  const OX = 15.5, OZ = 14.0, N = 220, PINK = '#D2336F', WHITE = '#F1EFEC';
  const rr = (hx, hz, r) => { // rounded rectangle, counter-clockwise, resampled to N evenly spaced points (so rings of different size line up)
    const dense = [], cs = [[hx - r, hz - r, 0], [-(hx - r), hz - r, 1], [-(hx - r), -(hz - r), 2], [hx - r, -(hz - r), 3]];
    for (const [cx, cz, q] of cs) for (let k = 0; k <= 10; k++) { const a = (q + k / 10) * Math.PI / 2; dense.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    dense.push(dense[0]); const cum = [0]; for (let k = 1; k < dense.length; k++) cum.push(cum[k - 1] + Math.hypot(dense[k][0] - dense[k - 1][0], dense[k][1] - dense[k - 1][1]));
    const L = cum[cum.length - 1], out = []; let k = 1;
    for (let n = 0; n < N; n++) { const d = n / N * L; while (cum[k] < d) k++; const t = (d - cum[k - 1]) / (cum[k] - cum[k - 1] || 1); out.push({ x: x + dense[k - 1][0] + (dense[k][0] - dense[k - 1][0]) * t, z: z + dense[k - 1][1] + (dense[k][1] - dense[k - 1][1]) * t, s: d }); }
    out.L = L; return out;
  };
  const wallTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#F4F4F4'; g.fillRect(0, 0, 64, 64);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { g.fillStyle = '#6E6E6E'; g.fillRect(c * 32 + 3, r * 16 + 9, 26, 5); g.fillStyle = '#D6D6D6'; g.fillRect(c * 32 + 3, r * 16 + 5, 26, 4); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  // a strip between ring A (height ya) and ring B (height yb); colour per segment; optional louvre uv
  const strip = (A, ya, B, yb, colAt, tex) => {
    const pos = [], col = [], uv = [], c = new THREE.Color(), L = A.L;
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; const col_ = c.set(colAt(i, A[i])); const q = [[A[i], ya], [A[j], ya], [B[j], yb], [B[i], yb]], u0 = A[i].s / 2.2, u1 = (i + 1 === N ? L : A[j].s) / 2.2;
      [0, 1, 2, 0, 2, 3].forEach(k => { pos.push(q[k][0].x, q[k][1], q[k][0].z); col.push(c.r, c.g, c.b); uv.push(k === 1 || k === 2 ? u1 : u0, q[k][1] / 1.6); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true, side: THREE.DoubleSide, map: tex || null })); m.castShadow = m.receiveShadow = true; city.add(m); return m; };
  // pitch (long axis along x) and its markings
  box(22.8, .2, 15.2, '#2E8B4A', x, .15, z, { cast: false });
  const paint = (w, d, dx, dz) => box(w, .025, d, '#F6F4D7', x + dx, .27, z + dz, { cast: false });
  for (const edge of [-1, 1]) {
    paint(20, .11, 0, edge * 6.35); paint(.11, 12.7, edge * 10, 0); paint(.11, 5.6, edge * 7, 0);
    for (const side of [-1, 1]) paint(3, .11, edge * 8.5, side * 2.8);
    for (const dz of [-1.6, 1.6]) box(.14, 1.4, .14, '#FFFDF5', x + edge * 10.2, .95, z + dz);
    box(.14, .14, 3.35, '#FFFDF5', x + edge * 10.2, 1.65, z);
  }
  paint(.11, 12.7, 0, 0);
  const circle = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.58, 20), new THREE.MeshBasicMaterial({ color: '#F6F4D7' })); circle.rotation.x = -Math.PI / 2; circle.position.set(x, .29, z); city.add(circle);
  // seat tiers: pink, white, red and blue-grey blocks, deeper along the long sides than at the ends
  const SEAT = ['#D6336C', '#F2F0EE', '#B31F4D', '#9AA8C2', '#E8548A', '#F2F0EE', '#C42A58', '#B7C0D6'], blk = i => SEAT[Math.floor(i / (N / 16)) % 8];
  const T = 7, tier = k => rr(11.4 + (15 - 11.4) * k / T, 7.6 + (13.4 - 7.6) * k / T, 3 + (8.4 - 3) * k / T), ty = k => .3 + k * .72;
  for (let k = 0; k < T; k++) { const A = tier(k), B = tier(k + 1); strip(A, ty(k), A, ty(k) + .72, (i) => new THREE.Color(blk(i)).multiplyScalar(.82)); strip(A, ty(k) + .72, B, ty(k) + .72, (i) => blk(i)); }
  // outer wall: ground-floor shutters, pink ledge, louvred upper wall, cantilevered roof edge
  const W0 = rr(OX, OZ, 8.4), W1 = rr(OX + .35, OZ + .35, 8.6), W2 = rr(OX + .6, OZ + .6, 8.8);
  const inTeja = p => p.z > z + OZ - 2 && Math.abs(p.x - x) < 5.8;
  strip(W0, 0, W0, 3, (i, p) => inTeja(p) ? '#EDE6DA' : (Math.floor(p.s / 2.2) % 2 ? '#8A1F45' : '#DCDCD6'));
  strip(W0, 3, W1, 3, () => '#CC4C88'); strip(W1, 3, W1, 3.5, () => '#CC4C88'); strip(W1, 3.5, W0, 3.5, () => '#CC4C88');
  strip(W0, 3.5, W0, 6.4, (i, p) => inTeja(p) ? PINK : (Math.floor(p.s / 4.4) % 2 ? WHITE : PINK), wallTex);
  strip(W0, 6.4, W2, 6.4, () => '#B72763'); strip(W2, 6.4, W2, 7, () => '#D0407F'); strip(W2, 7, W0, 7, () => '#E7A1C3');
  { const rl = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, 1, .12), mat('#F3F1EA'), N / 2), o = new THREE.Object3D(); for (let i = 0; i < N; i += 2) { o.position.set(W2[i].x, 7.5, W2[i].z); o.updateMatrix(); rl.setMatrixAt(i / 2, o.matrix); } city.add(rl);
    strip(W2, 7.95, W2, 8.05, () => '#F3F1EA'); }
  // light masts and the white roof over the east stand
  [[-12.3, -9.4], [12.3, -9.4], [-12.3, 9.4], [12.3, 9.4]].forEach(([dx, dz]) => { box(.5, 16, .5, '#C9C2B6', x + dx, 8, z + dz); box(2.6, 1.3, .6, '#383D49', x + dx, 16.3, z + dz); box(2.3, .85, .12, '#FFF2CC', x + dx, 16.3, z + dz + (dz < 0 ? .34 : -.34), { cast: false }); });
  box(4.2, .3, 13, '#F4F3EF', x + 13.1, 6.1, z, { cast: false }); [-5.5, 0, 5.5].forEach(dz => box(.25, 3.4, .25, '#E8E4DA', x + 11.4, 4.4, z + dz));
  // north gate: twin tile-roofed pavilions with a yellow portal between them, and the name board
  { const gz = z - OZ - .5; box(4.6, 2.8, .5, '#2B2430', x, 1.4, gz + .3); box(5.4, .5, .7, '#E3B93F', x, 3.0, gz + .25); [-1, 1].forEach(sd => { const px = x + sd * 4.6;
      box(3.6, 2.9, 2.4, '#E3B93F', px, 1.45, gz + .5); box(3.9, .3, 2.7, '#B8872B', px, 2.95, gz + .5, { cast: false });
      const rf = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.9, 4), mat('#C0603D')); rf.rotation.y = Math.PI / 4; rf.position.set(px, 4, gz + .5); rf.castShadow = true; city.add(rf);
      const rf2 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1, 4), mat('#A94E30')); rf2.rotation.y = Math.PI / 4; rf2.position.set(px, 5.4, gz + .5); city.add(rf2);
      box(1.6, 2.1, .1, '#3B2A2A', px, 1.1, gz - .72, { cast: false }); });
    sign('STADIUM SULTAN MUHAMMAD IV', '#3A1F2B', '#F3CB57', x, 8.7, gz - .1, 12, Math.PI); }
  sign('KEDAI BULAT STADIUM', '#141414', '#F5F5F0', x - OX - .45, 3.9, z, 5.2, -Math.PI / 2);
  // Toko Kopi Téja: the shopfront in the south facade (the pink louvred wall above is the stadium itself)
  { const X = x, W = 10, fz = z + OZ, o = d => fz + d, GR = '#2F3F34', OR = '#E8601C';
    box(W + .2, .95, .6, OR, X, 3.25, o(.3)); // orange fascia
    box(1.5, .9, .6, '#F4F4F2', X + 3.4, 4.9, o(.4)); box(1.1, .6, .06, '#BDBDB8', X + 3.4, 4.9, o(.72), { cast: false }); // AC unit
    box(7, 1.45, .5, '#FFFFFF', X - .4, 4.75, o(.9)); box(7.3, .1, .6, '#E4E4E0', X - .4, 5.53, o(.95), { cast: false });
    sign('TOKO KOPI TÉJA', '#FFFFFF', '#6F7F4F', X - .4, 4.8, o(1.17), 6.4, 0);
    [-2.8, 2.2].forEach(dx => box(.9, .16, .2, '#1A1A1A', X + dx, 2.75, o(.55), { cast: false })); // track lights
    [[-3.1, 3.6], [3.1, 3.6]].forEach(([dx, w]) => { const cx = X + dx; box(w, 2.05, .12, '#BFD6D2', cx, 1.9, o(.1), { cast: false }); box(w, 1.05, .35, OR, cx, .55, o(.2));
      box(w - .5, 1.9, .06, '#F3EEE3', cx, 1.95, o(.2), { cast: false }); [-w / 2, 0, w / 2].forEach(ox => box(.12, 2.1, .16, GR, cx + ox, 1.9, o(.15))); box(w, .14, .16, GR, cx, 2.95, o(.15)); box(w, .14, .16, GR, cx, 1.1, o(.15)); });
    box(1.9, 2.7, .12, '#6F7D80', X, 1.5, o(.1), { cast: false }); box(1.9, .9, .16, '#F1F1EE', X, .5, o(.14)); box(.14, 2.9, .2, GR, X - 1, 1.5, o(.15)); box(.14, 2.9, .2, GR, X + 1, 1.5, o(.15)); box(2.1, .14, .2, GR, X, 2.95, o(.15));
    sign('MULA SEDUH', '#1B1514', '#FF7A45', X, 1.9, o(.2), 1.5, 0);
    [[X - 4.9, 1], [X + 4.9, 1.15]].forEach(([px, sc]) => { box(.8, .8, .8, '#F4F2EC', px, .4, o(.75)); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.75 * sc, 0), mat('#2F7A3E')); lf.position.set(px, 1.8, o(.75)); lf.scale.y = 1.7; lf.castShadow = true; city.add(lf); }); }
  // colliders: a cross that follows the rounded corners closely enough
  addCol(x, z, 2 * OX - 5.2, 2 * OZ); addCol(x, z, 2 * OX, 2 * OZ - 5.2); addCol(x, z + OZ + .45, 10, .9);
  poi({ name: 'Stadium', kind: 'l', pos: new THREE.Vector3(x, 18, z), r: 18, stamp: 'Stadium', sub: 'Acara minggu ini', game: 'penalties', mg: 'Sepakan Penalti', desc: 'Lima sepakan. Skor terbaik masuk papan kedudukan minggu ini.', at: [x, z - 16], isEvent: true });
})();
// Mos Kart circuit, laid out from the club's concept plan (V2, 2 Dis 2026): start straight at the bottom, a small inner hairpin,
// a long diagonal, a deep U and a big sweeping left side. Plan pixels are mapped to world units; tracing is approximate (plan has no scale).
// Venue dressing from the free Kenney Racing Kit (CC0): grandstand, pits, start gate, counter office, flags, kerb barriers, lights
async function kartVenue(st, pts, tan, W2, cx, cz, pv, L) {
  try {
    const FACE = Math.PI; // Kenney fronts look +Z; "ry" turns a prop toward the direction it should face
    // grandstand beside the start straight (south side, facing the track); pit garages in the paddock row south of the whole circuit
    for (let i = 0; i < 4; i++) kPut(city, i % 2 ? 'grandStandAwning' : 'grandStandCovered', { x: st.x + 10 + i * 5, z: st.z + W2 + 11, s: 5, ry: FACE });
    for (let i = 0; i < 6; i++) { kPut(city, 'pitsOffice', { x: L.pitX + i * 5.2, z: L.pitZ, s: 5, ry: FACE }); kPut(city, i % 2 ? 'pitsOfficeRoof' : 'pitsOffice', { x: L.pitX + i * 5.2, z: L.pitZ, s: 5, ry: FACE }); }
    addCol(L.pitX + 13, L.pitZ, 32, 4.6); addCol(st.x + 20, st.z + W2 + 11, 22, 4.6);
    // start gate: the Kenney arch is 1.87 wide and its centre sits off the model origin, so place it by its centre (it spans across the track)
    { const as = (W2 + 1.8) * 2 / 1.87; kPut(city, 'overheadRoundColored', { x: st.x + 6, z: st.z, s: as, ry: -Math.PI / 2 }); }
    // marshal posts (the banner towers) stand on the grass beside the track, never on it
    { const i0 = 40, p0 = pts[i0], t0 = tan[i0]; [-1, 1].forEach((sd, i) => { const mx = p0.x - t0.z * sd * (W2 + 6.5), mz = p0.z + t0.x * sd * (W2 + 6.5); kPut(city, 'bannerTowerRed', { x: mx, z: mz, s: 5, ry: sd > 0 ? 0 : Math.PI }); kPut(city, 'flagCheckers', { x: st.x + 4.8 + i * 2.4, z: st.z - W2 - 3.7, s: 5 }); }); }
    ['flagRed', 'flagGreen', 'flagRed', 'flagGreen'].forEach((f, i) => kPut(city, f, { x: st.x + 12 + i * 5, z: st.z - W2 - 4.4, s: 5 }));
    // counter office at the end of the road: office + roof, awning tent, display karts, pylons, billboard
    kPut(city, 'pitsOffice', { x: cx - 3, z: cz, s: 5, ry: 0 }); kPut(city, 'pitsOfficeRoof', { x: cx - 3, z: cz, s: 5, ry: 0 });
    kPut(city, 'tentLong', { x: cx + 3.2, z: cz + 2, s: 5, ry: 0 });
    kPut(city, 'raceCarRed', { x: cx + 6.5, z: cz + 5, s: 2.6, ry: .4 }); kPut(city, 'raceCarGreen', { x: cx - 8, z: cz + 5, s: 2.6, ry: -.4 });
    for (let i = 0; i < 4; i++) kPut(city, 'pylon', { x: cx - 6 + i * 4, z: cz + 8, s: 5 });
    signPost('KAUNTER LUMBA', '#1A1B3A', '#FFC93C', cx, 4.4, cz + 10.2, 8);
    // tyre walls on both sides of the whole circuit, like a real kart track: stacks of two tyres, black on the straights and
    // painted red and white on the bends (skipped where another stretch of track is close)
    {
      const tg = new THREE.TorusGeometry(.3, .17, 6, 10); tg.rotateX(Math.PI / 2);
      const spots = [], ang = i => Math.atan2(tan[i].z, tan[i].x);
      for (let i = 0; i < pts.length - 1; i += 2) {
        let da = ang((i + 8) % pts.length) - ang(i); da = Math.atan2(Math.sin(da), Math.cos(da));
        const bend = Math.abs(da) > .22;
        for (const sd of [-1, 1]) {
          const p = pts[i], t = tan[i], bx = p.x - t.z * sd * (W2 + 1.9), bz = p.z + t.x * sd * (W2 + 1.9);
          if (pts.some((q, j) => Math.min(Math.abs(j - i), pts.length - Math.abs(j - i)) > 40 && Math.hypot(q.x - bx, q.z - bz) < W2 + 2.6)) continue;
          if (Math.hypot(bx - st.x - 6, bz - st.z) < 9) continue;
          spots.push([bx, bz, bend ? ((i >> 1) % 2 ? '#E03E36' : '#F4F1E8') : '#2A2A30', i]);
        }
      }
      const im = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), spots.length * 2), o = new THREE.Object3D(), c = new THREE.Color();
      spots.forEach(([x, z, col, i], k) => { for (let h = 0; h < 2; h++) { o.position.set(x + (h ? .05 : 0), .17 + h * .3, z + (h ? .04 : 0)); o.rotation.set(0, i * 1.7 + h, 0); o.scale.set(1, 1, 1); o.updateMatrix(); im.setMatrixAt(k * 2 + h, o.matrix); im.setColorAt(k * 2 + h, c.set(col)); } });
      im.castShadow = false; im.receiveShadow = false; city.add(im);
    }
    for (let i = 0; i < pts.length; i += 60) { const p = pts[i], t = tan[i], sd = i % 120 ? 1 : -1, lx = p.x - t.z * sd * (W2 + 5.4), lz = p.z + t.x * sd * (W2 + 5.4); if (!pts.some((q, j) => Math.abs(j - i) > 30 && Math.hypot(q.x - lx, q.z - lz) < W2 + 6.5)) kPut(city, 'lightPostModern', { x: lx, z: lz, s: 6, ry: Math.atan2(t.x * sd, t.z * sd) }); }
  } catch (e) { console.warn('kart venue', e); }
}
const karts = []; let kartPath = null;
// Advertising bays on the outer verges, away from the bends and the entry road.
// The circuit is drawn at 2x the plan so the kart is small compared with the track: wide lanes, gentle bends, easy to steer.
const KS = .24, KOX = 114, KOZ = -58, KW2 = 4.2;
const kartAdBays = [[150, -65], [175, -65], [200, -65], [225, -65]]; // along the quiet north edge, clear of the paddock
(function () {
  const S = KS, OX = KOX, OZ = KOZ, PX0 = 105, PY0 = 320, tw = p => new THREE.Vector3(OX + (p[0] - PX0) * S, 0, OZ + (p[1] - PY0) * S);
  const ctrl = [[322, 718], [400, 718], [470, 716], [488, 690], [488, 600], [500, 556], [520, 542], [543, 556], [555, 600], [555, 690], [562, 725], [580, 736], [598, 722], [612, 660], [624, 580], [624, 535], [608, 516], [560, 495], [470, 452], [390, 418], [348, 402], [328, 410], [322, 440], [322, 540], [312, 582], [282, 600], [250, 582], [238, 540], [236, 420], [236, 355], [222, 332], [190, 330], [150, 350], [120, 395], [114, 470], [114, 600], [120, 670], [150, 725], [200, 752], [250, 766], [282, 750], [300, 728]].map(tw);
  const curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', .5), N = Math.round(curve.getLength() / .55), pts = curve.getSpacedPoints(N), tan = pts.map((_, i) => curve.getTangentAt(i / N));
  kartPath = { pts, tan, N, ds: curve.getLength() / N, W2: KW2, len: curve.getLength(), at: u => { const t = ((u % 1) + 1) % 1; return { p: curve.getPointAt(t), d: curve.getTangentAt(t) }; } };
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; pts.forEach(q => { bx0 = Math.min(bx0, q.x); bx1 = Math.max(bx1, q.x); bz0 = Math.min(bz0, q.z); bz1 = Math.max(bz1, q.z); });
  const lx0 = bx0 - 9, lx1 = bx1 + 6, lz0 = bz0 - 12, pitZ = Math.ceil(bz1 + 12), lz1 = pitZ + 4.5;
  ex(94, lx1 + 4, lz0 - 4, 70);
  // lawn pad fitted to the circuit: three stacked, slightly different grass layers that start at the town's own grass colour and fade inwards, so the circuit reads as part of the landscape instead of a bright rectangle
  [[10, .03, '#B3D67E'], [6, .06, '#ADD279'], [2.5, .09, '#A6CD72']].forEach(([m, y, c]) => { const lm = new THREE.Mesh(new THREE.BoxGeometry(lx1 - lx0 + m * 2, .1, lz1 - lz0 + m), worldDetail(mat(c), 'grass', 9)); lm.position.set((lx0 + lx1) / 2, y, (lz0 - m + lz1) / 2); /* south margin is 0 so the pad never covers the east street */ lm.receiveShadow = true; city.add(lm); });
  // perimeter: a low timber rail on the north, east and west sides, a hedge of shrubs behind it, and trees outside
  { const rl = (w, d, x, z) => box(w, .12, d, '#C9B58A', x, .62, z, { cast: false });
    rl(lx1 - lx0, .14, (lx0 + lx1) / 2, lz0 - .4); rl(.14, lz1 - lz0, lx1 + .4, (lz0 + lz1) / 2); rl(.14, lz1 - lz0, lx0 - .4, (lz0 + lz1) / 2);
    for (let z = lz0; z <= lz1; z += 4) { box(.2, .9, .2, '#B8A47A', lx1 + .4, .45, z, { cast: false }); box(.2, .9, .2, '#B8A47A', lx0 - .4, .45, z, { cast: false }); }
    const sm = new THREE.MeshStandardMaterial({ color: '#4E8F3A', roughness: 1, flatShading: true }), sg = new THREE.IcosahedronGeometry(1, 0);
    const bush = (x, z, r) => { const b = new THREE.Mesh(sg, sm); b.scale.set(r, r * .7, r); b.position.set(x, r * .45, z); b.castShadow = true; city.add(b); };
    let sd2 = 19; const rn2 = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647;
    for (let x = lx0 - 2; x <= lx1 + 2; x += 3.2) bush(x + rn2(), lz0 - 2 - rn2() * 1.5, .9 + rn2() * .6);
    for (let z = lz0; z <= lz1 - 6; z += 3.4) { bush(lx1 + 2.2 + rn2(), z + rn2(), .9 + rn2() * .6); if (lx0 > 100) bush(lx0 - 2.2 - rn2(), z + rn2(), .9 + rn2() * .6); }
    for (let x = lx0; x <= lx1; x += 11 + rn2() * 5) tree(x, lz0 - 8 - rn2() * 5);
    for (let z = lz0 + 4; z <= lz1 - 8; z += 12 + rn2() * 6) tree(lx1 + 9 + rn2() * 4, z);
    for (let x = lx0 + 6; x <= lx1 - 8; x += 9) if (x < lx0 + 40 || x > lx1 - 40) palm(x, lz1 + 6 + rn2() * 3); }
  box(lx1 - lx0, .3, 8, '#8F8C86', (lx0 + lx1) / 2, .16, pitZ + .5, { cast: false }); box(lx1 - lx0, .12, 1.2, '#B7B2A6', (lx0 + lx1) / 2, .18, pitZ + 3.9, { cast: false }).userData.rigid = [15, 18]; // apron kerb; rigid: its centre sits near the z = 66 zone border, so map v2 must not pick the Pasir Tumboh shift box(20, .3, 16, '#A29E94', 94, .16, 57, { cast: false }); // paddock apron (pits, grandstand) and the counter plaza, both clear of the z = 70 road
  for (let x = lx0; x <= lx1; x += 3) box(.2, .5, .2, '#E8E2D0', x, .35, lz0 + 1, { cast: false }); // low fence post line along the back edge
  // ribbons: asphalt, blue/yellow kerbs, white edge lines
  const ribbon = (o0, o1, y, colorAt, base) => {
    const pos = [], col = [], idx = []; const c = new THREE.Color();
    for (let i = 0; i <= N; i++) { const p = pts[i], t = tan[i], nx = -t.z, nz = t.x; pos.push(p.x + nx * o0, y, p.z + nz * o0, p.x + nx * o1, y, p.z + nz * o1); c.set(colorAt(i)); col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true, side: THREE.DoubleSide })); mesh.receiveShadow = true; city.add(mesh); return mesh;
  };
  const W2 = KW2; ribbon(-W2, W2, .3, () => '#4A4F5E');
  [-1, 1].forEach(sd => { ribbon(sd * W2, sd * (W2 + 1), .33, i => (Math.floor(i / 2) % 2 ? '#3B82F6' : '#FFC93C')); ribbon(sd * (W2 - .6), sd * (W2 - .2), .34, () => '#F4F1E8'); });
  // start / finish at the plan's start point, heading east
  const st = ctrl[0];
  for (let r = 0; r < 2; r++) for (let q = 0; q < 12; q++) box(.7, .04, W2 * 2 / 12, (q + r) % 2 ? '#F4F1E8' : '#1A1B3A', st.x + 6 + r * .7 - .35, .37, st.z - W2 + W2 / 12 + q * W2 / 6, { cast: false });
  sign('MULA / TAMAT', '#FFC93C', '#1A1B3A', st.x + 5.1, 7.4, st.z, 8, -Math.PI / 2); sign('MULA / TAMAT', '#FFC93C', '#1A1B3A', st.x + 7.9, 7.4, st.z, 8, Math.PI / 2);
  for (let i = 0; i < 4; i++) { box(2.4, .03, 1.2, '#F4F1E8', st.x + 3.4 - Math.floor(i / 2) * 3.2, .22, st.z + (i % 2 ? 1.8 : -1.8), { cast: false }); } // grid boxes behind the line
  // club pavilion (blue roof, yellow stripes) just south of the start straight
  const pv = new THREE.Vector3(st.x + 7, 0, st.z + 7);
  // trees and palms around the track, never on it
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0, k = 0; n < 500 && k < 16; n++) { const x = lx0 + 3 + rnd() * (lx1 - lx0 - 6), z = lz0 + 3 + rnd() * (pitZ - lz0 - 10); if (kartAdBays.some(([ax, az]) => Math.abs(x - ax) < 8 && Math.abs(z - az) < 8) || pts.some(p => Math.hypot(p.x - x, p.z - z) < 11) || Math.hypot(x - st.x, z - st.z) < 12) continue; (k % 3 ? tree : palm)(x, z); k++; }
  // karts on the grid and a few racing the lap
  ['raceCarRed', 'raceCarGreen', 'raceCarWhite', 'raceCarOrange'].forEach((name, i) => { const k = new THREE.Group(); k.userData = { t: i * .23, sp: .02 + i * .0025 }; city.add(k); karts.push(k); kPut(k, name, { y: .25, s: 1.8, ry: Math.PI / 2 }).catch(() => {}); });
  // gate and the road from the town side
  // gate and the long road from town (the z = 70 street continues east through the Pasir Tumboh strip)
  road(90, 67, 138, 67, 14); signPost('LITAR MOS KART →', '#1A1B3A', '#FFC93C', 124, 4.6, 65.6, 10);
  const x = 94, z = 55; addCol(x - 1, z, 12, 5);
  kartVenue(st, pts, tan, W2, x, z, pv, { pitZ, pitX: lx0 + 12 });
  poi({ name: 'Mos Kart', kind: 'v', pos: new THREE.Vector3(x, 9, z), r: 18, stamp: 'Mos Kart', sub: 'Kedai sebenar · konsep', game: 'kart', mg: 'Lumba Kart', desc: 'Lumba 3 pusingan lawan 3 kart di litar Mos Kart. Condongkan telefon untuk pusing stereng dan kutip kuasa: Sambal Pedas, Kulit Pisang dan Wau Pemburu.', at: [x, z + 6] });
})();
// JPJ Kota Bharu: licence test centre. Generic civic building, no official logo or insignia.
(function () {
  const x = 30, z = -62; ex(14, 46, -70, -52);
  box(26, 8, 11, '#E6E2D8', x, 4, z); box(28, 1, 13, '#2F5E8E', x, 8.5, z, { cast: false });
  box(26.2, 3.4, .2, '#1D3A5A', x, 3.2, z + 5.55, { cast: false });
  for (let i = 0; i < 5; i++) box(.7, 6.6, .7, '#F4F1E8', x - 10 + i * 5, 3.3, z + 6.4);
  box(26, .7, 2.4, '#2F5E8E', x, 6.8, z + 6.5, { cast: false });
  box(.3, 14, .3, '#C9C2B6', x + 15.5, 7, z + 5); box(2.6, 1.6, .1, '#E03E36', x + 16.9, 13.2, z + 5);
  // roof billboard leaning toward the default camera, so the name reads from the street view
  const jb = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), new THREE.MeshBasicMaterial({ map: signTex('PEJABAT JPJ · UJIAN LESEN', '#2F5E8E', '#FFF7E6', 1024, 256), transparent: true }));
  jb.position.set(x, 11.6, z + 2.2); jb.rotation.x = -.42; city.add(jb);
  box(.4, 2.6, .4, '#C9C2B6', x - 8, 9.8, z + 3.4, { cast: false }); box(.4, 2.6, .4, '#C9C2B6', x + 8, 9.8, z + 3.4, { cast: false });
  [[-8, 0], [-6, 0], [-4, 0], [18, 8], [20, 8], [22, 8]].forEach(([dx, dz], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.3, 8), mat('#F08A24')); c.position.set(x + dx - 1, .65, z + 8.5 + dz * .1 + (i > 2 ? 0 : 0)); city.add(c); });
  addCol(x, z, 26, 11);
  // driving-test course east of JPJ (see startDriveTest): 40 km/j signs, stop line + traffic light, parallel bay on the south kerb, cones at the road end
  ex(36, 92, -53, -38);
  // (the driving-test course itself is built after the map remap, in final coordinates: see buildJtCourse)
  poi({ name: 'JPJ Kota Bharu', kind: 'l', pos: new THREE.Vector3(x, 14, z), r: 15, stamp: 'JPJ', sub: 'Ujian lesen', game: 'licence', mg: 'Ujian Lesen', desc: 'Terus ke ujian memandu: lalui pintu kon, pusing U, berhenti di lampu merah dan parkir selari. Lulus untuk dapat Lesen dalam game dan Lencana Lesen. Ini permainan, bukan ujian JPJ sebenar.', at: [x, z + 9.5] });
})();
// UMK Pengkalan Chepa campus (north-east, toward the airport). Generic buildings, no official logo.
(function () {
  const x = 72; ex(54, 92, -72, -50);
  box(34, .2, 12, '#D9CFB8', x, .1, -60, { cast: false });
  box(18, 7, 8, '#F1ECDF', x, 3.5, -66); box(19, .8, 9, '#1F6E5A', x, 7.4, -66);
  box(5, 13, 5, '#F7F3E8', x, 6.5, -66); const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8, 3, 4), mat('#1F6E5A')); cap.position.set(x, 14.5, -66); cap.rotation.y = Math.PI / 4; cap.castShadow = true; city.add(cap);
  [60, 84].forEach(bx => { box(10, 6, 6, '#E7E0CE', bx, 3, -58); box(10.6, .6, 6.6, '#2F8F74', bx, 6.3, -58); for (let i = 0; i < 3; i++) box(1.4, 1.6, .1, '#BFE7EE', bx - 3 + i * 3, 3.6, -54.95, { cast: false }); addCol(bx, -58, 10, 6); });
  addCol(x, -66, 18, 8);
  [66, 78].forEach(px => { box(1.6, 8, 1.6, '#F1ECDF', px, 4, -53.5); addCol(px, -53.5, 1.6, 1.6); });
  box(14.4, 3.2, 1.8, '#1F6E5A', x, 6.8, -53.5);
  sign('UMK · KAMPUS PENGKALAN CHEPA', '#1F6E5A', '#FFF7E6', x, 6.8, -52.5, 12.8);
  box(.3, 10, .3, '#C9C2B6', x, 5, -60); box(2.4, 1.5, .1, '#E03E36', x + 1.3, 9.2, -60);
  poi({ name: 'UMK Pengkalan Chepa', kind: 'l', pos: new THREE.Vector3(x, 15, -62), r: 16, stamp: 'UMK PC', sub: 'Main quest', game: 'talk', mg: 'Bantu pelajar baharu',
    desc: 'Kampus Universiti Malaysia Kelantan di Pengkalan Chepa. Ada pelajar baharu yang perlukan bantuan kau.',
    talk: { mini: 'umk', key: 'umk', who: 'Aisyah, pelajar baharu', steps: [
      { say: 'Kau, tolong sikit. Aku pelajar baru, nak pergi daftar tapi tak tahu di mana.', opts: ['Ikut papan tanda ke bangunan pentadbiran, tanya pengawal kalau ragu', 'Masuk mana-mana bilik, nanti jumpa juga', 'Tunggu je di parkir sampai ada orang panggil'], bad: 'Eh, bukan begitu. Cuba fikir cara yang lebih senang.' },
      { say: 'Oh, aku risau lambat. Apa yang patut aku bawa?', opts: ['Kad pengenalan, surat tawaran dan alat tulis', 'Main game je cukup', 'Tak payah bawa apa-apa'], bad: 'Hmm, takut kena tolak nanti. Fikir lagi.' }],
      done: 'Terima kasih banyak! Ambil topi graduasi ni, simpan dulu sampai kau graduat betul-betul, hehe.' }, at: [x, -51.2] });
})();
const AMB = { model: null, col: null, bay: null, run: null }; // ambulance rescue mission state (see rescue code near the car code)
// HRPZ: Hospital Raja Perempuan Zainab II in central Kota Bharu (east bank, reachable from town). Generic building, no official logo or red cross.
(function () {
  const x = -10, z = 15; ex(-26, 6, 8, 29);
  // modelled on photos: white wings with tan pilasters and terracotta eaves, two tan towers with a lace-bordered arch, a big tiled porte-cochere, a yellow emergency block with scalloped awnings
  const WH = '#F6F4EE', TAN = '#D9A878', TILE = '#A25D44', CAP = '#3F444C', GREYC = '#8E949C';
  const arc = (w, h, sh) => { const s2 = new THREE.Shape(); s2.moveTo(-w / 2, 0); s2.lineTo(-w / 2, sh); s2.quadraticCurveTo(-w / 2, sh + (h - sh) * .6, 0, h); s2.quadraticCurveTo(w / 2, sh + (h - sh) * .6, w / 2, sh); s2.lineTo(w / 2, 0); s2.lineTo(-w / 2, 0); return s2; };
  const flat = (shape, color, px, py, pz) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), color); m.position.set(px, py, pz); city.add(m); return m; };
  const hip = (w, d, h, color, px, py, pz) => { const g = new THREE.ConeGeometry(1, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(w / 1.4142, h, d / 1.4142); const m = new THREE.Mesh(g, mat(color)); m.position.set(px, py + h / 2, pz); m.castShadow = true; city.add(m); return m; };
  const zf = z + 4; // main slab front face (z 11..19)
  box(27, 11.4, 8, WH, x, 5.7, z); box(27.6, .5, 8.6, CAP, x, 11.65, z); box(27.2, .25, 8.3, '#CFCBC0', x, 11.2, z, { cast: false });
  for (let i = 0; i <= 6; i++) box(.7, 11.2, .5, TAN, x - 13.2 + i * 4.4, 5.6, zf + .1);
  [3.6, 7.2].forEach(yy => { const e = box(27.6, .22, 1.1, TILE, x, yy, zf + .5, { cast: false }); e.rotation.x = .28; });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) for (const o of [-.9, .9]) { box(1.0, 1.2, .1, '#2E4350', x - 11 + c * 4.4 + o, 1.9 + r * 3.6 + (r ? .5 : 0), zf + .06, { cast: false }); box(1.15, .08, .12, '#FFFFFF', x - 11 + c * 4.4 + o, 2.55 + r * 3.6 + (r ? .5 : 0), zf + .08, { cast: false }); }
  // two towers with a tan face, pale lace border and arched recess
  [-9, 2].forEach((dx, k) => { const tx = x + dx, tz = z + 1.5;
    box(6.4, 15, 7, WH, tx, 7.5, tz); box(7.6, .7, 8.2, CAP, tx, 15.3, tz); box(6.8, .5, 7.4, '#E7E2D6', tx, 14.7, tz, { cast: false });
    box(4.8, 11.6, .3, TAN, tx, 7.7, tz + 3.6); const lace = flat(arc(4.2, 9.2, 6.2), new THREE.MeshBasicMaterial({ color: '#F0E4CF' }), tx, 1.4, tz + 3.78); void lace; flat(arc(3.4, 8.6, 5.9), new THREE.MeshBasicMaterial({ color: '#C99857' }), tx, 1.4, tz + 3.8);
    for (let w = 0; w < 5; w++) box(.8, .8, .1, '#FFFFFF', tx + (k ? -1.7 : 1.7) * 0 + 0, 3.2 + w * 1.7, tz + 3.84, { cast: false }); });
  // name board on the link block between the towers
  const hb = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.43), new THREE.MeshBasicMaterial({ map: signTex('HOSPITAL RAJA PEREMPUAN ZAINAB II', '#1F6E5A', '#FFF7E6', 1024, 184), transparent: true })); hb.position.set(x - 3.5, 9.2, zf + 1.25); city.add(hb);
  // porte-cochere: big terracotta hip roof on grey columns, steps
  { const px = x - 4.5, pz = z + 9.6; hip(13, 9, 3.2, TILE, px, 4.6, pz); box(13.4, .45, 9.4, '#C9C2B6', px, 4.4, pz, { cast: false });
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) box(.8, 4.4, .8, GREYC, px + sd * 5.8, 2.2, pz + 3.4 - i * 3.4 + (i === 1 ? 0 : 0));
    for (let i = 0; i < 4; i++) box(8, .22, .7, '#B9B5AC', px, .12 + i * .2, pz + 4.2 - i * .6); }
  // emergency block: yellow wall, scalloped awnings, red board
  { const ex0 = x + 7.2, ez = z + 8.3; box(8.6, 2.4, 5, '#E7B94A', ex0, 1.4, ez); box(8.2, 2.2, 4.6, '#2E4350', ex0, 3.6, ez - .2);
    for (let k = -1; k <= 1; k++) { const v = new THREE.Mesh(new THREE.ExtrudeGeometry(arc(2.6, 1.9, 0.05), { depth: 4.4, bevelEnabled: false }), mat('#B4B9BF')); v.position.set(ex0 + k * 2.8, 4.6, ez - 2.2); v.castShadow = true; city.add(v); }
    sign('KECEMASAN', '#E0473B', '#FFFFFF', ex0, 3.0, ez + 2.6, 6); }
  // ambulance at the bay
  AMB.model = buildAmbulance(); AMB.model.position.set(x + 4, 0, z + 13.8); city.add(AMB.model); // the real, drivable ambulance for the HRPZ rescue mission
  addCol(x, z, 27, 8); addCol(x - 7.5, z + 1.5, 15, 7); addCol(x + 7.2, z + 8.3, 8.6, 5); AMB.col = [x + 4 - 3.1, x + 4 + 3.1, z + 13.8 - 1.5, z + 13.8 + 1.5]; colliders.push(AMB.col);
  poi({ name: 'HRPZ', kind: 'l', pos: new THREE.Vector3(x, 17, z), r: 15, stamp: 'HRPZ', sub: 'Hospital Raja Perempuan Zainab II', game: 'talk', mg: 'Misi ambulans',
    desc: 'Hospital besar di Kota Bharu. Ada pesakit cedera di jalan. Pandu ambulans dan bawa dia ke hospital.',
    talk: { amb: true, key: 'hrpz', who: 'Mak Nab, pelawat', steps: [
      { say: 'Tolong, nak! Ada pesakit cedera di tepi jalan, tak ada siapa yang boleh bawa dia. Ambulans dah sedia di tepi hospital. Pandu ke tempat dia, angkut, dan bawa balik ke sini secepat mungkin. Pasang siren, orang akan beri laluan.' }],
      done: 'Terima kasih, nak. Pesakit tu selamat sebab kau sampai cepat. Ambil kot putih ni, Mak Nab pinjamkan untuk jadi sukarelawan sehari.' }, at: [x - 4.5, z + 15] });
})();
// Wakaf Che Yeh: night market with its iconic gerbang. Real Malaysia time: open 6 pm to 12 midnight,
// with a short azan break 7 to 7.30 pm. Lights and stamp follow the opening hours.
const WAKAF = { from: 1080, to: 1440, breaks: [[1140, 1170]] };
let skyT = 0, wakafUpdate = () => {};
(function () {
  const x = 72, z = 86, gz = 77.5; ex(54, 92, 75, 97);
  box(36, .3, 21, '#D9CFB8', x, .15, z, { cast: false });
  const IV = '#F4EFE2', RD = '#8E1F1A', GD = '#E8B13A';
  [-9.5, 9.5].forEach(dx => { box(3.2, 1, 3.2, RD, x + dx, .5, gz); box(2.6, 10, 2.6, IV, x + dx, 5.5, gz); box(2.9, .6, 2.9, GD, x + dx, 2.2, gz, { cast: false }); box(2.9, .6, 2.9, GD, x + dx, 8.6, gz, { cast: false }); addCol(x + dx, gz, 3.2, 3.2); });
  box(23, 2.4, 2.4, RD, x, 11.2, gz); box(22.4, .5, 2.8, GD, x, 12.65, gz, { cast: false });
  [[24, 1.4, 4.2, 13.7], [17, 1.4, 3.4, 15.1], [10, 1.4, 2.6, 16.5]].forEach(([w, h, d, y]) => box(w, h, d, '#B5543A', x, y, gz));
  const fin = new THREE.Mesh(new THREE.ConeGeometry(.7, 2.6, 6), mat(GD)); fin.position.set(x, 19, gz); city.add(fin);
  [[-1.4, Math.PI], [1.4, 0]].forEach(([dz, ry]) => sign('WAKAF CHE YEH', '#5A1010', '#FFE6A3', x, 11.2, gz + dz, 10, ry));
  // stalls
  const awn = ['#E03E36', '#1FA5A0', '#FFC93C', '#7A3E7E'], bulbs = [];
  [61.5, 66.5, 77.5, 82.5].forEach((sx, ci) => [82, 88, 94].forEach((sz, ri) => {
    box(4, 1.1, 2, '#C98B4E', sx, .7, sz, { cast: false });
    [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]].forEach(([dx, dz]) => box(.22, 3.1, .22, '#5A3A1E', sx + dx, 1.55, sz + dz, { cast: false }));
    box(4.8, .3, 3.4, awn[(ci + ri) % 4], sx, 3.25, sz, { cast: false });
    [-1.8, 0, 1.8].forEach(bx => bulbs.push([sx + bx, 2.95, sz - 1.65]));
    addCol(sx, sz, 4.6, 2.6);
  }));
  for (let i = 0; i < 9; i++) bulbs.push([x - 10.5 + i * 2.6, 9.7, gz + 1.55]);
  const bm = new THREE.MeshBasicMaterial({ color: '#FFE27A' }), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, .3, .3), bm, bulbs.length), o = new THREE.Object3D();
  bulbs.forEach((b, i) => { o.position.set(...b); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); city.add(im);
  const l1 = new THREE.PointLight('#FFC27A', 40, 30), l2 = l1.clone(); l1.position.set(x - 9, 6, z); l2.position.set(x + 9, 6, z); city.add(l1, l2);
  // opening-hours board beside the gerbang (clear of the stalls), readable from both sides
  const bx = x - 15, bz = gz - 1.5;
  box(7, 4, .3, '#1A1B3A', bx, 3, bz); box(.3, 2, .3, '#1A1B3A', bx - 2.8, 1, bz); box(.3, 2, .3, '#1A1B3A', bx + 2.8, 1, bz);
  [[.2, 0], [-.2, Math.PI]].forEach(([dz, ry]) => { sign('BUKA 6 PTG - 12 MLM', '#1A1B3A', '#FFC93C', bx, 3.9, bz + dz, 6.4, ry); sign('REHAT AZAN 7 - 7.30 MLM', '#1A1B3A', '#FFF7E6', bx, 2.1, bz + dz, 6.4, ry); });
  wakafUpdate = () => { const st = shopStatus({ hours: WAKAF }); bm.color.set(st.open ? '#FFE27A' : '#4A4A40'); l1.intensity = l2.intensity = st.open ? 40 : 0; };
  poi({ name: 'Wakaf Che Yeh', kind: 'l', pos: new THREE.Vector3(x, 12, z), r: 16, stamp: 'Wakaf Che Yeh', sub: 'Pasar malam', gate: true, hours: WAKAF, hoursText: 'Setiap hari, 6 petang hingga 12 malam. Rehat sekejap 7 hingga 7.30 malam untuk azan.', desc: 'Pasar malam ikonik Kota Bharu, dikenali dengan gerbangnya. Datang selepas 6 petang untuk dapat cop.', at: [x, gz + 3.5] });
})();
// Bazar Tok Guru, west of the stadium, with its main elevation facing the city street.
(function () {
  const x = -12, z = 47, front = z - 8;
  const wall = '#D9BD8F', cream = '#F4DFB7', glass = '#4E605E', green = '#34804F';
  const bz = front + 4.5; // body is 9 deep (not 16) so the Muzium fits behind it
  ex(x - 15, x + 15, front - 3, front + 10);
  box(30, .15, 13, '#CFC2A7', x, .075, bz - 1.5, { cast: false });
  box(28, 10, 9, wall, x, 5, bz);
  box(29, .36, 9.8, cream, x, 10, bz);
  for (const y of [3.25, 6.25, 8.85]) box(28.3, .2, .45, cream, x, y, front);
  for (const side of [-1, 1]) {
    for (const dx of [5.8, 8.6, 11.4]) {
      box(1.85, 1.3, .09, glass, x + side * dx, 4.65, front - .04, { cast: false });
      box(1.85, 1.2, .09, glass, x + side * dx, 7.62, front - .04, { cast: false });
    }
    box(6.6, 2.4, .1, glass, x + side * 9, 1.6, front - .05, { cast: false });
    box(.55, 10.5, .8, cream, x + side * 13.4, 5.25, front);
  }
  function arch(dx, base, width, shoulder, rise, color, depth) {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(width / 2, shoulder);
    shape.quadraticCurveTo(width / 2, shoulder + rise * .55, 0, shoulder + rise);
    shape.quadraticCurveTo(-width / 2, shoulder + rise * .55, -width / 2, shoulder);
    shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 10), mat(color, { side: THREE.DoubleSide }));
    mesh.position.set(x + dx, base, front - depth);
    city.add(mesh);
  }
  for (const dx of [-4.4, 0, 4.4]) {
    arch(dx, .25, 3.9, 4.9, 2.1, cream, .10);
    arch(dx, .31, 3.18, 4.65, 1.75, glass, .13);
    box(3.25, .17, .17, cream, x + dx, 3.33, front - .2, { cast: false });
  }
  for (const dx of [-9.2, 0, 9.2]) {
    const radius = dx === 0 ? 2.7 : 2.05;
    box(radius * 2.1, .65, radius * 2.1, cream, x + dx, 10.35, front + 3.3);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(green));
    dome.position.set(x + dx, 10.66, front + 3.3);
    dome.scale.y = 1.1; dome.castShadow = true; city.add(dome);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(.19, .65, 8), mat('#B58C47'));
    finial.position.set(x + dx, 10.66 + radius * 1.1 + .22, front + 3.3);
    city.add(finial);
  }
  sign('BAZAR TOK GURU', wall, '#382D24', x, 8.2, front - .23, 12, Math.PI);
  addCol(x, bz, 28, 9);
  poi({ name: 'Bazar Tok Guru', kind: 'l', pos: new THREE.Vector3(x, 15, z), r: 13, stamp: 'Bazar Tok Guru', sub: 'Jalan Sultan Ibrahim', at: [x, front - 3.5] });
})();

// fill blocks
fillBlock(-26, 6, -4, 28); fillBlock(14, 46, -4, 28);
for (let x = 58; x <= 90; x += 11) [-62, 80, 90].forEach(z => { if (!isEx(x, z)) house(x, z); });
for (let x = 58; x <= 90; x += 11) if (!isEx(x, -58)) house(x, -58);
// west bank kampung (Tumpat direction) + riverbank palms
// houses 2 and 3 are moved clear of the bridge ramps
for (let i = 0; i < 7; i++) { const hx = -82 + (i % 2) * 12, hz = i === 2 ? -26 : i === 3 ? 15 : -60 + i * 22; if (!isEx(hx, hz)) house(hx, hz); }
for (let z = -70; z < 100; z += 9) { palm(riverX(z) + 12 + Math.random() * 2, z + Math.random() * 3); palm(riverX(z) - 12 - Math.random() * 2, z + Math.random() * 3); }
for (let x = -90; x < 95; x += 8) palm(x + Math.random() * 3, -74 - Math.random() * 3);
for (let i = 0; i < 26; i++) { const x = -44 + Math.random() * 8, z = -66 + Math.random() * 160; if (!isEx(x, z)) tree(x, z); }
// boats on the river
const boats = [], jetBoats = []; // jetBoats: the fishing boats moored at Jeti Kuala Besar
for (let i = 0; i < 4; i++) {
  const b = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 7), mat(['#B5543A', '#1FA5A0', '#FFC93C', '#7A1F2B'][i])); b.add(hull);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2, .2, 3), mat('#FFF3DC')); roof.position.y = 1.6; b.add(roof);
  positionBoat(b, i, 0, riverX, -1.15); b.traverse(o => o.castShadow = true); city.add(b); boats.push(b);
}
let boatsDressed = false;
// cars
const cars = [];
let clockRoute = roundaboutRoute(clockCircle);
for (let i = 0; i < 10; i++) {
  const c = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(4, 1.3, 2.1), mat(['#E03E36', '#FFFFFF', '#1A1B3A', '#1FA5A0', '#FFC93C'][i % 5])); body.position.y = .95; c.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 1.9), mat('#BFE7EE')); cab.position.set(-.2, 2, 0); c.add(cab); c.traverse(o => o.castShadow = true);
  const horiz = i % 2 === 0;
  const HC = [[1, 1], [1, -1], [2, 1], [2, -1], [1, 1]][i >> 1]; // east-west cars only use the roads with clear edges (z=-8 and z=32), one lane each way
  const lane = horiz ? HZ[HC[0]] : VX[i % 4 === 1 ? 0 : 2];
  const dirv = horiz ? HC[1] : (i % 4 < 2 ? 1 : -1); // Malaysia drives on the left: eastbound uses the north lane, southbound the east lane
  c.userData = { vehicle: true, horiz, line: lane + (horiz ? -2 : 2) * dirv, sp: 8 + Math.random() * 6, dir: dirv };
  if (i < 2) Object.assign(c.userData, { route: clockRoute, progress: i * .5, sp: 5.8 });
  city.add(c); cars.push(c);
}
// Roadside boards at busy spots (arrival points, main crossings, landmarks); each shows one of the two reserved advertisers. Posts get small colliders; a board is skipped if its posts would sit inside a building.
const BB_THEMES = { emas: ['#FFC93C', '#1A1B3A', '#E03E36'], teal: ['#1FA5A0', '#FFF7E6', '#FFC93C'], merah: ['#E03E36', '#FFF7E6', '#FFC93C'], malam: ['#1A1B3A', '#FFC93C', '#7AE2FF'] };
// Board art. The city's boards are not for rent: they carry only Meney Gaming and BinaLab (wordmarks, no logo files).
const BB_BRANDS = [
  { bg: '#101711', fg: '#F4F2EA', ac: '#A7FF1B', name: 'MENEY GAMING', size: 112, sub: 'Game · Konsol · Aksesori · Repair', foot: 'meney.my · Rakan rasmi Merayap' },
  { bg: '#1FA5A0', fg: '#FFF7E6', ac: '#FFC93C', name: 'BINALAB', size: 150, sub: 'Pembangun Merayap', foot: 'binalab.my' },
];
function billTex(where, brand) {
  const B = BB_BRANDS[brand % BB_BRANDS.length], c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = B.bg; x.fillRect(0, 0, 1024, 512); x.fillStyle = B.ac; x.fillRect(0, 0, 1024, 26); x.fillRect(0, 486, 1024, 26);
  x.globalAlpha = .1; x.fillStyle = B.fg; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(110 + i * 110, 256 + (i % 2 ? 60 : -60), 70, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.fillStyle = B.fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `800 ${B.size}px "Baloo 2", sans-serif`; x.fillText(B.name, 512, 150, 940);
  x.fillStyle = B.ac; x.font = '700 48px "Baloo 2", sans-serif'; x.fillText(B.sub, 512, 262, 940); x.fillRect(250, 318, 524, 8);
  x.fillStyle = B.fg; x.font = '700 38px "Baloo 2", sans-serif'; x.fillText(where, 512, 372, 940);
  x.font = '800 44px "Baloo 2", sans-serif'; x.fillText(B.foot, 512, 430, 940);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const billboards = [];
function billboard(x, z, rotY, where, theme) {
  const hit = (px, pz) => colliders.some(([a, b, c, d]) => px > a - 1 && px < b + 1 && pz > c - 1 && pz < d + 1);
  const dx = Math.cos(rotY) * 3.4, dz = -Math.sin(rotY) * 3.4;
  if (hit(x + dx, z + dz) || hit(x - dx, z - dz) || hit(x, z)) return false;
  const g = new THREE.Group(), post = mat('#3B3F4C');
  [-7, 7].forEach(o => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.55, .7, 9, 8), post); p.position.set(o, 4.5, 0); g.add(p); });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(21.2, 11.2, .7), mat('#26272E')); frame.position.set(0, 14.2, -.05); g.add(frame);
  const tex = billTex(where, billboards.length);
  [1, -1].forEach(s => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), new THREE.MeshBasicMaterial({ map: tex })); pl.position.set(0, 14.2, .32 * s); if (s < 0) pl.rotation.y = Math.PI; g.add(pl); });
  [-8, 0, 8].forEach(o => { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, .5, 1.6), mat('#FFE9A8', { emissive: '#FFE9A8', emissiveIntensity: .6 })); l.position.set(o, 20.2, .9); g.add(l); });
  g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(.45); g.traverse(o => { o.castShadow = true; }); city.add(g);
  addCol(x + dx * .92, z + dz * .92, 1.1, 1.1); addCol(x - dx * .92, z - dz * .92, 1.1, 1.1); billboards.push(g); return true;
}
// Keep the full sign span out of roads, door approaches and the clock sightline.
// no tall building directly south of the board (camera looks from the south, so the face would be hidden)
const hidesFace = (x, z) => colliders.some(([a, b, c, d]) => b - a > 4 && d - c > 4 && b > x - 5 && a < x + 5 && d > z && c < z + 8);
const freeSpot = (x, z) => !blockedFootprint(x, z, 5.2, 1.4) && !hidesFace(x, z) && !excl.some(e => x + 5.2 > e[0] && x - 5.2 < e[1] && z + 1.4 > e[2] && z - 1.4 < e[3])
  && VX.every(road => Math.abs(x - road) >= 7)
  && Math.abs(x - riverX(z)) >= 14
  && Math.hypot(x - clockCircle.x, z - clockCircle.z) >= 22
  && POIS.every(p => Math.hypot(x - p.at[0], z - p.at[1]) >= 10);
function placeNear(poiName, caption, theme) {
  const poi = POIS.find(q => q.name.includes(poiName));
  if (!poi) return false;
  let best = null, distance = 80;
  for (let x = -70; x <= 86; x += 2) for (let z = -68; z <= 92; z += 2) {
    const roadGap = Math.min(...HZ.map(h => Math.abs(z - h)));
    if (roadGap < 6.5 || roadGap > 16 || !freeSpot(x, z)) continue;
    if (billboards.some(g => Math.hypot(g.position.x - x, g.position.z - z) < 19)) continue;
    const d = Math.hypot(x - poi.at[0], z - poi.at[1]);
    if (d < distance) { distance = d; best = [x, z]; }
  }
  return best ? billboard(best[0], best[1], 0, caption, theme) : false;
}
[['ECRL', 'Depan Stesen ECRL Tunjong', 'emas'], ['Terminal Bas', 'Berhampiran Terminal Bas', 'teal'], ['Lapangan Terbang', 'Laluan dari Pengkalan Chepa', 'merah'], ['Pasar Siti', 'Dekat Pasar Siti Khadijah', 'malam'],
 ['Masjid', 'Dekat Masjid Muhammadi', 'emas'], ['Stadium', 'Dekat Stadium', 'teal'], ['JPJ', 'Dekat JPJ Kota Bharu', 'merah'], ['Bazar', 'Dekat Bazar Tok Guru', 'malam']].forEach(a => placeNear(...a));

// Keep sponsor panels separate from wayfinding and the start/finish gantry.
(function () {
  const PW = 5.6, PH = 1.15, texs = [0, 1, 0, 1].map(v => {
    const B = BB_BRANDS[v], c = document.createElement('canvas'); c.width = 1024; c.height = 210; const x = c.getContext('2d');
    x.fillStyle = B.bg; x.fillRect(0, 0, 1024, 210); x.fillStyle = B.ac; x.fillRect(0, 0, 1024, 14); x.fillRect(0, 196, 1024, 14); x.textBaseline = 'middle';
    x.fillStyle = B.fg; x.textAlign = 'left'; x.font = '800 92px "Baloo 2",sans-serif'; x.fillText(B.name, 36, 82, 940);
    x.font = '700 46px "Baloo 2",sans-serif'; x.fillStyle = B.ac; x.fillText(v ? 'binalab.my · Pembangun Merayap' : 'meney.my · Game · Konsol · Repair', 36, 158, 940);
    const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = 4; return t2;
  });
  kartAdBays.forEach(([x, z], i) => {
    const y = .3 + PH / 2 + .2;
    box(PW + .15, PH + .35, .25, '#26272E', x, y, z, { cast: false });
    const geometry = new THREE.PlaneGeometry(PW, PH);
    const material = new THREE.MeshBasicMaterial({ map: texs[i] });
    for (const face of [-1, 1]) {
      const panel = new THREE.Mesh(geometry, material);
      panel.position.set(x, y, z + face * .14);
      if (face === -1) panel.rotation.y = Math.PI;
      city.add(panel);
    }
  });
})();
// Pasir Tumboh, traced from the owner's map screenshots: AH18 (N-S) crosses the tali air at the Jalan Binjai / Jln Belukar Machang junction; SK Long Gafar is on the east side; Rumah Danial sits at the north-west corner.
(function () {
  ex(80, 190, 66, 136);
  road(130, 70, 130, 134, 11); road(135.5, 92.6, 190, 92.6, 5); // AH18 and Jln Belukar Machang 1
  // Jalan Binjai runs on the north-west bank of the tali air: offset 7 m (lip + margin + half the road) from the canal centre line, so it never overlaps the water, and ends on the south connector street
  const jbC = [[130, 98.5], [118, 98.8], [106, 100], [96, 104], [88, 112], [82, 122], [80, 134], [80, 146]];
  const jb = jbC.map((q, i) => { const a0 = jbC[Math.max(0, i - 1)], b0 = jbC[Math.min(jbC.length - 1, i + 1)]; let dx = b0[0] - a0[0], dz = b0[1] - a0[1]; const l = Math.hypot(dx, dz); dx /= l; dz /= l; return [q[0] - dz * 7, q[1] + dx * 7]; }).slice(0, -1);
  jb[0] = [130, 92.4];
  jb[jb.length - 1][1] = 130; // stop on the connector street instead of poking past it
  for (let i = 0; i < jb.length - 1; i++) { const [ax, az] = jb[i], [bx, bz] = jb[i + 1], l = Math.hypot(bx - ax, bz - az); const r = box(l + 1, .12, 5, roadM, (ax + bx) / 2, .075, (az + bz) / 2, { cast: false }); r.rotation.y = -Math.atan2(bz - az, bx - ax); }
  box(11, .5, 8.4, '#9C968A', 130, -.4, 98.5, { cast: false }); // culvert under AH18
  box(.5, CANAL.depth, 7.2, '#3E3C46', 190 - .2, -CANAL.depth / 2, 98.5); // pipe mouth at the east end (the canal now continues south, so no barrier at the old west end)
  // Rumah Danial: traditional Malay raised timber house (rumah tiang): stilts, steep gable roof with carved gable ends (tebar layar), porch with stairs and railing, kitchen annex, potted flowers and ducks
  const hx = 104, hz = 80, WOOD = '#9A6A43', DARK = '#5A3A22', PLANK = '#B07E52', ROOFC = '#8E3B2A';
  const prism = (w, h, len, color, cx, cy, cz) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(0, h); sh.lineTo(w / 2, 0); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); const m = new THREE.Mesh(g, mat(color)); m.rotation.y = Math.PI / 2; m.position.set(cx - len / 2, cy, cz); m.castShadow = true; m.receiveShadow = true; city.add(m); return m; };
  [[-3.6, -2.7], [0, -2.7], [3.6, -2.7], [-3.6, 2.7], [0, 2.7], [3.6, 2.7]].forEach(([dx, dz]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.24, .3, 2.7, 8), mat(DARK)); t.position.set(hx + dx, 1.35, hz + dz); t.castShadow = true; city.add(t); });
  box(10, .35, 7.4, '#7C5434', hx, 2.75, hz); // floor
  box(8.6, 3.5, 6.2, PLANK, hx, 4.7, hz); for (let i = -9; i <= 9; i++) { box(.06, 3.5, .06, DARK, hx + i * .45, 4.7, hz + 3.13, { cast: false }); }
  box(8.8, .22, 6.4, DARK, hx, 2.98, hz, { cast: false }); box(8.8, .22, 6.4, DARK, hx, 6.45, hz, { cast: false });
  // front: carved door, shuttered windows, carved panel with diamond motifs
  box(1.9, 2.6, .25, '#4A2E1A', hx, 4.3, hz + 3.2); box(1.5, .35, .3, '#D9A441', hx, 5.7, hz + 3.25, { cast: false });
  [-2.6, 2.6].forEach(dx => { box(1.5, 1.7, .22, '#3A2414', hx + dx, 4.6, hz + 3.2); for (let k = 0; k < 5; k++) box(1.3, .08, .28, '#C79A66', hx + dx, 4.0 + k * .32, hz + 3.24, { cast: false }); });
  for (let i = -3; i <= 3; i++) { const d = box(.5, .5, .2, '#D9A441', hx + i * 1.15, 6.1, hz + 3.22, { cast: false }); d.rotation.z = Math.PI / 4; }
  // gable roof (ridge along x), lower tier, carved gable ends, finials
  prism(8.4, 3.4, 10.2, ROOFC, hx, 6.55, hz); prism(6.6, 2.5, 10.4, '#A04A33', hx, 6.55 + .1, hz);
  [-1, 1].forEach(sd => { const gx = hx + sd * 5.15; for (let k = 0; k < 3; k++) { const gg = prism(5.6 - k * 1.7, 2.3 - k * .7, .12, k % 2 ? '#D9A441' : '#5A3A22', gx, 6.55 + .05 + k * .02, hz); gg.position.x = gx - .06 + sd * k * .03; } for (let k = 0; k < 2; k++) { const f = box(.12, 1.4, .12, DARK, gx + sd * .1, 10.3, hz + (k ? .12 : -.12)); f.rotation.x = k ? .45 : -.45; } });
  // porch (serambi) with lower roof, railing and stairs
  box(5, .3, 2.6, '#7C5434', hx, 2.75, hz + 4.9); [-2.3, 2.3].forEach(dx => { for (let k = 0; k < 2; k++) box(.25, 2.7, .25, DARK, hx + dx, 1.35, hz + 3.9 + k * 2.1); });
  for (let i = -4; i <= 4; i++) box(.1, .8, .1, '#C79A66', hx + i * .55, 3.35, hz + 6.1, { cast: false }); box(5.1, .12, .14, DARK, hx, 3.8, hz + 6.1, { cast: false });
  for (let i = 0; i < 4; i++) box(2, .2, .7, '#8A5E3B', hx, 2.3 - i * .55, hz + 6.6 + i * .65);
  { const r = prism(4.4, 1.2, 5.6, ROOFC, hx, 6.2, hz + 5); r.rotation.y = 0; r.position.set(hx, 6.1, hz + 5 - 2.8); }
  [-2.3, 2.3].forEach(dx => box(.2, 3.2, .2, DARK, hx + dx, 4.4, hz + 6.1));
  // kitchen annex (dapur) at the back
  box(4.2, 2.6, 3.4, '#A67550', hx - 2.4, 4.4, hz - 4.6); prism(4.2, 1.5, 4.6, '#7A3226', hx - 2.4, 5.7, hz - 4.6);
  addCol(hx, hz + 1, 10, 11);
  // potted flower plants around the house and a few ducks in the yard
  const pot = (px, pz, hue, big) => { const s = big ? 1.3 : 1; const p = new THREE.Mesh(new THREE.CylinderGeometry(.42 * s, .3 * s, .6 * s, 10), mat('#B8582F')); p.position.set(px, .3 * s, pz); p.castShadow = true; city.add(p); const rim = new THREE.Mesh(new THREE.CylinderGeometry(.46 * s, .46 * s, .12, 10), mat('#C9693E')); rim.position.set(px, .62 * s, pz); city.add(rim);
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.55 * s, 0), mat('#3E8E4A')); lf.position.set(px, 1.05 * s, pz); lf.scale.y = .8; city.add(lf);
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + hue, fl = new THREE.Mesh(new THREE.IcosahedronGeometry(.17 * s, 0), mat(['#E03E6B', '#FFC93C', '#F27C2B', '#FFFFFF', '#B15BE0'][(k + Math.floor(hue * 3)) % 5])); fl.position.set(px + Math.cos(a) * .45 * s, 1.15 * s + Math.sin(a * 2) * .15, pz + Math.sin(a) * .45 * s); city.add(fl); } };
  [[-4.6, 6.4], [4.6, 6.4], [-6.2, 4.2], [6.2, 4.2], [-7.4, 8.6], [7.4, 8.6], [-3.2, 12.4], [3.4, 12.4]].forEach(([dx, dz], i) => pot(hx + dx, hz + dz, i * .8, i % 3 === 0));
  city.userData.ducks = [];
  [[-4, 10.5], [-1, 12], [2.5, 11], [5.5, 12.2], [0, 9]].forEach(([dx, dz], i) => { const d = new THREE.Group(), cb = i === 3 ? '#8A6A4A' : '#F7F3E3';
    const bd = new THREE.Mesh(new THREE.SphereGeometry(.42, 10, 8), mat(cb)); bd.scale.set(.85, .7, 1.25); bd.position.y = .5; d.add(bd);
    const tl = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 6), mat(cb)); tl.rotation.x = -1.9; tl.position.set(0, .66, -.55); d.add(tl);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), mat(i === 3 ? '#2F6F5E' : cb)); hd.position.set(0, .95, .42); d.add(hd);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(.18, .07, .26), mat('#F2A33B')); bk.position.set(0, .92, .66); d.add(bk);
    for (const sd of [-1, 1]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(.07, .2, .07), mat('#F2A33B')); lg.position.set(sd * .14, .1, .05); d.add(lg); }
    d.traverse(o => { if (o.isMesh) o.castShadow = true; }); d.position.set(hx + dx, 0, hz + dz); d.userData = { cx: hx + dx, cz: hz + dz, ph: i * 1.7, sp: .35 + i * .06, r: 1.6 + (i % 3) * .5 }; city.add(d); city.userData.ducks.push(d); });
  signPost('RUMAH DANIAL', '#FFF7E6', '#1A1B3A', hx - 11.5, 3.4, hz + 4.5, 6); // west of the house, so the garage front on the east stays clear
  // Garaj Danial: concrete slab + driveway to AH18, back wall, four posts, zinc gable roof (fades when you come close), rolled-up shutter, drum, tyres, workbench
  { const gx = GARAGE.x, gz = GARAGE.z, X0 = 113.2, X1 = 121.2, Z0 = gz - 4, Z1 = gz + 4;
    box(10.6, .12, 9.2, '#A9A59C', 117.9, .06, gz, { cast: false }); box(4, .12, 7.4, '#9A968D', 122.5 + 1, .06, gz, { cast: false }); // slab + apron to the road
    for (let i = 0; i < 4; i++) box(.12, .02, 7.4, '#8B877E', 121.7 + i * 1.05, .13, gz, { cast: false }); // expansion joints
    box(.5, 3.7, 8.4, '#D8C7A4', X0 - .1, 1.85, gz); box(.62, .3, 8.6, '#6B4A32', X0 - .1, 3.85, gz); // back wall + coping
    [[X0 + .15, Z0 + .2], [X1, Z0 + .2], [X0 + .15, Z1 - .2], [X1, Z1 - .2]].forEach(([px, pz]) => { box(.36, 3.6, .36, '#F1EFE8', px, 1.8, pz); addCol(px, pz, .6, .6); });
    addCol(X0 - .1, gz, .7, 8.6);
    box(8.4, .34, .3, '#4A3322', (X0 + X1) / 2, 3.78, Z1 - .2); box(8.4, .34, .3, '#4A3322', (X0 + X1) / 2, 3.78, Z0 + .2); box(.3, .34, 7.8, '#4A3322', X1, 3.78, gz); // fascia beams
    { const dr = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, 7.2, 14), mat('#B7BCC4')); dr.rotation.x = Math.PI / 2; dr.position.set(X1 + .2, 3.4, gz); dr.castShadow = true; city.add(dr); } // rolled-up shutter drum
    for (let i = 0; i < 5; i++) box(.1, .06, 7.2, i % 2 ? '#A5AAB2' : '#C6CBD2', X1 + .45, 3.0 - i * .05, gz, { cast: false });
    // zinc gable roof (ridge along x), own materials so it can fade
    const roofMat = c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .75, metalness: .25, flatShading: true, transparent: true }); garageRoof.push(m); return m; };
    [[-1, 1], [1, -1]].forEach(([sd]) => { const panel = new THREE.Mesh(new THREE.BoxGeometry(9.4, .16, 4.7), roofMat('#9AA3AB')); panel.position.set((X0 + X1) / 2 + .1, 4.38, gz + sd * 2.1); panel.rotation.x = sd * .24; panel.castShadow = true; city.add(panel); });
    { const ridge = new THREE.Mesh(new THREE.BoxGeometry(9.5, .22, .5), roofMat('#6D767E')); ridge.position.set((X0 + X1) / 2 + .1, 4.82, gz); city.add(ridge); }
    sign('GARAJ DANIAL', '#3A2A1C', '#FFC93C', (X0 + X1) / 2, 3.3, Z1 + .02, 5.6);
    box(.4, .5, .4, '#FFF3C4', X1 - .5, 3.25, gz, { emissive: '#FFF3C4', cast: false }); // lamp under the roof edge
    // props: oil drums, tyres, bench with tools, bucket
    [[X0 + 1.1, Z0 + 1.0], [X0 + 1.9, Z0 + .9]].forEach(([px, pz], i) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.1, 12), mat(i ? '#2F6F8F' : '#C8262C')); d.position.set(px, .55, pz); d.castShadow = true; city.add(d); });
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.42, .17, 8, 14), mat('#1B1D22')); t.rotation.x = Math.PI / 2; t.position.set(X0 + 1.2, .2 + i * .34, Z1 - 1.0); city.add(t); }
    box(.7, .9, 2.2, '#7C5434', X0 + .65, .45, gz + .2); box(.5, .08, 1.6, '#C8262C', X0 + .65, .96, gz + .2, { cast: false });
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(.26, .2, .4, 10), mat('#F2C230')); b.position.set(X0 + 2.6, .2, Z1 - .9); city.add(b); }
  }
  // Sekolah Kebangsaan Long Gafar (plain building, no logos), east of AH18
  const sx = 153, sz = 117; box(24, 4.4, 7.6, '#EDE3C8', sx, 2.2, sz); box(25, .6, 8.6, '#2F6DB5', sx, 4.7, sz); for (let i = 0; i < 6; i++) box(2, 1.6, .2, '#7AC8F2', sx - 9 + i * 3.6, 2.6, sz - 3.9); box(.25, 7, .25, '#C9C2B6', sx - 14, 3.5, sz - 5); box(1.8, 1.1, .1, '#E03E36', sx - 13.1, 6.6, sz - 5); addCol(sx, sz, 25, 8.6);
  sign('SK LONG GAFAR', '#2F6DB5', '#FFF7E6', sx, 6.1, sz - 4.4, 11, Math.PI);
  [[141, 106], [170, 104], [145, 126], [122, 112], [116, 120], [100, 112], [112, 84], [150, 86], [175, 88]].forEach(([x, z], i) => (i % 2 ? palm : tree)(x, z));
  [[122, 108], [122, 119]].forEach(([x, z]) => shophouse(x, z, 1));
  // Stegoland (north of Jln Belukar Machang) and Kedua Kopi (on the tali air bank): generic placeholder buildings
  vendorShop({ x: 160, z: 80, w: 13, d: 11, h: 8, color: '#3E8E5A', sgn: 'STEGOLAND', sgnBg: '#FFF7E6', sgnFg: '#2E6E44', face: 1, awning: '#F2A83B' });
  poi({ name: 'Stegoland', kind: 'v', pos: new THREE.Vector3(160, 13, 80), r: 12, stamp: 'Stegoland', sub: 'Rakan vendor', game: 'soon', mg: 'Mini game', desc: GEN_DESC, at: [160, 89] });
  // Kedua Kopi, modelled on the cafe photos: open steel pavilion with a grey zinc gable roof, black trusses and string bulbs over a gravel lot,
  // camp chairs, low tables and stone benches, white planters, and a cream corrugated kiosk on wheels with a wood counter and scalloped awning.
  { const cx = 178, cz = 121, BLK = '#1E2024', WHT = '#F4F2EC', X0 = 172.5, X1 = 183.5, ZN = cz - 4.1, ZS = cz + 4.1, EY = 3.4, RY = 5.2;
    box(16, .05, 25, '#9D9C97', 178, .03, 119, { cast: false }); box(8, .08, 6.2, '#B9B8B2', 180.4, .04, 113.4, { cast: false }); // gravel lot + concrete pad
    [173, 178, 183].forEach(px => { [ZN, ZS].forEach(pz => { box(.26, EY, .26, BLK, px, EY / 2, pz); addCol(px, pz, .55, .55); });
      box(.14, .14, 8.2, BLK, px, EY - .1, cz); box(.12, 1.5, .12, BLK, px, EY + .7, cz);
      [-1, 1].forEach(sd => { const r = box(.12, .12, 4.7, BLK, px, (EY + RY) / 2 - .12, cz + sd * 2.15); r.rotation.x = -sd * .397; }); });
    box(11.6, .42, .2, WHT, 178, EY + .1, ZN); box(11.6, .42, .2, WHT, 178, EY + .1, ZS); box(11.4, .16, .3, '#C9CDD2', 178, RY + .04, cz);
    prism(8.5, 1.8, .16, WHT, X0, EY, cz); prism(8.5, 1.8, .16, WHT, X1 + .16, EY, cz);
    const zinc = c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .6, metalness: .35, flatShading: true, transparent: true }); cafeRoof.push(m); return m; };
    [-1, 1].forEach(sd => { const pn = new THREE.Mesh(new THREE.BoxGeometry(11.8, .14, 4.7), zinc('#7F8B97')); pn.position.set(cx, (EY + RY) / 2 + .08, cz + sd * 2.2); pn.rotation.x = sd * .397; pn.castShadow = true; city.add(pn); });
    // string bulbs: two sagging rows under the roof plus bigger bulbs hanging from the king posts
    const bulb = new THREE.SphereGeometry(.12, 8, 6), bm = new THREE.MeshBasicMaterial({ color: '#FFE2A0' });
    [cz - 2, cz + 2].forEach(zz => { for (let i = 0; i <= 12; i++) { const t = i / 12, b = new THREE.Mesh(bulb, bm); b.position.set(X0 + .3 + t * (X1 - X0 - .6), EY - .1 - Math.sin(t * Math.PI * 3) ** 2 * .25, zz); city.add(b); } });
    [173, 178, 183].forEach(px => { const b = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), bm); b.position.set(px, EY + .1, cz); city.add(b); });
    // furniture
    const table = (tx, tz) => { box(.95, .06, .95, '#2B2D33', tx, .74, tz); [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([dx, dz]) => box(.06, .72, .06, BLK, tx + dx, .36, tz + dz, { cast: false })); };
    const chair = (px, pz, ry) => { const g = new THREE.Group(); const part = (w, h, d, c, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; g.add(m); };
      part(.56, .06, .5, '#D5BE98', 0, .44, 0); part(.56, .46, .05, '#D5BE98', 0, .72, -.27, -.25); part(.05, .44, .05, BLK, -.25, .22, .2); part(.05, .44, .05, BLK, .25, .22, .2); part(.05, .44, .05, BLK, -.25, .22, -.22); part(.05, .44, .05, BLK, .25, .22, -.22);
      g.position.set(px, 0, pz); g.rotation.y = ry; city.add(g); };
    [[174.4, 118.8], [177.8, 123.2], [181.2, 119.2], [174.6, 123.4], [180.8, 123.4]].forEach(([tx, tz], i) => { table(tx, tz); chair(tx - .85, tz, Math.PI / 2); chair(tx + .85, tz, -Math.PI / 2); if (i % 2) chair(tx, tz - .85, 0); });
    [[176.4, 120.6], [182.4, 121.6], [172.9, 121.2]].forEach(([bx, bz]) => box(1.6, .42, .42, '#8E8B86', bx, .21, bz)); // stone benches
    const planter = (px, pz, k = 1) => { box(.62 * k, .7 * k, .62 * k, WHT, px, .35 * k, pz); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(.5 * k, 0), mat('#3E8E4A')); lf.position.set(px, .95 * k, pz); lf.scale.y = 1.2; lf.castShadow = true; city.add(lf); };
    [[172.2, 116.9], [184, 117], [172, 125.2], [184.1, 125.3], [176.2, 112.6], [184.6, 112.4]].forEach(([px, pz], i) => planter(px, pz, i > 3 ? 1.1 : 1));
    // kiosk: cream corrugated box on wheels, wood counter + skirt, scalloped awning, sign, red-rimmed mirror, machine and cups
    const kx = 181.2, kz = 108.6, KW = 4.6, KD = 3.2, FZ = kz + KD / 2;
    box(KW, 3, KD, '#E3D6BC', kx, 1.9, kz); box(KW + .7, .2, KD + .7, '#CFC4A8', kx, 3.55, kz);
    for (let i = 0; i < 13; i++) { box(.08, 2.8, .06, '#CDBFA0', kx - KW / 2 + .2 + i * .36, 1.9, FZ + .03, { cast: false }); }
    box(2.9, 1.5, .08, '#2A1E16', kx - .2, 2.35, FZ + .08, { cast: false }); // open serving window (dark inside)
    box(3.3, .12, .95, '#8A5A30', kx - .2, 1.42, FZ + .45); box(3.3, .95, .1, '#7A5230', kx - .2, .92, FZ + .05); // counter + wood skirt
    box(.62, .55, .42, '#B7BCC4', kx - .9, 1.76, FZ + .35); [0, 1, 2].forEach(i => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, .22, 8), mat('#F4F2EC')); c.position.set(kx + .2 + i * .28, 1.59, FZ + .55); city.add(c); });
    { const aw = box(3.7, .08, 1.5, '#D8CDB4', kx - .2, 3.2, FZ + .72); aw.rotation.x = .2; for (let i = 0; i < 10; i++) { const sc = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), mat('#D8CDB4')); sc.scale.set(1, .6, .6); sc.position.set(kx - 2 + i * .37, 2.95, FZ + 1.4); city.add(sc); } }
    { const rim = new THREE.Mesh(new THREE.TorusGeometry(.3, .05, 8, 16), mat('#C8262C')); rim.position.set(kx + 1.9, 3.0, FZ + .9); city.add(rim); const mr = new THREE.Mesh(new THREE.CircleGeometry(.28, 16), new THREE.MeshStandardMaterial({ color: '#9DB4C4', metalness: .8, roughness: .2 })); mr.position.set(kx + 1.9, 3.0, FZ + .92); city.add(mr); }
    [[-1.9, -1.2], [1.9, -1.2], [-1.9, 1.2], [1.9, 1.2]].forEach(([dx, dz]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .14, 10), mat(BLK)); w.rotation.z = Math.PI / 2; w.position.set(kx + dx, .2, kz + dz); city.add(w); });
    sign('KEDUA KOPI', '#3B2A1E', '#FFE9C2', kx, 4.55, FZ + .1, 3.8); box(3.9, .1, .3, '#3B2A1E', kx, 3.62, FZ + .05);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(bulb, bm); b.position.set(kx - 1.7 + i * .7, 2.7 - Math.sin(i / 5 * Math.PI) * -.1, FZ + 1.5); city.add(b); }
    addCol(kx, kz, KW, KD);
    // parasol, parked cars, name board
    { const pole = box(.1, 2.6, .1, '#6B6256', 184.4, 1.3, 114.6); const top = new THREE.Mesh(new THREE.ConeGeometry(1.7, .6, 10), mat('#E2D3B0')); top.position.set(184.4, 2.8, 114.6); top.castShadow = true; city.add(top); }
    [['myvi', '#2D5FA8', 175, 129.6, 0], ['saga', '#A8ADB4', 180.8, 129.9, .08]].forEach(([t, c, x, z, yw]) => { const cr = nationalCar(t, c); cr.position.set(x, 0, z); cr.rotation.y = Math.PI / 2 + yw; city.add(cr); addCol(x, z, 2.1, 4.8); });
    signPost('KEDUA KOPI', '#FFF7E6', '#2F6F5E', 171.4, 3.4, 131.6, 5);
  }
  poi({ name: 'Kedua Kopi', kind: 'v', pos: new THREE.Vector3(178, 8, 121), r: 12, stamp: 'Kedua Kopi', sub: 'Rakan vendor', game: 'soon', mg: 'Mini game', desc: GEN_DESC, at: [178, 126.6] });
  poi({ name: 'Tali Air Pasir Tumboh', kind: 'l', pos: new THREE.Vector3(146, 8, 104), r: 12, stamp: 'Tali Air', sub: 'Pancing · Joran Lama', game: 'fishspot', mg: 'Memancing di tali air', desc: 'Tali air tepi AH18, dekat SK Long Gafar. Air cetek dan dasar nampak. Sesuai untuk Joran Lama dan ikan kecil.', at: [146, 103.2] });
})();
// NPC walkers
const npcs = [];
for (let i = 0; i < 14; i++) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.55, .65, 1.9, 8), mat(['#E03E36', '#1FA5A0', '#FFC93C', '#8E5BD6', '#F7F1E3'][i % 5])); b.position.y = 1.4; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat(['#7A4A2E', '#C99A6E', '#E8B48A'][i % 3])); h.position.y = 2.75; g.add(h);
  if (i % 3 === 0) { const t = new THREE.Mesh(new THREE.ConeGeometry(.62, .9, 10), mat('#FFF3DC')); t.position.y = 3.25; g.add(t); }
  g.traverse(o => o.castShadow = true);
  const horiz = Math.random() < .5, line = horiz ? HZ[i % 4] + (i % 2 ? 6 : -6) : VX[i % 3] + (i % 2 ? 6 : -6);
  g.userData = { horiz, line, a: -40 + Math.random() * 120, sp: 1.6 + Math.random(), dir: Math.random() < .5 ? 1 : -1, ph: Math.random() * 6 };
  city.add(g); npcs.push(g);
}
// traffic police on patrol: generic uniform, no official insignia. They talk when the player walks past.
const COPS = [], copLabels = []; let copCool = 4;
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.6, .7, 1.9, 10), mat('#26427A')); b.position.y = 1.4; g.add(b);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(.66, .74, .8, 10), mat('#D8F23C')); v.position.y = 1.8; g.add(v);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat(['#C99A6E', '#7A4A2E', '#E8B48A'][i])); h.position.y = 2.75; g.add(h);
  const cp = new THREE.Mesh(new THREE.CylinderGeometry(.54, .56, .3, 10), mat('#F4F1E8')); cp.position.y = 3.15; g.add(cp);
  const br = new THREE.Mesh(new THREE.BoxGeometry(.6, .06, .35), mat('#1A1B3A')); br.position.set(0, 3.04, -.5); g.add(br);
  g.traverse(o => o.castShadow = true);
  const horiz = i !== 1, line = horiz ? HZ[i === 0 ? 1 : 2] + 6 : VX[1] + 6;
  g.userData = { horiz, line, a: -20 + i * 35, sp: 1.1 + i * .12, dir: i % 2 ? -1 : 1, ph: i * 2, cop: true };
  city.add(g); npcs.push(g); COPS.push(g);
}
const traffic = setupTraffic(cars, npcs, blockedFootprint);
let copsDressed = false;
function dressCops() { // upgrade the patrol and pedestrian cylinders to the chibi character models once the city is entered
  if (copsDressed) return; copsDressed = true; loadSedans(cars); loadPack('traffic').then(() => loadSedans(cars)).catch(() => {});
  const done = (g, slow) => ok => { if (ok) { const r = g.userData.rig; if (r.actions.Walk) r.actions.Walk.timeScale = slow; r.play('Walk', .1); } };
  // Police use the textured patrol model, with these chibi looks as loading fallbacks.
  const cops = [{ style: 'kn', cv: 'mc', head: 'none' }, { style: 'kn', cv: 'fa', head: 'topi_polis' }, { style: 'kn', cv: 'ma', head: 'topi_polis' }];
  COPS.forEach((g, i) => dressModel(g, Object.assign({ sex: i === 1 ? 'p' : 'l', vest: true, acc: 'none', skirt: null, tunic: null }, cops[i])).then(done(g, .8)));
  const pool = [['kn', 'fa'], ['kn', 'fb'], ['kn', 'fc'], ['kn', 'fd'], ['kn', 'fe'], ['kn', 'ff'], ['kn', 'ma'], ['kn', 'mb'], ['kn', 'md'], ['kn', 'me'], ['kn', 'mf'], ['kk', 'Rogue'], ['kk', 'Rogue_Hooded'], ['kk', 'Knight'], ['kk', 'Barbarian'], ['kk', 'Mage']];
  const hats = ['none', 'songkok', 'tudung', 'none', 'kopiah', 'jerami', 'none'];
  npcs.forEach((g, i) => { if (g.userData.cop) return; const [style, cv] = pool[(i * 5 + 3) % pool.length], fem = cv[0] === 'f';
    const head = style === 'kk' ? 'none' : (fem ? (i % 2 ? 'tudung' : 'none') : hats[i % hats.length]);
    dressModel(g, { style, cv, sex: fem ? 'p' : 'l', head: head === 'tudung' && !fem ? 'none' : head, hj: (i * 3 + 1) % 12, acc: 'none', skirt: null, tunic: null }).then(done(g, .8)); });
}
// grill smoke at KST
const smoke = [];
for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), new THREE.MeshStandardMaterial({ color: '#E3E1E8', transparent: true, opacity: .5, flatShading: true })); s.userData.t = i / 10; city.add(s); smoke.push(s); }
// mission target marker
const marker = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.6, 4), new THREE.MeshBasicMaterial({ color: '#FFC93C' })); marker.rotation.x = Math.PI; city.add(marker);

/* ----- player ----- */
const player = new THREE.Group();
/* ================= character look (wardrobe) ================= */
// Free items are always available. "rare" items unlock from quests, events or status (req).
const PAL = ['#1A1B3A', '#3B2417', '#6B4A2E', '#B5543A', '#C9B06B', '#8A8FA3', '#E03E36', '#1FA5A0', '#FFF3DC', '#8E5BD6'];
const SKINS = ['#F2D0B0', '#E8B48A', '#C99A6E', '#A9744F', '#7A4A2E', '#4E2F1E'];
const HAIRS = [{ id: 'pendek', n: 'Pendek' }, { id: 'tepi', n: 'Belah tepi' }, { id: 'kerinting', n: 'Kerinting' }, { id: 'botak', n: 'Botak' }, { id: 'tudung', n: 'Tudung bawal' }, { id: 'panjang', n: 'Rambut panjang' }, { id: 'ponytail', n: 'Ekor kuda' }, { id: 'sanggul', n: 'Sanggul' }];
const has = n => S.items.includes(n);
const TOPS = [
  { id: 'tee_merah', n: 'T-shirt merah', c: '#E03E36' }, { id: 'tee_biru', n: 'T-shirt biru', c: '#3A6FD8' }, { id: 'tee_hijau', n: 'T-shirt hijau', c: '#2E9D5B' },
  { id: 'tee_kuning', n: 'T-shirt kuning', c: '#F3C24E' }, { id: 'tee_putih', n: 'T-shirt putih', c: '#F4F1E8' }, { id: 'tee_hitam', n: 'T-shirt hitam', c: '#26272E' },
  { id: 'melayu', n: 'Baju Melayu', c: '#1FA5A0', trim: '#E8B13A', long: true }, { id: 'kurung', n: 'Baju Kurung', c: '#8E5BD6', trim: '#FFE6A3', long: true, hem: true },
  { id: 'jersi', n: 'Jersi bola', c: '#E03E36', trim: '#FFF7E6', stripe: true }, { id: 'kemeja', n: 'Kemeja kotak', c: '#B5543A', trim: '#1A1B3A', long: true },
  { id: 'batik', n: 'Kemeja batik', c: '#1F6E8C', trim: '#FFC93C', long: true }, { id: 'hoodie', n: 'Hoodie', c: '#5A5F7A', long: true },
  { id: 'jaket_perintis', n: 'Jaket Perintis', c: '#101711', trim: '#FFC93C', long: true, rare: true, hint: 'Untuk Perintis #001 hingga #100', req: () => PLAYER && PLAYER.title !== 'Pemain' },
  { id: 'kot_putih', n: 'Kot sukarelawan', c: '#F4F1E8', trim: '#1FA5A0', long: true, rare: true, hint: 'Hadiah Main quest 6 (HRPZ)', req: () => has('Kot sukarelawan') },
  { id: 'melayu_kenduri', n: 'Baju Melayu Kenduri', c: '#7A1F2B', trim: '#E8B13A', long: true, rare: true, hint: 'Hadiah Main quest 7 (Kenduri Besar)', req: () => has('Baju Melayu Kenduri') },
  { id: 'jersi_stadium', n: 'Jersi Emas Stadium', c: '#E8B13A', trim: '#7A1F2B', stripe: true, rare: true, hint: 'Hadiah acara Stadium (akan datang)', req: () => has('Jersi Emas Stadium') },
  { id: 'baju_wau', n: 'Baju Wau Hologram', c: '#FF7AD9', trim: '#7AE2FF', long: true, rare: true, hint: 'Hadiah Musim Wau (akan datang)', req: () => has('Baju Wau Hologram') },
];
const BOTTOMS = [
  { id: 'jeans', n: 'Jeans', c: '#2F4A8A' }, { id: 'hitam', n: 'Seluar hitam', c: '#1A1B3A' }, { id: 'khaki', n: 'Seluar khaki', c: '#B59A6A' }, { id: 'sukan', n: 'Seluar sukan', c: '#26272E' },
  { id: 'pelikat', n: 'Kain pelikat', c: '#1FA5A0', kind: 'skirt', trim: '#1A1B3A' }, { id: 'batik_kain', n: 'Kain batik', c: '#B5543A', kind: 'skirt', trim: '#FFC93C' }, { id: 'skirt', n: 'Skirt panjang', c: '#8E5BD6', kind: 'skirt' },
  { id: 'pelikat_bazar', n: 'Kain pelikat Bazar', c: '#7A1F2B', kind: 'skirt', trim: '#FFC93C', rare: true, hint: 'Hadiah Main quest 3 (Bazar Tok Guru)', req: () => has('Kain pelikat Bazar') },
  { id: 'songket', n: 'Kain songket', c: '#E8B13A', kind: 'skirt', trim: '#7A1F2B', rare: true, hint: 'Hadiah acara (akan datang)', req: () => has('Kain songket') },
];
const HEADS = [
  { id: 'none', n: 'Tiada', c: '#8A8FA3' }, { id: 'kopiah', n: 'Kopiah putih', c: '#F4F1E8' }, { id: 'songkok', n: 'Songkok hitam', c: '#1A1B3A' }, { id: 'topi', n: 'Topi besbol', c: '#E03E36' },
  { id: 'jerami', n: 'Topi jerami', c: '#F3C24E' }, { id: 'beanie', n: 'Beanie', c: '#5A5F7A' },
  { id: 'songkok_wau', n: 'Songkok corak wau', c: '#E8B13A', rare: true, hint: 'Hadiah Main quest 2 (Masjid Muhammadi)', req: () => has('Songkok corak wau') },
  { id: 'graduasi', n: 'Topi graduasi', c: '#1A1B3A', rare: true, hint: 'Hadiah Main quest 5 (UMK Pengkalan Chepa)', req: () => has('Topi graduasi') },
  { id: 'mahkota', n: 'Mahkota Wau Emas', c: '#FFC93C', rare: true, hint: 'Hadiah Pesta Wau (akan datang)', req: () => has('Mahkota Wau Emas') },
];
const ACCS = [
  { id: 'none', n: 'Tiada', c: '#8A8FA3' }, { id: 'cermin', n: 'Cermin mata', c: '#1A1B3A' }, { id: 'beg', n: 'Beg galas', c: '#B5543A' }, { id: 'kamera', n: 'Kamera', c: '#26272E' }, { id: 'selempang', n: 'Selempang', c: '#E03E36' },
  { id: 'beg_merayap', n: 'Beg Merayap', c: '#FFC93C', rare: true, hint: 'Hadiah Main quest 3 (Bazar Tok Guru)', req: () => S.bag },
  { id: 'lencana_lesen', n: 'Lencana Lesen', c: '#FFC93C', rare: true, hint: 'Lulus ujian lesen di JPJ', req: () => S.licence },
];
const byId = (arr, id) => arr.find(x => x.id === id) || arr[0];
const defaultLook = w => w === 'pelancong'
  ? { sex: 'l', skin: 1, hair: 'pendek', hc: 1, top: 'tee_hijau', bottom: 'khaki', head: 'jerami', acc: 'kamera' }
  : { sex: 'l', skin: 3, hair: 'pendek', hc: 0, top: 'tee_merah', bottom: 'jeans', head: 'none', acc: 'beg' };
function dressInto(g, LK) {
  while (g.children.length) g.remove(g.children[0]); g.userData.rig = null;
  const fem = LK.sex === 'p', skin = SKINS[LK.skin] || SKINS[2], top = byId(TOPS, LK.top), bot = byId(BOTTOMS, LK.bottom), hc = PAL[LK.hc] || PAL[0];
  const skirt = bot.kind === 'skirt', bw = fem ? 1.4 : 1.6, add = (geo, color, x, y, z, o) => { const me = new THREE.Mesh(geo, mat(color)); me.position.set(x, y, z); if (o) Object.assign(me.rotation, o); g.add(me); return me; };
  const lL = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.6, .6), mat(skirt ? skin : bot.c)), lR = lL.clone();
  lL.position.set(-.35, .8, 0); lR.position.set(.35, .8, 0); g.add(lL, lR); g.userData.legs = [lL, lR];
  add(new THREE.BoxGeometry(bw, 1.9, 1), top.c, 0, 2.5, 0);            // children[2] = body (walk bob)
  add(new THREE.SphereGeometry(.68, 14, 10), skin, 0, 3.95, 0);         // head
  // arms
  [-1, 1].forEach(sd => {
    const x = sd * (bw / 2 + .27);
    if (top.long) { add(new THREE.BoxGeometry(.5, 1.5, .55), top.c, x, 2.7, 0); add(new THREE.BoxGeometry(.42, .3, .48), skin, x, 1.8, 0); }
    else { add(new THREE.BoxGeometry(.5, .8, .55), top.c, x, 3.05, 0); add(new THREE.BoxGeometry(.42, .85, .48), skin, x, 2.22, 0); }
  });
  if (top.trim) {
    if (top.hem) add(new THREE.BoxGeometry(bw + .06, .22, 1.06), top.trim, 0, 1.66, 0);
    else if (top.stripe) add(new THREE.BoxGeometry(.4, 1.9, 1.06), top.trim, 0, 2.5, 0);
    else add(new THREE.CylinderGeometry(.5, .56, .22, 12), top.trim, 0, 3.5, 0);
  }
  if (skirt) { add(new THREE.CylinderGeometry(.92, 1.18, 1.4, 14), bot.c, 0, 1.05, 0); if (bot.trim) add(new THREE.CylinderGeometry(1.19, 1.19, .2, 14), bot.trim, 0, .42, 0); }
  // face
  add(new THREE.BoxGeometry(.2, .2, .3), skin, 0, 3.95, -.7);
  [-.24, .24].forEach(x => add(new THREE.BoxGeometry(.14, .14, .1), '#1A1B3A', x, 4.05, -.64));
  if (fem) add(new THREE.BoxGeometry(.22, .06, .1), '#B5543A', 0, 3.72, -.66);
  // hair
  const cap = (r = .72, t = Math.PI / 2.1) => { const me = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, t), mat(hc)); me.position.y = 4.0; g.add(me); return me; };
  switch (LK.hair) {
    case 'botak': break;
    case 'tepi': cap(); add(new THREE.BoxGeometry(.95, .18, .3), hc, -.12, 4.45, -.52, { z: .25 }); break;
    case 'kerinting': for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(new THREE.SphereGeometry(.28, 8, 6), hc, Math.cos(a) * .5, 4.45 + (i % 2) * .08, Math.sin(a) * .5); } add(new THREE.SphereGeometry(.34, 8, 6), hc, 0, 4.62, 0); break;
    case 'tudung': add(new THREE.SphereGeometry(.8, 14, 10), hc, 0, 4.0, .2); add(new THREE.BoxGeometry(1.55, 1.3, .75), hc, 0, 3.25, .28); break;
    case 'panjang': cap(); add(new THREE.BoxGeometry(1.05, 1.9, .35), hc, 0, 3.45, .58); break;
    case 'ponytail': cap(); add(new THREE.SphereGeometry(.3, 8, 6), hc, 0, 4.15, .8); add(new THREE.BoxGeometry(.3, 1.0, .3), hc, 0, 3.6, .95); break;
    case 'sanggul': cap(); add(new THREE.SphereGeometry(.4, 10, 8), hc, 0, 4.75, .1); break;
    default: cap();
  }
  // head wear
  switch (LK.head) {
    case 'kopiah': add(new THREE.CylinderGeometry(.55, .6, .4, 14), '#F4F1E8', 0, 4.55, 0); break;
    case 'songkok': add(new THREE.CylinderGeometry(.52, .58, .55, 14), '#1A1B3A', 0, 4.6, 0); break;
    case 'songkok_wau': add(new THREE.CylinderGeometry(.52, .58, .55, 14), '#1A1B3A', 0, 4.6, 0); add(new THREE.CylinderGeometry(.6, .6, .16, 14), '#E8B13A', 0, 4.5, 0); add(new THREE.BoxGeometry(.3, .3, .1), '#E03E36', 0, 4.65, -.55, { z: Math.PI / 4 }); break;
    case 'topi': { const hh = new THREE.Mesh(new THREE.SphereGeometry(.75, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#E03E36')); hh.position.y = 4.05; g.add(hh); add(new THREE.BoxGeometry(.9, .08, .7), '#B5251E', 0, 4.2, -.85); break; }
    case 'jerami': add(new THREE.CylinderGeometry(1.1, 1.1, .12, 16), '#F3C24E', 0, 4.45, 0); add(new THREE.CylinderGeometry(.6, .66, .5, 16), '#F3C24E', 0, 4.7, 0); add(new THREE.CylinderGeometry(.67, .67, .14, 16), '#E03E36', 0, 4.55, 0); break;
    case 'beanie': { const hh = new THREE.Mesh(new THREE.SphereGeometry(.76, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#5A5F7A')); hh.position.y = 4.05; g.add(hh); break; }
    case 'graduasi': add(new THREE.CylinderGeometry(.58, .62, .35, 12), '#1A1B3A', 0, 4.55, 0); add(new THREE.BoxGeometry(1.7, .12, 1.7), '#1A1B3A', 0, 4.8, 0); add(new THREE.BoxGeometry(.08, .55, .08), '#FFC93C', .7, 4.5, 0); break;
    case 'mahkota': add(new THREE.CylinderGeometry(.62, .7, .4, 12), '#FFC93C', 0, 4.7, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(new THREE.ConeGeometry(.14, .4, 5), '#FFC93C', Math.cos(a) * .6, 5.05, Math.sin(a) * .6); } break;
  }
  // accessory
  switch (LK.acc) {
    case 'cermin': [-.28, .28].forEach(x => add(new THREE.BoxGeometry(.4, .3, .08), '#1A1B3A', x, 4.05, -.7)); add(new THREE.BoxGeometry(.2, .05, .06), '#1A1B3A', 0, 4.08, -.7); break;
    case 'beg': add(new THREE.BoxGeometry(1.3, 1.1, .5), '#B5543A', 0, 2.6, .85); break;
    case 'beg_merayap': add(new THREE.BoxGeometry(1.4, 1.25, .55), '#FFC93C', 0, 2.6, .88); add(new THREE.BoxGeometry(1.42, .4, .6), '#E03E36', 0, 3.1, .88); break;
    case 'kamera': add(new THREE.BoxGeometry(.55, .38, .3), '#26272E', .6, 2.25, -.62); add(new THREE.BoxGeometry(.12, 1.6, .06), '#26272E', .3, 2.9, -.54, { z: -.35 }); break;
    case 'selempang': add(new THREE.BoxGeometry(.28, 2.3, 1.08), '#E03E36', 0, 2.5, 0, { z: .62 }); break;
    case 'lencana_lesen': add(new THREE.BoxGeometry(.36, .36, .1), '#FFC93C', -.5, 3.1, -.53); break;
  }
  g.traverse(o => { o.castShadow = true; });
}
/* ---- chibi CC0 characters (see chibi.js) with the box hero as a quick fallback ---- */
async function dressModel(g, look, danial = false) {
  const tok = (g.userData.tok = (g.userData.tok || 0) + 1);
  try {
    const c = await (danial ? CB.buildDanial() : g.userData.cop ? CB.buildPolice().catch(() => CB.buildChibi(look)) : CB.buildChibi(look));
    if (g.userData.tok !== tok) { CB.disposeChar(c); return false; }
    CB.disposeChar(g.userData.model);
    while (g.children.length) g.remove(g.children[0]);
    const mg = new THREE.Group(); c.root.rotation.y = Math.PI; mg.add(c.root); mg.scale.setScalar(CB.CHIBI_SCALE[danial ? 'kk' : look.style]); g.add(mg);
    g.userData.rig = c.rig; g.userData.legs = null; g.userData.model = c; return true;
  } catch (e) { console.warn('[merayap] character model failed, keeping the fallback', e); return false; }
}
function newLook(sex, watak) {
  return { sex, skin: -1, hc: -1, tc: -1, lc: -1, hj: -1, head: watak === 'pelancong' ? 'jerami' : 'none', acc: watak === 'pelancong' ? 'kamera' : 'beg', skirt: null, tunic: null, style: 'kk', cv: CB.defaultVariant('kk', sex) };
}
// Watak Khas: unlocked by finishing every main quest (Kenduri Besar). Single place to change the achievement.
const spUnlocked = () => S.mission >= MAIN_N || !!S.flags.ending;
function ensureLook() { // older saves (realistic style, separate parts) are moved to the chibi look; headwear and accessory are kept
  const o = S.look;
  if (!o || (o.style !== 'kn' && o.style !== 'kk' && !(o.style === 'sp' && spUnlocked()))) {
    S.look = newLook(o && o.sex || 'l', S.watak);
    if (o) { if (o.head && CH.HEADWEAR[o.head]) S.look.head = o.head; if (o.acc && CH.ACCESSORIES[o.acc]) S.look.acc = o.acc; if (o.tunic && CH.TUNICS[o.tunic]) S.look.tunic = o.tunic; if (o.skirt && CH.KAIN[o.skirt]) S.look.skirt = o.skirt; }
  }
  return S.look;
}
function buildPlayer() { applyBatik(); ensureLook(); dressInto(player, defaultLook(S.watak)); dressModel(player, S.look, isDanial()); }

// wardrobe screen: its own little scene, shown before the first arrival and from the bag
const lookScene = new THREE.Scene(); lookScene.background = new THREE.Color('#2B1650');
lookScene.add(new THREE.HemisphereLight('#FFE9D0', '#4A2A7A', .9 * Math.PI));
const lkSun = new THREE.DirectionalLight('#FFFFFF', 1.4 * Math.PI); lkSun.position.set(-6, 10, 8); lookScene.add(lkSun);
const lkRim = new THREE.DirectionalLight('#7AE2FF', .8 * Math.PI); lkRim.position.set(6, 4, -6); lookScene.add(lkRim);
const lkPed = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, .35, 24), mat('#3A2A66')); lkPed.position.y = -.18; lookScene.add(lkPed);
const lkGroup = new THREE.Group(); lookScene.add(lkGroup);
const lookCam = new THREE.PerspectiveCamera(30, 1, .1, 100);
let LK = null, lkTab = 'gaya', lkRot = .5, lkDrag = null, lkReturn = 'arrive', lkPrevMode = 'title', lkItems = {};
const LKT = [['gaya', 'Rupa'], ['kulit', 'Kulit'], ['rambut', 'Rambut'], ['baju', 'Baju'], ['seluar', 'Seluar'], ['kepala', 'Kepala'], ['acc', 'Aksesori']];
const styleItems = () => Object.entries(CB.STYLES).map(([id, n]) => id === 'sp' ? { field: 'style', id, n, rare: true, hint: 'Habiskan semua Main quest (Kenduri Besar) untuk buka Watak Khas', req: spUnlocked } : { field: 'style', id, n });
const variantItems = () => CB.VARIANTS[LK.style].filter(v => !v[2] || v[2] === LK.sex).map(([id], i) => ({ field: 'cv', id, n: 'Rupa ' + (i + 1) }));
function renderLook(dt) {
  if (!lkDrag) lkRot += dt * .5;
  lkGroup.rotation.y = lkRot; if (lkGroup.userData.rig) lkGroup.userData.rig.mixer.update(dt);
  const land = W > H * 1.2;
  if (isDanial()) {
    const panel = $('look').firstElementChild;
    const previewW = land ? W - panel.offsetWidth : W;
    const previewH = land ? H : H - panel.offsetHeight;
    lookCam.fov = 33;
    lookCam.aspect = W / H;
    const fit = Math.max(6.3 * H / Math.max(1, previewH), 4.1 * H / Math.max(1, previewW));
    const distance = fit / (2 * Math.tan(THREE.MathUtils.degToRad(lookCam.fov / 2)));
    lookCam.position.set(0, 2.5 + distance * .17, distance);
    lookCam.lookAt(0, 2.5, 0);
    lookCam.setViewOffset(W, H, land ? panel.offsetWidth / 2 : 0, land ? 0 : panel.offsetHeight / 2, W, H);
    renderer.render(lookScene, lookCam);
    return;
  }
  // fit the whole figure (feet to hat) into the part of the screen the settings panel leaves free, so the body is never hidden behind it
  const panel = $('look').querySelector('.lk-panel'), pw = panel ? panel.offsetWidth : 0, ph = panel ? panel.offsetHeight : 0;
  const previewW = land ? Math.max(1, W - pw) : W, previewH = land ? H : Math.max(1, H - ph);
  lookCam.fov = 32; lookCam.aspect = W / H;
  const FIG_H = 5.6, FIG_W = 5.2, tanH = Math.tan(THREE.MathUtils.degToRad(lookCam.fov / 2));
  const distance = Math.max(FIG_H * H / previewH, FIG_W * H / previewW) / (2 * tanH);
  lookCam.position.set(0, 2.2 + distance * .1, distance); lookCam.lookAt(0, 2.2, 0);
  lookCam.setViewOffset(W, H, land ? pw / 2 : 0, land ? 0 : ph / 2, W, H); lookCam.updateProjectionMatrix();
  renderer.render(lookScene, lookCam);
}
const tunicItems = () => Object.entries(CH.TUNICS).map(([id, t]) => ({ field: 'tunic', id, n: t.n, c: t.color, rare: !!t.rare, hint: t.hint, price: t.price, item: t.item, req: t.rare ? (t.perintis ? () => PLAYER && PLAYER.title !== 'Pemain' : () => has(t.item)) : null }));
const kainItems = () => Object.entries(CH.KAIN).map(([id, k]) => ({ field: 'skirt', id, n: k.n, c: k.color, rare: !!k.rare, hint: k.hint, price: k.price, item: k.item, req: k.rare ? () => has(k.item) : null }));
const headItems = () => Object.entries(CH.HEADWEAR).map(([id, h]) => ({ field: 'head', id, n: h.n, rare: !!h.rare, hint: h.hint, req: h.rare ? () => has(h.item) : null }));
const accItems = () => Object.entries(CH.ACCESSORIES).map(([id, a]) => ({ field: 'acc', id, n: a.n, rare: !!a.rare, hint: a.hint, req: a.bag ? () => S.bag : a.licence ? () => S.licence : null }));
function lkActive(it) {
  if (it.field === 'style') return LK.style === it.id; if (it.field === 'cv') return LK.cv === it.id;
  if (it.field === 'tunic') return LK.tunic === it.id; if (it.field === 'skirt') return LK.skirt === it.id; return LK[it.field] === it.id || (it.id === 'none' && !LK[it.field]);
}
function renderLookUI() {
  const founder = isDanial();
  $('look').classList.toggle('lk-founder', founder);
  for (const id of ['lkSex', 'lkTabs', 'lkRand']) $(id).style.display = founder ? 'none' : '';
  $('lkName').readOnly = founder;
  if (founder) {
    $('lkName').value = 'Danial';
    $('lkGrid').textContent = 'Avatar khas Pengasas #001';
    return;
  }
  $('lkSex').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.sex === LK.sex));
  $('lkTabs').innerHTML = LKT.map(([k, n]) => `<button data-t="${k}" class="${k === lkTab ? 'on' : ''}">${n}</button>`).join('');
  lkItems = {};
  const sw = (list, cur, key, asal) => `<div class="sws">${asal ? `<button class="sw asal ${cur < 0 ? 'on' : ''}" data-k="${key}" data-i="-1" aria-label="Warna asal">A</button>` : ''}${list.map((c, i) => `<button class="sw ${i === cur ? 'on' : ''}" data-k="${key}" data-i="${i}" style="background:${c}" aria-label="Warna ${i + 1}"></button>`).join('')}</div>`;
  const chips = arr => arr.map(it => { const ok = !it.req || it.req(); lkItems[it.field + ':' + it.id] = it; return `<button class="ch ${lkActive(it) ? 'on' : ''} ${ok ? '' : 'lock'}" data-f="${it.field}" data-id="${it.id}">${it.c ? `<i style="background:${it.c}"></i>` : ''}<b>${it.n}</b>${it.rare ? `<em>${ok ? 'RARE' : it.price ? '&#128274; ' + it.price + ' P' : '&#128274; RARE'}</em>` : ''}</button>`; }).join('');
  let h = '';
  if (lkTab === 'gaya') h = `<h4>Gaya</h4>${chips(styleItems())}<h4>Bentuk badan & rambut asal</h4>${chips(variantItems())}<div class="small" style="text-align:left">Lepas tu tukar warna kulit, rambut, baju dan seluar supaya jadi rupa kau sendiri.</div>`;
  else if (lkTab === 'kulit') h = `<h4>Warna kulit</h4>${sw(CH.SKINS, LK.skin, 'skin', true)}`;
  else if (lkTab === 'rambut') h = `<h4>Warna rambut</h4>${sw(CH.HAIRC, LK.hc, 'hc', true)}`;
  else if (lkTab === 'baju') h = `<h4>Tradisi & khas</h4>${chips(tunicItems())}<h4>Warna baju</h4>${sw(CH.CLOTH, LK.tc, 'tc', true)}`;
  else if (lkTab === 'seluar') h = `<h4>Warna seluar</h4>${sw(CH.CLOTH, LK.lc, 'lc', true)}<h4>Kain</h4>${chips(kainItems())}`;
  else if (lkTab === 'kepala') h = `<h4>Penutup kepala</h4>${chips(headItems())}${LK.head === 'tudung' ? `<h4>Warna tudung</h4>${sw(CH.CLOTH, LK.hj, 'hj')}` : ''}`;
  else h = `<h4>Aksesori</h4>${chips(accItems())}`;
  $('lkGrid').innerHTML = h; $('lkGrid').scrollTop = 0;
}
function lkApply() {
  renderLookUI(); $('lkBusy').hidden = false;
  dressModel(lkGroup, LK, isDanial()).then(ok => { $('lkBusy').hidden = true; if (!ok && !lkGroup.children.length) dressInto(lkGroup, defaultLook(S.watak)); });
}
function openLook(ret) {
  $('lkName').value = S.nick || ''; lkReturn = ret; lkPrevMode = mode; LK = Object.assign({}, ensureLook()); lkTab = 'gaya';
  mode = 'look'; $('app').classList.add('looking'); $('look').hidden = false; lkApply();
}
$('lkSex').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.dataset.sex === LK.sex) return; LK.sex = b.dataset.sex;
  LK.tunic = null; LK.skirt = null; LK.cv = CB.defaultVariant(LK.style, LK.sex); lkApply();
};
$('lkTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; lkTab = b.dataset.t; renderLookUI(); };
$('lkGrid').onclick = e => {
  const sb = e.target.closest('.sw'); if (sb) { LK[sb.dataset.k] = +sb.dataset.i; lkApply(); return; }
  const cb = e.target.closest('.ch'); if (!cb) return;
  const it = lkItems[cb.dataset.f + ':' + cb.dataset.id]; if (!it) return;
  if (it.req && !it.req()) {
    if (it.price) {
      if (S.kupang < it.price) { toast(T_('Pitis tak cukup') + ': ' + it.price + ' Pitis', 3.5); return; }
      if (!confirm(T_('Beli') + ' ' + it.n + ' ' + it.price + ' Pitis?')) return;
      S.kupang -= it.price; if (!S.items.includes(it.item)) S.items.push(it.item); save(); updateHUD(); sfx.coin(); toast(it.n + ' ' + T_('dah jadi milik kau'), 3); renderLookUI(); return;
    }
    toast('Rare: ' + it.hint); return;
  }
  const f = it.field, v = it.id;
  if (f === 'style') { LK.style = v; LK.cv = CB.defaultVariant(v, LK.sex); LK.tunic = null; LK.skirt = null; lkApply(); return; }
  if (f === 'tunic') { LK.tunic = v; LK.tc = -1; } else if (f === 'skirt') LK.skirt = v;
  else LK[f] = v === 'none' ? (f === 'head' ? 'none' : 'none') : v;
  lkApply();
};
$('lkRand').onclick = () => {
  const r = a => a[Math.floor(Math.random() * a.length)], free = a => a.filter(x => !x.req || x.req());
  LK.style = r(['kn', 'kk']); LK.cv = r(variantItems()).id;
  LK.tunic = Math.random() < .3 ? r(free(tunicItems())).id : null; LK.skirt = Math.random() < .2 ? r(free(kainItems())).id : null;
  LK.skin = Math.floor(Math.random() * CH.SKINS.length); LK.hc = Math.floor(Math.random() * CH.HAIRC.length); LK.lc = Math.floor(Math.random() * CH.CLOTH.length);
  LK.tc = Math.floor(Math.random() * CH.CLOTH.length);
  LK.head = r(free(headItems())).id; LK.hj = Math.floor(Math.random() * CH.CLOTH.length); LK.acc = r(free(accItems())).id; lkApply();
};
$('lkDone').onclick = () => {
  if (!isDanial()) S.nick = ($('lkName').value || '').trim().slice(0, 16) || null; S.look = LK; save(); $('look').hidden = true; $('app').classList.remove('looking'); mode = lkPrevMode;
  if (lkReturn === 'arrive') showArrival(); else { buildPlayer(); toast('Rupa baru disimpan'); }
};
$('look').addEventListener('pointerdown', e => { if (e.target.closest('.lk-panel')) return; lkDrag = { x: e.clientX, r: lkRot }; });
window.addEventListener('pointermove', e => { if (lkDrag) lkRot = lkDrag.r + (e.clientX - lkDrag.x) * .012; });
window.addEventListener('pointerup', () => { lkDrag = null; });
city.add(player);
// other online players (see online.js); the toast tells the player once per session that they are not alone
let toldOnline = false;
const online = createOnline({
  scene: city,
  dress: (g, look) => { dressInto(g, defaultLook('perantau')); dressModel(g, look, false); },
  makeLabel: () => makeLabel('', 'a'),
  place: (el, p) => placeLabel(el, p, cityCam, 90),
  getMe: () => ({ nick: S.nick || (PLAYER ? '#' + PLAYER.player_no : 'Pemain'), look: S.look, tag: PLAYER && PLAYER.title !== 'Pemain' ? PLAYER.title : '' }),
  getPose: () => drv ? { x: drv.x, z: drv.z, a: drv.a, car: 1 } : { x: player.position.x, z: player.position.z, a: player.rotation.y, car: 0 },
  t: T_, onEmote: () => sfx.emote(),
  onCount: n => { if (n > 0 && !toldOnline) { toldOnline = true; toast(n === 1 ? T_('1 pemain lain sedang online') : n + ' ' + T_('pemain lain sedang online'), 3.5); } },
});
const emoBtn = $('emoBtn'), emoPanel = $('emoPanel'); let emoShown = false;
emoPanel.innerHTML = `<div class="cap">${T_('Ketik untuk beritahu pemain berhampiran')}</div>` + Object.keys(EMOTES).map(k => `<button data-k="${k}">${EMOTES[k]}</button>`).join('');
emoBtn.onclick = () => { emoPanel.hidden = !emoPanel.hidden; sfx.click(); };
emoPanel.onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; if (online.emote(b.dataset.k)) { sfx.emote(); buzz(10); emoPanel.hidden = true; } };
function syncEmo(show) { if (show === emoShown) return; emoShown = show; emoBtn.hidden = !show; if (!show) emoPanel.hidden = true; }

let onlineOn = false;
const playerRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 28), new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .8 }));
playerRing.rotation.x = -Math.PI / 2; city.add(playerRing);

const cityLabels = POIS.map(p => ({ p, el: makeLabel(p.name, p.kind, p.sub) }));
COPS.forEach(c => { const el = makeLabel('Polis Trafik', 'a'); el.style.display = 'none'; copLabels.push({ el, g: c }); });
cityLabels.forEach(l => l.el.style.display = 'none');
stateLabels.forEach(l => l.el.style.display = 'none');

/* ================= game flow ================= */
let mode = 'title'; // title | state | city | ui
let zoom = 1;
const REGION_BOUNDS = { x0: Math.min(KB_BOUNDS.x0,TUMPAT_BOUNDS.x0), x1: Math.max(KB_BOUNDS.x1,TUMPAT_BOUNDS.x1), z0: Math.min(KB_BOUNDS.z0,TUMPAT_BOUNDS.z0), z1: Math.max(KB_BOUNDS.z1,TUMPAT_BOUNDS.z1) };
const canCityZoom = () => mode === 'city' && !drv && !nsc && !(welcome && !welcome.loading && welcome.phase !== 'leave');
const cityOverview = () => canCityZoom() && zoom > CITY_STREET_MAX;
function setCityZoom(n) { zoom = clampZoom(n); if (cityOverview()) { joyId = null; jdx = jdy = 0; joy.hidden = true; } }
function toggleCityOverview() { if (!canCityZoom()) return; setCityZoom(cityOverview() ? 1 : CITY_ZOOM_MAX); sfx.click(); }
const MISSIONS = [
  { k: 'Misi pertama', t: 'Cari Pok Su di tepi sungai: dia nak buat kenduri', target: 'Ikan Bakar Pok Su' },
  { k: 'Main quest 1', t: 'Kenduri: cari sayur dan rempah dengan Mek Nab, Pasar Siti Khadijah', target: 'Pasar Siti Khadijah', reward: { item: 'Peta lipat KB', kupang: 100 } },
  { k: 'Main quest 2', t: 'Kenduri: gotong-royong dan tikar di Masjid Muhammadi', target: 'Masjid Muhammadi', reward: { item: 'Songkok corak wau', kupang: 100 } },
  { k: 'Main quest 3', t: 'Kenduri: hidupkan Bazar Tok Guru (dapat Beg Merayap)', target: 'Bazar Tok Guru', reward: { bag: true, item: 'Kain pelikat Bazar', kupang: 150 } },
  { k: 'Main quest 4', t: 'Kenduri: ambil lesen di JPJ untuk bawa van', target: 'JPJ Kota Bharu', done: () => S.licence, reward: { item: 'Lencana Lesen', kupang: 150 } },
  { k: 'Main quest 5', t: 'Kenduri: ajak sukarelawan di UMK Pengkalan Chepa', target: 'UMK Pengkalan Chepa', done: () => S.flags.umk, reward: { item: 'Topi graduasi', kupang: 150 } },
  { k: 'Main quest 6', t: 'Misi ambulans di HRPZ', target: 'HRPZ', done: () => S.flags.hrpz, reward: { item: 'Kot sukarelawan', kupang: 150 } },
  { k: 'Main quest 7', t: 'Kenduri Besar di Wakaf Che Yeh (malam sahaja, buka 6 petang)', target: 'Wakaf Che Yeh', reward: { item: 'Baju Melayu Kenduri', kupang: 300 } },
  { k: 'Bebas', t: 'Merayap bebas dan kumpul cop. Jambatan ke Tumpat masih rosak, cerita bersambung nanti', target: null },
];
// Story quest tasks. Each quest plays differently: pick the right items (1), chase drifting leaves (2), a timed dash (3), carry trays to tables (7).
const TASKS = {
  1: { mini: 'pasar', mode: 'pick', label: 'Beli barang dapur di pasar', need: { sayur: 2, rempah: 2 }, decoys: 3, hint: 'Ikut senarai Mek Nab, duit terhad. Berjalan di pasar, periksa barang, tawar harga, bayar di Kaunter.' },
  2: { mini: 'sapu', mode: 'chase', n: 5, label: 'Sapu daun yang berterbangan', hint: 'Sapu DAUN ke tong hijau dalam 3 pusingan. Sampah seret ke tong SAMPAH. Angin akan meniup daun.' },
  3: { mini: 'litar', mode: 'timed', n: 3, limit: 45, label: 'Hidupkan lampu gerai', hint: 'Sambung wayar dari kuasa ke lampu gerai. Buntu? Tekan Hint, tetapi bonus hilang.' },
  7: { mini: 'talam', mode: 'deliver', n: 6, label: 'Hidang talam kenduri', hint: 'Ambil talam (merah), hantar ke meja (putih) sebelum sejuk. Tetamu tak sabar!' },
};
const TCOL = { sayur: '#43A047', rempah: '#D8432E', decoy: '#8C8C94', leaf: '#C98A2B', light: '#FFC93C', tray: '#E03E36', table: '#FFFFFF' };
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
let task = null; // { index, mode, objs, got, mistakes, t, ... }
const taskGeo = new THREE.BoxGeometry(.8, .8, .8), taskRing = new THREE.RingGeometry(.9, 1.2, 24);
function clearTask() { if (task) task.objs.forEach(o => city.remove(o.g)); task = null; updateHUD(); }
function taskSpot(place, taken, r0 = 3.5, r1 = 10.5) {
  for (let tries = 0; tries < 300; tries++) {
    const a = Math.random() * Math.PI * 2, r = r0 + Math.random() * (r1 - r0), x = place.at[0] + Math.cos(a) * r, z = place.at[1] + Math.sin(a) * r;
    if (blockedFootprint(x, z, .9, .9) || taken.some(q => Math.hypot(q.x - x, q.z - z) < 3)) continue;
    return [x, z];
  }
  return [place.at[0] + 3, place.at[1]];
}
function taskMark(type, x, z, square) {
  const g = new THREE.Group(), m = new THREE.Mesh(taskGeo, new THREE.MeshBasicMaterial({ color: TCOL[type] })); m.position.y = 1.4; if (square) m.scale.set(1.8, .5, 1.8); g.add(m);
  const ring = new THREE.Mesh(taskRing, new THREE.MeshBasicMaterial({ color: type === 'table' ? '#4ADE80' : '#FFFFFF', transparent: true, opacity: .75, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .12; g.add(ring);
  g.position.set(x, 0, z); city.add(g); return { g, m, x, z, type, vx: 0, vz: 0, tt: 0 };
}
function taskAdd(type, square) { const [x, z] = taskSpot(task.place, task.objs); const o = taskMark(type, x, z, square); task.objs.push(o); return o; }
function startTask(index, place) {
  const T = TASKS[index]; if (!T) return false;
  if (task && task.index === index) { toast(T.hint, 4); return true; }
  if (T.mini) {
    clearTask(); $('coach').hidden = true; mode = 'ui'; joy.hidden = true; joyId = null;
    playMini(T.mini, { look: S.look, danial: isDanial(), help: { mek: S.flags.ch1 === 'bantu', pak: S.flags.ch2 === 'bantu', kak: S.flags.ch3 === 'bantu' } }).then(r => { mode = 'city'; if (r.win && S.mission === index) finishQuest(index, r.bonus); });
    return true;
  }
  clearTask();
  task = { index, mode: T.mode, place, objs: [], got: 0, got2: { sayur: 0, rempah: 0 }, mistakes: 0, t: 0, carry: false, dl: 0, hudT: 0 };
  if (T.mode === 'pick') { for (let i = 0; i < T.need.sayur; i++) taskAdd('sayur'); for (let i = 0; i < T.need.rempah; i++) taskAdd('rempah'); for (let i = 0; i < T.decoys; i++) taskAdd('decoy'); }
  else if (T.mode === 'chase') for (let i = 0; i < T.n; i++) taskAdd('leaf');
  else if (T.mode === 'timed') for (let i = 0; i < T.n; i++) taskAdd('light');
  else if (T.mode === 'deliver') taskAdd('tray');
  sfx.click(); buzz(15); toast(T.hint, 5); updateHUD(); return true;
}
function taskText() {
  const T = TASKS[task.index];
  if (T.mode === 'pick') return T_('Sayur') + ' ' + task.got2.sayur + '/' + T.need.sayur + ' · ' + T_('Rempah') + ' ' + task.got2.rempah + '/' + T.need.rempah;
  if (T.mode === 'chase') return T_('Daun') + ' ' + task.got + '/' + T.n;
  if (T.mode === 'timed') return T_('Lampu') + ' ' + task.got + '/' + T.n + ' · ' + Math.max(0, Math.ceil(T.limit - task.t)) + 's';
  return task.carry ? T_('Bawa talam ke meja') + ' · ' + Math.max(0, Math.ceil(task.dl)) + 's' : T_('Talam') + ' ' + task.got + '/' + T.n;
}
function taskFinish() {
  const idx = task.index, T = TASKS[idx]; let bonus = 0;
  if (T.mode === 'pick' && !task.mistakes) bonus = 40;
  else if (T.mode === 'chase' && task.t < 40) bonus = 30;
  else if (T.mode === 'timed' && task.t <= T.limit) bonus = 40;
  else if (T.mode === 'deliver' && task.mistakes <= 1) bonus = 60;
  task.objs.forEach(o => city.remove(o.g)); task = null;
  finishQuest(idx, bonus);
}
function finishQuest(idx, bonus) {
  if (bonus) { S.kupang += bonus; save(); updateHUD(); }
  setTimeout(() => {
    if (S.mission !== idx) return;
    completeMission(MISSIONS[idx]);
    if (bonus) setTimeout(() => toast(T_('Bonus') + ' +' + bonus + ' Pitis', 3), 400);
    if (CHOICES[idx] && !S.flags['ch' + idx]) {
      if (idx === 1) setTimeout(() => showChoice(idx), 1600); // the one real choice: it changes the Kenduri Besar bonus
      else { S.kupang += 60; S.flags['ch' + idx] = 'upah'; save(); updateHUD(); setTimeout(() => toast(T_('Upah') + ' +60 Pitis', 3), 900); }
    }
  }, 0);
}
function taskHit(o) {
  const T = TASKS[task.index];
  city.remove(o.g); task.objs.splice(task.objs.indexOf(o), 1);
  if (T.mode === 'pick') {
    if (o.type === 'decoy') { task.mistakes++; sfx.back(); buzz([60, 40, 60]); toast('Bukan itu! Mek Nab tak minta barang kelabu.', 2.4); return; }
    task.got2[o.type]++; sfx.coin(); buzz(22);
    if (task.got2.sayur >= T.need.sayur && task.got2.rempah >= T.need.rempah) { taskFinish(); return; }
  } else if (T.mode === 'deliver') {
    if (o.type === 'tray') { task.carry = true; task.dl = 25; taskAdd('table', true); sfx.click(); buzz(25); toast('Bawa ke meja putih sebelum sejuk!', 2.2); }
    else { task.carry = false; task.got++; sfx.coin(); buzz(22); if (task.got >= T.n) { taskFinish(); return; } taskAdd('tray'); }
  } else {
    task.got++; sfx.coin(); buzz(task.got >= T.n ? [40, 50, 80] : 22);
    if (task.got >= T.n) { taskFinish(); return; }
  }
  updateHUD();
}
function taskTick(dt) {
  if (!task) return;
  if (S.mission !== task.index) { clearTask(); return; }
  if (mode !== 'city') return;
  const T = TASKS[task.index]; task.t += dt;
  if ((task.hudT -= dt) <= 0) { task.hudT = .5; updateHUD(); }
  if (T.mode === 'deliver' && task.carry && (task.dl -= dt) <= 0) {
    task.carry = false; task.mistakes++; task.objs.filter(o => o.type === 'table').forEach(o => { city.remove(o.g); task.objs.splice(task.objs.indexOf(o), 1); });
    taskAdd('tray'); sfx.back(); buzz([60, 40, 60]); toast('Talam dah sejuk! Ambil yang baru.', 2.5);
  }
  const px = player.position.x, pz = player.position.z, cx = task.place.at[0], cz = task.place.at[1];
  for (const o of task.objs.slice()) {
    o.m.rotation.y += dt * 2; o.m.position.y = 1.4 + Math.sin(time * 3 + o.x) * .25;
    if (T.mode === 'chase') {
      if ((o.tt -= dt) <= 0) { const a = Math.random() * Math.PI * 2; o.vx = Math.cos(a) * 1.7; o.vz = Math.sin(a) * 1.7; o.tt = 1.2 + Math.random() * 1.6; }
      const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt;
      if (!blockedFootprint(nx, nz, .7, .7) && Math.hypot(nx - cx, nz - cz) < 12) { o.x = nx; o.z = nz; o.g.position.set(nx, 0, nz); } else o.tt = 0;
    }
    if (Math.hypot(px - o.x, pz - o.z) < 1.9) { if (T.mode === 'deliver' && o.type === 'tray' && task.carry) continue; if (T.mode === 'deliver' && o.type === 'table' && !task.carry) continue; taskHit(o); if (!task) return; break; }
  }
}
// After the first three quests the NPC offers a choice. It changes the reward and how lively the final kenduri is.
const CHOICES = {
  1: { who: 'Mek Nab', say: 'Terima kasih, nak! Mek Nab nak balas budi. Kau nak upah sikit, atau Mek Nab sedekah rempah ratus untuk kenduri nanti?', a: 'Ambil upah 60 Pitis', b: 'Rempah ratus untuk kenduri', done: 'Rempah ratus Mek Nab akan sedapkan lauk kenduri nanti.' },
  2: { who: 'Pak Leh', say: 'Alhamdulillah, bersih laman ni. Kau nak berehat dulu, atau tolong Pak Leh bentang tikar untuk kenduri sekali?', a: 'Berehat, ambil 60 Pitis', b: 'Bentang tikar untuk kenduri', done: 'Tikar dah siap dibentang. Tetamu kenduri akan selesa nanti.' },
  3: { who: 'Kak Yah', say: 'Cantik, gerai dah terang! Kau nak ambil upah, atau pasang lampu hiasan sekali untuk malam kenduri?', a: 'Ambil upah 60 Pitis', b: 'Pasang lampu hiasan', done: 'Lampu hiasan siap. Malam kenduri nanti mesti meriah.' },
};
function showChoice(idx) {
  const C = CHOICES[idx], el = $('talk'); mode = 'ui'; joy.hidden = true; joyId = null; el.hidden = false;
  el.innerHTML = `<div class="eyebrow">${C.who}</div><div class="tag" style="font-size:24px;max-width:520px">${C.say}</div><div class="lqo"><button class="btn line" id="chA">${C.a}</button><button class="btn" id="chB">${C.b}</button></div>`;
  const end = (flag, msg) => { S.flags['ch' + idx] = flag; save(); updateHUD(); el.hidden = true; mode = 'city'; sfx.draw(); toast(msg, 3.5); };
  $('chA').onclick = () => { S.kupang += 60; end('upah', 'Terima 60 Pitis.'); };
  $('chB').onclick = () => end('bantu', C.done);
}
const helpCount = () => [1, 2, 3].filter(i => S.flags['ch' + i] === 'bantu').length;
const MAIN_N = 8; // main quests; index 8 onwards is the free-roam entry
// Bab 2 (Operasi Selamatkan KB) and Bab 3 (Seberang Sungai): a chain of quests that unlocks after the Kenduri Besar. `need` quests finish by themselves when the
// clean-up counter (flags.bersih) reaches the number; Jay quests are talks. Jay is a stand-in model (no final Jay or Abe Din model yet). Rewards are Pitis only.
const JAY = 'Jay', JAY_CV = 'mc', JAY_AT = 'Ikan Bakar Pok Su';
const setBridge = n => { S.flags.jambatan = Math.max(S.flags.jambatan | 0, n); applyBridge(); };
const CHAIN_QUESTS = [
  { side: true, ch: 2, id: 'jay1', k: 'Bab 2 · Selamatkan KB', t: 'Jumpa Jay di Ikan Bakar Pok Su', target: JAY_AT, reward: { kupang: 50 }, npc: [JAY, '“Hoi, kau yang tolong Pok Su buat kenduri hari tu, kan? Aku Jay. Sejak kebelakangan ni tin dan botol bersepah satu Kota Bharu, semak tepi tali air pun naik tinggi. Orang kata Abe Din punya kerja, tapi dia asyik mengelak. Jom kita bersihkan bandar dulu. Kutip tin dan botol bila kau jalan, dan tebas semak di tebing tali air Pasir Tumboh.”', JAY_CV, 'Jom bersihkan KB'] },
  { side: true, ch: 2, id: 'tin1', k: 'Bab 2 · Selamatkan KB', t: 'Kutip tin dan botol di bandar', need: ['tin', 15], reward: { kupang: 50 } },
  { side: true, ch: 2, id: 'semak1', k: 'Bab 2 · Selamatkan KB', t: 'Tebas semak di tebing tali air Pasir Tumboh', need: ['semak', 10], reward: { kupang: 50 } },
  { side: true, ch: 2, id: 'jay2', k: 'Bab 2 · Selamatkan KB', t: 'Lapor kepada Jay di Ikan Bakar Pok Su', target: JAY_AT, reward: { kupang: 100 }, onDone: () => setBridge(1), npc: [JAY, '“Cantik kerja kau! Tapi sampah ni tak datang sendiri. Aku jumpa kad nama bengkel Abe Din tersangkut dalam semak. Nanti kita siasat dia. Sementara tu, tukang kata jambatan ke Tumpat boleh dibaiki kalau ada bahan terpakai. Perancah dah mula dipasang. Jom kumpul bahan lagi.”', JAY_CV, 'Lapor kepada Jay'] },
  { side: true, ch: 3, id: 'tin2', k: 'Bab 3 · Seberang Sungai', t: 'Kutip tin dan botol untuk bahan jambatan', need: ['tin', 40], reward: { kupang: 100 } },
  { side: true, ch: 3, id: 'jay3', k: 'Bab 3 · Seberang Sungai', t: 'Hantar bahan kepada Jay', target: JAY_AT, reward: { kupang: 100 }, onDone: () => setBridge(2), npc: [JAY, '“Bahan cukup! Tukang dah pasang geladak separuh jalan. Tinggal tali dan tikar untuk kemaskan hujung jambatan. Tebas lagi semak di tali air, daunnya boleh dianyam.”', JAY_CV, 'Hantar bahan'] },
  { side: true, ch: 3, id: 'semak2', k: 'Bab 3 · Seberang Sungai', t: 'Tebas lebih banyak semak untuk anyaman tali', need: ['semak', 25], reward: { kupang: 100 } },
  { side: true, ch: 3, id: 'jay4', k: 'Bab 3 · Seberang Sungai', t: 'Jumpa Jay untuk siapkan jambatan', target: JAY_AT, reward: { kupang: 200 }, onDone: () => { setBridge(3); setTimeout(() => toast('Jambatan ke Tumpat siap! Tumpat belum dibuka, tunggu kemas kini seterusnya.', 5), 600); }, npc: [JAY, '“Siap! Jambatan ke Tumpat dah boleh dilalui. Tapi sebelah sana belum dibuka lagi, tunggu kemas kini seterusnya. Terima kasih, kawan. Kau boleh sambung kutip tin dan tebas semak bila-bila, dapat Pitis sikit.”', JAY_CV, 'Siapkan jambatan'] },
];
const SIDE_QUESTS = [
  ...CHAIN_QUESTS,
  { side: true, id: 'stadium', k: 'Side quest', t: 'Tengok acara di Stadium', target: 'Stadium', reward: { kupang: 100 }, npc: ['Petugas Stadium', '“Selamat datang! Acara sepakan penalti ada di stadium hari ni.”', 'mb', 'Tanya tentang acara'] },
  { side: true, id: 'kart', k: 'Side quest', t: 'Lawat Mos Kart', target: 'Mos Kart', reward: { kupang: 100 }, npc: ['Petugas Mos Kart', '“Mari tengok litar. Kalau kau nak berlumba, boleh daftar di sini.”', 'mf', 'Daftar kunjungan'] },
];
// The quest the HUD, arrow and NPC follow: main quests first, then unfinished side quests, then free roam.
const afterKenduri = () => !!(S.flags.ending || S.mission >= MAIN_N);
const sideOpen = q => !(S.flags.side && S.flags.side[q.id]) && (!q.ch || afterKenduri());
function curMission() {
  if (S.mission < MAIN_N) return MISSIONS[S.mission];
  const side = SIDE_QUESTS.find(sideOpen);
  if (side && side.need) { const c = Math.min(bersih.counts()[side.need[0]], side.need[1]); return { ...side, t: T_(side.t) + ' (' + c + '/' + side.need[1] + ')' }; }
  if (side) return side;
  const free = MISSIONS[Math.min(S.mission, MISSIONS.length - 1)];
  return (S.flags.jambatan | 0) >= 3 ? { ...free, t: 'Merayap bebas dan kumpul cop. Kutip tin dan tebas semak bila-bila untuk Pitis' } : free;
}
// finishes the clean-up quests whose counter is already reached (called after each pick-up and on entering the city)
function checkChapter() {
  for (let n = 0; n < 8; n++) {
    const q = SIDE_QUESTS.find(sideOpen); if (!q || !q.need) return;
    if (bersih.counts()[q.need[0]] < q.need[1]) return;
    completeSide(q);
  }
}
function completeSide(q) {
  S.flags.side = S.flags.side || {}; if (S.flags.side[q.id]) return;
  S.flags.side[q.id] = true; if (q.reward?.kupang) S.kupang += q.reward.kupang; if (q.onDone) q.onDone(); save(); updateHUD(); sfx.draw();
  if (q.onDone && q.id === 'jay4') return; // the bridge toast speaks for itself
  const next = curMission(); toast('Side quest selesai' + (q.reward?.kupang ? ' · +' + q.reward.kupang + ' Pitis' : '') + (next.target ? '. Seterusnya: ' + next.t : '. Kini merayap bebas.'), 4.5);
}
const CANAL_DIRTY = new THREE.Color('#6B7A5A'), CANAL_CLEAN = new THREE.Color('#4FA79A');
const bersih = createBersih({
  parent: city, mat, S: () => S, save, blocked: blockedFootprint, canalDist, canalHalf: CANAL.half, sfx, toast, T_, buzz, nearest: nearestWalkable,
  place: (el, pos) => placeLabel(el, pos, cityCam),
  binSpots: () => ['Ikan Bakar Pok Su', 'Pasar Siti Khadijah', 'Tali Air Pasir Tumboh'].map(n => POIS.find(q => q.name === n)).filter(Boolean).map(q => nearestWalkable(q.at[0] + 4, q.at[1] + 4)),
  decorSpots: () => POIS.filter(q => q.at).slice(0, 16).map(q => nearestWalkable(q.at[0] - 3.5, q.at[1] + 3.5)),
  onClean: pct => canalWater.material.color.copy(CANAL_DIRTY).lerp(CANAL_CLEAN, pct / 100), // the tali air clears up as the city gets cleaner
  onChange: () => { updateHUD(); checkChapter(); },
});
const MISSION_NPCS = [
  ['Pok Su Mat', '', 'ma'],
  ['Mek Nab', '“Pok Su nak buat kenduri, kena cari sayur dan rempah. Kau boleh tolong Mek Nab susun bakul dan kemas gerai ni dulu?”', 'fa', 'Susun bakul dan kemas gerai'],
  ['Pak Leh', '“Mek Nab dah cerita, kau rajin tolong orang. Kenduri nanti nak guna laman masjid, tapi daun dan sampah bersepah sejak kebelakangan ni. Entah siapa yang buang. Jom tolong Pak Leh sapu dulu.”', 'mb', 'Sapu laman masjid'],
  ['Kak Yah', '“Pak Leh kata kau boleh harap. Gerai belum siap dibuka, lampu pun belum hidup. Orang kata ada yang buang sampah ikut lorong belakang bengkel kereta hujung bandar tu, tapi itu cerita lain. Tolong Kak Yah dulu, ada beg lebih untuk kau.”', 'fb', 'Siapkan gerai dan hidupkan lampu'],
  ['Pegawai JPJ', '“Pok Su nak guna van untuk bawa barang kenduri, jadi kena ada lesen. Kau datang nak ambil ujian lesen? Boleh mula bila dah sedia.”', 'mc', 'Mula ujian lesen'],
  ['Petugas UMK', '', 'fa'],
  ['Petugas HRPZ', '', 'ma'],
  ['Pok Su Mat', '“Kenduri dah nak mula! Mek Nab, Pak Leh, Kak Yah, semua datang sebab kau tolong. Mari tolong Pok Su hidang.”', 'mb', 'Hidang kenduri'],
];
const meneyNpc = new THREE.Group();
meneyNpc.position.set(24.6, 0, -4.6); // Danial just stands outside the shop, beside the entrance, facing the street (no counter on the road)
city.add(meneyNpc);
dressModel(meneyNpc, null, true);

// NPC scenes: talking to a character plays like the intro (camera two-shot, typed lines with a voice), then the choices appear.
let nsc = null;
function chunkLines(text) { // translate first, then split into short lines (max ~2 sentences, ~120 chars)
  const full = T_(String(text).replace(/^[“"]|[”"]$/g, '')), parts = full.split(/(?<=[.!?])\s+/), out = [];
  for (const q of parts) { const last = out[out.length - 1]; if (last && (last + ' ' + q).length <= 120) out[out.length - 1] = last + ' ' + q; else out.push(q); }
  return out.filter(Boolean);
}
function endNpcScene() {
  if (!nsc) return; nsc.cb.hidden?.forEach(o => { o.visible = true; }); nsc = null; $('app').classList.remove('cut'); $('introWho').textContent = 'Danial'; $('talk').hidden = true; $('talk').classList.remove('scene'); mode = 'city';
}
function npcScene({ who, text, npc, buttons, end }) { // buttons: [[label, 'line'|'', fn]]; none = the scene just ends
  const P = player.position, G = npc.position, dx = G.x - P.x, dz = G.z - P.z, len = Math.hypot(dx, dz) || 1, d = new THREE.Vector3(dx / len, 0, dz / len);
  mode = 'ui'; joy.hidden = true; joyId = null; $('prompt').hidden = true; $('coach').hidden = true; $('app').classList.add('cut'); sfx.unlock();
  nsc = { npc, d, cb: pickCam(d), look: new THREE.Vector3(P.x + dx * .5, 1.5, P.z + dz * .5), t: 0 };
  const el = $('talk');
  const after = () => {
    if (!buttons || !buttons.length) { endNpcScene(); end && end(); return; }
    el.hidden = false; el.classList.add('scene'); el.innerHTML = `<div class="eyebrow">${who}</div><div class="lqo">${buttons.map((b, i) => `<button class="btn ${b[1] || ''}" data-i="${i}">${b[0]}</button>`).join('')}</div>`;
    el.querySelectorAll('button').forEach(b => b.onclick = () => { endNpcScene(); buttons[+b.dataset.i][2](); });
  };
  runIntro(after, chunkLines(text), 'ns_' + who, { city: true, who, voice: voiceOf(who) });
  tapOnce($('introSkip'), () => { $('intro').hidden = true; $('intro').classList.remove('city'); IS.talk = false; after(); });
}
function npcSceneCam(dt) {
  const s = nsc, P = player.position, G = s.npc.position, land = W > H * 1.2, d = s.d, sg = s.cb.sg, gap = Math.hypot(G.x - P.x, G.z - P.z);
  // narrow portrait phones see very little sideways: pull the camera back until both characters fit in the frame
  const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(cityCam.fov / 2)) * Math.max(.3, W / H)), base = land ? 15 : 19, k = Math.min(1.9, Math.max(1, ((gap / 2 + 2.6) / Math.tan(hHalf)) / base));
  const back = (land ? 7 : 9) * k, side = (land ? 12 : 15) * sg * k, h = (land ? 6 : 8) * k;
  wcV.set(P.x - d.x * back - d.z * side, P.y + h, P.z - d.z * back + d.x * side);
  cityCam.position.lerp(wcV, Math.min(1, dt * 3.2));
  wcT.set(P.x + d.x * (Math.hypot(G.x - P.x, G.z - P.z) * .5), 1.5, P.z + d.z * (Math.hypot(G.x - P.x, G.z - P.z) * .5)); s.look.lerp(wcT, Math.min(1, dt * 4)); cityCam.lookAt(s.look);
  const turn = (o, tx, tz) => { let dr = Math.atan2(tx - o.position.x, tz - o.position.z) + Math.PI - o.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); o.rotation.y += dr * Math.min(1, dt * 8); };
  turn(player, G.x, G.z); turn(s.npc, P.x, P.z); s.t += dt; s.npc.position.y = IS.talk ? Math.abs(Math.sin(s.t * 13)) * .07 : 0;
}
function speakToDanial(place) {
  $('prompt').hidden = true;
  npcScene({ who: 'Danial', text: 'Apa khabar? Aku Danial. Kau nak cari game, nak trade-in, atau konsol buat perangai?', npc: meneyNpc, buttons: [['Main FPS Arena Meney', '', () => runFps()], ['Lihat Meney Gaming', 'line', () => openSheet(place)], ['Sambung merayap', 'line', () => {}]] });
}

const missionNpc = new THREE.Group();
const npcTorso = new THREE.Mesh(new THREE.CapsuleGeometry(.64, 1.15, 4, 8), mat('#32827A'));
npcTorso.position.y = 1.25;
const npcHead = new THREE.Mesh(new THREE.SphereGeometry(.54, 12, 8), mat('#C99A6E'));
npcHead.position.y = 2.55;
missionNpc.add(npcTorso, npcHead);
missionNpc.visible = false;
city.add(missionNpc);
let dressedMission = -1;
function showMissionNpc(index, place, cvOverride) {
  missionNpc.position.set(place.at[0] + 1.6, 0, place.at[1]);
  if (dressedMission === index) return;
  dressedMission = index;
  const cv = cvOverride || MISSION_NPCS[index][2];
  dressModel(missionNpc, { style: 'kn', cv, sex: cv[0] === 'f' ? 'p' : 'l', head: 'none', acc: 'none' });
}
function speakToMissionNpc(place) {
  const mission = curMission(), index = mission.side ? -1 : S.mission, npc = mission.side ? mission.npc : MISSION_NPCS[index];
  if (!npc || mission.target !== place.name) return;
  if (index === 0) { if (S.flags.kstAsk) startKstFishing(); else kstAsk(); return; }
  if (place.talk) { startTalk(place); return; }
  if (place.gate) { const st = shopStatus(place); if (st && !st.open) { toast('Kenduri bermula bila pasar malam buka. ' + st.msg + '.', 4.5); return; } }
  const [name, line, , action] = npc, licensed = index === 4 && S.licence;
  npcScene({ who: name, text: licensed ? 'Lesen kau dah siap. Mari ambil lencana.' : line, npc: missionNpc, buttons: [[licensed ? 'Ambil Lencana Lesen' : action, '', () => {
    if (mission.side) { completeSide(mission); return; }
    if (S.mission !== index) return;
    if (TASKS[index]) { startTask(index, place); return; }
    if (index === 4 && !S.licence) startLicence(place);
    else completeMission(mission);
  }], ...(place.game === 'kart' && mission.side ? [['Terus lumba sekarang', '', () => { completeSide(mission); runKart(); }]] : []), ['Nanti dulu', 'line', () => {}]] });
}
function firstFishingGuide() {
  return S.mission === 0 && !S.flags.kstDone && !S.flags.kstFish && (!S.flags.tuto || S.flags.firstFishingGuide);
}
// Main quest 7 only opens when the night market does: show how long the player has to wait.
function wakafWait() {
  if (S.mission !== 7 || task) return null;
  const wp = POIS.find(q => q.name === 'Wakaf Che Yeh'), st = wp && shopStatus(wp); if (!st || st.open) return null;
  const t = myMinutes(), wait = st.kind === 'brk' ? wp.hours.breaks[0][1] - t : (t < wp.hours.from ? wp.hours.from - t : 0);
  if (wait <= 0) return null; const h = Math.floor(wait / 60), m = Math.round(wait % 60), en = getLang() === 'en';
  return T_('Kenduri Besar di Wakaf Che Yeh buka dalam') + ' ' + (h ? h + (en ? ' h ' : ' j ') : '') + m + ' min';
}
const isFounder = () => PLAYER?.title === 'Pengasas'; // Pengasas accounts: test helpers (unlimited Pitis, Kenduri open any time). Pitis has no cash value.
function updateHUD() {
  if (isFounder() && S.kupang < 999999) { S.kupang = 999999; save(); }
  const guided = firstFishingGuide();
  $('app').classList.toggle('first-fishing', !!guided);
  if (mode === 'city' || mode === 'ui' || mode === 'fishing') {
    $('nav').hidden = false;
    $('mini').hidden = !miniOpen; dailyDot();
  }
  $('kupang').textContent = fmt(S.kupang); $('ppN').textContent = POIS.filter(q => S.stamps.includes(q.stamp)).length + '/' + POIS.length;
  const m = curMission();
  const waypoint = !guided && S.wp;
  $('mK').textContent = waypoint ? 'Navigasi' : m.k;
  $('mT').textContent = waypoint ? 'Ke ' + waypoint : (task && S.mission === task.index) ? taskText() : (S.mission === 0 && kstText()) || wakafWait() || m.t;
}
let toastT = 0;
function toast(msg, secs = 3.2) { const t = $('toast'); t.textContent = msg; t.hidden = false; toastT = secs; }
function fade(cb) { const f = $('fade'); f.style.opacity = 1; setTimeout(() => { cb(); f.style.opacity = 0; }, 470); }

/* ---------------- landscape play ---------------- */
const touch = matchMedia('(pointer: coarse)').matches;
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
if (isIOS && !installed) $('rotIos').hidden = false;
// Install card on the title screen: teaches iPhone / Android users to add Merayap to the home screen (the installed app opens full screen).
(function () {
  const card = $('inst'); if (!card || !touch || installed) return;
  let later = 0; try { later = +localStorage.getItem('mk_inst_later') || 0; } catch (e) {}
  if (Date.now() - later < 864e5) return;
  const ua = navigator.userAgent, inApp = /FBAN|FBAV|Instagram|Line\/|TikTok|MicroMessenger|; wv\)/i.test(ua), android = /Android/i.test(ua);
  const show = p => { $('instIos').hidden = p !== 'ios'; $('instAnd').hidden = p !== 'and'; card.querySelectorAll('.inst-tabs button').forEach(b => b.classList.toggle('on', b.dataset.p === p)); };
  show(isIOS ? 'ios' : android ? 'and' : 'ios'); card.hidden = false; $('instApp').hidden = !inApp;
  card.querySelector('.inst-tabs').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.p); };
  $('instT').onclick = () => { const o = !card.classList.contains('open'); card.classList.toggle('open', o); $('instT').setAttribute('aria-expanded', String(o)); };
  $('instLater').onclick = () => { card.hidden = true; try { localStorage.setItem('mk_inst_later', String(Date.now())); } catch (e) {} };
  let deferred = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('instGo').hidden = false; show('and'); });
  $('instGo').onclick = async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; $('instGo').hidden = true; };
  addEventListener('appinstalled', () => { card.hidden = true; });
})();
let rotSkipped = false;
function wantLandscape() {
  if (!touch) return;
  const el = document.documentElement;
  const lock = () => screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape').catch(() => {}) : null;
  if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(lock).catch(lock); else lock();
}
function checkRotate() {
  const playing = (mode === 'city' || mode === 'state') && !firstFishingGuide();
  const portrait = matchMedia('(orientation: portrait)').matches;
  $('rotate').hidden = !(touch && playing && portrait && !rotSkipped);
}
$('rotSkip').onclick = () => { rotSkipped = true; checkRotate(); };
matchMedia('(orientation: portrait)').addEventListener('change', checkRotate);

/* ---------------- NPC gibberish speech (Animal Crossing style) ---------------- */
const voiceOf = name => { let h = 0; for (const c of name || '') h = (h * 31 + c.charCodeAt(0)) >>> 0; return 58 + (h % 14); };
function typeInto(el, text, voice, done) { // types the text out, with one gibberish bleep per two letters
  text = T_(text);
  let i = 0, stopped = false; el.textContent = '';
  const fin = () => { if (stopped) return; stopped = true; el.textContent = text; el._fin = null; done && done(); };
  el._fin = fin;
  const step = () => {
    if (stopped) return; i++; el.textContent = text.slice(0, i);
    const ch = text[i - 1]; if (/[a-zA-Z]/.test(ch) && i % 2 === 0) sfx.blip(voice, ch);
    if (i >= text.length) { fin(); return; }
    setTimeout(step, /[.,!?]/.test(ch) ? 170 : 34);
  };
  step();
}
function gibBurst(voice, text) { let n = Math.min(10, Math.ceil(text.length / 6)); const go = () => { if (n-- <= 0) return; sfx.blip(voice, 'abcdefghij'[n % 10]); setTimeout(go, 85); }; go(); }
new MutationObserver(() => {
  const talk = $('talk'); if (talk.hidden) return;
  const who = talk.querySelector('.eyebrow')?.textContent || '';
  talk.querySelectorAll('.tag').forEach(t => { if (t.dataset.typed || t.children.length) return; t.dataset.typed = '1'; typeInto(t, t.textContent, voiceOf(who)); t.onclick = () => t._fin && t._fin(); });
}).observe($('talk'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });

/* ---------------- intro: Danial teaches the basics (Prof Oak style) ---------------- */
// Danial is the player's friend (returning kampung friend or first-time visitor), so the first scene is a friendly chat, not a manual.
const INTRO_MEET = {
  ecrl: 'Woi! Sini! Aku tunggu kau kat Stesen Tunjong dari tadi. Naik ECRL laju, kan?',
  bas: 'Woi! Sampai pun kau! Naik bas jauh, mesti lenguh badan. Aku tunggu kat Terminal Lembah Sireh ni dah lama.',
  udara: 'Woi! Dah mendarat pun! Penat naik kapal terbang? Aku tunggu kat Pengkalan Chepa ni dari tadi.',
};
const INTRO = [
  'Ni kali pertama kau datang Kota Bharu, kan? Jangan risau, aku tunjuk. Aku yang buat game ni, namanya Merayap KB.',
  'Kau boleh merayap satu bandar, buat quest, tolong orang kampung dan kumpul cop pasport. Pitis dari quest boleh beli joran dan baju, tapi tak boleh tukar jadi duit.',
  'Malam ni kau tidur rumah aku je. Lepas ni kalau kau sambung merayap, kau mula kat depan rumah aku.',
  'Tapi ada syarat! Nak duduk rumah aku, kena menang lawan go kart dulu. Jom, aku bawa kau ke Mos Kart!',
];
const INTRO_PERANTAU = INTRO.slice();
INTRO_PERANTAU[0] = 'Lama kau tak balik Kota Bharu. Banyak dah berubah! Aku buat game ni, namanya Merayap KB, kampung kita dalam bentuk game.';
const introLines = () => [INTRO_MEET[S.arrival] || INTRO_MEET.ecrl, ...(S.watak === 'perantau' ? INTRO_PERANTAU : INTRO)];
const ENDING = [
  'Alhamdulillah, kenduri jadi! Terima kasih sebab tolong satu Kota Bharu.',
  'Tapi tengok sungai tu. Jambatan ke Tumpat dah roboh, dan sampah bersepah di merata tempat. Orang kata Abe Din punya kerja.',
  'Kalau jambatan tu tak dibaiki, kita tak boleh ke Tumpat. Ada seorang kawan aku, Jay, yang pandai bab bersih-bersih. Cari dia di kedai Pok Su.',
  'Sementara tu, kau boleh merayap bebas: pancing, lumba kart, kumpul cop pasport.',
  'Quest sampingan akan datang sikit demi sikit, mungkin ada main quest baharu juga. Jangan lupa singgah selalu!',
];
// shared talking animation (intro stage and the in-city greeting): nods on the beat, a slow look-around, weight shifts, and hand gestures that change every second or two
function driveTalker(P, dt) {
  const { head, body, aR, aL } = P; P.t = (P.t || 0) + dt; const t = P.t;
  if (!P.ga) Object.assign(P, { ga: { r: 0, l: 0, rx: 0, lx: 0 }, nod: 0, beat: 0, tilt: 0, gT: 0, g: 'rest', look: 0, lookS: 0, lookT: 0 });
  IS.tv += ((IS.talk ? 1 : 0) - IS.tv) * Math.min(1, dt * 10); const tv = IS.tv;
  P.beat -= dt; if (IS.talk && P.beat <= 0) { P.beat = .26 + Math.random() * .42; P.nod = .09 + Math.random() * .1; P.tilt = (Math.random() - .5) * .1; }
  P.nod *= Math.exp(-dt * 6); P.tilt *= Math.exp(-dt * 2.5);
  P.lookT -= dt; if (P.lookT <= 0) { P.lookT = 1.4 + Math.random() * 2; P.look = (Math.random() - .5) * (IS.talk ? .3 : .55); }
  P.lookS += (P.look - P.lookS) * Math.min(1, dt * 3);
  head.rotation.x += P.nod * tv + Math.sin(t * .8) * .02; head.rotation.y += P.lookS; head.rotation.z += P.tilt * tv;
  if (tv > .01) body.position.y = P.bodyY + P.nod * .06 * tv;
  body.rotation.x += .05 * tv; body.rotation.y += Math.sin(t * 1.3) * .09 * tv; body.rotation.z += Math.sin(t * 1.9) * .03 * tv;
  const auto = !IS.gest || IS.gest === 'auto'; if (auto) { P.gT -= dt; if (P.gT <= 0) { P.gT = 1.3 + Math.random() * 1.6; P.g = IS.talk ? ['talk', 'rest', 'talk', 'beat'][Math.floor(Math.random() * 4)] : 'rest'; } }
  const gest = auto ? P.g : IS.gest, sw = Math.sin(t * 5.5), tg = { r: .04, l: .04, rx: 0, lx: 0 };
  if (gest === 'wave') { tg.r = 1.9 + sw * .25; tg.rx = -.1; }
  else if (gest === 'open') { tg.r = .22 + sw * .04 * tv; tg.l = .22 - sw * .04 * tv; tg.rx = -.3; tg.lx = -.3; }
  else if (gest === 'point') { tg.rx = -.9 + sw * .04 * tv; tg.r = .08; tg.lx = -.12; }
  else if (gest === 'beat') { tg.rx = -.12 - P.nod * .6; tg.lx = -.1 - P.nod * .4; tg.r = .1; tg.l = .1; }
  else if (gest === 'talk') { tg.rx = -.1 + sw * .04 * tv; tg.lx = -.1 - sw * .04 * tv; tg.r = .06; tg.l = .06; }
  for (const key of ['r', 'l', 'rx', 'lx']) P.ga[key] += (tg[key] - P.ga[key]) * Math.min(1, dt * 8);
  aR.rotation.z += P.ga.r; aL.rotation.z -= P.ga.l; aR.rotation.x += P.ga.rx; aL.rotation.x += P.ga.lx;
}
/* live Danial for the intro: the same model, driven by code (nod, mouth, hand gestures) */
const IS = { r: null, raf: 0, talk: false, gest: 'auto', tv: 0 };
async function introStageStart() {
  const cv = $('introCv'), img = $('introImg'); if (!cv || IS.raf) return false;
  try {
    const c = await CB.buildDanial();
    IS.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); IS.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    cv.style.display = ''; img.style.display = 'none';
    const sz = Math.max(60, cv.clientWidth || 260); IS.r.setSize(sz, sz, false);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#FFE9D0', '#4A2A7A', .9 * Math.PI));
    const k = new THREE.DirectionalLight('#FFFFFF', 1.4 * Math.PI); k.position.set(-6, 10, 8); sc.add(k); const rim = new THREE.DirectionalLight('#7AE2FF', .8 * Math.PI); rim.position.set(6, 4, -6); sc.add(rim);
    const g = new THREE.Group(), mg = new THREE.Group(); c.root.rotation.y = Math.PI; mg.add(c.root); mg.scale.setScalar(CB.CHIBI_SCALE.kk); g.add(mg); g.rotation.y = Math.PI + .3; sc.add(g);
    const cam = new THREE.PerspectiveCamera(24, 1, .1, 100); cam.position.set(0, 3.5, 12.5); cam.lookAt(0, 2.5, 0);
    const P = n => c.root.getObjectByName(n), head = P('Head'), body = P('Body'), aR = P('ArmRight'), aL = P('ArmLeft');
    IS.parts = { head, body, aR, aL, root: c.root, sc, cam }; IS.P = { head, body, aR, aL, bodyY: body.position.y }; let last = performance.now();
    const loop = now => {
      IS.raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now;
      c.rig.mixer.update(dt);
      driveTalker(IS.P, dt);
      IS.r.render(sc, cam);
    };
    IS.raf = requestAnimationFrame(loop); return true;
  } catch (e) { console.warn('[merayap] live intro failed, using the picture', e); cv.style.display = 'none'; img.style.display = ''; return false; }
}
function introStageStop() { if (IS.raf) cancelAnimationFrame(IS.raf); IS.raf = 0; if (IS.r) { IS.r.dispose(); IS.r.forceContextLoss(); IS.r = null; } const cv = $('introCv'); if (cv) cv.style.display = 'none'; const img = $('introImg'); if (img) img.style.display = ''; }
let introImg = null;
let tapTs = 0;
function tapOnce(el, fn) { el.onclick = null; el.onpointerup = null; const g = e => { const n = performance.now(); if (n - tapTs < 350) return; tapTs = n; e && e.stopPropagation && e.stopPropagation(); fn(); }; el.onpointerup = g; el.onclick = g; }
function runIntro(done, lines = INTRO, flag = 'introSeen', opts = {}) {
  const inCity = !!opts.city; $('introWho').textContent = opts.who || 'Danial'; $('intro').hidden = false; $('intro').classList.toggle('city', inCity); mode = 'ui'; joy.hidden = true; joyId = null; let i = 0, busy = false, ended = false;
  const img = $('introImg'); if (!inCity) { if (introImg) img.src = introImg; else snapLook(null, true, 560).then(u => { if (u) { introImg = u; img.src = u; } }); introStageStart(); }
  const finish = () => { if (ended) return; ended = true; if (!inCity) introStageStop(); IS.talk = false; $('intro').hidden = true; $('intro').classList.remove('city'); S.flags[flag] = true; save(); done(); };
  const say = () => {
    const t = $('introText'); busy = true; img.classList.add('talk'); IS.talk = true; IS.gest = 'auto';
    typeInto(t, lines[i], opts.voice || 52, () => { busy = false; img.classList.remove('talk'); IS.talk = false; });
  };
  // pointerup + click (de-duplicated): iOS sometimes drops the click after a drive-pad touch, which left this box unresponsive
  const adv = () => { sfx.unlock(); const t = $('introText'); if (busy) { t._fin && t._fin(); return; } i++; if (i >= lines.length) finish(); else say(); };
  tapOnce($('introBox'), adv); tapOnce($('introSkip'), finish); say();
}
/* ---------------- first arrival: Danial runs up to the player, then the greeting starts ---------------- */
let welcome = null; const wcV = new THREE.Vector3(), wcL = new THREE.Vector3(), wcT = new THREE.Vector3(), WSTOP = 7.5;
const shouldWelcome = () => !S.flags.introSeen && S.mission === 0 && !welcome;
function clearSeg(x0, z0, x1, z1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0))); for (let i = 1; i <= n; i++) { const t = i / n; if (blockedFootprint(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .9, .9)) return false; } return true; }
// Danial follows the streets: he starts far down the nearest road, runs along it, then cuts straight to the player over open ground
function welcomeRoute() {
  const px = player.position.x, pz = player.position.z; let best = null;
  const tryC = (cx, cz, ax) => { const dd = Math.hypot(cx - px, cz - pz); if (dd < (best ? best.dd : 1e9) && clearSeg(px, pz, cx, cz)) best = { cx, cz, ax, dd }; };
  if (px >= -46 && px <= 105) HZ.forEach(z => tryC(px, z, 'x'));
  if (pz >= -76 && pz <= 119) VX.forEach(x => tryC(x, pz, 'z'));
  if (!best) return null;
  let far = null;
  for (const sg of [1, -1]) {
    let len = 34; const lim = best.ax === 'x' ? [-46, 105] : [-76, 119], c0 = best.ax === 'x' ? best.cx : best.cz;
    len = Math.min(len, sg > 0 ? lim[1] - c0 : c0 - lim[0]); while (len > 8 && !clearSeg(best.cx, best.cz, best.ax === 'x' ? best.cx + sg * len : best.cx, best.ax === 'x' ? best.cz : best.cz + sg * len)) len -= 4;
    if (len > 8 && (!far || len > far.len)) far = { len, sg };
  }
  if (!far) return null;
  const sp = best.ax === 'x' ? new THREE.Vector3(best.cx + far.sg * far.len, 0, best.cz) : new THREE.Vector3(best.cx, 0, best.cz + far.sg * far.len);
  const pts = [sp, new THREE.Vector3(best.cx, 0, best.cz)]; if (best.dd > .8) pts.push(new THREE.Vector3(px, 0, pz));
  return pts;
}
function routeStopDir(pts) { // direction from the player to the point where Danial will stop, so the camera can be placed ahead of time
  const P = player.position; for (let i = pts.length - 2; i >= 0; i--) { const a = pts[i], b = pts[i + 1], L = a.distanceTo(b); for (let q = L; q >= 0; q -= .5) { const x = a.x + (b.x - a.x) * (q / L), z = a.z + (b.z - a.z) * (q / L); if (Math.hypot(x - P.x, z - P.z) >= WSTOP) return new THREE.Vector3(x - P.x, 0, z - P.z).normalize(); } }
  return new THREE.Vector3(pts[0].x - P.x, 0, pts[0].z - P.z).normalize();
}
async function startWelcome() {
  if (welcome) return;
  welcome = { loading: true }; mode = 'ui'; joy.hidden = true; joyId = null; $('app').classList.add('cut');
  // sharp picture for the close-ups (the street view may have dropped the resolution to keep frames smooth)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUAL === 'rendah' ? 1.5 : 2)); resize();
  let pts = welcomeRoute(), d;
  if (!pts) { d = null; for (const a of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1, Math.PI]) { const dx = Math.sin(a), dz = -Math.cos(a); if (clearSeg(player.position.x, player.position.z, player.position.x + dx * WSTOP, player.position.z + dz * WSTOP)) { d = new THREE.Vector3(dx, 0, dz); break; } } d = d || new THREE.Vector3(0, 0, -1); pts = [player.position.clone().addScaledVector(d, WSTOP + .1), player.position.clone()]; } else d = routeStopDir(pts);
  const g = new THREE.Group(); let ok = false; try { ok = await dressModel(g, null, true); } catch (e) {}
  if (!ok) { welcomeEnd(); S.flags.introSeen = true; save(); startCoach(); return; }
  g.position.copy(pts[0]); const m0 = pts[1].clone().sub(pts[0]); g.rotation.y = Math.atan2(-m0.x, -m0.z); g.visible = false; city.add(g);
  const rig = g.userData.rig, P = n => g.getObjectByName(n); rig.play('Idle', .01);
  welcome = { g, d, pts, cb: pickCam(d), seg: 1, phase: 'wait', wait: 1, t: 0, tt: 0, side: 1.5, P: { head: P('Head'), body: P('Body'), aR: P('ArmRight'), aL: P('ArmLeft'), bodyY: P('Body').position.y }, look: new THREE.Vector3().copy(player.position).addScaledVector(d, 8) };
}
function isUnder(o, root) { for (; o; o = o.parent) if (o === root) return true; return false; }
function pickCam(d) { // best camera spot: fewest buildings under/in front of it; whatever still blocks the view is hidden for the cutscene
  const P = player.position, boxes = [], bb = new THREE.Box3();
  city.updateMatrixWorld(true);
  city.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || o.userData.rig || !o.visible) return; bb.setFromObject(o); if (bb.max.y > 3 && bb.min.y < 8 && bb.max.x - bb.min.x < 60 && !isUnder(o, player) && Math.abs((bb.min.x + bb.max.x) / 2 - P.x) < 50 && Math.abs((bb.min.z + bb.max.z) / 2 - P.z) < 50 && !(P.x > bb.min.x - .5 && P.x < bb.max.x + .5 && P.z > bb.min.z - .5 && P.z < bb.max.z + .5)) boxes.push({ o, b: [bb.min.x, bb.max.x, bb.min.z, bb.max.z] }); });
  const hits = (x, z) => boxes.filter(({ b: [a, b, c, e] }) => x + 3 > a && x - 3 < b && z + 3 > c && z - 3 < e);
  let best = null;
  for (const back of [14, 12, 10, 8]) for (const sg of [1, -1]) {
    const cx = P.x - d.x * back - d.z * 8 * sg, cz = P.z - d.z * back + d.x * 8 * sg;
    const set = new Set([...hits(cx, cz), ...hits((cx + P.x) / 2, (cz + P.z) / 2), ...hits(cx * .75 + P.x * .25, cz * .75 + P.z * .25)]);
    const col = colliders.some(([a, b, c, e]) => cx + 3 > a && cx - 3 < b && cz + 3 > c && cz - 3 < e);
    const score = set.size + (col ? 5 : 0); if (!best || score < best.score) best = { back, sg, sd: 8, score, set };
    if (!score) break;
  }
  const hidden = [...best.set].map(x => x.o); hidden.forEach(o => { o.visible = false; });
  return { back: best.back, sg: best.sg, sd: 8, hidden };
}
function showHidden() { if (welcome && welcome.cb.hidden) welcome.cb.hidden.forEach(o => { o.visible = true; }); }
function welcomeEnd() { showHidden(); welcome = null; $('app').classList.remove('cut'); mode = 'city'; dynScale = 1; renderer.setPixelRatio(basePR()); resize(); }
function welcomeLeave() {
  const w = welcome; if (!w) return; showHidden(); $('app').classList.remove('cut'); mode = 'city'; w.phase = 'leave'; w.t = 0; w.seg = 0; w.pts = [w.pts[1].clone(), w.pts[0].clone()]; w.g.userData.rig.play('Run', .1); dynScale = 1; renderer.setPixelRatio(basePR()); resize();
  updateHUD(); startCoach();
}
let holdCoach = false, homeDanial = null;
// Route along the street grid from (sx,sz) to the Mos Kart gate: snap to the nearest road, follow it between junctions, then the z = 70 street east
function kartWalkRoute(sx, sz) {
  const lines = [...HZ.map(z => ({ ax: 'x', c: z, lo: -48, hi: 107 })), ...VX.map(x => ({ ax: 'z', c: x, lo: -76, hi: 120 }))];
  const pt = (l, a) => l.ax === 'x' ? [a, l.c] : [l.c, a];
  let snap = null; for (const l of lines) { const a = Math.max(l.lo, Math.min(l.hi, l.ax === 'x' ? sx : sz)), p = pt(l, a), d = Math.hypot(p[0] - sx, p[1] - sz); if (!snap || d < snap.d) snap = { l, a, p, d }; }
  const key = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), nodes = new Map(), edges = new Map(), add = p => { const k = key(p); if (!nodes.has(k)) { nodes.set(k, p); edges.set(k, []); } return k; };
  const link = (p, q) => { const a = add(p), b = add(q), d = Math.hypot(p[0] - q[0], p[1] - q[1]); edges.get(a).push([b, d]); edges.get(b).push([a, d]); };
  for (const l of lines) { const along = []; for (const o of lines) if (o.ax !== l.ax) { const a = o.c; if (a >= l.lo && a <= l.hi) along.push(a); } if (snap.l === l) along.push(snap.a); if (l.ax === 'x' && l.c === HZ[3]) along.push(107); along.sort((u, v) => u - v); for (let i = 0; i + 1 < along.length; i++) if (along[i + 1] > along[i]) link(pt(l, along[i]), pt(l, along[i + 1])); }
  link([107, HZ[3]], [109, HZ[3]]); link([109, HZ[3]], [109, w2(94, 63)[1]]);
  const from = key(snap.p), goal = key([109, w2(94, 63)[1]]), dist = new Map([[from, 0]]), prev = new Map(), todo = new Set([from]);
  while (todo.size) { let u = null; for (const k of todo) if (u === null || dist.get(k) < dist.get(u)) u = k; todo.delete(u); if (u === goal) break; for (const [v, d] of edges.get(u)) { const nd = dist.get(u) + d; if (!dist.has(v) || nd < dist.get(v)) { dist.set(v, nd); prev.set(v, u); todo.add(v); } } }
  const route = []; for (let k = goal; k; k = prev.get(k)) route.unshift(nodes.get(k)); route.unshift([sx, sz]);
  return route.map(p => new THREE.Vector3(p[0], 0, p[1]));
}
// End of the intro: the player and Danial walk together along the streets to Mos Kart, then the race begins
let esc = null, escSkipBtn = null;
function welcomeToKart() {
  const w = welcome; if (!w || !w.g) { mode = 'city'; runKart(null, { danial: true }); return; }
  showHidden(); const pts = kartWalkRoute(player.position.x, player.position.z); let L = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { L += pts[i].distanceTo(pts[i - 1]); cum.push(L); }
  welcome = null; holdCoach = true; mode = 'ui'; joy.hidden = true; joyId = null; dynScale = 1; renderer.setPixelRatio(basePR()); resize();
  const g = w.g; g.userData.rig.play('Run', .15); if (player.userData.rig) player.userData.rig.play('Run', .15);
  esc = { g, pts, cum, L, s: 0, sp: 10.5, fin: false };
  if (!escSkipBtn) { escSkipBtn = document.createElement('button'); escSkipBtn.textContent = T_('Langkau'); escSkipBtn.style.cssText = 'position:fixed;top:max(14px,env(safe-area-inset-top));right:16px;z-index:60;background:none;border:0;color:#fff;font:700 14px "Nunito",sans-serif;text-decoration:underline;opacity:.85;padding:8px'; escSkipBtn.onclick = () => escFinish(); document.body.appendChild(escSkipBtn); }
  escSkipBtn.hidden = false;
}
function escAt(s) { const e = esc; let i = 1; while (i < e.pts.length - 1 && e.cum[i] < s) i++; const a = e.pts[i - 1], b = e.pts[i], t = Math.min(1, Math.max(0, (s - e.cum[i - 1]) / Math.max(.001, e.cum[i] - e.cum[i - 1]))); const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return { x: a.x + dx * t, z: a.z + dz * t, dx: dx / l, dz: dz / l }; }
function updateEscort(dt) {
  const e = esc; if (!e || e.fin) return; e.s = Math.min(e.L, e.s + e.sp * dt);
  const p = escAt(e.s), q = escAt(Math.min(e.L, e.s + 1.2)), side = 1.5;
  player.position.set(p.x + p.dz * side, 0, p.z - p.dx * side);
  const tr = (o, dx, dz) => { let dr = Math.atan2(-dx, -dz) - o.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); o.rotation.y += dr * Math.min(1, dt * 10); };
  tr(player, p.dx, p.dz);
  const g = e.g; g.position.x += (q.x - q.dz * side - g.position.x) * Math.min(1, dt * 3); g.position.z += (q.z + q.dx * side - g.position.z) * Math.min(1, dt * 3); g.position.y = bridgeHeight(g.position.x, g.position.z); tr(g, p.dx, p.dz);
  g.userData.rig.mixer.update(dt);
  if (e.s >= e.L) escFinish();
}
function escFinish() {
  const e = esc; if (!e || e.fin) return; e.fin = true; if (escSkipBtn) escSkipBtn.hidden = true;
  fade(() => {
    city.remove(e.g); try { CB.disposeChar(e.g.userData.model); } catch (err) {} esc = null; $('app').classList.remove('cut');
    mode = 'city'; runKart(null, { danial: true });
  });
}
// After the race Danial welcomes the player at his house; from now on the player respawns here
async function homeScene(beat) {
  const g = new THREE.Group(); let ok = false; try { ok = await dressModel(g, null, true); } catch (e) {}
  S.flags.homeDone = true; save();
  const done = () => { holdCoach = false; if (homeDanial) { city.remove(homeDanial); homeDanial = null; } startCoach(); };
  if (!ok) { done(); return; }
  { const [hx, hz] = w2(99, 88.8); g.position.set(hx, 0, hz); } g.rotation.y = Math.PI / 2; city.add(g); homeDanial = g;
  const text = (beat ? 'Haha, kau menang! Sebenarnya aku bagi chance je tu. Okey, rumah aku rumah kau. Anggap macam rumah sendiri.' : 'Haha, aku menang! Tapi takpa, aku bagi jugak kau duduk rumah aku. Kawan kan. Lain kali kita lawan lagi.') + ' Mulai sekarang, bila kau sambung merayap, kau mula kat depan rumah aku ni. Dah, pergi jumpa Pok Su kat tepi sungai, dia ada kerja untuk kau. Ikut anak panah kuning.';
  npcScene({ who: 'Danial', text, npc: g, buttons: [['Terima kasih, Danial!', '', done]], end: done });
}
function stepAlong(w, dt, sp) { // move toward the current waypoint; returns false when the last one is reached
  const g = w.g, t = w.pts[w.seg]; wcT.set(t.x - g.position.x, 0, t.z - g.position.z); const L = wcT.length();
  if (L < .2) { if (w.seg >= w.pts.length - 1) return false; w.seg++; return true; }
  wcT.divideScalar(L); g.position.addScaledVector(wcT, Math.min(sp * dt, L));
  let dr = Math.atan2(-wcT.x, -wcT.z) - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * Math.min(1, dt * 10); return true;
}
function updateWelcome(dt) {
  const w = welcome; if (!w || w.loading) return; const g = w.g, rig = g.userData.rig; w.t += dt;
  rig.mixer.update(dt); g.position.y = bridgeHeight(g.position.x, g.position.z);
  if (w.phase === 'wait') { w.wait -= dt; if (w.wait <= 0) { w.phase = 'run'; g.visible = true; rig.play('Run', .05); } }
  else if (w.phase === 'run') {
    const dist = Math.hypot(player.position.x - g.position.x, player.position.z - g.position.z), sp = Math.min(17, 2.5 + Math.max(0, dist - WSTOP) * 3.2);
    if (rig.actions.Run) rig.actions.Run.timeScale = .5 + .9 * sp / 17;
    const going = dist > WSTOP + .2 && stepAlong(w, dt, sp);
    if (!going) { w.phase = 'talk'; w.tt = 0; rig.play('Idle', .25); runIntro(welcomeToKart, introLines(), 'introSeen', { city: true }); }
  } else if (w.phase === 'talk') {
    w.tt += dt; driveTalker(w.P, dt);
    let dr = Math.atan2(player.position.x - g.position.x, player.position.z - g.position.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(dr), Math.cos(dr)) * Math.min(1, dt * 6) * 0; // keeps the arrival heading
  } else if (w.phase === 'leave') { stepAlong(w, dt, 17); if (w.t > 2.6) { city.remove(g); CB.disposeChar(g.userData.model); welcome = null; return; } }
  if (w.phase === 'run' || w.phase === 'talk') { // the player turns to face Danial
    const tr = Math.atan2(g.position.x - player.position.x, g.position.z - player.position.z) + Math.PI; let dr = tr - player.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); player.rotation.y += dr * Math.min(1, dt * 5);
  }
}
function welcomeCam(dt) {
  const w = welcome, Pp = player.position, G = w.g.position, d = w.d, dist = Math.hypot(G.x - Pp.x, G.z - Pp.z), land = W > H * 1.2;
  w.side += ((w.phase === 'talk' ? w.cb.sd * w.cb.sg : 1.5 * w.cb.sg) - w.side) * Math.min(1, dt * 1.6);
  const kb = w.cb.back / 14, back = ((w.phase === 'talk' ? (land ? 9 : 12) - Math.min(2, w.tt * .1) : (land ? 10 : 14))) * kb, h = (land ? 8.5 : 16) * Math.max(.7, kb);
  wcV.set(Pp.x - d.x * back - d.z * w.side, Pp.y + h, Pp.z - d.z * back + d.x * w.side);
  cityCam.position.lerp(wcV, Math.min(1, dt * 3));
  const ahead = Math.min(dist * .6, 10); wcT.set(Pp.x + d.x * ahead, Pp.y + (land ? -.5 : 1.2), Pp.z + d.z * ahead); w.look.lerp(wcT, Math.min(1, dt * 4)); cityCam.lookAt(w.look);
}

/* ---------------- title: report, vendor, billboard ---------------- */
let fbKind = 'isu';
$('lnkFb').onclick = () => { $('fb').hidden = false; $('fbRes').textContent = ''; };
$('fbCancel').onclick = () => { $('fb').hidden = true; };
$('fbKind').onclick = e => { const b = e.target.closest('button'); if (!b) return; fbKind = b.dataset.k; [...$('fbKind').children].forEach(x => x.classList.toggle('on', x === b)); };
$('fbForm').onsubmit = async e => {
  e.preventDefault(); const msg = $('fbMsg').value.trim(), res = $('fbRes');
  if (msg.length < 5) { res.textContent = 'Tulis sikit lagi supaya kami faham.'; return; }
  if (!supabase) { res.textContent = 'Tiada sambungan ke server sekarang.'; return; }
  $('fbSend').disabled = true; res.textContent = 'Menghantar…';
  const { data, error } = await supabase.rpc('submit_feedback', { p_kind: fbKind, p_message: msg, p_contact: $('fbContact').value.trim() || null, p_page: navigator.userAgent.slice(0, 180), p_hp: $('fbWeb').value });
  $('fbSend').disabled = false;
  if (error || !data || !data.ok) { res.textContent = (data && data.error) || 'Tak dapat hantar sekarang. Cuba lagi sekejap.'; return; }
  $('fbMsg').value = ''; res.textContent = 'Terima kasih! Kami dah terima.'; setTimeout(() => { $('fb').hidden = true; }, 1400);
};
const soon = (t, d) => { $('soonT').textContent = t; $('soonD').textContent = d; $('soon').hidden = false; };
$('soonOk').onclick = () => { $('soon').hidden = true; };
$('lnkKaki').onclick = () => { if (kakiLink) window.open(kakiLink, '_blank', 'noopener,noreferrer'); };
if (supabase) supabase.rpc('kaki_rayap_link').then(({ data }) => { if (typeof data === 'string' && /^https:\/\/chat\.whatsapp\.com\//.test(data)) { kakiLink = data; updatePlayAccess(); } });
$('lnkVendor').onclick = () => { window.open('/#vendor', '_blank', 'noopener'); }; // the application form (with terms and consent) lives on merayap.my

$('startBtn').onclick = () => { if (!canPlay()) return; if (S.watak) { $('contBtn').click(); return; } if (!firstFishingGuide()) wantLandscape(); $('title').hidden = true; const toPick = () => { mode = 'title'; $('pick').hidden = false; }; toPick(); };
$('contBtn').onclick = () => {
  if (!canPlay()) return;
  if (!firstFishingGuide()) wantLandscape();
  $('title').hidden = true;
  if (!S.arrival) {
    if (S.look) showArrival();
    else openLook('arrive');
    return;
  }
  buildPlayer(); spawn(S.arrival); fade(goCity);
};
document.querySelectorAll('#pick .card').forEach(c => c.onclick = () => { S.watak = c.dataset.w; S.look = null; delete S.fresh; save(); $('pick').hidden = true; openLook('arrive'); });
const ARR = [
  { id: 'ecrl', m: 'ECRL', n: 'Stesen Tunjong', ic: '<path d="M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 11h16M7 21l2-3M17 21l-2-3"/>' },
  { id: 'bas', m: 'Bas ekspres', n: 'Terminal Bas Lembah Sireh', ic: '<path d="M5 4h14a1 1 0 0 1 1 1v12H4V5a1 1 0 0 1 1-1zM4 11h16M7 17v3M17 17v3"/>' },
  { id: 'udara', m: 'Kapal terbang', n: 'Lapangan Terbang Pengkalan Chepa', ic: '<path d="M2 13l8 2 3 7h2l-1-7 5-1c2 0 3-1 3-2s-1-2-3-2l-5 1-4-7H8l2 7-5 1-2-2H2l1 3z"/>' },
];
// little animated scenes shown after the ticket draw: a plane landing, a bus parking, the ECRL pulling in
const ASKY = '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5BB4EE"/><stop offset="1" stop-color="#FFE3B0"/></linearGradient></defs><rect width="360" height="150" fill="url(#sk)"/><circle cx="300" cy="32" r="16" fill="#FFE9A8"/><g fill="#fff" opacity=".9"><g class="cl"><ellipse cx="70" cy="34" rx="26" ry="8"/><ellipse cx="88" cy="28" rx="16" ry="8"/></g><g class="cl" style="animation-delay:-5s"><ellipse cx="205" cy="52" rx="22" ry="6"/><ellipse cx="220" cy="47" rx="13" ry="6"/></g></g>';
const ASKYLINE = '<g fill="#3F5E8C" opacity=".55"><rect x="20" y="78" width="26" height="40"/><rect x="52" y="64" width="20" height="54"/><rect x="80" y="84" width="34" height="34"/><rect x="250" y="70" width="24" height="48"/><rect x="282" y="86" width="38" height="32"/></g><g fill="#2E7D4F"><rect x="128" y="86" width="3" height="32" fill="#7A5230"/><path d="M129 86c-14 0-20 6-24 12 10-6 16-6 24-4 8-2 14-2 24 4-4-6-10-12-24-12z"/><rect x="214" y="92" width="3" height="26" fill="#7A5230"/><path d="M215 92c-12 0-17 5-20 10 8-5 13-5 20-3 7-2 12-2 20 3-3-5-8-10-20-10z"/></g>';
const SCENES = {
  udara: () => `<svg viewBox="0 0 360 150" role="img" aria-label="Kapal terbang mendarat di Lapangan Terbang Pengkalan Chepa">${ASKY}${ASKYLINE}<rect y="118" width="360" height="32" fill="#4A4F5E"/><rect y="118" width="360" height="3" fill="#FFC93C"/><g fill="#fff" opacity=".9"><rect x="14" y="134" width="30" height="4"/><rect x="74" y="134" width="30" height="4"/><rect x="134" y="134" width="30" height="4"/><rect x="194" y="134" width="30" height="4"/><rect x="254" y="134" width="30" height="4"/><rect x="314" y="134" width="30" height="4"/></g>
    <circle class="smoke" cx="150" cy="116" r="12" fill="#E8E4DC"/><circle class="smoke" cx="170" cy="117" r="9" fill="#E8E4DC" style="animation-delay:.08s"/>
    <g class="plane"><g transform="translate(-52 -22)"><path d="M6 24c0-7 8-11 24-11h62c14 0 24 4 28 11-4 6-14 10-28 10H30C14 34 6 30 6 24z" fill="#F7F3EA"/><path d="M96 14l12-14h12l-8 16z" fill="#E03E36"/><path d="M52 20l-22-20h14l30 20zM52 30l-22 16h14l30-14z" fill="#CFC8B8"/><rect x="104" y="19" width="14" height="5" rx="2" fill="#7AE2FF"/><g fill="#7AC8F2"><circle cx="38" cy="24" r="2"/><circle cx="48" cy="24" r="2"/><circle cx="58" cy="24" r="2"/><circle cx="68" cy="24" r="2"/><circle cx="78" cy="24" r="2"/></g><rect x="40" y="32" width="3" height="8" fill="#333"/><circle cx="41.5" cy="42" r="3.4" fill="#222"/><rect x="100" y="32" width="3" height="7" fill="#333"/><circle cx="101.5" cy="41" r="3" fill="#222"/></g></g></svg>`,
  bas: () => `<svg viewBox="0 0 360 150" role="img" aria-label="Bas ekspres parking di Terminal Bas Lembah Sireh">${ASKY}${ASKYLINE}<rect y="116" width="360" height="34" fill="#454A59"/><rect y="116" width="360" height="3" fill="#CFC8B8"/><g stroke="#fff" stroke-width="2.4" opacity=".85"><path d="M172 124v20M276 124v20"/></g><g fill="#fff" opacity=".7" font-family="sans-serif" font-size="8" font-weight="700"><text x="196" y="140">BAY 3</text></g>
    <g class="bus"><g transform="translate(0 -4)"><rect x="-8" y="62" width="116" height="52" rx="9" fill="#FFC93C"/><rect x="-8" y="96" width="116" height="9" fill="#E03E36"/><g fill="#7AE2FF"><rect x="0" y="70" width="18" height="16" rx="2"/><rect x="22" y="70" width="18" height="16" rx="2"/><rect x="44" y="70" width="18" height="16" rx="2"/><rect x="66" y="70" width="18" height="16" rx="2"/></g><rect class="door" x="88" y="68" width="16" height="36" rx="2" fill="#1FA5A0"/><rect class="brk" x="-10" y="92" width="5" height="9" rx="1" fill="#FF3B30"/><rect x="104" y="94" width="5" height="6" rx="1" fill="#FFF3B0"/><circle cx="16" cy="114" r="9" fill="#222"/><circle cx="16" cy="114" r="4" fill="#9AA"/><circle cx="82" cy="114" r="9" fill="#222"/><circle cx="82" cy="114" r="4" fill="#9AA"/></g></g></svg>`,
  ecrl: () => `<svg viewBox="0 0 360 150" role="img" aria-label="ECRL berhenti di Stesen Tunjong">${ASKY}${ASKYLINE}<rect y="112" width="360" height="38" fill="#3B3F4C"/><rect y="106" width="360" height="8" fill="#D9D2C2"/><rect y="106" width="360" height="2.5" fill="#FFC93C"/><g stroke="#8A8F9E" stroke-width="2"><path d="M0 134h360M0 142h360"/></g><g fill="#7A8094"><path d="M0 138h360" stroke="#7A8094" stroke-width="1" stroke-dasharray="3 6"/></g>
    <g fill="#FFF7E6"><rect x="236" y="62" width="104" height="22" rx="4"/></g><text x="288" y="77" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="800" fill="#1A1B3A">TUNJONG</text><rect x="244" y="84" width="3" height="22" fill="#8A8F9E"/><rect x="329" y="84" width="3" height="22" fill="#8A8F9E"/><circle class="blink" cx="240" cy="58" r="3" fill="#FF3B30"/>
    <g class="train"><g transform="translate(0 -2)">
      <path d="M-330 116V70c0-8 6-12 14-12h206c8 0 14 4 22 14l8 16c3 6 3 10 3 14v14z" fill="#F4F1E8"/><path d="M-330 100h260" stroke="#1FA5A0" stroke-width="9"/><path d="M-330 108h260" stroke="#E03E36" stroke-width="4"/>
      <path d="M-114 66l18 0c6 0 10 3 13 8l6 10h-37z" fill="#7AE2FF"/><g fill="#7AE2FF"><rect x="-318" y="70" width="26" height="18" rx="3"/><rect x="-282" y="70" width="26" height="18" rx="3"/><rect x="-246" y="70" width="26" height="18" rx="3"/><rect x="-210" y="70" width="26" height="18" rx="3"/><rect x="-174" y="70" width="26" height="18" rx="3"/></g>
      <g fill="#1FA5A0"><rect class="door" x="-146" y="72" width="22" height="40" rx="2"/><rect class="door" x="-226" y="94" width="1" height="1" opacity="0"/></g><rect x="-14" y="92" width="8" height="6" rx="1" fill="#FFF3B0"/>
      <g fill="#222"><circle cx="-300" cy="118" r="6"/><circle cx="-260" cy="118" r="6"/><circle cx="-190" cy="118" r="6"/><circle cx="-150" cy="118" r="6"/><circle cx="-90" cy="118" r="6"/><circle cx="-50" cy="118" r="6"/></g></g></g></svg>`,
};
const ARR_SFX = { udara: () => sfx.plane(), bas: () => sfx.bus(), ecrl: () => sfx.train() };
function showArrival() {
  if (shouldWelcome()) CB.buildDanial().catch(() => {}); // warm up Danial so his run-up scene starts without a hitch
  // The arrival draw happens only once per player; later entries skip straight to the city.
  if (S.arrival) { $('arrive').hidden = true; buildPlayer(); spawn(S.arrival); fade(goCity); return; }
  $('arrive').hidden = false; const box = $('tickets'); $('arriveBtn').hidden = true; const old = $('arrive').querySelector('.scene'); if (old) old.remove();
  box.innerHTML = ARR.map(a => `<div class="ticket" data-id="${a.id}"><div class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFF7E6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a.ic}</svg></div><div><div class="m">${a.m}</div><div class="n">${a.n}</div></div></div>`).join('');
  // The player chooses how to arrive. This happens once; the choice is saved straight away.
  const els = [...box.children]; let chosen = false;
  els.forEach((e, pick) => {
    e.setAttribute('role', 'button'); e.tabIndex = 0; e.style.cursor = 'pointer';
    const choose = () => {
      if (chosen) return; chosen = true;
      sfx.draw(); e.classList.add('hot'); els.forEach((o, j) => { if (j !== pick) o.classList.add('dim'); }); S.arrival = ARR[pick].id; save();
      setTimeout(() => { // collapse the other tickets and play the arrival scene
        els.forEach((o, j) => { if (j !== pick) o.style.display = 'none'; });
        const sc = document.createElement('div'); sc.className = 'scene'; sc.innerHTML = SCENES[S.arrival](); box.after(sc); ARR_SFX[S.arrival]();
        setTimeout(() => { $('arriveBtn').textContent = 'Turun di ' + ARR[pick].n; $('arriveBtn').hidden = false; }, 4700);
      }, 700);
    };
    e.onclick = choose; e.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(); } };
  });
}
$('arriveBtn').onclick = () => {
  $('arrive').hidden = true; buildPlayer(); spawn(S.arrival);
  if (firstFishingGuide()) { fade(goCity); return; }
  wantLandscape(); goState(); toast('Kelantan masih dalam kabus. Mula di Kota Bharu.');
};

function goState() {
  mode = 'state'; zoom = 1; yawTween = null; stateZooming = false; stateZoomT = 0;
  stateTween = null; stateTarget.copy(STATE_HOME); sz = 1; stateYaw = 0;
  checkRotate(); $('mini').hidden = true;
  if (!stateHinted) { stateHinted = true; setTimeout(() => { if (mode === 'state') toast('Seret untuk gerak · cubit untuk zum dekat/jauh', 4); }, 900); }
  $('hud').hidden = true; $('nav').hidden = false; $('prompt').hidden = true; $('hint').hidden = true;
  $('nKel').classList.add('on'); $('nKB').classList.remove('on');
  cityLabels.forEach(l => l.el.style.display = 'none'); copLabels.forEach(l => l.el.style.display = 'none');
}
let kstRoute = [];
function firstKstRoute() { // everyone starts from Danial's house now: along the Mos Kart road, down x = 50, then west on z = 32
  return [[50, 70], [50, 32], [-30, 32], [-30, 16]].map(([x, z]) => w2(x, z)); // authored on the old grid: run them through the Map v2 remap like every other coordinate
}
function goCity() {
  refreshMyCar(!myCar && !myBike);
  kstRoute = firstFishingGuide() && !S.flags.kstAsk ? firstKstRoute() : [];
  if (S.flags.introSeen && !S.flags.homeDone && !welcome) { S.flags.homeDone = true; save(); } // interrupted intro: still live at Danial's
  applyBridge(); bersih.setActive(afterKenduri()); checkChapter();
  mode = 'city'; yawTween = null; if (!firstFishingGuide() && !cityHinted && S.flags.tuto) { cityHinted = true; setTimeout(() => { if (mode === 'city') toast('Seret jari untuk berjalan. Cubit dua jari untuk zum peta.', 4.5); }, 2500); } dressCops(); startCityOyen(); if (!boatsDressed) { boatsDressed = true; dressBoats(boats); } checkRotate(); $('mini').hidden = !miniOpen; $('hud').hidden = false; $('nav').hidden = false; $('nKB').classList.add('on'); $('nKel').classList.remove('on');
  stateLabels.forEach(l => l.el.style.display = 'none'); updateHUD();
  if (shouldWelcome()) startWelcome(); else startCoach();
  if (!firstFishingGuide() && !S.seenHint && S.flags.tuto) { $('hint').hidden = false; S.seenHint = true; save(); setTimeout(() => $('hint').hidden = true, 6000); }
}
// Keep the first visit focused on one destination and one movement hint.
function startCoach() {
  if (holdCoach || !firstFishingGuide() || S.flags.tuto || S.flags.kstAsk) return;
  const el = $('coach');
  $('coachStep').textContent = 'Misi pertama';
  $('coachText').textContent = touch ? 'Sentuh dan seret untuk berjalan. Ikut anak panah ke kedai Pok Su.' : 'Guna WASD atau kekunci anak panah untuk berjalan. Ikut penunjuk arah ke kedai Pok Su.';
  $('coachNext').textContent = 'Jom!';
  $('coachNext').onclick = () => {
    el.hidden = true;
    S.flags.firstFishingGuide = true;
    S.flags.tuto = true;
    save();
  };
  el.hidden = false;
  setTimeout(() => { if (!el.hidden) { el.hidden = true; S.flags.firstFishingGuide = true; S.flags.tuto = true; save(); } }, 9000);
}
// villagers say a short line when the player walks past (Kelantan dialect)
const CHAT = ['"Apa khabar? Kau nak ke mana?"', '"Pasar Siti Khadijah ada di sana, mari tengok."', '"Kalau lapar, cuba ikan bakar di tepi sungai."', '"Hari ni panas juga, minumlah air kelapa."', '"Jangan lupa singgah Bazar Tok Guru."', '"Kau dari mana ni? Baru sampai ke?"', '"Nasi kerabu sedap di sini, serius."', '"Jalan elok-elok, kereta banyak."', '"Wakaf Che Yeh buka petang nanti."', '"Saya tolong juga kalau kau sesat."'];
let chatCool = 8, chatI = 0;
function npcChat(dt) {
  chatCool -= dt; if (chatCool > 0 || !$('sheet').hidden || mode !== 'city') return;
  for (const n of npcs) { if (n.userData.cop || !n.userData.rig) continue; if (Math.hypot(n.position.x - player.position.x, n.position.z - player.position.z) < 6) { { const line = CHAT[chatI++ % CHAT.length]; toast('Orang kampung: ' + line, 3.4); gibBurst(60 + (chatI % 9), line); } chatCool = 14; break; } }
}
function enterCity() { if (mode !== 'state' || stateZooming) return; stateZooming = true; stateZoomT = 0; }
$('nKel').onclick = () => { if (mode === 'city') fade(goState); else if (mode === 'state' && !stateZooming) { stateTween = { t: 0, p0: stateTarget.clone(), p1: STATE_HOME.clone(), z0: sz, z1: 1 }; yawTween = { t: 0, a: stateYaw, b: Math.round(stateYaw / (Math.PI * 2)) * Math.PI * 2 }; } };
$('nKB').onclick = () => { if (mode === 'state') enterCity(); };
// Compact menu: one round button that opens the other shortcuts, so the bottom of the screen stays free.
(() => {
  const nav = $('nav'), tg = $('navToggle');
  const set = open => { nav.classList.toggle('open', open); tg.setAttribute('aria-expanded', String(open)); tg.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu'); };
  tg.onclick = () => { set(!nav.classList.contains('open')); sfx.click(); };
  nav.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#navToggle, #nZoom, #nSnd')) setTimeout(() => set(false), 0); });
  document.addEventListener('pointerdown', e => { if (nav.classList.contains('open') && !e.target.closest('#nav')) set(false); });
})();
$('ppBtn').onclick = openPassport;
$('nView').onclick = () => { if (mode !== 'city' || drv) { toast(T_('Tukar pandangan semasa berjalan di bandar.'), 2.4); return; } setCityZoom(1); setWalkView((wv + 1) % 3); toast(T_(WV_NAMES[wv]) + (wv ? ' · ' + T_('seret skrin untuk pusing') : ''), 2.4); };
// Tugasan Harian panel (daily.js)
function openDaily() {
  if (mode !== 'city') { toast(T_('Tugasan Harian boleh dibuka semasa berjalan di bandar.'), 2.4); return; }
  const was = mode; mode = 'ui';
  const draw = () => {
    const st = daily(S), sk = S.flags.dstreak || { n: 0, last: '' }, live = sk.last === myDay() || sk.last === myDay(-1) ? sk.n : 0;
    const rows = st.ids.map(id => { const t = taskOf(id), p = st.prog[id] || 0; return `<div class="frow"><b>${T_(t.t)}</b><span>${p}/${t.need} · +${t.r} Pitis</span>${st.claimed[id] ? '<em>Siap</em>' : ready(S, id) ? `<button class="btn red" data-c="${id}">${T_('Tuntut')}</button>` : ''}</div>`; }).join('');
    const nt = nightTask(), nn = st.night, nOn = nightNow(), nrow = `<div class="frow" style="opacity:${nOn || nn.c || nn.p ? 1 : .7}"><b>${ic('moon')} ${T_(nt.t)}</b><span>${nn.p}/${nt.need} · +${nt.r} Pitis · ${T_('7.30 malam hingga 6.30 pagi')}</span>${nn.c ? '<em>Siap</em>' : nightReady(S) ? `<button class="btn red" data-n>${T_('Tuntut')}</button>` : nOn ? '' : `<em>${T_('Bila malam')}</em>`}</div>`;
    const KR = 'Lencana Kaki Rayap', krHave = S.items.includes(KR), krRow = kakiLink || krHave ? `<div class="frow"><b>${T_('Sertai komuniti Kaki Rayap di WhatsApp')}</b><span>${T_('Hadiah khas: Lencana Kaki Rayap (sekali sahaja, kosmetik)')}</span>${krHave ? '<em>Siap</em>' : S.flags.krOpen ? `<button class="btn red" data-k>${T_('Tuntut')}</button>` : `<button class="btn line" data-kj>${T_('Sertai')}</button>`}</div>` : '';
    const bonus = allDone(S) ? (st.bonus ? `<em>${T_('Bonus hari ini dah diambil')}</em>` : `<button class="btn red" data-b>${T_('Tuntut bonus')} +${ALL_BONUS} Pitis</button>`) : `<div class="small">${T_('Siapkan ketiga-tiganya untuk bonus')} +${ALL_BONUS} Pitis. ${T_('Hari ke-3 dan ke-7 berturut-turut dapat lebih.')}</div>`;
    const done = st.ids.filter(id => st.claimed[id]).length, possible = st.ids.reduce((n, id) => n + taskOf(id).r, 0) + ALL_BONUS, left = Math.max(0, Math.round(((new Date(myDay() + 'T00:00:00+08:00').getTime() + 864e5) - Date.now()) / 60000)), lh = Math.floor(left / 60);
    const dots = [1, 2, 3, 4, 5, 6, 7].map(i => `<div style="display:inline-flex;flex:none;width:30px;height:30px;border-radius:50%;align-items:center;justify-content:center;font:800 13px var(--body);background:${i <= live ? 'var(--gold)' : 'rgba(255,247,230,.12)'};color:${i <= live ? 'var(--ink)' : '#C9C6E8'};border:2px solid ${i === 3 || i === 7 ? 'var(--gold)' : 'transparent'}">${i}</div>`).join('');
    el.querySelector('.fpc').innerHTML = `<div class="eyebrow">${T_('Buku Misi')} · ${T_('Hari ini')}</div><div class="pill" style="font-size:22px"><span class="coin">P</span>${S.kupang} Pitis</div>
      <div class="frow" style="flex-direction:column;align-items:stretch;gap:6px;width:100%;box-sizing:border-box"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b style="font-size:15px">${T_('Target hari ini')}: ${done}/${st.ids.length} ${T_('tugasan')}</b><div style="flex:none;font:700 12px var(--body);color:#C9C6E8">${T_('Tamat dalam')} ${lh} ${T_('j')} ${left % 60} ${T_('min')}</div></div><div class="small" style="text-align:left">${T_('Habiskan semua dan tuntut sehingga')} +${possible} Pitis ${T_('(termasuk bonus)')}</div><div style="display:flex;gap:4px;justify-content:space-between">${dots}</div><div class="small" style="text-align:left">${T_('Hari berturut-turut')}: ${live}/7 · ${T_('hari ke-3 +100 Pitis, hari ke-7 +300 Pitis dan lencana')}</div></div>
      <div class="fpl">${rows}</div>${bonus}<div class="eyebrow" style="margin-top:10px">${T_('Tugasan Malam (pilihan)')}</div><div class="fpl">${nrow}</div>${krRow ? `<div class="eyebrow" style="margin-top:10px">${T_('Khas')}</div><div class="fpl">${krRow}</div>` : ''}<div class="small">${T_('Berturut-turut')}: ${live} ${T_('hari')} · ${T_('Hari ke-7 dapat')} ${T_(BADGE)}</div><div class="small">${T_('Tugasan baru setiap hari, ikut waktu Malaysia.')}</div><button class="btn" data-x>${T_('Tutup')}</button>`;
  };
  const el = overlay('fshop', '<div class="fpc"></div>', () => { mode = was === 'ui' ? 'city' : was; dailyDot(); }); draw();
  el.addEventListener('click', e => {
    const c = e.target.closest('[data-c]'), b = e.target.closest('[data-b]'), nb = e.target.closest('[data-n]'), kj = e.target.closest('[data-kj]'), kc = e.target.closest('[data-k]');
    if (kj && kakiLink) { window.open(kakiLink, '_blank', 'noopener,noreferrer'); S.flags.krOpen = 1; save(); draw(); }
    if (kc && S.flags.krOpen && !S.items.includes('Lencana Kaki Rayap')) { S.items.push('Lencana Kaki Rayap'); save(); sfx.coin(); toast(T_('Lencana Kaki Rayap diterima'), 3.5); draw(); }
    if (nb) { const r = claimNight(S); if (r) { S.kupang += r.pay; save(); updateHUD(); sfx.coin(); toast(`+${r.pay} Pitis`); draw(); } }
    if (c) { const r = claim(S, c.dataset.c); if (r) { S.kupang += r.pay; save(); updateHUD(); sfx.coin(); toast(`+${r.pay} Pitis`); draw(); } }
    if (b) { const r = claimBonus(S); if (r) { S.kupang += r.pay; save(); updateHUD(); sfx.coin(); toast(`+${r.pay} Pitis` + (r.badge ? ' · ' + T_(BADGE) : '') + ` · ${r.streak} ${T_('hari berturut-turut')}`, 4); draw(); } }
  });
}
$('nDaily').onclick = openDaily; $('dChip').onclick = openDaily; dailyDot();
// Mod Gambar: photo mode (photo.js). Freezes the walk (mode 'ui'), hides the HUD, orbit camera + time of day + filter + frame, then save or share.
let photoHook = null, photoShot = null;
$('nPhoto').onclick = () => {
  if (mode !== 'city' || drv || nsc || (welcome && !welcome.loading)) { toast(T_('Mod Gambar boleh dibuka semasa berjalan di bandar.'), 2.4); return; }
  const prevT = timeOverride, ui = ['hud', 'nav', 'mini', 'coach', 'toast'].map($).filter(Boolean); mode = 'ui'; joy.hidden = true; joyId = null;
  ui.forEach(e => { e.style.visibility = 'hidden'; }); playerRing.visible = false;
  startPhoto({ T: T_, player: () => ({ x: player.position.x, y: player.position.y, z: player.position.z, yaw: cityYaw }),
    place: () => { let best = null, bd = 45; for (const q of POIS) { if (!q.pos) continue; const d = Math.hypot(q.pos.x - player.position.x, q.pos.z - player.position.z); if (d < bd) { bd = d; best = q; } } return best ? best.name : 'Kota Bharu'; },
    onShot: () => { dAdd('photo', 1); if (nightNow()) dAdd('nphoto', 1); }, setCamHook: f => { photoHook = f; }, requestShot: f => { photoShot = f; }, time: { get: () => myMinutes(), set: v => { timeOverride = v; skyT = 0; } },
    onClose: () => { timeOverride = prevT; skyT = 0; mode = 'city'; ui.forEach(e => { e.style.visibility = ''; }); playerRing.visible = true; } });
};
$('nZoom').onclick = () => {
  if (mode === 'state') {
    if (stateZooming) return;
    const focusCity = sz >= .85;
    const target = focusCity ? new THREE.Vector3(kbPos.x, 0, kbPos.z) : STATE_HOME.clone();
    stateTween = { t: 0, p0: stateTarget.clone(), p1: target, z0: sz, z1: focusCity ? .65 : 1 };
    return;
  } if (mode==='city' && drv) { zoom=zoom>1.2?.7:zoom<.9?1:1.5; return; } toggleCityOverview(); };
$('cityZoomBtn').onclick = toggleCityOverview;

function spawn(id) {
  if (S.flags.homeDone) { const [hx, hz] = nearestWalkable(...w2(95.5, 91)); player.position.set(hx, 0, hz); player.rotation.y = Math.PI; return; } // respawn in front of Danial's house
  const p = POIS.find(q => q.spawn === id) || POIS.find(q => q.spawn === 'ecrl');
  const at = S.mission === 0 && S.flags.kstAsk && !S.flags.kstDone ? POIS.find(q => q.name === 'Ikan Bakar Pok Su').at : p.at;
  { const [fx0, fz0] = nearestWalkable(at[0], at[1]); player.position.set(fx0, 0, fz0); } player.rotation.y = 0;
}

/* ----- input ----- */
const keys = {}; window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; }); window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
const joy = $('joy'), knob = joy.querySelector('i'); let joyId = null, jx = 0, jy = 0, jdx = 0, jdy = 0;
// Controls: 'float' = joystick appears where the first finger lands, second finger turns the view; 'dual' = left half moves, right half turns the view.
// Sensitivity scales view turning and shrinks the joystick (smaller = quicker to reach full speed). Dragging the view right looks right, dragging up looks up at the sky.
const SENS = [.65, 1, 1.5], SENS_N = ['Rendah', 'Biasa', 'Tinggi'], CTL_N = { float: 'Joystick terapung', dual: 'Kiri jalan, kanan pusing' };
const sensK = () => SENS[Math.max(0, Math.min(2, S.flags.sens == null ? 1 : S.flags.sens))], joyR = () => Math.round(54 / sensK());
function lookDrag(dx, dy) { cityYaw -= dx * .0055 * sensK(); camPitch = Math.max(-1, Math.min(12, camPitch - dy * .045 * sensK())); }
// Kelantan map: drag to pan, pinch / wheel to zoom, tap a district
const cPtr = new Map(); let cPinch = null, cPinched = false;
const sPtr = new Map(); let sTap = null, sPinch = null, sRot = null, cRot = null; // sRot: mouse rotate drag; cRot: second-finger rotate in the city
const UP = new THREE.Vector3(0, 1, 0), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const stateWorldPerPx = () => { const D = Math.hypot(W > H ? 24 * .9 : 17 / (W / H) * .9, W > H ? 24 * .44 : 17 / (W / H) * .44) * sz; return 2 * D * Math.tan(19 * Math.PI / 180) / H; };
function clampTarget() { stateTarget.x = THREE.MathUtils.clamp(stateTarget.x, -5, 5); stateTarget.z = THREE.MathUtils.clamp(stateTarget.z, -6, 6); }
canvas.addEventListener('pointerdown', e => {
  if (mode === 'state' && !stateZooming) {
    stateTween = null; yawTween = null;
    if (e.button === 2 || e.shiftKey) { sRot = { id: e.pointerId, x: e.clientX }; canvas.setPointerCapture(e.pointerId); return; } // mouse: right-drag or shift-drag rotates
    sPtr.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId);
    if (sPtr.size === 1) sTap = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    else { sTap = null; const [a, b] = [...sPtr.values()]; sPinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: sz, a: Math.atan2(b.y - a.y, b.x - a.x) }; }
    return;
  }
  if (mode !== 'city') return;
  if (e.pointerType === 'touch' && canCityZoom()) {
    cPtr.set(e.pointerId,{x:e.clientX,y:e.clientY}); canvas.setPointerCapture(e.pointerId);
    // Preserve the existing walking + look gesture when the joystick is in use.
    // Two fingers resting on the scene (or already in overview) become a pinch.
    if (cPtr.size === 2 && (cityOverview() || Math.hypot(jdx,jdy) < .18)) {
      const [a,b]=[...cPtr.values()]; cPinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:zoom}; cPinched=true;
      joyId=null; jdx=jdy=0; joy.hidden=true; cRot=null; yawTween=null; return;
    }
    if (cPinched || cityOverview()) return;
  }
  if (cityOverview()) return;
  if (drv && !(e.button === 2 || e.shiftKey)) { cRot = { id: e.pointerId, x: e.clientX, y: e.clientY }; yawTween = null; canvas.setPointerCapture(e.pointerId); return; } // driving: the pads steer, dragging the scene only turns the view
  if (e.button === 2 || e.shiftKey || joyId !== null || (S.flags.ctl === 'dual' && e.clientX >= W * .5)) { cRot = { id: e.pointerId, x: e.clientX, y: e.clientY }; yawTween = null; canvas.setPointerCapture(e.pointerId); return; } // 2nd finger (joystick held) or right-drag rotates the view
  joyId = e.pointerId; jx = e.clientX; jy = e.clientY; jdx = jdy = 0; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.hidden = false; knob.style.transform = '';
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (cPtr.has(e.pointerId)) {
    const p=cPtr.get(e.pointerId); p.x=e.clientX; p.y=e.clientY;
    if (cPinched) {
      if (canCityZoom() && cPinch && cPtr.size>=2) { const [a,b]=[...cPtr.values()]; setCityZoom(pinchZoom(cPinch.z,cPinch.d,Math.hypot(a.x-b.x,a.y-b.y))); }
      return;
    }
  }
  if (mode === 'state' && sPtr.has(e.pointerId)) {
    const p = sPtr.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (sPtr.size >= 2 && sPinch) { // two fingers: pinch zooms, twist rotates
      const [a, b] = [...sPtr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
      sz = Math.max(SZ_MIN, Math.min(SZ_MAX, sPinch.z * sPinch.d / Math.max(20, d))); stateYaw += wrapA(ang - sPinch.a); sPinch.a = ang;
    } else if (sPtr.size === 1) { if (sTap && Math.hypot(e.clientX - sTap.x, e.clientY - sTap.y) > 8) sTap.moved = true; const k = stateWorldPerPx(), c = Math.cos(stateYaw), sn = Math.sin(stateYaw); stateTarget.x -= (dx * c + dy * 1.11 * sn) * k; stateTarget.z -= (-dx * sn + dy * 1.11 * c) * k; clampTarget(); }
    return;
  }
  if (mode === 'state' && sRot && e.pointerId === sRot.id) { stateYaw += (e.clientX - sRot.x) * .009; sRot.x = e.clientX; return; }
  if (mode === 'city' && cRot && e.pointerId === cRot.id) { lookDrag(e.clientX - cRot.x, e.clientY - (cRot.y == null ? e.clientY : cRot.y)); cRot.x = e.clientX; cRot.y = e.clientY; return; }
  if (e.pointerId !== joyId) return; let dx = e.clientX - jx, dy = e.clientY - jy; const l = Math.hypot(dx, dy), m = joyR(); if (l > m) { dx *= m / l; dy *= m / l; } { const f = Math.hypot(dx, dy) / m, dz = .1, k = f < dz ? 0 : Math.pow((f - dz) / (1 - dz), sensK() < 1 ? 1.4 : 1) / Math.max(f, 1e-4); jdx = dx / m * k; jdy = dy / m * k; } knob.style.transform = `translate(${dx}px,${dy}px)`; });
const endJoy = e => { if (sRot && e.pointerId === sRot.id) sRot = null; if (cRot && e.pointerId === cRot.id) cRot = null; if (e.pointerId !== joyId) return; joyId = null; jdx = jdy = 0; joy.hidden = true; };
const endState = e => {
  if (!sPtr.has(e.pointerId)) return; sPtr.delete(e.pointerId); if (sPtr.size < 2) sPinch = null;
  if (e.type === 'pointerup' && sTap && !sTap.moved && performance.now() - sTap.t < 500 && sPtr.size === 0) stateClick(e); if (sPtr.size === 0) sTap = null;
};
const endCityTouch = e => { cPtr.delete(e.pointerId); if (cPtr.size < 2) cPinch=null; if (!cPtr.size) cPinched=false; };
const releaseScenePointer = e => { endCityTouch(e); endState(e); endJoy(e); };
canvas.addEventListener('pointerup', releaseScenePointer); canvas.addEventListener('pointercancel', releaseScenePointer); canvas.addEventListener('lostpointercapture', releaseScenePointer);
window.addEventListener('blur', () => { cPtr.clear(); cPinch=null; cPinched=false; cRot=null; joyId=null; jdx=jdy=0; joy.hidden=true; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { if (mode === 'city') { e.preventDefault(); const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?H:1); if (canCityZoom()) setCityZoom(zoom * Math.exp(dy*.0022)); else if (drv) zoom=Math.max(.6,Math.min(CITY_STREET_MAX,zoom+dy*.001)); } else if (mode === 'state') { e.preventDefault(); stateTween = null; sz = Math.max(SZ_MIN, Math.min(SZ_MAX, sz * Math.exp(e.deltaY * .0015))); } }, { passive: false });
const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
function stateClick(e) {
  const r = canvas.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mv, stateCam); const hit = ray.intersectObjects(Object.values(districtMeshes))[0];
  if (!hit) return; const n = hit.object.userData.name;
  if (n === 'Kota Bharu') enterCity(); else toast(n + ' belum dibuka. Jom terokai Kota Bharu dulu.');
}

// compass: shows where north is, tap to turn the view back to north
$('compass').onclick = () => { camPitch = 0; const y = mode === 'city' ? cityYaw : stateYaw; yawTween = { t: 0, a: y, b: Math.round(y / (Math.PI * 2)) * Math.PI * 2 }; };
function updateCompass() { const show = mode === 'state' || mode === 'city', wide=cityOverview(), y = mode === 'city' ? (wide?0:cityYaw) : stateYaw; $('compass').hidden = !show; if (show) $('compass').firstElementChild.style.transform = `rotate(${y}rad)`; const b=$('cityZoomBtn'); b.hidden=!canCityZoom(); b.setAttribute('aria-pressed',String(wide)); const label=wide?'Kembali ke pemain':'Peta luas'; if (b.dataset.label!==label) { b.dataset.label=label; b.querySelector('span').textContent=T_(label); b.setAttribute('aria-label',T_(label)); } }

/* ----- vendor sheet ----- */
let nearPOI = null;
function interactAtPlace() {
  if (!nearPOI || mode !== 'city') return;
  $('coach').hidden = true;
  if (curMission()?.target === nearPOI.name) speakToMissionNpc(nearPOI);
  else if (nearPOI.name === 'Meney Gaming') speakToDanial(nearPOI);
  else openSheet(nearPOI);
}
$('enterBtn').onclick = interactAtPlace;
$('shoreFish').onclick = () => { if (mode === 'city') startKstFishing(true); };
$('cutBtn').onclick = () => { if (mode === 'city') bersih.cut(player.position); };
$('binBtn').onclick = () => { if (mode === 'city') bersih.deposit(); };
window.addEventListener('keydown', e => { if ((e.key === 'e' || e.key === 'Enter') && mode === 'city' && nearPOI && $('sheet').hidden) interactAtPlace(); if (e.key === 'Escape') closeAll(); });
/* ---------------- KST fishing quest ---------------- */
const KST_NEED = 5;
function kstText() {
  if (firstFishingGuide()) return S.flags.kstAsk ? 'Tangkap ikan pertama di kedai Pok Su' : 'Ikut anak panah ke Ikan Bakar Pok Su';
  if (S.flags.kstAsk && !S.flags.kstDone) return `Pancing ${Math.min(S.flags.kstFish || 0, KST_NEED)}/${KST_NEED} ekor ikan di sungai untuk Pok Su`;
  return null;
}
// Pok Su's first greeting depends on how the player arrived in Kota Bharu.
const ARR_GREET = {
  ecrl: 'Kau turun ECRL tadi, ya? Keretapi laju sekarang, belum sempat panas punggung dah sampai Kota Bharu.',
  bas: 'Kau naik bas jauh, ya? Mesti sakit pinggang. Mari duduk sekejap, Pok Su ada kerja senang.',
  udara: 'Kau turun dari kapal terbang, ya? Pengkalan Chepa tu jauh juga. Mesti dah lapar.',
};
// Pok Su pays you after the fishing quest: a proper talk scene with the character, not a bare overlay
function kstReward() {
  const next = S.bag ? 'Beg kau dah ada. Mari jumpa Pok Su untuk ambil joran ni.' : 'Pok Su nak bagi joran ni, tapi kau belum ada beg. Siapkan misi di Bazar Tok Guru dulu, lepas tu mari ambil.';
  sfx.coin(); toast('+100 Pitis', 3);
  npcScene({ who: 'Pok Su Mat', text: `Terima kasih! Cukup ${KST_NEED} ekor. Ini upah kau, 100 Pitis. ${next}`, npc: missionNpc, buttons: [['Terima kasih, Pok Su!', '', () => { mode = 'city'; }]], end: () => { mode = 'city'; } });
}
function kstAsk() {
  if (firstFishingGuide() && !S.flags.tuto) {
    S.flags.firstFishingGuide = true; S.flags.tuto = true; save();
  }
  sfx.bite();
  npcScene({ who: 'Pok Su Mat', text: `${ARR_GREET[S.arrival] || 'Hai!'} Pok Su nak buat kenduri besar di Wakaf Che Yeh, tapi stok ikan dah habis! Pinjam joran Pok Su ni. Pancing ${KST_NEED} ekor di tebing sebelah kedai. Pok Su bayar Pitis.`, npc: missionNpc, buttons: [
    ['Boleh, jom pancing!', '', () => { S.flags.kstAsk = 1; S.flags.kstFish = S.flags.kstFish || 0; save(); updateHUD(); startKstFishing(); }],
    ['Nanti dulu', 'line', () => toast('Pok Su Mat: "Kalau kau dah sedia, mari semula."')]] });
}
const OLD_ROD = 'Joran Lama';
function fishingWater({ x, z }) {
  if (Math.hypot(x - PAYA.x, z - PAYA.z) < PAYA.r + 5.5) return 'Paya';
  if (canalDist(x, z) < CANAL.half + 4.5) return 'Tali Air';
  if (bridgeHeight(x, z) > 0) return null;
  if (z >= -72 && z <= 96 && Math.abs(x - riverX(z)) <= 23) return 'Sungai Kelantan';
  // The coast road stops inland of the rendered sea edge at z = -87.
  if (z <= -74 && x >= -95 && x <= 210) return 'Pantai';
  return null;
}

// ---- rods, baits, fish book
const ROD_ITEM = { lama: OLD_ROD, sungai: 'Joran Sungai', laut: 'Joran Laut', dalam: 'Joran Dalam' };
// fishing context: Malaysia hour and season (shapes what bites)
const fishCtx = () => { const my = new Date(Date.now() + 8 * 3600e3); return { hour: myMinutes() / 60, season: import.meta.env.DEV && /[?&]musim=kering\b/.test(location.search) ? 'kering' : seasonOf(my.getUTCMonth()) }; };
const ownedRods = () => ROD_ORDER.filter(id => S.items.includes(ROD_ITEM[id]));
const rodFor = zone => ROD_ORDER.slice().reverse().map(id => RODS[id]).find(r => S.items.includes(ROD_ITEM[r.id]) && canFish(r.id, zone)) || null;
const baitLeft = id => id === 'cacing' ? Infinity : (S.flags.bait?.[id] || 0);
const baitNow = () => { const id = S.flags.baitSel || 'cacing'; return baitLeft(id) > 0 ? id : 'cacing'; };
const baitLabel = () => { const id = baitNow(); return 'Umpan: ' + BAITS[id].n + (id === 'cacing' ? '' : ' ×' + baitLeft(id)); };
function cycleBait() { const have = BAIT_ORDER.filter(id => baitLeft(id) > 0), i = have.indexOf(baitNow()); S.flags.baitSel = have[(i + 1) % have.length]; save(); return baitLabel(); }
function noteCatch(f) { const bk = S.flags.fishBook ||= {}, e = bk[f.n] ||= { n: 0, best: 0, zone: f.zone }; e.n++; e.best = Math.max(e.best, f.cm); }
function overlay(id, html, onClose) { // simple full-screen panel
  document.getElementById(id)?.remove(); const el = document.createElement('div'); el.id = id; el.className = 'fpanel'; el.innerHTML = html; document.body.appendChild(el);
  el.insertAdjacentHTML('beforeend', '<button class="fpx" data-x aria-label="Tutup">&times;</button>');
  el.addEventListener('click', e => { if (e.target.closest('[data-x]')) { el.remove(); onClose && onClose(); } }); return el;
}
function openFishBook() {
  const was = mode; mode = 'ui';
  openFishDex({ S, ctx: fishCtx, T: T_, onClose: () => { mode = was === 'ui' ? 'city' : was; } });
}
// ---- own bait: cast net (Jala) and trap (Bubu), plus the shop door
const BUBU_MS = /[?&]cepat\b/.test(location.search) ? 8000 : 6 * 60 * 1000;
let jalaT = 0, bubuMesh = null; const fbtn = (id, cls) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.id = id; b.hidden = true; $('shoreFish').before(b); return b; };
const jalaBtn = fbtn('jalaBtn', 'line'), bubuBtn = fbtn('bubuBtn', 'line'), shopBtn = fbtn('shopFishBtn', 'red');
function addBait(y) { const b = S.flags.bait ||= {}; for (const [k, v] of Object.entries(y)) b[k] = (b[k] || 0) + v; if (!S.flags.baitSel && Object.keys(y)[0]) S.flags.baitSel = Object.keys(y)[0]; save(); }
const fishFx = createFx(city, { onSplash: big => { try { sfx.splash && sfx.splash(big); } catch (e) {} } });
const waterLevel = zone => (zone === 'Sungai Kelantan' ? -1.3 : zone === 'Tali Air' ? CANAL.waterY : -.05);
// a spot of water in front of the player (the net and trap land there, not under their feet); null when no water is within reach
function pickWaterSpot() {
  const P = player.position, base = player.rotation.y;
  for (const da of [0, .45, -.45, .9, -.9, 1.5, -1.5, 2.3, -2.3, Math.PI]) for (const d of [5.5, 4.5, 6.5, 3.6, 7.5]) {
    const a = base + da, x = P.x - Math.sin(a) * d, z = P.z - Math.cos(a) * d, zone = fishingWater({ x, z });
    if (zone) return { x, z: zone === 'Pantai' ? Math.min(z, -89) : z, zone, wy: waterLevel(zone), face: a }; // the beach zone includes the sand: land the net in the sea itself
  } return null;
}
let fxZoom = null; const fxCam = () => {}; // (camera stays as is: pulling it back switched to the overhead view, where the net is too small to see)
const faceSpot = sp => { player.rotation.y = Math.atan2(sp.x - player.position.x, sp.z - player.position.z) + Math.PI; };
const handPos = () => { const P = player.position, a = player.rotation.y; return { x: P.x - Math.sin(a) * .5, y: P.y + 1.3, z: P.z - Math.cos(a) * .5 }; };
function buildBubuMesh() {
  const g = new THREE.Group(), wire = new THREE.MeshStandardMaterial({ color: '#B8905A', roughness: .9, flatShading: true }), cyl = new THREE.Mesh(new THREE.CylinderGeometry(.35, .3, 1.1, 8), wire); cyl.rotation.z = Math.PI / 2; cyl.position.y = .35; const fl = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshStandardMaterial({ color: '#E03E36' })); fl.position.set(.8, .35, 0); g.add(cyl, fl); return g;
}
function showBubuMesh() {
  const bu = S.flags.bubu; if (bubuMesh) { city.remove(bubuMesh); bubuMesh = null; } if (!bu) return;
  const g = buildBubuMesh(); g.position.set(bu.x, bu.wy ?? waterLevel(bu.zone) + .05, bu.z); g.userData.rest = true; city.add(g); bubuMesh = g;
}
function bubuCollect() {
  const bu = S.flags.bubu; if (!bu) return; const ctx = fishCtx(), y = baitYield(bu.zone, 2, ctx); addBait(y);
  const got = []; for (let i = 0; i < 2; i++) { if (Math.random() < .55) { let f = null; for (let k = 0; k < 6 && !f; k++) { const c = pickFish(bu.zone, 'cacing', .3, ctx); if (c.pull <= .9) f = c; } if (!f) continue; noteCatch(f); S.flags.fishTotal = (S.flags.fishTotal || 0) + 1; const st = S.flags.fishStock ||= { count: 0, value: 0 }; st.count++; st.value += f.value; got.push(f); } }
  const mesh = bubuMesh, wy0 = (bu.wy ?? waterLevel(bu.zone) + .05) - .05; bubuMesh = null; delete S.flags.bubu; save(); updateHUD(); sfx.coin();
  const txt = Object.entries(y).map(([k, v]) => `+${v} ${T_(BAIT_LABEL[k] || k)}`), fish = got.map(f => `${f.n} ${f.cm} cm`);
  const show = () => { [...txt, ...fish].forEach((t, i) => fishFx.pop(t, i)); if (!txt.length && !fish.length) fishFx.pop(T_('Bubu kosong'), 0); };
  if (mesh) { mesh.userData.rest = false; faceSpot({ x: bu.x, z: bu.z }); const h = handPos(); fishFx.haulMesh(mesh, { x: bu.x, y: mesh.position.y, z: bu.z }, { x: h.x, y: h.y - .3, z: h.z }, wy0, { done: () => { fxCam(false); show(); } }); fxCam(true); } else show();
  toast(T_('Bubu: ') + (txt.join(' · ') || T_('kosong')) + (fish.length ? ' · ' + fish.join(', ') : ''), 6);
}
function fishToolsUI(canFish) {
  if ((S.flags.bubu && !bubuMesh) || (!S.flags.bubu && bubuMesh)) showBubuMesh();
  const P = player.position, ok = mode === 'city' && !drv && !firstFishingGuide() && S.bag, water = ok ? fishingWater(P) : null, bu = S.flags.bubu;
  const showJala = ok && !!water && S.items.includes('Jala'), cd = Math.max(0, jalaT - performance.now() / 1000);
  jalaBtn.hidden = !showJala; if (showJala) { jalaBtn.textContent = cd > 0 ? T_('Jala') + ' ' + Math.ceil(cd) + 's' : T_('Tebar jala'); jalaBtn.disabled = cd > 0; }
  const nearBu = ok && bu && Math.hypot(P.x - bu.x, P.z - bu.z) < 14, left = bu ? bu.t + BUBU_MS - Date.now() : 0;
  const showBubu = ok && S.items.includes('Bubu') && ((!bu && !!water) || nearBu); bubuBtn.hidden = !showBubu;
  if (showBubu) { bubuBtn.textContent = !bu ? T_('Letak bubu') : left <= 0 ? T_('Ambil bubu') : T_('Bubu') + ' ' + Math.floor(left / 60000) + ':' + String(Math.ceil(left % 60000 / 1000) % 60).padStart(2, '0'); bubuBtn.disabled = !!bu && left > 0; }
  const nearShop = ok && Math.hypot(P.x - SHOP.at[0], P.z - SHOP.at[1]) < 6; shopBtn.hidden = !nearShop; if (nearShop) shopBtn.textContent = T_('Masuk Kedai Pancing');
  return showJala || showBubu || nearShop || void canFish;
}
const hitBtn = (b, f) => { let t = 0; const g = e => { e && e.preventDefault && e.preventDefault(); const n = performance.now(); if (n - t < 400) return; t = n; f(); }; b.addEventListener('pointerup', g); b.addEventListener('click', g); };
hitBtn(jalaBtn, async () => {
  if (jalaT > performance.now() / 1000 || fishFx.busy()) return; const sp = pickWaterSpot(); if (!sp) return;
  const was = mode; mode = 'ui'; faceSpot(sp); fxCam(true);
  const r = await playJala({ zone: sp.zone, ctx: fishCtx, T: T_, run: () => new Promise(res => { const h = handPos(); fishFx.tossNet(h, { x: sp.x, y: sp.wy, z: sp.z }, sp.wy, { done: res }); }) });
  fxCam(false); mode = was === 'ui' ? 'city' : was; addBait(r.yield); jalaT = performance.now() / 1000 + 20; sfx.coin();
  const items = Object.entries(r.yield).map(([k, v]) => `+${v} ${T_(BAIT_LABEL[k] || k)}`);
  if (items.length) items.forEach((t, i) => fishFx.pop(t, i)); else fishFx.pop(T_('Jala kosong. Cuba lagi.'), 0);
});
hitBtn(bubuBtn, () => {
  const bu = S.flags.bubu; if (fishFx.busy()) return;
  if (!bu) {
    const sp = pickWaterSpot(); if (!sp) { toast(T_('Cari tepi air dulu.'), 2); return; }
    faceSpot(sp); S.flags.bubu = { x: sp.x, z: sp.z, zone: sp.zone, wy: sp.wy + .05, t: Date.now() }; save();
    if (bubuMesh) { city.remove(bubuMesh); bubuMesh = null; }
    const g = buildBubuMesh(); bubuMesh = g; g.userData.rest = false; const h = handPos();
    fishFx.dropMesh(g, h, { x: sp.x, y: sp.wy + .35, z: sp.z }, sp.wy, { done: () => { g.userData.rest = true; fxCam(false); } }); fxCam(true);
    toast(T_('Bubu dah diletak. Balik semula selepas 6 minit.'), 4);
  } else if (bu.t + BUBU_MS <= Date.now()) bubuCollect();
});
hitBtn(shopBtn, () => openFishShop('Pak Leh'));
showBubuMesh();
// KB Tackle interior: the keeper is a dressed character model built once; every shop action reuses the normal shop panel
let tackleKeeper = null, tackleOpen = false;
async function startTackle(p) {
  if (tackleOpen) return; tackleOpen = true; mode = 'ui'; joy.hidden = true; joyId = null;
  if (!tackleKeeper) { tackleKeeper = new THREE.Group(); try { await dressModel(tackleKeeper, { style: 'kn', cv: 'mb', sex: 'l', head: 'none', acc: 'none' }); } catch (e) {} }
  giveStamp(p, true);
  const tk = openTackle({ T: T_, keeper: tackleKeeper, onClose: () => { tackleOpen = false; mode = 'city'; updateHUD(); },
    onHotspot: id => { if (id === 'sell' && !S.flags.fishStock?.count) { toast(T_('Tiada ikan untuk dijual.'), 2.5); return; } openFishShop('KB Tackle', id === 'sell' ? '' : id, () => { mode = 'ui'; }); } });
  window.__tk = tk;
}
// Min House Camp activity menu: two cards (kayak, ATV). Games open as they are built.
function openCamp() {
  const was = mode; mode = 'ui';
  const A = [['kayak', 'Kayak', 'Slalom sungai: lalui pintu, tunggang arus dan pusaran, elak tiang. Malam: kelip-kelip.', 'kayak'], ['atv', 'ATV', 'Redah lumpur dan bukit, ikut pos semak.', 'atv']];
  const el = overlay('fshop', '<div class="fpc"></div>', () => { mode = was === 'ui' ? 'city' : was; });
  const open = id => { const f = { kayak: startKayak, atv: startAtv }[id]; if (f) { el.remove(); f(); } else toast(T_('Dibuka tidak lama lagi di Min House Camp.'), 3); };
  el.querySelector('.fpc').innerHTML = `<div class="eyebrow">Min House Camp</div><div class="tag" style="font-size:30px">${T_('Pilih aktiviti')}</div><div class="fpl">${A.map(a => `<div class="frow"><div style="display:flex;gap:12px;align-items:center">${ic(a[0], 44)}<div><b style="display:block">${T_(a[1])}</b><span style="display:block">${T_(a[2])}</span></div></div><button class="btn red" data-a="${a[3]}">${T_('Main')}</button></div>`).join('')}</div><button class="btn" data-x>${T_('Tutup')}</button>`;
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) open(b.dataset.a); });
}
function openFishShop(owner = 'Pok Su', tab = '', after = null) {
  const was = mode; mode = 'ui'; closeSheet();
  const draw = () => {
    const rods = ['sungai', 'laut', 'dalam'].map(id => { const r = RODS[id], own = S.items.includes(ROD_ITEM[id]); return `<div class="frow"><b>${r.n}</b><span>${r.note}</span>${own ? '<em>Dah ada</em>' : `<button class="btn line" data-buy="rod:${id}" ${S.kupang < r.price ? 'disabled' : ''}>${r.price} Pitis</button>`}</div>`; }).join('');
    const baits = BAIT_ORDER.filter(id => id !== 'cacing').map(id => { const b = BAITS[id]; return `<div class="frow"><b>${b.n} ×${b.pack}</b><span>${b.note} Ada: ${baitLeft(id)}</span><button class="btn line" data-buy="bait:${id}" ${S.kupang < b.price ? 'disabled' : ''}>${b.price} Pitis</button></div>`; }).join('');
    const LAMP = 'Lampu Kepala', tools = [...(owner === 'KB Tackle' ? [[LAMP, 250, 'Lampu LED dipakai di kepala. Wajib untuk memancing di tali air, paya dan sungai waktu malam (7.30 malam hingga 6.30 pagi). Sinarnya menerangi air.']] : []), ['Jala', 200, 'Tebar di tepi air untuk dapat udang, anak ikan dan sotong umpan.'], ['Bubu', 300, 'Letak di tepi air, ambil semula selepas 6 minit. Dapat umpan dan kadang-kadang tangkapan.']].map(([it, price, note]) => `<div class="frow"><b>${it}</b><span>${note}</span>${S.items.includes(it) ? '<em>Dah ada</em>' : `<button class="btn line" data-buy="tool:${it}" ${S.kupang < price ? 'disabled' : ''}>${price} Pitis</button>`}</div>`).join('');
    const stock = S.flags.fishStock?.count ? `<button class="btn" data-sell>Jual ${S.flags.fishStock.count} ekor ikan · +${S.flags.fishStock.value} Pitis</button>` : '<div class="small">Tiada ikan untuk dijual.</div>';
    el.querySelector('.fpc').innerHTML = `<div class="eyebrow">Kedai Pancing · ${owner}</div><div class="pill" style="font-size:22px"><span class="coin">P</span>${S.kupang} Pitis</div><h5 data-tab="rod">Joran</h5><div class="fpl">${rods}</div><h5 data-tab="bait">Umpan</h5><div class="fpl">${baits}</div><h5 data-tab="tool">Alat tangkap umpan</h5><div class="fpl">${tools}</div>${stock}<button class="btn line" data-wp>Tunjuk arah ke Paya Kampung</button><button class="btn ghost" data-book>Buku Ikan</button><button class="btn" data-x>Tutup</button>`;
  };
  const el = overlay('fshop', '<div class="fpc"></div>', () => { mode = was === 'ui' ? 'city' : was; after && after(); }); draw(); if (owner === 'KB Tackle') el.style.background = 'rgba(14,12,34,.96)';
  if (tab) setTimeout(() => el.querySelector(`[data-tab="${tab}"]`)?.scrollIntoView({ block: 'start' }), 30);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-buy]'), sell = e.target.closest('[data-sell]');
    if (b) { const [kind, id] = b.dataset.buy.split(':'), price = kind === 'rod' ? RODS[id].price : kind === 'tool' ? ({ Jala: 200, Bubu: 300, 'Lampu Kepala': 250 }[id] || 300) : BAITS[id].price; if (S.kupang < price) return; S.kupang -= price; if (kind === 'tool') S.items.push(id); else if (kind === 'rod') S.items.push(ROD_ITEM[id]); else { (S.flags.bait ||= {})[id] = (S.flags.bait[id] || 0) + BAITS[id].pack; S.flags.baitSel = id; } save(); updateHUD(); sfx.coin(); draw(); }
    if (sell) { const { count = 0, value = 0 } = S.flags.fishStock || {}; if (!count) return; delete S.flags.fishStock; S.kupang += value; save(); updateHUD(); sfx.coin(); toast(`Jual ${count} ekor ikan · +${value} Pitis`); draw(); }
    if (e.target.closest('[data-book]')) { el.remove(); openFishBook(); }
    if (e.target.closest('[data-wp]')) { S.wp = PAYA.name; save(); updateHUD(); toast('Anak panah ditetapkan ke Paya Kampung.', 3); }
  });
}
function kstTrade() {
  if (!S.bag) {
    toast('Pok Su Mat: “Siapkan misi Bazar Tok Guru untuk dapat beg. Lepas tu mari ambil joran.”', 5);
    return;
  }
  if (!S.items.includes(OLD_ROD)) {
    S.items.push(OLD_ROD);
    S.wp = 'Tali Air Pasir Tumboh';
    save(); updateHUD(); sfx.coin();
    closeSheet();
    mode = 'ui';
    const el = $('talk');
    el.hidden = false;
    el.innerHTML = `<div class="eyebrow">Pok Su Mat</div><div class="tag" style="font-size:25px;max-width:520px">“Ni Joran Lama Pok Su. Joran Lama sesuai di tali air Pasir Tumboh. Kalau kau dapat ikan, mari jual di Pok Su. Bila dah ada duit, beli Joran Sungai di kedai Pok Su.”</div><button class="btn" id="kstTradeOk">Simpan dalam beg</button>`;
    $('kstTradeOk').onclick = () => { el.hidden = true; mode = 'city'; };
    return;
  }
  const { count = 0, value = 0 } = S.flags.fishStock || {};
  if (!count) return;
  delete S.flags.fishStock;
  S.kupang += value;
  save(); updateHUD(); sfx.coin();
  closeSheet();
  toast(`Jual ${count} ekor ikan kepada Pok Su Mat · +${value} Pitis`);
}

function startKstFishing(free, preview = false) {
  const sea = startKstFishing._sea || null; // set by the boat trip: fish at a sea spot
  const water = sea ? 'Laut Dalam' : free ? fishingWater(player.position) : null;
  if (free && !preview && !sea && (!S.bag || !S.items.includes(OLD_ROD) || !water)) {
    toast('Bawa joran ke tali air, paya, tebing sungai atau pantai untuk memancing.');
    return;
  }
  if (free && !preview && !sea && nightNow() && ['Tali Air', 'Paya', 'Sungai Kelantan'].includes(water) && !S.items.includes('Lampu Kepala')) {
    toast('Terlalu gelap untuk memancing. Beli Lampu Kepala di KB Tackle dahulu.', 5); return;
  }
  if (free && !preview && !sea && !rodFor(water)) {
    toast(water === 'Pantai' ? 'Pantai perlukan Joran Laut. Beli di kedai Pok Su.' : water === 'Sungai Kelantan' ? 'Sungai perlukan Joran Sungai. Beli di kedai Pok Su. Joran Lama sesuai di tali air dan paya.' : 'Tiada joran sesuai.', 5);
    return;
  }
  if (free && !preview && water === 'Pantai' && rodFor('Pantai') && !S.flags.jetiHint) { S.flags.jetiHint = 1; save(); toast('Mahu ke laut? Naik bot nelayan di Jeti Kuala Besar.', 5); }
  $('coach').hidden = true;
  mode = 'fishing'; joy.hidden = true; joyId = null;
  const quest = !free && S.flags.kstAsk && !S.flags.kstDone;
  const zone = quest ? 'Sungai Kelantan' : (sea ? 'Laut Dalam' : (water || 'Sungai Kelantan')), rod = quest ? RODS.lama : sea ? (RODS[ROD_ORDER.slice().reverse().find(id => S.items.includes(ROD_ITEM[id]))] || RODS.laut) : (rodFor(zone) || RODS.lama);
  startFishing({ zone, rod, lamp: S.items.includes('Lampu Kepala'), ctx: fishCtx, prevBest: f => S.flags.fishBook?.[f.n]?.best || 0, isNew: f => !S.flags.fishBook?.[f.n], bait: baitNow, baitLabel, cycleBait, onCast: id => { if (id !== 'cacing' && S.flags.bait?.[id] > 0) { S.flags.bait[id]--; save(); } },
    firstCatch: quest && !S.flags.kstFish, need: quest ? KST_NEED : 0, have: quest ? (S.flags.kstFish || 0) : 0, title: quest ? 'Untuk Pok Su' : sea ? sea.spot.name : zone || 'Memancing', spot: sea && sea.spot,
    storedCatch: free && !preview,
    onCatch: f => {
      if (preview) return;
      S.flags.fishTotal = (S.flags.fishTotal || 0) + 1; noteCatch(f); dAdd('fish', 1); if (nightNow()) dAdd('nfish', 1); if (sea) dAdd('sea', 1); if (zone === 'Tali Air') { const tp = POIS.find(q => q.name === 'Tali Air Pasir Tumboh'); if (tp) giveStamp(tp, true); }
      if (quest) {
        S.flags.kstFish = (S.flags.kstFish || 0) + 1;
        S.kupang += f.value;
      } else {
        const stock = S.flags.fishStock ||= { count: 0, value: 0 };
        stock.count++; stock.value += f.value;
      }
      save(); updateHUD();
    },
    onDone: () => {
      if (!quest || S.flags.kstDone) return;
      S.flags.kstDone = true; S.kupang += 100;
      if (S.mission === 0) S.mission = 1;
      const kst = POIS.find(q => q.name === 'Ikan Bakar Pok Su');
      if (kst) giveStamp(kst, true);
      save(); updateHUD(); kstReward();
    },
    onClose: () => { mode = sea ? 'ui' : 'city'; updateHUD(); if (sea && sea.done) sea.done(); } });
}
/* ---------------- test menu: merayap.my/kb/?ujian, or tap the version line five times ---------------- */
(function () {
  if (!import.meta.env.DEV) return;
  const open = () => {
    if (!canPlay()) return;
    let el = document.getElementById('testmenu'); if (el) { el.remove(); return; }
    el = document.createElement('div'); el.id = 'testmenu';
    const goto = poi => { ensureCity(); const q = POIS.find(x => x.name === poi); if (q) { player.position.set(q.at[0], 0, q.at[1]); toast('Di ' + q.name); } };
    const acts = [
      ['Minigame', [['Lumba kart', () => { ensureCity(); runKart(); }], ['Lumba online (bilik)', () => { ensureCity(); runKartOnline(); }], ['Memancing (bebas)', () => { ensureCity(); startKstFishing(true, true); }], ['Quest KST (Pok Su Mat)', () => { ensureCity(); S.flags.kstAsk = 0; S.flags.kstDone = false; S.flags.kstFish = 0; save(); kstAsk(); }], ['Panggang ikan', () => { ensureCity(); startGrill(POIS.find(q => q.name === 'Ikan Bakar Pok Su')); }], ['Ujian lesen JPJ', () => { ensureCity(); startLicence(POIS.find(q => q.name.includes('JPJ'))); }]]],
      ['Paparan', [['Ketibaan', () => { S.arrival = null; $('title').hidden = true; showArrival(); }], ['Rupa kau', () => { ensureCity(); openLook('city'); }], ['Profil', () => { ensureCity(); openProfile(); }], ['Pasport', () => { ensureCity(); openPassport(); }], ['Cop baru (pop)', () => { const q = POIS[Math.floor(Math.random() * POIS.length)]; stampPop(q.stamp); }]]],
      ['Masa', [['Pagi 9.00', () => { timeOverride = 540; skyT = 0; }], ['Petang 4.30', () => { timeOverride = 990; skyT = 0; }], ['Senja 6.10', () => { timeOverride = 1090; skyT = 0; }], ['Malam 10.00', () => { timeOverride = 1320; skyT = 0; }], ['Masa sebenar', () => { timeOverride = null; skyT = 0; }]]],
      ['Pitis & cop', [['+1000 pitis', () => { S.kupang += 1000; save(); updateHUD(); }], ['Semua cop', () => { POIS.forEach(q => { if (!S.stamps.includes(q.stamp)) S.stamps.push(q.stamp); }); save(); updateHUD(); }], ['Buka beg & lesen', () => { S.bag = true; S.licence = true; save(); updateHUD(); }], ['Reset simpanan', () => { if (confirm('Padam semua simpanan di peranti ini?')) { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); } }]]],
    ];
    el.innerHTML = '<div class="tmc"><div class="tmh"><b>Menu ujian</b><button id="tmX">&times;</button></div>' + acts.map(([h, bs], i) => `<h5>${h}</h5><div class="tmg">${bs.map(([n], j) => `<button data-i="${i}" data-j="${j}">${n}</button>`).join('')}</div>`).join('') + `<h5>Pergi ke</h5><div class="tmg"><select id="tmSel">${POIS.map(q => `<option>${q.name}</option>`).join('')}</select><button id="tmGo">Pergi</button></div></div>`;
    document.body.appendChild(el);
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'tmX') { el.remove(); return; } if (b.id === 'tmGo') { goto($('tmSel').value); el.remove(); return; } if (b.dataset.i !== undefined) { el.remove(); acts[+b.dataset.i][1][+b.dataset.j][1](); } };
  };
  function ensureCity() { if (mode === 'city') return; S.watak = S.watak || 'pelancong'; $('title').hidden = true; ['pick', 'arrive', 'look', 'sheet'].forEach(id => { const e = $(id); if (e) e.hidden = true; }); buildPlayer(); if (mode === 'title' || mode === 'state' || mode === 'look') { spawn(S.arrival || 'ecrl'); goCity(); } }
  const show = () => { if (document.getElementById('tmBtn')) return; const b = document.createElement('button'); b.id = 'tmBtn'; b.textContent = 'Ujian'; b.onclick = open; document.body.appendChild(b); };
  if (/[?&]ujian\b/.test(location.search)) show();
  let taps = 0, tT = 0; $('verLine').addEventListener('click', () => { const n = performance.now(); taps = n - tT < 900 ? taps + 1 : 1; tT = n; if (taps >= 5) { taps = 0; show(); toast('Menu ujian dibuka (butang Ujian)'); } });
})();
/* ---------------- Mos Kart race ---------------- */
let raceCtl = null;
const KART_BOTS = [{ style: 'kn', cv: 'mc', sex: 'l', head: 'topi', acc: 'none' }, { style: 'kk', cv: 'Mage', sex: 'p', head: 'tudung', hj: 7, acc: 'none' }, { style: 'kn', cv: 'fb', sex: 'p', head: 'none', acc: 'none' }];
const FPS_DAILY_CAP = 150; // Pitis a player can earn from Arena Meney per day (cosmetic currency, keeps progress meaningful)
function runFps() {
  if (mode === 'fps') return; mode = 'fps'; joy.hidden = true; joyId = null; $('coach').hidden = true; wantLandscape(); const hidden = ['hud', 'nav', 'mini', 'compass', 'prompt', 'hint'].filter(id => $(id) && !$(id).hidden); hidden.forEach(id => { $(id).hidden = true; });
  const back = () => { mode = 'city'; hidden.forEach(id => { $(id).hidden = false; }); updateHUD(); };
  playFps({ nick: S.nick || (ACCT_NAME ? ACCT_NAME.split(' ')[0] : 'Pemain'), onClose: back, onExit: r => { back(); if (r && r.reward) { dAdd('fps', 1); const day = new Date().toISOString().slice(0, 10), fd = S.flags.fpsDay && S.flags.fpsDay.d === day ? S.flags.fpsDay : (S.flags.fpsDay = { d: day, n: 0 }); r.reward = Math.max(0, Math.min(r.reward, FPS_DAILY_CAP - fd.n)); fd.n += r.reward; if (!r.reward) { toast(T_('Had Pitis FPS hari ini dah penuh. Datang semula esok!')); return; } S.kupang += r.reward; const mp = POIS.find(q => q.name === 'Meney Gaming'); if (mp) giveStamp(mp, true); S.flags.fpsKills = (S.flags.fpsKills || 0) + (r.kills || 0); save(); updateHUD(); toast(T_('Arena Meney') + ': ' + r.kills + ' kill · +' + r.reward + ' Pitis'); } } });
}
const clubState = () => (S.flags.club = Object.assign({ joined: false, races: 0, wins: 0, best: 0, col: '#E03E36', num: 7 }, S.flags.club));
// Google blocks sign-in inside app webviews (TikTok, Instagram, Facebook...): tell the player to open the link in a real browser instead.
function loginGoogle() {
  if (!isInAppBrowser()) { signInWithGoogle(); return; }
  const url = location.origin + location.pathname;
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML = '<div style="background:#fff;color:#222;border-radius:14px;max-width:340px;padding:18px;font:15px/1.45 system-ui,sans-serif"><b style="font-size:17px">Buka dalam Chrome atau Safari</b><p>Google tak benarkan log masuk dalam aplikasi ini (TikTok, Instagram, Facebook). Salin pautan di bawah, lalu buka dalam Chrome atau Safari.</p><input readonly style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #bbb;border-radius:8px;font-size:14px" value="' + url + '"><div style="display:flex;gap:8px;margin-top:12px"><button id="iabCopy" style="flex:1;padding:11px;border:0;border-radius:9px;background:#E03E36;color:#fff;font-weight:700">Salin pautan</button><button id="iabClose" style="padding:11px 14px;border:1px solid #bbb;border-radius:9px;background:#fff">Tutup</button></div></div>';
  document.body.appendChild(d);
  d.querySelector('#iabClose').onclick = () => d.remove();
  d.querySelector('#iabCopy').onclick = async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = 'Disalin!'; } catch (er) { d.querySelector('input').select(); e.target.textContent = 'Tekan lama, salin'; } };
}
startErrorReporting('game');
async function submitTa(res, setMsg) { // Time Attack: the best lap goes to the server board (range and rate checked there); a personal best is also kept on the phone
  const cl = clubState(); if (res.bestMs && (!cl.taBest || res.bestMs < cl.taBest)) { cl.taBest = res.bestMs; save(); }
  if (!res.bestMs) { setMsg(T_('Tiada pusingan lengkap untuk dihantar.')); return; }
  try {
    if (!supabase || !await ensureSession()) throw new Error(T_('Papan skor perlukan sambungan internet.'));
    const { error } = await supabase.rpc('kart_submit_lap', { p_ms: res.bestMs }); if (error) throw error;
    setMsg(T_('Masa dihantar ke papan skor. Tengok kedudukan di Paddock Club.'));
  } catch (e) { setMsg((e && e.message) || T_('Masa belum dapat dihantar.')); }
}
function enterPaddock() { // Mos Kart: the Paddock Club first, the grid from there
  if (!kartPath || raceCtl) return; mode = 'ui'; joy.hidden = true; joyId = null;
  import('./paddock.js').then(m => m.openPaddock({ club: clubState(), save, toast, onRace: () => { mode = 'city'; runKart(); }, onOnline: () => { mode = 'city'; runKartOnline(); }, onTimeAttack: () => { mode = 'city'; runKart(null, { timeAttack: true }); }, onOpen: (ownedCar('car') || ownedCar('bike')) ? () => { mode = 'city'; runKart(null, { open: true }); } : null, onClose: () => { mode = 'city'; joy.hidden = false; } })).catch(() => { mode = 'city'; runKart(); });
}
function runKartOnline() {
  if (!kartPath || raceCtl) return; mode = 'ui'; joy.hidden = true; joyId = null; const look = ensureLook();
  openLobby({ nick: S.nick || (ACCT_NAME ? ACCT_NAME.split(' ')[0] : 'Pemain'), look, onStart: net => { mode = 'city'; runKart(net); }, onClose: () => { mode = 'city'; } });
}
// Open Race: the owned car or scooter, with speed/handling scaled to the circuit (unranked, no Pitis)
function openVehicle() {
  const oc = ownedCar('car') || ownedCar('bike'); if (!oc) return null; const T = CARS[oc.type];
  return { make: () => buildCar(oc.type, oc.color, oc), mul: Math.max(.85, Math.min(1.45, .85 + (T.max - 26) * .0215)) * (1 + .03 * (oc.eng || 0)), acc: Math.max(.9, Math.min(1.5, T.acc / 16)) * (1 + .03 * (oc.eng || 0)), turn: Math.max(.8, Math.min(1.3, T.turn / 2.05)), scale: T.bike ? 1 : oc.type === 'formula' ? .65 : .72 };
}
function runKart(net, opts = {}) {
  if (!kartPath || raceCtl) return; { const tb = document.getElementById('tmBtn'); if (tb) tb.style.display = 'none'; } mode = 'kart'; joy.hidden = true; joyId = null; wantLandscape();
  player.visible = false; playerRing.visible = false; npcs.forEach(n => { n.visible = false; }); karts.forEach(k => { k.visible = false; });
  ['hud', 'nav', 'mini', 'compass', 'prompt', 'hint'].forEach(id => { const e = $(id); if (e) e.hidden = true; }); cityLabels.forEach(l => l.el.style.display = 'none'); copLabels.forEach(l => l.el.style.display = 'none');
  if (opts.timeAttack && supabase) ensureSession().then(ok => ok && supabase.rpc('kart_start')).catch(() => {}); // server clock for the lap-time check
  raceCtl = startRace({ net, scene: city, path: kartPath, look: ensureLook(), kartColor: clubState().col, kartNum: clubState().num, timeAttack: !!opts.timeAttack, vehicle: opts.open ? openVehicle() : null, onTaResult: submitTa, botLooks: KART_BOTS, rival: opts.danial ? { n: 'Danial', c: '#A7FF1B', skill: 1 } : null, noAgain: !!opts.danial, buildDriver: async (look, isPlayer, rival) => { try { const c = await ((isPlayer && isDanial()) || rival ? CB.buildDanial() : CB.buildChibi(look)); return { root: c.root, rig: c.rig }; } catch (e) { return null; } },
    onFrame: me => { sun.position.set(me.x - 40, 80, me.z + 30); sun.target.position.set(me.x, 0, me.z); },
    onExit: res => {
      raceCtl = null; { const tb = document.getElementById('tmBtn'); if (tb) tb.style.display = ''; } player.visible = true; playerRing.visible = true; npcs.forEach(n => { n.visible = true; }); karts.forEach(k => { k.visible = true; }); { const [kx, kz] = nearestWalkable(...w2(94, 63)); player.position.set(kx, 0, kz); }
      if (res && res.ta) { if (res.again) { mode = 'city'; runKart(null, { timeAttack: true }); return; } goCity(); enterPaddock(); return; }
      if (res && res.place && !opts.danial && !opts.open) { const cl = clubState(); cl.races++; if (res.place === 1) cl.wins++; cl.best = cl.best ? Math.min(cl.best, res.place) : res.place; if (!net) save(); }
      if (res && res.reward) { S.kupang += res.reward; dAdd('kart', 1); const kp = POIS.find(q => q.name === 'Mos Kart'); if (kp) giveStamp(kp, true); S.flags.raceBest = Math.min(S.flags.raceBest || 9, res.place); save(); updateHUD(); toast('Tempat ' + res.place + '  ·  +' + res.reward + ' pitis', 4); }
      if (opts.danial) { const [hx, hz] = nearestWalkable(...w2(95.5, 91)); player.position.set(hx, 0, hz); player.rotation.y = Math.PI; goCity(); homeScene(!!(res && res.beat)); return; }
      if (res && res.again && !net) { mode = 'city'; runKart(null, opts.open ? { open: true } : {}); return; }
      if (/[?&]lumba\b/.test(location.search)) { location.reload(); return; }
      goCity();
    } });
}
function openSheet(p) {
  if (firstFishingGuide() && p.name === 'Ikan Bakar Pok Su') {
    if (S.flags.kstAsk) startKstFishing();
    else kstAsk();
    return;
  }
  mode = 'ui'; $('prompt').hidden = true; joy.hidden = true; joyId = null;
  const vendor = p.kind === 'v', has = S.stamps.includes(p.stamp);
  $('sheetIn').innerHTML = `<div class="grab"></div>
    ${vendor ? '<span class="ok">&#10003; Kedai sebenar</span>' : `<span class="ok" style="background:#FFE6A3;color:#7A4A0E">${p.sub}</span>`}
    <div style="font:800 28px/1.05 var(--display)">${p.name}</div>
    ${(() => { const st = shopStatus(p); return st ? `<div class="stat ${st.kind}">&#9679; ${st.msg}</div>${p.hoursText ? `<div style="font:700 12.5px/1.3 var(--body);color:#7A6E8E">${p.hoursText}</div>` : ''}` : ''; })()}
    ${p.name === 'KB Mall' ? '<div id="mallCatalog"></div>' : p.mg ? `<div class="mg"><div class="coin" style="width:46px;height:46px;font-size:18px;border-radius:14px">&#9654;</div><div><div style="font:800 11px/1 var(--body);letter-spacing:.12em;text-transform:uppercase;color:var(--gold)">${p.isEvent ? 'Acara' : 'Minigame'}</div><div style="font:800 19px/1.15 var(--display)">${p.mg}</div><div style="font:700 13px/1.35 var(--body);color:var(--muted)">${p.desc}</div></div></div>` : `<div style="font:700 15px/1.45 var(--body);color:#5A4E6E">Mercu tanda Kota Bharu. Singgah untuk dapat cop dalam Pasport Merayap.</div>`}
    <div style="font:700 13.5px/1.3 var(--body);color:#5A4E6E">Cop pasport: <b style="color:var(--ink)">${has ? 'Dah dapat' : 'Belum dapat'}</b></div>
    ${p.name === 'Ikan Bakar Pok Su' && !S.flags.kstDone ? `<button class="btn red" id="fishBtn">${S.flags.kstAsk ? 'Pancing ikan (' + (S.flags.kstFish || 0) + '/' + KST_NEED + ')' : 'Pok Su Mat nak jumpa kau'}</button>` : ''}
    ${p.mg ? `<button class="btn ${p.name === 'Ikan Bakar Pok Su' && !S.flags.kstDone ? 'line' : 'red'}" id="playBtn">${p.game === 'penalties' ? 'Buka acara stadium' : p.game === 'grill' || p.game === 'kopi' ? 'Main sekarang' : p.game === 'boat' ? 'Naik bot · 100 Pitis' : p.game === 'licence' ? (S.licence ? 'Ambil ujian semula' : 'Ambil ujian lesen') : p.game === 'talk' ? (S.flags[p.talk.key] ? 'Sembang lagi (dah selesai)' : 'Bantu sekarang') : p.game === 'kart' ? 'Masuk Paddock Club' : p.game === 'fps' ? 'Main Arena Meney' : p.game === 'fishspot' ? 'Memancing di sini' : p.game === 'bikes' ? 'Masuk bilik pameran' : p.game === 'cars' ? 'Masuk bilik pameran' : p.game === 'tackle' ? 'Masuk kedai' : p.game === 'seni' ? 'Masuk Bengkel Batik' : p.game === 'repair' ? 'Mula repair' : 'Main (akan datang)'}</button>` : ''}
    ${p.game === 'kart' ? '<button class="btn line" id="kartNet">Lumba dengan kawan (online)</button>' : ''}
    ${vendor ? `<div class="grid2"><button class="btn line" id="shopBtn">Lihat Kedai</button><button class="btn line" id="dirBtn">Arah ke Kedai</button></div><div style="font:700 11.5px/1.3 var(--body);color:#7A6E8E">Kedudukan dalam game anggaran, dalam daerah yang betul. Butang Arah guna alamat kedai sebenar.</div>` : ''}
    ${p.name === 'Ikan Bakar Pok Su' && (S.flags.kstDone || S.bag) && !S.items.includes(OLD_ROD) ? `<button class="btn line" id="kstTrade">${S.bag ? 'Ambil Joran Lama' : 'Tanya Pok Su Mat tentang joran'}</button>` : ''}
    ${p.name === 'Ikan Bakar Pok Su' && S.items.includes(OLD_ROD) ? '<button class="btn line" id="fishShop">Kedai Pancing (joran & umpan)</button>' : ''}
    ${p.name === 'Jeti Kuala Besar' ? '<button class="btn line" id="fishMarket">Pasar Ikan Jeti · jual hasil tangkapan</button>' : ''}
    ${p.name === 'Ikan Bakar Pok Su' && S.items.includes(OLD_ROD) && S.flags.fishStock?.count ? `<button class="btn line" id="kstTrade">Jual ${S.flags.fishStock.count} ekor ikan · ${S.flags.fishStock.value} Pitis</button>` : ''}
    ${p.name === 'HRPZ' ? '<button class="btn line" id="wadBtn">Wad Kecemasan: bantu rawat pesakit (game)</button>' : ''}
    ${p.game === 'cars' ? '<button class="btn line" id="garajBtn">Garaj Abe Din: stok harian, ubah suai &amp; lawat</button>' : ''}
    ${p.game === 'licence' ? '<button class="btn line" id="plateBtn">Nombor Plat (bidaan masa nyata)</button>' : ''}
    ${p.wall ? '<button class="btn line" id="wallBtn">Dinding Perintis</button>' : ''}
    ${p.shelf ? '<button class="btn line" id="shelfBtn">Rak Buku Merayap</button>' : ''}
    <button class="btn line" id="closeBtn">Sambung merayap</button>`;
  $('sheet').hidden = false;
  if (p.name === 'KB Mall') showMall($('mallCatalog'));
  if ($('playBtn')) $('playBtn').onclick = () => { if (p.game === 'penalties') { giveStamp(p, true); openPenalties(); } else if (p.game === 'grill') { closeSheet(); startGrill(p); } else if (p.game === 'kopi') { closeSheet(); startKopi(p); } else if (p.game === 'boat') { closeSheet(); startBoatTrip(p); } else if (p.game === 'licence') { closeSheet(); startLicence(p); } else if (p.game === 'talk') { closeSheet(); startTalk(p); } else if (p.game === 'fps') { closeSheet(); runFps(); } else if (p.game === 'kart') { closeSheet(); enterPaddock(); } else if (p.game === 'fishspot') { closeSheet(); startKstFishing(true); } else if (p.game === 'cars') { closeSheet(); openCarShop(); } else if (p.game === 'bikes') { closeSheet(); openCarShop('bike'); } else if (p.game === 'tackle') { closeSheet(); startTackle(p); } else if (p.game === 'camp') { closeSheet(); giveStamp(p, true); openCamp(); } else if (p.game === 'seni') { closeSheet(); giveStamp(p, true); startBatik(); } else if (p.game === 'repair') { closeSheet(); giveStamp(p, true); startRepair(); } else toast(p.mg + ' akan dibuka dalam beta.'); };
  if ($('fishBtn')) $('fishBtn').onclick = () => { closeSheet(); if (S.flags.kstAsk) startKstFishing(); else kstAsk(); };
  if ($('kartNet')) $('kartNet').onclick = () => { closeSheet(); runKartOnline(); };
  if ($('wallBtn')) $('wallBtn').onclick = () => { closeSheet(); openWall(); };
  if ($('wadBtn')) $('wadBtn').onclick = () => { closeSheet(); mode = 'ui'; joy.hidden = true; joyId = null; playMini('hrpz', {}).then(r => { mode = 'city'; if (!r.win) return; const f = S.flags.wadDay = S.flags.wadDay && S.flags.wadDay.d === new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) ? S.flags.wadDay : { d: new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10), n: 0 }; if (f.n < 3) { f.n++; const pay = 25 + (r.bonus || 0); S.kupang += pay; save(); updateHUD(); sfx.coin(); toast('Syif selesai! +' + pay + ' Pitis (' + f.n + '/3 hari ini)', 4); } else { save(); toast('Syif selesai! Ganjaran Pitis harian di wad dah penuh (3/3).', 4); } }); };
  if ($('garajBtn')) $('garajBtn').onclick = () => { closeSheet(); openGarajUI(); };
  if ($('plateBtn')) $('plateBtn').onclick = () => { closeSheet(); if (!supabase) { toast('Bidaan plat perlukan sambungan dalam talian.'); return; } openPlates({ supabase, S, toast, overlay, save, updateHUD, T: T_, onPlate: (slot, pl) => { setCarPlate(slotObj(slot), pl); }, vehicles: () => ['car', 'bike'].filter(sl => ownedCar(sl)) }); };
  if ($('shelfBtn')) $('shelfBtn').onclick = () => { closeSheet(); openShelf(); };
  if ($('kstTrade')) $('kstTrade').onclick = kstTrade;
  if ($('fishMarket')) $('fishMarket').onclick = () => { closeSheet(); openFishMarket(); };
  if ($('fishShop')) $('fishShop').onclick = openFishShop;
  if ($('spotFish')) $('spotFish').onclick = () => { closeSheet(); startKstFishing(true); };
  if ($('shopBtn')) $('shopBtn').onclick = () => { if (p.url) window.open(p.url, '_blank', 'noopener'); else toast('Laman kedai (Connect Card / Bina Menu) dibuka di sini.'); };
  if ($('dirBtn')) $('dirBtn').onclick = () => toast('Arah ke kedai sebenar dibuka di Google Maps / Waze bila alamat disahkan.');
  $('closeBtn').onclick = closeAll;
}
function closeSheet() { $('sheet').hidden = true; }
function closeAll() { if ($('danialClose') && !$('talk').hidden) $('danialClose').click(); closeSheet(); $('pport').hidden = true; if (mode === 'ui') mode = 'city'; }
function shopStatus(p) {
  const hr = p.hours; if (!hr) return null; const t = myMinutes();
  if (p.name === 'Wakaf Che Yeh' && isFounder()) return { open: true, kind: 'on', msg: 'Buka sekarang (Pengasas)' };
  for (const [a, b] of hr.breaks || []) if (t >= a && t < b) return { open: false, kind: 'brk', msg: 'Rehat azan · sambung ' + fmtMin(b) };
  if (t >= hr.from && t < hr.to) return { open: true, kind: 'on', msg: 'Buka sekarang · hingga ' + fmtMin(hr.to) };
  return { open: false, kind: 'off', msg: (t < hr.from ? 'Tutup · buka ' : 'Tutup · buka esok ') + fmtMin(hr.from) };
}
// Places in EARN need the activity done first (quest, mini game, test); other places stamp on arrival.
const EARN = new Set(['Pasar Siti Khadijah', 'Masjid Muhammadi', 'Bazar Tok Guru', 'Wakaf Che Yeh', 'JPJ Kota Bharu', 'UMK Pengkalan Chepa', 'HRPZ', 'Stadium', 'Mos Kart', 'Tali Air Pasir Tumboh', 'Ikan Bakar Pok Su']);
// Dinding Perintis in the museum: names are shown only if the Perintis chooses so (opt-in), and can be changed or removed any time.
function openShelf() {
  mode = 'ui'; document.getElementById('shelfPanel')?.remove();
  const el = document.createElement('div'); el.id = 'shelfPanel';
  el.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(14,12,34,.94);color:#FFF7E6;overflow:auto;padding:22px 18px 40px;font-family:var(--body);display:flex;flex-direction:column;gap:12px;align-items:center';
  el.innerHTML = '<div style="font:800 26px/1.1 var(--display);text-align:center">Rak Buku Merayap</div><div id="shelfBody" style="width:100%;max-width:420px;display:flex;flex-direction:column;gap:10px"></div><button class="btn line" id="shelfClose" style="max-width:420px;width:100%">Tutup</button>';
  document.body.appendChild(el);
  const body = $('shelfBody');
  const list = () => { body.innerHTML = BOOKS.map((b, i) => `<button data-i="${i}" style="display:flex;gap:12px;align-items:center;text-align:left;background:rgba(255,247,230,.08);color:inherit;border:0;border-radius:14px;padding:12px;font:800 16px var(--body)"><span style="width:14px;height:44px;border-radius:3px;background:${b.c};flex:none"></span>${b.t}</button>`).join(''); body.querySelectorAll('button').forEach(bt => bt.onclick = () => read(+bt.dataset.i)); };
  const read = (i, pg = 0) => {
    const b = BOOKS[i], page = b.pages[pg], last = pg === b.pages.length - 1;
    body.innerHTML = `<div style="font:800 19px/1.2 var(--display)">${b.t}</div><div style="font:800 14px var(--body);opacity:.75">${page.h} · ${pg + 1}/${b.pages.length}</div>` + page.tips.map(t => `<div style="background:rgba(255,247,230,.08);border-radius:12px;padding:11px 13px;font-weight:700;line-height:1.4">${t}</div>`).join('') +
      `<div style="display:flex;gap:8px">${pg ? '<button class="btn line" id="bkPrev" style="flex:1">Sebelum</button>' : ''}${last ? '' : '<button class="btn red" id="bkNext" style="flex:1">Seterusnya</button>'}</div><button class="btn line" id="bkBack">Kembali ke rak</button>`;
    if ($('bkPrev')) $('bkPrev').onclick = () => read(i, pg - 1); if ($('bkNext')) $('bkNext').onclick = () => read(i, pg + 1); $('bkBack').onclick = list;
  };
  list();
  $('shelfClose').onclick = () => { el.remove(); mode = 'city'; };
}
async function openWall() {
  mode = 'ui'; document.getElementById('wallPanel')?.remove();
  const el = document.createElement('div'); el.id = 'wallPanel';
  el.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(14,12,34,.94);color:#FFF7E6;overflow:auto;padding:22px 18px 40px;font-family:var(--body);display:flex;flex-direction:column;gap:12px;align-items:center';
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  el.innerHTML = '<div style="font:800 28px/1.1 var(--display);text-align:center">Dinding Perintis</div><div style="max-width:420px;text-align:center;font-weight:700;opacity:.8">Terima kasih kepada beta tester pertama Merayap. Nama di sini dipilih sendiri oleh setiap Perintis.</div><div id="wallBody" style="width:100%;max-width:420px;display:flex;flex-direction:column;gap:8px">Memuatkan…</div><div id="wallMine" style="width:100%;max-width:420px"></div><button class="btn line" id="wallClose">Tutup</button>';
  document.body.appendChild(el);
  $('wallClose').onclick = () => { el.remove(); mode = 'city'; };
  const body = $('wallBody');
  const load = async () => {
    if (!supabase) { body.textContent = 'Tiada sambungan ke server sekarang.'; return; }
    const { data, error } = await supabase.rpc('perintis_wall_list');
    if (error) { body.textContent = 'Tak dapat memuatkan senarai sekarang.'; return; }
    body.innerHTML = (data && data.length) ? data.map(r => `<div class="frow"><b>${esc(fmtNo(r.player_no))}</b><span style="font-weight:800;font-size:17px">${esc(r.name)}</span>${r.title === 'Pengasas' ? '<small style="opacity:.7">Pengasas</small>' : ''}</div>`).join('') : '<div style="text-align:center;opacity:.8">Belum ada nama di dinding. Perintis boleh letak nama mereka di bawah.</div>';
  };
  load();
  if (!isBeta(PLAYER) || !supabase) return;
  const mine = ((await supabase.rpc('my_wall')).data) || {};
  const nm = (mine.name || S.nick || (ACCT_NAME ? ACCT_NAME.split(' ')[0] : '') || '').slice(0, 16);
  $('wallMine').innerHTML = `<div style="background:rgba(255,247,230,.08);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px"><div style="font:800 15px var(--display)">Nama kau di dinding</div><input id="wallName" maxlength="16" value="${esc(nm)}" style="padding:10px 12px;border-radius:12px;border:0;font:800 16px var(--body)" aria-label="Nama di Dinding Perintis"><div style="font-size:12.5px;opacity:.8">Nama ini boleh dilihat oleh semua pemain. Jangan guna nama penuh atau maklumat peribadi. Boleh tukar atau buang bila-bila.</div><div style="display:flex;gap:8px"><button class="btn red" id="wallSave" style="flex:1">${mine.shown ? 'Kemas kini' : 'Letak nama saya'}</button>${mine.shown ? '<button class="btn line" id="wallOff" style="flex:1">Buang nama</button>' : ''}</div><div id="wallMsg" style="font-weight:800;min-height:1em"></div></div>`;
  const send = async show => {
    const { data } = await supabase.rpc('set_wall_name', { p_name: $('wallName').value, p_show: show });
    $('wallMsg').textContent = data?.ok ? (show ? 'Nama kau dah ada di dinding.' : 'Nama kau dah dibuang.') : (data?.error || 'Tak dapat simpan sekarang.');
    if (data?.ok) { load(); setTimeout(() => { if (document.getElementById('wallPanel')) { $('wallClose').click(); toast(show ? 'Nama kau kini di Dinding Perintis.' : 'Nama dibuang dari dinding.'); } }, 900); }
  };
  $('wallSave').onclick = () => send(true);
  if ($('wallOff')) $('wallOff').onclick = () => send(false);
}
let firstWalk0 = 0; // longest distance seen to the first mission target, for the first-walk cheers
function giveStamp(p, earned) {
  if (S.stamps.includes(p.stamp)) return;
  if (EARN.has(p.name) && !earned) return;
  if (p.gate) { const st = shopStatus(p); if (st && !st.open) { if (!p._w || time - p._w > 25) { p._w = time; toast(p.name + ' tutup sekarang. ' + st.msg + '. Datang masa buka untuk cop.', 4.5); } return; } }
  S.stamps.push(p.stamp); S.kupang += 20; save(); updateHUD(); sfx.coin(); stampPop(p.stamp); toast('Cop baru: ' + p.stamp + '  ·  +20 Pitis');
}
/* ----- passport stamps: every place has its own shape, colour and icon ----- */
const scallop = () => { const pts = []; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, r = 44 + 3.2 * Math.sin(a * 16); pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); } return `<polygon points="${pts.join(' ')}"/>`; };
const SHAPES = {
  circle: '<circle cx="50" cy="50" r="45"/>', square: '<rect x="5" y="5" width="90" height="90" rx="18"/>', hex: '<polygon points="50,4 90,27 90,73 50,96 10,73 10,27"/>',
  oct: '<polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30"/>', diamond: '<polygon points="50,2 98,50 50,98 2,50"/>', shield: '<path d="M10 8h80v44c0 22-26 38-40 44-14-6-40-22-40-44z"/>',
  scallop: scallop(), ticket: '<path d="M6 12h88v24a8 8 0 0 0 0 28v24H6V64a8 8 0 0 0 0-28z"/>', arch: '<path d="M8 96V46a42 42 0 0 1 84 0v50z"/>', tab: '<path d="M6 20a14 14 0 0 1 14-14h60a14 14 0 0 1 14 14v60a14 14 0 0 1-14 14H20A14 14 0 0 1 6 80z"/>',
};
const ICON = {
  basket: 'M4 10h16l-2 10H6zM8 10l3-6M16 10l-3-6', mosque: 'M5 21v-7a7 7 0 0 1 14 0v7M3 21h18M12 3v3M12 6a1.6 1.6 0 1 1 0 .01', bus: 'M5 4h14a1 1 0 0 1 1 1v12H4V5a1 1 0 0 1 1-1zM4 11h16M7 17v3M17 17v3',
  train: 'M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 11h16M7 21l2-3M17 21l-2-3', plane: 'M2 13l8 2 3 7h2l-1-7 5-1c2 0 3-1 3-2s-1-2-3-2l-5 1-4-7H8l2 7-5 1-2-2H2l1 3z',
  fish: 'M3 12c3-5 9-6 13-2l5-3v10l-5-3c-4 4-10 3-13-2zM8 11h.01', cup: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3', pad: 'M6 8h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5 2l-1-2H8l-1 2a3 3 0 0 1-5-2v-3a4 4 0 0 1 4-4zM8 11v3M6.5 12.5h3M16 12h.01M18 13.5h.01',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2', car: 'M4 16l2-7h12l2 7v3h-3v-2H7v2H4zM7 13h10', ball: 'M12 3a9 9 0 1 0 .01 0zM12 8l4 3-1.5 5h-5L8 11z', flag: 'M5 21V4M5 4h14l-3 4 3 4H5M9 4v8M13 4v8',
  card: 'M3 6h18v12H3zM7 10h4M7 14h6M16 11a2 2 0 1 0 .01 0', cap: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5', leaf: 'M5 19c0-8 5-14 14-14 0 9-6 14-14 14zM5 19l8-8', cross: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', gate: 'M4 21V10a8 8 0 0 1 16 0v11M8 21v-9a4 4 0 0 1 8 0v9M12 3v-1', tent: 'M3 10l9-6 9 6M5 10v10h14V10M10 20v-5h4v5', star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z',
};
const STAMPS = { // place -> [shape, ink colour, icon, tilt]
  'Pasar': ['scallop', '#C8341F', 'basket', -6], 'Masjid': ['arch', '#0F8A7A', 'mosque', 3], 'Terminal Bas': ['tab', '#B7791F', 'bus', -4], 'Tunjong': ['hex', '#1F5FA8', 'train', 5], 'Lapangan Terbang': ['diamond', '#4B3FA6', 'plane', -3],
  'Ikan Bakar': ['circle', '#D9541E', 'fish', 6], 'Toko Kopi Téja': ['square', '#7A5238', 'cup', -5], 'Kedua Kopi': ['circle', '#2F6F5E', 'cup', 4], 'Meney Gaming': ['oct', '#2E9D2E', 'pad', 4], 'Fix Mobile': ['shield', '#0E7490', 'phone', -4], 'Abe Din Auto': ['ticket', '#B5251E', 'car', 5], 'Gelanggang Seni': ['arch', '#7B4FA0', 'flag', -3], 'Tambatan Diraja': ['tab', '#B8860B', 'gate', 4], 'Muzium Negeri': ['arch', '#8E3B2B', 'gate', -4], 'Pustaka Awam': ['tab', '#2F6F8F', 'cap', -3], 'Stegoland': ['hex', '#3E8E5A', 'tent', -3], 'Nasrom': ['ticket', '#B5251E', 'car', 5],
  'Stadium': ['circle', '#1B6E3A', 'ball', -7], 'KB Tackle': ['hex', '#1E6FB0', 'fish', -3], 'Min House Camp': ['arch', '#1C7E8C', 'tent', 3], 'Mos Kart': ['hex', '#C2410C', 'flag', 4], 'JPJ': ['tab', '#1D4E9E', 'card', -3], 'UMK PC': ['shield', '#7C2D8E', 'cap', 5], 'HRPZ': ['square', '#C81E4D', 'cross', -4],
  'Wakaf Che Yeh': ['arch', '#B45309', 'gate', 4], 'Tali Air': ['tab', '#2F8F6B', 'fish', -4], 'Bazar Tok Guru': ['scallop', '#8A5A00', 'tent', -5],
};
function stampSVG(name, big = false) {
  const [shape, ink, icon, tilt] = STAMPS[name] || ['circle', '#C8341F', 'star', 0], label = ({ 'Lapangan Terbang': 'CHEPA', 'Terminal Bas': 'SIREH', 'Bazar Tok Guru': 'TOK GURU' })[name] || name.toUpperCase(), long = label.length > 9;
  return `<svg viewBox="0 0 100 100" class="stsvg" style="--r:${tilt}deg;color:${ink}" role="img" aria-label="Cop ${name}"><g fill="none" stroke="${ink}" filter="url(#inkf)"><g stroke-width="4" style="fill:${ink}14">${SHAPES[shape]}</g><g transform="translate(7.5 7.5) scale(.85)" stroke-width="1.6" opacity=".7">${SHAPES[shape]}</g>
    <g transform="translate(29 17) scale(1.9)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[icon] || ICON.star}"/></g>
    <text x="50" y="79" text-anchor="middle" fill="${ink}" stroke="none" font-family="Baloo 2,sans-serif" font-weight="800" font-size="${long ? 11 : 13}" ${long ? 'textLength="66" lengthAdjust="spacingAndGlyphs"' : ''}>${label}</text>
    </g></svg>`;
}
const INK_FILTER = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="inkf" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6"/></filter></svg>';
document.body.insertAdjacentHTML('beforeend', INK_FILTER);
function stampPop(name) { // the stamp slams onto the page when a new place is visited
  const el = document.createElement('div'); el.className = 'stamppop'; el.innerHTML = stampSVG(name, true) + `<div class="spt">Cop baru: ${name}</div>`; document.body.appendChild(el); sfx.stamp(); setTimeout(() => el.remove(), 2100);
}
function openPassport() {
  sfx.card();
  const was = mode; if (was === 'title') return; mode = 'ui';
  $('pport').innerHTML = `<div class="eyebrow">Merayap KB</div><div class="tag" style="font-size:34px">Pasport Merayap</div>
   ${PLAYER ? `<div class="pbadge">${playerLabel(PLAYER)}</div>` : ''}
   <div class="small">${S.watak === 'pelancong' ? 'Pelancong' : 'Perantau'} · tiba melalui ${(ARR.find(a => a.id === S.arrival) || ARR[0]).n}</div>
   <div class="ppbar"><i style="width:${POIS.filter(q => S.stamps.includes(q.stamp)).length / POIS.length * 100}%"></i></div>
   <div class="small">${T_('Ketik cop yang belum dapat untuk tunjuk arah ke tempat itu.')}</div>
   <div class="pp">${POIS.map((p, i) => `<button class="stw" data-i="${i}" aria-label="${p.name}"><div class="st ${S.stamps.includes(p.stamp) ? '' : 'off'}">${S.stamps.includes(p.stamp) ? stampSVG(p.stamp) : '?'}</div><small>${p.name}</small></button>`).join('')}</div>
   <div class="small">Kota Bharu ${POIS.filter(q => S.stamps.includes(q.stamp)).length}/${POIS.length} · Jajahan lain dan negeri lain masih berkunci</div>
   <button class="btn" id="ppClose">Tutup</button><button class="ppx" id="ppX" aria-label="Tutup">&times;</button>`;
  const shut = () => { $('pport').hidden = true; mode = was === 'ui' ? 'city' : was; };
  $('pport').hidden = false; $('ppClose').onclick = shut; $('ppX').onclick = shut;
  $('pport').querySelectorAll('.stw').forEach(b => { b.onclick = () => { const q = POIS[+b.dataset.i]; if (S.stamps.includes(q.stamp)) { sfx.click(); return; } S.wp = q.name; save(); updateHUD(); shut(); toast(T_('Anak panah ditetapkan ke') + ' ' + q.name, 3); }; });
}

/* ----- grill minigame (Ikan Bakar Pok Su): the game itself lives in grill2.js ----- */
function startBoatTrip(p) {
  const owned = () => ROD_ORDER.slice().reverse().find(id => S.items.includes(ROD_ITEM[id])) || null;
  if (!owned() || ROD_ORDER.indexOf(owned()) < 2) { toast('Bot nelayan perlukan sekurang-kurangnya Joran Laut. Beli di Kedai Pancing Pak Leh.', 5); return; }
  if (S.kupang < 100) { toast('Tambang bot 100 Pitis. Pitis tak cukup.', 4); return; }
  S.kupang -= 100; giveStamp(p, true); save(); updateHUD();
  $('coach').hidden = true; mode = 'ui'; joy.hidden = true; joyId = null;
  playSeaTrip({ ctx: fishCtx, T: T_, fuel: 100, ownedRod: () => owned() || 'lama',
    onSight: id => { const b = S.flags.sights ||= {}, fresh = !b[id]; b[id] = { n: (b[id]?.n || 0) + 1, t: Date.now() }; if (fresh) S.kupang += 30; dAdd('sight', 1); save(); updateHUD(); return fresh; },
    fishAt: spot => new Promise(res => { startKstFishing._sea = { spot, done: res }; startKstFishing(true, false); startKstFishing._sea = null; }) })
    .then(r => { mode = 'city'; updateHUD(); toast(r.reason === 'fuel' ? 'Minyak habis. Bot ditarik pulang ke jeti.' : r.reason === 'quit' ? 'Kau balik ke jeti.' : 'Selamat pulang ke Jeti Kuala Besar.', 3.5); });
}
function startKayak() {
  mode = 'ui'; joy.hidden = true; joyId = null;
  playKayak({ hour: fishCtx().hour, best: S.flags.kayakBest || 0, col: S.flags.kayakCol }).then(r => {
    if (r.quit) { mode = 'city'; return; }
    const base = { emas: 110, perak: 80, gangsa: 55 }[r.medal] || 30, rp = runPay(S, 'kayak', Math.min(170, base + r.stars * 2 + [40, 20, 10, 0][r.place - 1])), pb = !S.flags.kayakBest || r.finalTime < S.flags.kayakBest;
    if (pb) S.flags.kayakBest = r.finalTime; S.flags.kayakCol = r.col; if (r.place === 1) S.flags.kayakWins = (S.flags.kayakWins || 0) + 1; S.kupang += rp.pay; dAdd('kayak', 1); const pp = POIS.find(q => q.name === 'Min House Camp'); if (pp) giveStamp(pp, true); save(); updateHUD(); sfx.coin();
    if (rp.half) setTimeout(() => toast(T_('Pusingan ke-4 dan seterusnya hari ini: ganjaran separuh.'), 4), 700);
    $('result').innerHTML = `<div class="stars"></div><div style="font:800 46px/1.05 var(--display);color:var(--gold);text-shadow:0 4px 0 var(--red-d)">${r.medal ? T_('Pingat') + ' ' + T_(r.medal[0].toUpperCase() + r.medal.slice(1)) : T_('Tamat!')}</div>
      <div class="small">Kayak · ${T_('Pintu bersih')} ${r.stars}/${r.gates} · ${r.finalTime.toFixed(1)} s${pb ? ' · ' + T_('Rekod baru!') : ''}</div>
      <div class="pill" style="font-size:24px;padding:8px 16px">+${rp.pay} Pitis</div>
      <div class="col"><button class="btn" id="rCont">${T_('Sambung merayap')}</button><button class="btn ghost" id="rAgain">${T_('Main lagi')}</button></div>`;
    $('result').hidden = false; $('rCont').onclick = () => { $('result').hidden = true; mode = 'city'; }; $('rAgain').onclick = () => { $('result').hidden = true; startKayak(); };
  });
}
function applyBatik() { const b = S.flags.batik; if (b && CH.KAIN.batik_sendiri) { CH.KAIN.batik_sendiri.color = b.c1; CH.KAIN.batik_sendiri.trim = b.c2; } }
// Phone-repair job at Fix Mobile. Pay is capped at 5 paid jobs per MYT day; extra jobs are practice only.
function startRepair(dbg) {
  const d = myDay(), rp = S.flags.repair && S.flags.repair.d === d ? S.flags.repair : (S.flags.repair = { d, n: 0 });
  mode = 'ui';
  playMini('repair', { dayPaid: () => rp.n < 5, ...(dbg || {}) }).then(r => {
    mode = 'city';
    if (r.win && r.score) submitScore('repair', r.score).then(() => openBoard('repair', { score: r.score }));
    if (r.win) { if (rp.n < 5) { rp.n++; if (r.bonus) { S.kupang += r.bonus; toast(T_('Bayaran') + ' +' + r.bonus + ' Pitis'); } } save && save(); }
  });
}
function startBatik() {
  mode = 'ui'; joy.hidden = true; joyId = null;
  playBatik().then(r => {
    if (!r.done) { mode = 'city'; return; }
    const rp = runPay(S, 'batik', [0, 40, 60, 90][r.stars]); S.kupang += rp.pay; dAdd('batik', 1);
    const first = !S.flags.batik; S.flags.batik = { c1: r.c1, c2: r.c2, motif: r.motif, best: Math.max(r.score, (S.flags.batik && S.flags.batik.best) || 0) };
    const it = CH.KAIN.batik_sendiri.item; if (!S.items.includes(it)) S.items.push(it); applyBatik(); save(); updateHUD(); sfx.coin();
    if (rp.half) setTimeout(() => toast(T_('Pusingan ke-4 dan seterusnya hari ini: ganjaran separuh.'), 4), 700);
    $('result').innerHTML = `<div class="stars"></div><div style="font:800 40px/1.05 var(--display);color:var(--gold);text-shadow:0 4px 0 var(--red-d)">${T_('Kain siap!')}</div>
      <div class="small">${T_('Bengkel Batik')} · ${r.score}/100 · ${r.stars} ${T_('bintang')}</div>
      <div class="pill" style="font-size:24px;padding:8px 16px">+${rp.pay} Pitis</div>
      <div class="small">${first ? T_('Kain batik rekaan kau boleh dipakai: buka Rupa kau, tab Seluar, Kain.') : T_('Kain batik kau dikemas kini dengan rekaan baru.')}</div>
      <div class="col"><button class="btn" id="rCont">${T_('Sambung merayap')}</button><button class="btn ghost" id="rAgain">${T_('Main lagi')}</button></div>`;
    $('result').hidden = false; $('rCont').onclick = () => { $('result').hidden = true; mode = 'city'; }; $('rAgain').onclick = () => { $('result').hidden = true; startBatik(); };
  });
}
function startAtv() {
  mode = 'ui'; joy.hidden = true; joyId = null;
  loadAtvModel().then(() => playAtv({ hour: fishCtx().hour, best: S.flags.atvBest || 0 })).then(r => {
    if (r.quit) { mode = 'city'; return; }
    const base = { emas: 110, perak: 80, gangsa: 55 }[r.medal] || 30, rp = runPay(S, 'atv', Math.min(150, base + r.boosts * 3)), pb = !S.flags.atvBest || r.finalTime < S.flags.atvBest;
    if (pb) S.flags.atvBest = r.finalTime; S.kupang += rp.pay; dAdd('atv', 1); const pp = POIS.find(q => q.name === 'Min House Camp'); if (pp) giveStamp(pp, true); save(); updateHUD(); sfx.coin();
    if (rp.half) setTimeout(() => toast(T_('Pusingan ke-4 dan seterusnya hari ini: ganjaran separuh.'), 4), 700);
    $('result').innerHTML = `<div class="stars"></div><div style="font:800 46px/1.05 var(--display);color:var(--gold);text-shadow:0 4px 0 var(--red-d)">${r.medal ? T_('Pingat') + ' ' + T_(r.medal[0].toUpperCase() + r.medal.slice(1)) : T_('Tamat!')}</div>
      <div class="small">ATV · ${r.finalTime.toFixed(1)} s${pb ? ' · ' + T_('Rekod baru!') : ''}</div>
      <div class="pill" style="font-size:24px;padding:8px 16px">+${rp.pay} Pitis</div>
      <div class="col"><button class="btn" id="rCont">${T_('Sambung merayap')}</button><button class="btn ghost" id="rAgain">${T_('Main lagi')}</button></div>`;
    $('result').hidden = false; $('rCont').onclick = () => { $('result').hidden = true; mode = 'city'; }; $('rAgain').onclick = () => { $('result').hidden = true; startAtv(); };
  });
}
function startKopi(p) {
  mode = 'ui'; $('kopi').hidden = false;
  playKopi($('kopi')).then(r => endKopi(p, r));
}
function endKopi(p, r) {
  $('kopi').hidden = true;
  if (r.quit && r.served === 0) { mode = 'city'; return; }
  const stars = r.stars, rp = runPay(S, 'kopi', Math.min(160, r.served * 5 + stars * 25)), reward = rp.pay; dAdd('kopi', r.served); if (rp.half) setTimeout(() => toast(T_('Pusingan ke-4 dan seterusnya hari ini: ganjaran separuh.'), 4), 700);
  S.kupang += reward; giveStamp(p, true); save(); updateHUD();
  const star = on => `<svg width="${on ? 64 : 50}" height="${on ? 64 : 50}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" fill="${on ? '#FFC93C' : '#33356B'}" stroke="${on ? '#C8871B' : '#4A4C8A'}" stroke-width="1.2"/></svg>`;
  $('result').innerHTML = `<div class="stars">${star(stars >= 1)}${star(stars >= 2)}${star(stars >= 3)}</div>
    <div style="font:800 56px/1 var(--display);color:var(--gold);text-shadow:0 4px 0 var(--red-d)">${stars >= 2 ? 'Mantap!' : stars === 1 ? 'Boleh la!' : 'Cuba lagi!'}</div>
    <div class="small">Barista Specialty · ${r.served} air dihidang · ${r.spilled} tumpah</div>
    <div class="pill" style="font-size:24px;padding:8px 16px">+${reward} Pitis</div>
    <div class="small">${T_('Skor')}: <b>${r.score}</b></div>
    <div class="col"><button class="btn" id="rCont">Sambung merayap</button><button class="btn ghost" id="rAgain">Main lagi</button><button class="btn line" id="rBoard">${T_('Papan kedudukan')}</button></div>`;
  $('result').hidden = false; const sent = r.score > 0 ? submitScore('kopi', r.score) : Promise.resolve(false); $('rBoard').onclick = () => sent.then(() => openBoard('kopi', { score: r.score }));
  $('rCont').onclick = () => { $('result').hidden = true; mode = 'city'; };
  $('rAgain').onclick = () => { $('result').hidden = true; startKopi(p); };
}
function startGrill(p) {
  mode = 'ui'; $('grill').hidden = false;
  playGrill($('grill')).then(r => endGrill(p, r));
}
function endGrill(p, r) {
  $('grill').hidden = true; const g = { p, served: r.served, burnt: r.burnt };
  if (r.quit && g.served === 0) { mode = 'city'; return; }
  const stars = r.stars, rp = runPay(S, 'grill', Math.min(160, g.served * 5 + stars * 25)), reward = rp.pay; dAdd('grill', g.served); if (rp.half) setTimeout(() => toast(T_('Pusingan ke-4 dan seterusnya hari ini: ganjaran separuh.'), 4), 700);
  S.kupang += reward; giveStamp(g.p, true); if (S.mission === 0) S.mission = 1; save(); updateHUD();
  const star = on => `<svg width="${on ? 64 : 50}" height="${on ? 64 : 50}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" fill="${on ? '#FFC93C' : '#33356B'}" stroke="${on ? '#C8871B' : '#4A4C8A'}" stroke-width="1.2"/></svg>`;
  $('result').innerHTML = `<div class="stars">${star(stars >= 1)}${star(stars >= 2)}${star(stars >= 3)}</div>
    <div style="font:800 56px/1 var(--display);color:var(--gold);text-shadow:0 4px 0 var(--red-d)">${stars >= 2 ? 'Mantap!' : stars === 1 ? 'Boleh la!' : 'Cuba lagi!'}</div>
    <div class="small">Panggang Kilat · ${g.served} ikan dihidang · ${g.burnt} hangus</div>
    <div class="pill" style="font-size:24px;padding:8px 16px 8px 8px"><svg class="note" viewBox="0 0 64 36" aria-hidden="true"><rect x="1.5" y="1.5" width="61" height="33" rx="6" fill="#F6D77A" stroke="#8A5A00" stroke-width="3"/><circle cx="32" cy="18" r="10.5" fill="#FFF3C4" stroke="#8A5A00" stroke-width="2"/><text x="32" y="23" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="15" fill="#7A4A0E">P</text></svg>+${reward} Pitis</div>
    ${stars >= 2 ? `<div style="background:var(--sand);color:var(--ink);border-radius:20px;padding:12px 16px;display:flex;gap:12px;align-items:center;max-width:360px;text-align:left"><div style="width:52px;height:52px;border-radius:14px;background:var(--red);color:var(--cream);display:flex;align-items:center;justify-content:center;font:800 15px/1 var(--display);flex:none">BAUCAR</div><div><div style="font:800 16px/1.2 var(--display)">Baucar air percuma di Ikan Bakar Pok Su</div><div style="font:700 12px/1.3 var(--body);color:#5A4E6E">Contoh baucar · tebus di kaunter sebenar</div></div></div>` : ''}
    <div class="col"><button class="btn" id="rCont">Sambung merayap</button><button class="btn ghost" id="rAgain">Main lagi</button></div>`;
  $('result').hidden = false;
  $('rCont').onclick = () => { $('result').hidden = true; mode = 'city'; };
  $('rAgain').onclick = () => { $('result').hidden = true; startGrill(g.p); };
}

/* ================= loop ================= */
const clock = new THREE.Clock(); let time = 0;
const tmpV = new THREE.Vector3();
// nearest walkable spot to (x, z): respawns and teleports never leave the player inside a wall, a fence or the river
function nearestWalkable(x, z) {
  if (!blockedFootprint(x, z, .6, .6)) return [x, z];
  for (let r = .6; r <= 14; r += .6) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (!blockedFootprint(nx, nz, .6, .6)) return [nx, nz]; }
  return [x, z];
}
function blockedFootprint(x, z, rx, rz) {
  if (TUMPAT_PREVIEW && x - rx < -96.1) return !tumpatContains(x, z, rx, rz);
  if (x - rx < -96.1 || z - rz < -83.5 || x + rx > 312 || z + rz > EXT_Z) return true; // 312: covers the east compound (Kompleks Belia x 213..305) and Kedai Motor, which the old 203 limit sealed off
  if (x + rx > 111.1 && !(x - rx > 95 && z - rz > 83.4)) return true; // the spur is the full width of the z 91 road (84..98); the old cut-off at z 90 blocked its north half // east of the city only the Pasir Tumboh spur is open
  if (canalDist(x, z) < CANAL.half + .5 + rx * .5 && !(Math.abs(x - 145) + rx < 5.5)) return true; // tali air (AH18 culvert is walkable)
  const islandX = Math.max(0, Math.abs(x - clockCircle.x) - rx);
  const islandZ = Math.max(0, Math.abs(z - clockCircle.z) - rz);
  if (islandX ** 2 + islandZ ** 2 < clockCircle.island ** 2) return true;
  const onBridge = Math.abs(z - BZ) + rz < 7.6;
  if (!onBridge && Math.abs(x - riverX(z)) < 8.4 + rx) return true;
  return colliders.some(([a, b, c, d]) => x + rx > a && x - rx < b && z + rz > c && z - rz < d);
}
function collide(x, z) {
  return blockedFootprint(x, z, 1.1, 1.1) || traffic.hitsCar(x, z);
}

/* ---------------- Cars: Abe Din Auto showroom, Garaj Danial, driving ---------------- */
const wpFind = n => POIS.find(p => p.name === n) || (n === GARAGE.name ? GARAGE : n === PAYA.name || n === SHOP.name ? PAYA : null);
let myCar = null, myBike = null, drv = null, carPrompt = false, carHit = 0, spdT = 0, camShake = 0;
// The garage beside Danial's house has two bays: the car (flags.car) and the motorbike (flags.bike). Each remembers where it is parked.
const homePose = slot => ({ x: GARAGE.x, z: GARAGE.z + (slot === 'bike' ? 2.1 : -1.9), a: 0 });
const poses = { car: homePose('car'), bike: homePose('bike') };
const carPose = poses.car;
const slotObj = slot => (slot === 'bike' ? myBike : myCar);
const plateKey = slot => (slot === 'bike' ? 'plateBike' : 'plate');
const ownedCar = (slot = 'car') => { const f = S.flags[slot]; return f && CARS[f.type] && !!CARS[f.type].bike === (slot === 'bike') ? f : null; };
// older saves kept a scooter in the single car slot: move it to the bike bay (and its plate with it)
function migrateSlots() {
  const f = S.flags.car; if (!f || !CARS[f.type] || !CARS[f.type].bike) return;
  if (!S.flags.bike) { S.flags.bike = f; if (S.flags.plate) { S.flags.plateBike = S.flags.plate; S.flags.plate = ''; } }
  delete S.flags.car; save();
}
function refreshMyCar(toGarage) { // toGarage: true = park both at home, 'car'/'bike' = park just that one
  migrateSlots();
  for (const slot of ['car', 'bike']) {
    const oc = ownedCar(slot), old = slotObj(slot); let m = null;
    if (old) city.remove(old);
    if (oc) {
      if (toGarage === true || toGarage === slot) Object.assign(poses[slot], homePose(slot));
      if (CARS[oc.type].glb && !refreshMyCar.pk) { refreshMyCar.pk = true; Promise.all([loadPack('shop'), loadPack('rare')]).then(() => refreshMyCar()).catch(() => {}); }
      if (CARS[oc.type].bike && !refreshMyCar.sk) { refreshMyCar.sk = true; loadScooter().then(() => refreshMyCar()).catch(() => {}); }
      m = new THREE.Group(); m.add(buildCar(oc.type, oc.color, oc)); setCarPlate(m, S.flags[plateKey(slot)]); city.add(m);
    }
    if (slot === 'bike') myBike = m; else myCar = m;
  }
  placeMyCar();
}
function placeMyCar() { for (const slot of ['car', 'bike']) { const m = slotObj(slot), P = poses[slot]; if (m) { m.position.set(P.x, bridgeHeight(P.x, P.z), P.z); m.rotation.y = -P.a; } } }
// the parked vehicle the player stands next to (null when none within reach)
function nearVehicle() {
  let best = null, bd = 5.5;
  for (const slot of ['car', 'bike']) { if (!slotObj(slot) || !ownedCar(slot)) continue; const P = poses[slot], d = Math.hypot(player.position.x - P.x, player.position.z - P.z); if (d < bd) { bd = d; best = slot; } }
  return best;
}
// car footprint: three probes along the body plus the two front corners
function carBlocked(x, z, a) {
  const c = Math.cos(a), sn = Math.sin(a);
  for (const [f, side] of [[1.9, 0], [0, 0], [-1.9, 0], [1.7, .8], [1.7, -.8], [-1.7, .8], [-1.7, -.8]]) {
    const px = x + c * f - sn * side, pz = z + sn * f + c * side;
    if (blockedFootprint(px, pz, .55, .55)) return true;
    if (Math.abs(side) < .1 && f !== 0 && traffic.hitsCar(px, pz)) return true;
  }
  return false;
}
// First-person cockpit: dashboard (the car's own bonnet shows through the windscreen), A-pillars, mirror and a steering wheel that turns, all parented to the camera.
let cabin = null, camYaw = 0;
function buildCabin() {
  if (!cabin) {
    cabin = new THREE.Group(); const B = (w, h, d, c, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); cabin.add(m); return m; };
    B(3.0, .4, .8, '#26282E', 0, -.92, -1.0); B(2.8, .05, .7, '#3A3D45', 0, -.7, -1.05); // dash + top pad
    B(.08, 1.5, .1, '#1D1F24', -1.15, .1, -1.15, 0, -.38); B(.08, 1.5, .1, '#1D1F24', 1.15, .1, -1.15, 0, .38); // A-pillars
    B(.13, .05, .03, '#1D1F24', 0, .5, -1.1); // rear-view mirror
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(.18, .03, 8, 20), new THREE.MeshBasicMaterial({ color: '#15171B' })); wheel.position.set(0, -.6, -.78); wheel.rotation.x = -.9; cabin.add(wheel);
    const hub = new THREE.Mesh(new THREE.CircleGeometry(.07, 12), new THREE.MeshBasicMaterial({ color: '#2B2E35', side: THREE.DoubleSide })); wheel.add(hub); cabin.userData.wheel = wheel;
    cabin.traverse(o => { o.frustumCulled = false; o.renderOrder = 5; if (o.material) o.material.depthTest = true; });
    cityCam.add(cabin); city.add(cityCam);
  }
}
function cockpitCam(dt) {
  const d = drv, c = Math.cos(d.a), sn = Math.sin(d.a), y0 = bridgeHeight(d.x, d.z);
  let dy = d.a - camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camYaw += dy * Math.min(1, dt * 16);
  if (d.T.bike) { // bikes: eyes just above the bars, only the hands on the grips in view
    cityCam.position.set(d.x - c * .38, y0 + 1.55, d.z - sn * .38);
    cityCam.lookAt(cityCam.position.x + Math.cos(camYaw), cityCam.position.y - .16, cityCam.position.z + Math.sin(camYaw)); cityCam.rotateZ(-(d.steer || 0) * Math.min(1, Math.abs(d.v) / d.T.max) * .09);
    const fv = W > H * 1.2 ? 66 : 86; if (cityCam.fov !== fv || cityCam.near > .2) { cityCam.fov = fv; cityCam.near = .1; cityCam.updateProjectionMatrix(); }
    const hh = d.model && d.model.children[0] && d.model.children[0].userData.hands; if (hh) hh.rotation.y = -(d.steer || 0) * .3; return;
  }
  cityCam.position.set(d.x + c * .1 - sn * .4, y0 + 1.38, d.z + sn * .1 + c * .4);
  cityCam.lookAt(cityCam.position.x + Math.cos(camYaw), cityCam.position.y - .1 - d.thr * .03, cityCam.position.z + Math.sin(camYaw)); cityCam.rotateZ(-(d.steer || 0) * Math.min(1, Math.abs(d.v) / d.T.max) * .045);
  const fov = W > H * 1.2 ? 62 : 70; if (cityCam.fov !== fov || cityCam.near > .2) { cityCam.fov = fov; cityCam.near = .12; cityCam.updateProjectionMatrix(); }
  cabin.userData.wheel.rotation.z = -(d.steer || 0) * 1.5;
}
function setCarView(fp, persist = true) {
  if (!drv) return; drv.fp = fp; if (persist) try { localStorage.setItem('mk_carview', fp ? 'fp' : 'tp'); } catch (e) {}
  const bk = drv.T && drv.T.bike, m0 = drv.model && drv.model.children[0], rd = m0 && m0.userData.rider, hd = m0 && m0.userData.hands; if (rd) rd.visible = !fp && !!bk; if (hd) hd.visible = !!fp && !!bk;
  if (fp && !bk) buildCabin(); camYaw = drv.a; if (cabin) cabin.visible = fp && !bk;
  if (drv.model && !bk) drv.model.visible = !fp; // in the cockpit view the car's own body (bonnet, roof, pillars) only blocks the road; the cabin overlay stands in for it
  if (!fp) { cityCam.fov = W > H * 1.2 ? 48 : 40; cityCam.near = .5; cityCam.updateProjectionMatrix(); }
}
function enterCar(want) {
  if (cityOverview()) return;
  zoom=Math.min(zoom,CITY_STREET_MAX);
  const slot = want || nearVehicle() || (myCar ? 'car' : myBike ? 'bike' : null);
  if (!slot || drv || mode !== 'city') return;
  const m = slotObj(slot), oc = ownedCar(slot); if (!m || !oc) return;
  const P = poses[slot]; beginDrive({ T: oc.eng ? { ...CARS[oc.type], max: CARS[oc.type].max * (1 + .04 * oc.eng), acc: CARS[oc.type].acc * (1 + .04 * oc.eng) } : CARS[oc.type], model: m, slot, x: P.x, z: P.z, a: P.a });
  if (!S.flags.carTip) { S.flags.carTip = 1; save(); toast('Tahan Gas untuk pecut dan Brek untuk berhenti. Seret bulatan kuning ke kiri atau kanan untuk pusing. Berhenti dulu sebelum tekan Turun.', 5); }
}
function beginDrive(sp) {
  $('app').classList.add('driving'); applyCtl(false); tiltBase = null; if (CTL === 'tilt') tiltStart(); DP.steer = 0; DP.gas = DP.brk = DP.drift = false; padSync();
  drv = { T: sp.T, model: sp.model, slot: sp.slot || null, test: !!sp.test, amb: !!sp.amb, x: sp.x, z: sp.z, a: sp.a, v: 0, thr: 0 };
  player.visible = false; playerRing.visible = false; yawTween = null; $('coach').hidden = true;
  let fp = true; try { fp = localStorage.getItem('mk_carview') !== 'tp'; } catch (e) {} if (sp.amb) fp = false; if (sp.T && sp.T.bike) fp = true; // the ambulance has no cockpit of its own: always start behind it, and do not overwrite the car-view preference
  setCarView(fp, !sp.amb && !(sp.T && sp.T.bike));
  sfx.engine.start(); sfx.click();
}
// shared clean-up when a drive ends (parked car or driving test)
function stopDriving() {
  const d = drv; drv = null; if (d && d.model) d.model.visible = true; { const m1 = d && d.model && d.model.children[0], rd = m1 && m1.userData.rider, hd = m1 && m1.userData.hands; if (rd) rd.visible = false; if (hd) { hd.visible = false; hd.rotation.y = 0; } } tiltStop(); $('app').classList.remove('driving'); DP.steer = 0; DP.gas = DP.brk = DP.drift = false;
  if (cabin) cabin.visible = false; cityCam.fov = W > H * 1.2 ? 48 : 40; cityCam.near = .5; cityCam.updateProjectionMatrix();
  sfx.engine.stop(); jdx = jdy = 0; $('carSpd').hidden = true; $('hornBtn').hidden = true; $('viewBtn').hidden = true; $('ctlBtn').hidden = true; $('stuckBtn').hidden = true;
  player.visible = true; playerRing.visible = true; return d;
}
function leaveCar() {
  if (!drv) return;
  const d = drv, c = Math.cos(d.a), sn = Math.sin(d.a); stopDriving();
  if (d.slot) { Object.assign(poses[d.slot], { x: d.x, z: d.z, a: d.a }); placeMyCar(); }
  let spot = null; for (const [f, sd] of [[0, -2.8], [0, 2.8], [-3.6, 0], [3.6, 0], [0, -4.4], [0, 4.4]]) { const x = d.x + c * f - sn * sd, z = d.z + sn * f + c * sd; if (!blockedFootprint(x, z, 1, 1)) { spot = [x, z]; break; } }
  player.position.set(spot ? spot[0] : d.x, 0, spot ? spot[1] : d.z); player.rotation.y = Math.atan2(-(-sn), -c) || 0;
  cityYaw = Math.atan2(-c, -sn); cityCam.position.set(d.x, 30, d.z + 24); sfx.click();
}


// ---- walking camera views: 0 Atas (the original high view), 1 Bahu (low, behind the shoulder), 2 Mata (first person) ----
const WV_NAMES = ['Pandangan atas', 'Pandangan bahu', 'Pandangan mata'];
let wv = 1; try { const sv = localStorage.getItem('merayap_wv'); if (sv !== null) wv = Math.max(0, Math.min(2, +sv || 0)); } catch (e) {} /* shoulder view is the default; a saved choice wins */
const wvPos = new THREE.Vector3();
const overviewPosition=new THREE.Vector3(), overviewTarget=new THREE.Vector3(), overviewAim=new THREE.Vector3();
let overviewWasActive=false, overviewWideLens=false, cameraFrameDt=.016;
function overviewCam(dt) {
  const pose=overviewPose(zoom,W/H,REGION_BOUNDS,player.position);
  const k=1-Math.exp(-cameraFrameDt*5.5);
  player.visible=true; playerRing.visible=true;
  overviewPosition.set(pose.x,pose.altitude,pose.z+pose.rear);
  cityCam.position.lerp(overviewPosition,k);
  // Aim north-up while letting the view rise smoothly from the current camera.
  if (!overviewWasActive) overviewTarget.copy(player.position);
  overviewWasActive=true; overviewAim.set(pose.x,0,pose.z); overviewTarget.lerp(overviewAim,k);
  cityCam.up.set(0,0,-1); // Stable north-up heading even during the last centimetres of the fly-out.
  cityCam.lookAt(overviewTarget);
  if (cityCam.fov!==MAP_FOV) { cityCam.fov=MAP_FOV; cityCam.updateProjectionMatrix(); }
}
function updateOverviewVisibility() {
  const active=cityOverview(), wide=active || cityCam.position.y>100;
  if (!active) overviewWasActive=false;
  const altitude=Math.max(0,cityCam.position.y);
  const far=wide?Math.max(650,altitude*2+1500):600;
  // A larger near plane preserves depth precision for roads and terrain at high altitude.
  const near=wide?Math.max(.5,altitude*.12):overviewWideLens?(drv?.fp ? .12 : wv && !drv ? .2 : .5):cityCam.near;
  overviewWideLens=wide;
  if (Math.abs(cityCam.far-far)>1 || Math.abs(cityCam.near-near)>.001) { cityCam.far=far; cityCam.near=near; cityCam.updateProjectionMatrix(); }
  city.fog.near=wide?Math.max(120,altitude+550):120;
  city.fog.far=wide?Math.max(260,altitude+2300):260;
  // The original sky dome is only 480 units across; it must not occlude high terrain.
  skyDome.dome.visible=altitude<350;
  sun.castShadow=altitude<180 && QUAL!=='rendah';
}
function walkCam(dt, land) {
  const P = player.position, c = Math.cos(cityYaw), sn = Math.sin(cityYaw), fov = wv === 2 ? (land ? 66 : 74) : (land ? 56 : 62);
  if (cityCam.fov !== fov || cityCam.near > .3) { cityCam.fov = fov; cityCam.near = .2; cityCam.updateProjectionMatrix(); }
  // yaw rotates the offset with the same convention as the high view: a (0,0,+z) offset becomes (z*sin, z*cos) in x,z
  const fwdX = -sn, fwdZ = -c; // where the screen's "up" points in the world
  if (wv === 2) {
    player.visible = false; playerRing.visible = false;
    cityCam.position.set(P.x + fwdX * .35, P.y + 2.7, P.z + fwdZ * .35);
    cityCam.lookAt(P.x + fwdX * 20, P.y + 2.3 + camPitch * 1.15, P.z + fwdZ * 20);
    return;
  }
  player.visible = true; playerRing.visible = true;
  const dist = 8.5 * Math.max(.8, Math.min(1.4, zoom)), h = 4.6;
  let k = 1; for (; k > .25; k -= .15) { if (!blockedFootprint(P.x - fwdX * dist * k, P.z - fwdZ * dist * k, .6, .6)) break; }
  wvPos.set(P.x - fwdX * dist * k, P.y + 1.2 + (h - 1.2) * Math.max(.5, k), P.z - fwdZ * dist * k);
  cityCam.position.lerp(wvPos, Math.min(1, (overviewWideLens?cameraFrameDt:dt) * 10));
  cityCam.lookAt(P.x + fwdX * 4, P.y + 2.0 + camPitch, P.z + fwdZ * 4);
}
function setWalkView(n) {
  wv = n; try { localStorage.setItem('merayap_wv', String(n)); } catch (e) {}
  if (!wv) { player.visible = true; playerRing.visible = true; }
  const b = $('nView'); if (b) b.lastChild.textContent = T_(WV_NAMES[wv].replace('Pandangan ', 'Pandang '));
}
setWalkView(wv);
// ---- HRPZ ambulance rescue: drive the ambulance to an injured person, pick them up, bring them back to the hospital bay ----
const RESCUE_TIME = 240, RESCUE_SPOTS = [[-40, 6], [18, -26], [30, 52], [64, 88], [-12, 96], [96, -18]]; // roadside candidates in old-layout coordinates, mapped at run time
function rescueBay() { if (!AMB.bay) { const q = AMB.model.position; AMB.bay = { x: q.x, z: q.z, a: 0 }; } return AMB.bay; }
function rescuePickSpot(bay) {
  const c = RESCUE_SPOTS.map(([x, z]) => { const m = w2(x, z); return { x: m[0], z: m[1] }; }).filter(q => Math.hypot(q.x - bay.x, q.z - bay.z) > 50);
  for (let tries = 0; tries < 20 && c.length; tries++) {
    const q = c.splice((Math.random() * c.length) | 0, 1)[0];
    for (const [ox, oz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [5, 5], [-5, -5], [5, -5], [-5, 5]]) { if (!blockedFootprint(q.x + ox, q.z + oz, 3, 3) && [0, 1.57].every(h => !carBlocked(q.x + ox, q.z + oz, h))) return { x: q.x + ox, z: q.z + oz }; }
  }
  return { x: bay.x + 60, z: bay.z };
}
function rescueMark(color) {
  const g = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 26, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 13; const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.9, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .15;
  g.add(beam, ring); g.userData.ring = ring; g.userData.beam = beam; return g;
}
function rescueStart(poi, done) {
  if (drv || AMB.run || !AMB.model) return;
  closeSheet(); $('coach').hidden = true;
  const bay = rescueBay(), spot = rescuePickSpot(bay), model = AMB.model;
  const i = colliders.indexOf(AMB.col); if (i >= 0) colliders.splice(i, 1);
  model.position.set(bay.x, bridgeHeight(bay.x, bay.z), bay.z); model.rotation.set(0, 0, 0);
  // the patient lies at the roadside; the model is dressed in the same way as the beach anglers
  const pivot = new THREE.Group(), body = new THREE.Group(); pivot.add(body); pivot.position.set(spot.x, bridgeHeight(spot.x, spot.z) + .28, spot.z); pivot.rotation.y = Math.random() * 6; body.rotation.x = Math.PI / 2 * .96; body.position.y = .1; city.add(pivot);
  { const cv = CB.defaultVariant('kk', 'l'); dressModel(body, anglerLook(cv, 'none', 3)).then(() => { if (body.userData.rig) body.userData.rig.play('Idle', .2); }); }
  const mark = rescueMark('#FFC93C'); mark.position.set(spot.x, bridgeHeight(spot.x, spot.z), spot.z); city.add(mark);
  AMB.run = { poi, done, stage: 'go', left: RESCUE_TIME, spot, bay, pivot, mark, done0: false, hudT: 0, t: 0 };
  $('app').classList.add('amb'); $('ambHud').hidden = false;
  traffic.setQuiet([[bay.x - 36, bay.x + 36, bay.z - 36, bay.z + 36], [spot.x - 26, spot.x + 26, spot.z - 26, spot.z + 26]]); // no traffic jam at the bay or at the patient
  beginDrive({ T: CARS.ambulance, model, x: bay.x, z: bay.z, a: 0, amb: true });
  setCarView(false, false); sfx.siren.start();
  toast('Ikut anak panah ke pesakit. Berhenti dekat dia untuk angkut. Siren dah dipasang.', 5);
}
function rescueEnd(ok, why) {
  const r = AMB.run; if (!r) return; AMB.run = null;
  const d = stopDriving(); sfx.siren.stop(); traffic.setQuiet(null);
  $('app').classList.remove('amb'); $('ambHud').hidden = true;
  city.remove(r.pivot); city.remove(r.mark);
  const model = AMB.model, bay = r.bay, c = Math.cos(d.a), sn = Math.sin(d.a);
  let spot = null; for (const [f, sd] of [[0, -3.4], [0, 3.4], [-4, 0], [4, 0], [0, -5], [0, 5]]) { const x = d.x + c * f - sn * sd, z = d.z + sn * f + c * sd; if (!blockedFootprint(x, z, 1, 1)) { spot = [x, z]; break; } }
  model.position.set(bay.x, bridgeHeight(bay.x, bay.z), bay.z); model.rotation.set(0, 0, 0); AMB.col && colliders.push(AMB.col);
  player.position.set(spot ? spot[0] : d.x, 0, spot ? spot[1] : d.z); player.rotation.y = Math.atan2(sn, c) || 0; cityYaw = Math.atan2(-c, -sn); cityCam.position.set(d.x, 30, d.z + 24);
  if (ok) { sfx.fish(); r.done(Math.max(0, Math.round(r.left / RESCUE_TIME * 40))); } else { toast(T_(why), 4); }
}
function rescueTick(dt) {
  const r = AMB.run, d = drv; if (!r || !d) return;
  r.t += dt; r.left -= dt; AMB.model.userData.lights(r.t);
  const tgt = r.stage === 'go' ? r.spot : r.bay, dist = Math.hypot(tgt.x - d.x, tgt.z - d.z);
  r.mark.userData.ring.scale.setScalar(1 + .12 * Math.sin(r.t * 4)); r.mark.userData.beam.material.opacity = .18 + .08 * Math.sin(r.t * 4);
  if (r.stage === 'go') r.mark.position.set(r.spot.x, 0, r.spot.z);
  if (dist < 8 && Math.abs(d.v) < 10) {
    if (r.stage === 'go') { r.stage = 'back'; r.pivot.visible = false; r.mark.userData.ring.material.color.set('#4ADE80'); r.mark.userData.beam.material.color.set('#4ADE80'); r.mark.position.set(r.bay.x, bridgeHeight(r.bay.x, r.bay.z), r.bay.z); sfx.card(); toast('Pesakit dah naik! Bawa balik ke hospital cepat.', 4); }
    else return rescueEnd(true);
  }
  if (r.left <= 0) return rescueEnd(false, 'Masa tamat. Pesakit dihantar oleh pasukan lain. Cuba lagi!');
  if ((r.hudT -= dt) <= 0) {
    r.hudT = .15; const nx = navRoute && AMB.run ? progress(navRoute, d.x, d.z, 16).ahead : null, rel = Math.atan2((nx ? nx[1] : tgt.z) - d.z, (nx ? nx[0] : tgt.x) - d.x) - d.a, s2 = Math.max(0, Math.ceil(r.left));
    $('ambT').innerHTML = `<span style="display:inline-block;transform:rotate(${rel}rad)">&#10148;</span> ` + T_(r.stage === 'go' ? 'Ambil pesakit' : 'Bawa ke hospital') + ' · ' + Math.round(dist) + ' m';
    $('ambTime').textContent = Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0');
  }
}
// ---- driving pads (wheel left, pedals right) and tyre marks ----
const DP = { steer: 0, gas: false, brk: false, drift: false };
// Driving control schemes (after Asphalt / Real Racing: auto-accelerate is the easy default; manual keeps a gas pedal; tilt turns the phone like a wheel)
const CTL_NAMES = { auto: 'Kawalan: Auto', manual: 'Kawalan: Manual', tilt: 'Kawalan: Condong' };
let CTL = 'manual'; try { const v = localStorage.getItem('mk_ctl2'); if (CTL_NAMES[v]) CTL = v; } catch (e) {}
let tiltPhi = 0, tiltBase = null, tiltOn = false;
const onTilt = e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const p = Math.atan2(-a.x, a.y); if (tiltBase === null) tiltBase = p; let d = p - tiltBase; d = Math.atan2(Math.sin(d), Math.cos(d)); tiltPhi = d; };
async function tiltStart() { try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') return false; } if (typeof DeviceMotionEvent === 'undefined') return false; if (!tiltOn) { window.addEventListener('devicemotion', onTilt); tiltOn = true; } tiltBase = null; return true; } catch (e) { return false; } }
function tiltStop() { if (tiltOn) { window.removeEventListener('devicemotion', onTilt); tiltOn = false; } tiltPhi = 0; tiltBase = null; }
const CTL_SHORT = { auto: 'Auto', manual: 'Manual', tilt: 'Condong' };
function applyCtl(toastIt) { $('ctlBtn').textContent = T_(CTL_SHORT[CTL]); $('pdGas').textContent = T_(CTL === 'manual' ? 'Gas' : 'Pecut'); if (toastIt) toast(T_(CTL_NAMES[CTL]), 1.6); }
$('ctlBtn').onclick = async () => { const order = ['manual', 'auto', 'tilt']; CTL = order[(order.indexOf(CTL) + 1) % 3]; if (CTL === 'tilt') { if (!(await tiltStart())) { toast(T_('Gerakan tak dibenarkan. Guna sentuhan.'), 2.5); CTL = 'manual'; } } else tiltStop(); try { localStorage.setItem('mk_ctl2', CTL); } catch (e) {} applyCtl(true); };
function padSync() { const k = $('steerKnob'); if (k) k.style.transform = `translateX(${DP.steer * (($('steerPad').clientWidth - 66) / 2)}px)`; [['pdGas', 'gas'], ['pdBrk', 'brk']].forEach(([id, key]) => $(id).classList.toggle('on', DP[key])); }
{ const pad = $('steerPad'); let pid = null;
  const upd = e => { const r = pad.getBoundingClientRect(), half = (r.width - 66) / 2; DP.steer = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / half)); if (Math.abs(DP.steer) < .08) DP.steer = 0; padSync(); };
  pad.addEventListener('pointerdown', e => { pid = e.pointerId; pad.setPointerCapture(pid); e.preventDefault(); upd(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === pid) upd(e); });
  const end = e => { if (e.pointerId !== pid) return; pid = null; DP.steer = 0; padSync(); };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  [['pdGas', 'gas'], ['pdBrk', 'brk']].forEach(([id, key]) => { const b = $(id); let p2 = null;
    b.addEventListener('pointerdown', e => { p2 = e.pointerId; b.setPointerCapture(p2); e.preventDefault(); DP[key] = true; padSync(); });
    const up = e => { if (e.pointerId !== p2) return; p2 = null; DP[key] = false; padSync(); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); });
}
const SKIDS = []; { const g = new THREE.PlaneGeometry(.5, 1.2); g.rotateX(-Math.PI / 2); for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#1B1A22', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.visible = false; m.renderOrder = 3; city.add(m); SKIDS.push({ m, life: 0 }); } }
let skidI = 0, skidT = 0;
function skidMarks(d, dt) {
  SKIDS.forEach(s => { if (s.life > 0) { s.life -= dt; s.m.material.opacity = Math.max(0, Math.min(.5, s.life / 6 * .5)); if (s.life <= 0) s.m.visible = false; } });
  if (Math.abs(d.slip || 0) < .24 || d.v < 5 || bridgeHeight(d.x, d.z) > .05) return;
  if ((skidT -= dt) > 0) return; skidT = .05;
  const c = Math.cos(d.a), sn = Math.sin(d.a);
  for (const sd of [-1, 1]) { const s = SKIDS[skidI++ % SKIDS.length]; s.m.position.set(d.x - c * 1.3 - sn * sd * .8, .1, d.z - sn * 1.3 + c * sd * .8); s.m.rotation.y = -d.va; s.life = 6; s.m.visible = true; s.m.material.opacity = .5; }
  sfx.skid && sfx.skid(Math.min(1, Math.abs(d.slip)));
}
function driveFrame(dt) {
  const d = drv; let thr = (DP.gas ? 1 : 0) - (DP.brk ? 1 : 0), st = DP.steer * 1.15; const hb = false; // no drift in the cars
  if (keys['w'] || keys['arrowup']) thr += 1; if (keys['s'] || keys['arrowdown']) thr -= 1; if (keys['d'] || keys['arrowright']) st += 1; if (keys['a'] || keys['arrowleft']) st -= 1;
  thr = Math.max(-1, Math.min(1, Math.abs(thr) < .18 ? 0 : thr));
  // auto-accelerate: the car holds a cruising speed by itself; Pecut (gas) goes faster, Brek slows, stops and reverses
  if (CTL !== 'manual' && thr === 0) { const cruise = d.test ? 11.8 : d.T.max * .56; thr = d.v < cruise ? 1 : 0; }
  // fine control near the middle of the wheel (curve), full lock at the ends; tilt adds the phone's rotation
  st = Math.sign(st) * Math.pow(Math.min(1.15, Math.abs(st)), 1.45); if (CTL === 'tilt') st += Math.max(-1.1, Math.min(1.1, tiltPhi * 1.9));
  st = Math.max(-1, Math.min(1, Math.abs(st) < .06 ? 0 : st));
  d.steer = (d.steer || 0) + (st - (d.steer || 0)) * Math.min(1, dt * 9); // smoothed wheel
  const imp = stepCar(d, d.T, { thr, steer: d.steer, hb }, dt, carBlocked); skidMarks(d, dt);
  const firstHit = imp > 2.5 && carHit <= 0;
  if (firstHit) { carHit = .35; const k = Math.min(1, imp / 22); sfx.crash(.4 + k); camShake = Math.max(camShake, .1 + k * .5); try { if (imp > 8) navigator.vibrate && navigator.vibrate(30 + k * 60); } catch (e) {} }
  if (firstHit && imp > 6) { if (d.test) testPenalty(2, 'Melanggar!'); if (d.amb && AMB.run) { AMB.run.left -= 8; toast(T_('Langgar! -8 saat'), 1.6); } }
  carHit -= dt; d.thr = thr;
  d.stuckT = thr > 0 && Math.abs(d.v) < .6 && !d.test ? (d.stuckT || 0) + dt : 0; { const sh = d.stuckT > 4; if ($('stuckBtn').hidden === sh) $('stuckBtn').hidden = !sh; }
  { const [ex0, ez0] = nearestWalkable(d.x, d.z); player.position.set(ex0, 0, ez0); } if (!d.test && d.slot) { const P = poses[d.slot]; P.x = d.x; P.z = d.z; P.a = d.a; }
  if (d.test) testTick(dt);
  if (d.amb) rescueTick(dt);
  { const myCar = d.model; myCar.position.set(d.x, bridgeHeight(d.x, d.z), d.z); myCar.rotation.y = -d.a; myCar.rotation.z = -(d.steer || 0) * Math.min(1, Math.abs(d.v) / d.T.max) * .05; }
  if (!d.fp) { const want = Math.atan2(-Math.cos(d.a), -Math.sin(d.a)); let dy = want - cityYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); cityYaw += dy * Math.min(1, dt * (Math.abs(d.v) < 1 ? .6 : 2.4)); }
  sfx.engine.set(Math.min(1, Math.abs(d.v) / d.T.max), Math.max(0, thr));
}
// bottom prompt: "Naik kereta" next to the parked car, "Turun" + "Hon" + speed while driving
function carUI(dt) {
  let show = false, label = '';
  if (mode === 'city' && !$('hud').hidden) {
    if (drv) { show = true; label = drv.test ? 'Tamat ujian' : drv.amb ? 'Henti misi' : drv.T.bike ? 'Turun motor' : 'Turun kereta'; }
    else if (!nearPOI) { const ns = nearVehicle(); if (ns) { show = true; label = ns === 'bike' ? 'Naik motor' : 'Naik kereta'; } }
  }
  // Turun only works when (nearly) stopped
  carPrompt = show; $('carBtn').hidden = !show; $('carBtn').disabled = !!drv && !drv.test && !drv.amb && Math.abs(drv.v) > 6; if (show && $('carBtn').dataset.l !== label) { $('carBtn').dataset.l = label; $('carBtn').textContent = T_(label); }
  $('hornBtn').hidden = !drv; $('ctlBtn').hidden = !drv; $('viewBtn').hidden = !drv || !!drv.amb || !!drv.T.bike; $('carSpd').hidden = !drv;
  if (drv && (spdT -= dt) <= 0) { spdT = .12; $('carSpd').textContent = Math.round(Math.abs(drv.v) * 3.2) + ' km/j'; }
  { const nc = Math.hypot(player.position.x - 193, player.position.z - 145) < 14; cafeRoof.forEach(m => { m.opacity += ((nc ? .14 : 1) - m.opacity) * Math.min(1, dt * 5); }); }
  garageRoof.forEach(m => { const near = Math.hypot(player.position.x - GARAGE.x, player.position.z - GARAGE.z) < 16; m.opacity += ((near ? .12 : 1) - m.opacity) * Math.min(1, dt * 5); });
}
$('carBtn').onclick = () => { if (drv?.amb) rescueEnd(false, 'Misi dihentikan.'); else if (drv?.test) endDriveTest(false, 'Ujian dihentikan.'); else if (drv) leaveCar(); else enterCar(); };
$('hornBtn').onclick = () => sfx.horn();
$('viewBtn').onclick = () => { if (!drv) return; if (drv.amb) { toast('Ambulans guna pandangan belakang.', 2); return; } setCarView(!drv.fp); }; // inside the ambulance body the cockpit camera sees only its own walls
window.addEventListener('keydown', e => { if (mode !== 'city') return; if (e.key.toLowerCase() === 'f' || (e.key === ' ' && drv)) { if (drv?.test) return; if (drv) leaveCar(); else if (carPrompt) enterCar(); } if (e.key.toLowerCase() === 'h' && drv) sfx.horn(); if (e.key.toLowerCase() === 'v' && drv) setCarView(!drv.fp); });

function openCarShop(kind = 'car') {
  const bike = kind === 'bike', ORDER = bike ? BIKE_ORDER : CAR_ORDER, was = mode; mode = 'ui'; closeSheet();
  let type = ownedCar(kind) && ORDER.includes(ownedCar(kind).type) ? ownedCar(kind).type : bike ? 'skuter' : 'myvi', color = CARS[type].colors[0], pend = false, champ = null;
  const el = overlay('fshop', '<div class="fpc"></div>', () => { mode = was === 'ui' ? 'city' : was; });
  const draw = () => {
    const T = CARS[type], oc = ownedCar(kind), refund = oc ? Math.round(CARS[oc.type].price * TRADE_IN) : 0, cost = Math.max(0, T.price - refund);
    const same = oc && oc.type === type && oc.color === color, locked = !!T.rare && !(champ && champ.ok), can = !locked && S.kupang >= cost;
    const tabs = ORDER.map(id => `<button class="ctab ${id === type ? 'on' : ''}" data-t="${id}">${CARS[id].n}</button>`).join('');
    const sw = T.colors.length < 2 ? '' : T.colors.map(c => `<button class="csw ${c === color ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="Warna"></button>`).join('');
    const bars = (v, lo, hi) => { const n = Math.max(1, Math.min(5, Math.round(1 + 4 * (v - lo) / (hi - lo)))); return '<i class="bar">' + '<b></b>'.repeat(n) + '</i>'; };
    el.querySelector('.fpc').innerHTML = `<div class="eyebrow">${bike ? 'Kedai Motor · Bilik Pameran' : 'Abe Din Auto · Bilik Pameran'}</div><div class="pill" style="font-size:22px"><span class="coin">P</span>${S.kupang} Pitis</div>
      <canvas id="cvCar" class="cvcar"></canvas>
      <div class="ctabs">${tabs}</div>
      <div class="small" style="text-align:center">${T.note}</div>
      <div class="csws">${sw}</div>
      <div class="cspec"><span>Laju</span>${bars(T.max, 24, 38)}<span>Pecutan</span>${bars(T.acc, 14, 20)}<span>Stereng</span>${bars(T.turn, 1.6, 2.3)}</div>
      ${oc ? `<div class="small" style="text-align:center">Kenderaan kau sekarang: ${CARS[oc.type].n}. Tukar baru, yang lama dapat balik ${refund} Pitis.</div>` : ''}
      ${T.rare ? `<div class="small" style="text-align:center">${locked ? 'Terkunci. Jadi nombor 1 papan Time Attack bulanan Mos Kart untuk satu bulan penuh.' : (PLAYER && PLAYER.title === 'Pengasas' ? 'Akaun Pengasas: tiada syarat, bayar dengan Pitis sahaja.' : 'Gelaran Juara Bulanan disahkan. Kau layak beli kereta ini.')}</div>${locked && champ ? `<div class="small" style="text-align:center">${champ.rank ? 'Kau dah ada masa bulan ini. Kejar tempat pertama.' : 'Kau belum catat masa bulan ini.'}</div>` : ''}` : ''}
      ${same ? '<div class="btn line" style="opacity:.7;pointer-events:none">Kereta ini dah jadi milik kau</div>'
        : locked ? '<div class="btn line" style="opacity:.7;pointer-events:none">Terkunci · Juara Time Attack</div>'
        : `<button class="btn ${can ? 'red' : 'line'}" data-buy ${can ? '' : 'disabled'}>${pend ? 'Sahkan beli' : 'Beli'} · ${cost} Pitis</button>`}
      ${!can && !same && !locked ? '<div class="small" style="text-align:center">Pitis belum cukup. Siapkan quest, pancing atau main Arena Meney.</div>' : ''}
      <div class="small" style="text-align:center">Kenderaan dihantar ke garaj tepi rumah Danial. Pitis tiada nilai tunai.</div>
      <button class="btn ghost" data-x>Tutup</button>`;
    carPreview(renderer, el.querySelector('#cvCar'), type, color);
  };
  draw(); Promise.all([loadPack('shop'), loadPack('rare'), loadScooter()]).then(() => { if (el.isConnected) draw(); }).catch(() => {});
  // the rare car needs a Time Attack monthly title; the server answers, the flag is only a cache for the lock label
  if (supabase) ensureSession().then(ok => ok && supabase.rpc('kart_champion')).then(r => { const row = r && r.data && (Array.isArray(r.data) ? r.data[0] : r.data); if (row) { champ = { ok: !!row.champion, rank: row.month_rank, ms: row.month_ms }; if (el.isConnected) draw(); } }).catch(() => {}); // the pack cars appear as soon as their file has loaded
  el.addEventListener('click', async e => {
    const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]');
    if (t) { type = t.dataset.t; color = CARS[type].colors[0]; pend = false; sfx.click(); draw(); return; }
    if (c) { color = c.dataset.c; pend = false; sfx.click(); draw(); return; }
    if (e.target.closest('[data-buy]')) {
      const T = CARS[type], oc = ownedCar(kind), refund = oc ? Math.round(CARS[oc.type].price * TRADE_IN) : 0, cost = Math.max(0, T.price - refund);
      if (S.kupang < cost || (T.rare && !(champ && champ.ok))) return;
      if (!pend) { pend = true; draw(); return; }
      if (T.rare) { // final server check right before paying
        const r = supabase && await ensureSession() ? await supabase.rpc('kart_champion') : null, row = r && r.data && (Array.isArray(r.data) ? r.data[0] : r.data);
        if (!row || !row.champion) { champ = { ok: false }; pend = false; draw(); toast('Syarat juara belum dipenuhi.'); return; }
      }
      if (drv) leaveCar();
      if (kind === 'car' && S.flags.car && S.flags.car.gid && S.flags.gar) S.flags.gar.fleet = S.flags.gar.fleet.filter(e => e.id !== S.flags.car.gid); // the traded-in car leaves the fleet
      S.kupang -= cost; S.flags[kind] = { type, color, price: T.price }; S.wp = GARAGE.name; save(); updateHUD(); sfx.coin();
      el.remove(); mode = was === 'ui' ? 'city' : was; deliverCar(T.n, kind);
    }
  });
}
function openGarajUI() {
  const was = mode; mode = 'ui'; joy.hidden = true; joyId = null; try { sfx.stopLoops && sfx.stopLoops(); } catch (e) {}
  const rpc = supabase ? (fn, args) => ensureSession().then(ok => (ok ? supabase.rpc(fn, args) : null)) : null;
  openGaraj({ S, CARS, CAR_ORDER, save, updateHUD, toast, sfx, rpc, nick: () => S.nick || (ACCT_NAME ? ACCT_NAME.split(' ')[0] : 'Pemain'),
    preview: (cv, type, color, deco) => carPreview(renderer, cv, type, color, -.55, deco),
    setActive: (e, silent) => { S.flags.car = { type: e.type, color: e.color, price: CARS[e.type].price, gid: e.id, stripe: e.stripe || '', neon: e.neon || '', eng: e.eng || 0 }; if (!silent) { S.wp = GARAGE.name; } if (drv) leaveCar(); save(); refreshMyCar(silent ? false : 'car'); },
    clearActive: () => { delete S.flags.car; save(); refreshMyCar(); },
    onClose: () => { mode = was === 'ui' ? 'city' : was; updateHUD(); } });
  loadPack('shop').then(() => { const g = document.getElementById('garaj'); if (g) g.dispatchEvent(new Event('packload')); }).catch(() => {});
}
// Short "on the way" card, then the car appears in the garage and the map points there.
function deliverCar(name, slot) {
  const card = document.createElement('div'); card.className = 'carcard'; card.innerHTML = `<div class="eyebrow">Abe Din Auto</div><div class="tag" style="font-size:24px">Kereta kau sedang dihantar ke rumah Danial…</div>`; document.body.appendChild(card);
  setTimeout(() => { refreshMyCar(slot || true); card.remove(); toast(name + ' dah sampai di garaj tepi rumah Danial! Ikut penanda kuning untuk ambil.', 5.5); sfx.coin(); }, 1800);
}

let hudT = 0, carT = 3, qT = 0, qN = 0, qChecked = false;
// dynamic resolution: if frames get slow the render scale drops a little, and recovers when it is smooth again
let dynT = 0, dynN = 0, dynLow = 0, dynHigh = 0; const showFps = /[?&]fps\b/.test(location.search); let fpsEl = null, fpsAcc = 0, fpsN = 0;
function basePR() { return QUAL === 'rendah' ? 1 : Math.min(window.devicePixelRatio || 1, 1.75); }
function dynTick(dt) {
  dynT += dt; dynN++;
  if (showFps) { fpsAcc += dt; fpsN++; if (fpsAcc > .5) { if (!fpsEl) { fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99;background:rgba(0,0,0,.65);color:#9EF;font:700 11px monospace;padding:3px 6px;border-radius:6px;pointer-events:none'; document.body.appendChild(fpsEl); } const i = renderer.info; fpsEl.textContent = Math.round(fpsN / fpsAcc) + ' fps · ' + i.render.calls + ' calls · ' + Math.round(i.render.triangles / 1000) + 'k tri · x' + renderer.getPixelRatio().toFixed(2); fpsAcc = 0; fpsN = 0; } }
  if (dynT < 2) return;
  const fps = dynN / dynT; dynT = 0; dynN = 0;
  if (fps < 38) { dynLow++; dynHigh = 0; } else if (fps > 56) { dynHigh++; dynLow = 0; } else { dynLow = dynHigh = 0; }
  let next = dynScale;
  if (dynLow >= 1 && dynScale > .6) next = Math.max(.6, dynScale - .15);
  else if (dynHigh >= 3 && dynScale < 1) next = Math.min(1, dynScale + .1);
  if (next !== dynScale) { dynScale = next; dynLow = dynHigh = 0; renderer.setPixelRatio(Math.max(.75, basePR() * dynScale)); resize(); }
}
function tick() {
  updateCompass();
  const elapsed=clock.getDelta(), dt=Math.min(.05,elapsed); cameraFrameDt=Math.min(.25,elapsed); time += dt;
  if (mode === 'city' && $('title').hidden) dynTick(dt);
  if (mode === 'city' && QUAL === 'biasa' && !qChecked) { qT += dt; qN++; if (qT > 6) { qChecked = true; if (qN / qT < 24) { setQual('rendah', false); toast('Grafik dilaraskan ke rendah supaya lancar. Tukar di skrin tajuk.', 4); } } } // auto-lower on slow phones
  ambTick(dt);
  carT -= dt; if (carT <= 0) { carT = 4 + Math.random() * 8; if (mode === 'city' && $('title').hidden) sfx.car(undefined, .8); } // distant traffic now and then
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').hidden = true; }
  const minutes = myMinutes();
  clockFace.update(minutes);
  $('clock').textContent = fmtMin(minutes).replace(' tengah hari', ' tgh hari');
  if (!(mode === 'city' || (mode === 'ui' && !$('hud').hidden))) { online.tick(dt, false); syncEmo(false); }
  // The fishing canvas covers the city; keep its frame budget available.
  if (mode === 'fishing' || mode === 'fps') { requestAnimationFrame(tick); return; }
  if (mode === 'kart') { if (raceCtl) { raceCtl.update(dt); renderer.render(city, raceCtl.camera); } requestAnimationFrame(tick); return; }
  if (mode === 'look') renderLook(dt); else { const inCity = mode === 'city' || (mode === 'ui' && !$('hud').hidden); if (inCity) renderCity(dt); else renderState(dt); }
  requestAnimationFrame(tick);
}
function renderState(dt) {
  // waves
  const p = seaGeo.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] = seaBase[i + 1] + Math.sin(seaBase[i] * .7 + time * 1.4) * .05 + Math.cos(seaBase[i + 2] * .6 + time) * .05;
  seaGeo.attributes.position.needsUpdate = true;
  clouds.forEach(c => { c.position.x += Math.sin(time * .2 + c.userData.ph) * .002; c.position.y = 1 + Math.sin(time + c.userData.ph) * .08; });
  ring.scale.setScalar(1 + Math.sin(time * 3) * .12); beam.material.opacity = .12 + Math.sin(time * 2) * .05;
  stateOrbit += dt * (mode === 'title' ? .12 : .04);
  const asp = W / H, dist = asp < 1 ? 17 / asp : 24;
  if (yawTween && mode !== 'city') { yawTween.t = Math.min(1, yawTween.t + dt / .5); stateYaw = yawTween.a + (yawTween.b - yawTween.a) * (yawTween.t * yawTween.t * (3 - 2 * yawTween.t)); if (yawTween.t >= 1) yawTween = null; }
  if (stateTween) { stateTween.t = Math.min(1, stateTween.t + dt / .7); const e = stateTween.t * stateTween.t * (3 - 2 * stateTween.t); stateTarget.lerpVectors(stateTween.p0, stateTween.p1, e); sz = stateTween.z0 + (stateTween.z1 - stateTween.z0) * e; if (stateTween.t >= 1) stateTween = null; }
  stateScene.fog.near = 22 * Math.max(1, sz); stateScene.fog.far = 55 * Math.max(1, sz) + 60;
  if (keys['q']) stateYaw -= dt * 1.4; if (keys['e']) stateYaw += dt * 1.4;
  const base = new THREE.Vector3(Math.sin(stateOrbit * .5) * 1.5, dist * .9 * sz, dist * .44 * sz).applyAxisAngle(UP, stateYaw);
  if (stateZooming) {
    stateZoomT += dt / 1.6; const t = Math.min(1, stateZoomT), e = t * t * (3 - 2 * t);
    const to = new THREE.Vector3(kbPos.x, 2.2, kbPos.z + 2.4);
    stateCam.position.copy(base.add(stateTarget)).lerp(to, e);
    tmpV.copy(stateTarget).lerp(kbPos, e); stateCam.lookAt(tmpV);
    if (t >= 1 && stateZooming) { stateZooming = false; fade(goCity); }
  } else { stateCam.position.copy(base).add(stateTarget); stateCam.lookAt(stateTarget); }
  renderer.render(stateScene, stateCam);
  if (mode === 'state') stateLabels.forEach(l => placeLabel(l.el, l.pos, stateCam));
}
/* ---------------- quests: rewards & bag ---------------- */
function completeMission(m) {
  const r = m.reward || {};
  if (r.kupang) S.kupang += r.kupang;
  if (r.bag && !S.bag) S.bag = true;
  if (r.item && !S.items.includes(r.item)) S.items.push(r.item);
  const mp = POIS.find(q => q.name === m.target); if (mp) giveStamp(mp, true);
  S.mission++; save(); updateHUD(); sfx.draw();
  if (r.bag) { if (!S.items.includes(OLD_ROD)) { S.wp = 'Ikan Bakar Pok Su'; save(); updateHUD(); } toast('Beg Merayap dibuka! Jumpa Pok Su Mat di kedai Pok Su untuk ambil joran.', 5); }
  else if (m.k === 'Main quest 7') { S.flags.ending = true; bersih.setActive(true); setTimeout(() => toast('Watak Khas dibuka! Pilih di Rupa > Gaya.', 4.5), 4200); const hc = helpCount(); if (hc) { S.kupang += hc * 50; updateHUD(); } save(); toast(hc ? 'Kenduri Besar meriah sebab bantuan kau! +' + hc * 50 + ' Pitis' : 'Kenduri Besar selesai!', 3.5); setTimeout(() => runIntro(() => { mode = 'city'; toast('Jambatan ke Tumpat masih rosak. Cerita bersambung nanti. Merayap bebas dulu.', 5); }, (helpCount() >= 2 ? ['Rempah ratus, tikar dan lampu hiasan, semua orang puas hati. Kenduri ni meriah sebab kau.'] : []).concat(ENDING), 'endingSeen'), 1800); }
  else toast('Quest selesai' + (r.item && S.bag ? ' · ' + r.item + ' masuk beg' : '') + '. Seterusnya: ' + curMission().t);
}
const BAG_SLOTS = 8;
/* ---------------- player profile ---------------- */
let ACCT_NAME = null;
function snapAvatar() { return snapLook(ensureLook(), isDanial()); }
function snapLook(look, founder, px = 320) { // renders a look to a small transparent picture with the wardrobe scene
  const g = new THREE.Group(); lookScene.add(g);
  return dressModel(g, look, founder).then(ok => {
    if (!ok) { lookScene.remove(g); return null; }
    // a throw-away renderer so the main canvas and its settings are never touched
    let url = null; const r2 = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    try {
      r2.setPixelRatio(1); r2.setSize(px, px); r2.setClearColor(0x000000, 0);
      const cam = new THREE.PerspectiveCamera(24, 1, .1, 100); cam.position.set(0, 3.5, 12.5); cam.lookAt(0, 2.5, 0); g.rotation.y = Math.PI + .35;
      const bg = lookScene.background; lookScene.background = null; lkPed.visible = false; r2.render(lookScene, cam); lookScene.background = bg; lkPed.visible = true; url = r2.domElement.toDataURL('image/png');
    } finally { r2.dispose(); r2.forceContextLoss(); lookScene.remove(g); }
    return url;
  }).catch(() => { lookScene.remove(g); return null; });
}
function openProfile() {
  const was = mode; if (was === 'title') mode = 'ui'; else mode = 'ui'; const back = was === 'ui' ? 'city' : was;
  const look = ensureLook(), vr = (CB.VARIANTS[look.style] || []).find(v => v[0] === look.cv), arr = (ARR.find(a => a.id === S.arrival) || null);
  const total = POIS.length, done = POIS.filter(q => S.stamps.includes(q.stamp)).length, rare = S.items.slice(0, 12);
  const nm = isDanial() ? 'Danial' : S.nick || (ACCT_NAME ? ACCT_NAME.split(' ')[0] : 'Tetamu');
  $('profile').innerHTML = `<div class="pf"><div class="eyebrow">Profil pemain</div><div class="av" id="pfAv"></div>
    <input class="nick" id="pfNick" ${isDanial() ? 'readonly' : ''} maxlength="16" value="${nm.replace(/"/g, '&quot;')}" aria-label="Nama panggilan" autocomplete="off">
    <div class="pbadge" style="margin:0">${PLAYER ? playerLabel(PLAYER) : 'Tetamu · belum daftar'}</div>
    <label class="small" style="display:flex;gap:8px;align-items:center;justify-content:center"><input type="checkbox" id="pfOn" ${S.flags.hideOnline ? '' : 'checked'}> Tunjuk saya kepada pemain lain yang sedang online</label><div class="small" id="pfOnN">${onlineOn ? online.count + ' ' + T_('pemain lain online sekarang') : ''}</div>
    <div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap"><button class="btn line" id="pfCtl" style="font-size:14px;height:42px"></button><button class="btn line" id="pfSens" style="font-size:14px;height:42px"></button></div>
    <div class="grid"><div class="pstat"><b>${S.kupang}</b><span>Pitis</span></div><div class="pstat"><b>${done}/${total}</b><span>Cop pasport</span></div><div class="pstat"><b>${Math.min(S.mission, MAIN_N)}/${MAIN_N}</b><span>Main quest</span></div>
      <div class="pstat"><b>${S.licence ? 'Ada' : 'Belum'}</b><span>Lesen JPJ</span></div><div class="pstat"><b>${S.items.length}</b><span>Barang rare</span></div><div class="pstat"><b>${S.flags.fishTotal || 0}</b><span>Ikan dipancing</span></div></div>
    <div class="small">${S.watak === 'pelancong' ? 'Pelancong' : 'Perantau'}${arr ? ' · tiba melalui ' + arr.n : ''}</div>
    ${rare.length ? `<div class="chips">${rare.map(i => `<i>${i}</i>`).join('')}</div>` : ''}
    <div class="row">${isDanial() ? '' : '<button class="btn ghost" id="pfLook">Tukar rupa</button>'}<button class="btn ghost" id="pfPP">Pasport</button></div><button class="btn ghost" id="pfBook">Buku Ikan</button>
    <button class="btn" id="pfClose">Tutup</button><button class="btn ghost" id="pfReset" style="color:#E03E36">Mula semula dari awal</button>${PLAYER ? '' : '<div class="small">Daftar dibuka 12 Dis. Perintis (beta tester) log masuk di skrin tajuk untuk dapat nombor pemain.</div>'}</div>`;
  $('profile').hidden = false;
  const close = () => { save(); $('profile').hidden = true; mode = back; };
  { const paint = () => { $('pfCtl').textContent = T_('Kawalan') + ': ' + T_(CTL_N[S.flags.ctl === 'dual' ? 'dual' : 'float']); $('pfSens').textContent = T_('Kepekaan') + ': ' + T_(SENS_N[S.flags.sens == null ? 1 : S.flags.sens]); };
    $('pfCtl').onclick = () => { S.flags.ctl = S.flags.ctl === 'dual' ? 'float' : 'dual'; save(); paint(); toast(S.flags.ctl === 'dual' ? T_('Sentuh kiri skrin untuk jalan, kanan untuk pusing dan tengok langit.') : T_('Sentuh mana-mana untuk jalan. Jari kedua memusing pandangan.'), 3.2); };
    $('pfSens').onclick = () => { S.flags.sens = ((S.flags.sens == null ? 1 : S.flags.sens) + 1) % 3; save(); paint(); }; paint(); }
  $('pfOn').onchange = e => { S.flags.hideOnline = !e.target.checked; save(); onlineOn = !S.flags.hideOnline && mode !== 'title'; online.set(onlineOn); };
  $('pfNick').onchange = e => { S.nick = e.target.value.trim().slice(0, 16) || null; save(); };
  $('pfBook').onclick = () => { close(); openFishBook(); }; $('pfClose').onclick = close; if ($('pfLook')) $('pfLook').onclick = () => { close(); openLook(was === 'title' ? 'arrive' : 'city'); };
  $('pfPP').onclick = () => { close(); openPassport(); };
  if ($('pfReset')) $('pfReset').onclick = async () => {
    if (!confirm(T_('Mula semula dari awal? Pitis, cop, quest, beg dan lesen dalam game akan dipadam (rupa kekal). Baucar dan Cop Emas sebenar tidak terjejas. Tidak boleh dibatalkan.'))) return;
    const keep = { look: S.look, nick: S.nick };
    S = { kupang: 100, stamps: [], watak: null, arrival: null, mission: 0, bag: false, items: [], wp: null, look: keep.look, licence: false, flags: {}, nick: keep.nick, fresh: true }; // fresh: a deliberate restart, so an older server copy must never bring the old game back
    save(); $('pfReset').textContent = 'Menyimpan...';
    let ok = false; try { ok = await Promise.race([flushNow(), new Promise(r => setTimeout(() => r(false), 8000))]); } catch (e) {}
    if (!ok) toast('Simpanan ke pelayan belum siap, akan cuba lagi semasa kau log masuk', 3);
    location.reload();
  };
  snapAvatar().then(url => { const av = $('pfAv'); if (av && url) av.innerHTML = `<img src="${url}" alt="Watak kau">`; });
}
if (import.meta.env.DEV && canPlay() && new URLSearchParams(location.search).has('stadium')) {
  const button = document.createElement('button');
  button.className = 'btn red'; button.textContent = 'Acara stadium';
  button.onclick = openPenalties; $('startBtn').before(button);
}
// test shortcut: merayap.my/kb/?memancing adds an "Uji memancing" button on the title screen (opens the fishing game straight away)
if (import.meta.env.DEV && canPlay() && /[?&]lumba\b/.test(location.search)) { const b = document.createElement('button'); b.className = 'btn red'; b.textContent = 'Uji lumba kart'; b.onclick = () => { $('title').hidden = true; S.watak = S.watak || 'pelancong'; buildPlayer(); spawn(S.arrival || 'ecrl'); goCity(); runKart(); }; $('startBtn').before(b); }
if (import.meta.env.DEV && canPlay() && /[?&]memancing\b/.test(location.search)) { const b = document.createElement('button'); b.className = 'btn red'; b.textContent = 'Uji memancing'; b.onclick = () => startFishing({ need: 0, have: 0, title: 'Ikan', onCatch: f => { S.flags.fishTotal = (S.flags.fishTotal || 0) + 1; sfx.coin(); }, onClose: () => location.reload() }); $('startBtn').before(b); }
$('pitisBtn').onclick = () => { if (mode === 'city' || mode === 'state') openProfile(); }; $('profBtn').onclick = () => { if (canPlay()) openProfile(); };
// "Tersangkut?": move to the nearest free spot, or go home. Reachable from the Beg and shown automatically when the car sits still on full gas.
function safeSpot(x, z, a, car) {
  for (let r = 4; r <= 44; r += 2) for (let k = 0; k < 20; k++) { const t = k * Math.PI / 10, nx = x + Math.cos(t) * r, nz = z + Math.sin(t) * r; if (car ? (!carBlocked(nx, nz, a) && !blockedFootprint(nx, nz, 1.6, 1.6)) : !blockedFootprint(nx, nz, 1.2, 1.2)) return [nx, nz]; }
  return null;
}
function openStuck() {
  const back = mode === 'ui' ? 'city' : mode, car = !!drv, canHome = !car || (!drv.test && !drv.amb);
  mode = 'ui'; const el = $('bag');
  el.innerHTML = `<div class="eyebrow">Bantuan</div><div class="tag" style="font-size:32px">Tersangkut?</div><div class="small" style="max-width:320px">Pilih satu. Tiada apa yang hilang.</div><button class="btn" id="stNear">Alih ke tempat lapang berdekatan</button>${canHome ? '<button class="btn line" id="stHome">Balik ke rumah Danial</button>' : ''}<button class="btn ghost" id="stClose">Tutup</button>`;
  el.hidden = false;
  const done = () => { el.hidden = true; mode = back; if (drv) { drv.stuckT = 0; $('stuckBtn').hidden = true; } };
  const hit = (b, f) => { let busy = false; const g = e => { e && e.preventDefault && e.preventDefault(); if (busy) return; busy = true; if (f() === false) busy = false; }; b.addEventListener('pointerup', g); b.addEventListener('click', g); };
  hit($('stClose'), done);
  hit($('stNear'), () => {
    const x = car ? drv.x : player.position.x, z = car ? drv.z : player.position.z, sp = safeSpot(x, z, car ? drv.a : 0, car);
    if (!sp) { toast(T_('Tiada tempat lapang berdekatan. Cuba Balik ke rumah.'), 2.6); return false; }
    if (car) { drv.x = sp[0]; drv.z = sp[1]; drv.v = 0; if (!drv.test && drv.slot) { poses[drv.slot].x = sp[0]; poses[drv.slot].z = sp[1]; } } else player.position.set(sp[0], 0, sp[1]);
    cityCam.position.set(sp[0], 30, sp[1] + 24); sfx.click(); done();
  });
  if (canHome) hit($('stHome'), () => {
    if (car) { const sl = drv && drv.slot; stopDriving(); if (sl) { Object.assign(poses[sl], homePose(sl)); placeMyCar(); } }
    spawn(S.arrival || 'ecrl'); cityCam.position.set(player.position.x, 30, player.position.z + 24); sfx.click(); done(); toast(T_('Dah sampai rumah.'), 1.6);
  });
}
function openBag() {
  const was = mode; mode = 'ui';
  const INFO = { [OLD_ROD]: ['rod', 'Untuk tali air dan paya'], 'Joran Sungai': ['rod', 'Boleh memancing di sungai'], 'Joran Laut': ['rod', 'Untuk pantai'], 'Joran Dalam': ['rod', 'Untuk laut dalam, naik bot'], Jala: ['net', 'Tebar untuk dapat umpan'], Bubu: ['trap', 'Letak di tepi air, ambil semula'], 'Lampu Kepala': ['lamp', 'Wajib memancing waktu malam'], 'Lencana Lesen': ['badge', 'Lesen memandu dalam game'], 'Lencana Kaki Rayap': ['badge', 'Ahli komuniti Kaki Rayap'], [BADGE]: ['badge', 'Setia 7 hari berturut-turut'], 'Baju Melayu Kenduri': ['shirt', 'Pakaian Kenduri Besar'], 'Kain pelikat Bazar': ['kain', 'Dari Bazar Tok Guru'], 'Kot sukarelawan': ['coat', 'Hadiah misi ambulans'], 'Peta lipat KB': ['mapi', 'Peta Kota Bharu'], 'Songkok corak wau': ['songkok', 'Songkok bercorak wau'], 'Topi graduasi': ['cap', 'Hadiah UMK'] };
  const CAT = { Alat: 'Alat', Pakaian: 'Pakaian', Lencana: 'Lencana', Umpan: 'Umpan dan ikan' };
  const catOf = n => /^Joran|^Jala$|^Bubu$|Lampu/.test(n) ? 'Alat' : /Baju|Kain|Kot|Songkok|Topi/.test(n) ? 'Pakaian' : 'Lencana';
  const list = S.items.map(n => { const d = INFO[n] || ['bag', 'Barang dalam beg']; return { n, icon: d[0], sub: d[1], cat: catOf(n) }; });
  const bl = S.flags.bait || {}, fishN = S.flags.fishStock?.count || 0;
  BAIT_ORDER.filter(id => id === 'cacing' || (bl[id] || 0) > 0).forEach(id => list.push({ n: BAITS[id].n, icon: 'worm', sub: BAITS[id].note, cat: 'Umpan', count: id === 'cacing' ? 0 : bl[id] }));
  if (fishN) list.push({ n: 'Ikan dalam beg', icon: 'fish', sub: 'Jual di Pok Su atau Pasar Ikan.', cat: 'Umpan', count: fishN });
  let tab = list.some(x => x.cat === 'Alat') ? 'Alat' : (list[0]?.cat || 'Alat'), sel = 0;
  const drawInv = () => {
    const box = $('bInv'); if (!box) return;
    const items = list.filter(x => x.cat === tab); sel = Math.min(sel, Math.max(0, items.length - 1));
    const slots = Array.from({ length: Math.max(8, Math.ceil(items.length / 4) * 4) }, (_, i) => items[i] ? `<button class="bs2${i === sel ? ' sel' : ''}" data-i="${i}" aria-label="${T_(items[i].n)}">${ic(items[i].icon, 38)}${items[i].count ? `<i>${items[i].count}</i>` : ''}</button>` : '<div class="bs2 empty"></div>').join('');
    const it = items[sel];
    box.innerHTML = `<div class="btabs">${Object.keys(CAT).map(k => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${T_(CAT[k])}</button>`).join('')}</div><div class="bgrid4">${slots}</div>
      <div class="bdet">${it ? `${ic(it.icon, 54)}<div><b>${T_(it.n)}</b><small>${T_(it.sub)}${it.count ? ' · ×' + it.count : ''}</small></div>` : `<small>${T_('Belum ada barang di sini.')}</small>`}</div>`;
  };
  $('bag').innerHTML = S.bag
    ? `<div class="eyebrow">Inventori</div><div class="tag" style="font-size:32px">Beg Merayap</div><div id="bInv"></div><div class="small">Barang dalam game sahaja · tiada nilai tunai</div><button class="btn ghost" id="bagLook">Tukar rupa</button><button class="btn" id="bagClose">Tutup</button>`
    : `<div class="eyebrow">Inventori</div><div class="tag" style="font-size:30px">Beg berkunci</div><div class="small">Siapkan Main quest 3 di Bazar Tok Guru untuk dapat Beg Merayap percuma.</div><button class="btn ghost" id="bagLook">Tukar rupa</button><button class="btn" id="bagClose">OK</button>`;
  drawInv(); $('bInv') && ($('bInv').onclick = e => { const t = e.target.closest('[data-t]'), sl = e.target.closest('[data-i]'); if (t) { tab = t.dataset.t; sel = 0; drawInv(); sfx.click(); } else if (sl) { sel = +sl.dataset.i; drawInv(); sfx.click(); } });
  if (S.bag && S.items.includes(OLD_ROD)) {
    const info = document.createElement('p');
    const stock = S.flags.fishStock?.count || 0;
    info.textContent = stock ? `${stock} ekor ikan dalam beg · Jual di Ikan Bakar Pok Su` : 'Joran Lama sesuai di tali air Pasir Tumboh.';
    const fish = document.createElement('button');
    fish.className = 'btn line'; fish.textContent = 'Memancing dengan ' + (RODS[ownedRods().slice(-1)[0]]?.n || 'Joran Lama');
    fish.onclick = () => {
      if (!fishingWater(player.position) || was !== 'city') { info.textContent = 'Tutup beg dan berjalan ke tebing hingga butang Pancing muncul.'; return; }
      $('bag').hidden = true; startKstFishing(true);
    };
    $('bagClose').before(info, fish);
  } else if (S.bag) {
    const guide = document.createElement('button');
    guide.className = 'btn line'; guide.textContent = 'Cari Pok Su Mat';
    guide.onclick = () => { S.wp = 'Ikan Bakar Pok Su'; save(); updateHUD(); $('bagClose').click(); };
    $('bagClose').before(guide);
  }
  { const sb = document.createElement('button'); sb.className = 'btn line'; sb.textContent = 'Tersangkut?'; sb.onclick = openStuck; $('bagClose').before(sb); }
  $('bag').hidden = false; $('bagLook').onclick = () => { $('bag').hidden = true; mode = was === 'ui' ? 'city' : was; openLook('city'); };
  $('bagClose').onclick = () => { $('bag').hidden = true; mode = was === 'ui' ? 'city' : was; };
}

/* ---------------- licence test (JPJ) ---------------- */
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function licenceResult(pass, why) {
  mode = 'ui'; const el = $('licence'), close = () => { el.hidden = true; mode = 'city'; $('app').classList.remove('jpj'); };
  el.hidden = false; const first = pass && !S.licence;
  if (pass) { const jp = POIS.find(q => q.name === 'JPJ Kota Bharu'); if (jp) giveStamp(jp, true); S.licence = true; if (S.mission === 4) completeMission(MISSIONS[4]); if (first) { S.kupang += 100; if (!S.items.includes('Lencana Lesen')) S.items.push('Lencana Lesen'); } save(); updateHUD(); }
  el.innerHTML = `<div class="eyebrow">Ujian lesen (permainan)</div><div class="tag" style="font-size:34px">${pass ? 'Tahniah, lulus!' : 'Belum lulus'}</div>
    ${why ? `<div class="small" style="max-width:320px">${why}</div>` : ''}
    ${pass ? `<div class="small">${first ? 'Lesen dalam game kau aktif · +100 Pitis · Lencana Lesen dibuka (Tukar rupa → Aksesori).' : 'Lesen kau memang dah aktif.'}</div>` : '<div class="small">Cuba lagi bila kau dah sedia.</div>'}
    ${pass ? '' : '<button class="btn" id="lqAgain">Cuba lagi</button>'}<button class="btn ${pass ? '' : 'ghost'}" id="lqClose">Tutup</button>
    <div class="small" style="max-width:300px;opacity:.7">Ini permainan, bukan ujian JPJ sebenar. Lesen sebenar perlu diambil di JPJ.</div>`;
  // respond on pointerup as well as click: right after a drive a finger can still be down on a (now hidden) pedal and some phones then drop the click
  const hit = (b, fn) => { if (!b) return; let done = false; const go = e => { if (e) e.preventDefault(); if (done) return; done = true; fn(); }; b.onpointerup = go; b.onclick = go; };
  hit($('lqClose'), close); hit($('lqAgain'), () => { close(); startLicence(); });
  el.style.zIndex = 90; el.style.touchAction = 'manipulation';
}
// The licence test is practical only: a real drive in the 3D city (startDriveTest), no quiz.
function startLicence() { mode = 'ui'; startDriveTest(); }
// Driving test route (all on the road east of JPJ, Malaysia drives on the left):
// 1) east to the end and make a U-turn, keeping to the left lane and under 40 km/j in the zone  2) come back and stop at the red light's stop line
// 3) park in the parallel bay on the south kerb. Penalty points: 10 or more fails.
function jtSetLamp(state) { if (jtLamp) { jtLamp.r.material.color.set(state === 'red' ? '#FF3B30' : '#3A1512'); jtLamp.g.material.color.set(state === 'green' ? '#34D07A' : '#12301F'); } }
function startDriveTest() {
  closeSheet(); mode = 'city'; $('coach').hidden = true; $('app').classList.add('jpj');
  if (drv) stopDriving();
  const model = new THREE.Group(); model.add(buildCar('axia', '#F5F5F2')); { const L = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .34), new THREE.MeshBasicMaterial({ color: '#D8262C' })); L.position.set(-.2, 1.76, 0); model.add(L); } city.add(model);
  jt = { step: 0, pen: 0, t: 0, over: 0, offT: 0, offArmed: true, stopT: 0, parkT: 0, model, hint: '', done: false };
  jtSetLamp('green'); jtCones.forEach(cn => { cn.hit = false; cn.m.rotation.z = 0; cn.m.position.y = .6; }); traffic.setQuiet(JT.quiet);
  if (!jtMark) { jtMark = new THREE.Mesh(new THREE.ConeGeometry(.9, 1.8, 10), new THREE.MeshBasicMaterial({ color: '#FFC93C' })); jtMark.rotation.x = Math.PI; city.add(jtMark); }
  jtMark.visible = true; player.position.set(JT.start[0], 0, JT.start[1]);
  beginDrive({ T: CARS.axia, model, x: JT.start[0], z: JT.start[1], a: 0, test: true });
  $('jpjHud').hidden = false; jtStepText(); toast('Ujian memandu. Ikut lorong kiri, had laju 40 km/j. Ikut anak panah kuning.', 5);
}
const w2 = (x, z) => WORLD2.map(x, z); // old-layout coordinates -> map v2
const JT_STEPS = ['Lalui 3 pintu kon, had laju 40 km/j', 'Pusing U di hujung jalan', 'Balik dan berhenti di garisan henti (lampu merah)', 'Parkir selari di petak parkir'];
function jtStepText() { if (!jt) return; $('jpjStep').textContent = T_(JT_STEPS[jt.step]) + ' (' + (jt.step + 1) + '/4)'; }
function testPenalty(n, why) {
  if (!jt || jt.done) return; jt.pen += n; sfx.click(); toast(T_(why) + ' +' + n + ' ' + T_('mata'), 2.6);
  if (jt.pen >= JT.maxPen) endDriveTest(false, 'Mata penalti terlalu banyak (' + jt.pen + '/' + JT.maxPen + ').');
}
function testTick(dt) {
  const j = jt, d = drv; if (!j || j.done) return; j.t += dt;
  const kmh = Math.abs(d.v) * 3.2, c = Math.cos(d.a), onRoad = d.x > JT.xr[0] && d.x < JT.xr[1] && Math.abs(d.z - JT.road) < 6.8;
  // lane keeping: eastbound uses the north lane (left), westbound the south lane
  if (onRoad && Math.abs(d.v) > 2) { const laneZ = c > 0 ? JT.lane[0] : JT.lane[1], off = Math.abs(d.z - laneZ) > 3; if (off) { j.offT += dt; if (j.offT > 1.6 && j.offArmed) { j.offArmed = false; testPenalty(1, 'Keluar lorong'); } } else { j.offT = 0; j.offArmed = true; } }
  if (!j.zoneSeen && d.x > JT.zone[0] - 5 && d.x < JT.zone[1]) { j.zoneSeen = true; toast('Zon had laju 40 km/j. Perlahankan kereta.', 3.5); }
  // speed zone
  if (d.x > JT.zone[0] && d.x < JT.zone[1] && Math.abs(d.z - JT.road) < 8) { if (kmh > JT.limit) { j.over += dt; if (j.over > 1.4) { j.over = -2.5; testPenalty(2, 'Melebihi had laju'); } } else if (j.over > 0) j.over = Math.max(0, j.over - dt); }
  let obj = null;
  if (j.step === 0) {
    obj = JT.finish;
    // cone gates: pass between each pair; clipping a cone costs a point and knocks it over
    for (const cn of jtCones) if (!cn.hit && Math.hypot(d.x - cn.x, d.z - cn.z) < 1.35) { cn.hit = true; cn.m.rotation.z = 1.4; cn.m.position.y = .25; testPenalty(1, 'Langgar kon'); if (jt.done) return; }
    if (d.x > JT.finish[0] - 2 && c > 0) { j.step = 1; jtStepText(); toast('Bagus! Sekarang pusing U di hujung jalan.', 4); }
  }
  else if (j.step === 1) { obj = JT.uturn; if (Math.hypot(d.x - obj[0], d.z - obj[1]) < 5.5 && c < .3) { j.step = 2; jtSetLamp('red'); jtStepText(); toast('Pusing U siap. Balik ke barat dan berhenti di garisan henti.', 4); } }
  else if (j.step === 2) {
    obj = [JT.stopX + 3.5, JT.lane[1]];
    if (c < -.3 && d.x > JT.stopX + 1.6 && d.x < JT.stopX + 7.5 && Math.abs(d.v) < .5) { j.stopT += dt; if (j.stopT > 1.2) { j.step = 3; jtSetLamp('green'); jtStepText(); toast('Lampu hijau. Teruskan ke petak parkir.', 3.5); } } else j.stopT = 0;
    if (d.x < JT.stopX + .6 && c < 0) { j.step = 3; jtSetLamp('green'); jtStepText(); testPenalty(4, 'Langgar lampu merah'); }
  } else {
    obj = [JT.bay.x, JT.bay.z];
    const inBay = Math.abs(d.x - JT.bay.x) < 2.3 && Math.abs(d.z - JT.bay.z) < .95, ang = Math.abs(Math.atan2(Math.sin(d.a), Math.cos(d.a))), straight = ang > Math.PI - .35 || ang < .35;
    j.hint = inBay ? (straight ? 'Bagus. Berhenti sepenuhnya.' : 'Luruskan kereta dengan jalan.') : '';
    if (inBay && straight && Math.abs(d.v) < .4) { j.parkT += dt; if (j.parkT > 1.2) { endDriveTest(true); return; } } else j.parkT = 0;
  }
  jtMark.position.set(obj[0], 5 + Math.sin(j.t * 4) * .5, obj[1]); jtMark.rotation.y = j.t * 2;
  $('jpjPen').textContent = j.pen + '/' + JT.maxPen; const left = Math.max(0, JT.time - j.t); $('jpjTime').textContent = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
  if (left <= 0) endDriveTest(false, 'Masa habis.');
}
function endDriveTest(pass, why) {
  const j = jt; if (!j || j.done) return; j.done = true;
  const d = stopDriving(); traffic.setQuiet(null); city.remove(j.model); if (jtMark) jtMark.visible = false; jtSetLamp('green'); $('jpjHud').hidden = true; jt = null;
  { const [jx0, jz0] = w2(32, -50.5); player.position.set(jx0, 0, jz0); cityYaw = 0; cityCam.position.set(jx0, 30, jz0 + 24); }
  if (pass) licenceResult(true, 'Ujian memandu lulus dengan ' + j.pen + ' mata penalti.'); else licenceResult(false, why);
}

/* ---------------- talk quests (UMK, HRPZ) ---------------- */
function startTalk(p) {
  mode = 'ui'; const T = p.talk, el = $('talk'); el.hidden = false; let i = 0, msg = '';
  const close = () => { el.hidden = true; mode = 'city'; };
  const done = () => {
    const first = !S.flags[T.key];
    npcScene({ who: T.who, text: first ? T.done : 'Terima kasih lagi! Kau memang baik.', npc: missionNpc, buttons: null, end: () => {
      S.flags[T.key] = true; giveStamp(p, true);
      const mission = MISSIONS[S.mission];
      if (mission?.target === p.name && mission.done?.()) completeMission(mission);
      else { save(); updateHUD(); }
    } });
  };
  const show = () => {
    if (S.flags[T.key] && i === 0 && !msg) { done(); return; }
    if (T.amb) {
      el.hidden = true;
      npcScene({ who: T.who, text: T.steps[0].say, npc: missionNpc, buttons: [['Okey, aku pandu ambulans', '', () => { mode = 'city'; rescueStart(p, bonus => { if (bonus) { S.kupang += bonus; toast(T_('Bonus') + ' +' + bonus + ' Pitis'); } done(); }); }], ['Nanti dulu', 'line', close]] });
      return;
    }
    if (T.mini) {
      el.hidden = true;
      npcScene({ who: T.who, text: T.steps[0].say, npc: missionNpc, buttons: [['Okey, aku tolong', '', () => { mode = 'ui'; playMini(T.mini).then(r => { if (r.win) { if (r.bonus) { S.kupang += r.bonus; toast(T_('Bonus') + ' +' + r.bonus + ' Pitis'); } done(); } else close(); }); }], ['Nanti dulu', 'line', close]] });
      return;
    }
    const st = T.steps[i], opts = shuf(st.opts.map((t, k) => ({ t, k })));
    el.innerHTML = `<div class="eyebrow">${T.who} · ${i + 1} / ${T.steps.length}</div><div class="tag" style="font-size:24px;max-width:520px">${msg || st.say}</div>
      <div class="lqo">${opts.map(o => `<button class="btn line" data-k="${o.k}">${o.t}</button>`).join('')}</div><button class="linkbtn" id="tkQuit">Tutup</button>`;
    $('tkQuit').onclick = close;
    el.querySelectorAll('.lqo button').forEach(b => b.onclick = () => {
      if (+b.dataset.k === 0) { b.style.background = '#6EE7A0'; msg = ''; setTimeout(() => { i++; i < T.steps.length ? show() : done(); }, 500); }
      else { b.style.background = '#FF9A94'; b.disabled = true; msg = st.bad; setTimeout(() => { el.querySelector('.tag').textContent = msg; }, 150); }
    });
  };
  show();
}

// ambience follows where the player stands (river, sea, centre, circuit, night market, Pasar) and the time of day
const AMB_POI = {}; const ambPoi = n => (AMB_POI[n] ||= POIS.find(q => q.name === n));
function ambTick(dt) {
  if (mode !== 'city' || !$('title').hidden || !player) { ambience.update(dt, null); return; }
  const px = player.position.x, pz = player.position.z, cl = v => Math.max(0, Math.min(1, v)), near = (n, r) => { const q = ambPoi(n); return q ? cl(1 - Math.hypot(px - q.at[0], pz - q.at[1]) / r) : 0; };
  ambience.update(dt, { active: true, hour: myMinutes() / 60, river: cl(1 - Math.abs(px - riverX(pz)) / 28), sea: cl((-pz - 28) / 40), town: cl(1 - Math.hypot(px - 16, pz - 30) / 85), kart: cl(1 - Math.hypot(px - 190, pz - 4) / 110), market: near('Wakaf Che Yeh', 50), pasar: near('Pasar Siti Khadijah', 40) });
}
/* ---------------- map & navigation ---------------- */
const mini = $('miniC');
const MB = { x0: TUMPAT_PREVIEW ? Math.min(TUMPAT_BOUNDS.x0,KB_BOUNDS.x0) : KB_BOUNDS.x0, x1: KB_BOUNDS.x1, z0: TUMPAT_PREVIEW ? Math.min(TUMPAT_BOUNDS.z0,KB_BOUNDS.z0) : KB_BOUNDS.z0, z1: KB_BOUNDS.z1 }; // must cover every POI (Kompleks Belia x 262, Min House Camp z 330)
let miniOpen = true, frameN = 0;
try { miniOpen = localStorage.getItem('merayap_mini') !== '0'; } catch (e) {}
function setMini(open) {
  miniOpen = open; $('mini').hidden = !open; $('mapBtn').classList.toggle('on', open);
  try { localStorage.setItem('merayap_mini', open ? '1' : '0'); } catch (e) {}
  if (open) drawMini();
}
// street routing: a walkability grid from the real collision test (built on first use), then A* + smoothing
let navGrid = null, navRoute = null, navKey = '', navT = 0;
const gridOf = () => navGrid || (navGrid = buildGrid((x, z) => blockedFootprint(x, z, 1.05, 1.05), { x0: TUMPAT_PREVIEW ? MB.x0 : -100, x1: 312, z0: TUMPAT_PREVIEW ? MB.z0 : -84, z1: EXT_Z }));
const routeBetween = (fx, fz, tx, tz) => findPath(gridOf(), fx, fz, tx, tz);
// One Oyen wanders the streets around the market and mosque, using the same collision grid as players.
let cityOyen = null;
function startCityOyen() {
  if (cityOyen) return;
  const market = wpFind('Pasar Siti Khadijah'), mosque = wpFind('Masjid Muhammadi');
  if (!market?.at) return;
  const [x, z] = nearestWalkable(...market.at);
  const cat = createOyen(.95);
  cat.root.position.set(x, bridgeHeight(x, z), z);
  city.add(cat.root);
  const spots = [market.at, [x + 12, z], mosque?.at, [x - 12, z + 8]].filter(Boolean).map(q => nearestWalkable(...q));
  cityOyen = { cat, spots, target: 0, path: [], index: 0, wait: 1 };
}
function updateCityOyen(dt) {
  if (!cityOyen) return;
  const { cat, spots } = cityOyen, p = cat.root.position;
  const state = cityOyen;
  if (state.wait > 0) { state.wait -= dt; cat.update(dt, false); return; }
  if (state.index >= state.path.length) {
    state.target = (state.target + 1) % spots.length;
    const [x, z] = spots[state.target];
    state.path = routeBetween(p.x, p.z, x, z)?.pts.slice(1) || [];
    state.index = 0;
    if (!state.path.length) { state.wait = 1; return; }
  }
  const [x, z] = state.path[state.index], dx = x - p.x, dz = z - p.z, distance = Math.hypot(dx, dz);
  if (distance < .15) { state.index++; if (state.index >= state.path.length) state.wait = 2.5; cat.update(dt, false); return; }
  const step = Math.min(distance, dt * 2.1), nx = p.x + dx / distance * step, nz = p.z + dz / distance * step;
  if (blockedFootprint(nx, nz, .32, .32)) { state.path = []; state.index = 0; state.wait = 1; cat.update(dt, false); return; }
  if (traffic.hitsCar(nx, nz)) { cat.update(dt, false); return; }
  p.set(nx, bridgeHeight(nx, nz), nz);
  cat.root.rotation.y = Math.atan2(dx, dz);
  cat.update(dt, true);
}
const navMe = () => (drv ? { x: drv.x, z: drv.z } : player.position); // the car while driving, else the walker
const navTarget = () => { if (TUMPAT_PREVIEW && player.position.x < -96.1) return null; if (AMB.run) { const r = AMB.run, q = r.stage === 'go' ? r.spot : r.bay; return { name: r.stage === 'go' ? 'Pesakit' : 'HRPZ', at: [q.x, q.z] }; } if (firstFishingGuide()) return S.flags.kstAsk ? null : wpFind('Ikan Bakar Pok Su'); const m = curMission(); return wpFind(S.wp || (m && m.target)) || null; };
function updateNav(dt) {
  navT -= dt; const t = mode === 'city' ? navTarget() : null;
  if (!t || !t.at) { navRoute = null; navKey = ''; return; }
  const P = navMe(), key = t.name || '';
  if (key !== navKey || (navT <= 0 && (!navRoute || progress(navRoute, P.x, P.z, 1).off > 3))) { navKey = key; navT = navRoute ? 1.2 : 2.5; navRoute = routeBetween(P.x, P.z, t.at[0], t.at[1]); }
}
function paintBase(c, B) {
  const W = B.x1 - B.x0; c.lineJoin = c.lineCap = 'round';
  paintGeography(c, B, TUMPAT_PREVIEW);
  c.fillStyle = '#EAD9A6'; c.fillRect(-125, -77, 370, 6.5); // protected beach
  c.fillStyle = '#4FB3CF'; c.beginPath(); for (let z = -71; z <= EXT_Z; z += 4) c.lineTo(riverX(z) - 8.4, z); for (let z = EXT_Z; z >= -71; z -= 4) c.lineTo(riverX(z) + 8.4, z); c.closePath(); c.fill(); // river
  c.strokeStyle = '#4FB3CF'; c.lineWidth = CANAL.half * 2; c.beginPath(); CANAL.pts.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.stroke();
  c.fillStyle = '#CFC6B2'; c.fillRect(bridgeX - 22, BZ - 7, 44, 14); // bridge
  const road = (x0, z0, x1, z1) => { c.beginPath(); c.moveTo(x0, z0); c.lineTo(x1, z1); c.strokeStyle = '#C3BBA6'; c.lineWidth = 15; c.stroke(); c.strokeStyle = '#F7F2E7'; c.lineWidth = 12.5; c.stroke(); };
  HZ.forEach(z => road(-48, z, 107, z)); VX.forEach(x => road(x, -76, x, 245)); SOUTH_ST.forEach(z => road(-48, z, 80, z));
  c.beginPath(); c.arc(clockCircle.x, clockCircle.z, clockCircle.outer, 0, 7); c.fillStyle = '#F7F2E7'; c.fill(); c.beginPath(); c.arc(clockCircle.x, clockCircle.z, clockCircle.island, 0, 7); c.fillStyle = '#A9CF86'; c.fill();
  if (TUMPAT_PREVIEW) paintTumpat(c, B);
  c.fillStyle = '#E2D3BA'; c.strokeStyle = '#BDA98A'; c.lineWidth = .5; // buildings
  colliders.forEach(([a, b, z0, z1]) => { const w = b - a, h = z1 - z0; if (w < 3 || h < 3 || w > 150 || h > 150) return; c.fillRect(a, z0, w, h); c.strokeRect(a, z0, w, h); });
}
const mapPlaces = () => { if (!mapPlaces.c) mapPlaces.c = [...POIS, GARAGE, PAYA]; return mapPlaces.c; };
const mapUI = createMap({
  bounds: MB, paintBase, places: mapPlaces, stamped: p => !!p.stamp && S.stamps.includes(p.stamp),
  player: () => (drv ? { x: drv.x, z: drv.z, a: Math.atan2(Math.sin(drv.a), Math.cos(drv.a)) } : { x: player.position.x, z: player.position.z, a: player.rotation.y }), yaw: () => (mode === 'city' ? cityYaw : 0),
  route: () => navRoute, target: navTarget, routeTo: p => (p.at ? routeBetween(player.position.x, player.position.z, p.at[0], p.at[1]) : null),
  navigate: name => { S.wp = name; save(); updateHUD(); navKey = ''; toast(name ? T_('Navigasi ke') + ' ' + T_(name) + ': ' + T_('ikut garisan biru dan anak panah kuning') : T_('Navigasi dibatalkan, kembali ke misi'), 3.5); sfx.click(); },
  isNav: name => S.wp === name, time: () => time, miniOn: () => miniOpen, setMini,
});
function drawMini() { mapUI.drawMini(mini); const t = navTarget(); $('miniT').textContent = t ? (S.wp ? T_('Navigasi') + ': ' : T_('Misi') + ': ') + T_(t.name) : T_('Ketik peta untuk buka peta penuh'); }
$('mapBtn').onclick = () => { sfx.click(); mapUI.open(); };
$('bagBtn').onclick = openBag; $('stuckBtn').onclick = openStuck;
$('miniX').onclick = () => setMini(false);
mini.addEventListener('pointerdown', e => { e.stopPropagation(); sfx.click(); mapUI.open(); });

// ground arrows that lead the way along the route (flowing forward)
const navArrows = (() => {
  const sh = new THREE.Shape(); [[-.95, -.55], [0, .35], [.95, -.55], [.95, -1.15], [0, -.25], [-.95, -1.15]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.scale(1.6, 1, 1.6);
  const m = new THREE.MeshBasicMaterial({ color: '#FFC93C', transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false });
  const grp = new THREE.Group(); grp.visible = false; const list = []; for (let i = 0; i < 26; i++) { const a = new THREE.Mesh(g, m); a.renderOrder = 5; a.visible = false; grp.add(a); list.push(a); } city.add(grp);
  return { grp, list };
})();
function updateArrows() {
  const on = mode === 'city' && navRoute && !(firstFishingGuide() && S.flags.kstAsk) && !welcome; navArrows.grp.visible = !!on; if (!on) return;
  const P = navMe(), pts = sampleRoute(navRoute, P.x, P.z, 4, navArrows.list.length, (time * 2.6) % 4, 2);
  navArrows.list.forEach((a, i) => { const q = pts[i]; if (!q) { a.visible = false; return; } a.visible = true; a.position.set(q.x, bridgeHeight(q.x, q.z) + .14, q.z); a.rotation.y = q.a; a.scale.setScalar(Math.max(.15, 1 - THREE.MathUtils.smoothstep(q.d, 40, 90))); });
}

// ---- footprints on the sand ----
const PRINTS = []; { const g = new THREE.PlaneGeometry(.5, .85); g.rotateX(-Math.PI / 2); for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#8B7549', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.visible = false; m.renderOrder = 2; city.add(m); PRINTS.push({ m, life: 0 }); } }
let printI = 0, printSide = 1; const lastPrint = new THREE.Vector3(1e9, 0, 1e9);
function footprints(dt) {
  PRINTS.forEach(p => { if (p.life > 0) { p.life -= dt; p.m.material.opacity = Math.max(0, Math.min(.5, p.life / 10 * .5)); if (p.life <= 0) p.m.visible = false; } });
  const P = player.position; if (drv || mode !== 'city' || P.z > -71.5 || P.z < -86) return;
  if (Math.hypot(P.x - lastPrint.x, P.z - lastPrint.z) < 1.05) return;
  lastPrint.copy(P); printSide = -printSide; const r = player.rotation.y, fx = -Math.sin(r), fz = -Math.cos(r), p = PRINTS[printI++ % PRINTS.length];
  p.m.position.set(P.x - fz * .38 * printSide, bridgeHeight(P.x, P.z) + .05, P.z + fx * .38 * printSide); p.m.rotation.y = r; p.life = 10; p.m.visible = true; p.m.material.opacity = .5;
  p.m.material.color.set(P.z < -79 ? '#6C5A38' : '#A8915F');
}
let LABEL_MAX = 150; // labels farther than this from the camera are hidden (raised only for screenshots)
function renderCity(dt) {
  skyT -= dt; if (skyT <= 0) { skyT = 10; applySky(); wakafUpdate(); }
  // movement
  if (mode === 'city' && drv) driveFrame(dt);
  else if (mode === 'city' && !cityOverview()) {
    let mx = jdx, mz = jdy;
    if (keys['w'] || keys['arrowup']) mz -= 1; if (keys['s'] || keys['arrowdown']) mz += 1; if (keys['a'] || keys['arrowleft']) mx -= 1; if (keys['d'] || keys['arrowright']) mx += 1;
    const l = Math.hypot(mx, mz);
    if (l > .1) {
      const sp = 16 * Math.min(1, l) * dt; mx /= Math.max(1, l); mz /= Math.max(1, l);
      if (cityYaw) { const c = Math.cos(cityYaw), sn = Math.sin(cityYaw), rx = mx * c + mz * sn, rz = -mx * sn + mz * c; mx = rx; mz = rz; } // screen direction -> world direction
      const nx = player.position.x + mx * sp, nz = player.position.z + mz * sp;
      if (!collide(nx, player.position.z)) player.position.x = nx; if (!collide(player.position.x, nz)) player.position.z = nz;
      const target = Math.atan2(-mx, -mz); let dr = target - player.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); player.rotation.y += dr * Math.min(1, dt * 18);
      if (player.userData.rig) player.userData.rig.play('Run', .15);
      else if (player.userData.legs) { const s = Math.sin(time * 12) * .6; player.userData.legs[0].rotation.x = s; player.userData.legs[1].rotation.x = -s; player.children[2].position.y = 2.5 + Math.abs(Math.sin(time * 12)) * .12; }
    } else if (player.userData.rig) player.userData.rig.play('Idle', .25);
    else if (player.userData.legs) { player.userData.legs[0].rotation.x *= .8; player.userData.legs[1].rotation.x *= .8; }
  }
  if (cityOverview() && player.userData.rig) player.userData.rig.play('Idle',.25);
  if (player.userData.rig) player.userData.rig.mixer.update(dt);
  player.position.y = bridgeHeight(player.position.x, player.position.z); footprints(dt);
  playerRing.position.set(player.position.x, player.position.y + .18, player.position.z); playerRing.material.opacity = .55 + Math.sin(time * 4) * .25;
  // camera
  // portrait: high and far so more of the street fits; landscape: lower and closer, looking ahead
  const land = W > H * 1.2;
  const bk = drv && drv.T && drv.T.bike ? .42 : 1, off = land ? camOffL.set(0, 22, 27).multiplyScalar(Math.min(zoom,CITY_STREET_MAX) * bk) : camOffP.set(0, 36, 30).multiplyScalar(Math.min(zoom,CITY_STREET_MAX) * bk * (H > W ? 1.55 : 1)); // bikes are small: pull the camera in
  if (!drv) { if (keys['q']) cityYaw += dt * 1.4; if (keys['e']) cityYaw -= dt * 1.4; }
  if (yawTween && mode === 'city' && !drv) { yawTween.t = Math.min(1, yawTween.t + dt / .5); cityYaw = yawTween.a + (yawTween.b - yawTween.a) * (yawTween.t * yawTween.t * (3 - 2 * yawTween.t)); if (yawTween.t >= 1) yawTween = null; }
  const corridor = Math.max(
    THREE.MathUtils.smoothstep(30 - Math.hypot(player.position.x - clockCircle.x, player.position.z - clockCircle.z), 0, 22),
    THREE.MathUtils.smoothstep(34 - Math.hypot(player.position.x - mallX, player.position.z - mallZ), 0, 24)
  );
  off.y *= 1 - .45 * corridor;
  off.z *= 1 - .18 * corridor;
  if (drv) off.multiplyScalar(1 + .22 * Math.min(1, Math.abs(drv.v) / 30));
  off.applyAxisAngle(UP, cityYaw); tmpV2.set(0, 0, -(land ? 7 : 2)).applyAxisAngle(UP, cityYaw);
  if (esc) updateEscort(dt);
  if (wv === 2 && !drv && (nsc || mode !== 'city') && !player.visible) { player.visible = true; playerRing.visible = true; }
  if (!cityOverview()) cityCam.up.set(0,1,0);
  if (nsc) npcSceneCam(dt); else if (drv && drv.fp) cockpitCam(dt); else if (cityOverview()) overviewCam(dt); else if (wv && mode === 'city' && !drv && !(welcome && !welcome.loading && welcome.phase !== 'leave')) walkCam(dt, land); else if (welcome && !welcome.loading && welcome.phase !== 'leave') { updateWelcome(dt); if (welcome) welcomeCam(dt); } else { { const f0 = land ? 48 : 40; if (cityCam.fov !== f0 || cityCam.near < .4) { cityCam.fov = f0; cityCam.near = .5; cityCam.updateProjectionMatrix(); } } if (!drv && !player.visible && !welcome && mode === 'city') { player.visible = true; playerRing.visible = true; } tmpV.copy(player.position).add(off); cityCam.position.lerp(tmpV, Math.min(1, (overviewWideLens?cameraFrameDt:dt) * 7)); cityCam.lookAt(player.position.x + tmpV2.x, player.position.y + 2, player.position.z + tmpV2.z); if (welcome && !welcome.loading) updateWelcome(dt); }
  updateOverviewVisibility();
  if (camShake > 0) { camShake = Math.max(0, camShake - dt * 1.6); if (drv) { const a = camShake * .22; cityCam.position.x += (Math.random() - .5) * a; cityCam.position.y += (Math.random() - .5) * a * .6; cityCam.position.z += (Math.random() - .5) * a; } }
  updateNav(dt); updateArrows();
  if (miniOpen && (frameN++ & 1) === 0) drawMini();
  skyDome.update(dt, cityCam, skyHours, undefined); sun.position.copy(player.position).addScaledVector(lightDir, 90); sun.target.position.copy(player.position);
  // ambient life
  seaWater.clock.value = riverWater.clock.value = canalWater.clock.value = time;
  const sp = cSeaGeo.attributes.position.array; for (let i = 0; i < sp.length; i += 3) sp[i + 1] = cSeaBase[i + 1] + Math.sin(cSeaBase[i] * .08 + time * 1.3) * .35; cSeaGeo.attributes.position.needsUpdate = true;
  boats.forEach((boat, i) => positionBoat(boat, i, time, riverX, -1.15)); jetBoats.forEach((b, i) => { b.position.y = -1.1 + Math.sin(time * 1.1 + i * 2) * .07; b.rotation.z = Math.sin(time * .9 + i) * .035; b.rotation.x = Math.sin(time * .7 + i * 1.7) * .02; }); anglersTick(time);
  traffic.update(dt, player.position, bridgeHeight); updateCityOyen(dt); fishFx.update(dt);
  if (bubuMesh && bubuMesh.userData.rest && S.flags.bubu) { const w = (S.flags.bubu.wy ?? waterLevel(S.flags.bubu.zone) + .05), tt = performance.now() / 1000; bubuMesh.position.y = w + Math.sin(tt * 1.6) * .05; bubuMesh.rotation.z = Math.sin(tt * 1.1) * .06; }
  if (kartPath) karts.forEach(k => { const u = k.userData; u.t += dt * u.sp; const q = kartPath.at(u.t); k.position.set(q.p.x, .3, q.p.z); k.rotation.y = Math.atan2(-q.d.z, q.d.x); });
  if (city.userData.fishStall) { const fs = city.userData.fishStall; fs.userData.update(performance.now() / 1000); fs.userData.fade(Math.hypot(player.position.x - fs.position.x, player.position.z - fs.position.z) < 17, dt); }
  if (city.userData.ducks) for (const d of city.userData.ducks) { const u = d.userData, t = performance.now() / 1000 * u.sp + u.ph; const nx = u.cx + Math.sin(t) * u.r, nz = u.cz + Math.cos(t * .8) * u.r * .6; d.rotation.y = Math.atan2(nx - d.position.x, nz - d.position.z); d.position.x = nx; d.position.z = nz; d.position.y = Math.abs(Math.sin(t * 9)) * .05; }
  smoke.forEach(s => { s.userData.t = (s.userData.t + dt * .35) % 1; const t = s.userData.t; s.position.set(-37.5 + Math.sin(t * 9) * .6, 2.4 + t * 7, 16 + Math.cos(t * 7) * .6); s.scale.setScalar(.5 + t * 1.4); s.material.opacity = .55 * (1 - t); });
  // POIs: proximity, stamps, labels
  let best = null, bd = 1e9;
  POIS.forEach(p => { const dx = player.position.x - p.at[0], dz = player.position.z - p.at[1], dd = Math.hypot(dx, dz); if (dd < p.r * .6 && dd < bd) { bd = dd; best = p; } if (dd < p.r * .6 && mode === 'city' && !drv && (p.name !== 'Ikan Bakar Pok Su' || S.flags.kstDone)) { giveStamp(p); if (S.mission >= 1) noteVisit(p); } });
  const guided = firstFishingGuide();
  const atKst = best?.name === 'Ikan Bakar Pok Su';
  nearPOI = mode === 'city' && !drv && (!guided || atKst || best?.game === 'kart' || best?.game === 'fps') ? best : null;
  const canFish = mode === 'city' && !drv && !guided && S.bag && S.items.includes(OLD_ROD) && !!fishingWater(player.position);
  carUI(dt);
  const toolsOn = fishToolsUI(canFish);
  const canCut = mode === 'city' && !drv && !nsc && !task && bersih.canCut(player.position);
  const canBin = mode === 'city' && !drv && !nsc && !task && bersih.canBin(player.position);
  $('binBtn').hidden = !canBin;
  bersih.update(dt, player.position, mode === 'city' && !drv && !nsc && !cityOverview(), time);
  $('cutBtn').hidden = !canCut;
  $('prompt').hidden = cityOverview() || (!nearPOI && !canFish && !carPrompt && !toolsOn && !canCut && !canBin);
  $('shoreFish').hidden = !canFish;
  $('enterBtn').hidden = !nearPOI;
  const cm = curMission(), missionPlace = POIS.find(p => p.name === cm?.target);
  missionNpc.visible = !!missionPlace;
  if (missionPlace && !nsc) {
    showMissionNpc(cm.side ? 'side:' + cm.id : S.mission, missionPlace, cm.side ? cm.npc[2] : null);
    missionNpc.userData.rig?.mixer.update(dt);
  }
  taskTick(dt);
  if (S.mission === 7 && (hudT -= dt) <= 0) { hudT = 20; updateHUD(); }
  meneyNpc.userData.rig?.mixer.update(dt); homeDanial?.userData.rig?.mixer.update(dt);
  if (nearPOI) $('enterBtn').textContent = nearPOI.name === 'Meney Gaming'
    ? 'Sembang dengan Danial'
    : nearPOI === missionPlace
    ? 'Cakap dengan ' + ((cm.side ? cm.npc?.[0] : MISSION_NPCS[S.mission]?.[0]) || 'dia')
    : (nearPOI.kind === 'v' ? 'Masuk ' : 'Lihat ') + nearPOI.name;
  cityLabels.forEach(l => {
    if (cityOverview()) { l.el.style.display='none'; return; }
    if (guided && l.p.name !== 'Ikan Bakar Pok Su' && l.p.name !== 'Meney Gaming') l.el.style.display = 'none';
    else placeLabel(l.el, l.p.pos, cityCam, LABEL_MAX);
  });
  // declutter: on a phone only the nearest few labels stay, none sit under the top HUD, and edge ones are pulled inside the screen instead of being cut off
  if (!guided) {
    const shown = cityLabels.filter(l => l.el.style.display !== 'none').map(l => ({ l, d: cityCam.position.distanceTo(l.p.pos) })).sort((a, b) => a.d - b.d);
    const kept = [];
    shown.forEach((o, i) => {
      const top = parseFloat(o.l.el.style.top) || 0, left = parseFloat(o.l.el.style.left) || 0;
      if ((i >= 7 && o.l.p !== missionPlace) || top < 150) { o.l.el.style.display = 'none'; return; }
      const w = o.l.el.offsetWidth || 100, h = o.l.el.offsetHeight || 36, half = w / 2 + 6, x = Math.min(W - half, Math.max(half, left));
      const r = { x0: x - w / 2, x1: x + w / 2, y0: top - h, y1: top };
      if (o.l.p !== missionPlace && kept.some(k => r.x0 < k.x1 && r.x1 > k.x0 && r.y0 < k.y1 && r.y1 > k.y0)) { o.l.el.style.display = 'none'; return; } // nearer labels win, no stacking
      kept.push(r); o.l.el.style.left = x + 'px';
    });
  }
  if (!onlineOn && mode === 'city' && !S.flags.hideOnline) { onlineOn = true; online.set(true); }
  online.tick(dt, mode === 'city' && !guided); syncEmo(onlineOn && mode === 'city' && !guided && !!document.getElementById('hud') && !$('hud').hidden);
  copLabels.forEach(l => { if (guided || cityOverview()) { l.el.style.display = 'none'; return; } tmpV.copy(l.g.position); tmpV.y = 4.3; placeLabel(l.el, tmpV, cityCam, 70); });
  copCool = Math.max(0, copCool - dt); if (!guided) npcChat(dt);
  if (!guided && mode === 'city' && !drv && copCool <= 0) for (const c of COPS) if (Math.hypot(c.position.x - player.position.x, c.position.z - player.position.z) < 6) {
    copCool = 20; toast(S.licence ? 'Polis Trafik: "Lesen kau dah ada? Bagus. Pandu elok-elok, jangan laju sangat."' : 'Polis Trafik: "Hoi, jalan elok-elok! Nak bawa kereta kena ada lesen. Pergi JPJ ambil ujian dulu."', 4.5); break;
  }
  // mission marker
  const m = curMission(); const mt = m.target && POIS.find(p => p.name === m.target);
  const wpP = !guided && S.wp && wpFind(S.wp); const tgt = wpP || mt;
  if (wpP && Math.hypot(player.position.x - wpP.at[0], player.position.z - wpP.at[1]) < wpP.r * .6) { toast('Sampai: ' + wpP.name); S.wp = null; save(); updateHUD(); }
  if (tgt) {
    marker.visible = !guided; marker.position.set(tgt.pos.x, tgt.pos.y + 4 + Math.sin(time * 3) * .8, tgt.pos.z); marker.rotation.y = time * 2;
    const nr = navRoute ? progress(navRoute, player.position.x, player.position.z, 9) : null;
    const [tx, tz] = nr ? nr.ahead : tgt.at; // the street route (A*) leads every walk now, the first one included
    let dist = nr ? nr.left : Math.hypot(player.position.x - tx, player.position.z - tz);
    if (S.mission === 0 && !S.flags.kstAsk && !S.flags.kstDone && (S.flags.walkMs || 0) < 3) { // first walk: small cheers on the way so the first minute never feels empty
      const dT = Math.hypot(player.position.x - tgt.at[0], player.position.z - tgt.at[1]); if (!firstWalk0 || firstWalk0 < dT) firstWalk0 = dT;
      const ms = S.flags.walkMs || 0;
      if (ms < 1 && firstWalk0 > 60 && dT < firstWalk0 * .6) { S.flags.walkMs = 1; S.kupang += 10; save(); updateHUD(); sfx.coin(); toast('Bagus! Dah lebih separuh jalan. +10 Pitis', 3.5); }
      else if (ms < 2 && dT < 40) { S.flags.walkMs = 2; save(); toast('Dah nampak kedai Pok Su. Dekati untuk bercakap.', 3.5); }
    }
    { const dx = tx - player.position.x, dz = tz - player.position.z, c = Math.cos(cityYaw), sn = Math.sin(cityYaw), sx = dx * c - dz * sn, sz = dx * sn + dz * c, rot = Math.atan2(sx, -sz); $('mD').innerHTML = `<svg width="18" height="18" viewBox="0 0 16 16" style="transform:rotate(${rot}rad);vertical-align:-3px;margin-right:5px" aria-hidden="true"><path d="M8 1l6 13-6-3-6 3z" fill="#E03E36" stroke="#1A1B3A" stroke-width="1.4" stroke-linejoin="round"/></svg>` + Math.round(dist * 4) + ' m' + (nr ? ' · ' + etaText(dist) : ''); }
  } else { marker.visible = false; $('mD').textContent = POIS.filter(q => S.stamps.includes(q.stamp)).length + '/' + POIS.length; }
  if (import.meta.env.DEV && window.__cam) { cityCam.position.set(...window.__cam.p); cityCam.lookAt(...window.__cam.l); if (window.__cam.fov) { cityCam.fov = window.__cam.fov; cityCam.updateProjectionMatrix(); } }
  if (photoHook) { marker.visible = false; player.visible = true; photoHook(cityCam); const P = player.position; for (let k = 0; k < 10 && blockedFootprint(cityCam.position.x, cityCam.position.z, .5, .5) && Math.hypot(cityCam.position.x - P.x, cityCam.position.z - P.z) > 2.2; k++) { cityCam.position.x += (P.x - cityCam.position.x) * .25; cityCam.position.z += (P.z - cityCam.position.z) * .25; } cityCam.lookAt(P.x, P.y + 1.35, P.z); }
  if (import.meta.env.DEV && window.__camO) { cityCam.position.set(...window.__camO[0]); cityCam.lookAt(...window.__camO[1]); cityCam.updateMatrixWorld(true); }
  renderer.render(city, cityCam);
  if (photoShot) { const f = photoShot; photoShot = null; f(renderer.domElement); }
}
window.addEventListener('resize', resize); resize();
cityCam.position.set(0, 60, 60);
updateHUD();
guardEmoji(); // any emoji that reaches the page as text is swapped for the matching Merayap icon (see icons.js)
requestAnimationFrame(tick);

// ---- Map v2: wider roads, longer straights, re-spaced blocks ----
// Everything above was authored on the old 8 m grid. One piecewise remap now moves every object, collider, exclusion zone, POI, tree and lane
// together: blocks keep their shape, the gaps between them (the roads) grow from 8 m to 14 m. Zones: river/bridge stay, Mos Kart and Pasir Tumboh move rigidly.
const WORLD2 = (function () {
  const OX = [-30, 10, 50], OZ = [-48, -8, 32, 70], SX = [-3, 3, 9, 15], SZ = [0, 6, 12, 18, 24], HALF = 4, NEWW = 14;
  const ramp = (v, R, S) => { for (let k = 0; k < R.length; k++) { if (v < R[k] - HALF) return S[k]; if (v < R[k] + HALF) return S[k] + (S[k + 1] - S[k]) * (v - (R[k] - HALF)) / (2 * HALF); } return S[R.length]; };
  const fixed = (x, z) => x < -47; // river corridor and west bank keep their place
  const bridgeWin = (x, z) => x < -33.5 && x > bridgeX - 27 && z > -18 && z < 2; // the whole bridge (ramps, deck, barrier) slides along with its street
  const RIGID = [[10, -48, 15]]; // the roundabout and clock tower move as one piece
  const map = (x, z) => {
    if (bridgeWin(x, z)) return [x, z + 9]; // before `fixed`: the deck and west ramp sit inside the river corridor
    if (fixed(x, z)) return [x, z];
    for (const [rx, rz, rr] of RIGID) if (Math.hypot(x - rx, z - rz) < rr) return [x + ramp(rx, OX, SX), z + ramp(rz, OZ, SZ)];
    if (x >= 94 && z < 66) return [x + 15, z + 18];  // Mos Kart and the east strip
    if (x >= 80 && z >= 66) return [x + 15, z + 24]; // Pasir Tumboh
    return [x + ramp(x, OX, SX), z + ramp(z, OZ, SZ)];
  };
  const fx = v => v + ramp(v, OX, SX), fz = v => v + ramp(v, OZ, SZ);
  const log = [];
  // 1. throw away the old grid asphalt, then re-lay it wider
  [...city.children].forEach(o => { if (o.userData.gridRoad) city.remove(o); });
  // 2. move meshes/groups by the shift of their centre; instanced meshes move per instance
  const bb = new THREE.Box3(), sz = new THREE.Vector3(), mtx = new THREE.Matrix4(), v3 = new THREE.Vector3();
  [...city.children].forEach(o => {
    if (o === player || o.userData.vehicle || o.userData.cop || o.userData.line !== undefined) return; // actors are driven by their lane data
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mtx); v3.setFromMatrixPosition(mtx); const [nx, nz] = map(v3.x, v3.z); mtx.setPosition(nx, v3.y, nz); o.setMatrixAt(i, mtx); }
      o.instanceMatrix.needsUpdate = true; o.boundingSphere = null; o.computeBoundingSphere(); return;
    }
    if (o.isLight && !o.isPointLight) return;
    if (o.userData.fin) return;
    if (o.userData.rigid) { o.position.x += o.userData.rigid[0]; o.position.z += o.userData.rigid[1]; return; }
    bb.setFromObject(o); if (bb.isEmpty() || !isFinite(bb.min.x)) { if (!o.isLight) return; }
    let cx = o.position.x, cz = o.position.z;
    if (!bb.isEmpty() && isFinite(bb.min.x)) { bb.getSize(sz); cx = (bb.min.x + bb.max.x) / 2; cz = (bb.min.z + bb.max.z) / 2; if ((sz.x > 64 || sz.z > 64) && !((cx >= 94 && cz < 66) || (cx >= 80 && cz >= 66))) { log.push(o.type + ' ' + [bb.min.x, bb.max.x, bb.min.z, bb.max.z].map(Math.round)); return; } }
    const [nx, nz] = map(cx, cz); o.position.x += nx - cx; o.position.z += nz - cz;
  });
  // 3. data that lives in world coordinates
  const RC = city.userData.rigidCols || [0, 0, 0, 0];
  colliders.forEach((c, i) => { const [nx, nz] = (i >= RC[0] && i < RC[1]) ? [(c[0] + c[1]) / 2 - 3, (c[2] + c[3]) / 2 + 18] : map((c[0] + c[1]) / 2, (c[2] + c[3]) / 2), hx = (c[1] - c[0]) / 2, hz = (c[3] - c[2]) / 2; c[0] = nx - hx; c[1] = nx + hx; c[2] = nz - hz; c[3] = nz + hz; });
  excl.forEach((e, i) => { const [nx, nz] = (i >= RC[2] && i < RC[3]) ? [(e[0] + e[1]) / 2 - 3, (e[2] + e[3]) / 2 + 18] : map((e[0] + e[1]) / 2, (e[2] + e[3]) / 2), hx = (e[1] - e[0]) / 2, hz = (e[3] - e[2]) / 2; e[0] = nx - hx; e[1] = nx + hx; e[2] = nz - hz; e[3] = nz + hz; });
  (city.userData.ducks || []).forEach(d => { const [nx, nz] = map(d.userData.cx, d.userData.cz); d.userData.cx = nx; d.userData.cz = nz; }); // the yard ducks follow the house
  [treePts, palmPts].forEach(a => a.forEach(p => { const [nx, nz] = map(p[0], p[1]); p[0] = nx; p[1] = nz; }));
  POIS.concat([GARAGE]).forEach(q => {
    if (q.pos) { const [nx, nz] = map(q.pos.x, q.pos.z); q.pos.x = nx; q.pos.z = nz; }
    if (q.at) { const [nx, nz] = map(q.at[0], q.at[1]); q.at = [nx, nz]; }
    if (q === GARAGE) { const [nx, nz] = map(q.x, q.z); q.x = nx; q.z = nz; }
  });
  { const [nx, nz] = map(clockCircle.x, clockCircle.z); clockCircle.x = nx; clockCircle.z = nz; }
  // approach points that ended up a hair inside a collider: nudge to the nearest free spot
  POIS.forEach(q => { if (!q.at || !blockedFootprint(q.at[0], q.at[1], .9, .9)) return;
    for (let r = .5; r <= 3; r += .5) for (let k = 0; k < 8; k++) { const nx = q.at[0] + Math.cos(k * Math.PI / 4) * r, nz = q.at[1] + Math.sin(k * Math.PI / 4) * r; if (!blockedFootprint(nx, nz, .9, .9)) { q.at = [nx, nz]; return; } } });
  // 4. roads and lanes on the new grid
  const OHX = VX.slice(), OHZ = HZ.slice();
  ROAD_W = NEWW;
  HZ.splice(0, HZ.length, ...OHZ.map(fz)); VX.splice(0, VX.length, ...OHX.map(fx));
  HZ.forEach((z, i) => road(-48, z, i === 3 ? 153 : 107, z)); VX.forEach((x, i) => road(x, i === 0 ? HZ[0] : -76, x, i === 1 ? 98 : 120)); // west street (x=-30) starts at the main street: its stub ran under the Terminal Bas coaches
  BZ = fz(-8); road(-92, BZ, riverX(-8) - 22, BZ);
  cars.concat(npcs).forEach(a => { const u = a.userData; if (u.line === undefined) return; u.line = u.horiz ? fz(u.line) : fx(u.line); });
  clockRoute = roundaboutRoute(clockCircle); cars.forEach(c => { if (c.userData.route) c.userData.route = clockRoute; });
  cars.concat(npcs).forEach(a => { const u = a.userData; if (u.line === undefined) return; if (u.horiz) { a.position.x = fx(a.position.x); a.position.z = u.line; } else { a.position.z = fz(a.position.z); a.position.x = u.line; } });
  Object.assign(LANES, { xMin: -48, xMinBridge: -34, xMax: 107, zMin: -75, zMax: 119, bridgeLine: BZ });
  // the kart racing line lives in the circuit's own (old) coordinates: slide it with the circuit so karts drive on the asphalt
  if (kartPath) {
    const [kdx, kdz] = [15, 18], off = new THREE.Vector3(kdx, 0, kdz), at0 = kartPath.at;
    kartPath.pts.forEach(q => q.add(off));
    kartPath.at = u => { const r = at0(u); return { p: r.p.add(off), d: r.d }; };
    // trees and palms planted before the circuit was laid out: drop any that stand on or against the track
    [treePts, palmPts].forEach(arr => { for (let i = arr.length - 1; i >= 0; i--) { const q = arr[i]; if (kartPath.pts.some((k, j) => j % 3 === 0 && Math.hypot(k.x - q[0], k.z - q[1]) < kartPath.W2 + 7)) arr.splice(i, 1); } });
  }
  return { map, fx, fz, log };
})();
// KB Tackle used to stand in the middle of the x = 50 street once the roads were widened: it is built here, on the open lot west of that street, door facing north
{ const cp = POIS.find(q => q.name === 'Min House Camp'); if (cp) cp.at = [-30, 314]; } // approach point on the sand path (the old one sat inside the camp building)
{ const tp = POIS.find(q => q.name === 'KB Tackle'); buildTackleShop(45.5, 126); tp.pos.set(45.5, 8, 126); tp.at = [48.4, 118.5]; }
// ---- driving-test course (final coordinates, built after the map remap so nothing is shifted): 40 km/j signs, cone gates, stop line + traffic light, parallel bay on the south kerb ----
(function buildJtCourse() {
  const WL = '#F4F1E8', tx = document.createElement('canvas'); tx.width = tx.height = 128; { const g = tx.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#D32F2F'; g.lineWidth = 13; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke(); g.fillStyle = '#1A1B3A'; g.font = '800 58px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('40', 64, 69); }
  const stex = new THREE.CanvasTexture(tx); stex.colorSpace = THREE.SRGBColorSpace;
  // speed-limit signs on the north verge at both ends of the zone
  [JT.zone[0] - 1, JT.zone[1] + 1].forEach(sx => { box(.14, 3.2, .14, '#6B6256', sx, 1.6, -52.6); const sg = new THREE.Mesh(new THREE.CircleGeometry(.95, 24), new THREE.MeshBasicMaterial({ map: stex, side: THREE.DoubleSide })); sg.position.set(sx, 3.4, -52.6); sg.rotation.y = Math.PI / 2; city.add(sg); });
  // cone gates: a pair of cones per gate, the car must pass between them
  JT.gates.forEach(([gx, gz]) => [-1, 1].forEach(sd => { const c = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.2, 8), mat('#F08A24')); c.position.set(gx, .6, gz + sd * JT.gateW); city.add(c); jtCones.push({ x: gx, z: gz + sd * JT.gateW, m: c, hit: false }); box(.9, .06, .9, WL, gx, .04, gz + sd * JT.gateW, { cast: false }); }));
  // stop line across the westbound (south) lane, red/green lamp on the south kerb
  box(.5, .02, 3.9, WL, JT.stopX, .14, JT.lane[1], { cast: false });
  box(.14, 4.6, .14, '#3B3F47', JT.stopX + 1.6, 2.3, -37.3); box(.5, 1.7, .5, '#1D1F24', JT.stopX + 1.6, 4.7, -37.3);
  const lamp = (yy, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), new THREE.MeshBasicMaterial({ color: c })); m.position.set(JT.stopX + 1.6, yy, -37.65); city.add(m); return m; };
  jtLamp = { r: lamp(5.1, '#3A1512'), g: lamp(4.3, '#34D07A') };
  // parallel bay on the south kerb (pad + white markings)
  box(10, .1, 3.8, '#8E8B86', JT.bay.x, .05, JT.bay.z, { cast: false });
  box(9, .02, .12, WL, JT.bay.x, .13, JT.bay.z + 1.7, { cast: false }); box(.12, .02, 3.2, WL, JT.bay.x - 4.5, .13, JT.bay.z, { cast: false }); box(.12, .02, 3.2, WL, JT.bay.x + 4.5, .13, JT.bay.z, { cast: false });
})();
// ---- south district: the town continues south of the old edge (z 120 to 245) with the same streets, shophouse rows and kampung greenery ----
const SOUTH_ST = [150, 195, 245]; // 245 is the closing ring road
const CONN_X = 82; // east connector that joins the cross streets
(function () {
  const ZS = 245;
  VX.forEach(x => road(x, 118, x, ZS));
  box(1.4, 1.8, 9, '#BDB7A8', 206, .9, 122.5); box(.5, 2.1, 9.6, '#8F8B82', 206.9, 1.05, 122.5); // headwall where the tali air starts, so it does not just stop in the grass
  road(145, 158, 145, 345, 11); road(205, 116.6, 345, 116.6, 5); // AH18 and Jln Belukar Machang run on to the edge of the world instead of stopping in the grass
  SOUTH_ST.forEach(z => road(-48, z, CONN_X + 7, z)); road(CONN_X, 150, CONN_X, ZS);
  road(-30, ZS, -30, 293, 8); // the camp's own access road (minhouse.js) was authored on the old grid and is gone after the remap: the road runs from the ring road to the camp's sand path
  // dead ends at the east edge of the old town: a turnaround circle with a small green island instead of a cut-off road
  HZ.forEach((z, hi) => { if (hi === 3) return; const t = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, .12, 28), mat('#4F4F58')); t.position.set(105, .05, z); t.receiveShadow = true; city.add(t); const g = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, .3, 16), mat('#7FBF5A')); g.position.set(105, .15, z); city.add(g); addCol(105, z, 5, 5); });
  Object.assign(LANES, { zMax: ZS - 4 });
  const nearVX = x => VX.some(v => Math.abs(x - v) < 10), nearST = z => SOUTH_ST.some(v => Math.abs(z - v) < 10);
  const put = (x, z, face, w) => { if (blockedFootprint(x, z, w / 2 + .6, 5.4)) return; shophouse(x, z, face, w); };
  // shophouse rows facing each cross street, then along the north-south streets
  SOUTH_ST.forEach((zc, k) => { for (let x = -40; x <= 64; x += 6.4) { if (nearVX(x)) continue; if ((x * 7 + k * 3) % 11 < 9) put(x, zc - 11.5, 1, 6); if ((x * 5 + k) % 13 < 9) put(x, zc + 11.5, -1, 6); } });
  VX.forEach((vx, k) => { for (let z = 128; z <= 238; z += 6.4) { if (nearST(z)) continue; if (k !== 1 && (z * 3 + k) % 7 < 5) { shophouseSide(vx - 11.5, z, 1); shophouseSide(vx + 11.5, z, -1); } } });
  function shophouseSide(x, z, face) { if (blockedFootprint(x, z, 5.4, 3.6)) return; const m = new THREE.Mesh(shophouseGeo(6, 9, Math.random), propMat); m.position.set(x, 0, z); m.rotation.y = face > 0 ? -Math.PI / 2 : Math.PI / 2; m.castShadow = m.receiveShadow = true; city.add(m); addCol(x, z, 9, 6); }
  // kampung greenery between the streets
  let sd = 77; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let n = 0, k = 0; n < 900 && k < 70; n++) { const x = -44 + rn() * 106, z = 130 + rn() * 104; if (nearVX(x) || nearST(z) || blockedFootprint(x, z, 3, 3) || palmPts.some(q => Math.hypot(q[0] - x, q[1] - z) < 4) || Math.abs(x - riverX(z)) < 16) continue; if (rn() < .35) palm(x, z); else tree(x, z); k++; }
  // a few Rumah Kelantan in the middle of each block
  for (let n = 0, k = 0; n < 400 && k < 9; n++) { const x = -40 + rn() * 100, z = 130 + rn() * 104; if (nearVX(x + 4) || nearVX(x - 4) || nearST(z) || blockedFootprint(x, z, 5, 5) || palmPts.some(q => Math.hypot(q[0] - x, q[1] - z) < 7) || Math.abs(x - riverX(z)) < 20) continue; house(x, z); k++; }
})();
// ---- anglers: villagers fishing off the beach and the river bank ----
const ANGLERS = [];
function angler(x, z, yaw, look, wx, wz, wy) { // (wx,wz,wy): where the float sits, in world coordinates
  const g = new THREE.Group(); g.position.set(x, bridgeHeight(x, z), z); g.rotation.y = yaw; city.add(g); addCol(x, z, 1.4, 1.4);
  const L = 6.5, th = .62, hand = new THREE.Vector3(.55, 1.55, -.9);
  const rod = new THREE.Group(); rod.position.copy(hand); rod.rotation.x = th;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .07, L, 6), mat('#6B4A2B')); pole.rotation.x = Math.PI / 2; pole.position.z = -L / 2; rod.add(pole);
  const tip = new THREE.Vector3(0, L * Math.sin(th), -L * Math.cos(th)).add(hand);
  const dx = wx - x, dz = wz - z, fl = new THREE.Vector3(dx * Math.cos(yaw) - dz * Math.sin(yaw), wy - g.position.y, dx * Math.sin(yaw) + dz * Math.cos(yaw)); // float position in the angler's frame
  const bob = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#E8433A' })); bob.position.copy(fl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.25, .32, 20), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.copy(fl);
  const lg = new THREE.BufferGeometry().setFromPoints([tip, fl.clone()]), line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#F3F0E8' }));
  dressModel(g, look).then(ok => { if (!ok) return; if (g.userData.rig) g.userData.rig.play('Idle', .2); g.add(rod, line, bob, ring); });
  ANGLERS.push({ g, bob, ring, fl, tip, lg, ph: Math.random() * 6 });
}
const anglerLook = (cv, head, hj) => ({ style: 'kk', cv, sex: 'l', head, hj, acc: 'none', skirt: null, tunic: null });
{ const cv = CB.defaultVariant('kk', 'l');
  angler(-22, -80.5, 0, anglerLook(cv, 'jerami', 2), -22, -91, -1.3);   // beach, west of the roundabout
  angler(34, -80, 0, anglerLook(cv, 'none', 5), 36, -91, -1.3);          // beach, near JPJ
  angler(76, -80.5, 0, anglerLook(cv, 'jerami', 8), 74, -91, -1.3);      // beach, east
  angler(riverX(30) + 11.8, 30, Math.PI / 2, anglerLook(cv, 'jerami', 4), riverX(30) + 5, 30, -1.35); // river bank
  angler(riverX(64) + 11.8, 64, Math.PI / 2, anglerLook(cv, 'none', 1), riverX(64) + 5, 64, -1.35);
}
function anglersTick(t) { ANGLERS.forEach(a => { const d = Math.sin(t * 1.7 + a.ph) * .05 + (Math.sin(t * .4 + a.ph) > .96 ? -.2 : 0); a.bob.position.y = a.fl.y + .05 + d; a.ring.position.y = a.fl.y + .03; const k = (t * .6 + a.ph) % 1; a.ring.scale.setScalar(.8 + k * 2.2); a.ring.material.opacity = .45 * (1 - k); const p = a.lg.attributes.position; p.setXYZ(1, a.fl.x, a.bob.position.y, a.fl.z); p.needsUpdate = true; }); }

// instanced trees & palms (dropped when they land inside a building or on a road)
(function () {
  const bigCols = colliders.filter(c => c[1] - c[0] > 2.6 && c[3] - c[2] > 2.6);
  // asphalt footprints (any flat road mesh) so no crown lands on a road
  city.updateMatrixWorld(true);
  const roadBoxes = []; city.traverse(m => { if (m.isMesh && m.material === roadM) { const bb = new THREE.Box3().setFromObject(m); if (bb.max.y < 1) roadBoxes.push(bb); } });
  const onRoad = ([x, z], m) => roadBoxes.some(bb => x > bb.min.x - m && x < bb.max.x + m && z > bb.min.z - m && z < bb.max.z + m);
  const inKart = ([x, z]) => x > 109 && x < 209 && z > 20 && z < 82;
  const hitCol = ([x, z]) => colliders.some(c => !(c[1] - c[0] < 1.6 && c[3] - c[2] < 1.6 && Math.abs((c[0] + c[1]) / 2 - x) < .8 && Math.abs((c[2] + c[3]) / 2 - z) < .8) && x > c[0] - .5 && x < c[1] + .5 && z > c[2] - .5 && z < c[3] + .5); // any solid object, not just the big ones (a tree's own 1.4 box excepted)
  const clash = (pt, m, rm) => { const [x, z] = pt; return bigCols.some(c => x > c[0] - m && x < c[1] + m && z > c[2] - m && z < c[3] + m) || onRoad(pt, rm) || (!inKart(pt) && isEx(x, z)) || hitCol(pt); };
  for (let i = treePts.length - 1; i >= 0; i--) if (clash(treePts[i], 4.8, 5.4)) { const [tx, tz] = treePts[i]; const ci = colliders.findIndex(c => Math.abs(c[0] - (tx - .7)) < .01 && Math.abs(c[2] - (tz - .7)) < .01); if (ci >= 0) colliders.splice(ci, 1); treePts.splice(i, 1); }
  for (let i = palmPts.length - 1; i >= 0; i--) if (clash(palmPts[i], 3, 2.6)) palmPts.splice(i, 1);
  // keep trees and palms out of the reading zone in front of every sign and billboard (8 m deep, a little wider than the board)
  const faces = []; { city.traverse(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.material && m.material.map && m.material.map.isCanvasTexture && m.geometry.parameters.width * m.getWorldScale(new THREE.Vector3()).x >= 1.2) { const wp = m.getWorldPosition(new THREE.Vector3()), nn = new THREE.Vector3(0, 0, 1).applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion())); if (Math.abs(nn.y) < .5) faces.push({ x: wp.x, z: wp.z, nx: nn.x, nz: nn.z, hw: m.geometry.parameters.width * m.getWorldScale(new THREE.Vector3()).x / 2 + 1.8 }); } });
    const inFront = ([x, z], f) => { const dx = x - f.x, dz = z - f.z, along = dx * f.nx + dz * f.nz, side = Math.abs(-dx * f.nz + dz * f.nx); return along > -1 && along < 8 && side < f.hw; };
    for (let i = treePts.length - 1; i >= 0; i--) if (faces.some(f => inFront(treePts[i], f))) { const [tx, tz] = treePts[i]; const ci = colliders.findIndex(c => Math.abs(c[0] - (tx - .7)) < .01 && Math.abs(c[2] - (tz - .7)) < .01); if (ci >= 0) colliders.splice(ci, 1); treePts.splice(i, 1); }
    for (let i = palmPts.length - 1; i >= 0; i--) if (faces.some(f => inFront(palmPts[i], f))) palmPts.splice(i, 1); }
  const signZone = pt => faces.some(f => { const dx = pt[0] - f.x, dz = pt[1] - f.z, along = dx * f.nx + dz * f.nz, side = Math.abs(-dx * f.nz + dz * f.nx); return along > -1 && along < 8 && side < f.hw; });
  // replant: fill open grass with fresh trees that pass the same checks (keeps the town green after the clean-up)
  { let sd = 29; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let n = 0, k = 0; n < 4000 && k < 24; n++) {
      const pt = [-90 + rn() * 190, -80 + rn() * 195];
      if (clash(pt, 4.8, 5.4) || blockedFootprint(pt[0], pt[1], 2.5, 2.5) || pt[0] > 99 || Math.abs(pt[0] - riverX(pt[1])) < 16 || treePts.some(q => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 9) || palmPts.some(q => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 3.5)) continue;
      if (signZone(pt)) continue;
      treePts.push(pt); addCol(pt[0], pt[1], 1.4, 1.4); k++;
    } }
  // tree kinds: big rain trees, mango trees, young rain trees; each variant is one merged, vertex-coloured geometry
  const kindOf = i => (i % 10 < 3 ? 0 : i % 10 >= 7 ? 2 : 1), o = new THREE.Object3D();
  { let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const geos = [rainTreeGeo(rn, true), mangoGeo(rn), rainTreeGeo(rn, false)], idx = [[], [], []]; treePts.forEach((_, i) => idx[kindOf(i)].push(i));
    geos.forEach((g, k) => { if (!idx[k].length) return; const im = new THREE.InstancedMesh(g, propMat, idx[k].length);
      idx[k].forEach((i, n) => { const [x, z] = treePts[i], sc = (k === 0 ? 1.05 : k === 1 ? .95 : .8) * (.9 + (i * 37 % 10) / 50); o.position.set(x, 0, z); o.rotation.set(0, i * 2.3, 0); o.scale.set(sc, sc, sc); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, C(['#FFFFFF', '#F2F7E6', '#E8F0D8'][i % 3])); });
      im.castShadow = true; im.receiveShadow = true; city.add(im); }); }
  // grass tufts: small clumps of blades on open grass (no collider, nothing to bump into)
  { let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, T = [];
    for (let n = 0; n < 2400 && T.length < 320; n++) {
      const x = -90 + rn() * 190, z = -80 + rn() * 195;
      if (isEx(x, z) || blockedFootprint(x, z, 1.4, 1.4) || x > 99 || HZ.some(h => Math.abs(z - h) < 9) || VX.some(v => Math.abs(x - v) < 9) || Math.abs(x - riverX(z)) < 14) continue;
      T.push([x, z]);
    }
    const bg = new THREE.ConeGeometry(.16, .8, 4), gi = new THREE.InstancedMesh(bg, mat('#6FB04A'), T.length * 5);
    T.forEach(([x, z], t) => { for (let j = 0; j < 5; j++) { const a = j * 1.26 + t, r = .15 + (j % 3) * .12, h = .7 + ((t + j) % 4) * .22; o.position.set(x + Math.cos(a) * r, .3 * h, z + Math.sin(a) * r); o.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); o.scale.set(1, h, 1); o.updateMatrix(); gi.setMatrixAt(t * 5 + j, o.matrix); gi.setColorAt(t * 5 + j, C(['#79BB4F', '#62A444', '#8CC65A'][(t + j) % 3])); } });
    gi.receiveShadow = true; city.add(gi); }
  { const pg = palmGeo(), pm = new THREE.InstancedMesh(pg, propMat, palmPts.length);
    palmPts.forEach(([x, z], i) => { const sc = .85 + (i * 13 % 10) / 28; o.position.set(x, 0, z); o.rotation.set(0, i * 1.7, 0); o.scale.set(sc, sc, sc); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); });
    pm.castShadow = true; city.add(pm); }
})();
city.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.castShadow) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < .7) o.castShadow = false; } });
// Paya Kampung: a still, weedy pond with reeds and lily pads, a plank jetty and a sign (fishing zone 'Paya')
(function () {
  const { x, z, r } = PAYA, g = new THREE.Group(); g.position.set(x, 0, z); city.add(g);
  const water = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshStandardMaterial({ color: '#3F5A34', roughness: .35, metalness: .1, transparent: true, opacity: .93 })); water.rotation.x = -Math.PI / 2; water.position.y = .06; water.scale.set(1.12, 1, .9); g.add(water);
  const mud = new THREE.Mesh(new THREE.RingGeometry(r * .9, r * 1.05, 28), new THREE.MeshStandardMaterial({ color: '#5A4630', roughness: 1 })); mud.rotation.x = -Math.PI / 2; mud.position.y = .04; mud.scale.set(1.12, 1, .9); g.add(mud);
  const reedM = new THREE.MeshStandardMaterial({ color: '#7A9A3A', roughness: .9, flatShading: true }), headM = new THREE.MeshStandardMaterial({ color: '#8A6A3A', roughness: .9 }), padM = new THREE.MeshStandardMaterial({ color: '#4F8A3C', roughness: .8, side: THREE.DoubleSide }), flM = new THREE.MeshStandardMaterial({ color: '#F4B6D2', roughness: .6 });
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + (i % 3) * .05, d = r * (.9 + (i % 4) * .05), hgt = 1.4 + (i % 5) * .3; const rd = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, hgt, 4), reedM); rd.position.set(Math.cos(a) * d * 1.12, hgt / 2, Math.sin(a) * d * .9); rd.rotation.set((i % 3 - 1) * .12, 0, (i % 4 - 1.5) * .1); g.add(rd); if (i % 3 === 0) { const hd = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .4, 5), headM); hd.position.set(rd.position.x, hgt + .1, rd.position.z); g.add(hd); } }
  for (let i = 0; i < 18; i++) { const a = i * 2.4, d = 1.5 + (i * 7 % 6), pad = new THREE.Mesh(new THREE.CircleGeometry(.5 + (i % 3) * .12, 10), padM); pad.rotation.x = -Math.PI / 2; pad.position.set(Math.cos(a) * d, .09, Math.sin(a) * d * .8); g.add(pad); if (i % 5 === 0) { const f = new THREE.Mesh(new THREE.SphereGeometry(.16, 7, 5), flM); f.position.set(pad.position.x, .22, pad.position.z); g.add(f); } }
  { const wood = new THREE.MeshStandardMaterial({ color: '#8A6038', roughness: .9, flatShading: true }); for (let i = 0; i < 7; i++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(.5, .1, 1.6), wood); pl.position.set(-r * 1.12 - 1.2 + i * .55, .22, 0); g.add(pl); } for (const zz of [-.75, .75]) for (const xx of [-r * 1.12 - 1.2, -r * 1.12 + 1.9]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .9, 5), wood); po.position.set(xx, .2, zz); g.add(po); } }
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d'); c.fillStyle = '#2F5A3A'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#F4E2B0'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 144); c.fillStyle = '#FFF2C8'; c.font = '800 66px sans-serif'; c.textAlign = 'center'; c.fillText('PAYA KAMPUNG', 256, 80); c.font = '700 36px sans-serif'; c.fillStyle = '#BFE6A8'; c.fillText('Haruan · Belut · Udang Galah', 256, 130);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.31), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); sg.position.set(0, 2.4, r * .9 + 3.4); g.add(sg);
    for (const xx of [-1.9, 1.9]) { const po = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#6B4A2E', roughness: 1 })); po.position.set(xx, 1.3, r * .9 + 3.4); g.add(po); } }
  colliders.push([x - 7.5, x + 7.5, z - 6.5, z + 6.5]);
})();
// Kedai Pancing Pak Leh: a small timber shop with a pitched roof, rods leaning on the wall, a net and a bait bucket
(function () {
  const { x, z } = SHOP, g = new THREE.Group(); g.position.set(x, 0, z); city.add(g);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, flatShading: true }, o)), bx = (w, h, d, m, px, py, pz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(px, py, pz); g.add(q); return q; };
  bx(8, .3, 6, M('#9C8F78'), 0, .15, 0); bx(7.4, 3.2, 5.4, M('#F0E2C0'), 0, 1.9, 0); bx(7.6, .35, 5.6, M('#2E7F86'), 0, .5, 0);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0, 1, 1, 4, 1), M('#2E7F86')); roof.scale.set(5.6, 2.2, 5.6 * .74); roof.rotation.y = Math.PI / 4; roof.position.y = 4.6; g.add(roof);
  bx(2.2, 2.3, .15, M('#6B4A2E'), -1.6, 1.4, 2.75); bx(2.6, .9, .1, M('#1E3A4A'), 1.9, 1.7, 2.76); bx(2.8, .14, .9, M('#8A6038'), 1.9, 1.05, 3.1); // door, window, counter
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#1E4F6B'; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#FFE08A'; c.lineWidth = 8; c.strokeRect(6, 6, 500, 116); c.fillStyle = '#FFF2C8'; c.font = '800 54px sans-serif'; c.textAlign = 'center'; c.fillText('KEDAI PANCING', 256, 66); c.font = '700 34px sans-serif'; c.fillStyle = '#9ED8F0'; c.fillText('Joran · Umpan · Jala · Bubu', 256, 108);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshBasicMaterial({ map: tx })); sg.position.set(0, 3.35, 2.78); g.add(sg); }
  const rodM = M('#3A2A1A'); for (let i = 0; i < 4; i++) { const rd = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, 3.6, 5), rodM); rd.position.set(-3.55 - i * .22, 1.9, 1.2 - i * .1); rd.rotation.z = -.16 - i * .03; g.add(rd); }
  { const bk = new THREE.Mesh(new THREE.CylinderGeometry(.42, .34, .6, 10), M('#D9541E')); bk.position.set(3.1, .5, 3.4); g.add(bk); const net = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 6, 14), M('#C9B27A')); net.position.set(-3.7, 1.4, -.5); net.rotation.y = Math.PI / 2; g.add(net); }
  colliders.push([x - 4.2, x + 4.2, z - 3.4, z + 3.4]);
})();
// Pasar Ikan Jeti pays a bonus over the base value of the catch. The rate changes every day, is higher in Tengkujuh (fewer boats go out) and in the fresh morning.
function fishMarketRate() {
  const my = new Date(Date.now() + 8 * 3600e3), day = Math.floor(my.getTime() / 864e5), r = Math.sin(day * 12.9898) * 43758.5453, h = r - Math.floor(r), c = fishCtx(), notes = [];
  let m = 1.05 + h * .2; if (c.season === 'hujan') { m += .15; notes.push('Tengkujuh: nelayan kurang turun ke laut, harga naik.'); } if (c.hour >= 6 && c.hour < 11) { m += .1; notes.push('Waktu pagi: ikan segar dapat harga lebih.'); }
  return { m: Math.round(m * 100) / 100, notes };
}
// Price bonus applies to the first MKT_QUOTA fish a day; the rest sell at the plain value.
const marketPay = (count, value, m) => { if (!count) return 0; const b = Math.min(count, marketLeft(S)); return Math.round(value * (b / count) * m + value * ((count - b) / count)); };
function openFishMarket() {
  const was = mode; mode = 'ui';
  const draw = () => {
    const { m, notes } = fishMarketRate(), st = S.flags.fishStock || { count: 0, value: 0 }, pay = marketPay(st.count, st.value, m);
    el.querySelector('.fpc').innerHTML = `<div class="eyebrow">Pasar Ikan Jeti</div><div class="pill" style="font-size:22px"><span class="coin">P</span>${S.kupang} Pitis</div>
      <h5>Harga hari ini</h5><div class="frow"><b>×${m.toFixed(2)}</b><span>${notes.length ? notes.join(' ') : 'Harga biasa pasar. Cuba datang waktu pagi atau musim Tengkujuh.'}</span></div><div class="small">${T_('Kuota harga bonus hari ini')}: ${marketLeft(S)}/${MKT_QUOTA} ${T_('ekor')}</div>
      ${st.count ? `<button class="btn" data-sell>Jual ${st.count} ekor ikan · ${st.value} → +${pay} Pitis</button>` : '<div class="small">Tiada ikan untuk dijual. Pancing dahulu di laut atau di sungai.</div>'}
      <button class="btn ghost" data-book>Buku Ikan</button><button class="btn" data-x>Tutup</button>`;
  };
  const el = overlay('fshop', '<div class="fpc"></div>', () => { mode = was === 'ui' ? 'city' : was; }); draw();
  el.addEventListener('click', e => {
    if (e.target.closest('[data-sell]')) { const { count = 0, value = 0 } = S.flags.fishStock || {}; if (!count) return; const m = fishMarketRate().m, pay = marketPay(count, value, m); marketUse(S, Math.min(count, marketLeft(S))); dAdd('market', 1); delete S.flags.fishStock; S.kupang += pay; save(); updateHUD(); sfx.coin(); toast(`Jual ${count} ekor ikan · +${pay} Pitis`); draw(); }
    if (e.target.closest('[data-book]')) { el.remove(); openFishBook(); }
  });
}
// Jeti Kuala Besar: a plank jetty reaching into the sea from the middle of the beach, with two moored fishing boats, lamps, a ticket hut and a sign.
// The first stretch is walkable (see bridgeHeight); the rest is for the eyes. The POI opens the boat trip (seatrip.js).
(function () {
  const JX = 60, g = new THREE.Group(); city.add(g);
  const M = (c, r = .95) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true }), wood = M('#8A6038'), dark = M('#4E3822');
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(3.3, .22, 31), wood, JX, .34, -87.5);
  for (let z = -72; z >= -103; z -= .9) add(new THREE.BoxGeometry(3.3, .03, .06), dark, JX, .46, z);
  for (let z = -72.5; z >= -103; z -= 3) { for (const s of [-1.5, 1.5]) add(new THREE.CylinderGeometry(.14, .17, 5.6, 6), dark, JX + s, -2.2, z); add(new THREE.BoxGeometry(3.7, .16, .26), dark, JX, .14, z); }
  for (const s of [-1.6, 1.6]) { add(new THREE.BoxGeometry(.08, .08, 31), dark, JX + s, 1.2, -87.5); for (let z = -73; z >= -103; z -= 3) add(new THREE.CylinderGeometry(.05, .05, .8, 5), dark, JX + s, .85, z); }
  const lamps = []; for (const z of [-76, -90, -102.5]) { add(new THREE.CylinderGeometry(.06, .07, 3.4, 5), dark, JX + 1.55, 2.1, z); lamps.push(add(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFE9A8' }), JX + 1.55, 3.9, z)); }
  // hut with a red roof and a ticket window, west of the jetty foot
  add(new THREE.BoxGeometry(4.2, 2.7, 3.4), M('#E6D4A6'), JX - 6.2, 1.35, -77); add(new THREE.BoxGeometry(5.2, .3, 4.4), M('#C9352E', .7), JX - 6.2, 2.85, -77);
  add(new THREE.BoxGeometry(1.3, .9, .08), M('#1D2A38', .3), JX - 6.2, 1.5, -75.27); add(new THREE.BoxGeometry(1.5, .1, .6), wood, JX - 6.2, 1.0, -75.1);
  colliders.push([JX - 8.4, JX - 4, -78.8, -75.2]);
  // sign: JETI KUALA BESAR on two posts at the landward end, facing the town
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d'); c.fillStyle = '#1F5E88'; c.fillRect(0, 0, 512, 160); c.strokeStyle = '#F4E2B0'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 144); c.fillStyle = '#FFF2C8'; c.font = '800 54px Arial Black,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('JETI KUALA BESAR', 256, 66); c.font = '700 26px Arial,sans-serif'; c.fillStyle = '#FFD98A'; c.fillText('Bot nelayan · Laut dalam', 256, 120);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); sg.position.set(JX, 3.1, -71.2); g.add(sg); for (const s of [-2.1, 2.1]) add(new THREE.CylinderGeometry(.09, .11, 3.2, 6), dark, JX + s, 1.6, -71.2); }
  // a big trawler at anchor beyond the jetty end (model: scripts/build-boat.mjs, loaded on demand; rocks with the other jetty boats)
  { const tw = new THREE.Group(); tw.position.set(JX + 17, -1.1, -118); tw.rotation.y = Math.PI * .5 + .35; city.add(tw); jetBoats.push(tw);
    import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL || '/'}models/props/trawler.glb`)).then(gl => { const m = gl.scene.clone(true); m.position.y = -.25; m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material.metalness = 0; } }); tw.add(m); }).catch(() => {}); }
  // moored fishing boats (they rock gently, see jetBoats in the frame loop)
  [[JX + 3.9, -93, '#E6A21F', 'RAHMAT LAUT', '#2F7DB5', .03], [JX - 3.9, -89, '#1F6FB5', 'REZEKI PANTAI', '#C9352E', -.04]].forEach(([x, z, hull, name, roof, rot]) => { const b = buildFishingBoat({ hull, name, roof }); b.position.set(x, -1.1, z); b.rotation.y = Math.PI + rot; city.add(b); jetBoats.push(b); });
  // Pasar Ikan Jeti: an open fish stall east of the jetty foot (sell your catch through the Jeti Kuala Besar sheet)
  { const sx = JX + 6.6, sz = -77.4;
    add(new THREE.BoxGeometry(4.2, .12, 1.7), M('#9C7048'), sx, .95, sz); for (const [dx, dz] of [[-1.95, -.7], [1.95, -.7], [-1.95, .7], [1.95, .7]]) add(new THREE.BoxGeometry(.12, 2.6, .12), dark, sx + dx, 1.3, sz + dz);
    for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(.7, .06, 2.4), M(i % 2 ? '#F4F1E6' : '#2F7DB5', .8), sx - 1.75 + i * .7, 2.72 - i * 0, sz).rotation.x = .12;
    add(new THREE.BoxGeometry(3.6, .5, 1.1), M('#E8EEF2', .6), sx, 1.25, sz + .1);
    for (let i = 0; i < 7; i++) { const f = add(new THREE.SphereGeometry(.2, 8, 6), M(['#9FB0BA', '#C9573E', '#6B8794', '#D9C9A0'][i % 4], .5), sx - 1.4 + i * .46, 1.55, sz + .1 + ((i % 2) ? .22 : -.18)); f.scale.set(1.9, .55, .7); f.rotation.y = i * .5; }
    for (const [dx, c] of [[-1.7, '#2F8FC4'], [1.7, '#E6A21F']]) add(new THREE.BoxGeometry(.6, .4, .5), M(c), sx + dx, .22, sz + 1.2);
    colliders.push([sx - 2.2, sx + 2.2, sz - 1, sz + 1]); }
  // floats and a net heap on the jetty
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(.16, 7, 5), M(i % 2 ? '#FF8A1F' : '#F5F2E6', .5), JX - 1.1 + i * .25, .62, -80); add(new THREE.BoxGeometry(.7, .45, .5), M('#2F8FC4'), JX + 1, .68, -85);
  poi({ name: 'Jeti Kuala Besar', kind: 'l', pos: new THREE.Vector3(JX, 4, -76), r: 13, stamp: 'Jeti Kuala Besar', sub: 'Bot nelayan · Laut dalam', game: 'boat', mg: 'Naik bot nelayan', desc: 'Jeti nelayan di tepi pantai. Naik bot, pandu ke tempat memancing di laut: muara, unjam, tukun dan karang. Joran Laut ke tempat dekat, Joran Dalam ke laut jauh. Tambang 100 Pitis. Lokasi dan reka bentuk jeti ialah rekaan permainan.', at: [JX, -73] });
})();
// ---- riverfront + Mos Kart entrance (final coordinates, built after the map remap) ----
// Kompleks Belia dan Sukan: the front of the youth and sports department compound, from a photo of the real entrance (black stone wall with silver lettering,
// artificial-grass strip, red-tiled guardhouse, white wavy fence, cream multi-storey block behind). Generic stylised version, no emblems or logos. Sports hall behind is a placeholder for the courts.
(function buildKompleksBelia() {
  const X0 = 213, X1 = 305, ZW = 131; // compound x range, front-wall z (the east-west road lies just north of it)
  const WALL = '#1E2023', CREAM = '#EAE3D2', RED = '#B3342C', WHITE = '#F4F2EC';
  // ground inside the compound: asphalt forecourt and the artificial-grass strip in front of the wall
  box(X1 - X0 + 6, .12, 82, '#6E7075', (X0 + X1) / 2, .06, ZW + 40, { cast: false });
  box(62, .16, 6.4, '#3A9A35', 245, .1, ZW - 3.4, { cast: false }); // the grass strip between pavement and wall (photo)
  // black wall with silver 3-line lettering (Jawi, then Rumi), facing the road (north, -z)
  box(62, 3.2, .7, WALL, 245, 1.6, ZW); box(62.6, .3, .9, '#2B2D31', 245, 3.3, ZW);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = WALL; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#D9DBDE'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 62px "Noto Naskh Arabic","Amiri",serif'; g.fillText('جابتن بليا دان سوكن نكري كلنتن', 512, 52);
    g.font = '800 72px "Baloo 2",sans-serif'; g.fillText('JABATAN BELIA DAN SUKAN', 512, 130); g.fillText('NEGERI KELANTAN', 512, 208);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshBasicMaterial({ map: t })); m.position.set(236, 1.7, ZW - .36); m.rotation.y = Math.PI; city.add(m); }
  for (let x = 216; x <= 274; x += 6) if (x < 226 || x > 246) box(.5, 3.4, .9, '#2B2D31', x, 1.7, ZW); // pilasters (not across the lettering)
  // white wavy ornamental fence beside the gate (right of the wall)
  { const x0 = 288, x1 = X1; for (let x = x0; x <= x1; x += 1.4) box(.1, 1.7, .1, WHITE, x, .85, ZW, { cast: false });
    for (let x = x0; x < x1; x += .7) { const y = 1.45 + Math.sin((x - x0) * .9) * .22; box(.8, .09, .1, WHITE, x, y, ZW, { cast: false }); box(.8, .09, .1, WHITE, x, y - .5, ZW, { cast: false }); }
    addCol((x0 + x1) / 2, ZW, x1 - x0, .8); }
  addCol(245, ZW, 62, .9);
  // gate: two white pillars, 12 m opening (the wall ends at x 276)
  for (const px of [277, 287]) box(1, 2.8, 1, WHITE, px, 1.4, ZW);
  // red-tiled guardhouse at the left end (photo: Kelantan-style hip roof)
  { const gx = 218.5, gz = ZW + 5; box(5, 3, 5, '#E6D9BE', gx, 1.5, gz); box(1.2, 2, .1, '#6A4A32', gx, 1, gz - 2.52, { cast: false }); box(1.8, 1, .1, '#9FD3E0', gx + 1.3, 1.9, gz - 2.52, { cast: false });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.2, 4), mat(RED)); roof.rotation.y = Math.PI / 4; roof.position.set(gx, 4.1, gz); roof.castShadow = true; city.add(roof);
    box(5.8, .25, 5.8, '#7A2A22', gx, 3.1, gz); addCol(gx, gz, 5.4, 5.4); }
  // main block behind: cream, three floors, glazing bands, a taller left stair tower with an arched window (as in the photo)
  { const bx = 262, bz = ZW + 16; box(36, 11, 14, CREAM, bx, 5.5, bz); box(36.8, .6, 14.8, '#C9BFA6', bx, 11.2, bz);
    for (const fy of [2.6, 6.2, 9.4]) for (let i = 0; i < 8; i++) box(2.6, 2, .14, '#8FB4C9', bx - 15 + i * 4.3, fy, bz - 7.06, { cast: false });
    box(8, 14, 9, '#E2D9C4', bx - 21, 7, bz - 1); box(8.8, .6, 9.8, '#C9BFA6', bx - 21, 14.3, bz - 1);
    box(2.6, 4.4, .14, '#6C8A9C', bx - 21, 10.4, bz - 5.55, { cast: false }); const arch = new THREE.Mesh(new THREE.CircleGeometry(1.3, 14, 0, Math.PI), mat('#6C8A9C', { side: THREE.DoubleSide })); arch.position.set(bx - 21, 12.6, bz - 5.56); arch.rotation.y = Math.PI; city.add(arch);
    box(3.4, 2.6, .14, '#4A2E1A', bx + 2, 1.3, bz - 7.06, { cast: false }); // main door
    sign('KOMPLEKS BELIA DAN SUKAN', '#1E2023', '#DCDDE0', bx + 2, 9.9, bz - 7.2, 14, Math.PI);
    addCol(bx, bz, 36, 14); addCol(bx - 21, bz - 1, 8, 9); }
  // sports hall behind (courts come later): long low hall with a green roof and a wide front door
  { const hx = 262, hz = ZW + 54; box(44, 9, 30, '#D9D6CC', hx, 4.5, hz); box(46, .8, 32, '#4F7F66', hx, 9.4, hz); box(14, 6.4, .16, '#7A8A92', hx, 3.2, hz - 15.1, { cast: false });
    sign('GELANGGANG SUKAN', '#4F7F66', '#F6F3E8', hx, 8, hz - 15.2, 12, Math.PI); addCol(hx, hz, 44, 30); }
  // a few trees on the forecourt edges
  for (const [tx, tz] of [[300, ZW + 14], [304, ZW + 40], [222, ZW + 40], [226, ZW + 15]]) { box(.5, 3, .5, '#5A3E26', tx, 1.5, tz, { cast: false }); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), mat('#2F7A3E')); lf.position.set(tx, 4.6, tz); lf.castShadow = true; city.add(lf); }
  poi({ name: 'Kompleks Belia dan Sukan', kind: 'l', pos: new THREE.Vector3(262, 13, ZW + 14), r: 16, stamp: 'Kompleks Belia dan Sukan', sub: 'Jabatan Belia dan Sukan', game: 'soon', mg: 'Sepak Takraw', desc: 'Kompleks belia dan sukan dengan beberapa gelanggang permainan. Sepak takraw dibuka tidak lama lagi.', at: [262, ZW - 2.5] });
})();
// Kedai Motor: small showroom on the north side of the east road, with scooters parked out front (they load with the scooter file).
(function buildKedaiMotor() {
  const X = 235, Z = 100;
  box(20, .12, 14, '#8A8D92', X, .06, Z + 2, { cast: false }); // forecourt slab
  box(16, 4.4, 9, '#F2EEE4', X, 2.2, Z - .5); box(16.6, .5, 9.6, '#4A4D52', X, 4.6, Z - .5); // walls and flat roof
  box(16.4, 1.1, .6, '#E8782A', X, 3.95, Z + 4.1); // orange fascia
  box(10, 2.6, .14, '#9FD3E0', X - 1.5, 1.7, Z + 4.04, { cast: false }); box(2.2, 2.7, .16, '#3A2A1E', X + 5.2, 1.4, Z + 4.04, { cast: false }); // showroom glass and door
  for (const dx of [-6.5, -1.5, 3.5]) box(.18, 2.7, .22, '#E8782A', X + dx, 1.5, Z + 4.1);
  sign('KEDAI MOTOR', '#1E2023', '#FFC83A', X, 4, Z + 4.42, 9.6, 0);
  box(16.4, .35, 1.8, '#C9352E', X, 3.2, Z + 5); // awning
  addCol(X, Z - .5, 16.4, 9);
  loadScooter().then(() => ['#C8262C', '#E9DFC6', '#2D5FA8', '#E8B13A'].forEach((c, i) => { const sc = scooterCar(c); if (!sc) return; sc.position.set(X - 6.4 + i * 2.5, 0, Z + 7.6); sc.rotation.y = Math.PI / 2 + (i % 2 ? .08 : -.06); city.add(sc); })).catch(() => {});
  poi({ name: 'Kedai Motor', kind: 'v', pos: new THREE.Vector3(X, 10, Z), r: 14, stamp: 'Kedai Motor', sub: 'Skuter dan motor', game: 'bikes', mg: 'Bilik Pameran Motor', desc: 'Beli skuter dengan Pitis. Motor dihantar ke garaj tepi rumah Danial, dan kau boleh tunggangnya keliling Kota Bharu atau bawa ke Open Race Mos Kart.', at: [X + 6, Z + 9.6] });
})();
(function buildRiverfront() {
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const blocked = [[14, 42], [58, 88], [96, 124]]; // z ranges where Pok Su, Tambatan Diraja and KB Mall already own the east bank
  const freeE = z => Math.abs(z - BZ) > 16 && !blocked.some(b => z > b[0] && z < b[1]);
  const freeW = z => Math.abs(z - BZ) > 22;
  const O = new THREE.Object3D();
  const inst = (geo, material, list, cast = false) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, material, list.length); list.forEach((f, i) => { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); f(O); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.castShadow = cast; city.add(im); };
  // reeds (rumput lalang) and cattails on both banks, rocks at the water line
  const blade = [], head = [], rocks = [];
  for (let z = -68; z <= 250; z += 2.6) for (const side of [-1, 1]) {
    if (side > 0 ? !freeE(z) : !freeW(z)) continue; if (rn() < .35) continue;
    const bx = riverX(z) + side * (8.2 + rn() * 1.6), by = -1.1 + (rn() * .3);
    for (let k = 0; k < 4; k++) { const ox = (rn() - .5) * 1.1, oz = (rn() - .5) * 1.1, h = 1 + rn() * 1.1, tilt = (rn() - .5) * .35, ry = rn() * 3, cat = rn() < .3; blade.push(o => { o.position.set(bx + ox, by + h * .5, z + oz); o.scale.set(1, h, 1); o.rotation.set(tilt, ry, tilt); }); if (cat) head.push(o => { o.position.set(bx + ox, by + h * .95, z + oz); }); }
    if (rn() < .45) { const r = .35 + rn() * .5, rx = riverX(z) + side * (7.6 + rn() * 1.2), rz = z + rn(), r1 = rn(), r2 = rn() * 6, r3 = rn() * .5; rocks.push(o => { o.position.set(rx, -1.3 + r * .2, rz); o.scale.set(r * 1.3, r * .75, r); o.rotation.set(r1, r2, r3); }); }
  }
  inst(new THREE.ConeGeometry(.07, 1, 4), new THREE.MeshStandardMaterial({ color: '#7FA83A', roughness: 1, flatShading: true }), blade);
  inst(new THREE.CylinderGeometry(.09, .09, .5, 5), new THREE.MeshStandardMaterial({ color: '#6B4A2B', roughness: 1, flatShading: true }), head);
  inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#8C8678', roughness: 1, flatShading: true }), rocks, true);
  // timber landing stages (pangkalan) with a moored sampan beside each
  const wood = '#8A6A44', woodD = '#5E4630', glow = new THREE.MeshBasicMaterial({ color: '#FFE9A8' });
  const bulb = (x, y, z, r = .2) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), glow); b.position.set(x, y, z); city.add(b); };
  const sampan = (x, z, ry, col) => {
    const sh = new THREE.Shape(); sh.moveTo(-3.2, 0); sh.quadraticCurveTo(-2, .75, 0, .75); sh.quadraticCurveTo(2, .75, 3.2, 0); sh.quadraticCurveTo(2, -.75, 0, -.75); sh.quadraticCurveTo(-2, -.75, -3.2, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: .55, bevelEnabled: false }); g.rotateX(Math.PI / 2); // plan in x/z, hull hangs downward
    const b = new THREE.Group(); const hull = new THREE.Mesh(g, mat(col)); hull.position.y = .55; hull.castShadow = true; b.add(hull);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(4.6, .06, .9), mat('#C9A878')); inner.position.y = .3; b.add(inner);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, .08, 1.1), mat('#E8D9B0')); roof.position.set(.4, 1.3, 0); b.add(roof);
    [-.8, .8].forEach(k => { const pst = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1, 5), mat(woodD)); pst.position.set(.4 + k, .8, 0); b.add(pst); });
    b.position.set(x, -1.2, z); b.rotation.y = ry; city.add(b); return b;
  };
  const stage = (side, z, len = 4.2) => { // side -1 west bank, +1 east bank; the deck reaches over the slope toward the water
    const rx = riverX(z), x0 = rx + side * 11.4, x1 = rx + side * (11.4 - len), cx = (x0 + x1) / 2;
    box(len, .14, 2.2, wood, cx, .28, z);
    for (let i = 0; i < len; i += .7) box(.06, .02, 2.2, woodD, x1 + side * i, .36, z, { cast: false });
    for (const k of [-1, 1]) { box(.18, 2, .18, woodD, x1, -.7, z + k * 1.05); box(.18, 1.5, .18, woodD, cx, -.45, z + k * 1.05); }
    box(.12, 1.2, .12, woodD, x1, 1, z + 1.05); bulb(x1, 1.7, z + 1.05, .16);
    sampan(rx + side * 5.2, z + 2.6, Math.PI / 2 + (rn() - .5) * .25, ['#1FA5A0', '#B5543A', '#E8B13A', '#3A6EA8'][Math.floor(rn() * 4)]);
  };
  [[-1, -52], [-1, 12], [-1, 36], [-1, 120], [1, -36]].forEach(([sdn, z]) => { if (sdn > 0 ? freeE(z) : freeW(z)) stage(sdn, z); });
  // east-bank promenade in the free stretches: pale path, timber rail on the slope side, lamps and benches
  for (const [z0, z1] of [[-62, -17]]) {
    for (let z = z0; z < z1; z += 3) { const xa = riverX(z) + 11.1, xb = riverX(z + 3) + 11.1, zm = z + 1.5, len = Math.hypot(xb - xa, 3), ang = -Math.atan2(xb - xa, 3), k = Math.round((z - z0) / 3);
      const pth = box(2.6, .1, len + .1, '#CFC9B8', (xa + xb) / 2 + 1.7, .06, zm, { cast: false }); pth.rotation.y = ang;
      const rl = box(.12, .12, len + .05, woodD, (xa + xb) / 2, .85, zm, { cast: false }); rl.rotation.y = ang; box(.14, .9, .14, woodD, xa, .45, z, { cast: false });
      if (k % 4 === 1) { const lx = (xa + xb) / 2 + 2.9; box(.1, 3.2, .1, '#2F2F3A', lx, 1.6, zm); bulb(lx, 3.3, zm); }
      if (k % 6 === 4) { const bx = (xa + xb) / 2 + 3.2; box(.5, .1, 1.7, wood, bx, .5, zm); box(.1, .5, 1.7, wood, bx + .22, .75, zm); box(.1, .5, .1, woodD, bx, .25, zm - .7); box(.1, .5, .1, woodD, bx, .25, zm + .7); }
    }
  }
  // ---- Mos Kart entrance: arch over the road from town, lamps along it and direction signs on the way ----
  const RZ = 91, RW = 7, archX = 121; // road centre z (old z = 67 street after map v2), half width, arch position
  for (const k of [-1, 1]) { box(1.1, 6.4, 1.1, '#C2410C', archX, 3.2, RZ + k * (RW + 1.6)); box(1.5, .5, 1.5, '#1A1B3A', archX, .25, RZ + k * (RW + 1.6)); }
  box(1.4, 1.1, 2 * (RW + 1.6) + 1.6, '#1A1B3A', archX, 6.7, RZ);
  { const pn = sign('LITAR MOS KART', '#C2410C', '#FFFFFF', archX - .78, 6.7, RZ, 10); pn.rotation.y = -Math.PI / 2; } // faces the traffic coming from town (west)
  for (let i = 0; i < 9; i++) box(.7, .7, 1.4, i % 2 ? '#F4F1E8' : '#E03E36', archX + .05, 7.45, RZ - 8 + i * 2, { cast: false }); // chequered flag band
  for (let x = 108; x <= 150; x += 14) for (const k of [-1, 1]) { const lz = RZ + k * (RW + .9); box(.12, 4.2, .12, '#2F2F3A', x, 2.1, lz); box(.9, .1, .1, '#2F2F3A', x, 4.2, lz - k * .4); bulb(x, 4.1, lz - k * .8, .22); }
})();
// Tumpat terrain is authored in final world coordinates, after the KB remap.
city.add(buildDistrictContext(seaWater.material));
city.add(buildTumpatTerrain({ grass: worldDetail(mat('#B4D77E'), 'grass', 9), road: roadM, water: seaWater.material }));
if (!/[?&]nomerge\b/.test(location.search)) { const r = mergeStatic(city, new Set([player, playerRing, marker, missionNpc, AMB.model, myCar, myBike, jtMark, jtLamp && jtLamp.r, jtLamp && jtLamp.g, ...jtCones.map(c => c.m), ...cars, ...npcs, ...COPS, ...boats, ...jetBoats, ...karts, ...smoke].filter(Boolean))); window.__merge = r; if (import.meta.env.DEV) console.log('[merayap] static merge', r); }
if (import.meta.env.DEV) window.__mk = { curMission, completeSide, SS: () => S, blockedFootprint, canalDist, CANAL, bersih, applyBridge, setBridge, checkChapter, runFps, fishDbg: () => startFishing({ need: 0, have: 0, title: 'Ikan', onCatch: () => {}, onClose: () => {} }), startBatik, openPenalties, boards: () => billboards.map(g => [g.position.x, g.position.z]), getCityZoom:()=>zoom, setCityZoom, cityOverview, tumpat: () => { if (!TUMPAT_PREVIEW) return false; goCity(); player.position.set(TUMPAT_SPAWN[0], 0, TUMPAT_SPAWN[1]); cityCam.position.set(TUMPAT_SPAWN[0], 30, TUMPAT_SPAWN[1] + 24); return true; }, dbgNav: () => ({ mode, tgt: (navTarget() || {}).name, key: navKey, route: !!navRoute, g: firstFishingGuide() }), tp: (x, z) => { mode = 'city'; player.position.set(x, 0, z); }, rescue: () => { mode = 'city'; rescueStart({}, () => {}); }, amb: () => AMB.run && { stage: AMB.run.stage, spot: AMB.run.spot, bay: AMB.run.bay, drv: drv && { x: drv.x, z: drv.z, a: drv.a } }, mini: (k, o) => playMini(k, o || {}), garaj: openGarajUI, S, places: mapPlaces, setWv: v => { wv = v; }, nav: () => navRoute && navRoute.pts, setYaw: v => { cityYaw = v; }, routeBetween, setTime: m => { timeOverride = m; skyT = 0; }, setPitch: v => { camPitch = v; }, skyDome, startKayak, online, player, startPasar: () => playMini("pasar"), startKopi: () => startKopi(POIS.find(p => p.game === "kopi")), startRepair, fishingWater, fishFx, pickWaterSpot, cols: () => colliders.map(c => c.slice()), kstRouteDbg: () => kstRoute.map(q => q.slice()), startKayak, startAtv, openCamp, setYaw: v => { cityYaw = v; yawTween = null; }, startTackle, openFishBook, startTalk, rescueEnd, licenceResult, startGrill, startKopi, startBoatTrip, openShelf, POIS_FIND: n => POIS.find(p => p.name === n), startDriveTest, jtState: () => ({ jt, drv, cones: jtCones.length }), kstReward, nearestWalkable, renderer, city, cityCam, W2: WORLD2, AMB, rescueStart, rescueEnd, rescueDbg: () => ({ run: AMB.run, drv }), bf: blockedFootprint, startDriveTest, jtDbg: () => jt, carDbg: () => ({ drv, carPose, myCar, GARAGE }), openCarShop, enterCar, leaveCar, refreshMyCar, excl, startKstFishing, homeScene, runKart, IS, introStageStart, startWelcome, welcomeRoute, spawn, player, get welcome() { return welcome; }, S, CB, THREE, setFounder: () => { PLAYER = { player_no: 1, title: 'Pengasas' }; }, cars, npcs, colliders, treePts, palmPts, billboards, get task() { return task; }, kstAsk, completeMission, MISSIONS, get yaw() { return mode === 'city' ? cityYaw : stateYaw; }, music, copPos: () => [COPS[0].position.x, COPS[0].position.z], setTime: v => { timeOverride = v; skyT = 0; }, S, POIS, player, goCity, goState, enterCity, startGrill, openSheet, spawn, buildPlayer, openLook, showArrival, sfx, stampPop, openPassport, openProfile, billboards, city, startFishing, setZoom: v => { zoom = v; }, setLabelMax: v => { LABEL_MAX = v; },  startKstFishing, kstAsk, get race() { return raceCtl; }, kartPath: () => kartPath, get mode() { return mode; } };

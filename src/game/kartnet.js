// Online kart rooms: a short code, a lobby, and a message channel between friends' phones.
// Transport: Supabase Realtime (broadcast + presence, no database tables needed). When Supabase is missing, or the page is opened
// with ?lokal, a BroadcastChannel is used instead, which links tabs of the same browser (handy for testing).
// Nothing here carries real-world value: results only feed the cosmetic Pitis reward on each player's own device.
import { supabase } from '../lib/supabase';

const COLORS = ['#E03E36', '#1FA5A0', '#8E5BD6', '#FFC93C'], EVENTS = ['start', 'st', 'hit', 'banana', 'hz', 'fin', 'bye'];
const rid = () => Math.random().toString(36).slice(2, 10);
export const newCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const useLocal = () => !supabase || /[?&]lokal\b/.test(location.search);

/** Joins a room. cb: { onPresence(list), onMsg(event, payload), onStatus(s) }. Returns { send, leave, id }. */
export function joinRoom(code, me, cb, o = {}) {
  const id = me.id, ns = o.ns || 'kart', evs = o.events || EVENTS;
  if (useLocal()) {
    const bc = new BroadcastChannel('merayap-' + ns + '-' + code), peers = new Map(); const hi = () => bc.postMessage({ t: 'hi', me: { ...me }, ts: Date.now() });
    const flush = () => { const now = Date.now(); [...peers].forEach(([k, v]) => { if (now - v.ts > 3500) peers.delete(k); }); cb.onPresence([{ ...me, at: me.at }, ...[...peers.values()].map(v => v.me)]); };
    bc.onmessage = e => { const m = e.data; if (m.t === 'hi') { const had = peers.has(m.me.id); peers.set(m.me.id, { me: m.me, ts: Date.now() }); if (!had) { hi(); flush(); } } else if (m.t === 'msg' && m.from !== id) cb.onMsg(m.event, m.payload); else if (m.t === 'bye') { peers.delete(m.from); flush(); } };
    const iv = setInterval(() => { hi(); flush(); }, 1000); hi(); setTimeout(() => { flush(); cb.onStatus && cb.onStatus('SUBSCRIBED'); }, 50);
    return { id, local: true, send: (event, payload) => bc.postMessage({ t: 'msg', event, payload, from: id }), leave: () => { clearInterval(iv); bc.postMessage({ t: 'bye', from: id }); bc.close(); } };
  }
  const ch = supabase.channel(ns + ':' + code, { config: { broadcast: { self: false, ack: false }, presence: { key: id } } });
  const flat = () => { const st = ch.presenceState(), out = []; Object.keys(st).forEach(k => { const m = st[k][st[k].length - 1]; if (m) out.push({ ...m, id: k }); }); return out.sort((a, b) => (b.host ? 1 : 0) - (a.host ? 1 : 0) || (a.at || 0) - (b.at || 0)); };
  ch.on('presence', { event: 'sync' }, () => cb.onPresence(flat()));
  evs.forEach(ev => ch.on('broadcast', { event: ev }, m => cb.onMsg(ev, m.payload)));
  ch.subscribe(s => { cb.onStatus && cb.onStatus(s); if (s === 'SUBSCRIBED') ch.track({ ...me }); });
  return { id, local: false, send: (event, payload) => { ch.send({ type: 'broadcast', event, payload }); }, leave: () => { try { ch.untrack(); supabase.removeChannel(ch); } catch (e) {} } };
}

/** Lobby overlay. opts: { nick, look, onStart(net), onClose() }. */
export function openLobby(opts) {
  const el = document.createElement('div'); el.id = 'lobby'; document.body.appendChild(el);
  const meId = rid(), me = { id: meId, nick: (opts.nick || 'Pemain').slice(0, 14), look: opts.look, at: Date.now(), host: false };
  let room = null, code = '', list = [], started = false, msg = '';
  const close = () => { if (room && !started) room.leave(); el.remove(); if (!started) opts.onClose && opts.onClose(); };
  const render = () => {
    if (!room) {
      el.innerHTML = `<div class="lbc"><div class="eyebrow">Mos Kart online</div><div class="tag" style="font-size:32px">Lumba dengan kawan</div><div class="small">Buat bilik dan kongsi kod, atau masukkan kod kawan. Sehingga 4 pemain; tempat kosong diisi kart robot.</div>
        <button class="btn" id="lbMake">Buat bilik</button><div class="lbrow"><input id="lbCode" maxlength="4" placeholder="KOD" autocapitalize="characters" autocomplete="off"><button class="btn ghost" id="lbJoin">Sertai</button></div>
        <div class="small" id="lbMsg">${msg}</div>${useLocal() ? '<div class="small">Mod tempatan: hanya tab dalam pelayar yang sama.</div>' : ''}<button class="linkbtn" id="lbX">Batal</button></div>`;
      el.querySelector('#lbMake').onclick = () => enter(newCode(), true); el.querySelector('#lbJoin').onclick = () => { const c = el.querySelector('#lbCode').value.trim().toUpperCase(); if (c.length !== 4) { msg = 'Masukkan kod 4 huruf.'; render(); return; } enter(c, false); }; el.querySelector('#lbX').onclick = close; return;
    }
    const host = list.find(p => p.host), iAmHost = me.host, share = encodeURIComponent(`Jom lumba kart di Merayap KB! Buka https://merayap.my/kb/ → Mos Kart → Lumba dengan kawan → masukkan kod ${code}`);
    el.innerHTML = `<div class="lbc"><div class="eyebrow">Bilik</div><div class="lbcode">${code}</div><a class="btn ghost" style="height:48px;font-size:16px" href="https://wa.me/?text=${share}" target="_blank" rel="noopener">Kongsi kod di WhatsApp</a>
      <ol class="rlist">${list.map((p, i) => `<li class="${p.id === meId ? 'me' : ''}"><b>${i + 1}</b>${(p.nick || 'Pemain').replace(/</g, '')}${p.host ? ' (tuan rumah)' : ''}</li>`).join('')}${Array.from({ length: Math.max(0, 4 - list.length) }, () => '<li class="empty"><b>·</b>kart robot</li>').join('')}</ol>
      ${iAmHost ? `<button class="btn" id="lbStart">Mula lumba${list.length < 2 ? ' (sendirian dengan robot)' : ''}</button>` : `<div class="small">${host ? 'Menunggu ' + (host.nick || 'tuan rumah') + ' mula…' : 'Tuan rumah dah keluar. Bilik ditutup.'}</div>`}
      <div class="small" id="lbMsg">${msg}</div><button class="linkbtn" id="lbX">Keluar bilik</button></div>`;
    el.querySelector('#lbX').onclick = close; const s = el.querySelector('#lbStart'); if (s) s.onclick = start;
  };
  let raceNet = null, known = new Set();
  function enter(c, asHost) {
    code = c; me.host = asHost; msg = 'Menyambung…'; render();
    room = joinRoom(c, me, {
      onStatus: s => { if (raceNet) return; if (s === 'SUBSCRIBED') { msg = ''; render(); } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(s)) { msg = 'Tak dapat sambung ke server online. Cuba lagi sekejap.'; render(); } },
      onPresence: l => { list = l; if (raceNet) { const ids = new Set(l.map(p => p.id)); known.forEach(k => { if (k !== meId && !ids.has(k)) { known.delete(k); raceNet.handlers.left && raceNet.handlers.left(k); } }); return; } if (!asHost && list.length && !list.some(p => p.host)) msg = 'Tuan rumah dah keluar.'; if (list.length > 4 && !asHost) msg = 'Bilik penuh.'; render(); },
      onMsg: (ev, pl) => { if (raceNet) { raceNet.handlers.msg && raceNet.handlers.msg(ev, pl); return; } if (ev === 'start') go(pl); },
    });
  }
  function start() {
    const humans = list.slice(0, 4).map((p, i) => ({ id: p.id, nick: p.nick, look: p.look, color: COLORS[i] })), names = ['Awang', 'Mek Yah', 'Pak Din'], bots = [];
    for (let i = humans.length; i < 4; i++) bots.push({ id: 'bot' + i, nick: names[i - 1] || 'Robot', bot: true, color: COLORS[i] });
    const race = { players: humans.concat(bots), startAt: Date.now() + 12000 };
    room.send('start', race); go(race);
  }
  function go(pl) {
    if (started) return; started = true; el.remove(); known = new Set(pl.players.filter(p => !p.bot).map(p => p.id));
    raceNet = { id: meId, isHost: me.host, players: pl.players, startAt: pl.startAt, send: room.send, leave: room.leave, handlers: { msg: null, left: null } }; opts.onStart(raceNet);
  }
  render();
  return { close };
}

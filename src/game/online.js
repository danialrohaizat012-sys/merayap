// Other online players walking around the city. Transport: Supabase Realtime (presence for who is here, broadcast for positions), no tables.
// To stay inside Realtime message limits the world is split into shards of at most MAX players: a new player joins shard 1, and if it is full
// moves on to the next. Positions go out at ~3 Hz only while moving (plus a slow heartbeat); each client shows at most SHOW nearby players.
// Privacy: only a nickname, the avatar look and the member badge are shared. No account id, name from Google, email or exact device data.
// Nothing here carries real-world value. Opt out with the profile switch (flags.hideOnline).
import * as THREE from 'three';
import { joinRoom } from './kartnet.js';

const MAX = 12, SHARDS = 6, SHOW = 10, SEE = 95, SEND_MOVE = .33, HEARTBEAT = 3;
/** Fixed quick messages: only these keys are accepted from the network, so there is no free text to moderate. */
export const EMOTES = { hai: '\u{1F44B} Hai!', ketawa: '\u{1F602}', bagus: '\u{1F44D} Sedap!', terima: '\u{1F64F} Terima kasih', makan: '\u{1F60B} Jom makan!', lumba: '\u{1F3C1} Jom lumba!', pancing: '\u{1F3A3} Jom pancing', gambar: '\u{1F4F8} Jom bergambar', hebat: '\u{1F525} Hebat!', sayang: '\u2764\uFE0F', jumpa: '\u{1F44B} Jumpa lagi!', tolong: '\u{1F198} Tolong!' };
const BUBBLE = 4.5, EMO_GAP = 1.6;
const rid = () => Math.random().toString(36).slice(2, 10);
const cleanNick = s => String(s || 'Pemain').replace(/[\u0000-\u001f<>&"'`]/g, '').trim().slice(0, 14) || 'Pemain';
const cleanLook = l => { const o = {}; if (l && typeof l === 'object') Object.keys(l).slice(0, 24).forEach(k => { const v = l[k]; if (typeof v === 'number' && isFinite(v)) o[k] = v; else if (typeof v === 'string') o[k] = v.slice(0, 24); else if (typeof v === 'boolean') o[k] = v; else if (v === null) o[k] = null; }); return o; };

/** cfg: { scene, dress(group, look), makeLabel(), place(el, pos), getMe() -> {nick, look, tag}, getPose() -> {x,z,a,car}, onCount(n) } */
export function createOnline(cfg) {
  const id = rid(); let room = null, shard = 0, joining = false, on = false, peers = new Map(), sendT = 0, lastSent = { x: 1e9, z: 1e9, a: 0 }, hbT = 0, count = 0, stopped = false;
  const mine = { bub: null, bt: 0 }, remotes = new Map(); // id -> { g, label, tx, tz, ta, seen, vis }

  const ensure = (pid, meta) => {
    let r = remotes.get(pid); if (r) return r;
    const g = new THREE.Group(); g.visible = false; cfg.scene.add(g); cfg.dress(g, cleanLook(meta.look));
    const lab = cfg.makeLabel(); lab.style.display = 'none'; r = { g, lab, tx: 0, tz: 0, ta: 0, seen: false, car: 0, ph: Math.random() * 6, nick: '', tag: '' }; remotes.set(pid, r); return r;
  };
  const setLabel = (r, nick, tag) => { if (r.nick === nick && r.tag === tag) return; r.nick = nick; r.tag = tag; const b = r.lab.querySelector('.b'); if (b) b.textContent = (tag ? tag + ' · ' : '') + nick; };
  const drop = pid => { const r = remotes.get(pid); if (!r) return; cfg.scene.remove(r.g); r.lab.remove(); r.bub && r.bub.remove(); remotes.delete(pid); };
  const clearAll = () => { if (mine.bub) { mine.bub.remove(); mine.bub = null; } [...remotes.keys()].forEach(drop); peers.clear(); count = 0; cfg.onCount && cfg.onCount(0); };

  const onPresence = list => {
    const ids = new Set(); list.forEach(m => { if (m.id === id) return; ids.add(m.id); peers.set(m.id, m); const r = ensure(m.id, m); setLabel(r, cleanNick(m.nick), String(m.tag || '').slice(0, 10)); });
    [...peers.keys()].forEach(k => { if (!ids.has(k)) { peers.delete(k); drop(k); } });
    count = ids.size; cfg.onCount && cfg.onCount(count);
  };
  const showBub = (o, k) => { const txt = EMOTES[k]; if (!txt) return; if (!o.bub) { o.bub = cfg.makeLabel(); o.bub.style.display = 'none'; const b = o.bub.querySelector('.b'); if (b) b.className = 'b l'; } const b = o.bub.querySelector('.b'); if (b) b.textContent = cfg.t ? cfg.t(txt) : txt; o.bt = BUBBLE; };
  const onMsg = (ev, p) => { if (ev === 'e' && p && p.id !== id && typeof p.k === 'string') { const r = remotes.get(p.id); if (r && r.seen) { showBub(r, p.k); cfg.onEmote && cfg.onEmote(r); } return; } if (ev !== 'p' || !p || p.id === id) return; const r = remotes.get(p.id); if (!r) return; if (typeof p.x !== 'number' || typeof p.z !== 'number') return; r.tx = p.x; r.tz = p.z; r.ta = +p.a || 0; r.car = p.c ? 1 : 0; if (!r.seen) { r.seen = true; r.g.position.set(p.x, 0, p.z); } };

  const connect = async () => {
    if (joining || room || stopped) return; joining = true; const me0 = cfg.getMe();
    for (let i = 1; i <= SHARDS && !stopped; i++) {
      const code = 'S' + i; let full = false, synced = false;
      const meta = { id, nick: cleanNick(me0.nick), look: cleanLook(me0.look), tag: me0.tag || '', at: Date.now(), host: false };
      const rm = joinRoom(code, meta, { onPresence: list => { synced = true; if (list.length > MAX && i < SHARDS) full = true; else if (!full) onPresence(list); }, onMsg, onStatus() {} }, { ns: 'world', events: ['p', 'e'] });
      await new Promise(res => { let n = 0; const iv = setInterval(() => { if (synced || ++n > 40) { clearInterval(iv); res(); } }, 100); });
      if (full) { rm.leave(); clearAll(); continue; }
      room = rm; shard = i; break;
    }
    joining = false; if (stopped && room) { room.leave(); room = null; }
  };
  let lastEmo = 0;
  const disconnect = () => { if (room) { try { room.leave(); } catch (e) {} room = null; } clearAll(); };
  const vis = () => { if (document.hidden) disconnect(); else if (on && !room) connect(); };
  document.addEventListener('visibilitychange', vis);

  return {
    set(enabled) { on = !!enabled; if (on && !room && !document.hidden) connect(); else if (!on) disconnect(); },
    /** Send a quick message. Returns false if rate-limited or offline. */
    emote(k) { if (!EMOTES[k] || performance.now() - lastEmo < EMO_GAP * 1000) return false; lastEmo = performance.now(); showBub(mine, k); if (room) room.send('e', { id, k }); return true; },
    get count() { return count; }, get shard() { return shard; }, _remotes: remotes,
    /** Per frame from the city loop. active: the player is in the open city (not in a mini game). */
    tick(dt, active) {
      if (!on || !room) { remotes.forEach(r => { r.g.visible = false; r.lab.style.display = 'none'; if (r.bub) r.bub.style.display = 'none'; }); if (mine.bub) mine.bub.style.display = 'none'; return; }
      const me = cfg.getPose(); sendT -= dt; hbT -= dt;
      if (active && sendT <= 0) { const moved = Math.hypot(me.x - lastSent.x, me.z - lastSent.z) > SEND_MOVE || Math.abs(me.a - lastSent.a) > .3; if (moved || hbT <= 0) { room.send('p', { id, x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +me.a.toFixed(2), c: me.car ? 1 : 0 }); lastSent = { x: me.x, z: me.z, a: me.a }; sendT = moved ? 1 / 3 : .4; hbT = HEARTBEAT; } }
      if (mine.bub) { if (active && mine.bt > 0) { mine.bt -= dt; cfg.place(mine.bub, new THREE.Vector3(me.x, 6.1, me.z)); } else mine.bub.style.display = 'none'; }
      // show the nearest SHOW players
      const near = [...remotes.values()].filter(r => r.seen).map(r => ({ r, d: Math.hypot(r.tx - me.x, r.tz - me.z) })).sort((a, b) => a.d - b.d); const keep = new Set(near.slice(0, SHOW).filter(o => o.d < SEE).map(o => o.r));
      remotes.forEach(r => {
        if (!active || !keep.has(r) || !r.seen) { r.g.visible = false; r.lab.style.display = 'none'; if (r.bub) r.bub.style.display = 'none'; return; }
        const k = 1 - Math.exp(-7 * dt), dx = r.tx - r.g.position.x, dz = r.tz - r.g.position.z, sp = Math.hypot(dx, dz);
        if (sp > 40) r.g.position.set(r.tx, 0, r.tz); else { r.g.position.x += dx * k; r.g.position.z += dz * k; }
        let da = r.ta - r.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); r.g.rotation.y += da * Math.min(1, k * 1.4);
        r.g.position.y = sp > .15 ? Math.abs(Math.sin(performance.now() / 110 + r.ph)) * .1 : 0; r.g.visible = true;
        const p = new THREE.Vector3(r.g.position.x, 4.6, r.g.position.z); cfg.place(r.lab, p); if (r.bub) { if (r.bt > 0) { r.bt -= dt; cfg.place(r.bub, new THREE.Vector3(p.x, 6.1, p.z)); } else r.bub.style.display = 'none'; }
      });
    },
    stop() { stopped = true; document.removeEventListener('visibilitychange', vis); disconnect(); },
  };
}
